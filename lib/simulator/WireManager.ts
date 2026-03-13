import * as THREE from "three";
import { WIRE_PALETTE, type HoleObj, type WireObj } from "./types";

export class WireManager {
  wires: WireObj[] = [];
  private _id = 0;
  private _palIdx = 0;
  private _preview: THREE.Mesh | null = null;

  constructor(private scene: THREE.Scene) {}

  createWire(from: HoleObj, to: HoleObj, colorOverride?: number): WireObj {
    const color = colorOverride ?? WIRE_PALETTE[this._palIdx++ % WIRE_PALETTE.length];
    const mesh  = this.buildMesh(from.pos, to.pos, color);
    const w: WireObj = { id: ++this._id, mesh, fromHole: from, toHole: to, color };
    this.scene.add(mesh);
    this.wires.push(w);
    return w;
  }

  private buildMesh(A: THREE.Vector3, B: THREE.Vector3, color: number): THREE.Group {
    const mid  = A.clone().add(B).multiplyScalar(0.5);
    const dist = A.distanceTo(B);
    mid.y += Math.min(0.55 + dist * 0.14, 1.7);
    mid.x += (Math.random() - 0.5) * 0.04;

    const curve    = new THREE.CatmullRomCurve3([A.clone(), mid, B.clone()]);
    const segments = Math.max(20, Math.floor(dist * 14));
    const tubeMat  = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
    const tube     = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, 0.028, 6, false), tubeMat);
    tube.castShadow = true;

    const tipGeo = new THREE.SphereGeometry(0.042, 8, 6);
    const tipMat = new THREE.MeshStandardMaterial({ color, roughness: 0.4, metalness: 0.3 });
    const tipA   = new THREE.Mesh(tipGeo, tipMat);          tipA.position.copy(A);
    const tipB   = new THREE.Mesh(tipGeo.clone(), tipMat.clone()); tipB.position.copy(B);

    const g = new THREE.Group();
    g.add(tube, tipA, tipB);
    g.userData = { type: "wire" };
    return g;
  }

  showPreview(from: HoleObj, toWorld: THREE.Vector3) {
    this.clearPreview();
    const A = from.pos.clone();
    const B = toWorld.clone(); B.y = A.y;
    const mid = A.clone().add(B).multiplyScalar(0.5); mid.y += 0.5;
    const curve = new THREE.CatmullRomCurve3([A, mid, B]);
    this._preview = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 20, 0.024, 6, false),
      new THREE.MeshStandardMaterial({ color: 0x00e5ff, roughness: 0.6, transparent: true, opacity: 0.5 })
    );
    this.scene.add(this._preview);
  }

  clearPreview() {
    if (this._preview) {
      this.scene.remove(this._preview);
      this._preview.geometry.dispose();
      this._preview = null;
    }
  }

  removeWire(w: WireObj) {
    this.scene.remove(w.mesh);
    w.mesh.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        (o as THREE.Mesh).geometry.dispose();
        ((o as THREE.Mesh).material as THREE.Material).dispose();
      }
    });
    const i = this.wires.indexOf(w);
    if (i >= 0) this.wires.splice(i, 1);
  }

  removeAll() {
    [...this.wires].forEach((w) => this.removeWire(w));
  }

  getWiresFor(hole: HoleObj): WireObj[] {
    return this.wires.filter((w) => w.fromHole === hole || w.toHole === hole);
  }
}
