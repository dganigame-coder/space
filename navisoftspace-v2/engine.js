```javascript
import * as THREE from 'https://esm.sh/three@0.170.0';
// ... (imports remain the same)

export class Engine {
    constructor(scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000)) {
        this.scene = scene;
        this.camera = camera;
        this.camera.position.z = 1; // Ensure camera is backed off
        this.updateHooks = new Set();
        this.materials = new Set();
        this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
        this.composer = null;
        this.clock = new THREE.Clock();
    }

    // New method to initialize the full-screen quad
    initFullScreenQuad(material) {
        const geometry = new THREE.PlaneGeometry(2, 2);
        const mesh = new THREE.Mesh(geometry, material);
        this.scene.add(mesh);
        this.registerMaterial(material);
        return mesh;
    }

    async init() {
        // ... (renderer setup as before)
        document.body.appendChild(this.renderer.domElement);
        // ... (composer setup as before)
    }
    
    // ... (rest of the class)
}
```
