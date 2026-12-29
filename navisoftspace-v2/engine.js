import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PerformanceManager } from './performance.js';

export class Engine {
  constructor(container, { quality = 'auto', onFrame = null } = {}) {
    if (!container) throw new Error('Engine requires a container element');
    this.container = container;
    this.onFrame = onFrame;
    this.clock = new THREE.Clock();
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x02040a);

    this.camera = new THREE.PerspectiveCamera(52, 1, 0.1, 3000);
    this.camera.position.set(0, 18, 72);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.performance = new PerformanceManager(this.renderer, quality);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 420;

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
    this.resize();

    this.running = false;
    this.animationFrame = 0;
    this.boundTick = () => this.tick();
  }

  resize() {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  setQuality(quality) {
    const resolved = this.performance.setQuality(quality);
    this.resize();
    return resolved;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.clock.start();
    this.animationFrame = requestAnimationFrame(this.boundTick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.animationFrame);
  }

  tick() {
    if (!this.running) return;
    const delta = Math.min(this.clock.getDelta(), 0.1);
    const elapsed = this.clock.elapsedTime;

    if (this.performance.update(delta)) this.resize();
    this.controls.update();
    this.onFrame?.({ delta, elapsed, engine: this });
    this.renderer.render(this.scene, this.camera);
    this.animationFrame = requestAnimationFrame(this.boundTick);
  }

  dispose() {
    this.stop();
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.scene.traverse((object) => {
      object.geometry?.dispose?.();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!material) continue;
        for (const value of Object.values(material)) {
          if (value?.isTexture) value.dispose();
        }
        material.dispose?.();
      }
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
