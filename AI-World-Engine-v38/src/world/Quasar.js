```javascript
export class Quasar {
    constructor(scene, position) {
        this.group = new THREE.Group();
        // Accretion Disk
        const diskGeo = new THREE.RingGeometry(1, 5, 64);
        const diskMat = new THREE.MeshBasicMaterial({ color: 0xff4500, side: THREE.DoubleSide });
        this.disk = new THREE.Mesh(diskGeo, diskMat);
        this.group.add(this.disk);
        this.group.position.copy(position);
    }
    update(time) {
        this.disk.rotation.z += 0.01;
    }
}
```
