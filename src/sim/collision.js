// Terrain height grid, water, walkable surfaces, solid/inside tests, blocking, sliding.
// Layer 3 (sim). Owns the terrain height grid (initTerrainGrid).
// World RNG: no.

import { CONFIG } from '../core/config.js';
import { add, clamp, dot, len, mix, mul, norm, sub } from '../core/math.js';
import { topAt } from '../render/geometry.js';
import { flight } from './state.js';
import { cell, collisionGrid } from '../world/chunks.js';
import {
  h,
  lake,
  nestFloor,
  nestX,
  nestZ,
  river,
  riverY,
  trunkR,
  tx,
  ty,
  tz,
  walkBranches,
} from '../world/index.js';

let terrainGridOrigin, terrainGridSize, terrainGrid;

export function initTerrainGrid() {
  // Both terrain loops share the same 3-unit grid and diagonal. Cache its vertices
  // once to keep contact queries cheap even on mobile and interpolate the drawn triangles.
  terrainGridOrigin = -218;
  terrainGridSize = 147;
  terrainGrid = new Float64Array(terrainGridSize * terrainGridSize);

  for (let i = 0; i < terrainGridSize; i++)
    for (let j = 0; j < terrainGridSize; j++)
      terrainGrid[i * terrainGridSize + j] = h(terrainGridOrigin + i * 3, terrainGridOrigin + j * 3);
}

export function terrainHeight(x, z) {
  let gx = (x - terrainGridOrigin) / 3,
    gz = (z - terrainGridOrigin) / 3,
    i = Math.floor(gx),
    j = Math.floor(gz);
  if (i < 0 || j < 0 || i >= terrainGridSize - 1 || j >= terrainGridSize - 1) return h(x, z);
  gx -= i;
  gz -= j;
  let k = i * terrainGridSize + j,
    a = terrainGrid[k],
    b = terrainGrid[k + terrainGridSize],
    c = terrainGrid[k + 1],
    d = terrainGrid[k + terrainGridSize + 1];
  return gx + gz <= 1 ? a * (1 - gx - gz) + b * gx + c * gz : d * (gx + gz - 1) + b * (1 - gz) + c * (1 - gx);
}

function waterHeight(x, z) {
  let y = -Infinity;
  if (Math.abs(x - river(z)) < 3.65) y = riverY(z);
  if (Math.hypot((x - lake.x) / lake.rx, (z - lake.z) / lake.rz) < 1.01) y = Math.max(y, lake.y);
  return y;
}

export const physicalSurface = (x, z) => Math.max(terrainHeight(x, z), waterHeight(x, z));

function nestDeck(x, z, margin = 0) {
  return (
    Math.hypot(x - nestX, z - nestZ) < 2.42 - margin ||
    (Math.abs(x - nestX) < 1.25 - margin && z > tz - 4.75 + margin && z < tz - 0.95 - margin)
  );
}

// Walkable geometry is separate from the coarse flight-collision proxies.
export function walkSupport(x, z, maxY, wet = false) {
  let best = null;
  const offer = (offerY, name, edge = 1) => {
    if (offerY <= maxY + 0.0001 && (!best || offerY > best.y)) best = { y: offerY, name, edge };
  };
  let y = terrainHeight(x, z),
    surf = physicalSurface(x, z);
  if (wet || surf - y < 0.04) offer(wet ? surf : y, 'Boden');
  if (Math.hypot(x - tx, z - tz) < 3.15) offer(ty + 0.45, 'Baumhöhle');
  if (nestDeck(x, z, 0.1)) offer(nestFloor, 'Nest');
  for (let o of collisionGrid.get(Math.floor(x / cell) + ',' + Math.floor(z / cell)) || []) {
    if (o.tops) {
      let topY = topAt(o, x, z, 0.55);
      if (topY !== null) offer(topY + 0.01, o.name);
      continue;
    }
    if (o.type !== 'house') continue;
    let dx = x - o.x,
      dz = z - o.z,
      a = Math.cos(o.angle),
      b = Math.sin(o.angle),
      xx = dx * a - dz * b,
      zz = dx * b + dz * a,
      w = o.w + 0.17,
      d = o.d + 0.15;
    if (Math.abs(xx) < w - 0.12 && Math.abs(zz) < d - 0.12)
      offer(o.y + o.H + o.roofH * (1 - Math.abs(xx) / w) + 0.035, 'Dach');
  }
  if (Math.hypot(x - tx, z - tz) < 22)
    for (let b of walkBranches) {
      let dx = b.b[0] - b.a[0],
        dz = b.b[2] - b.a[2],
        t = ((x - b.a[0]) * dx + (z - b.a[2]) * dz) / (dx * dx + dz * dz);
      if (t < 0 || t > 1) continue;
      let r = mix(b.r0, b.r1, t),
        d = Math.hypot(x - b.a[0] - dx * t, z - b.a[2] - dz * t);
      if (d < Math.max(0.05, r - 0.1))
        offer(mix(b.a[1], b.b[1], t) + Math.sqrt(Math.max(0, r * r - d * d)), 'Ast');
    }
  return best;
}

