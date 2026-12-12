import { Engine } from './core/Engine.js';
import { Catalog } from './world/catalog.js';

const container = document.getElementById('app');
const engine = new Engine(container);

console.log('AI-World-Engine-v38 initialized with:', Object.keys(Catalog));
engine.start();
