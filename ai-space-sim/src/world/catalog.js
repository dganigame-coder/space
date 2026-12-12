import * as THREE from 'three';
import { hashString, rng, safeColor, toColors, clamp } from '../core/utils.js';

// Linear-space color helper for scattering coefficients.
const lin = (r, g, b) => new THREE.Color(r, g, b);

// Reference visuals for real bodies.
export const KNOWN_BODIES = {
  sun:      { kind: 'star', temperature: 5772 },
  mercury:  { kind: 'planet', surface: 'barren', palette: ['#3d3a37', '#55504b', '#8a847c', '#a59d93', '#c9c1b6'] },
  venus:    { kind: 'planet', surface: 'cloudy', palette: ['#7a5a30', '#c9a66b', '#e3c891', '#f0dcae', '#fff1d0'], atmosphere: { color: lin(1.0, 0.8, 0.45), density: 1.3, mie: 0.8, thickness: 0.06 } },
  earth:    { kind: 'planet', surface: 'terran', palette: ['#020c24', '#0a4566', '#1d3a10', '#5b4a35', '#eef2f6'], seaLevel: 0.05, clouds: { cover: 0.4, speed: 0.01 }, cityLights: true, atmosphere: { color: lin(0.175, 0.41, 1.0), density: 1.0, mie: 0.3, thickness: 0.035 }, tilt: 0.41 },
  moon:     { kind: 'planet', surface: 'barren', palette: ['#3a3a3c', '#505052', '#8e8c88', '#a8a6a1', '#cfccc6'] },
  mars:     { kind: 'planet', surface: 'desert', palette: ['#3d2015', '#2a1912', '#b4542a', '#d58d5c', '#e6c3a0'], atmosphere: { color: lin(1.0, 0.62, 0.38), density: 0.35, mie: 1.0, thickness: 0.03 }, tilt: 0.44 },
  phobos:   { kind: 'asteroid', color: '#5a5048' },
  deimos:   { kind: 'asteroid', color: '#6a6058' },
  ceres:    { kind: 'planet', surface: 'barren', palette: ['#3b3a38', '#4a4846', '#77736d', '#8e8a83', '#b0aca5'] },
  jupiter:  { kind: 'gas_giant', palette: ['#c9b79c', '#8c6a4f', '#ece0c8', '#a0522d', '#6b5a4a'], bands: 22, storm: true, stormColor: '#b04a2a', contrast: 1.0, atmosphere: { color: lin(0.8, 0.75, 0.65), density: 0.5 }, tilt: 0.05 },
  io:       { kind: 'planet', surface: 'desert', palette: ['#6b5a1e', '#3d2e12', '#d9c75a', '#e8d98a', '#f2eab0'] },
  europa:   { kind: 'planet', surface: 'ice', palette: ['#8a6a4a', '#8e5a38', '#c9b8a0', '#e8e2d6', '#f5f2ec'] },
  ganymede: { kind: 'planet', surface: 'barren', palette: ['#4a4038', '#5c5248', '#8a7e70', '#a89c8c', '#c8bcae'] },
  callisto: { kind: 'planet', surface: 'barren', palette: ['#2e2924', '#3d362f', '#6b6056', '#857a6e', '#a3998c'] },
  saturn:   { kind: 'gas_giant', palette: ['#d8c59a', '#bfa472', '#ede0bd', '#a68a5a', '#8a7a5a'], bands: 28, storm: false, contrast: 0.5, rings: { inner: 1.24, outer: 2.27, colorA: '#dccaa6', colorB: '#8f8170' }, atmosphere: { color: lin(0.9, 0.8, 0.6), density: 0.45 }, tilt: 0.47, oblateness: 0.9 },
  titan:    { kind: 'planet', surface: 'cloudy', palette: ['#5a3a12', '#a0702a', '#c08a3a', '#d9a050', '#e8b870'], atmosphere: { color: lin(1.0, 0.6, 0.25), density: 1.6, mie: 1.2, thickness: 0.12 } },
  enceladus:{ kind: 'planet', surface: 'ice', palette: ['#b9c6cf', '#9fb3c2', '#e6eef3', '#f4f8fa', '#ffffff'] },
  uranus:   { kind: 'gas_giant', palette: ['#9fd6dc', '#88c8d0', '#b5e4e8', '#7fbcc6', '#a8dce2'], bands: 10, storm: false, contrast: 0.15, rings: { inner: 1.6, outer: 2.0, colorA: '#4a5560', colorB: '#2a3036', opacity: 0.35 }, atmosphere: { color: lin(0.4, 0.8, 0.9), density: 0.7 }, tilt: 1.71 },
  neptune:  { kind: 'gas_giant', palette: ['#2f56c9', '#2445a8', '#4f74e0', '#1d3a8a', '#6d8ff0'], bands: 14, storm: true, stormColor: '#14234f', contrast: 0.5, atmosphere: { color: lin(0.25, 0.45, 1.0), density: 0.8 }, tilt: 0.49 },
  triton:   { kind: 'planet', surface: 'ice', palette: ['#8a6a5a', '#9a7a6a', '#d2c4b8', '#e9e0d8', '#f6f0ea'] },
  pluto:    { kind: 'planet', surface: 'ice', palette: ['#5e3420', '#8a5a3a', '#c9a585', '#e8d8c4', '#f3ebe0'], atmosphere: { color: lin(0.4, 0.6, 1.0), density: 0.15, thickness: 0.03 } },
  charon:   { kind: 'planet', surface: 'barren', palette: ['#3a3432', '#4d4542', '#7d7470', '#968d88', '#b5aca6'] },
  'milky way': { kind: 'spiral_galaxy', color: '#7fa8ff', arms: 4, twist: 3.2 },
  andromeda: { kind: 'spiral_galaxy', color: '#9ab8ff', arms: 2, twist: 3.6, inclination: 1.2 },
  'sagittarius a': { kind: 'black_hole' },
  'm87': { kind: 'black_hole' },
  'pulsar': { kind: 'pulsar', color: '#ffffff' },
  'quasar': { kind: 'quasar', color: '#ffcc00' },
  'orion nebula': { kind: 'nebula', palette: ['#4fd1c5', '#e0457b', '#ff9a6b', '#3a1f5d'] },
  'carina nebula': { kind: 'nebula', palette: ['#5ad2ff', '#ff6a3d', '#ffc48a', '#2a1a40'] },
  'pillars of creation': { kind: 'nebula', palette: ['#6be0d0', '#d65a3a', '#e8a86a', '#2a1c14'] },
  'eagle nebula': { kind: 'nebula', palette: ['#6be0d0', '#d65a3a', '#e8a86a', '#2a1c14'] },
  'crab nebula': { kind: 'nebula', palette: ['#6ad1ff', '#ff5a3a', '#ffd27a', '#202a5a'] },
  'asteroid belt': { kind: 'asteroid_belt', color: '#7a6e62' },
  'kuiper belt': { kind: 'asteroid_belt', color: '#9aa4b0' },
  halley: { kind: 'comet', color: '#3a3430' },
};

