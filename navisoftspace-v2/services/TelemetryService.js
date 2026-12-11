export class TelemetryService {
    constructor() {
        this.data = { velocity: 0, position: { x: 0, y: 0, z: 0 } };
    }
    update(data) {
        this.data = { ...this.data, ...data };
    }
    getTelemetry() {
        return this.data;
    }
}
