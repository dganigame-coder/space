import * as THREE from 'https://esm.sh/three@0.170.0';
import { EffectComposer } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'https://esm.sh/three@0.170.0/examples/jsm/postprocessing/OutputPass.js';
import { playHighFi, loadSoundLibrary } from './audio.js';

/**
 * MASTER BOOT SEQUENCE
 * Call inside user pointerdown / keydown gesture to unlock WebAudio & Tone.js
 */
export async function bootSystems() {
    console.log("Master Boot Sequence Initiated...");
    await loadSoundLibrary();
    console.log("All Systems Green.");
}

/**
 * 4K HYPER-REALISTIC HDR ENGINE INITIALIZER
 */
export async function initEngine(options = {}) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x010205);

    const camera = new THREE.PerspectiveCamera(
        options.fov || 65,
        window.innerWidth / window.innerHeight,
        10,
        2000000000
    );
    camera.position.set(0, 500, -58000);
    scene.camera = camera; // Expose camera on scene for view-dependent shaders (black holes, nebulas, atmospheres)

    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        logarithmicDepthBuffer: true,
        powerPreference: "high-performance",
        stencil: false
    });

    renderer.setSize(window.innerWidth, window.innerHeight);
    // Crisp 4K / Retina pixel ratio up to 2.5x without GPU thermal throttling
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    document.body.appendChild(renderer.domElement);

    // HalfFloat HDR RenderTarget prevents color banding in dark space & nebula gradients
    const renderTarget = new THREE.WebGLRenderTarget(
        window.innerWidth * renderer.getPixelRatio(),
        window.innerHeight * renderer.getPixelRatio(),
        {
            type: THREE.HalfFloatType,
            samples: 4
        }
    );

    const composer = new EffectComposer(renderer, renderTarget);
    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        0.95,  // Controlled HDR bloom strength so highlights glow without washing out planet textures
        0.45,  // Soft optical radius
        0.85   // High luminance threshold so only stars, coronas, photon rings & plasma bloom
    );
    composer.addPass(bloomPass);

    // Three.js r170+ ACES tone mapping & sRGB output pass for EffectComposer
    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    // Realistic Spectral Starfield (O, B, A, F, G, K, M stellar classes)
    const stars = createSpectralStarfield(14000, 120000000);
    scene.add(stars);

    const sunLight = new THREE.PointLight(0xfff8ee, 3.2, 0, 0);
    scene.add(sunLight);
    scene.add(new THREE.AmbientLight(0x1a2235, 0.35));

    scene.fog = new THREE.FogExp2(0x010205, 0.000000002);

    window.addEventListener('resize', () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const pr = Math.min(window.devicePixelRatio || 1, 2.5);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(pr);
        renderer.setSize(w, h);
        composer.setSize(w, h);
        bloomPass.resolution.set(w, h);
    });

    return { scene, camera, renderer, composer, stars, bloomPass };
}

/**
 * Generates a realistic multi-spectral starfield with soft circular Airy-disk glow
 */
function createSpectralStarfield(count = 14000, spread = 120000000) {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const spectralPalette = [
        new THREE.Color(0x9bb0ff), // O/B blue-white
        new THREE.Color(0xcad7ff), // A white-blue
        new THREE.Color(0xf8f7ff), // F pure white
        new THREE.Color(0xfff4ea), // G solar yellow-white
        new THREE.Color(0xffd2a1), // K orange
        new THREE.Color(0xffaa66)  // M red-orange
    ];

    for (let i = 0; i < count; i++) {
        // Uniform spherical shell distribution so stars never form a cube
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        const r = spread * (0.35 + 0.65 * Math.cbrt(Math.random()));

        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = r * Math.cos(phi);

        const baseColor = spectralPalette[Math.floor(Math.random() * spectralPalette.length)];
        const brightness = 0.55 + Math.pow(Math.random(), 2.2) * 0.95;
        colors[i * 3] = baseColor.r * brightness;
        colors[i * 3 + 1] = baseColor.g * brightness;
        colors[i * 3 + 2] = baseColor.b * brightness;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Procedural circular star point sprite (eliminates square pixel stars)
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.2, 'rgba(255, 255, 255, 0.85)');
    grad.addColorStop(0.5, 'rgba(200, 220, 255, 0.25)');
    grad.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    const starTex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.PointsMaterial({
        size: 4200,
        map: starTex,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true
    });

    return new THREE.Points(geo, mat);
}

