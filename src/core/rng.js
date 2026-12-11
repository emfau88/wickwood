import { CONFIG } from './config.js';
import { mix } from './math.js';

export let seed = CONFIG.world.seed;

export const rand = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
export const R = (a, b) => mix(a, b, rand());
export const pick = a => a[Math.floor(rand() * a.length)];
