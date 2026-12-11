export class SpaceEngine {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.entities = [];
    }
    
    update() {
        requestAnimationFrame(() => this.update());
    }
}
const engine = new SpaceEngine('simCanvas');
engine.update();
