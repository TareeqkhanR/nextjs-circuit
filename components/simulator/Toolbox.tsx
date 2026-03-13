"use client";

import type { ComponentType } from "@/lib/simulator";

const TOOLS: {
  type: ComponentType;
  icon: string;
  name: string;
  desc: string;
  badge: string;
  bg: string;
  border: string;
}[] = [
  { type: "battery",  icon: "⚡", name: "Battery",     desc: "9V DC Source",        badge: "9V",   bg: "linear-gradient(135deg,#1a2a1a,#0a1a0a)", border: "#2a4a2a" },
  { type: "led",      icon: "💡", name: "LED",         desc: "Light Emitting Diode", badge: "2V",   bg: "linear-gradient(135deg,#2a1a0a,#1a0800)", border: "#4a3a0a" },
  { type: "resistor", icon: "≈",  name: "Resistor",    desc: "220Ω",                badge: "220Ω", bg: "linear-gradient(135deg,#2a1a1a,#1a0a0a)", border: "#4a2a2a" },
  { type: "switch",   icon: "⊙",  name: "Push Button", desc: "Momentary Switch",     badge: "NO",   bg: "linear-gradient(135deg,#1a1a2a,#0a0a1a)", border: "#2a2a4a" },
  { type: "wire",     icon: "—",  name: "Wire",        desc: "Jumper Cable",         badge: "Cu",   bg: "linear-gradient(135deg,#1a2a2a,#0a1a1a)", border: "#2a4a4a" },
];

interface ToolboxProps {
  activeTool: string | null;
  compCount: number;
  infoV: string;
  infoI: string;
  infoLEDs: number;
  onToolClick: (type: ComponentType) => void;
}

const SECTION_STYLE: React.CSSProperties = {
  padding: "10px 16px 5px",
  fontFamily: "'Space Mono', monospace",
  fontSize: "9px",
  fontWeight: 700,
  letterSpacing: "2px",
  textTransform: "uppercase",
  color: "#3d4a6a",
};

export default function Toolbox({
  activeTool, compCount, infoV, infoI, infoLEDs, onToolClick,
}: ToolboxProps) {
  return (
    <aside
      className="fixed left-0 bottom-0 overflow-y-auto overflow-x-hidden z-40"
      style={{
        top: "var(--bar)",
        width: "var(--box)",
        background: "#12151f",
        borderRight: "1px solid #252d48",
        scrollbarWidth: "thin",
        scrollbarColor: "#252d48 transparent",
      }}
    >
      {/* Header */}
      <div
        className="font-mono font-bold text-[10px] tracking-[2px] uppercase"
        style={{ padding: "14px 16px", color: "#3d4a6a", borderBottom: "1px solid #252d48" }}
      >
        Components
      </div>

      {/* Tool list */}
      <div className="p-2 flex flex-col gap-1">
        {TOOLS.map((t) => (
          <button
            key={t.type}
            onClick={() => onToolClick(t.type)}
            className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-left w-full transition-all ${
              activeTool === t.type ? "tool-active" : "hover:bg-[#1e2336]"
            }`}
            style={{ borderColor: activeTool === t.type ? "#00e5ff" : "transparent" }}
          >
            {/* Icon */}
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center text-base flex-shrink-0"
              style={{ background: t.bg, border: `1px solid ${t.border}` }}
            >
              {t.icon}
            </div>

            {/* Info */}
            <div className="flex flex-col gap-0.5 flex-1 min-w-0">
              <span className="text-[13px] font-semibold text-white">{t.name}</span>
              <span className="text-[11px]" style={{ color: "#3d4a6a" }}>{t.desc}</span>
            </div>

            {/* Badge */}
            <span
              className="font-mono text-[9px] px-1.5 py-0.5 rounded flex-shrink-0"
              style={{ background: "#1e2336", border: "1px solid #252d48", color: "#8892b0" }}
            >
              {t.badge}
            </span>
          </button>
        ))}
      </div>

      {/* Instructions */}
      <div style={SECTION_STYLE}>Instructions</div>
      <div className="px-3 pb-2 flex flex-col gap-2">
        {[
          "Click a component to add it",
          "Drag components to reposition",
          "Select Wire → click two holes",
          "Press Simulate to run",
        ].map((s, i) => (
          <div key={i} className="flex items-start gap-2 text-[11px]" style={{ color: "#8892b0" }}>
            <span
              className="w-[18px] h-[18px] rounded-full flex items-center justify-center font-mono text-[9px] flex-shrink-0 mt-0.5"
              style={{ background: "#1e2336", border: "1px solid #252d48", color: "#00e5ff" }}
            >
              {i + 1}
            </span>
            <span>{s}</span>
          </div>
        ))}
      </div>

      {/* Circuit Info */}
      <div style={SECTION_STYLE}>Circuit Info</div>
      <div
        className="mx-3 mb-4 rounded-lg overflow-hidden"
        style={{ background: "#181c2a", border: "1px solid #252d48" }}
      >
        {[
          ["Voltage",    infoV],
          ["Current",    infoI],
          ["LEDs On",    String(infoLEDs)],
          ["Components", String(compCount)],
        ].map(([k, v], idx, arr) => (
          <div
            key={k}
            className="flex justify-between items-center px-3 py-2 font-mono text-[11px]"
            style={{
              borderBottom: idx < arr.length - 1 ? "1px solid #252d48" : "none",
              color: "#8892b0",
            }}
          >
            <span>{k}</span>
            <span className="font-bold" style={{ color: "#00e5ff" }}>{v}</span>
          </div>
        ))}
      </div>
    </aside>
  );
}
