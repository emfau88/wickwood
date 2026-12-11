// Flight controller: move, walk, landing, takeoff, perches, nest assist, reset (Heimkehr).
// Layer 3 (sim). Writes flight; reset() also camera and anim.
// World RNG: no.

import { CONFIG } from '../core/config.js';
import { emit } from '../core/events.js';
import { add, clamp, len, mix, mul, norm, sub } from '../core/math.js';
import { block, ground, nearbyRock, slide, solid, walkBlocked, walkSupport } from './collision.js';
import { toast } from './notify.js';
import { angleDiff, anim, camera, flight, forward, input, key, runtime } from './state.js';
import { home, nestFloor, perches, tx, ty, tz } from '../world/index.js';
import { TEXT } from '../content/texts.de.js';
import { fill } from '../core/text.js';

export function reset() {
  camera.viewMode = 0;
  camera.orbit = camera.elevation = 0;
  camera.target = null;
  camera.distance = null;
  flight.pos = home.slice();
  flight.yaw = 0;
  flight.pitch = flight.bank = 0;
  flight.speed = 0;
  flight.perched = true;
  flight.landTarget = null;
  flight.contactTime = 0;
  flight.autoLand = false;
  flight.takeoffGrace = 0;
  flight.walkBlend = 0;
  flight.walkSurface = 'Nest';
  flight.manualTakeoff = false;
  flight.waitForDownRelease = false;
  flight.walkVelocity = 0;
  flight.stuckTime = 0;
  anim.attackUntil = 0;
  camera.cam = null;
  toast(TEXT.flight.home);
  emit('home');
}

function beginTakeoff() {
  emit('takeoff');
  flight.perched = false;
  flight.autoLand = false;
  flight.landTarget = null;
  flight.contactTime = 0;
  flight.takeoffGrace = 1.15;
  flight.manualTakeoff = false;
  flight.waitForDownRelease = false;
  flight.speed = CONFIG.flight.takeoffSpeed;
  flight.pitch = 0.1;
  flight.bank = 0;
  flight.walkVelocity = 0;
  flight.stuckTime = 0;
}

function settle(s) {
  if (!flight.perched) emit('land', s.name);
  flight.pos[1] = s.y + CONFIG.walking.offset;
  flight.perched = true;
  flight.speed = 0;
  flight.pitch = flight.bank = 0;
  flight.landTarget = null;
  flight.autoLand = false;
  flight.contactTime = 0;
  flight.walkSurface = s.name;
  flight.walkVelocity = 0;
  flight.stuckTime = 0;
}

export function walk(dt, sx, sy, boost) {
  const w = CONFIG.walking;
  if (boost || flight.manualTakeoff) {
    beginTakeoff();
    return false;
  }
  flight.yaw += sx * dt * w.turn;
  if (flight.waitForDownRelease) {
    if (sy > -0.12) flight.waitForDownRelease = false;
    else sy = 0;
  }
  let target = Math.abs(sy) > 0.12 ? (sy > 0 ? w.speed : w.backSpeed) * sy : 0;
  let velocity = mix(flight.walkVelocity || 0, target, 1 - Math.exp(-dt * 12));
  if (Math.abs(velocity) < 0.035) velocity = 0;
  flight.walkVelocity = velocity;
  let f = [Math.sin(flight.yaw), 0, -Math.cos(flight.yaw)],
    p = flight.pos,
    next = add(p, mul(f, velocity * dt));
  let groundY = p[1] - w.offset,
    s = walkSupport(next[0], next[2], groundY + w.stepHeight);
  let ok =
    s &&
    Math.abs(s.y - groundY) < w.stepHeight &&
    Math.max(Math.abs(next[0]), Math.abs(next[2])) < 199.5 &&
    !walkBlocked([next[0], s.y + w.offset, next[2]]);
  if (ok && velocity) {
    flight.pos = [next[0], s.y + w.offset, next[2]];
    flight.walkSurface = s.name;
    flight.speed = Math.abs(velocity);
    flight.walkPhase += Math.abs(velocity) * dt * 8;
  } else {
    flight.speed = 0;
    if (!ok) flight.walkVelocity = 0;
  }
  flight.walkBlend = mix(
    flight.walkBlend,
    flight.speed > 0.04 ? Math.min(1, flight.speed / w.speed) : 0,
    1 - Math.exp(-dt * 12),
  );
  flight.bank = mix(flight.bank, 0, 1 - Math.exp(-dt * 8));
  return true;
}

