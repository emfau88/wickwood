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
  ell(particle, [0, 0, 0], [0.055, 0.055, 0.055], C('f7d68a'), 1, 5, 3);
  let fireMesh = particle.build();
  let flies = Array.from({ length: 45 }, () => {
    let x = R(-57, 29),
      z = R(-42, 52);
    return { x, z, y: h(x, z) + R(0.6, 4), p: R(0, TAU) };
  });
  let smoke = new Mesh();
  ell(smoke, [0, 0, 0], [0.42, 0.45, 0.42], C('637681'), 0.1, 7, 4);
  let smokeMesh = smoke.build();
  return { fireMesh, flies, smokeMesh };
}
export function initEffects() {
  /* eslint-enable no-shadow */
  ({ fireMesh, flies, smokeMesh } = createEffects());
}
