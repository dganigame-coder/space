```javascript
import * as THREE from 'https://esm.sh/three@0.170.0';
import { EffectComposer } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/OutputPass.js';

export async function initEngine(options = {}) {
    const renderer = new THREE.WebGLRenderer({
        antialias: false, // Turned off for performance; handled by SMAA/FXAA later
        powerPreference: "high-performance",
        logarithmicDepthBuffer: true
    });

    // 4K Scaling logic
    const dpr = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ReinhardToneMapping; // Better for space contrast
    renderer.toneMappingExposure = 1.2;
    
    document.body.appendChild(renderer.domElement);

    // Composer with HalfFloat for HDR
    const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(
        window.innerWidth * dpr, 
        window.innerHeight * dpr, 
        { type: THREE.HalfFloatType, samples: 4 }
    ));

    // Bloom optimized for 4K
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth/2, window.innerHeight/2), 0.5, 0.4, 0.85);
    composer.addPass(new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera()));
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    return { renderer, composer, bloomPass };
}
```
