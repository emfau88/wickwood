// Colour helpers: C('rrggbb') -> [r, g, b] in 0..1, shade().
// Layer 0 (core). Owns no state.
// World RNG: no.

import { clamp } from './math.js';

export const C = hex => {
  let n = parseInt(hex.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
export const shade = (c, s) => c.map(v => clamp(v * s, 0, 1));
