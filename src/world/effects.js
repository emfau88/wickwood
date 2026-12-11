// Fireflies and chimney smoke.
// Layer 2 (world). Owns fireMesh, flies, smokeMesh (initEffects).
// World RNG: yes, 180 draws (45 fireflies), after the owl.

import { PALETTE } from '../core/config.js';
import { C } from '../core/color.js';
import { TAU } from '../core/math.js';
import { R } from '../core/rng.js';
import { ell } from '../render/geometry.js';
import { Mesh } from '../render/mesh.js';
import { h } from './index.js';

export let fireMesh, flies, smokeMesh;

/* eslint-disable no-shadow -- factory locals deliberately share names with the effects it returns */
function createEffects() {
  let particle = new Mesh();
  ell(particle, [0, 0, 0], [0.055, 0.055, 0.055], C(PALETTE.effects.firefly), 1, 5, 3);
  let fireMesh = particle.build();
  let flies = Array.from({ length: 45 }, () => {
    let x = R(-57, 29),
      z = R(-42, 52);
    return { x, z, y: h(x, z) + R(0.6, 4), p: R(0, TAU) };
  });
  let smoke = new Mesh();
  ell(smoke, [0, 0, 0], [0.42, 0.45, 0.42], C(PALETTE.effects.smoke), 0.1, 7, 4);
  let smokeMesh = smoke.build();
  return { fireMesh, flies, smokeMesh };
}
/* eslint-enable no-shadow */

export function initEffects() {
  ({ fireMesh, flies, smokeMesh } = createEffects());
}
