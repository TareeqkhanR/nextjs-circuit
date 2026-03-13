import type * as THREE from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";

export type ComponentType = "battery" | "led" | "resistor" | "switch" | "wire";
export type SimStatus = "idle" | "running" | "error";

export interface ModelCache {
  breadboard: GLTF;
  battery:    GLTF;
  led:        GLTF;
  resistor:   GLTF;
  switch:     GLTF;
}

export interface HoleObj {
  row:  number;
  col:  number;
  pos:  THREE.Vector3;
  mesh: THREE.Mesh;
  node: string;
}

export interface ComponentObj {
  id:    number;
  type:  ComponentType;
  group: THREE.Group;
  label: string;
  properties: Record<string, string>;
  pins:  (HoleObj | null)[];
  // LED
  ledMaterials?: THREE.MeshStandardMaterial[];
  glowLight?:    THREE.PointLight;
  isOn?:         boolean;
  forwardVoltage?: number;
  // Battery
  voltage?: number;
  // Resistor
  resistance?: number;
  // Switch
  closed?:    boolean;
  switchCap?: THREE.Object3D;
}

export interface WireObj {
  id:       number;
  mesh:     THREE.Group;
  fromHole: HoleObj;
  toHole:   HoleObj;
  color:    number;
}

export interface SimResult {
  litLEDs:        ComponentObj[];
  currents:       Map<number, number>;
  batteryVoltage: number;
  hasBattery:     boolean;
}

// ─────────────────────────────────────────────────────────────
// Breadboard hole grid — derived from GLB inspection
//
// GLB raw bounding box (native scale, no multiplier):
//   X  = 0.0572  (short axis = rows a–j)
//   Z  = 0.1651  (long  axis = 63 columns)
//   Y  = 0.0085  (board thickness)
//
// Standard real breadboard: 170 × 54 mm, 2.54 mm pitch
// → 1 world unit ≈ 0.971 mm
//
// Columns run along Z, rows along X.
// Top half  = rows 0–4  (a–e), starting at BB_X_TOP_START
// Bot half  = rows 5–9  (f–j), starting at BB_X_BOT_START
// ─────────────────────────────────────────────────────────────
export const BB_COLS         = 63;
export const BB_ROWS_HALF    = 5;
export const BB_PITCH        = 0.002465;   // 2.54 mm in world units
export const BB_GAP          = 0.003397;   // centre channel (3.5 mm)
export const BB_Z_ORIGIN     = -0.079103;  // Z of col 0
export const BB_X_TOP_START  = -0.025103;  // X of top-half row 0 (row a)
export const BB_X_BOT_START  = -0.011845;  // X of bot-half row 0 (row f)
export const BB_SURFACE_Y    =  0.009;     // Y of board surface (top face)

// ─────────────────────────────────────────────────────────────
// Component scales — each GLB normalised to look correct on board
// Values computed from GLB bounding boxes vs real-world sizes.
// ─────────────────────────────────────────────────────────────
export const COMP_SCALE: Record<Exclude<ComponentType, "wire">, number> = {
  battery:  0.007,    // GLB 2.49 → 0.0175 world units (~18mm long)
  led:      0.0005,   // GLB 11.59 → 0.006 world units (~6mm tall)
  resistor: 0.62,     // GLB 0.014 → 0.009 world units (~9mm across)
  switch:   0.73,     // GLB 0.008 → 0.006 world units (~6mm body)
};

export const WIRE_PALETTE: number[] = [
  0xff3333, 0x3399ff, 0x33dd77, 0xffaa00,
  0xff44ee, 0x00ddff, 0xeeeeee, 0xffee00,
];

// GLB paths are resolved via webpack imports in ModelLoader.ts