export function walkBlocked(p) {
  if (solid(p, 0.1) || solid(add(p, [0, 0.28, 0]), 0.1)) return true;
  let [x, y, z] = p;
  for (let o of collisionGrid.get(Math.floor(x / cell) + ',' + Math.floor(z / cell)) || []) {
    if (o.type !== 'house') continue;
    let dx = x - o.x,
      dz = z - o.z,
      a = Math.cos(o.angle),
      b = Math.sin(o.angle),
      xx = dx * a - dz * b,
      zz = dx * b + dz * a;
    if (
      Math.abs(xx - (o.w - 0.18) * 0.54) < 0.5 &&
      Math.abs(zz + (o.d - 0.3) * 0.44) < 0.54 &&
      Math.abs(y - (o.y + o.H + o.roofH * 0.78)) < 1.6
    )
      return true;
  }
  return false;
}

export function solid(p, margin = CONFIG.owl.radius) {
  let [x, y, z] = p,
    dx = x - tx,
    dz = z - tz,
    level = (y - ty) / CONFIG.tree.ringHeight;
  if (nestDeck(x, z) && y > nestFloor - 0.34 && y < nestFloor - 0.015) return true;
  if (level > 0 && level < 10) {
    let xx = dx - CONFIG.tree.leanX * level,
      zz = dz - CONFIG.tree.leanZ * level,
      rr = Math.hypot(xx, zz),
      a = Math.atan2(xx, -zz),
      r = trunkR * (1 - level * CONFIG.tree.taper),
      ri = CONFIG.tree.innerRadius * (1 - level * CONFIG.tree.taper);
    if (rr > ri - margin && rr < r + margin && !(level < 6.95 && Math.abs(a) < 0.62)) return true;
  }
  for (let o of collisionGrid.get(Math.floor(x / cell) + ',' + Math.floor(z / cell)) || []) {
    let ox = x - o.x,
      oz = z - o.z;
    if (o.lean) ox -= o.lean * (y - o.b);
    if (o.type === 'cyl') {
      if (y > o.b - 0.1 && y < o.t + 0.2 && ox * ox + oz * oz < (o.r + margin) ** 2) return true;
    } else {
      let a = Math.cos(o.angle),
        b = Math.sin(o.angle),
        xx = ox * a - oz * b,
        zz = ox * b + oz * a;
      if (
        Math.abs(xx) < o.w + 0.17 + margin &&
        Math.abs(zz) < o.d + 0.15 + margin &&
        y > o.y - 0.5 &&
        y < o.y + o.H + o.roofH * (1 - clamp(Math.abs(xx) / (o.w + 0.17), 0, 1)) + 0.08
      )
        return true;
    }
  }
  return false;
}

// V0.3.4: precise containment (no owl-radius inflation) for resting items and line of sight.
export function inside(p) {
  let [x, y, z] = p,
    dx = x - tx,
    dz = z - tz,
    level = (y - ty) / CONFIG.tree.ringHeight;
  if (nestDeck(x, z) && y > nestFloor - 0.34 && y < nestFloor - 0.015) return true;
  if (level > 0 && level < 10) {
    let xx = dx - CONFIG.tree.leanX * level,
      zz = dz - CONFIG.tree.leanZ * level,
      rr = Math.hypot(xx, zz),
      a = Math.atan2(xx, -zz);
    if (
      rr > CONFIG.tree.innerRadius * (1 - level * CONFIG.tree.taper) &&
      rr < trunkR * (1 - level * CONFIG.tree.taper) &&
      !(level < 6.95 && Math.abs(a) < 0.62)
    )
      return true;
  }
  for (let o of collisionGrid.get(Math.floor(x / cell) + ',' + Math.floor(z / cell)) || []) {
    let ox = x - o.x,
      oz = z - o.z;
    if (o.tops) {
      if (y > o.b - 0.2) {
        let top = topAt(o, x, z);
        if (top !== null && y < top) return true;
      }
    } else if (o.type === 'cyl') {
      if (y > o.b - 0.1 && y < o.t && ox * ox + oz * oz < o.r * o.r) return true;
    } else {
      let a = Math.cos(o.angle),
        b = Math.sin(o.angle),
        xx = ox * a - oz * b,
        zz = ox * b + oz * a,
        w = o.w + 0.17;
      if (
        Math.abs(xx) < w &&
        Math.abs(zz) < o.d + 0.15 &&
        y > o.y - 0.5 &&
        y < o.y + o.H + o.roofH * (1 - Math.abs(xx) / w)
      )
        return true;
    }
  }
  return false;
}

