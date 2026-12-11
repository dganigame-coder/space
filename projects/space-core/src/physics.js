export class PhysicsEngine {
    constructor(gravity = 0.1) {
        this.gravity = gravity;
    }
    applyGravity(entity) {
        entity.vy += this.gravity;
        entity.y += entity.vy;
    }
}
