const FOV_WIDE = 60;
const FOV_MIN = 5;
const ZOOM_THRESHOLD = 20; // under dette regnes kikkerten som aktiv

export class Scope {
  constructor(camera, dom, overlay) {
    this.camera = camera;
    this.overlay = overlay;
    this.yaw = 0;
    this.pitch = 0;
    this.fov = FOV_WIDE;
    this.targetFov = FOV_WIDE;

    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== dom) return;
      const k = 0.0022 * (this.fov / FOV_WIDE);
      this.yaw -= e.movementX * k;
      this.pitch = Math.max(-0.6, Math.min(0.9, this.pitch - e.movementY * k));
    });
    dom.addEventListener('wheel', (e) => {
      this.targetFov = Math.max(FOV_MIN, Math.min(FOV_WIDE, this.targetFov * Math.exp(e.deltaY * 0.0015)));
    });
    dom.addEventListener('contextmenu', (e) => e.preventDefault());
    dom.addEventListener('mousedown', (e) => {
      if (e.button === 2) this.targetFov = this.targetFov < FOV_WIDE - 1 ? FOV_WIDE : 12;
    });
  }

  get active() {
    return this.fov < ZOOM_THRESHOLD;
  }

  get zoomed() {
    return this.fov < FOV_WIDE - 8;
  }

  update(dt) {
    this.fov += (this.targetFov - this.fov) * Math.min(1, dt * 10);
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    this.overlay.classList.toggle('on', this.zoomed);
  }
}
