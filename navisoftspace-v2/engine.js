import * as THREE from 'https://esm.sh/three@0.170.0';
import { EffectComposer } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/OutputPass.js';

export async function initEngine(scene, camera, options = {}) {
    const renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: "high-performance",
        logarithmicDepthBuffer: true
    });

    const dpr = Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = THREE.ReinhardToneMapping;
    renderer.toneMappingExposure = 1.2;
    
    document.body.appendChild(renderer.domElement);

    // Performance Monitor Overlay
    const perfDisplay = document.createElement('div');
    perfDisplay.style.position = 'absolute';
    perfDisplay.style.top = '10px';
    perfDisplay.style.left = '10px';
    perfDisplay.style.color = '#00ff00';
    perfDisplay.style.fontFamily = 'monospace';
    perfDisplay.style.pointerEvents = 'none';
    document.body.appendChild(perfDisplay);

    const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(
        window.innerWidth * dpr, 
        window.innerHeight * dpr, 
        { type: THREE.HalfFloatType, samples: 4 }
    ));

    const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth/2, window.innerHeight/2), 0.5, 0.4, 0.85);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    const clock = new THREE.Clock();

    window.addEventListener('resize', () => {
        const width = window.innerWidth;
        const height = window.innerHeight;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
        composer.setSize(width, height);
    });

    return { 
        renderer, 
        composer, 
        bloomPass,
        run: (updateCallback) => {
            const animate = () => {
                requestAnimationFrame(animate);
                const dt = clock.getDelta();
                
                if (updateCallback) updateCallback(dt);
                
                composer.render();
                
                if (Math.random() > 0.9) perfDisplay.innerText = `FPS: ${Math.round(1/dt)}`;
            };
            animate();
        }
    };
}
