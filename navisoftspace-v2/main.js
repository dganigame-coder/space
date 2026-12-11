```javascript
import { Engine } from './engine.js';

const engine = new Engine();

// Initialize engine and register custom shader uniform updates
engine.init().then(() => {
    // Optimized: Resolution update moved to resize listener
    const updateResolution = () => {
        engine.shaderMaterial.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
    };
    
    window.addEventListener('resize', updateResolution);
    updateResolution(); // Initial call

    engine.onUpdate((deltaTime, time) => {
        // Pixel Alchemist: Only time-dependent uniforms per frame
        engine.shaderMaterial.uniforms.uTime.value = time;
    });
    
    engine.start();
});
```
