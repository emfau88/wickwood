// Runtime state: flight, camera, input, runtime, graphics, ui, anim; helpers forward, key, angleDiff.
// Layer 3 (sim). Owns these objects; which module writes which field: ARCHITEKTUR_PLAN.md 2.3.
// World RNG: no.

import { home } from '../world/index.js';

export let flight, runtime;

export function initState() {
  flight = {
    pos: home.slice(),
    yaw: 0,
    pitch: 0,
    bank: 0,
    speed: 0,
    perched: true,
    landTarget: null,
    collisionCool: 0,
    contactTime: 0,
    autoLand: false,
    takeoffGrace: 0,
    walkPhase: 0,
    walkBlend: 0,
    walkSurface: 'Nest',
    manualTakeoff: false,
    waitForDownRelease: false,
  };

  runtime = { active: false, simTime: 0, frame: 0, last: performance.now(), visited: new Set() };
}

export const camera = {
  cam: null,
  target: null,
  viewMode: 0,
  orbit: 0,
  elevation: 0,
  drag: false,
  idle: 0,
  distance: null,
};

export const input = { keys: {}, touch: { x: 0, y: 0, flap: false } };

// look: 1 = Look 1 (V0.3.6), 0 = the V0.3.4 look (only if Look 1 does not compile, and for the image tests).
export const graphics = { quality: 0, scale: 1, lowTime: 0, look: 1 };

export const ui = { callUntil: 0, toastUntil: 0, nearPerch: null };

export const anim = { flap: 0, fold: 1, phase: 0, brake: 0, attackUntil: 0 };

export const forward = () => [
  Math.sin(flight.yaw) * Math.cos(flight.pitch),
  Math.sin(flight.pitch),
  -Math.cos(flight.yaw) * Math.cos(flight.pitch),
];

export const key = (...k) => k.some(x => input.keys[x]);

export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
