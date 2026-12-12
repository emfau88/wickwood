// Lava drops from the lava flower (V0.3.8). While the owl carries the lava flower in flight, glowing drops fall from
// the bloom: straight down, faster and faster. Where a drop lands it leaves a small glowing puddle that cools to a dark
// crust in about a minute, so the way the owl flew glows on the ground; in water it goes out in a puff of steam.
// Behind the bloom streams a tail of fire: soft flames that swell and fade within a second, and embers that sink, drift
// aside and go out in the air (neither ever lands). Nothing is saved: after a reload the puddles
// are gone. V0.3.8 sets nothing on fire; every landing is reported (event 'lavaLanded' with place and surface), which
// is where the fire will light the houses (PLAN_LAVABLUME.md).
// Like the glitter (living/sparkles.js), every particle is decided once, when it appears: start, landing point, time
// it appears and seconds to fall, in the same rows of floats; render/sparkles.js draws them on the graphics card.
// Layer 4 (living). Owns lava. Nothing here changes the game: no collision, no state other than its own.
// World RNG: no; every number comes from hash() of the drop's serial number.

import { emit } from '../core/events.js';
import { TAU, clamp, mix } from '../core/math.js';
import { physicalSurface, terrainHeight, walkSupport } from '../sim/collision.js';
import { anim, graphics } from '../sim/state.js';
import { FLOATS, hash } from './sparkles.js';

// A drop falls from rest with GRAVITY (m/s², less than real, so the eye can follow it): height y0 - (y0 - y1) s² with
// s the share of its fall time, the same in sparkle.vert.glsl. Steam: STEAM_PUFFS puffs, each rising for STEAM_TIME s.
export const GRAVITY = 7,
  STEAM_TIME = 2.6,
  STEAM_PUFFS = 3;

// style: how render/sparkles.js draws the kind (2 drop that lies as a puddle, 3 drop that goes out in water, 4 steam,
// 5 ember, 6 flame). size: radius in m of a falling drop (a puddle is 5 times as wide), of a puff of steam or a flame
// as it starts, or of an ember's glow.
const KINDS = [
  { name: 'drop', style: 2, cap: 2000, size: [0.06, 0.09] },
  { name: 'dip', style: 3, cap: 60, size: [0.06, 0.09] },
  { name: 'steam', style: 4, cap: 180, size: [0.2, 0.32] },
  { name: 'ember', style: 5, cap: 900, size: [0.09, 0.17] },
  { name: 'flame', style: 6, cap: 160, size: [0.16, 0.28] },
];
// RATE: drops per second gliding and flapping. SPREAD: random offset at the bloom. DRIFT: how far a drop drifts while
// falling. EMBER_RATE: embers per second gliding and flapping; EMBER_LIFE: seconds until one goes out; EMBER_DRIFT and
// EMBER_SINK: how far it drifts aside and sinks in that time. FLAME_RATE, FLAME_LIFE, FLAME_RISE: the same for the
// flames, which rise a little (hot air) and drift aside half as far. JUMP: farther than this in one frame is a jump.
export const RATE = [10, 24],
  SPREAD = 0.08,
  DRIFT = 0.4,
  EMBER_RATE = [90, 220],
  EMBER_LIFE = [0.8, 2.2],
  EMBER_DRIFT = 0.9,
  EMBER_SINK = [0.2, 1.4],
  FLAME_RATE = [40, 80],
  FLAME_LIFE = [0.6, 1.3],
  FLAME_RISE = [0.1, 0.6],
  JUMP = 6;

// Per kind as in living/sparkles.js: data, head, total, pending or all, plus the drops still in the air (landings, by
// time) and counters for the tests. held: the owl holds the lava flower (for the bubbling sound, ui/audio.js).
export const lava = {
  kinds: KINDS.map(k => ({
    ...k,
    data: new Float32Array(k.cap * FLOATS),
    head: 0,
    total: 0,
    pending: [],
    all: false,
  })),
  made: 0,
  acc: 0,
  embers: 0,
  emberAcc: 0,
  flames: 0,
  flameAcc: 0,
  last: null,
  landings: [],
  landed: 0,
  hissed: 0,
  held: false,
};
const [drops, dips, steam, embers, flames] = lava.kinds;

function put(k, row) {
  const slot = k.head;
  k.data.set(row, slot * FLOATS);
  k.total++;
  if (k.pending.length >= k.cap) {
    k.pending.length = 0;
    k.all = true;
  } else if (!k.all) k.pending.push(slot);
  k.head = (slot + 1) % k.cap;
}

// Where a drop falling at (x, z) from height y comes to rest: the same supports as the glitter (ground, roof, rock,
// branch, nest) and water, which is ground with water above it.
export function landingOf(x, y, z) {
  const s = walkSupport(x, z, y, true),
    surface = s ? s.name : 'Boden',
    top = s ? s.y : physicalSurface(x, z),
    water = surface === 'Boden' && physicalSurface(x, z) - terrainHeight(x, z) >= 0.04;
  return { y: top, surface: water ? 'Wasser' : surface, water };
}

