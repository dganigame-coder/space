import * as THREE from 'https://esm.sh/three@0.170.0';

export function createBlackHole(scene, config = {}) {
    const group = new THREE.Group();
    const radius = config.size || config.radius || 50000;

    // =========================================================
    // 1. EVENT HORIZON SHADOW (Absolute Light Trap)
    // =========================================================
    const coreGeo = new THREE.SphereGeometry(radius, 96, 96);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    // =========================================================
    // 2. RELATIVISTIC PHOTON RING & EINSTEIN HALO
    // =========================================================
    const photonGeo = new THREE.SphereGeometry(radius * 1.18, 96, 96);
    const photonMat = new THREE.ShaderMaterial({
        uniforms: {
            uColorCore: { value: new THREE.Color(0xfff5e4) },
            uColorEdge: { value: new THREE.Color(0xff7722) },
            uTime: { value: 0.0 }
        },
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
            uniform vec3 uColorCore;
            uniform vec3 uColorEdge;
            uniform float uTime;
            varying vec3 vNormalWorld;
            varying vec3 vWorldPos;

            void main() {
                vec3 viewDir = normalize(cameraPosition - vWorldPos);
                // Grazing angle at the photon sphere silhouette
                float ndotv = abs(dot(normalize(vNormalWorld), viewDir));
                float rim = pow(clamp(1.0 - ndotv, 0.0, 1.0), 4.5);

                // Relativistic frame-dragging shimmer around the photon orbit
                float angle = atan(vNormalWorld.y, vNormalWorld.x);
                float shimmer = 0.85 + 0.15 * sin(angle * 6.0 - uTime * 3.5);

                // Doppler asymmetry (left/approaching side hotter & brighter)
                float doppler = clamp(0.65 + 0.55 * vNormalWorld.x, 0.35, 1.45);

                vec3 col = mix(uColorEdge, uColorCore, pow(rim, 1.8)) * doppler * shimmer * 3.2;
                float alpha = smoothstep(0.05, 0.95, rim);
                gl_FragColor = vec4(col, alpha);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.BackSide
    });
    const photonRing = new THREE.Mesh(photonGeo, photonMat);
    group.add(photonRing);

    // =========================================================
    // 3. 4K PROCEDURAL TURBULENT ACCRETION DISK (EQUATORIAL)
    // =========================================================
    const diskGeo = new THREE.RingGeometry(radius * 1.45, radius * 6.5, 192, 96);

    const diskShaderFragment = /* glsl */`
        uniform float uTime;
        uniform vec3 uHotColor;
        uniform vec3 uMidColor;
        uniform vec3 uCoolColor;
        uniform float uSpinDir;
        varying vec2 vUv;
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;

        float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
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
            mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
            for (int i = 0; i < 6; i++) {
                v += a * noise(p);
                p = rot * p * 2.03;
                a *= 0.5;
            }
            return v;
        }

        void main() {
            // Normalized radial coordinate [0..1] across the ring
            float rLen = length(vLocalPos.xy);
            float innerR = ${ (radius * 1.45).toFixed(1) };
            float outerR = ${ (radius * 6.5).toFixed(1) };
            float t = clamp((rLen - innerR) / (outerR - innerR), 0.0, 1.0);

            float angle = atan(vLocalPos.y, vLocalPos.x);

            // Keplerian differential rotation (inner plasma orbits much faster than outer plasma)
            float angularVel = (2.8 / (0.35 + t)) * uSpinDir;
            float twistedAngle = angle + uTime * angularVel - log(0.2 + t) * 3.5;

            // Multi-octave domain-warped filaments
            vec2 flowCoord = vec2(twistedAngle * 3.0, t * 14.0 - uTime * 0.4);
            float warp = fbm(flowCoord * 1.5);
            float filaments = fbm(flowCoord + vec2(warp * 2.2, -warp * 1.4));
            float fineRings = 0.75 + 0.25 * sin(t * 55.0 + filaments * 6.0);

            float density = clamp(filaments * fineRings * 1.45, 0.0, 1.5);

            // Relativistic Doppler beaming based on tangent velocity vs camera line-of-sight
            vec3 tangent = normalize(vec3(-sin(angle), 0.0, cos(angle)));
            vec3 toCam = normalize(cameraPosition - vWorldPos);
            float doppler = pow(clamp(1.0 + dot(tangent, toCam) * 0.55, 0.35, 1.75), 1.6);

            // Blackbody temperature gradient from white-hot ISCO to deep ember outer edge
            vec3 tempColor = mix(uHotColor, uMidColor, smoothstep(0.0, 0.32, t));
            tempColor = mix(tempColor, uCoolColor, smoothstep(0.32, 0.95, t));

            // Inner photon-ring boost
            float iscoGlow = exp(-t * 9.0) * 1.6;
            vec3 finalColor = (tempColor * density + uHotColor * iscoGlow) * doppler * 2.1;

            float edgeFade = smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.62, t);
            float alpha = clamp(edgeFade * (density * 0.85 + 0.15), 0.0, 1.0);

            if (alpha < 0.005) discard;
            gl_FragColor = vec4(finalColor, alpha);
        }
    `;

    const diskVertexShader = /* glsl */`
        varying vec2 vUv;
        varying vec3 vLocalPos;
        varying vec3 vWorldPos;
        void main() {
            vUv = uv;
            vLocalPos = position;
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldPos = worldPos.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
    `;

    const diskMat = new THREE.ShaderMaterial({
        uniforms: {
            uTime: { value: 0.0 },
            uHotColor: { value: new THREE.Color(0xffffff) },
            uMidColor: { value: new THREE.Color(0xffbe7b) },
            uCoolColor: { value: new THREE.Color(0x4a1204) },
            uSpinDir: { value: 1.0 }
        },
        vertexShader: diskVertexShader,
        fragmentShader: diskShaderFragment,
        transparent: true,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const accretionDisk = new THREE.Mesh(diskGeo, diskMat);
    accretionDisk.rotation.x = Math.PI / 2;
    group.add(accretionDisk);

    // =========================================================
    // 4. GRAVITATIONALLY LENSED EINSTEIN ARCH (BILLBOARDED WARP)
    // =========================================================
    // Simulates light from the far side of the disk bending over & under the shadow
    const lensGeo = new THREE.RingGeometry(radius * 1.12, radius * 3.4, 160, 48);
    const lensMat = diskMat.clone();
    lensMat.uniforms.uSpinDir.value = -0.85;
    lensMat.uniforms.uMidColor.value = new THREE.Color(0xffd2a6);

    const lensingArch = new THREE.Mesh(lensGeo, lensMat);
    lensingArch.scale.set(1.02, 1.16, 1.0);
    group.add(lensingArch);

    // =========================================================
    // 5. LIGHTING & UNIFIED ANIMATION LOOP
    // =========================================================
    const light = new THREE.PointLight(0xffddb0, 18, radius * 250);
    group.add(light);

    const updateRoutine = (timeElapsed = performance.now()) => {
        const tSec = timeElapsed * 0.001;
        diskMat.uniforms.uTime.value = tSec * 0.45;
        lensMat.uniforms.uTime.value = tSec * 0.55;
        photonMat.uniforms.uTime.value = tSec;

        accretionDisk.rotation.z -= 0.0008;

        // Orient the Einstein lensing arch toward the camera while keeping its equatorial roll locked
        if (scene && scene.camera) {
            lensingArch.quaternion.copy(scene.camera.quaternion);
        }
    };

    group.name = config.name || 'Gargantua Singularity';
    group.r = radius * 16;
    group.radius = radius * 16;
    group.userData = {
        type: 'blackhole',
        name: group.name,
        info: config.info || 'Supermassive Kerr black hole with relativistic accretion disk and gravitational lensing.',
        r: radius * 16,
        radius: radius * 16,
        update: updateRoutine
    };
    group.onUpdate = updateRoutine;

    group.position.set(config.x || 0, config.y || 0, config.z || 0);
    if (scene && typeof scene.add === 'function') {
        scene.add(group);
    }

    group.traverse((child) => {
        if (child.isMesh) child.frustumCulled = false;
    });

    return group;
}
