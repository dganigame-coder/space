import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

export class CameraDirector {
  constructor(camera, renderer) {
    this.camera = camera;
    this.renderer = renderer;
    this.flight = null;
    this.scripted = false;
  }

  flyTo(position, target, { duration = 2.0 } = {}) {
    window.blockShipControls = true;
    this.flight = {
      from: this.camera.position.clone(),
      to: position.clone(),
      fromTarget: new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).add(this.camera.position),
      toTarget: target.clone(),
      t: 0,
      duration: duration
    };
  }

  update(dt) {
    if (!this.flight) return;
    this.flight.t += dt / this.flight.duration;
    const k = Math.min(this.flight.t, 1);
    const ease = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

    this.camera.position.lerpVectors(this.flight.from, this.flight.to, ease);
    this.camera.lookAt(this.flight.toTarget);

    if (this.flight.t >= 1) {
      this.flight = null;
      window.blockShipControls = false;
    }
  }
}
