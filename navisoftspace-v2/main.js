import * as THREE from 'three';
import { Engine } from './engine.js';

const container = document.querySelector('#scene-container');
const infoPanel = document.querySelector('#info-panel');
const status = document.querySelector('#status');
const qaPanel = document.querySelector('#qa');
const qualitySelect = document.querySelector('#quality');

const engine = new Engine(container, { quality: 'auto' });
const { scene, camera, controls, renderer } = engine;

const textureLoader = new THREE.TextureLoader();
const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

function loadTexture(path) {
  const texture = textureLoader.load(
    path,
    () => { status.textContent = 'הסצנה מוכנה'; },
    undefined,
    () => { status.textContent = 'חלק מהטקסטורות לא נטענו; הסצנה ממשיכה עם חומרי גיבוי'; },
  );
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

function lodSphere(radius, material, distances = [0, 90, 180]) {
  const lod = new THREE.LOD();
  const segments = [[96, 64], [64, 40], [32, 20]];
  segments.forEach(([width, height], index) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, width, height), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    lod.addLevel(mesh, distances[index]);
  });
  return lod;
}

function makeStars(count) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xcfe4ff),
    new THREE.Color(0xffe3b3),
    new THREE.Color(0xffc4a3),
  ];

  for (let i = 0; i < count; i += 1) {
    const radius = 650 + Math.random() * 650;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions.set([
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta),
    ], i * 3);
    const color = palette[Math.floor(Math.random() * palette.length)];
    const brightness = 0.35 + Math.pow(Math.random(), 3) * 0.65;
    colors.set([color.r * brightness, color.g * brightness, color.b * brightness], i * 3);
    sizes[i] = 0.7 + Math.pow(Math.random(), 4) * 2.4;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    vertexShader: `
      attribute float aSize;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (280.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float alpha = smoothstep(0.5, 0.05, d);
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
  });

  return new THREE.Points(geometry, material);
}

const stars = makeStars(engine.performance.preset.starCount);
scene.add(stars);

// One dominant light: the Sun. A very low ambient term only prevents pitch-black
// silhouettes; it does not wash out the night side.
const sunLight = new THREE.PointLight(0xfff2d6, 2600, 0, 1.65);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
scene.add(sunLight);
scene.add(new THREE.AmbientLight(0x24365e, 0.16));

const sunMaterial = new THREE.MeshBasicMaterial({
  map: loadTexture('./planets/texture/2k_sun.jpg'),
  color: 0xffd9a0,
});
const sun = lodSphere(13, sunMaterial, [0, 140, 280]);
sun.position.set(-58, 8, -36);
sun.traverse((object) => { object.castShadow = false; object.receiveShadow = false; });
scene.add(sun);
sunLight.position.copy(sun.position);

const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({
  color: 0xffb45e,
  transparent: true,
  opacity: 0.2,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
}));
sunGlow.scale.setScalar(52);
sunGlow.position.copy(sun.position);
scene.add(sunGlow);

// Procedural Earth until a licensed local day/night/normal/cloud set is added.
// The shader keeps a sun-facing terminator and a Fresnel atmosphere rim.
const earthMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uSunDirection: { value: new THREE.Vector3(1, 0.25, 0.4).normalize() },
    uTime: { value: 0 },
  },
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vWorldPosition;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vNormal = normalize(mat3(modelMatrix) * normal);
      vec4 world = modelMatrix * vec4(position, 1.0);
      vWorldPosition = world.xyz;
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `,
  fragmentShader: `
    uniform vec3 uSunDirection;
    uniform float uTime;
    varying vec3 vNormal;
    varying vec3 vWorldPosition;
    varying vec2 vUv;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                 mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    float fbm(vec2 p) {
      float value = 0.0; float amplitude = 0.55;
      for (int i = 0; i < 5; i++) { value += amplitude * noise(p); p *= 2.03; amplitude *= 0.5; }
      return value;
    }

    void main() {
      vec3 normal = normalize(vNormal);
      vec3 viewDir = normalize(cameraPosition - vWorldPosition);
      float daylight = smoothstep(-0.12, 0.28, dot(normal, normalize(uSunDirection)));
      float continents = fbm(vUv * vec2(18.0, 9.0) + vec2(3.7, 1.2));
      float landMask = smoothstep(0.52, 0.58, continents);
      float clouds = smoothstep(0.58, 0.82, fbm(vUv * vec2(26.0, 13.0) + vec2(uTime * 0.004, 0.0)));
      vec3 ocean = mix(vec3(0.008, 0.05, 0.16), vec3(0.02, 0.22, 0.48), daylight);
      vec3 land = mix(vec3(0.02, 0.08, 0.025), vec3(0.18, 0.34, 0.13), daylight);
      vec3 color = mix(ocean, land, landMask);
      color = mix(color, vec3(0.92, 0.96, 1.0) * (0.12 + daylight * 0.88), clouds * 0.55);
      float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);
      color += vec3(0.18, 0.42, 0.95) * fresnel * (0.15 + daylight * 0.85);
      gl_FragColor = vec4(color, 1.0);
    }
  `,
});
const earth = lodSphere(7.5, earthMaterial);
earth.position.set(18, 0, 0);
scene.add(earth);

