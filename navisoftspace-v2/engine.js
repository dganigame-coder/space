```javascript
import * as THREE from 'https://esm.sh/three@0.170.0';

export class Engine {
    constructor(scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000)) {
        this.scene = scene;
        this.camera = camera;
        this.camera.position.z = 1;
        this.updateHooks = new Map(); // Changed to Map for priority ordering
        this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
        this.clock = new THREE.Clock();
    }

    registerUpdate(name, callback, priority = 0) {
        this.updateHooks.set(name, { callback, priority });
    }

    render() {
        const delta = this.clock.getDelta();
        
        // Sort hooks by priority (higher priority first)
        const sortedHooks = [...this.updateHooks.values()].sort((a, b) => b.priority - a.priority);
        
        for (const hook of sortedHooks) {
            hook.callback(delta);
        }

        if (this.composer) {
            this.composer.render();
        } else {
            this.renderer.render(this.scene, this.camera);
        }
    }

    initFullScreenQuad(material) {
        const geometry = new THREE.PlaneGeometry(2, 2);
        const mesh = new THREE.Mesh(geometry, material);
        // Lock to camera view
        this.camera.add(mesh);
        mesh.position.z = -1;
        this.scene.add(this.camera);
        return mesh;
    }
}
```
