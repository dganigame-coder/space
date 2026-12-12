```javascript
export class Pulsar {
    constructor(scene, position) {
        this.group = new THREE.Group();
        this.geometry = new THREE.SphereGeometry(0.5, 32, 32);
        this.material = new THREE.MeshBasicMaterial({ color: 0x00ffff });
        this.mesh = new THREE.Mesh(this.geometry, this.material);
        this.group.add(this.mesh);
        this.group.position.copy(position);
        
        // Beam logic
        this.beam = new THREE.SpotLight(0x00ffff, 2);
        this.beam.angle = Math.PI / 6;
        this.group.add(this.beam);
    }
    update(time) {
        this.group.rotation.y += 0.1; // Rapid rotation for pulsar effect
    }
}
```
