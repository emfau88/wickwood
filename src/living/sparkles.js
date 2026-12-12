// Glitter and soap bubbles from the shimmer flower (V0.3.7). While the owl carries the flower in flight, both appear
// at the flower, fall slowly and stay where they land until the page is reloaded (not saved, by the client's wish).
// Every particle is decided once, when it appears: start, landing point and time to fall. Its path in between is
// worked out by the graphics card (render/sparkles.js), so particles in the air or on the ground cost no JavaScript.
// When a kind is full, a new particle takes the place of the oldest; the oldest fade out before (sparkle.vert.glsl).
// Layer 4 (living). Owns sparkles. Nothing here changes the game: no collision, no state other than its own.
// World RNG: no; every number comes from hash() of the particle's serial number.

import { clamp, mix, TAU } from '../core/math.js';
import { physicalSurface, walkSupport } from '../sim/collision.js';
import { anim, graphics } from '../sim/state.js';

// Floats per particle: start x y z, landing x y z, time it appears, seconds to fall, seed (0..1).
export const FLOATS = 9;

// style: how render/sparkles.js draws the kind. rate: particles per second gliding and flapping. speed: fall speed in
// m/s. size: radius in m (from the seed, the same formula as in sparkle.vert.glsl). spread: random offset at the
// flower. drift: how far it drifts while falling.
const KINDS = [
  {
    name: 'glitter',
    style: 0,
    cap: 6000,
    rate: [40, 120],
    speed: [0.5, 0.85],
    size: [0.04, 0.07],
    spread: 0.4,
    drift: 1.6,
  },
  {
    name: 'bubble',
    style: 1,
    cap: 400,
    rate: [3, 7],
    speed: [0.24, 0.36],
    size: [0.08, 0.18],
    spread: 0.45,
    drift: 2.6,
  },
];

// Per kind: data (cap particles), head (next slot), total (ever made), pending (slots to upload) or all (upload
// everything), acc (fraction of the next particle).
export const sparkles = {
  kinds: KINDS.map(k => ({
    ...k,
    data: new Float32Array(k.cap * FLOATS),
    head: 0,
    total: 0,
    pending: [],
    all: false,
    acc: 0,
  })),
  last: null, // where and when the last frame with the flower in flight was: [x, y, z, time]
};

// The same number for the same inputs, between 0 and 1.
export function hash(n, k) {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(k + 0x632be5ab, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

// The surface a particle falling at (x, z) from height y comes to rest on: ground or water, a roof, a rock, a branch,
// the nest. The same supports as for dropped items.
export function landingHeight(x, y, z) {
  const s = walkSupport(x, z, y, true);
  return s ? s.y : physicalSurface(x, z);
}

export const sizeOf = (k, seed) => mix(k.size[0], k.size[1], (seed * 13.7) % 1);

function spawn(k, p, t) {
  const n = k.total++,
    r = i => hash(n + (k === sparkles.kinds[0] ? 0 : 0x40000000), i),
    x0 = p[0] + (r(0) - 0.5) * 2 * k.spread,
    y0 = p[1] + (r(1) - 0.5) * k.spread,
    z0 = p[2] + (r(2) - 0.5) * 2 * k.spread,
    seed = r(7),
    a = r(3) * TAU,
    d = k.drift * (0.25 + 0.75 * r(4)),
    x1 = x0 + Math.cos(a) * d,
    z1 = z0 + Math.sin(a) * d,
    // a bubble rests on its lower edge, a glitter flake lies flat just above the surface
    lift = k.name === 'bubble' ? sizeOf(k, seed) * 0.6 : 0.012,
    y1 = Math.min(y0, landingHeight(x1, y0, z1) + lift),
    fall = (y0 - y1) / mix(k.speed[0], k.speed[1], r(6)),
    slot = k.head;
  k.data.set([x0, y0, z0, x1, y1, z1, t, fall, seed], slot * FLOATS);
  // nobody uploads (no graphics for it): mark everything instead of an ever longer list
  if (k.pending.length >= k.cap) {
    k.pending.length = 0;
    k.all = true;
  } else if (!k.all) k.pending.push(slot);
  k.head = (slot + 1) % k.cap;
}

// Once per frame. active: the owl carries the flower in flight. at: the flower's position. now: runtime.simTime.
// Particles are spread evenly along the way since the last frame, each with its own time, so a fast owl leaves a
// smooth trail. Quality Low makes half as many.
export function stepSparkles(dt, active, at, now) {
  if (!active) {
    sparkles.last = null;
    return;
  }
  const from = sparkles.last || [...at, now],
    flap = clamp(anim.flap / 0.64, 0, 1),
    fewer = graphics.quality === 1 ? 0.5 : 1;
  for (const k of sparkles.kinds) {
    k.acc += mix(k.rate[0], k.rate[1], flap) * fewer * dt;
    const n = Math.floor(k.acc);
    k.acc -= n;
    for (let i = 1; i <= n; i++) {
      const f = i / n;
      spawn(
        k,
        [mix(from[0], at[0], f), mix(from[1], at[1], f), mix(from[2], at[2], f)],
        mix(from[3], now, f),
      );
    }
  }
  sparkles.last = [...at, now];
}

// How many particles of a kind exist (at most its cap).
export const sparkleCount = k => Math.min(k.total, k.cap);
