import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

export let velocity = new THREE.Vector3();
let currentRotation = new THREE.Euler(0, 0, 0, 'YXZ');
let controls = { yaw: 0, pitch: 0, thrust: 0 };
let isWarping = false;

export function initPilot() {
    const knobL = document.getElementById('knob-l');
    const knobR = document.getElementById('knob-r');

    const handleTouch = (e) => {
        if (window.blockShipControls) return;

        e.preventDefault(); 
        for (let touch of e.touches) {
            if (touch.clientX < window.innerWidth / 2) {
                const centerX = 90;
                const centerY = window.innerHeight - 100;
                controls.yaw = -((touch.clientX - centerX) / 50) * 0.03;
                controls.pitch = -((touch.clientY - centerY) / 50) * 0.03;
                if(knobL) knobL.style.transform = `translate(${controls.yaw * 500}%, ${controls.pitch * 500}%)`;
            } else {
                const centerY = window.innerHeight - 100;
                controls.thrust = (centerY - touch.clientY) * 0.5;
                if(knobR) knobR.style.transform = `translateY(${-controls.thrust * 0.5}px)`;
            }
        }
    };

    window.addEventListener('touchstart', handleTouch, { passive: false });
    window.addEventListener('touchmove', handleTouch, { passive: false });
    
    window.addEventListener('touchend', () => {
        if (window.blockShipControls) return;
        controls.yaw = 0; controls.pitch = 0; controls.thrust = 0;
        if(knobL) knobL.style.transform = `translate(0, 0)`;
        if(knobR) knobR.style.transform = `translate(0, 0)`;
    });

    window.addEventListener('keydown', (e) => {
        if (window.blockShipControls) return;
        const key = e.key.toLowerCase();
        if (e.shiftKey) isWarping = true;
        if (key === 'w') controls.thrust = Math.min(controls.thrust + 5.0, 150.0);
        if (key === 's') controls.thrust = Math.max(controls.thrust - 4.0, -50.0);
        if (key === 'a') controls.yaw = 0.02;
        if (key === 'd') controls.yaw = -0.02;
        if (e.key === 'ArrowUp') controls.pitch = 0.02;
        if (e.key === 'ArrowDown') controls.pitch = -0.02;
        if (e.key === ' ' || key === 'spacebar') {
            e.preventDefault();
            controls.thrust = Math.min(controls.thrust + 25.0, 250.0);
        }
    });

    window.addEventListener('keyup', (e) => {
        const key = e.key.toLowerCase();
        if (key === 'shift') isWarping = false;
        if (['w', 's', ' '].includes(key) || e.key === ' ') controls.thrust = 0;
        if (['a', 'd'].includes(key)) controls.yaw = 0;
        if (['arrowup', 'arrowdown'].includes(e.key.toLowerCase())) controls.pitch = 0;
    });
}

export function updateFlight(camera, planets) {
    // Guard clause for Cinematic Director
    if (window.blockShipControls) return;

    currentRotation.y += controls.yaw;
    currentRotation.x += controls.pitch;
    camera.setRotationFromEuler(currentRotation);

    const forwardDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    let multiplier = isWarping ? 10.0 : 1.0; 
    velocity.add(forwardDir.multiplyScalar(controls.thrust * 0.5 * multiplier));
    velocity.multiplyScalar(0.99); 
    camera.position.add(velocity);

    planets.forEach(planet => {
        const distance = camera.position.distanceTo(planet.position);
        const radius = planet.userData.r;
        if (distance <= radius + 50) {
            if (planet.userData.type === 'solid') {
                velocity.set(0, 0, 0);
                const surfaceNormal = new THREE.Vector3().subVectors(camera.position, planet.position).normalize();
                camera.position.copy(planet.position).add(surfaceNormal.multiplyScalar(radius + 50));
                const intelEl = document.getElementById('surface-intel');
                if(intelEl) intelEl.style.display = 'block';
            }
            const nameEl = document.getElementById('p-name');
            const dataEl = document.getElementById('p-data');
            if(nameEl) nameEl.innerText = planet.userData.name;
            if(dataEl) dataEl.innerText = planet.userData.info;
        }
    });
    const spdEl = document.getElementById('spd-display');
    if(spdEl) {
        const speed = (velocity.length()).toFixed(0);
        spdEl.innerText = isWarping ? "WARP SPEED: " + speed : "VELOCITY: " + speed;
    }
}
