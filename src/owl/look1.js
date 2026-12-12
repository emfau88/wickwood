// Look 1 owl (V0.3.6): same size, shape and joints as the V0.3.4 owl (owl/model.js), so every animation fits. New:
// smooth body and head instead of rough ellipsoids, layered back feathers that follow the body like roof tiles,
// barred wing and tail feathers, streaked chest, darker rim of the facial disc, feathered ear tufts.
// The plumage is drawn in vertex colours (render/mesh.js). The feet are the V0.3.4 feet.
// Layer 2 (owl). Owns owl1 (meshes on the GPU), set once by initOwl1().
// World RNG: no. Variation comes from a hash of the position, so the world stays exactly the same.

import { PALETTE } from '../core/config.js';
import { C, shade } from '../core/color.js';
import { PI, add, clamp, cross, len, mul, norm, sub } from '../core/math.js';
import { ell } from '../render/geometry.js';
import { Mesh } from '../render/mesh.js';

export let owl1 = null;

const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const hash = p => {
  const h = Math.sin(p[0] * 127.1 + p[1] * 311.7 + p[2] * 74.7) * 43758.5453;
  return h - Math.floor(h);
};

// Width of a feather along its length t (0 base, 1 tip): narrow quill, widest past the middle, round tip.
const featherWidth = (w, t) =>
  t < 0.55
    ? w * (0.42 + 0.58 * Math.sin((t / 0.55) * (PI / 2)))
    : w * Math.sqrt(Math.max(0, 1 - ((t - 0.55) / 0.45) ** 2));

// A free feather from base a to tip b, half width w: n rows of three vertices (edge, shaft, edge) and a tip.
// The shaft is raised, the feather bends down towards the tip. colourAt(t, s, row) gives each vertex its colour.
function plume(m, a, b, w, colourAt, n = 6, bend = 0.05) {
  const L = len(sub(b, a)),
    f = norm(sub(b, a)),
    sx = cross([0, 1, 0], f),
    side = len(sx) < 1e-3 ? [1, 0, 0] : norm(sx),
    up = norm(cross(f, side));
  const at = (t, s) =>
    add(
      add(a, mul(f, L * t)),
      add(mul(side, s * featherWidth(w, t)), mul(up, w * 0.28 * (1 - s * s) - bend * t * t)),
    );
  const v = (t, s, row) => ({ p: at(t, s), c: colourAt(t, s, row) });
  const rows = [];
  for (let i = 0; i < n; i++) rows.push([-1, 0, 1].map(s => v(i / n, s, i)));
  const tip = v(1, 0, n);
  const tri = (x, y, z) => m.tri(x.p, y.p, z.p, [x.c, y.c, z.c]);
  for (let i = 0; i < n - 1; i++) {
    const [l0, c0, r0] = rows[i],
      [l1, c1, r1] = rows[i + 1];
    tri(l0, c0, l1);
    tri(c0, c1, l1);
    tri(c0, r0, c1);
    tri(r0, r1, c1);
  }
  const [l, c, r] = rows[n - 1];
  tri(l, c, tip);
  tri(c, r, tip);
}

// A feather lying on an ellipsoid (centre c, radii r): base at angle phi around the long axis (0 = on top) and z,
// length L backwards, half width w. Every vertex sits on the surface, lifted more towards the tip, so the tips lie
// over the next row like roof tiles.
function surfaceFeather(m, c, r, phi, z, L, w, colourAt, n = 4) {
  const point = (ph, zz, lift) => {
    const rho = Math.sqrt(Math.max(0.02, 1 - ((zz - c[2]) / r[2]) ** 2)),
      p = [c[0] + r[0] * rho * Math.sin(ph), c[1] + r[1] * rho * Math.cos(ph), zz],
      nn = norm([(p[0] - c[0]) / r[0] ** 2, (p[1] - c[1]) / r[1] ** 2, (p[2] - c[2]) / r[2] ** 2]);
    return add(p, mul(nn, lift));
  };
  const at = (t, s) => {
    const zz = z + L * t,
      rho = Math.sqrt(Math.max(0.02, 1 - ((zz - c[2]) / r[2]) ** 2)),
      ph = phi + (s * featherWidth(w, t)) / (r[0] * rho);
    return point(ph, zz, 0.006 + 0.034 * t + 0.008 * (1 - s * s));
  };
  const v = (t, s) => ({ p: at(t, s), c: colourAt(t, s) });
  const rows = [];
  for (let i = 0; i < n; i++) rows.push([-1, 0, 1].map(s => v(i / n, s)));
  const tip = v(1, 0);
  const tri = (x, y, zv) => m.tri(x.p, y.p, zv.p, [x.c, y.c, zv.c]);
  for (let i = 0; i < n - 1; i++) {
    const [l0, c0, r0] = rows[i],
      [l1, c1, r1] = rows[i + 1];
    tri(l0, l1, c0);
    tri(c0, l1, c1);
    tri(c0, c1, r0);
    tri(r0, c1, r1);
  }
  const [l, cc, rr] = rows[n - 1];
  tri(l, tip, cc);
  tri(cc, tip, rr);
}

