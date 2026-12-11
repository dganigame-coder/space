import { Engine } from './engine.js';

const engine = new Engine();

engine.init().then(() => {
    const canvas = engine.renderer?.domElement;
    if (!canvas) return;

    const resizeObserver = new ResizeObserver(entries => {
        for (let entry of entries) {
            const { width, height } = entry.contentRect;
            // Use optional chaining to prevent crash if material isn't ready
            if (engine.shaderMaterial?.uniforms?.uResolution) {
                engine.shaderMaterial.uniforms.uResolution.value.set(width, height);
            }
        }
    });

    resizeObserver.observe(canvas.parentElement || canvas);

    // Verify onUpdate exists before calling
    if (typeof engine.onUpdate === 'function') {
        engine.onUpdate((deltaTime, time) => {
            if (engine.shaderMaterial?.uniforms?.uTime) {
                engine.shaderMaterial.uniforms.uTime.value = time;
            }
        });
    } else {
        console.error("Engine: onUpdate method is missing or not a function.");
    }
    
    engine.start();
});
