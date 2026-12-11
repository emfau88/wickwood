// The world RNG: one seeded sequence, drawn by world, owl and fireflies in that order (see main.js).
// Layer 0 (core). Owns seed; only rand() writes it.
// World RNG: this is it. Draw only in render/geometry.js, world/, owl/ (tools/check-layers.js); new code uses makeRng().

import { CONFIG } from './config.js';
import { mix } from './math.js';

export let seed = CONFIG.world.seed;

export const rand = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
export const R = (a, b) => mix(a, b, rand());
export const pick = a => a[Math.floor(rand() * a.length)];
