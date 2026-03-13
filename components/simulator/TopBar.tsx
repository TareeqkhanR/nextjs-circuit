"use client";

import type { SimStatus } from "@/lib/simulator";

interface TopBarProps {
  simRunning: boolean;
  status: { text: string; type: SimStatus };
  canDelete: boolean;
  onSimulate: () => void;
  onReset: () => void;
  onDelete: () => void;
}

export default function TopBar({
  simRunning, status, canDelete, onSimulate, onReset, onDelete,
}: TopBarProps) {
  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 flex items-center gap-3 px-5"
      style={{
        height: "var(--bar)",
        background: "#12151f",
        borderBottom: "1px solid #252d48",
      }}
    >
      {/* Brand */}
      <div className="flex items-center gap-2 mr-3">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center text-base"
          style={{ background: "linear-gradient(135deg, #00e5ff, #9955ff)" }}
        >
          ⚡
        </div>
        <span className="font-mono font-bold text-[14px] tracking-tight">
          CircuitLab<span className="text-[#00e5ff]">3D</span>
        </span>
      </div>

      {/* Controls */}
      <div className="flex gap-2 flex-1">
        <button
          onClick={onSimulate}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[13px] font-semibold transition-all"
          style={{ background: "#00e5ff", color: "#000" }}
        >
          {simRunning ? "■ Stop" : "▶ Simulate"}
        </button>

        <button
          onClick={onReset}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[13px] font-medium transition-all border"
          style={{ background: "transparent", color: "#8892b0", borderColor: "#252d48" }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLButtonElement).style.background = "#1e2336";
            (e.currentTarget as HTMLButtonElement).style.color = "#e8eaf2";
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.background = "transparent";
            (e.currentTarget as HTMLButtonElement).style.color = "#8892b0";
          }}
        >
          ↺ Reset
        </button>

        <button
          onClick={onDelete}
          disabled={!canDelete}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[13px] font-medium transition-all border disabled:opacity-30 disabled:cursor-not-allowed"
          style={{ background: "transparent", color: "#ff4466", borderColor: "rgba(255,68,102,0.25)" }}
          onMouseEnter={e => {
            if (!canDelete) return;
            (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,68,102,0.1)";
            (e.currentTarget as HTMLButtonElement).style.borderColor = "#ff4466";
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLButtonElement).style.background = "transparent";
            (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,68,102,0.25)";
          }}
        >
          ✕ Delete
        </button>
      </div>

      {/* Status */}
      <div className="flex items-center gap-2 font-mono text-[11px]" style={{ color: "#8892b0" }}>
        <div className={`w-2 h-2 rounded-full status-${status.type}`} />
        <span>{status.text}</span>
      </div>
    </header>
  );
}