export function autoLanding(dt, sx, sy, boost) {
  const w = CONFIG.walking;
  if (boost || flight.takeoffGrace > 0 || sy > 0.22) {
    flight.contactTime = 0;
    flight.autoLand = false;
    return false;
  }
  let p = flight.pos,
    s = walkSupport(p[0], p[2], p[1] + 0.05);
  if (!s) {
    flight.contactTime = 0;
    flight.autoLand = false;
    return false;
  }
  let gap = p[1] - s.y - w.offset,
    near = gap >= -0.12 && gap < w.landingGap,
    slow = flight.speed < w.landingSpeed;
  // Rocks, pillars and the moon island only take a deliberate landing (stick down or Landen), never a skim.
  let strict = s.name === 'Fels' || s.name === 'Ruinenpfeiler' || s.name === 'Mondinsel',
    intent = sy < -0.18 || (!strict && Math.abs(sy) < 0.12 && gap < 0.36);
  // A deliberate sustained descent lands even if the terrain envelope has flattened pitch.
  if (!flight.autoLand) {
    flight.contactTime =
      near && slow && intent && !walkBlocked([p[0], s.y + w.offset, p[2]])
        ? flight.contactTime + dt
        : Math.max(0, flight.contactTime - dt * 2);
    let delay = s.name === 'Dach' || s.name === 'Ast' ? 0.2 : sy < -0.78 ? 0.68 : w.landingDelay;
    if (flight.contactTime >= delay) flight.autoLand = true;
  }
  if (!flight.autoLand) return false;
  if (gap > 1.65 || Math.abs(sx) > 0.92 || walkBlocked([p[0], s.y + w.offset, p[2]])) {
    flight.autoLand = false;
    flight.contactTime = 0;
    return false;
  }
  flight.yaw += sx * dt * 0.8;
  flight.speed *= Math.exp(-dt * 6.5);
  let step = flight.speed * dt,
    q = [p[0] + Math.sin(flight.yaw) * step, p[1], p[2] - Math.cos(flight.yaw) * step],
    ns = walkSupport(q[0], q[2], p[1] + 0.12);
  if (!ns || Math.abs(ns.y - s.y) > 0.45 || walkBlocked([q[0], ns.y + w.offset, q[2]])) {
    q = p.slice();
    ns = s;
    flight.speed *= Math.exp(-dt * 8);
  }
  let y = ns.y + w.offset;
  q[1] = mix(p[1], y, 1 - Math.exp(-dt * 9));
  if (!solid(q, 0.1)) flight.pos = q;
  flight.pitch = mix(flight.pitch, 0, 1 - Math.exp(-dt * 9));
  flight.bank = mix(flight.bank, 0, 1 - Math.exp(-dt * 9));
  if (Math.abs(flight.pos[1] - y) < 0.045 && flight.speed < 0.6) {
    settle(ns);
    flight.waitForDownRelease = sy < -0.12;
  }
  return true;
}

