import * as THREE from 'https://esm.sh/three@0.170.0';

export function createInterstellarAnomaly(scene, config = {}) {
    const anomalyGroup = new THREE.Group();

    // 1. Hyper-realistic Cigar-Shaped Interstellar Asteroid ('Oumuamua 1I/2017 U1)
    const rockGeo = new THREE.SphereGeometry(150, 96, 96);
    const pos = rockGeo.attributes.position;
    const v = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const dir = v.clone().normalize();
        // Multi-frequency ridged terrain + micro-cratering
        const ridge = Math.sin(dir.x * 5.0) * Math.cos(dir.y * 4.5) * 14.0;
        const crater = Math.sin(dir.z * 11.0 + dir.x * 7.0) * 5.5;
        v.addScaledVector(dir, ridge + crater);
        pos.setXYZ(i, v.x, v.y, v.z);
    }
    rockGeo.computeVertexNormals();

    const rockMat = new THREE.MeshStandardMaterial({
        color: 0x3b2822, // Tholin-rich irradiated carbonaceous reddish-brown
        roughness: 0.88,
        metalness: 0.16
    });

    const oumuamuaMesh = new THREE.Mesh(rockGeo, rockMat);
    oumuamuaMesh.name = "oumuamuaMesh";
    oumuamuaMesh.scale.set(0.85, 1.0, 8.5);
    anomalyGroup.add(oumuamuaMesh);

    // 2. Soft Outgassing Ion Coma Marker
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0.0, 'rgba(190, 220, 255, 0.75)');
    gradient.addColorStop(0.3, 'rgba(90, 145, 255, 0.22)');
    gradient.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);

    const dynamicTexture = new THREE.CanvasTexture(canvas);
    const hazeMat = new THREE.SpriteMaterial({
        map: dynamicTexture,
        color: 0xaaccff,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const hazeSprite = new THREE.Sprite(hazeMat);
    hazeSprite.scale.set(3200, 3200, 1);
    anomalyGroup.add(hazeSprite);

    const updateRoutine = (time = performance.now()) => {
        // Chaotic non-principal axis tumbling characteristic of 1I/'Oumuamua
        oumuamuaMesh.rotation.x = time * 0.00018;
        oumuamuaMesh.rotation.y = time * 0.00032;
        oumuamuaMesh.rotation.z = Math.sin(time * 0.0001) * 0.35;
    };

    const targetName = config.name || "1I/'Oumuamua — Interstellar Wanderer";
    const collisionRadius = config.r || 1350; // Matches elongated 150 * 8.5 cigar envelope

    anomalyGroup.name = targetName;
    anomalyGroup.r = collisionRadius;
    anomalyGroup.radius = collisionRadius;
    anomalyGroup.userData = {
        type: 'solid',
        name: targetName,
        info: config.info || 'First confirmed interstellar object passing through the Solar System on a hyperbolic trajectory.',
        r: collisionRadius,
        radius: collisionRadius,
        innerRadius: config.innerRadius || 0,
        outerRadius: config.outerRadius || 50000,
        update: updateRoutine
    };
    anomalyGroup.onUpdate = updateRoutine;

    anomalyGroup.position.set(config.x || 0, config.y || 0, config.z || 0);
    if (scene && typeof scene.add === 'function') {
        scene.add(anomalyGroup);
    }
    return anomalyGroup;
}
