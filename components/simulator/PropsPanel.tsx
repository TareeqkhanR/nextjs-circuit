"use client";

import type { ComponentObj } from "@/lib/simulator";

interface PropsPanelProps {
  comp: ComponentObj;
  onClose: () => void;
  onToggleSwitch: () => void;
}

export default function PropsPanel({ comp, onClose, onToggleSwitch }: PropsPanelProps) {
  return (
    <div
      className="props-panel absolute top-4 right-4 rounded-xl z-50"
      style={{
        width: 214,
        background: "#12151f",
        border: "1px solid #252d48",
        boxShadow: "0 8px 32px rgba(0,0,0,0.55)",
      }}
    >
      {/* Header */}
      <div
        className="flex justify-between items-center px-3.5 py-3 font-mono font-bold text-[12px]"
        style={{ color: "#00e5ff", borderBottom: "1px solid #252d48" }}
      >
        <span>{comp.label}</span>
        <button
          onClick={onClose}
          className="text-[13px] leading-none px-1 transition-colors"
          style={{ color: "#3d4a6a", background: "none", border: "none", cursor: "pointer" }}
          onMouseEnter={e => ((e.currentTarget as HTMLButtonElement).style.color = "#e8eaf2")}
          onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.color = "#3d4a6a")}
        >
          ✕
        </button>
      </div>

      {/* Body */}
      <div className="px-3.5 py-3 flex flex-col gap-2">
        {Object.entries(comp.properties).map(([k, v]) => (
          <div key={k} className="flex justify-between items-center text-[12px]">
            <span style={{ color: "#8892b0" }}>{k}</span>
            <span className="font-mono text-[11px]" style={{ color: "#e8eaf2" }}>{String(v)}</span>
          </div>
        ))}

        {/* LED state */}
        {comp.type === "led" && (
          <>
            <div style={{ height: 1, background: "#252d48", margin: "2px 0" }} />
            <div className="flex justify-between items-center text-[12px]">
              <span style={{ color: "#8892b0" }}>State</span>
              <span
                className="font-mono text-[11px] font-bold"
                style={{ color: comp.isOn ? "#00e5ff" : "#3d4a6a" }}
              >
                {comp.isOn ? "💡 ON" : "OFF"}
              </span>
            </div>
          </>
        )}

        {/* Switch toggle */}
        {comp.type === "switch" && (
          <button
            onClick={onToggleSwitch}
            className="w-full py-2 mt-1 rounded-lg text-[12px] transition-all"
            style={{
              background: "#1e2336",
              border: "1px solid #252d48",
              color: "#e8eaf2",
              cursor: "pointer",
              fontFamily: "'DM Sans', sans-serif",
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = "#00e5ff";
              (e.currentTarget as HTMLButtonElement).style.color = "#00e5ff";
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = "#252d48";
              (e.currentTarget as HTMLButtonElement).style.color = "#e8eaf2";
            }}
          >
            {comp.closed ? "⊙ Open Switch" : "⊙ Close Switch"}
          </button>
        )}
      </div>
    </div>
  );
}