export function move(dt) {
  let sx = clamp(input.touch.x + (key('a', 'arrowleft') ? -1 : 0) + (key('d', 'arrowright') ? 1 : 0), -1, 1),
    sy = clamp(input.touch.y + (key('w', 'arrowup') ? 1 : 0) + (key('s', 'arrowdown') ? -1 : 0), -1, 1),
    boost = input.touch.flap || key(' ');
  flight.collisionCool = Math.max(0, flight.collisionCool - dt);
  flight.takeoffGrace = Math.max(0, flight.takeoffGrace - dt);
  if (flight.perched && walk(dt, sx, sy, boost)) return;
  flight.walkBlend = mix(flight.walkBlend, 0, 1 - Math.exp(-dt * 8));
  flight.walkVelocity = 0;
  flight.assistCool = Math.max(0, (flight.assistCool || 0) - dt);
  if (
    !flight.landTarget &&
    !flight.autoLand &&
    !boost &&
    flight.takeoffGrace === 0 &&
    flight.assistCool === 0
  ) {
    let t = nestAssist();
    if (t) {
      flight.landTarget = t;
      toast(fill(TEXT.flight.approach, { name: t.name }));
    }
  }
  if (flight.landTarget) {
    let d = sub(flight.landTarget.p, flight.pos),
      dist = len(d);
    if (dist < 0.22) {
      let s = walkSupport(flight.landTarget.p[0], flight.landTarget.p[2], flight.landTarget.p[1] + 0.1);
      if (s) {
        flight.pos = flight.landTarget.p.slice();
        settle(s);
        return;
      }
      flight.landTarget = null;
      return;
    }
    if (flight.landTarget.assist ? boost : Math.abs(sx) > 0.35 || Math.abs(sy) > 0.35 || boost) {
      if (flight.landTarget.assist) flight.assistCool = 2.5;
      flight.landTarget = null;
    } else {
      let a = Math.atan2(d[0], -d[2]);
      flight.yaw += angleDiff(a, flight.yaw) * (1 - Math.exp(-dt * 5));
      flight.pitch = mix(
        flight.pitch,
        clamp(Math.atan2(d[1], Math.hypot(d[0], d[2])), -0.65, 0.65),
        1 - Math.exp(-dt * 4),
      );
      flight.bank = mix(flight.bank, 0, 1 - Math.exp(-dt * 5));
      flight.speed = mix(flight.speed, clamp(dist * 1.6, 1.0, 7), 1 - Math.exp(-dt * 5));
      let next = add(flight.pos, mul(norm(d), Math.min(dist, dt * flight.speed)));
      if (block(next) && dist > 0.45) {
        if (flight.landTarget.assist) flight.assistCool = 1.5;
        flight.landTarget = null;
        toast(TEXT.flight.blocked);
      } else flight.pos = next;
      return;
    }
  }
  if (autoLanding(dt, sx, sy, boost)) return;
  flight.yaw += sx * dt * CONFIG.flight.turnRate * (1 - 0.28 * clamp((flight.speed - 12) / 13, 0, 1));
  let desired = sy * CONFIG.flight.pitchLimit + (boost && Math.abs(sy) < 0.12 ? 0.095 : 0),
    f = forward(),
    lookAhead = CONFIG.collision.clearanceLookAhead + flight.speed * 0.12;
  let floor = ground(flight.pos[0], flight.pos[2]),
    ahead = ground(
      flight.pos[0] + Math.sin(flight.yaw) * lookAhead,
      flight.pos[2] - Math.cos(flight.yaw) * lookAhead,
    ),
    gap = flight.pos[1] - floor;
  // Continuous terrain-following envelope. Holding down cannot trigger a bounce cycle.
  let protect = clamp((2.3 - gap) / 2.3, 0, 1),
    slope = Math.atan2(ahead - floor, lookAhead);
  desired = Math.max(desired, mix(-0.78, Math.max(-0.018, slope + 0.025), protect));
  if (flight.pos[1] < ahead + 1.0 && slope > 0)
    desired = Math.max(desired, clamp(Math.atan2(ahead + 1 - flight.pos[1], lookAhead), 0, 0.76));
  if (flight.pos[1] > CONFIG.world.ceiling - 3) desired = Math.min(desired, 0);
  let bx = flight.pos[0],
    bz = flight.pos[2],
    lim = CONFIG.world.max;
  if (Math.max(Math.abs(bx), Math.abs(bz)) > lim - 12) {
    let inward = Math.atan2(-bx, bz);
    let out = Math.sin(flight.yaw) * bx - Math.cos(flight.yaw) * bz;
    if (out > 0) flight.yaw += clamp(angleDiff(inward, flight.yaw), -1, 1) * dt * 1.05;
  }
  let obstacleProbe = add(
      flight.pos,
      mul([Math.sin(flight.yaw), 0, -Math.cos(flight.yaw)], Math.max(0.7, flight.speed * 0.23)),
    ),
    rock = nearbyRock(obstacleProbe) || nearbyRock(flight.pos);
  if (rock && flight.pos[1] < rock.t + 0.42) {
    desired = Math.max(
      desired,
      clamp(Math.atan2(rock.t + 0.52 - flight.pos[1], Math.max(0.9, flight.speed * 0.18)), 0.12, 0.72),
    );
  } else if (
    sy > -0.2 &&
    Math.abs(sx) < 0.2 &&
    solid(add(flight.pos, mul(forward(), Math.max(1.0, flight.speed * 0.23))))
  ) {
    let up = add(flight.pos, [0, 1.1, 0]);
    if (!solid(up)) desired = Math.max(desired, 0.42);
  }
  if ((flight.stuckTime || 0) > 0.2 && Math.abs(sx) < 0.35) desired = Math.max(desired, 0.46);
  flight.pitch = mix(flight.pitch, desired, 1 - Math.exp(-dt * CONFIG.flight.pitchResponse));
  flight.bank = mix(
    flight.bank,
    -sx * CONFIG.flight.bankLimit,
    1 - Math.exp(-dt * CONFIG.flight.bankResponse),
  );
  if (flight.takeoffGrace > 0.8) flight.pitch = Math.max(flight.pitch, 0.18);
  let target = boost ? CONFIG.flight.boostSpeed : CONFIG.flight.cruiseSpeed;
  let gravity = -Math.sin(flight.pitch) * 12;
  let accel = (target - flight.speed) * (boost ? 1.8 : 0.64) + gravity;
  flight.speed = clamp(flight.speed + accel * dt, CONFIG.flight.minSpeed, CONFIG.flight.maxSpeed);
  let oldPos = flight.pos.slice(),
    delta = mul(forward(), flight.speed * dt),
    steps = Math.max(1, Math.ceil(len(delta) / CONFIG.collision.maxStep)),
    hit = 1;
  for (let j = 0; j < steps; j++) hit = Math.min(hit, slide(mul(delta, 1 / steps)));
  flight.stuckTime =
    hit < 1 && len(sub(flight.pos, oldPos)) < flight.speed * dt * 0.35
      ? (flight.stuckTime || 0) + dt
      : Math.max(0, (flight.stuckTime || 0) - dt * 2);
  if (hit < 1) {
    flight.speed = mix(flight.speed, CONFIG.flight.minSpeed, 1 - Math.exp(-dt * (hit === 0 ? 7 : 2)));
    if (flight.collisionCool === 0) {
      toast(TEXT.flight.obstacle);
      emit('bump');
      flight.collisionCool = CONFIG.collision.cooldown;
    }
  }
}

