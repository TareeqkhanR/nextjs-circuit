/**
 * ComponentManager.ts
 * Creates, places, and manages all circuit components using real GLB models.
 * Each component is a clone of the loaded GLTF scene so models are independent.
 */
import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader";
import { BB_COLS, type ComponentObj, type ComponentType, type HoleObj, type ModelCache } from "./types";

// Per-type scale factors – tune until models look right on the board
const MODEL_SCALE: Record<Exclude<ComponentType, "wire">, number> = {
  battery:  0.6,
  led:      0.6,
  resistor: 0.6,
  switch:   0.6,
};

// Y offset so the model base sits on the board surface
const MODEL_Y: Record<Exclude<ComponentType, "wire">, number> = {
  battery:  0.02,
  led:      0.02,
  resistor: 0.02,
  switch:   0.02,
};

export class ComponentManager {
  components: ComponentObj[] = [];
  selected:   ComponentObj | null = null;

  private _id = 0;
  private _onSel?: (c: ComponentObj | null) => void;

  constructor(private scene: THREE.Scene, private models: ModelCache) {}

  onSelect(cb: (c: ComponentObj | null) => void) {
    this._onSel = cb;
  }

  // ──────────────────────────────────────────────────────
  // Factory
  // ──────────────────────────────────────────────────────
  create(type: ComponentType, pos: THREE.Vector3): ComponentObj | null {
    if (type === "wire") return null;

    const gltf = this._gltfFor(type);
    if (!gltf) return null;

    const group = new THREE.Group();
    group.name  = type;

    // Clone model so each component is independent
    const modelClone = gltf.scene.clone(true);

    // Normalise: sit on Y=0 inside its local group, centred on XZ
    const box    = new THREE.Box3().setFromObject(modelClone);
    const centre = new THREE.Vector3();
    box.getCenter(centre);
    modelClone.position.sub(centre);
    modelClone.position.y -= box.min.y;

    // Apply type-specific scale
    const s = MODEL_SCALE[type];
    modelClone.scale.setScalar(s);

    // Enable shadows on every mesh
    modelClone.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow    = true;
        o.receiveShadow = true;
      }
    });

    group.add(modelClone);

    // ── LED: find emissive-capable meshes ──
    const ledMaterials: THREE.MeshStandardMaterial[] = [];
    if (type === "led") {
      modelClone.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          const std = m as THREE.MeshStandardMaterial;
          if (std.isMeshStandardMaterial) {
            // Clone so we can modify emissive independently per instance
            const clone = std.clone();
            clone.emissive     = new THREE.Color(0xff2200);
            clone.emissiveIntensity = 0.05;
            mesh.material = clone;
            ledMaterials.push(clone);
          }
        }
      });
    }

    // ── Switch: find button cap object ──
    let switchCap: THREE.Object3D | undefined;
    if (type === "switch") {
      modelClone.traverse((o) => {
        // Common names used in button GLBs
        const name = o.name.toLowerCase();
        if (name.includes("cap") || name.includes("button") || name.includes("knob") || name.includes("top")) {
          switchCap = o;
        }
      });
    }

    // ── Glow point light for LED ──
    let glowLight: THREE.PointLight | undefined;
    if (type === "led") {
      glowLight = new THREE.PointLight(0xff2200, 0, 3.5);
      glowLight.name = "led-glow";
      group.add(glowLight);
    }

    const comp: ComponentObj = {
      id: ++this._id,
      type,
      group,
      pins: [],
      label: this._label(type),
      properties: this._props(type),
      ledMaterials: ledMaterials.length ? ledMaterials : undefined,
      glowLight,
      isOn: type === "led" ? false : undefined,
      forwardVoltage: type === "led" ? 2.0 : undefined,
      voltage:    type === "battery"  ? 9   : undefined,
      resistance: type === "resistor" ? 220 : undefined,
      closed:     type === "switch"   ? false : undefined,
      switchCap,
    };

    group.position.copy(pos);
    group.position.y = MODEL_Y[type];
    group.userData   = { componentId: comp.id, type };
    group.castShadow = true;

    this.scene.add(group);
    this.components.push(comp);
    return comp;
  }

  // ──────────────────────────────────────────────────────
  // Selection
  // ──────────────────────────────────────────────────────
  select(comp: ComponentObj) {
    this.deselect();
    this.selected = comp;
    comp.group.scale.setScalar(1.08);
    this._onSel?.(comp);
  }

  deselect() {
    if (this.selected) {
      this.selected.group.scale.setScalar(1);
      this.selected = null;
      this._onSel?.(null);
    }
  }

  // ──────────────────────────────────────────────────────
  // LED on/off
  // ──────────────────────────────────────────────────────
  setLEDState(comp: ComponentObj, on: boolean) {
    if (comp.type !== "led") return;
    comp.isOn = on;

    const intensity = on ? 1.2 : 0.05;
    comp.ledMaterials?.forEach((m) => { m.emissiveIntensity = intensity; });
    if (comp.glowLight) comp.glowLight.intensity = on ? 2.0 : 0;
  }

  // ──────────────────────────────────────────────────────
  // Pin assignment (called after snap-to-hole)
  // ──────────────────────────────────────────────────────
  assignPins(
    comp: ComponentObj,
    anchor: HoleObj,
    getHole: (r: number, c: number) => HoleObj | null,
  ) {
    const span = comp.type === "battery"  ? 4
               : comp.type === "resistor" ? 3
               : comp.type === "switch"   ? 2
               : 1;  // LED: 1-column span

    const col2 = Math.min(anchor.col + span, BB_COLS - 1);
    const pin1 = getHole(anchor.row, col2) ?? anchor;
    comp.pins  = [anchor, pin1];

    // Rotate model so it runs along the column axis
    if (comp.type === "resistor" || comp.type === "battery") {
      const a = anchor.pos, b = pin1.pos;
      comp.group.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    }
  }

  // ──────────────────────────────────────────────────────
  // Removal
  // ──────────────────────────────────────────────────────
  remove(comp: ComponentObj) {
    this.scene.remove(comp.group);
    const i = this.components.indexOf(comp);
    if (i >= 0) this.components.splice(i, 1);
    if (this.selected === comp) this.selected = null;
  }

  // ──────────────────────────────────────────────────────
  // Raycasting helpers
  // ──────────────────────────────────────────────────────
  getSelectableMeshes(): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const c of this.components)
      c.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); });
    return out;
  }

  getByMesh(mesh: THREE.Object3D): ComponentObj | null {
    for (const c of this.components) {
      let found = false;
      c.group.traverse((o) => { if (o === mesh) found = true; });
      if (found) return c;
    }
    return null;
  }

  // ──────────────────────────────────────────────────────
  // Private helpers
  // ──────────────────────────────────────────────────────
  private _gltfFor(type: Exclude<ComponentType, "wire">): GLTF | null {
    switch (type) {
      case "battery":  return this.models.battery;
      case "led":      return this.models.led;
      case "resistor": return this.models.resistor;
      case "switch":   return this.models.switch;
    }
  }

  private _label(type: ComponentType): string {
    const map: Record<ComponentType, string> = {
      battery:  "Battery 9V",
      led:      "LED (Red)",
      resistor: "Resistor 220Ω",
      switch:   "Push Button",
      wire:     "Wire",
    };
    return map[type];
  }

  private _props(type: ComponentType): Record<string, string> {
    switch (type) {
      case "battery":  return { Voltage: "9V",   Type: "DC",       Poles: "2"    };
      case "led":      return { Vf: "2V",         Color: "Red",     Type: "Diode" };
      case "resistor": return { Resistance: "220Ω", Tolerance: "±5%", Type: "Carbon" };
      case "switch":   return { Type: "SPST NO", Voltage: "50V",   Current: "50mA" };
      default:         return {};
    }
  }
}
