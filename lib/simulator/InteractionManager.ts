import * as THREE from "three";
import type { BreadboardManager } from "./BreadboardManager";
import type { ComponentManager }  from "./ComponentManager";
import type { WireManager }       from "./WireManager";
import type { ComponentObj, ComponentType, HoleObj, WireObj } from "./types";

export class InteractionManager {
  wireMode    = false;
  pendingTool: ComponentType | null = null;

  private ray       = new THREE.Raycaster();
  private mouse     = new THREE.Vector2();
  private dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.15);
  private dragging  = false;
  private dragComp: ComponentObj | null = null;
  private dragOffset = new THREE.Vector3();
  private wireStart: HoleObj | null = null;
  private hovered:  HoleObj | null = null;

  private _onHoleHover?:  (h: HoleObj | null) => void;
  private _onCompSelect?: (c: ComponentObj | null) => void;
  private _onWireCreate?: (w: WireObj) => void;
  private _setCursor?:    (c: string) => void;
  private _onCompAdded?:  () => void;

  constructor(
    private canvas: HTMLCanvasElement,
    private camera: THREE.PerspectiveCamera,
    private cm: ComponentManager,
    private wm: WireManager,
    private bb: BreadboardManager,
  ) {
    this.bind();
  }

  onHoleHover(cb: (h: HoleObj | null) => void)     { this._onHoleHover  = cb; }
  onCompSelect(cb: (c: ComponentObj | null) => void){ this._onCompSelect = cb; }
  onWireCreate(cb: (w: WireObj) => void)            { this._onWireCreate = cb; }
  onSetCursor(cb: (c: string) => void)              { this._setCursor    = cb; }
  onCompAdded(cb: () => void)                       { this._onCompAdded  = cb; }

  enterWireMode() {
    this.wireMode  = true;
    this.wireStart = null;
    this._setCursor?.("crosshair");
  }

  exitWireMode() {
    this.wireMode  = false;
    this.wireStart = null;
    this.wm.clearPreview();
    if (this.hovered) { this.bb.resetHole(this.hovered); this.hovered = null; }
    this._setCursor?.("default");
  }

  // ──────────────────────────────────────────────────────────
  private ndc(e: MouseEvent) {
    const r = this.canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 };
  }

  private cast(e: MouseEvent) {
    const n = this.ndc(e);
    this.mouse.set(n.x, n.y);
    this.ray.setFromCamera(this.mouse, this.camera);
    return this.ray;
  }

  private bind() {
    this.canvas.addEventListener("mousemove", this.onMove.bind(this));
    this.canvas.addEventListener("mousedown", this.onDown.bind(this));
    this.canvas.addEventListener("mouseup",   this.onUp.bind(this));
    this.canvas.addEventListener("click",     this.onClick.bind(this));
  }

  private onMove(e: MouseEvent) {
    if (e.altKey || e.buttons === 2 || e.buttons === 4) return;
    const ray = this.cast(e);

    // Dragging component
    if (this.dragging && this.dragComp) {
      const pt = new THREE.Vector3();
      ray.ray.intersectPlane(this.dragPlane, pt);
      if (pt) this.dragComp.group.position.copy(pt.add(this.dragOffset));
      const nh = this.bb.getNearestHole(this.dragComp.group.position, 0.5);
      if (nh !== this.hovered) {
        if (this.hovered) this.bb.resetHole(this.hovered);
        this.hovered = nh;
        if (nh) this.bb.highlightHole(nh, 0x00ff88);
      }
      return;
    }

    // Wire mode hover
    if (this.wireMode) {
      const hits = ray.intersectObjects(this.bb.getHoleMeshes());
      const nh: HoleObj | null = hits.length ? (hits[0].object.userData.holeObj as HoleObj) : null;
      if (nh !== this.hovered) {
        if (this.hovered && this.hovered !== this.wireStart) this.bb.resetHole(this.hovered);
        this.hovered = nh;
        if (nh && nh !== this.wireStart) this.bb.highlightHole(nh, 0x00e5ff);
      }
      if (this.wireStart) {
        const pt = new THREE.Vector3();
        ray.ray.intersectPlane(this.dragPlane, pt);
        if (pt) this.wm.showPreview(this.wireStart, pt);
      }
      return;
    }

    // Normal hover
    const hits = ray.intersectObjects(this.bb.getHoleMeshes());
    const nh: HoleObj | null = hits.length ? (hits[0].object.userData.holeObj as HoleObj) : null;
    if (nh !== this.hovered) {
      if (this.hovered) this.bb.resetHole(this.hovered);
      this.hovered = nh;
      if (nh) this.bb.highlightHole(nh, 0xffffff);
      this._onHoleHover?.(nh);
    }
  }

  private onDown(e: MouseEvent) {
    if (e.button !== 0 || e.altKey) return;
    const ray  = this.cast(e);
    const hits = ray.intersectObjects(this.cm.getSelectableMeshes());
    if (hits.length) {
      const comp = this.cm.getByMesh(hits[0].object);
      if (comp) {
        this.dragging  = true;
        this.dragComp  = comp;
        const pt = new THREE.Vector3();
        ray.ray.intersectPlane(this.dragPlane, pt);
        if (pt) this.dragOffset.copy(comp.group.position).sub(pt);
        this._setCursor?.("grabbing");
      }
    }
  }

  private onUp(e: MouseEvent) {
    if (e.button !== 0) return;
    if (this.dragging && this.dragComp) {
      const nh = this.bb.getNearestHole(this.dragComp.group.position, 0.3);
      if (nh) {
        const p = nh.pos.clone(); p.y = 0.02;
        this.dragComp.group.position.copy(p);
        this.cm.assignPins(this.dragComp, nh, this.bb.getHole.bind(this.bb));
        if (this.hovered) { this.bb.resetHole(this.hovered); this.hovered = null; }
      }
      this.dragging = false;
      this.dragComp = null;
      this._setCursor?.("default");
    }
  }

  private onClick(e: MouseEvent) {
    if (e.button !== 0 || e.altKey) return;
    const ray = this.cast(e);

    // Place pending tool
    if (this.pendingTool && this.pendingTool !== "wire") {
      // recursive=true so we hit GLB sub-meshes inside the board group
      const hits = ray.intersectObjects([this.bb.getBoardMesh()], true);
      if (hits.length) {
        const pt = hits[0].point.clone(); pt.y = 0.02;
        const comp = this.cm.create(this.pendingTool, pt);
        if (comp) {
          const nh = this.bb.getNearestHole(pt, 0.6);
          if (nh) {
            const sp = nh.pos.clone(); sp.y = 0.02;
            comp.group.position.copy(sp);
            this.cm.assignPins(comp, nh, this.bb.getHole.bind(this.bb));
          }
          this.cm.select(comp);
          this._onCompSelect?.(comp);
          this._onCompAdded?.();
        }
        this.pendingTool = null;
        this._setCursor?.("default");
      }
      return;
    }

    // Wire mode: pick holes
    if (this.wireMode || this.pendingTool === "wire") {
      const hits = ray.intersectObjects(this.bb.getHoleMeshes());
      if (hits.length) {
        const hole = hits[0].object.userData.holeObj as HoleObj;
        if (!this.wireStart) {
          this.wireStart = hole;
          this.bb.highlightHole(hole, 0xffaa00);
          this.wireMode      = true;
          this.pendingTool   = null;
        } else if (hole !== this.wireStart) {
          const w = this.wm.createWire(this.wireStart, hole);
          this._onWireCreate?.(w);
          this.bb.resetHole(this.wireStart);
          this.bb.resetHole(hole);
          this.wm.clearPreview();
          this.wireStart   = null;
          this.wireMode    = false;
          this.pendingTool = null;
          this._setCursor?.("default");
        }
      }
      return;
    }

    // Select component
    const hits = ray.intersectObjects(this.cm.getSelectableMeshes());
    if (hits.length) {
      const c = this.cm.getByMesh(hits[0].object);
      if (c) { this.cm.select(c); this._onCompSelect?.(c); return; }
    }
    this.cm.deselect();
    this._onCompSelect?.(null);
  }
}
