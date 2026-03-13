/**
 * BreadboardManager.ts
 * Places the real breadboard GLB and overlays an invisible
 * hit-mesh grid for hole raycasting and electrical connectivity.
 *
 * ── Grid calibration ──────────────────────────────────────────
 * BB_PITCH / BB_OFFSET_X / BB_OFFSET_Z are defined in types.ts.
 * After placing the GLB you can tune those constants so the
 * invisible cylinders align with the physical holes on the model.
 */
import * as THREE from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import {
  BB_ROWS, BB_COLS, BB_PITCH, BB_GAP,
  BB_OFFSET_X, BB_OFFSET_Z,
  type HoleObj,
} from "./types";

/** Board surface Y (world units) */
const BOARD_Y = 0.015;

export class BreadboardManager {
  holes:   HoleObj[]            = [];
  holeMap: Map<string, HoleObj> = new Map();
  group!:  THREE.Group;

  constructor(private scene: THREE.Scene, gltf: GLTF) {
    this.build(gltf);
  }

  private build(gltf: GLTF) {
    this.group = new THREE.Group();
    this.group.name = "breadboard-root";

    /* ── 1. GLB model ──────────────────────────────────── */
    const model = gltf.scene.clone(true);
    model.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow    = true;
        o.receiveShadow = true;
      }
    });

    // Centre on XZ, sit on Y = 0
    const box = new THREE.Box3().setFromObject(model);
    const c   = new THREE.Vector3();
    box.getCenter(c);
    model.position.x -= c.x;
    model.position.z -= c.z;
    model.position.y -= box.min.y;

    this.group.add(model);

    /* ── 2. Invisible hit-disc grid ────────────────────── */
    const hitGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.008, 8);

    const totalRows = BB_ROWS * 2; // top half rows + bottom half rows

    for (let row = 0; row < totalRows; row++) {
      for (let col = 0; col < BB_COLS; col++) {
        const isTop = row < BB_ROWS;
        const lr    = isTop ? row : row - BB_ROWS;

        const x = BB_OFFSET_X + col * BB_PITCH;
        const z = isTop
          ? BB_OFFSET_Z + lr * BB_PITCH
          : BB_OFFSET_Z + BB_ROWS * BB_PITCH + BB_GAP + lr * BB_PITCH;

        // Invisible by default; highlighted when hovered
        const mat = new THREE.MeshBasicMaterial({
          color:       0x00e5ff,
          transparent: true,
          opacity:     0.0,
          visible:     false,
        });

        const mesh = new THREE.Mesh(hitGeo, mat);
        mesh.position.set(x, BOARD_Y, z);

        // Electrical node id (same column + same half-side = connected)
        const half    = isTop ? "T" : "B";
        const nodeGrp = Math.floor(lr / (BB_ROWS / 2));
        const node    = `c${col}_${half}_${nodeGrp}`;

        const holeObj: HoleObj = {
          row, col,
          pos: new THREE.Vector3(x, BOARD_Y + 0.05, z),
          mesh,
          node,
        };
        mesh.userData = { type: "hole", holeObj };

        this.holes.push(holeObj);
        this.holeMap.set(`${row},${col}`, holeObj);
        this.group.add(mesh);
      }
    }

    this.scene.add(this.group);
  }

  /* ── Public API ──────────────────────────────────────── */

  getNearestHole(worldPos: THREE.Vector3, maxDist = 0.2): HoleObj | null {
    let best: HoleObj | null = null;
    let bestD = Infinity;
    for (const h of this.holes) {
      const d = Math.hypot(h.pos.x - worldPos.x, h.pos.z - worldPos.z);
      if (d < bestD && d < maxDist) { best = h; bestD = d; }
    }
    return best;
  }

  highlightHole(h: HoleObj, color = 0x00e5ff) {
    const mat = h.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(color);
    mat.visible = true;
    mat.opacity = 0.75;
  }

  resetHole(h: HoleObj) {
    const mat = h.mesh.material as THREE.MeshBasicMaterial;
    mat.visible = false;
    mat.opacity = 0;
  }

  getHole(row: number, col: number): HoleObj | null {
    return this.holeMap.get(`${row},${col}`) ?? null;
  }

  /** All invisible hit-meshes for raycasting */
  getHoleMeshes(): THREE.Mesh[] {
    return this.holes.map(h => h.mesh);
  }

  /** The entire breadboard group (for board-click raycasting) */
  getBoardMesh(): THREE.Object3D {
    return this.group;
  }
}