function createOwl1() {
  const body = new Mesh(),
    head = new Mesh(),
    tail = new Mesh(),
    lids = new Mesh(),
    wingParts = [];
  body.smoothEll = head.smoothEll = lids.smoothEll = true;
  const plum = C(PALETTE.owl.plum),
    light = C(PALETTE.owl.light),
    dark = C(PALETTE.owl.dark),
    cream = C(PALETTE.owl.cream),
    gold = C(PALETTE.owl.gold);

  // Body: darker on the back, lighter underneath, a few pale spots
  const B = [0, 0, 0.08],
    BR = [0.48, 0.46, 0.78];
  body.paint = (p, col) => {
    let c = mixc(shade(col, 0.97), mixc(col, light, 0.45), smooth(0.15, -0.35, p[1]));
    if (hash(mul(p, 9)) > 0.84 && p[1] > -0.1) c = mixc(c, light, 0.35);
    return c;
  };
  ell(body, B, BR, plum, 0, 26, 14);
  // Chest: pale with dark streaks and bars, cream bib under the face
  body.paint = (p, col) => {
    let c = mixc(col, cream, smooth(-0.05, 0.12, p[1]) * smooth(-0.45, -0.62, p[2]) * 0.6);
    const bar = Math.abs(Math.sin(p[1] * 26 + Math.sin(p[0] * 13) * 1.4)),
      streak = Math.abs(Math.sin(p[0] * 21 + hash([p[0], 0, 0]) * 0.8));
    if (p[1] < 0.06)
      c = mixc(c, shade(plum, 0.75), smooth(0.7, 0.95, bar) * 0.6 + smooth(0.84, 0.99, streak) * 0.45);
    return c;
  };
  ell(body, [0, -0.17, -0.18], [0.39, 0.38, 0.55], light, 0, 28, 20);
  body.paint = null;
  // Back: six rows of feathers from the shoulders to the rump, narrow in front, wider behind
  for (let row = 0; row < 6; row++) {
    const z = -0.38 + row * 0.165,
      count = row < 2 ? 5 : 7,
      spread = row < 2 ? 0.95 : 1.25;
    for (let j = 0; j < count; j++) {
      const phi = (j / (count - 1) - 0.5) * 2 * spread,
        tone = 1 + 0.12 * hash([row, j, 1]),
        base = shade(plum, tone * (0.95 - 0.05 * Math.abs(phi)));
      surfaceFeather(body, B, BR, phi, z, 0.3, 0.11 - 0.01 * Math.abs(phi), (t, s) => {
        let c = mixc(shade(base, 0.88), base, smooth(0, 0.35, t));
        c = mixc(c, shade(dark, 1.2), (1 - Math.abs(s)) * smooth(0.25, 0.6, t) * 0.25); // dark shaft
        return mixc(c, light, smooth(0.65, 1, t) * (0.25 + 0.4 * Math.abs(s))); // pale fringe at the tip
      });
    }
  }

  // Head: smooth, fine pale flecks on the crown; the face as in V0.3.4 with a darker rim around the facial disc
  head.paint = (p, col) => (p[1] > 0.12 && hash(mul(p, 14)) > 0.8 ? mixc(col, light, 0.4) : col);
  ell(head, [0, 0.04, 0], [0.54, 0.48, 0.44], plum, 0, 26, 14);
  head.paint = null;
  for (let s of [-1, 1]) {
    const eye = [s * 0.22, 0.035, -0.31];
    head.paint = (p, col) => {
      const d = Math.hypot((p[0] - eye[0]) / 0.29, (p[1] - eye[1]) / 0.34);
      return mixc(mixc(cream, col, smooth(0.35, 0.7, d)), shade(plum, 0.85), smooth(0.78, 1, d));
    };
    ell(head, eye, [0.29, 0.34, 0.15], light, 0, 22, 11);
    head.paint = null;
    ell(head, [s * 0.22, 0.065, -0.411], [0.23, 0.245, 0.07], cream, 0, 18, 9);
    ell(head, [s * 0.22, 0.11, -0.472], [0.122, 0.132, 0.052], dark, 0, 18, 9);
    ell(head, [s * 0.22, 0.11, -0.515], [0.09, 0.1, 0.032], gold, 0.45, 18, 9);
    ell(head, [s * 0.22, 0.11, -0.54], [0.043, 0.065, 0.018], C(PALETTE.owl.eye), 0.3, 14, 7);
    ell(head, [s * 0.24, 0.145, -0.554], [0.022, 0.025, 0.008], C(PALETTE.owl.eyeShine), 1, 8, 4);
    for (let i = 0; i < 4; i++) {
      let a = -0.8 + i * 0.48;
      ell(
        head,
        [s * (0.22 + 0.25 * Math.cos(a)), 0.03 + 0.29 * Math.sin(a), -0.325],
        [0.05, 0.08, 0.04],
        shade(plum, 0.82),
        0,
        8,
        4,
      );
    }
    // ear tufts: a broad feather with a smaller one behind it, dark towards the tip
    for (let k = 0; k < 2; k++)
      plume(
        head,
        [s * (0.25 + k * 0.03), 0.3, 0.05 + k * 0.07],
        [s * (0.42 + k * 0.03), 0.66 - k * 0.1, 0.04 + k * 0.08],
        0.12 - k * 0.03,
        (t, sd) => mixc(shade(plum, 1.02), dark, smooth(0.25, 1, t) * (0.55 + 0.3 * Math.abs(sd))),
        4,
        -0.03,
      );
  }
  head.tri([-0.095, -0.05, -0.46], [0.095, -0.05, -0.46], [0, -0.22, -0.57], gold, 0.1);
  head.tri([-0.095, -0.05, -0.46], [0, -0.02, -0.59], [0, -0.22, -0.57], shade(gold, 0.75));
  head.tri([0.095, -0.05, -0.46], [0, -0.22, -0.57], [0, -0.02, -0.59], gold);

  // Barred feather: dark and pale bands across, darker shaft, pale tip
  const barred =
    (col, bands = 1) =>
    (t, s, row) => {
      let c = row % 2 === bands ? shade(col, 0.68) : mixc(col, light, 0.18);
      c = mixc(c, shade(col, 0.6), (1 - Math.abs(s)) * 0.25);
      return mixc(c, light, smooth(0.85, 1, t) * 0.3);
    };
  for (let i = -3; i <= 3; i++)
    plume(
      tail,
      [i * 0.07, 0, 0],
      [i * 0.12, -0.07, 1 - Math.abs(i) * 0.055],
      0.085,
      barred(shade(plum, 0.85 + Math.abs(i) * 0.05)),
      8,
      0.03,
    );

  // Wings: same parts and joints as V0.3.4; pale coverts on the arm, barred flight feathers
  for (let s of [-1, 1]) {
    let w = new Mesh(),
      tip = new Mesh();
    w.smoothEll = tip.smoothEll = true;
    ell(w, [s * 0.48, 0.0, -0.04], [0.7, 0.11, 0.41], plum, 0, 18, 8);
    ell(tip, [s * 0.4, 0.0, 0.01], [0.55, 0.08, 0.27], plum, 0, 16, 7);
    for (let j = 0; j < 7; j++) {
      let x = s * (0.12 + j * 0.15);
      plume(
        w,
        [x, 0.04, -0.29 + 0.04 * j],
        [x + s * 0.2, -0.045, 0.76 - j * 0.035],
        0.125,
        barred(shade(plum, 0.82 + j * 0.03), j % 2),
        8,
      );
      // two rows of coverts lying on the arm
      for (let k = 0; k < 2; k++)
        plume(
          w,
          [x, 0.125 - k * 0.02, -0.3 + k * 0.24],
          [x + s * 0.1, 0.085 - k * 0.03, 0.06 + k * 0.26],
          0.1,
          (t, sd) =>
            mixc(
              shade(plum, 1.04 - k * 0.06),
              shade(light, 0.8),
              smooth(0.55, 1, t) * (0.2 + 0.35 * Math.abs(sd)),
            ),
          4,
          0.01,
        );
    }
    for (let j = 0; j < 9; j++) {
      let a = j / 8;
      plume(
        tip,
        [s * (0.08 + 0.5 * a), 0.02, -0.18 + 0.15 * a],
        [s * (0.23 + 1.12 * a), -0.06, 0.8 - 0.51 * a],
        0.115,
        barred(shade(j % 3 === 0 ? dark : plum, 0.95 + a * 0.15), j % 2),
        9,
      );
      plume(
        tip,
        [s * (0.07 + 0.45 * a), 0.09, -0.18],
        [s * (0.28 + 0.47 * a), 0.05, 0.24],
        0.075,
        t => mixc(shade(plum, 1.05), shade(light, 0.8), smooth(0.5, 1, t) * 0.35),
        4,
      );
    }
    wingParts.push({ s, inner: w.build(), outer: tip.build() });
  }
  for (let s of [-1, 1]) ell(lids, [s * 0.22, 0.11, -0.541], [0.123, 0.133, 0.037], plum, 0, 16, 8);
  return { body: body.build(), head: head.build(), tail: tail.build(), lids: lids.build(), wingParts };
}

export function initOwl1() {
  owl1 = createOwl1();
}