let monitorUpdateTimer;
let lastMonitorText = '';

function updateRightMonitor(spaceObject) {
    const monitor = document.getElementById('right-monitor');
    const textTarget = document.getElementById('monitor-text');
    if (!monitor || !textTarget) return;

    const name = spaceObject.userData?.name || spaceObject.name || 'Unknown Celestial Body';
    const info = spaceObject.userData?.info || spaceObject.userData?.description || 'Telemetry lock acquired.';

    const newText = `
        <div style="font-size: 1.2rem; font-weight: bold; margin-bottom: 4px;">> ${name}</div>
        <div style="font-size: 0.85rem; line-height: 1.4; opacity: 0.9;">${info}</div>
    `;

    if (newText !== lastMonitorText) {
        textTarget.innerHTML = newText;
        lastMonitorText = newText;
    }

    monitor.style.opacity = '1';
    clearTimeout(monitorUpdateTimer);
    monitorUpdateTimer = setTimeout(() => {
        monitor.style.opacity = '0';
    }, 5000);
}

const proximityCache = new Map();
let lastCacheUpdate = 0;
const CACHE_UPDATE_INTERVAL = 80;
const _lastCamPos = new THREE.Vector3();
let _measuredCamSpeed = 0;
let _lastFrameTime = performance.now();

