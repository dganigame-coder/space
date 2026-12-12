import { Engine } from './core/Engine.js';
import { catalog } from './world/catalog.js';

const engine = new Engine();
engine.load(catalog);
engine.start();

console.log("AI-World-Engine-v38 initialized successfully.");
