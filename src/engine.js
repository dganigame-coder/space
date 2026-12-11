```javascript
// Optimized 4K Render Pipeline
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(window.devicePixelRatio > 2 ? 2 : 1); // Cap at 2x for 4K stability
renderer.toneMapping = THREE.ACESFilmicToneMapping; // Cinematic look
renderer.outputEncoding = THREE.sRGBEncoding;

// PBR Material Factory
const createPlanet = (map, normal) => {
    return new THREE.MeshPhysicalMaterial({
        map,
        normalMap: normal,
        roughness: 0.7,
        metalness: 0.1,
        clearcoat: 0.5
    });
};
```
