```javascript
import { Engine } from './engine.js';
import * as THREE from 'https://esm.sh/three@0.170.0';

const engine = new Engine();

const shaderMaterial = new THREE.ShaderMaterial({
    uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }
    },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position, 1.0); }`,
    fragmentShader: `uniform float uTime; uniform vec2 uResolution; void main() { vec2 uv = gl_FragCoord.xy/uResolution; gl_FragColor = vec4(uv, 0.5 + 0.5*sin(uTime), 1.0); }`
});

engine.init().then(() => {
    engine.initFullScreenQuad(shaderMaterial);
    
    // Override or hook into the engine's render loop to update uniforms
    const originalRender = engine.render;
    engine.render = (time) => {
        shaderMaterial.uniforms.uTime.value = time * 0.001;
        if (originalRender) originalRender.call(engine, time);
    };

    engine.start();
});
```