export const ground = (x, z) => physicalSurface(x, z) + CONFIG.collision.groundClearance;

export function block(p) {
  return (
    p[0] < CONFIG.world.min ||
    p[0] > CONFIG.world.max ||
    p[2] < CONFIG.world.min ||
    p[2] > CONFIG.world.max ||
    p[1] > CONFIG.world.ceiling ||
    p[1] < physicalSurface(p[0], p[2]) + 0.23 ||
    solid(p)
  );
}

export function nearbyRock(p) {
  let best = null;
  for (let o of collisionGrid.get(Math.floor(p[0] / cell) + ',' + Math.floor(p[2] / cell)) || []) {
    if (
      !o.rock ||
      p[1] < o.b - 0.2 ||
      p[1] > o.t + 0.42 ||
      Math.hypot(p[0] - o.x, p[2] - o.z) > o.r + CONFIG.owl.radius + 0.35
    )
      continue;
    if (!best || o.t > best.t) best = o;
  }
  return best;
}

export function slide(step) {
  let p = flight.pos,
    limit = pt => {
      let x = clamp(pt[0], CONFIG.world.min, CONFIG.world.max),
        z = clamp(pt[2], CONFIG.world.min, CONFIG.world.max);
      return [x, clamp(pt[1], ground(x, z), CONFIG.world.ceiling), z];
    },
    q = limit(add(p, step));
  if (!solid(q)) {
    flight.pos = q;
    return 1;
  }
  let mag = Math.hypot(step[0], step[2]),
    dir = norm([step[0], 0, step[2]]),
    options = [],
    rock = nearbyRock(q);
  // A low rock is a climbable flight obstacle, not a dead end. Rise at bounded speed.
  if (rock) {
    let rise = Math.min(0.16, Math.max(0.035, len(step) * 0.75));
    options.push([step[0] * 0.65, rise, step[2] * 0.65], [0, rise, 0]);
  }
  // Project the requested motion onto the actual cylinder tangent, then try local steering alternatives.
  for (let o of collisionGrid.get(Math.floor(q[0] / cell) + ',' + Math.floor(q[2] / cell)) || []) {
    if (
      o.type !== 'cyl' ||
      q[1] < o.b - 0.1 ||
      q[1] > o.t + 0.2 ||
      Math.hypot(q[0] - o.x, q[2] - o.z) > o.r + CONFIG.owl.radius
    )
      continue;
    let n = norm([p[0] - o.x, 0, p[2] - o.z]),
      d = dot(step, n),
      t = sub(step, mul(n, Math.min(0, d)));
    options.push(
      t,
      add(mul([-n[2], 0, n[0]], mag * 0.82), [0, Math.max(step[1], 0), 0]),
      add(mul([n[2], 0, -n[0]], mag * 0.82), [0, Math.max(step[1], 0), 0]),
    );
  }
  for (let angle of [0.55, -0.55, 1.05, -1.05, 1.55, -1.55]) {
    let c = Math.cos(angle),
      sn = Math.sin(angle);
    options.push([
      (dir[0] * c - dir[2] * sn) * mag * 0.8,
      Math.max(step[1], 0),
      (dir[0] * sn + dir[2] * c) * mag * 0.8,
    ]);
  }
  options.push(
    [step[0], step[1], 0],
    [0, step[1], step[2]],
    [0, Math.max(0.02, Math.min(0.1, len(step) * 0.5)), 0],
  );
  let best = p,
    score = -Infinity;
  for (let v of options) {
    let a = limit(add(p, v));
    if (solid(a) || len(sub(a, p)) < 0.001) continue;
    let advance = dot(sub(a, p), dir),
      rise = a[1] - p[1],
      value = advance + 0.18 * len(sub(a, p)) + (rock ? rise * 1.25 : 0);
    if (value > score) {
      best = a;
      score = value;
    }
  }
  flight.pos = best;
  return best === p ? 0 : 0.7;
}
