import * as THREE from 'https://esm.sh/three@0.170.0';
import { EffectComposer } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/OutputPass.js';

export class Engine {
    constructor(scene, camera) {
        this.scene = scene;
        this.camera = camera;
        this.renderer = new THREE.WebGLRenderer({ 
            antialias: false, 
            powerPreference: "high-performance", 
            logarithmicDepthBuffer: true 
        });
        this.composer = null;
        this.clock = new THREE.Clock();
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
            this.camera.aspect = width / height;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(width, height);
            this.composer.setSize(width, height);
        });
    }

    update() {
        const dt = this.clock.getDelta();
        this.composer.render(dt);
        return dt;
    }
}
