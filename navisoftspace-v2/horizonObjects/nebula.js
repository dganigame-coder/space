import * as THREE from 'https://esm.sh/three@0.170.0';

const NebulaPlasmaVertex = /* glsl */`
    varying vec2 vUv;
    varying vec3 vWorldPos;
    void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
    }
`;

const NebulaPlasmaFragment = /* glsl */`
    uniform float uTime;
    uniform vec3 uColor1;
    uniform vec3 uColor2;
    uniform vec3 uColorCore;
    uniform float uSeed;
    uniform float uOpacity;

    varying vec2 vUv;
    varying vec3 vWorldPos;

    float hash(vec2 p) {
        return fract(sin(dot(p + uSeed, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
        );
    }

    float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, -0.6, 0.6, 0.8);
        for (int i = 0; i < 6; i++) {
            v += a * noise(p);
            p = rot * p * 2.05;
            a *= 0.5;
        }
        return v;
    }

    void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float radialDist = length(centered);
        // Smooth radial falloff so plane edges are 100% invisible
        float radialMask = pow(clamp(1.0 - radialDist, 0.0, 1.0), 2.2);
        if (radialMask <= 0.002) discard;

        vec2 uv = vUv * 3.5;
        // Domain-warped cosmic dust & ionized gas filaments
        vec2 q = vec2(
            fbm(uv + vec2(0.0, uTime * 0.015)),
            fbm(uv + vec2(5.2, -uTime * 0.012))
        );
        vec2 r = vec2(
            fbm(uv + 3.2 * q + vec2(1.7, 9.2) + uTime * 0.01),
            fbm(uv + 3.2 * q + vec2(8.3, 2.8) - uTime * 0.008)
        );
        float f = fbm(uv + 2.8 * r);

        // Dark dust lanes carved into bright emission gas
        float dustLane = smoothstep(0.28, 0.72, f);
        float hotCore = pow(clamp(1.0 - radialDist * 1.3, 0.0, 1.0), 3.0) * f;

        vec3 gasColor = mix(uColor1, uColor2, clamp(length(q) * 0.9, 0.0, 1.0));
        gasColor = mix(gasColor, uColorCore, clamp(hotCore * 1.4, 0.0, 1.0));

        // Soft camera proximity fade so flying directly through the nebula feels volumetric without hard clipping
        float camDist = distance(cameraPosition, vWorldPos);
        float nearFade = smoothstep(50.0, 2500.0, camDist);

        float alpha = radialMask * dustLane * uOpacity * nearFade;
        if (alpha <= 0.003) discard;

        gl_FragColor = vec4(gasColor * (1.15 + hotCore * 0.8), alpha);
    }
`;

export function createNebula(scene, config = {}) {
    const group = new THREE.Group();
    const spread = config.spread || 80000;
    const count = Math.min(config.count || 18, 36); // High-detail FBM layers need far fewer draw calls than tiny sprites
    const colors = (config.colors && config.colors.length > 0)
        ? config.colors
        : [0xff5599, 0x33bbff, 0xffaa66];

    const c1 = new THREE.Color(colors[0]);
    const c2 = new THREE.Color(colors[1] || colors[0]);
    const cCore = new THREE.Color(colors[2] || 0xfff0dd);

    const cloudLayers = [];
    const planeGeo = new THREE.PlaneGeometry(1, 1);

    // 1. Volumetric Multi-Layer FBM Gas & Dust Clouds
    for (let i = 0; i < count; i++) {
        const layerSize = (config.size || spread * 0.9) * (0.65 + Math.random() * 0.85);
        const mat = new THREE.ShaderMaterial({
            vertexShader: NebulaPlasmaVertex,
            fragmentShader: NebulaPlasmaFragment,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            uniforms: {
                uTime: { value: 0 },
                uColor1: { value: c1.clone().offsetHSL((Math.random() - 0.5) * 0.05, 0, 0) },
                uColor2: { value: c2.clone().offsetHSL((Math.random() - 0.5) * 0.05, 0, 0) },
                uColorCore: { value: cCore },
                uSeed: { value: Math.random() * 100.0 },
                uOpacity: { value: 0.24 + Math.random() * 0.16 }
            }
        });

        const mesh = new THREE.Mesh(planeGeo, mat);
        const phi = Math.random() * Math.PI * 2;
        const theta = Math.acos(2 * Math.random() - 1);
        const radius = Math.cbrt(Math.random()) * spread * 0.48;

        mesh.position.set(
            Math.sin(theta) * Math.cos(phi) * radius,
            Math.sin(theta) * Math.sin(phi) * radius * 0.65,
            Math.cos(theta) * radius
        );
        mesh.scale.set(layerSize, layerSize, 1);
        mesh.rotation.set(
            (Math.random() - 0.5) * 1.2,
            (Math.random() - 0.5) * 1.2,
            Math.random() * Math.PI * 2
        );

        group.add(mesh);
        cloudLayers.push({
            mesh,
            mat,
            rotSpeed: (Math.random() - 0.5) * 0.00015,
            billboard: i % 2 === 0 // Half billboard toward camera, half fixed 3D structural filaments
        });
    }

    // 2. Embedded Protostar Cluster inside the Nebula Core
    const starCount = Math.min(180, Math.max(40, count * 8));
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
        const r = Math.pow(Math.random(), 1.6) * spread * 0.45;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.6;
        starPos[i * 3 + 2] = r * Math.cos(phi);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
        color: cCore,
        size: Math.max(120, spread * 0.006),
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const embeddedStars = new THREE.Points(starGeo, starMat);
    group.add(embeddedStars);

    // 3. Internal Ionizing Light Source
    const coreLight = new THREE.PointLight(c1.clone().lerp(cCore, 0.4), 6, spread * 2.5);
    group.add(coreLight);

    const updateRoutine = (timeElapsed = performance.now()) => {
        const tSec = timeElapsed * 0.001;
        for (let i = 0; i < cloudLayers.length; i++) {
            const layer = cloudLayers[i];
            layer.mat.uniforms.uTime.value = tSec;
            if (layer.billboard && scene && scene.camera) {
                layer.mesh.quaternion.copy(scene.camera.quaternion);
                layer.mesh.rotateZ(tSec * layer.rotSpeed * 60 + i);
            } else {
                layer.mesh.rotation.z += layer.rotSpeed;
            }
        }
    };

    group.name = config.name || 'Emission Nebula';
    group.r = spread * 1.4;
    group.radius = spread * 1.4;
    group.position.set(config.x || 0, config.y || 0, config.z || 0);

    group.userData = {
        type: 'nebula',
        r: spread * 1.4,
        radius: spread * 1.4,
        name: group.name,
        info: config.info || 'Ionized hydrogen-alpha & oxygen-III stellar nursery.',
        sound: config.sound || 'NEBULA_HUM',
        isBreathing: false,
        update: updateRoutine
    };
    group.onUpdate = updateRoutine;

    if (scene && typeof scene.add === 'function') {
        scene.add(group);
    }

    return group;
}
