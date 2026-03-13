import * as THREE from "three";

export class SceneManager {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;

  private orb = { active: false, sx: 0, sy: 0, theta: 0.42, phi: 1.08, radius: 24 };
  private pan = { active: false, sx: 0, sy: 0 };
  private tgt = new THREE.Vector3(0, 0, 0);

  constructor(private canvas: HTMLCanvasElement) {
    // ── Renderer ──────────────────────────────────────────
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0x0a0c12);

    // ── Scene ──────────────────────────────────────────────
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0a0c12, 0.016);

    // ── Camera ─────────────────────────────────────────────
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    this.syncCamera();

    // ── Lights ─────────────────────────────────────────────
    this.scene.add(new THREE.AmbientLight(0x8899bb, 0.55));

    const key = new THREE.DirectionalLight(0xffffff, 1.2);
    key.position.set(10, 20, 10);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 0.5, far: 80 });
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0x5577aa, 0.45);
    fill.position.set(-8, 8, -6);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight(0x00e5ff, 0.22);
    rim.position.set(0, -5, -12);
    this.scene.add(rim);

    this.scene.add(new THREE.HemisphereLight(0x223344, 0x080c14, 0.35));

    // ── Floor & Grid ───────────────────────────────────────
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(100, 100),
      new THREE.MeshStandardMaterial({ color: 0x0d1020, roughness: 0.92 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.5;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const grid = new THREE.GridHelper(50, 50, 0x18203a, 0x131825);
    grid.position.y = -0.49;
    this.scene.add(grid);

    this.bindControls();
    this.resize();
  }

  private syncCamera() {
    const { theta, phi, radius } = this.orb;
    const sp = Math.sin(phi);
    this.camera.position.set(
      this.tgt.x + radius * sp * Math.sin(theta),
      this.tgt.y + radius * Math.cos(phi),
      this.tgt.z + radius * sp * Math.cos(theta),
    );
    this.camera.lookAt(this.tgt);
  }

  private bindControls() {
    const c = this.canvas;

    c.addEventListener("mousedown", (e) => {
      if (e.button === 2 || e.button === 1) {
        this.pan.active = true;
        this.pan.sx = e.clientX;
        this.pan.sy = e.clientY;
        e.preventDefault();
      } else if (e.button === 0 && e.altKey) {
        this.orb.active = true;
        this.orb.sx = e.clientX;
        this.orb.sy = e.clientY;
        e.preventDefault();
      }
    });

    window.addEventListener("mousemove", (e) => {
      if (this.orb.active) {
        this.orb.theta -= (e.clientX - this.orb.sx) * 0.005;
        this.orb.phi = Math.max(0.15, Math.min(Math.PI * 0.85, this.orb.phi + (e.clientY - this.orb.sy) * 0.005));
        this.orb.sx = e.clientX;
        this.orb.sy = e.clientY;
        this.syncCamera();
      }
      if (this.pan.active) {
        const dx = (e.clientX - this.pan.sx) * 0.022;
        const dy = (e.clientY - this.pan.sy) * 0.022;
        this.pan.sx = e.clientX;
        this.pan.sy = e.clientY;
        const dir   = new THREE.Vector3();
        const right = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        right.crossVectors(dir, this.camera.up).normalize();
        this.tgt.addScaledVector(right, -dx);
        this.syncCamera();
      }
    });

    window.addEventListener("mouseup", () => {
      this.orb.active = false;
      this.pan.active = false;
    });

    c.addEventListener("wheel", (e) => {
      this.orb.radius = Math.max(5, Math.min(55, this.orb.radius + e.deltaY * 0.03));
      this.syncCamera();
      e.preventDefault();
    }, { passive: false });

    c.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  resize() {
    const p = this.canvas.parentElement;
    if (!p) return;
    const w = p.clientWidth;
    const h = p.clientHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.renderer.dispose();
  }
}
