import { Engine } from './engine.js';
import { EventManager } from './EventManager.js';
import * as THREE from 'https://esm.sh/three@0.170.0';

const engine = new Engine();
const eventManager = new EventManager();

const shaderMaterial = new THREE.ShaderMaterial({
    uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }
    },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime; uniform vec2 uResolution; void main() { vec2 uv = gl_FragCoord.xy/uResolution; gl_FragColor = vec4(uv, 0.5 + 0.5*sin(uTime), 1.0); }`
});

engine.init().then(() => {
    // Attach eventManager to engine for global access
    engine.events = eventManager;
    
    engine.initFullScreenQuad(shaderMaterial);
    
    engine.registerUpdate('shaderUniforms', (delta) => {
        shaderMaterial.uniforms.uTime.value += delta;
    }, 100);

    engine.start();
});
