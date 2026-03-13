# CircuitLab 3D — Next.js Electronics Simulator

An interactive 3D electronics simulator built with **Next.js 14 (App Router)** + **Three.js**.

## 🚀 Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Run development server
npm run dev

# 3. Open in browser
open http://localhost:3000
```

## 📁 Project Structure

```
circuitlab-3d/
├── app/
│   ├── layout.tsx          # Root layout (fonts, metadata)
│   ├── page.tsx            # Root page → renders SimulatorPage
│   └── globals.css         # Tailwind + custom CSS animations
│
├── components/simulator/
│   ├── SimulatorPage.tsx   # Main orchestrator (all state lives here)
│   ├── SimulatorCanvas.tsx # Three.js canvas ('use client', dynamic import)
│   ├── TopBar.tsx          # Header with Simulate / Reset / Delete buttons
│   ├── Toolbox.tsx         # Left panel with component tools
│   └── PropsPanel.tsx      # Floating properties inspector
│
├── lib/simulator/
│   ├── types.ts            # Shared TypeScript interfaces & constants
│   ├── SceneManager.ts     # Three.js renderer, camera, lights, orbit controls
│   ├── BreadboardManager.ts# Procedural 630-hole breadboard + node graph
│   ├── ComponentManager.ts # Battery, LED, Resistor, Switch 3D models
│   ├── WireManager.ts      # CatmullRomCurve3 + TubeGeometry wires
│   ├── InteractionManager.ts # Raycasting, drag/drop, wire mode FSM
│   ├── CircuitSimulator.ts # Union-Find node graph + DFS + Ohm's law
│   └── index.ts            # Barrel export
│
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

## 🎮 Controls

| Action | How |
|--------|-----|
| **Orbit** | Alt + Left drag |
| **Pan** | Right drag |
| **Zoom** | Scroll wheel |
| **Place component** | Click tool in sidebar → click on board |
| **Move component** | Left drag |
| **Connect wires** | Click Wire tool → click hole A → click hole B |
| **Delete selected** | Delete key or top bar button |
| **Cancel** | Escape key |

## ⚡ Circuit Rules

- Battery provides **9V** between its two pins
- LED forward voltage drop: **2V** (Vf)
- Default resistor: **220Ω**
- LED lights up when current ≥ 0.5 mA flows through it
- Breadboard columns are electrically connected (like a real breadboard)
- Wires merge node groups (Union-Find algorithm)

## 🛠 Tech Stack

- **Next.js 14** App Router
- **React 18** with hooks
- **Three.js r128** for 3D rendering
- **TypeScript** strict mode
- **Tailwind CSS** for UI
- All 3D geometry is **procedural** (no GLB files needed)