const TYPE_ALIASES = {
  star: 'star', sun: 'star', red_dwarf: 'star', white_dwarf: 'star', neutron_star: 'star', pulsar: 'pulsar',
  gas_giant: 'gas_giant', ice_giant: 'gas_giant', jovian: 'gas_giant',
  terrestrial: 'terran', ocean_world: 'terran', terran: 'terran', earthlike: 'terran', earth_like: 'terran', super_earth: 'terran',
  desert: 'desert', barren: 'barren', rocky: 'barren', moon: 'barren', dwarf_planet: 'ice', ice: 'ice', icy: 'ice',
  lava: 'lava', volcanic: 'lava', cloudy: 'cloudy', venus_like: 'cloudy',
  asteroid: 'asteroid', irregular_body: 'asteroid', icosahedron: 'asteroid',
  asteroid_belt: 'asteroid_belt', belt: 'asteroid_belt', debris_disk: 'asteroid_belt', oort_cloud: 'asteroid_belt',
  comet: 'comet', ring: 'ring', planetary_ring: 'ring', disk: 'ring',
  spiral_galaxy: 'spiral_galaxy', galaxy: 'spiral_galaxy',
  nebula: 'nebula', supernova_shell: 'nebula', shell: 'nebula', cloud: 'nebula',
  black_hole: 'black_hole', accretion_disk: 'black_hole', quasar: 'quasar',
};
// ... (rest of file remains unchanged)