export function checkCollisions(camera, bodies, scene) {
    if (!bodies || !scene) return;

    const now = performance.now();
    const dt = Math.max(0.001, (now - _lastFrameTime) * 0.001);
    _lastFrameTime = now;

    // Reliably compute camera velocity even if external pilot globals are scoped out
    const frameDist = camera.position.distanceTo(_lastCamPos);
    if (_lastCamPos.lengthSq() > 0) {
        _measuredCamSpeed = frameDist / dt;
    }
    _lastCamPos.copy(camera.position);

    const effectiveSpeed = (typeof window !== 'undefined' && typeof window.currentSpeed === 'number')
        ? Math.max(window.currentSpeed, _measuredCamSpeed)
        : _measuredCamSpeed;

    let globalInAmbientZone = false;
    let absoluteMaxPenetration = 0;
    const activeChannels = new Set();

    if (now - lastCacheUpdate > CACHE_UPDATE_INTERVAL) {
        proximityCache.clear();
        lastCacheUpdate = now;
        for (let i = 0; i < bodies.length; i++) {
            const obj = bodies[i];
            if (obj && obj.userData) {
                proximityCache.set(obj, camera.position.distanceTo(obj.position));
            }
        }
    }

    for (let i = 0; i < bodies.length; i++) {
        const spaceObject = bodies[i];
        if (!spaceObject || !spaceObject.userData) continue;

        const cachedDist = proximityCache.get(spaceObject);
        const dist = cachedDist !== undefined ? cachedDist : camera.position.distanceTo(spaceObject.position);
        const radius = spaceObject.userData.r || spaceObject.userData.radius || spaceObject.r || 500;
        const type = spaceObject.userData.type;
        const customSound = spaceObject.userData.sound;

        // Unified animation update dispatch (supports both onUpdate and userData.update)
        if (dist < camera.far * 1.5) {
            if (typeof spaceObject.onUpdate === 'function') {
                spaceObject.onUpdate(now);
            } else if (typeof spaceObject.userData.update === 'function') {
                spaceObject.userData.update(now);
            }
        }

        if (dist > camera.far + radius) continue;

        // Breathing animation for legacy sprite nebulas / supernovas
        if (spaceObject.userData.isBreathing && spaceObject.children) {
            const childCount = spaceObject.children.length;
            const step = Math.max(1, Math.floor(childCount / 24));
            for (let j = 0; j < childCount; j += step) {
                const child = spaceObject.children[j];
                if (child instanceof THREE.Sprite && child.userData.baseOpacity !== undefined) {
                    child.userData.phase = (child.userData.phase || 0) + (child.userData.speed || 0.005);
                    const pulse = Math.sin(child.userData.phase) * 0.05;
                    child.material.opacity = Math.max(0.01, child.userData.baseOpacity + pulse);
                    child.material.rotation += 0.0002;
                }
                if (child instanceof THREE.PointLight && type === 'supernova') {
                    child.intensity = 15 + Math.random() * 2 + Math.sin(now * 0.001) * 5;
                }
            }
        }

        // Belt / Disk spatial ring check relative to the belt's actual world position
        if (type === 'asteroid_belt' || type === 'protoplanetary_disk') {
            const innerRadius = spaceObject.userData.innerRadius || 0;
            const outerRadius = spaceObject.userData.outerRadius || 0;
            const distFromBeltCenter = camera.position.distanceTo(spaceObject.position);

            if (distFromBeltCenter >= innerRadius && distFromBeltCenter <= outerRadius) {
                globalInAmbientZone = true;
                const soundKey = customSound || 'ASTEROID_BELT';
                activeChannels.add(soundKey);

                const mid = (innerRadius + outerRadius) * 0.5;
                const halfWidth = Math.max(1, (outerRadius - innerRadius) * 0.5);
                const penetration = Math.max(0, Math.min(1, 1 - (Math.abs(distFromBeltCenter - mid) / halfWidth)));

                playHighFi(soundKey, penetration);

                if (effectiveSpeed > 5) {
                    if (typeof window.lastImpactTime === 'undefined') window.lastImpactTime = 0;
                    if (now - window.lastImpactTime > 420 && Math.random() < 0.06 * penetration) {
                        playHighFi('BELT_ROCK', penetration);
                        window.lastImpactTime = now;
                    }
                }
            }
            continue;
        }

        // Spherical proximity / collision volume check
        if (dist < radius) {
            const penetration = Math.max(0, Math.min(1, (radius - dist) / radius));
            globalInAmbientZone = true;

            if (type === 'gas') {
                absoluteMaxPenetration = Math.max(absoluteMaxPenetration, penetration);
                updateRightMonitor(spaceObject);
                triggerAtmosphereEntry(camera, spaceObject, penetration);
                activeChannels.add('GAS_RUSH');
                playHighFi('GAS_RUSH', penetration);
            }
            else if (type === 'star') {
                updateRightMonitor(spaceObject);
                triggerSolarFlare(camera, spaceObject);
                activeChannels.add('SOLAR_STATIC');
                playHighFi('SOLAR_STATIC', penetration);
            }
            else if (type === 'blackhole') {
                updateRightMonitor(spaceObject);
                activeChannels.add('VOID_GRAVITY');
                playHighFi('VOID_GRAVITY', penetration);
                // Subtle relativistic camera pull & FOV warping near the event horizon
                if (penetration > 0.35) {
                    const pullStrength = Math.pow((penetration - 0.35) / 0.65, 2) * 35;
                    const toSingularity = new THREE.Vector3().subVectors(spaceObject.position, camera.position).normalize();
                    camera.position.addScaledVector(toSingularity, pullStrength);
                }
            }
            else if (type === 'wormhole') {
                updateRightMonitor(spaceObject);
                activeChannels.add('WORMHOLE_PULSE');
                playHighFi('WORMHOLE_PULSE', penetration);
                camera.rotation.z += Math.sin(now * 0.01) * penetration * 0.05;
            }
            else if (type === 'nebula') {
                updateRightMonitor(spaceObject);
                const soundKey = customSound || 'NEBULA_HUM';
                activeChannels.add(soundKey);
                playHighFi(soundKey, penetration * 0.8);
            }
            else if (type === 'supernova') {
                updateRightMonitor(spaceObject);
                const state = spaceObject.userData.state;
                if (state === 'EXPLODING') {
                    triggerSolarFlare(camera, spaceObject);
                    activeChannels.add('SUPERNOVA_EXPLOSION_ZONE');
                    playHighFi('SUPERNOVA_EXPLOSION_ZONE', penetration);
                } else if (state === 'NEBULA') {
                    activeChannels.add('NEBULA_WIND');
                    playHighFi('NEBULA_WIND', penetration);
                } else {
                    activeChannels.add('STELLAR_CORONA');
                    playHighFi('STELLAR_CORONA', penetration);
                }
            }
            else if (type === 'solid' || type === 'exoplanet' || type === 'exoplanet_system') {
                if (typeof window.isColliding === 'undefined') window.isColliding = false;
                if (!window.isColliding) {
                    updateRightMonitor(spaceObject);
                    triggerImpact(camera, spaceObject);
                    playHighFi('HULL_IMPACT', Math.max(0.4, penetration));
                    playHighFi('COCKPIT_ALARM', 0.7);
                    window.isColliding = true;
                    setTimeout(() => { window.isColliding = false; }, 1000);
                }
            }
            else if (type === 'pulsar') {
                updateRightMonitor(spaceObject);
                triggerSolarFlare(camera, spaceObject);
                const soundKey = customSound || 'PULSAR_BEAT';
                activeChannels.add(soundKey);
                playHighFi(soundKey, penetration);
            }
            else if (type === 'quasar') {
                updateRightMonitor(spaceObject);
                triggerSolarFlare(camera, spaceObject);
                const soundKey = customSound || 'QUASAR_BEAM';
                activeChannels.add(soundKey);
                playHighFi(soundKey, penetration);
            }
        }
    }

    // Atmospheric Entry Fog & Tint
    if (scene.fog) {
        if (globalInAmbientZone && absoluteMaxPenetration > 0.05) {
            scene.fog.color.setHex(0x3a2412);
            if (scene.fog.isFogExp2) {
                scene.fog.density = 0.00005 * absoluteMaxPenetration;
            } else {
                scene.fog.near = 10;
                scene.fog.far = Math.max(500, 10000 - (absoluteMaxPenetration * 9500));
            }
        } else {
            scene.fog.color.setHex(0x010205);
            if (scene.fog.isFogExp2) {
                scene.fog.density = 0.000000002;
            } else {
                scene.fog.far = 200000000;
            }
        }
    }

    // Fade out any ambient channels that are no longer active
    if (!globalInAmbientZone) {
        playHighFi('SILENCE', 0);
    } else {
        ['GAS_RUSH', 'SOLAR_STATIC', 'VOID_GRAVITY', 'WORMHOLE_PULSE', 'ASTEROID_BELT', 'NEBULA_HUM', 'NEBULA_WIND'].forEach(ch => {
            if (!activeChannels.has(ch)) {
                playHighFi(ch, 0);
            }
        });
    }
}

