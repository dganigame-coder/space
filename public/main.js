// ... (Existing imports and setup)
const planetMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0x00ffcc) }
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform float uTime; uniform vec3 uColor; varying vec2 vUv; void main() { gl_FragColor = vec4(uColor * (0.5 + 0.5 * sin(vUv.y * 10.0 + uTime)), 1.0); }`
});

function animate(time) {
  requestAnimationFrame(animate);
  planetMaterial.uniforms.uTime.value = time * 0.001;
  renderer.render(scene, camera);
}
animate(0);

window.updatePlanetShader = (colorHex) => {
  planetMaterial.uniforms.uColor.value.set(colorHex);
};
