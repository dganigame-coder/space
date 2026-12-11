import * as THREE from 'https://esm.sh/three@0.170.0';

export class Engine {
    constructor(scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000)) {
        this.scene = scene;
        this.camera = camera;
        this.camera.position.z = 1;
        this.updateHooks = new Map();
        this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
        this.clock = new THREE.Clock();
        this.isRunning = false;
    }

    init() {
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        document.body.appendChild(this.renderer.domElement);
        
        window.addEventListener('resize', () => this.onResize());
        return Promise.resolve();
    }

    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    start() {
        this.isRunning = true;
        const loop = () => {
            if (!this.isRunning) return;
            this.render();
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }

    registerUpdate(name, callback, priority = 0) {
        this.updateHooks.set(name, { callback, priority });
    }

    render() {
        const delta = this.clock.getDelta();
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
        this.camera.add(mesh);
        mesh.position.z = -1;
        this.scene.add(this.camera);
        return mesh;
    }
}