let lastFilterUpdateTime = 0;
const FILTER_UPDATE_THROTTLE = 50;

function updateScreenFilter(filterString) {
    const now = performance.now();
    if (now - lastFilterUpdateTime > FILTER_UPDATE_THROTTLE) {
        document.body.style.filter = filterString;
        lastFilterUpdateTime = now;
    }
}

function triggerAtmosphereEntry(camera, spaceObject, penetration) {
    if (typeof window.currentSpeed === 'number') {
        window.currentSpeed *= (1 - penetration * 0.08);
    }
    const shakeAmount = penetration * 5;
    camera.position.x += (Math.random() - 0.5) * shakeAmount;
    camera.position.y += (Math.random() - 0.5) * shakeAmount;

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(Math.round(penetration * 50));
    }
}

export function triggerSolarFlare(camera, spaceObject) {
    const dist = camera.position.distanceTo(spaceObject.position);
    const radius = spaceObject.userData?.r || spaceObject.r || 5000;
    const penetration = Math.max(0, Math.min(1, (radius - dist) / radius));

    // Repel radially away from the star's center rather than blindly along camera local +Z
    const repelDir = new THREE.Vector3().subVectors(camera.position, spaceObject.position).normalize();
    if (repelDir.lengthSq() === 0) repelDir.set(0, 0, 1);
    camera.position.addScaledVector(repelDir, 120 + penetration * 600);

    updateScreenFilter(`contrast(${1.4 + penetration * 0.6}) sepia(0.45) saturate(1.8)`);
    setTimeout(() => updateScreenFilter('none'), 60);

    if (typeof window.currentSpeed === 'number') window.currentSpeed *= 0.8;
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(Math.round(penetration * 100));
    }
}

function triggerImpact(camera, spaceObject) {
    const repelDir = spaceObject
        ? new THREE.Vector3().subVectors(camera.position, spaceObject.position).normalize()
        : new THREE.Vector3(0, 0, 1);
    if (repelDir.lengthSq() === 0) repelDir.set(0, 0, 1);
    camera.position.addScaledVector(repelDir, 220);

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(200);
    }
}
