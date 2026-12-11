import { Engine } from './engine.js';

const engine = new Engine();

engine.init().then(() => {
    const canvas = engine.renderer.domElement;

    const resizeObserver = new ResizeObserver(entries => {
        for (let entry of entries) {
            const { width, height } = entry.contentRect;
            engine.shaderMaterial.uniforms.uResolution.value.set(width, height);
        }
    });

    resizeObserver.observe(canvas.parentElement || canvas);

    engine.onUpdate((deltaTime, time) => {
        engine.shaderMaterial.uniforms.uTime.value = time;
    });
    
    engine.start();
});
