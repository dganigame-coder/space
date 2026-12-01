import * as THREE from 'https://esm.sh/three@0.170.0';

const HeliopauseShader = {
    uniforms: {
        uTime: { value: 0 },
        uRadius: { value: 0 },
        uColorInner: { value: new THREE.Color(0x0055ff) },
        uColorOuter: { value: new THREE.Color(0xff22aa) },
        uOpacity: { value: 0.65 },
        uFadeDistance: { value: 50000000 }
    },
    vertexShader: /* glsl */`
        varying vec2 vUv;
        varying vec3 vNormalWorld;
        varying vec3 vWorldPosition;

        void main() {
            vUv = uv;
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldPosition = worldPos.xyz;
            vNormalWorld = normalize(mat3(modelMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
    `,
    fragmentShader: /* glsl */`
        uniform float uTime;
        uniform vec3 uColorInner;
        uniform vec3 uColorOuter;
        uniform float uOpacity;
        uniform float uFadeDistance;

        varying vec2 vUv;
        varying vec3 vNormalWorld;
        varying vec3 vWorldPosition;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        float noise(vec2 p) {
            vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(
                mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
                f.y
            );
        }
        float fbm(vec2 p) {
            float v = 0.0; float a = 0.5; vec2 shift = vec2(100.0);
            mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
            for (int i = 0; i < 5; ++i) {
                v += a * noise(p);
                p = rot * p * 2.0 + shift;
                a *= 0.5;
            }
            return v;
        }

        void main() {
            float distToCam = distance(cameraPosition, vWorldPosition);
            float proximityFade = 1.0 - smoothstep(0.0, uFadeDistance, distToCam);
            if (proximityFade <= 0.005) discard;

            vec3 normal = normalize(vNormalWorld);
            vec3 viewDir = normalize(cameraPosition - vWorldPosition);
            float rim = 1.0 - abs(dot(viewDir, normal));
            float smoothRim = smoothstep(0.45, 1.0, rim);
            float coreRim = pow(rim, 3.0);

            // Bow-shock solar wind plasma ripples
            vec2 flowUv = vUv * 10.0;
            flowUv.y -= uTime * 0.08;
            flowUv.x += sin(uTime * 0.04) * 0.5;
            float turbulence = fbm(flowUv + fbm(flowUv * 2.0));

            vec3 plasmaColor = mix(uColorInner, uColorOuter, turbulence * coreRim);
            vec3 highlight = vec3(1.0, 0.92, 1.0) * pow(turbulence, 3.0) * smoothRim * 0.35;

            float finalAlpha = (smoothRim + (turbulence * coreRim)) * uOpacity * proximityFade;
            if (finalAlpha <= 0.005) discard;

            gl_FragColor = vec4(plasmaColor + highlight, finalAlpha);
        }
    `
};

export function createHeliopause(scene, config = {}) {
    const radius = config.radius || 100000000;
    const fadeDistance = config.fadeDistance || (radius * 0.18);

    const geometry = new THREE.SphereGeometry(radius, 128, 128);

    const material = new THREE.ShaderMaterial({
        uniforms: THREE.UniformsUtils.clone(HeliopauseShader.uniforms),
        vertexShader: HeliopauseShader.vertexShader,
        fragmentShader: HeliopauseShader.fragmentShader,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
    });

    material.uniforms.uRadius.value = radius;
    material.uniforms.uFadeDistance.value = fadeDistance;
    if (config.colorInner) material.uniforms.uColorInner.value.setHex(config.colorInner);
    if (config.colorOuter) material.uniforms.uColorOuter.value.setHex(config.colorOuter);
    if (config.opacity !== undefined) material.uniforms.uOpacity.value = config.opacity;

    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;

    const updateRoutine = (timeElapsed = performance.now()) => {
        const tSec = timeElapsed * 0.001;
        material.uniforms.uTime.value = tSec;
        mesh.rotation.y = tSec * 0.004;
        mesh.rotation.z = tSec * 0.0015;
    };

    mesh.name = config.name || 'The Heliopause';
    mesh.userData = {
        type: 'heliopause',
        name: mesh.name,
        description: config.description || 'The electromagnetic bow-shock boundary where solar wind meets interstellar plasma.',
        info: config.description || 'The electromagnetic bow-shock boundary where solar wind meets interstellar plasma.',
        update: updateRoutine
    };
    mesh.onUpdate = updateRoutine;

    if (scene && typeof scene.add === 'function') {
        scene.add(mesh);
    }

    return mesh;
}
