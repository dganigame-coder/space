```javascript
import { Engine } from './engine.js';

const engine = new Engine();

// Initialize engine and register custom shader uniform updates
engine.init().then(() => {
    engine.onUpdate((deltaTime, time) => {
        // Pixel Alchemist: Uniform update hook
        engine.shaderMaterial.uniforms.uTime.value = time;
        engine.shaderMaterial.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
    });
    
    engine.start();
});
```
