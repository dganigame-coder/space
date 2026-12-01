import * as THREE from 'https://esm.sh/three@0.170.0';
import { createExoplanet } from './exoplanet.js';

/**
 * Self-contained Host Star Builder (guarantees exoplanetsystem.js works standalone even without an external star.js)
 */
function buildHostStar(config) {
    const starGroup = new THREE.Group();
    const radius = config.radius || 60000;
    const color = new THREE.Color(config.color || 0xffcc33);
    const loader = new THREE.TextureLoader();

    const starTex = loader.load(
        config.textureMap || 'https://cdn.jsdelivr.net/gh/dganigame-coder/space/navisoftspace/planets/texture/2k_sun.jpg'
    );
    starTex.colorSpace = THREE.SRGBColorSpace;

    const photosphereMat = new THREE.MeshBasicMaterial({
        map: starTex,
        color: color.clone().multiplyScalar(1.35)
    });
    const photosphere = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 64), photosphereMat);
    starGroup.add(photosphere);

    // Corona Fresnel Glow
    const coronaMat = new THREE.ShaderMaterial({
        uniforms: {
            uColor: { value: color },
            uTime: { value: 0 }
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
            uniform vec3 uColor;
            uniform float uTime;
            varying vec3 vNormalWorld;
            varying vec3 vWorldPos;
            void main() {
                vec3 viewDir = normalize(cameraPosition - vWorldPos);
                float rim = clamp(1.0 + dot(normalize(vNormalWorld), viewDir), 0.0, 1.0);
                float corona = pow(rim, 2.8) * (0.9 + 0.1 * sin(uTime * 3.0 + vWorldPos.y * 0.001));
                gl_FragColor = vec4(uColor * 2.4, corona);
            }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false
    });
    const coronaMesh = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.24, 64, 64), coronaMat);
    starGroup.add(coronaMesh);

    if (config.castLight !== false) {
        const starLight = new THREE.PointLight(color, config.lightIntensity || 3.5, config.lightRange || 0, 0);
        starGroup.add(starLight);
    }

    starGroup.name = config.name || 'Host Star';
    starGroup.r = radius;
    starGroup.radius = radius;
    starGroup.userData = {
        type: 'star',
        name: starGroup.name,
        r: radius,
        radius: radius
    };

    starGroup.onUpdate = (timeElapsed = performance.now()) => {
        photosphere.rotation.y += 0.0005;
        coronaMat.uniforms.uTime.value = timeElapsed * 0.001;
    };

    return starGroup;
}

/**
 * Exoplanet System Factory (Returns a Root THREE.Group)
 */
