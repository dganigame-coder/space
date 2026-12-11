import * as THREE from 'https://esm.sh/three@0.170.0';
import { EffectComposer } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/OutputPass.js';

export class Engine {
    constructor(scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000)) {
        this.scene = scene;
        this.camera = camera;
        this.updateHooks = new Set();
        this.renderer = new THREE.WebGLRenderer({ 
            antialias: false, 
            powerPreference: "high-performance", 
            logarithmicDepthBuffer: true 
        });
        this.composer = null;
        this.clock = new THREE.Clock();
        this.shaderCache = new Map();
    }

    async loadShader(url) {
        if (this.shaderCache.has(url)) return this.shaderCache.get(url);
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Failed to load shader: ${url}`);
        const code = await response.text();
        this.shaderCache.set(url, code);
        return code;
    }

    async init() {
        const dpr = Math.min(window.devicePixelRatio, 2);
        this.renderer.setPixelRatio(dpr);
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.toneMapping = THREE.ReinhardToneMapping;
        this.renderer.toneMappingExposure = 1.2;
        document.body.appendChild(this.renderer.domElement);

        this.composer = new EffectComposer(this.renderer, new THREE.WebGLRenderTarget(
            window.innerWidth * dpr, 
            window.innerHeight * dpr, 
            { type: THREE.HalfFloatType, samples: 4 }
        ));
        
        this.composer.addPass(new RenderPass(this.scene, this.camera));
        this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth/2, window.innerHeight/2), 0.5, 0.4, 0.85));
        this.composer.addPass(new OutputPass());

        window.addEventListener('resize', () => {
            const width = window.innerWidth;
            const height = window.innerHeight;
            const dpr = Math.min(window.devicePixelRatio, 2);

            this.camera.aspect = width / height;
            this.camera.updateProjectionMatrix();
            
            this.renderer.setPixelRatio(dpr);
            this.renderer.setSize(width, height);
            this.composer.setSize(width, height);
        });
    }

    start() {
        const loop = () => {
            this.update();
            requestAnimationFrame(loop);
        };
        loop();
    }

    onUpdate(callback) { this.updateHooks.add(callback); }
    addUpdateHook(callback) { this.updateHooks.add(callback); }
    removeUpdateHook(callback) { this.updateHooks.delete(callback); }

    update() {
        const dt = this.clock.getDelta();
        const time = this.clock.getElapsedTime();
        
        for (const hook of this.updateHooks) {
            hook(dt, time);
        }

        this.composer.render(dt);
        return dt;
    }
}
