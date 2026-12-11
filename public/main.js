import * as THREE from 'three';

let scene, camera, renderer, planet, planetMaterial, dirLight;
let runtimeBehavior = null;
let isInitialized = false; 

function init() {
  const container = document.getElementById('viewport');
  if (!container) return;
  
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
  camera.position.z = 5;

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);

  const resizeObserver = new ResizeObserver(entries => {
    for (let entry of entries) {
      if (renderer && camera) {
        const { width, height } = entry.contentRect;
        renderer.setSize(width, height);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      }
    }
  });
  resizeObserver.observe(container);

  dirLight = new THREE.DirectionalLight(0xffffff, 2);
  dirLight.position.set(5, 3, 5);
  scene.add(dirLight);
  scene.add(new THREE.AmbientLight(0x111122));
  scene.fog = new THREE.FogExp2(0x030712, 0.05);

  const geo = new THREE.SphereGeometry(1.8, 64, 64);
  planetMaterial = new THREE.MeshStandardMaterial({ color: 0x38bdf8 });
  planet = new THREE.Mesh(geo, planetMaterial);
  scene.add(planet);

  isInitialized = true;
  setupVoiceCommander();
  animate(0);
}

function setupVoiceCommander() {
  const micBtn = document.getElementById('mic-btn');
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    console.warn("Web Speech API not supported.");
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.lang = 'en-US';

  micBtn.addEventListener('click', () => {
    recognition.start();
    micBtn.classList.add('listening');
    micBtn.innerText = "Listening...";
  });

  recognition.onresult = async (event) => {
    micBtn.classList.remove('listening');
    micBtn.innerText = "Voice Commander";
    const transcript = event.results[0][0].transcript;
    document.getElementById('transcript').innerText = `"${transcript}"`;

    const res = await fetch('/api/voice-command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voiceTranscript: transcript })
    });

    const { worldConfig, textureUrl } = await res.json();
    document.getElementById('sector-title').innerText = worldConfig.sectorTitle;
    document.getElementById('sector-lore').innerText = worldConfig.lore;
    document.getElementById('code-preview').innerText = worldConfig.rotationJs;

    dirLight.color.set(worldConfig.lightColor);
    scene.fog.color.set(worldConfig.fogColor);

    try {
      runtimeBehavior = new Function('mesh', 'time', worldConfig.rotationJs);
    } catch (e) { console.error(e); }

    new THREE.TextureLoader().load(textureUrl, (tex) => {
      planetMaterial.map = tex;
      planetMaterial.needsUpdate = true;
    });
  };
}

function animate(time) {
  requestAnimationFrame(animate);
  if (!isInitialized) return;

  const t = time * 0.001;
  if (runtimeBehavior && planet) {
    try { runtimeBehavior(planet, t); } 
    catch (err) { planet.rotation.y += 0.005; }
  } else if (planet) {
    planet.rotation.y += 0.005;
  }
  renderer.render(scene, camera);
}

window.addEventListener('DOMContentLoaded', init);
