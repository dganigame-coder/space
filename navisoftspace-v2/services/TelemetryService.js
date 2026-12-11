```javascript
export class TelemetryService {
    constructor() {
        this.data = { position: { x: 0, y: 0, z: 0 }, velocity: 0, target: null };
    }
    update(pilot) {
        this.data.position = pilot.position;
        this.data.velocity = pilot.velocity;
        this.data.target = pilot.currentTarget;
    }
    getTelemetry() {
        return this.data;
    }
}
```
