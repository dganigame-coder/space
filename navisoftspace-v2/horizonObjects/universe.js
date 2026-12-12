import * as THREE from 'https://esm.sh/three@0.170.0';

export class UniverseGenerator {
    constructor(scene) {
        this.scene = scene;
        this.generatedSectors = new Set();
        this.cosmicBodies = [];
        this.sectorSize = 50000;
    }

    update(cameraPosition) {
        const sectorX = Math.floor(cameraPosition.x / this.sectorSize);
        const sectorZ = Math.floor(cameraPosition.z / this.sectorSize);
        const sectorKey = `${sectorX},${sectorZ}`;

        if (!this.generatedSectors.has(sectorKey)) {
            this.generatedSectors.add(sectorKey);
            this.generateSector(sectorX, sectorZ);
        }
    }

    generateSector(sX, sZ) {
        if (Math.abs(sX) <= 1 && Math.abs(sZ) <= 1) return; 

        const originX = sX * this.sectorSize;
        const originZ = sZ * this.sectorSize;
        const sectorRoll = Math.random();

        if (sectorRoll < 0.4) {
            this.spawnSolarSystem(originX, originZ);
        } else if (sectorRoll < 0.65) {
            this.spawnNebulaCluster(originX, originZ);
        } else if (sectorRoll < 0.85) {
            this.spawnCosmicAnomaly(originX, originZ);
        }
    }

    spawnSolarSystem(ox, oz) {
        const numSuns = Math.floor(Math.random() * 3) + 1;
        const systemCenter = new THREE.Vector3(ox + this.rand(), Math.random() * 5000 - 2500, oz + this.rand());

        for (let i = 0; i < numSuns; i++) {
            const starOffset = new THREE.Vector3((i - (numSuns-1)/2) * 1200, 0, 0);
            const starPos = systemCenter.clone().add(starOffset);
            const starColors = [0xffaa00, 0xff3300, 0x00aaff, 0xffffff, 0x9900ff];
            const chosenColor = starColors[Math.floor(Math.random() * starColors.length)];

            this.createObject('star', starPos, 800, {
                name: numSuns > 1 ? `Binary Core Star ${String.fromCharCode(65+i)}` : "Main Sequence Star",
                color: chosenColor,
                info: "High gravity stellar core."
            });
        }

        const numPlanets = Math.floor(Math.random() * 6) + 2;
        for (let i = 0; i < numPlanets; i++) {
            const orbitRadius = 4000 + (i * 3500);
            const angle = Math.random() * Math.PI * 2;
            const planetPos = new THREE.Vector3(
                systemCenter.x + Math.cos(angle) * orbitRadius,
                systemCenter.y + (Math.random() * 400 - 200),
                systemCenter.z + Math.sin(angle) * orbitRadius
            );

            const isGas = Math.random() > 0.5;
            this.createObject(isGas ? 'gas' : 'solid', planetPos, Math.random() * 300 + 100, {
                name: `Exoplanet Designated ${ox.toString().slice(-3)}-${i}`,
                info: isGas ? "Atmospheric density highly toxic." : "Solid surface structure verified."
            });
        }
    }

    spawnNebulaCluster(ox, oz) {
        const center = new THREE.Vector3(ox + this.rand(), Math.random() * 4000 - 2000, oz + this.rand());
        const colors = [0xff00ff, 0x00ffff, 0xff5500, 0x00ff00];
        const nebulaColor = colors[Math.floor(Math.random() * colors.length)];

        this.createObject('nebula', center, 6000, {
            name: "Gaseous Nebula Cloud",
            isBreathing: true,
            color: nebulaColor,
            info: "Intense particulate concentration."
        });
    }

    spawnCosmicAnomaly(ox, oz) {
        const pos = new THREE.Vector3(ox + this.rand(), Math.random() * 2000 - 1000, oz + this.rand());
        if (Math.random() > 0.5) {
            this.createObject('blackhole', pos, 1500, {
                name: "Class-G Singularity",
                info: "Gravitational lensing detected."
            });
        } else {
            this.createObject('supernova', pos, 3000, {
                name: "Collapsing Supernova Remnant",
                isBreathing: true,
                info: "Stellar explosion framework."
            });
        }
    }

    createObject(type, position, radius, userData) {
        let geo, mat;
        if (type === 'star') {
            geo = new THREE.SphereGeometry(radius, 32, 32);
            mat = new THREE.MeshBasicMaterial({ color: userData.color || 0xffffff });
        } else if (type === 'blackhole') {
            geo = new THREE.SphereGeometry(radius, 32, 32);
            mat = new THREE.MeshBasicMaterial({ color: 0x050505 });
        } else {
            geo = new THREE.SphereGeometry(radius, 16, 16);
            mat = new THREE.MeshLambertMaterial({ 
                color: userData.color || 0x888888, 
                wireframe: type === 'nebula' || type === 'supernova' 
            });
        }

        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(position);
        mesh.userData = { type, r: radius, ...userData };
        this.scene.add(mesh);
        this.cosmicBodies.push(mesh);
    }

    rand() { return (Math.random() - 0.5) * this.sectorSize; }
}
