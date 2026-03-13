import type { ComponentManager } from "./ComponentManager";
import type { WireManager }       from "./WireManager";
import type { ComponentObj, SimResult } from "./types";

export class CircuitSimulator {
  constructor(
    private cm: ComponentManager,
    private wm: WireManager,
  ) {}

  simulate(): SimResult {
    const graph  = this.buildGraph();
    const result = this.solve(graph);
    this.apply(result);
    return result;
  }

  reset() {
    for (const c of this.cm.components)
      if (c.type === "led") this.cm.setLEDState(c, false);
  }

  // ──────────────────────────────────────────────────────────
  // Union-Find node graph
  // ──────────────────────────────────────────────────────────
  private buildGraph() {
    const parent = new Map<string, string>();

    const ensureNode = (n: string) => { if (!parent.has(n)) parent.set(n, n); };
    const find = (n: string): string => {
      ensureNode(n);
      if (parent.get(n) === n) return n;
      const root = find(parent.get(n)!);
      parent.set(n, root);
      return root;
    };
    const union = (a: string, b: string) => {
      const ra = find(a), rb = find(b);
      if (ra !== rb) parent.set(rb, ra);
    };

    // Seed all hole nodes referenced by wires and component pins
    for (const w of this.wm.wires) {
      ensureNode(w.fromHole.node);
      ensureNode(w.toHole.node);
      union(w.fromHole.node, w.toHole.node);
    }
    for (const c of this.cm.components)
      for (const p of c.pins) if (p) ensureNode(p.node);

    const comps = this.cm.components
      .filter((c) => c.pins.length >= 2 && c.pins[0] && c.pins[1])
      .map((c) => ({
        comp: c,
        nA: find(c.pins[0]!.node),
        nB: find(c.pins[1]!.node),
      }));

    return { find, comps };
  }

  // ──────────────────────────────────────────────────────────
  // DFS path tracing + Ohm's law
  // ──────────────────────────────────────────────────────────
  private solve({ comps }: ReturnType<typeof this.buildGraph>): SimResult {
    const litLEDs: ComponentObj[] = [];
    const currents = new Map<number, number>();
    const batteries = comps.filter((x) => x.comp.type === "battery");

    for (const bat of batteries) {
      const V    = bat.comp.voltage ?? 9;
      const posN = bat.nA;
      const negN = bat.nB;

      const paths = this.dfs(posN, negN, comps);

      for (const path of paths) {
        let totalR  = 1e-6;
        let totalVf = 0;
        const pLEDs: ComponentObj[] = [];

        for (const { comp } of path) {
          if (comp.type === "resistor") totalR  += comp.resistance ?? 220;
          if (comp.type === "led")      { totalVf += comp.forwardVoltage ?? 2; pLEDs.push(comp); }
          if (comp.type === "switch" && !comp.closed) totalR += 1e9;
        }

        const I = Math.max(0, V - totalVf) / totalR * 1000; // mA

        if (I >= 0.5) {
          pLEDs.forEach((l) => { litLEDs.push(l); currents.set(l.id, I); });
        }
        path.forEach(({ comp }) => { if (!currents.has(comp.id)) currents.set(comp.id, I); });
      }
    }

    return {
      litLEDs,
      currents,
      batteryVoltage: batteries[0]?.comp.voltage ?? 0,
      hasBattery: batteries.length > 0,
    };
  }

  private dfs(
    start: string,
    end:   string,
    comps: { comp: ComponentObj; nA: string; nB: string }[],
  ) {
    const paths: typeof comps[] = [];

    const dfs = (cur: string, visited: Set<string>, path: typeof comps) => {
      if (cur === end && path.length > 0) { paths.push([...path]); return; }
      if (visited.has(cur)) return;
      visited.add(cur);

      for (const item of comps) {
        if (item.comp.type === "battery") continue;
        const next = item.nA === cur ? item.nB : item.nB === cur ? item.nA : null;
        if (next && !visited.has(next) && !path.includes(item)) {
          path.push(item);
          dfs(next, visited, path);
          path.pop();
        }
      }
      visited.delete(cur);
    };

    dfs(start, new Set(), []);
    return paths;
  }

  // ──────────────────────────────────────────────────────────
  // Apply visual results
  // ──────────────────────────────────────────────────────────
  private apply(r: SimResult) {
    const litIds = new Set(r.litLEDs.map((l) => l.id));
    for (const c of this.cm.components)
      if (c.type === "led") this.cm.setLEDState(c, litIds.has(c.id));
  }
}
