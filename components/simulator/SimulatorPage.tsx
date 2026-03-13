"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import TopBar     from "./TopBar";
import Toolbox    from "./Toolbox";
import PropsPanel from "./PropsPanel";
import type { ManagerRefs } from "./SimulatorCanvas";
import type {
  ComponentObj, ComponentType, HoleObj, WireObj, SimStatus,
} from "@/lib/simulator";

const SimulatorCanvas = dynamic(() => import("./SimulatorCanvas"), { ssr: false });

export default function SimulatorPage() {
  const mgr = useRef<ManagerRefs | null>(null);

  // ── UI state ────────────────────────────────────────────
  const [loadPct,      setLoadPct]      = useState(0);   // 0-100, -1 = error
  const [ready,        setReady]        = useState(false);
  const [activeTool,   setActiveTool]   = useState<string | null>(null);
  const [simRunning,   setSimRunning]   = useState(false);
  const [status, setStatus] = useState<{ text: string; type: SimStatus }>({
    text: "Loading models…", type: "idle",
  });
  const [wireMode,     setWireMode]     = useState(false);
  const [selectedComp, setSelectedComp] = useState<ComponentObj | null>(null);
  const [canDelete,    setCanDelete]    = useState(false);
  const [compCount,    setCompCount]    = useState(0);
  const [infoV,        setInfoV]        = useState("—");
  const [infoI,        setInfoI]        = useState("—");
  const [infoLEDs,     setInfoLEDs]     = useState(0);
  const [cursor,       setCursor]       = useState("default");
  const [tooltip, setTooltip] = useState({ text: "", x: 0, y: 0, show: false });

  // ── Canvas ready ─────────────────────────────────────────
  const handleReady = useCallback((refs: ManagerRefs) => {
    mgr.current = refs;
    setReady(true);
    setCompCount(refs.cm.components.length);
    setStatus({ text: "Ready — click a component to begin", type: "idle" });
  }, []);

  // ── Load progress ────────────────────────────────────────
  const handleLoadProgress = useCallback((pct: number) => {
    setLoadPct(pct);
    if (pct === -1) setStatus({ text: "Failed to load models", type: "error" });
  }, []);

  // ── Tool click ───────────────────────────────────────────
  const handleToolClick = useCallback((type: ComponentType) => {
    const im = mgr.current?.im;
    if (!im) return;
    setActiveTool(type);
    if (type === "wire") {
      im.exitWireMode();
      im.pendingTool = "wire";
      im.enterWireMode();
      setWireMode(true);
      setStatus({ text: "Wire mode — click two holes to connect", type: "idle" });
    } else {
      im.exitWireMode();
      setWireMode(false);
      im.pendingTool = type;
      setStatus({ text: `Click the breadboard to place a ${type}`, type: "idle" });
    }
  }, []);

  // ── Cancel wire ──────────────────────────────────────────
  const cancelWire = useCallback(() => {
    const im = mgr.current?.im;
    if (!im) return;
    im.exitWireMode();
    im.pendingTool = null;
    setWireMode(false); setActiveTool(null);
    setStatus({ text: "Ready", type: "idle" });
  }, []);

  // ── Simulate ─────────────────────────────────────────────
  const handleSimulate = useCallback(() => {
    const { sim } = mgr.current ?? {};
    if (!sim) return;
    if (simRunning) {
      sim.reset(); setSimRunning(false);
      setStatus({ text: "Simulation stopped", type: "idle" });
      setInfoV("—"); setInfoI("—"); setInfoLEDs(0);
    } else {
      setSimRunning(true);
      try {
        const r = sim.simulate();
        setInfoV(r.hasBattery ? `${r.batteryVoltage}V` : "—");
        const vals = [...r.currents.values()];
        setInfoI(vals.length ? `${(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)} mA` : "0 mA");
        setInfoLEDs(r.litLEDs.length);
        setStatus(
          r.litLEDs.length > 0
            ? { text: `✓ ${r.litLEDs.length} LED(s) lit — circuit complete!`, type: "running" }
            : !r.hasBattery
              ? { text: "⚠ No battery in circuit", type: "idle" }
              : { text: "Circuit incomplete — check connections", type: "idle" }
        );
      } catch {
        setSimRunning(false);
        setStatus({ text: "Simulation error", type: "error" });
      }
    }
  }, [simRunning]);

  // ── Reset ─────────────────────────────────────────────────
  const handleReset = useCallback(() => {
    const { cm, wm, sim } = mgr.current ?? {};
    if (!cm || !wm || !sim) return;
    [...cm.components].forEach(c => cm.remove(c));
    wm.removeAll(); cm.deselect(); sim.reset();
    setSimRunning(false); setActiveTool(null); setWireMode(false);
    setSelectedComp(null); setCanDelete(false); setCompCount(0);
    setInfoV("—"); setInfoI("—"); setInfoLEDs(0);
    setStatus({ text: "Board cleared", type: "idle" });
  }, []);

  // ── Delete ────────────────────────────────────────────────
  const handleDelete = useCallback(() => {
    const { cm, wm } = mgr.current ?? {};
    if (!cm || !wm) return;
    const sel = cm.selected; if (!sel) return;
    for (const p of sel.pins) if (p) wm.getWiresFor(p).forEach(w => wm.removeWire(w));
    cm.remove(sel);
    setSelectedComp(null); setCanDelete(false);
    setCompCount(cm.components.length);
    setStatus({ text: "Component deleted", type: "idle" });
  }, []);

  // ── Toggle switch ─────────────────────────────────────────
  const handleToggleSwitch = useCallback(() => {
    if (!selectedComp || selectedComp.type !== "switch") return;
    selectedComp.closed = !selectedComp.closed;
    if (selectedComp.switchCap) {
      selectedComp.switchCap.position.y += selectedComp.closed ? -0.03 : 0.03;
    }
    setSelectedComp({ ...selectedComp });
  }, [selectedComp]);

  // ── Canvas callbacks ─────────────────────────────────────
  const onHoleHover   = useCallback((h: HoleObj | null) => {
    setTooltip(prev => h
      ? { ...prev, text: `r${h.row} c${h.col} · node: ${h.node}`, show: true }
      : { ...prev, show: false });
  }, []);
  const onCompSelect  = useCallback((c: ComponentObj | null) => { setSelectedComp(c); setCanDelete(!!c); }, []);
  const onWireCreate  = useCallback((_w: WireObj) => {
    setWireMode(false); setActiveTool(null);
    setStatus({ text: "Wire connected", type: "idle" });
    setCompCount(mgr.current?.cm.components.length ?? 0);
  }, []);
  const onCompAdded   = useCallback(() => setCompCount(mgr.current?.cm.components.length ?? 0), []);

  // ── Keyboard shortcuts ────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancelWire();
      if ((e.key === "Delete" || e.key === "Backspace") &&
          (document.activeElement as HTMLElement)?.tagName !== "INPUT") handleDelete();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cancelWire, handleDelete]);

  // ── Tooltip position ──────────────────────────────────────
  const wrapRef     = useRef<HTMLDivElement>(null);
  const onMouseMove = useCallback((e: React.MouseEvent) => {
    const r = wrapRef.current?.getBoundingClientRect();
    if (!r) return;
    setTooltip(prev => ({ ...prev, x: e.clientX - r.left + 14, y: e.clientY - r.top - 8 }));
  }, []);

  // ─────────────────────────────────────────────────────────
  return (
    <div className="fixed inset-0 overflow-hidden" style={{ background: "#0a0c12" }}>

      <TopBar
        simRunning={simRunning} status={status}
        canDelete={canDelete}
        onSimulate={handleSimulate} onReset={handleReset} onDelete={handleDelete}
      />

      <Toolbox
        activeTool={activeTool} compCount={compCount}
        infoV={infoV} infoI={infoI} infoLEDs={infoLEDs}
        onToolClick={handleToolClick}
      />

      {/* 3D workspace */}
      <div
        ref={wrapRef}
        className="fixed overflow-hidden"
        style={{ top: "var(--bar)", left: "var(--box)", right: 0, bottom: 0 }}
        onMouseMove={onMouseMove}
      >
        <SimulatorCanvas
          cursor={cursor}
          onReady={handleReady}
          onHoleHover={onHoleHover}
          onCompSelect={onCompSelect}
          onWireCreate={onWireCreate}
          onCompAdded={onCompAdded}
          onSetCursor={setCursor}
          onLoadProgress={handleLoadProgress}
        />

        {/* Loading overlay */}
        {!ready && (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-6 z-50"
            style={{ background: "rgba(10,12,18,0.96)" }}
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl"
              style={{ background: "linear-gradient(135deg,#00e5ff,#9955ff)" }}
            >⚡</div>
            <div className="text-center">
              <p className="font-mono font-bold text-[15px] mb-1" style={{ color: "#00e5ff" }}>
                CircuitLab 3D
              </p>
              <p className="text-[12px]" style={{ color: "#8892b0" }}>
                {loadPct === -1 ? "Failed to load models" : `Loading models… ${loadPct}%`}
              </p>
            </div>
            {/* Progress bar */}
            {loadPct >= 0 && (
              <div className="w-48 h-1 rounded-full overflow-hidden" style={{ background: "#1e2336" }}>
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${loadPct}%`, background: "linear-gradient(90deg,#00e5ff,#9955ff)" }}
                />
              </div>
            )}
          </div>
        )}

        {/* Tooltip */}
        {tooltip.show && ready && (
          <div
            className="absolute pointer-events-none font-mono text-[11px] px-2.5 py-1.5 rounded-md z-50 whitespace-nowrap"
            style={{
              left: tooltip.x, top: tooltip.y,
              background: "#181c2a", border: "1px solid #334060",
              color: "#e8eaf2", boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
            }}
          >
            {tooltip.text}
          </div>
        )}

        {/* Wire mode banner */}
        {wireMode && (
          <div
            className="wire-banner absolute bottom-6 font-medium text-[13px] flex items-center gap-3 px-5 py-2.5 rounded-full z-50"
            style={{
              left: "50%", transform: "translateX(-50%)",
              background: "rgba(0,229,255,0.1)", border: "1px solid #00e5ff",
              color: "#00e5ff", backdropFilter: "blur(8px)",
            }}
          >
            <span>🔌 Wire Mode — click a hole to start</span>
            <button
              onClick={cancelWire}
              className="text-[12px] py-1 px-3 rounded-full cursor-pointer transition-colors"
              style={{ background: "rgba(255,68,102,0.14)", border: "1px solid #ff4466", color: "#ff4466" }}
            >
              Cancel
            </button>
          </div>
        )}

        {/* Properties panel */}
        {selectedComp && (
          <PropsPanel
            comp={selectedComp}
            onClose={() => { mgr.current?.cm.deselect(); setSelectedComp(null); setCanDelete(false); }}
            onToggleSwitch={handleToggleSwitch}
          />
        )}
      </div>
    </div>
  );
}
