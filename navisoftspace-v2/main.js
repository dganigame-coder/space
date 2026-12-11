import { Engine } from './engine.js';

const engine = new Engine();

function animate() {
    requestAnimationFrame(animate);
    engine.update();
}

engine.init().then(() => {
    console.log("NaviSoftSpace Engine Initialized.");
    animate();
});