function spawn(p, t) {
  const n = lava.made++,
    r = i => hash(n + 0x20000000, i),
    x0 = p[0] + (r(0) - 0.5) * 2 * SPREAD,
    y0 = p[1] - 0.04,
    z0 = p[2] + (r(2) - 0.5) * 2 * SPREAD,
    a = r(3) * TAU,
    d = DRIFT * (0.25 + 0.75 * r(4)),
    x1 = x0 + Math.cos(a) * d,
    z1 = z0 + Math.sin(a) * d,
    at = landingOf(x1, y0, z1),
    // a puddle lies just above what it landed on; in water the drop goes out at the surface
    y1 = Math.min(y0, at.y + (at.water ? 0 : 0.015)),
    fall = Math.sqrt((2 * (y0 - y1)) / GRAVITY),
    end = t + fall;
  put(at.water ? dips : drops, [x0, y0, z0, x1, y1, z1, t, fall, r(7)]);
  if (at.water)
    for (let i = 0; i < STEAM_PUFFS; i++) {
      const b = r(10 + i) * TAU,
        w = 0.15 + 0.35 * r(20 + i);
      put(steam, [
        x1,
        y1 + 0.03,
        z1,
        x1 + Math.cos(b) * w,
        y1 + 1.1 + 0.7 * r(30 + i),
        z1 + Math.sin(b) * w,
        end + i * 0.14,
        STEAM_TIME,
        r(40 + i),
      ]);
    }
  // keep the drops in the air sorted by the time they land
  const l = { t: end, p: [x1, y1, z1], surface: at.surface, water: at.water };
  let place = lava.landings.length;
  while (place > 0 && lava.landings[place - 1].t > end) place--;
  lava.landings.splice(place, 0, l);
}

// An ember: from the bloom it drifts aside and sinks, slowing down, and goes out after its life (sparkle.vert.glsl).
function spark(p, t) {
  const n = lava.embers++,
    r = i => hash(n + 0x30000000, i),
    a = r(3) * TAU,
    d = EMBER_DRIFT * (0.2 + 0.8 * r(4)),
    x0 = p[0] + (r(0) - 0.5) * 3 * SPREAD,
    y0 = p[1] + (r(1) - 0.5) * 2 * SPREAD,
    z0 = p[2] + (r(2) - 0.5) * 3 * SPREAD;
  put(embers, [
    x0,
    y0,
    z0,
    x0 + Math.cos(a) * d,
    y0 - mix(EMBER_SINK[0], EMBER_SINK[1], r(5)),
    z0 + Math.sin(a) * d,
    t,
    mix(EMBER_LIFE[0], EMBER_LIFE[1], r(6)),
    r(7),
  ]);
}

// A flame: from the bloom it rises a little and drifts aside, slowing down, swells and fades (sparkle.vert.glsl).
function flare(p, t) {
  const n = lava.flames++,
    r = i => hash(n + 0x38000000, i),
    a = r(3) * TAU,
    d = EMBER_DRIFT * 0.5 * r(4);
  put(flames, [
    p[0],
    p[1] - 0.05,
    p[2],
    p[0] + Math.cos(a) * d,
    p[1] - 0.05 + mix(FLAME_RISE[0], FLAME_RISE[1], r(5)),
    p[2] + Math.sin(a) * d,
    t,
    mix(FLAME_LIFE[0], FLAME_LIFE[1], r(6)),
    r(7),
  ]);
}

// Once per frame. active: the owl carries the lava flower in flight; held: it holds it (also sitting). at: the bloom.
// now: runtime.simTime. Drops spread evenly along the way since the last frame (as the glitter); quality Low makes half
// as many. Drops already falling land even after the flower is let go.
export function stepLava(dt, active, at, now, held = false) {
  lava.held = held;
  while (lava.landings.length && lava.landings[0].t <= now) {
    const l = lava.landings.shift();
    lava.landed++;
    if (l.water) lava.hissed++;
    emit('lavaLanded', l);
  }
  if (!active) {
    lava.last = null;
    return;
  }
  // a jump (the owl set somewhere else in one frame) leaves no line of lava along the way
  if (lava.last && Math.hypot(at[0] - lava.last[0], at[1] - lava.last[1], at[2] - lava.last[2]) > JUMP)
    lava.last = null;
  const from = lava.last || [...at, now],
    flap = clamp(anim.flap / 0.64, 0, 1),
    low = graphics.quality === 1 ? 0.5 : 1;
  // spread evenly along the way since the last frame
  const along = (count, make) => {
    for (let i = 1; i <= count; i++) {
      const f = i / count;
      make([mix(from[0], at[0], f), mix(from[1], at[1], f), mix(from[2], at[2], f)], mix(from[3], now, f));
    }
  };
  // how many of a kind are due this frame (rate per second gliding and flapping); the rest carries over
  const due = (key, rate) => {
    lava[key] += mix(rate[0], rate[1], flap) * low * dt;
    const count = Math.floor(lava[key]);
    lava[key] -= count;
    return count;
  };
  along(due('acc', RATE), spawn);
  along(due('emberAcc', EMBER_RATE), spark);
  along(due('flameAcc', FLAME_RATE), flare);
  lava.last = [...at, now];
}
