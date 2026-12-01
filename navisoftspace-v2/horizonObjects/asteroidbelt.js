import * as THREE from 'https://esm.sh/three@0.170.0';

export function createBelt(scene, config = {}) {
    const {
        count = 2500,
        innerRadius = 15000,
        outerRadius = 25000,
        verticalScatter = 1200,
        color = 0x8b7d70,
        size = { min: 15, max: 65 },
        x = 0,
        y = 0,
        z = 0
    } = config;

    // Displace vertices on a subdivided icosahedron so asteroids look like craggy, faceted space rocks
    const geometry = new THREE.IcosahedronGeometry(1, 1);
    const pos = geometry.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const crag = 1.0 + 0.24 * Math.sin(v.x * 4.1 + v.y * 2.7) * Math.cos(v.z * 3.5);
        v.multiplyScalar(crag);
        pos.setXYZ(i, v.x, v.y, v.z);
    }
    geometry.computeVertexNormals();

    // MeshStandardMaterial so asteroids catch directional/point sunlight and cast realistic shading
    const material = new THREE.MeshStandardMaterial({
        color: 0xffffff, // Tinted per-instance via setColorAt
        roughness: 0.88,
        metalness: 0.14
    });

    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.position.set(x, y, z);
    mesh.frustumCulled = false;

    const dummy = new THREE.Object3D();
    const baseColor = new THREE.Color(color);
    const instanceColor = new THREE.Color();

    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const radius = innerRadius + Math.random() * (outerRadius - innerRadius);

        dummy.position.set(
            Math.cos(angle) * radius,
            (Math.random() - 0.5) * verticalScatter,
            Math.sin(angle) * radius
        );

        const baseScale = size.min + Math.random() * (size.max - size.min);
        // Non-uniform triaxial scaling for irregular asteroid silhouettes
        dummy.scale.set(
            baseScale * (0.7 + Math.random() * 0.6),
            baseScale * (0.6 + Math.random() * 0.5),
            baseScale * (0.7 + Math.random() * 0.6)
        );

        dummy.rotation.set(
            Math.random() * Math.PI * 2,
            Math.random() * Math.PI * 2,
            Math.random() * Math.PI * 2
        );

        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);

        // Carbonaceous (C-type), Silicaceous (S-type), and Metallic (M-type) mineral variation
        instanceColor.copy(baseColor).offsetHSL(
            (Math.random() - 0.5) * 0.04,
            (Math.random() - 0.5) * 0.15,
            (Math.random() - 0.5) * 0.22
        );
        mesh.setColorAt(i, instanceColor);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();

    const orbitalSpeed = config.orbitalSpeed ?? 0.00004;
    const updateRoutine = () => {
        mesh.rotation.y += orbitalSpeed;
    };

    mesh.name = config.name || 'Asteroid Field';
    mesh.userData = {
        type: config.type || 'asteroid_belt',
        innerRadius,
        outerRadius,
        name: mesh.name,
        info: config.info || 'Dense orbital debris field composed of carbonaceous and metallic planetesimals.',
        sound: config.sound || 'ASTEROID_BELT',
        update: updateRoutine
    };
    mesh.onUpdate = updateRoutine;

    if (scene && typeof scene.add === 'function') {
        scene.add(mesh);
    }
    return mesh;
}
