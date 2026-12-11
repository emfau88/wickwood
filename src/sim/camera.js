import { CONFIG } from '../core/config.js';
import { add, clamp, len, mix, mul, sub } from '../core/math.js';
import { physicalSurface, solid } from './collision.js';
import { anim, camera, flight } from './state.js';
import { tx, ty, tz } from '../world/index.js';

// -----------------------------------------------------------------------------
// 14 / CAMERA — independent touch orbit & obstruction shortening
// -----------------------------------------------------------------------------
export function updateCamera(dt) {
  if (!camera.drag) {
    camera.idle += dt;
    if (!flight.perched && camera.idle > 2.2 && camera.viewMode === 0) {
      camera.orbit *= Math.exp(-dt * 1.25);
      camera.elevation *= Math.exp(-dt * 1.25);
    }
  }
  let speedFactor = clamp((flight.speed - 9) / 16, 0, 1),
    a = flight.yaw + camera.orbit + (camera.viewMode === 1 ? 1.35 : camera.viewMode === 2 ? 2.8 : 0),
    r = mix(CONFIG.camera.flightDistance * 0.83 + speedFactor * 1.2, 2.5, anim.fold),
    height = mix(CONFIG.camera.flightHeight * 0.86, 1.15, anim.fold) + Math.sin(camera.elevation) * r;
  let hollow =
    clamp((4.6 - Math.hypot(flight.pos[0] - tx, flight.pos[2] - tz)) / 2, 0, 1) *
    clamp((ty + 16 - flight.pos[1]) / 3, 0, 1);
  r = mix(r, 1.65, hollow);
  height = mix(height, 0.83 + Math.sin(camera.elevation) * 1.5, hollow);
  let anchor = add(flight.pos, [0, 0.24, 0]);
  let want = add(anchor, [
    -Math.sin(a) * r * Math.cos(camera.elevation),
    height,
    Math.cos(a) * r * Math.cos(camera.elevation),
  ]);
  want[1] = Math.max(want[1], physicalSurface(want[0], want[2]) + 0.65);
  let line = sub(want, anchor),
    safe = 1;
  for (let j = 1; j <= CONFIG.camera.collisionSamples; j++) {
    let k = j / CONFIG.camera.collisionSamples,
      p = add(anchor, mul(line, k));
    if (solid(p, 0.16) || p[1] < physicalSurface(p[0], p[2]) + 0.2) {
      safe = Math.max(0.035, (j - 1) / CONFIG.camera.collisionSamples);
      break;
    }
  }
  // V0.3.4: pull in fast but gliding (max 18 m/s) instead of snapping when something blocks the view line
  let lineLen = Math.max(len(line), 0.01);
  if (camera.distance === null) camera.distance = safe;
  else if (safe < camera.distance) camera.distance = Math.max(safe, camera.distance - (dt * 18) / lineLen);
  else camera.distance = mix(camera.distance, safe, 1 - Math.exp(-dt * 3));
  want = add(anchor, mul(line, camera.distance));
  let t = add(flight.pos, [
    Math.sin(a) * (camera.viewMode ? 0 : mix(4.0, 0.38, anim.fold)),
    0.31 + Math.sin(camera.elevation) * 0.2,
    -Math.cos(a) * (camera.viewMode ? 0 : mix(4.0, 0.38, anim.fold)),
  ]);
  if (!camera.cam || len(sub(camera.cam, want)) > 35) {
    camera.cam = want;
    camera.target = t;
  } else {
    let next = add(camera.cam, mul(sub(want, camera.cam), 1 - Math.exp(-dt * CONFIG.camera.response)));
    // V0.3.4: no hard snap to the target. Lift above the ground, and if the smoothed point touches an
    // obstacle, take the free point closest to it on the way to a free goal (target, or the last free point of the view line).
    next[1] = Math.max(next[1], physicalSurface(next[0], next[2]) + 0.18);
    if (solid(next, 0.12)) {
      let goal = solid(want, 0.12) ? add(anchor, mul(line, safe)) : want,
        lo = 0,
        hi = 1;
      for (let i = 0; i < 7; i++) {
        let m = (lo + hi) / 2;
        if (solid(add(goal, mul(sub(next, goal), m)), 0.12)) hi = m;
        else lo = m;
      }
      next = add(goal, mul(sub(next, goal), lo));
    }
    camera.cam = next;
    camera.target = add(camera.target || t, mul(sub(t, camera.target || t), 1 - Math.exp(-dt * 9)));
  }
  return camera.target || t;
}