export function createExoplanetSystem(scene, config = {}) {
    const systemGroup = new THREE.Group();

    const {
        x = 0, y = 0, z = 0,
        name = "Exoplanet System",
        starRadius = 60000,
        starColor = 0xffcc33,
        starTextureMap = 'https://cdn.jsdelivr.net/gh/dganigame-coder/space/navisoftspace/planets/texture/2k_sun.jpg',
        starOffset = 1200000
    } = config;

    const mainRadius = config.planetRadius || config.r || starRadius;
    const starColorObj = new THREE.Color(starColor);

    // 1. Host Star
    const starGroup = buildHostStar({
        name: `${name} Host Star`,
        radius: starRadius,
        color: starColor,
        textureMap: starTextureMap,
        castLight: true,
        lightIntensity: config.starLightIntensity || 3.5,
        lightRange: config.starLightRange || starOffset * 12
    });
    systemGroup.add(starGroup);

    // 2. Orbiting Planets & Subtle Telemetry Orbit Rings
    const rawPlanets = config.planets || [
        {
            name: config.planetName || `${name} b`,
            radius: config.planetRadius || 3000,
            color: config.planetColor,
            textureMap: config.textureMap,
            normalMap: config.normalMap,
            roughnessMap: config.roughnessMap,
            cloudMap: config.cloudMap,
            cloudOpacity: config.cloudOpacity,
            atmosColor: config.atmosColor ?? 0x00e1ff,
            atmosOpacity: config.atmosOpacity,
            roughness: config.roughness,
            metalness: config.metalness,
            hasClouds: config.hasClouds,
            hasAtmosphere: config.hasAtmosphere,
            hasRings: config.hasRings,
            orbitDistance: starOffset,
            orbitSpeed: config.orbitSpeed || 0.0008,
            rotationSpeed: config.rotationSpeed || 0.004,
            cloudSpeed: config.cloudSpeed
        }
    ];

    const orbitalPivots = [];
    const childPlanetGroups = [];

    rawPlanets.forEach((pConfig, index) => {
        const orbitDist = pConfig.orbitDistance || starOffset * (1 + index * 0.45);
        const pivot = new THREE.Group();
        pivot.name = `${pConfig.name}_Pivot_${index}`;
        pivot.rotation.y = pConfig.startAngle ?? (index * 1.7);
        systemGroup.add(pivot);

        const planetGroup = createExoplanet(null, {
            name: pConfig.name,
            radius: pConfig.radius || 3000,
            color: pConfig.color,
            textureMap: pConfig.textureMap,
            normalMap: pConfig.normalMap,
            roughnessMap: pConfig.roughnessMap,
            cloudMap: pConfig.cloudMap,
            cloudOpacity: pConfig.cloudOpacity,
            atmosColor: pConfig.atmosColor,
            atmosOpacity: pConfig.atmosOpacity,
            roughness: pConfig.roughness,
            metalness: pConfig.metalness,
            hasClouds: pConfig.hasClouds,
            hasAtmosphere: pConfig.hasAtmosphere,
            hasRings: pConfig.hasRings,
            rotationSpeed: pConfig.rotationSpeed,
            cloudSpeed: pConfig.cloudSpeed
        });

        planetGroup.position.x = orbitDist;
        pivot.add(planetGroup);

        // Subtle Keplerian orbital trajectory ring
        if (config.showOrbits !== false) {
            const orbitCurve = new THREE.RingGeometry(orbitDist * 0.998, orbitDist * 1.002, 160);
            const orbitMat = new THREE.MeshBasicMaterial({
                color: pConfig.atmosColor || 0x4488cc,
                transparent: true,
                opacity: 0.14,
                side: THREE.DoubleSide,
                depthWrite: false
            });
            const orbitRing = new THREE.Mesh(orbitCurve, orbitMat);
            orbitRing.rotation.x = Math.PI / 2;
            systemGroup.add(orbitRing);
        }

        orbitalPivots.push({
            pivot,
            speed: pConfig.orbitSpeed || 0.0008,
            planetGroup
        });
        childPlanetGroups.push(planetGroup);
    });

    systemGroup.name = name;
    systemGroup.position.set(x, y, z);
    systemGroup.r = mainRadius;
    systemGroup.radius = mainRadius;
    systemGroup.color = starColorObj;

    systemGroup.userData = {
        type: 'exoplanet_system',
        name: name,
        info: config.info || `Multi-body stellar system (${name}) with active Keplerian orbital dynamics.`,
        radius: mainRadius,
        r: mainRadius,
        targets: [starGroup, ...childPlanetGroups]
    };

    const updateRoutine = (timeElapsed = performance.now()) => {
        if (starGroup.onUpdate) starGroup.onUpdate(timeElapsed);

        for (let i = 0; i < orbitalPivots.length; i++) {
            const item = orbitalPivots[i];
            item.pivot.rotation.y += item.speed;
            if (item.planetGroup.onUpdate) item.planetGroup.onUpdate(timeElapsed);
        }
    };

    systemGroup.onUpdate = updateRoutine;
    systemGroup.update = updateRoutine;

    if (scene && typeof scene.add === 'function') {
        scene.add(systemGroup);
    }

    return systemGroup;
}
