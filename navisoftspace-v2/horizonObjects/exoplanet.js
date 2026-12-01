import * as THREE from 'https://esm.sh/three@0.170.0';

/**
 * Single Exoplanet Factory (Returns a THREE.Group)
 */
export function createExoplanet(scene, config = {}) {
    const group = new THREE.Group();
    const loader = new THREE.TextureLoader();

    const planetName = config.name || 'Exoplanet';
    const radius = config.radius || config.r || 600;
    const segments = config.segments || 96;

    const posX = config.x || 0;
    const posY = config.y || 0;
    const posZ = config.z || 0;

    const bodyRotationSpeed = config.rotationSpeed ?? 0.001;
    const cloudRotationSpeed = config.cloudSpeed ?? 0.0014;
    const axialTilt = config.axialTilt ?? 0.12;

    const mainColor = new THREE.Color(config.color !== undefined ? config.color : 0xffffff);

    // 1. Surface Material & Mesh
    const matOptions = {
        roughness: config.roughness ?? 0.65,
        metalness: config.metalness ?? 0.08
    };

    if (config.color !== undefined && !config.textureMap) {
        matOptions.color = mainColor;
    } else {
        const texUrl = config.textureMap || 'https://cdn.jsdelivr.net/gh/dganigame-coder/space/navisoftspace/planets/texture/2k_mars.jpg';
        const map = loader.load(texUrl);
        map.colorSpace = THREE.SRGBColorSpace;
        matOptions.map = map;

        if (config.normalMap) {
            matOptions.normalMap = loader.load(config.normalMap);
            matOptions.normalScale = new THREE.Vector2(1.5, 1.5);
        }
        if (config.roughnessMap) {
            matOptions.roughnessMap = loader.load(config.roughnessMap);
        }
        if (config.color !== undefined) {
            matOptions.color = mainColor;
        }
    }

    const planetMat = new THREE.MeshStandardMaterial(matOptions);
    const planetGeo = new THREE.SphereGeometry(radius, segments, segments);
    const planetBody = new THREE.Mesh(planetGeo, planetMat);
    planetBody.name = "planetBody";
    group.add(planetBody);

    // 2. Volumetric Cloud Layer
    let cloudsMesh = null;
    if (config.hasClouds !== false) {
        const cloudGeo = new THREE.SphereGeometry(radius * 1.018, segments, segments);
        const cloudTex = loader.load(config.cloudMap || 'https://cdn.jsdelivr.net/gh/dganigame-coder/space/navisoftspace/planets/texture/2k_venus_atmosphere.jpg');
        cloudTex.colorSpace = THREE.SRGBColorSpace;
        const cloudMat = new THREE.MeshStandardMaterial({
            map: cloudTex,
            transparent: true,
            opacity: config.cloudOpacity ?? 0.65,
            blending: THREE.NormalBlending,
            depthWrite: false
        });
        cloudsMesh = new THREE.Mesh(cloudGeo, cloudMat);
        cloudsMesh.name = "planetClouds";
        group.add(cloudsMesh);
    }

    // 3. Rayleigh Atmosphere Scattering Halo (True World-Space View-Vector Fresnel)
    let haloMesh = null;
    if (config.hasAtmosphere !== false) {
        const atmosColorHex = config.atmosColor || 0x38d9ff;
        const atmosGeo = new THREE.SphereGeometry(radius * 1.11, segments, segments);

        const atmosMat = new THREE.ShaderMaterial({
            vertexShader: /* glsl */`
                varying vec3 vNormalWorld;
                varying vec3 vWorldPos;
                void main() {
                    vec4 worldPos = modelMatrix * vec4(position, 1.0);
                    vWorldPos = worldPos.xyz;
                    vNormalWorld = normalize(mat3(modelMatrix) * normal);
                    gl_Position = projectionMatrix * viewMatrix * worldPos;
                }
            `,
            fragmentShader: /* glsl */`
                varying vec3 vNormalWorld;
                varying vec3 vWorldPos;
                uniform vec3 color;
                uniform float opacity;
                void main() {
                    vec3 viewDir = normalize(cameraPosition - vWorldPos);
                    // BackSide normal points outward; dot(vNormalWorld, viewDir) is negative on silhouette
                    float rim = clamp(1.0 + dot(normalize(vNormalWorld), viewDir), 0.0, 1.0);
                    float intensity = pow(rim, 3.2);
                    gl_FragColor = vec4(color * 1.4, intensity * opacity);
                }
            `,
            uniforms: {
                color: { value: new THREE.Color(atmosColorHex) },
                opacity: { value: config.atmosOpacity ?? 0.75 }
            },
            blending: THREE.AdditiveBlending,
            side: THREE.BackSide,
            transparent: true,
            depthWrite: false
        });

        haloMesh = new THREE.Mesh(atmosGeo, atmosMat);
        haloMesh.name = "planetHalo";
        haloMesh.r = radius * 1.11;
        haloMesh.radius = radius * 1.11;
        haloMesh.color = new THREE.Color(atmosColorHex);
        group.add(haloMesh);
    }

    // 4. Optional Planetary Ring System
    if (config.hasRings) {
        const innerR = radius * (config.ringInner || 1.35);
        const outerR = radius * (config.ringOuter || 2.35);
        const ringGeo = new THREE.RingGeometry(innerR, outerR, 128, 4);
        const ringMat = new THREE.ShaderMaterial({
            uniforms: {
                uColor: { value: new THREE.Color(config.ringColor || 0xd8c5a8) },
                uInner: { value: innerR },
                uOuter: { value: outerR }
            },
            vertexShader: /* glsl */`
                varying vec3 vLocalPos;
                void main() {
                    vLocalPos = position;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: /* glsl */`
                uniform vec3 uColor;
                uniform float uInner;
                uniform float uOuter;
                varying vec3 vLocalPos;
                void main() {
                    float r = length(vLocalPos.xy);
                    float t = clamp((r - uInner) / (uOuter - uInner), 0.0, 1.0);
                    float bands = 0.65 + 0.35 * sin(t * 70.0) * cos(t * 23.0);
                    // Cassini-style resonance gap
                    float gap = smoothstep(0.58, 0.61, t) + (1.0 - smoothstep(0.53, 0.56, t));
                    float edge = smoothstep(0.0, 0.06, t) * smoothstep(1.0, 0.9, t);
                    float alpha = clamp(bands * gap * edge * 0.75, 0.0, 1.0);
                    if (alpha < 0.01) discard;
                    gl_FragColor = vec4(uColor * bands, alpha);
                }
            `,
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = Math.PI / 2;
        group.add(ringMesh);
    }

    group.name = `${planetName}_Group`;
    group.position.set(posX, posY, posZ);
    group.rotation.z = axialTilt;

    group.r = radius;
    group.radius = radius;
    group.color = mainColor;
    group.material = planetMat;

    group.userData = {
        type: 'exoplanet',
        name: planetName,
        info: config.info || `Confirmed extrasolar world (${planetName}).`,
        radius: radius,
        r: radius,
        color: mainColor
    };

    const updateRoutine = () => {
        if (planetBody) planetBody.rotation.y += bodyRotationSpeed;
        if (cloudsMesh) cloudsMesh.rotation.y += cloudRotationSpeed;
    };

    group.onUpdate = updateRoutine;
    group.update = updateRoutine;

    if (scene && typeof scene.add === 'function') {
        scene.add(group);
    }

    return group;
}