const moonMaterial = new THREE.MeshStandardMaterial({
  map: loadTexture('./planets/texture/2k_moon.jpg'),
  roughness: 1,
  metalness: 0,
});
const moon = lodSphere(2.1, moonMaterial, [0, 70, 150]);
scene.add(moon);

const orbitMaterial = new THREE.LineBasicMaterial({ color: 0x5f7fb8, transparent: true, opacity: 0.35 });
const moonOrbit = new THREE.LineLoop(
  new THREE.BufferGeometry().setFromPoints(
    Array.from({ length: 128 }, (_, i) => {
      const angle = (i / 128) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(angle) * 17, 0, Math.sin(angle) * 17);
    }),
  ),
  orbitMaterial,
);
moonOrbit.position.copy(earth.position);
scene.add(moonOrbit);

const targets = {
  earth: { object: earth, distance: 30, label: 'כדור הארץ' },
  sun: { object: sun, distance: 58, label: 'השמש' },
  moon: { object: moon, distance: 16, label: 'הירח' },
};
let focusTarget = targets.earth;
let cameraGoal = null;

function focus(name) {
  focusTarget = targets[name] || targets.earth;
  const targetPosition = focusTarget.object.position.clone();
  const direction = camera.position.clone().sub(controls.target).normalize();
  if (direction.lengthSq() < 0.001) direction.set(0.35, 0.25, 1).normalize();
  cameraGoal = {
    target: targetPosition,
    position: targetPosition.clone().add(direction.multiplyScalar(focusTarget.distance)),
  };
  status.textContent = `מתמקד ב${focusTarget.label}`;
}

document.querySelectorAll('[data-focus]').forEach((button) => {
  button.addEventListener('click', () => focus(button.dataset.focus));
});

const toggleInfo = document.querySelector('#toggle-info');
toggleInfo.addEventListener('click', () => {
  const hidden = !infoPanel.hidden;
  infoPanel.hidden = hidden;
  toggleInfo.textContent = hidden ? 'הצג מידע' : 'הסתר מידע';
  toggleInfo.setAttribute('aria-expanded', String(!hidden));
});

let qaVisible = false;
let qaElapsed = 0;
const toggleQa = document.querySelector('#toggle-qa');
toggleQa.addEventListener('click', () => {
  qaVisible = !qaVisible;
  qaPanel.hidden = !qaVisible;
  toggleQa.setAttribute('aria-pressed', String(qaVisible));
});

qualitySelect.addEventListener('change', () => {
  const resolved = engine.setQuality(qualitySelect.value);
  status.textContent = `איכות רינדור: ${resolved}`;
});

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let moonAngle = 0.7;

engine.onFrame = ({ delta, elapsed }) => {
  const motionScale = reducedMotion ? 0.15 : 1;
  sun.rotation.y += delta * 0.012 * motionScale;
  earth.rotation.y += delta * 0.035 * motionScale;
  moon.rotation.y += delta * 0.01 * motionScale;
  moonAngle += delta * 0.08 * motionScale;
  moon.position.set(
    earth.position.x + Math.cos(moonAngle) * 17,
    Math.sin(elapsed * 0.22) * 0.7,
    earth.position.z + Math.sin(moonAngle) * 17,
  );
  earthMaterial.uniforms.uTime.value = elapsed;
  earthMaterial.uniforms.uSunDirection.value
    .copy(sun.position).sub(earth.position).normalize();

  if (cameraGoal) {
    const blend = 1 - Math.exp(-delta * 3.2);
    controls.target.lerp(cameraGoal.target, blend);
    camera.position.lerp(cameraGoal.position, blend);
    if (camera.position.distanceTo(cameraGoal.position) < 0.08) cameraGoal = null;
  } else if (focusTarget === targets.moon) {
    controls.target.lerp(moon.position, 1 - Math.exp(-delta * 4));
  }

  if (qaVisible) {
    qaElapsed += delta;
    if (qaElapsed > 0.25) {
      qaElapsed = 0;
      const info = renderer.info;
      qaPanel.textContent = [
        `FPS ${engine.performance.fps ? engine.performance.fps.toFixed(0) : '--'}`,
        `pixelRatio ${engine.performance.pixelRatio.toFixed(2)}`,
        `draw calls ${info.render.calls}`,
        `triangles ${info.render.triangles.toLocaleString()}`,
        `textures ${info.memory.textures}`,
      ].join('\n');
    }
  }
};

window.addEventListener('pagehide', () => engine.dispose(), { once: true });
focus('earth');
engine.start();
status.textContent = 'הסצנה מוכנה';
