"use client";

import { useEffect, useRef } from "react";
import {
  loadAllModels,
  SceneManager,
  BreadboardManager,
  ComponentManager,
  WireManager,
  InteractionManager,
  CircuitSimulator,
  type ComponentObj,
  type HoleObj,
  type WireObj,
  type ComponentType,
  BB_COLS,
} from "@/lib/simulator";

export interface ManagerRefs {
  sm:  SceneManager;
  bb:  BreadboardManager;
  cm:  ComponentManager;
  wm:  WireManager;
  im:  InteractionManager;
  sim: CircuitSimulator;
}

export interface CanvasHandlers {
  onReady:      (managers: ManagerRefs) => void;
  onHoleHover:  (h: HoleObj | null) => void;
  onCompSelect: (c: ComponentObj | null) => void;
  onWireCreate: (w: WireObj) => void;
  onCompAdded:  () => void;
  onSetCursor:  (c: string) => void;
  onLoadProgress: (pct: number) => void;
}

interface CanvasProps extends CanvasHandlers {
  cursor: string;
}

export default function SimulatorCanvas({
  onReady, onHoleHover, onCompSelect, onWireCreate,
  onCompAdded, onSetCursor, onLoadProgress, cursor,
}: CanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef    = useRef<number>(0);

  useEffect(() => {
    if (!canvasRef.current) return;
    let alive = true;
    const canvas = canvasRef.current;

    (async () => {
      // ── 1. Load all GLB models ──────────────────────────────
      let models;
      try {
        models = await loadAllModels((loaded, total) => {
          onLoadProgress(Math.round((loaded / total) * 100));
        });
      } catch (err) {
        console.error("Failed to load GLB models:", err);
        onLoadProgress(-1); // signal error
        return;
      }
      if (!alive) return;

      // ── 2. Initialise managers ─────────────────────────────
      const sm  = new SceneManager(canvas);
      const bb  = new BreadboardManager(sm.scene, models.breadboard);
      const cm  = new ComponentManager(sm.scene, models);
      const wm  = new WireManager(sm.scene);
      const im  = new InteractionManager(canvas, sm.camera, cm, wm, bb);
      const sim = new CircuitSimulator(cm, wm);

      // ── 3. Wire up callbacks ───────────────────────────────
      im.onHoleHover(onHoleHover);
      im.onCompSelect(onCompSelect);
      im.onWireCreate(onWireCreate);
      im.onSetCursor(onSetCursor);
      im.onCompAdded(onCompAdded);
      cm.onSelect(onCompSelect);

      // ── 4. Notify parent ───────────────────────────────────
      onReady({ sm, bb, cm, wm, im, sim });

      // ── 5. Demo circuit ────────────────────────────────────
      buildDemo(bb, cm, wm, models);

      // ── 6. Render loop ─────────────────────────────────────
      const animate = () => {
        if (!alive) return;
        rafRef.current = requestAnimationFrame(animate);
        const t = performance.now() * 0.001;
        for (const c of cm.components) {
          if (c.type === "led" && c.isOn && c.ledMaterials) {
            const p = 0.78 + 0.22 * Math.sin(t * 8);
            c.ledMaterials.forEach((m) => { m.emissiveIntensity = p * 1.2; });
            if (c.glowLight) c.glowLight.intensity = 2.0 * p;
          }
        }
        sm.render();
      };
      animate();

      window.addEventListener("resize", () => sm.resize());
    })();

    return () => {
      alive = false;
      cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <canvas
      ref={canvasRef}
      id="three-canvas"
      style={{ cursor, display: "block", width: "100%", height: "100%" }}
    />
  );
}

// ─────────────────────────────────────────────────────────────
// Demo: pre-build a battery + resistor + LED circuit
// ─────────────────────────────────────────────────────────────
function buildDemo(bb: BreadboardManager, cm: ComponentManager, wm: WireManager, _models: any) {
  const place = (type: ComponentType, row: number, col: number) => {
    const anchor = bb.getHole(row, col);
    if (!anchor) return null;
    const comp = cm.create(type, anchor.pos.clone());
    if (!comp) return null;
    const span = type === "battery" ? 4 : type === "resistor" ? 3 : 1;
    const col2 = Math.min(col + span, BB_COLS - 1);
    const pin2 = bb.getHole(row, col2) ?? anchor;
    comp.pins = [anchor, pin2];
    comp.group.position.copy(anchor.pos.clone());
    comp.group.position.y = 0.02;
    if (type === "resistor" || type === "battery") {
      const a = anchor.pos, b = pin2.pos;
      comp.group.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    }
    return comp;
  };

  const bat = place("battery",  4, 8);
  const res = place("resistor", 4, 15);
  const led = place("led",      4, 20);

  if (bat?.pins[0] && res?.pins[0]) wm.createWire(bat.pins[0], res.pins[0], 0xff3333);
  if (res?.pins[1] && led?.pins[0]) wm.createWire(res.pins[1], led.pins[0], 0xffaa00);
  if (led?.pins[1] && bat?.pins[1]) wm.createWire(led.pins[1], bat.pins[1], 0x3366ff);
}
