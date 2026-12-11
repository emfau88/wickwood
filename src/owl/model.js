// Owl factory: body, head, tail, wing parts, eyelids, feet.
// Layer 2 (owl). Owns the owl parts, set once by initOwl().
// World RNG: yes, 966 draws (rough ellipsoids, back feathers), after the world.

import { PALETTE } from '../core/config.js';
import { C, shade } from '../core/color.js';
import { add, cross, len, mul, norm, sub } from '../core/math.js';
import { R } from '../core/rng.js';
import { ell, tube } from '../render/geometry.js';
import { Mesh } from '../render/mesh.js';

export let body, head, tail, wingParts, lids, feet;

/* eslint-disable no-shadow -- factory locals deliberately share names with the owl parts it returns */
function createOwl() {
  const body = new Mesh(),
    head = new Mesh(),
    tail = new Mesh(),
    wingParts = [],
    feet = [];
  body.smoothEll = head.smoothEll = true;
  const plum = C(PALETTE.owl.plum),
    light = C(PALETTE.owl.light),
    dark = C(PALETTE.owl.dark),
    cream = C(PALETTE.owl.cream),
    gold = C(PALETTE.owl.gold);
  ell(body, [0, 0, 0.08], [0.48, 0.46, 0.78], plum, 0, 18, 10, 0.035);
  ell(body, [0, -0.17, -0.18], [0.39, 0.38, 0.55], light, 0, 16, 8, 0.03);
  for (let i = 0; i < 14; i++) {
    let a = R(-1, 1),
      z = R(-0.12, 0.66);
    ell(
      body,
      [a * 0.38, 0.24 + 0.1 * (1 - Math.abs(a)), z],
      [0.15, 0.065, 0.25],
      shade(plum, R(0.7, 1.05)),
      0,
      7,
      4,
    );
  }
  for (let i of [-1, 1]) {
    let m = new Mesh();
    tube(
      m,
      [
        [0, 0, 0],
        [i * 0.01, -0.1, 0.22],
      ],
      [0.08, 0.055],
      gold,
      6,
    );
    for (let j = -1; j <= 1; j++)
      tube(
        m,
        [
          [i * 0.01, -0.1, 0.22],
          [i * 0.01 + j * 0.055, -0.16, 0.06],
          [i * 0.01 + j * 0.07, -0.14, 0.01],
        ],
        [0.038, 0.029, 0.008],
        gold,
        5,
      );
    let bins = new Map();
    for (let k = 0; k < m.a.length; k += 10) {
      let v = m.a.slice(k, k + 3);
      if (v[1] > -0.09) continue;
      let bin = Math.round(v[0] / 0.07) + ',' + Math.round(v[2] / 0.08);
      if (!bins.has(bin) || bins.get(bin)[1] > v[1]) bins.set(bin, v);
    }
    let samples = [...bins.values()];
    feet.push({ side: i, mesh: m.build(), samples });
  }
  ell(head, [0, 0.04, 0], [0.54, 0.48, 0.44], plum, 0, 18, 10, 0.025);
  for (let s of [-1, 1]) {
    ell(head, [s * 0.22, 0.035, -0.31], [0.29, 0.34, 0.15], light, 0, 16, 8);
    ell(head, [s * 0.22, 0.065, -0.411], [0.23, 0.245, 0.07], cream, 0, 14, 7);
    ell(head, [s * 0.22, 0.11, -0.472], [0.122, 0.132, 0.052], dark, 0, 14, 7);
    ell(head, [s * 0.22, 0.11, -0.515], [0.09, 0.1, 0.032], gold, 0.45, 14, 7);
    ell(head, [s * 0.22, 0.11, -0.54], [0.043, 0.065, 0.018], C(PALETTE.owl.eye), 0.3, 12, 6);
    ell(head, [s * 0.24, 0.145, -0.554], [0.022, 0.025, 0.008], C(PALETTE.owl.eyeShine), 1, 8, 4);
    head.tri([s * 0.22, 0.36, 0.06], [s * 0.48, 0.3, -0.04], [s * 0.4, 0.65, 0.04], dark);
    head.tri([s * 0.22, 0.36, 0.06], [s * 0.4, 0.65, 0.04], [s * 0.25, 0.32, 0.2], plum);
    for (let i = 0; i < 4; i++) {
      let a = -0.8 + i * 0.48;
      ell(
        head,
        [s * (0.22 + 0.25 * Math.cos(a)), 0.03 + 0.29 * Math.sin(a), -0.325],
        [0.05, 0.08, 0.04],
        shade(plum, 0.82),
        0,
        6,
        3,
      );
    }
  }
  head.tri([-0.095, -0.05, -0.46], [0.095, -0.05, -0.46], [0, -0.22, -0.57], gold, 0.1);
  head.tri([-0.095, -0.05, -0.46], [0, -0.02, -0.59], [0, -0.22, -0.57], shade(gold, 0.75));
  head.tri([0.095, -0.05, -0.46], [0, -0.22, -0.57], [0, -0.02, -0.59], gold);
  function feather(m, a, b, w, col) {
    let d = norm(sub(b, a)),
      side = norm(cross([0, 1, 0], d)),
      p = add(a, mul(d, len(sub(b, a)) * 0.48)),
      q = add(a, mul(d, len(sub(b, a)) * 0.75));
    let L = add(p, mul(side, w)),
      Rr = add(p, mul(side, -w)),
      L2 = add(q, mul(side, w * 0.64)),
      R2 = add(q, mul(side, -w * 0.64)),
      ridge = add(p, [0, 0.045, 0]);
    m.tri(a, L, ridge, col);
    m.tri(a, ridge, Rr, shade(col, 0.83));
    m.tri(L, L2, ridge, col);
    m.tri(L2, b, ridge, shade(col, 1.06));
    m.tri(ridge, b, R2, shade(col, 0.82));
    m.tri(ridge, R2, Rr, shade(col, 0.87));
    m.tri(L, b, L2, col);
    m.tri(Rr, R2, b, col);
  }
  // Contour feathers along the mantle. Subtle dark edges, preserved low-poly identity.
  for (let row = 0; row < 3; row++)
    for (let j = -2; j <= 2; j++) {
      let x = j * 0.145,
        z = -0.19 + row * 0.21,
        y = 0.435 - 0.055 * Math.abs(j) - row * 0.018;
      feather(
        body,
        [x, y, z],
        [x + j * 0.025, y - 0.07, z + 0.34],
        0.095,
        shade(plum, 0.92 + 0.045 * ((j + row + 4) % 3)),
      );
    }
  for (let i = -3; i <= 3; i++)
    feather(
      tail,
      [i * 0.07, 0, 0.0],
      [i * 0.12, -0.07, 1.0 - Math.abs(i) * 0.055],
      0.085,
      shade(plum, 0.82 + Math.abs(i) * 0.07),
    );
  for (let s of [-1, 1]) {
    let w = new Mesh(),
      tip = new Mesh();
    w.smoothEll = tip.smoothEll = true;
    ell(w, [s * 0.48, 0.0, -0.04], [0.7, 0.16, 0.41], plum, 0, 14, 6);
    for (let j = 0; j < 7; j++) {
      let x = s * (0.12 + j * 0.15);
      feather(
        w,
        [x, 0.04, -0.29 + 0.04 * j],
        [x + s * 0.2, -0.045, 0.76 - j * 0.035],
        0.125,
        shade(plum, 0.78 + j * 0.037),
      );
      feather(w, [x, 0.095, -0.25], [x + s * 0.12, 0.02, 0.28], 0.105, shade(light, 0.72 + j * 0.025));
    }
    ell(tip, [s * 0.4, 0.0, 0.01], [0.55, 0.105, 0.27], plum, 0, 12, 5);
    for (let j = 0; j < 9; j++) {
      let a = j / 8;
      feather(
        tip,
        [s * (0.08 + 0.5 * a), 0.02, -0.18 + 0.15 * a],
        [s * (0.23 + 1.12 * a), -0.06, 0.8 - 0.51 * a],
        0.115,
        shade(j % 3 === 0 ? dark : plum, 0.92 + a * 0.18),
      );
      feather(
        tip,
        [s * (0.07 + 0.45 * a), 0.06, -0.18],
        [s * (0.28 + 0.47 * a), 0.02, 0.24],
        0.075,
        shade(light, 0.77),
      );
    }
    wingParts.push({ s, inner: w.build(), outer: tip.build() });
  }
  const lids = new Mesh();
  lids.smoothEll = true;
  for (let s of [-1, 1]) ell(lids, [s * 0.22, 0.11, -0.541], [0.123, 0.133, 0.037], plum, 0, 14, 7);
  return { body, head, tail, wingParts, lids, feet };
}
/* eslint-enable no-shadow */

export function initOwl() {
  ({ body, head, tail, wingParts, lids, feet } = createOwl());
}