export function getPerch() {
  let best = null,
    score = Infinity;
  for (let p of perches) {
    let d = len(sub(p.p, flight.pos));
    if (d < score && d < CONFIG.flight.landingRange) {
      best = p;
      score = d;
    }
  }
  return best;
}

// V0.3.4: a free straight path from the owl to the nest (through the portal or the open crown).
export function pathClear(from, to, n = 16) {
  for (let i = 1; i < n; i++) if (block(add(from, mul(sub(to, from), i / n)))) return false;
  return true;
}

// V0.3.4: flying into the trunk portal towards the nest, or being inside the hollow trunk, becomes a guided landing.
export function nestAssist() {
  let p = flight.pos,
    level = (p[1] - ty) / CONFIG.tree.ringHeight,
    rr = Math.hypot(p[0] - tx - CONFIG.tree.leanX * level, p[2] - tz - CONFIG.tree.leanZ * level);
  let inTrunk =
    level > 0.3 && level < 10 && rr < CONFIG.tree.innerRadius * (1 - level * CONFIG.tree.taper) - 0.25;
  let hx = home[0] - p[0],
    hz = home[2] - p[2],
    hd = Math.hypot(hx, hz),
    f = forward(),
    fl = Math.hypot(f[0], f[2]),
    toward = fl > 0.05 ? (f[0] * hx + f[2] * hz) / (fl * Math.max(0.001, hd)) : 0;
  let approach =
    hd < 8 &&
    p[2] < home[2] &&
    Math.abs(p[0] - home[0]) < 2.2 &&
    p[1] > nestFloor - 1.2 &&
    p[1] < nestFloor + 4.5 &&
    toward > 0.7;
  if (!inTrunk) {
    if (approach && pathClear(p, home, 14)) return { p: home.slice(), name: 'Nest', assist: true };
    return null;
  } // from outside: always to the nest deck
  let low = p[1] < nestFloor,
    target = low ? [tx, ty + 0.45 + CONFIG.walking.offset, tz] : home.slice();
  return pathClear(p, target, 14) ? { p: target, name: low ? 'Baumhöhle' : 'Nest', assist: true } : null;
}

export function landing() {
  if (!runtime.active) return;
  if (flight.perched) return;
  if (flight.landTarget || flight.autoLand) {
    flight.landTarget = null;
    flight.autoLand = false;
    flight.contactTime = 0;
    flight.takeoffGrace = 0.8;
    return;
  }
  if (len(sub(home, flight.pos)) < CONFIG.flight.landingRange && pathClear(flight.pos, home)) {
    flight.landTarget = { p: home.slice(), name: 'Nest' };
    toast(fill(TEXT.flight.approach, { name: 'Nest' }));
    return;
  }
  let best = null,
    score = Infinity,
    f = forward();
  for (let d of [1, 3, 5, 8]) {
    let x = flight.pos[0] + f[0] * d,
      z = flight.pos[2] + f[2] * d,
      s = walkSupport(x, z, flight.pos[1] + 1);
    if (!s) continue;
    let p = [x, s.y + CONFIG.walking.offset, z],
      dist = len(sub(p, flight.pos));
    if (dist < CONFIG.flight.landingRange && !walkBlocked(p) && dist < score && pathClear(flight.pos, p)) {
      best = { p, name: s.name };
      score = dist;
    }
  }
  for (let q of perches) {
    let s = walkSupport(q.p[0], q.p[2], q.p[1] + 0.6);
    if (!s || Math.abs(s.y - q.p[1]) > 1.3) continue;
    let p = [q.p[0], s.y + CONFIG.walking.offset, q.p[2]],
      dist = len(sub(p, flight.pos));
    if (dist < score && dist < CONFIG.flight.landingRange && !walkBlocked(p) && pathClear(flight.pos, p)) {
      best = { p, name: q.name };
      score = dist;
    }
  }
  if (best) {
    flight.landTarget = best;
    toast(fill(TEXT.flight.approach, { name: best.name }));
  } else toast(TEXT.flight.noPerch);
}
