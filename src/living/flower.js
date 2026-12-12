// The shimmer flower (V0.3.7) and the lava flower (V0.3.8, lavaMeshes below): models in three parts, drawn by
// living/index.js.
//   stem    stem and leaves, lit like every item
//   bloom   two rings of petals around a glowing core. In Look 1 world.frag draws it as kind 5 (colours move
//           through the rainbow with time and viewing angle); in the old look it keeps one colour per petal.
//   spark   one tiny glowing dot; living/index.js lets five of them circle the bloom
// The model stands on its base at the origin and is 0.55 m tall; living/index.js draws it larger. CENTRE is the
// middle of the bloom.
// Layer 4 (living). Owns nothing.
// World RNG: no.

import { C, shade } from '../core/color.js';
import { PALETTE } from '../core/config.js';
import { PI, TAU, add, cross, mix, mul, norm, sub } from '../core/math.js';
import { ell, tube } from '../render/geometry.js';
import { Mesh } from '../render/mesh.js';

export const CENTRE = [-0.01, 0.43, 0.02];

const mixc = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

// A leaf or petal from base a to tip b, half width w, hollowed by cup along up (a spoon shape).
// Colour runs from colBase to colTip. One side is enough: nothing is culled (render/program.js).
function petal(m, a, b, w, up, cup, colBase, colTip, e = 0) {
  const n = 6,
    f = sub(b, a),
    side = norm(cross(f, up)),
    lift = norm(cross(side, f));
  const at = (t, s) => {
    const width =
      w *
      Math.sin(Math.min(1, (t + 0.08) / 0.62) * (PI / 2)) *
      (t > 0.62 ? Math.sqrt(1 - ((t - 0.62) / 0.38) ** 2) : 1);
    return add(
      add(a, mul(f, t)),
      add(mul(side, s * width), mul(lift, cup * w * (s * s - 0.4) * Math.sin(PI * t))),
    );
  };
  const col = t => mixc(colBase, colTip, Math.min(1, t * 1.3));
  for (let i = 0; i < n; i++) {
    const t0 = i / n,
      t1 = (i + 1) / n;
    for (const [s0, s1] of [
      [-1, 0],
      [0, 1],
    ]) {
      const p = [at(t0, s0), at(t0, s1), at(t1, s1), at(t1, s0)],
        c = [col(t0), col(t0), col(t1), col(t1)];
      for (const [x, y, z] of [
        [0, 1, 2],
        [0, 2, 3],
      ])
        m.tri(p[x], p[y], p[z], [c[x], c[y], c[z]], e);
    }
  }
}

export function flowerMeshes() {
  const green = C(PALETTE.items.flowerStem),
    leafCol = C(PALETTE.items.flowerLeaf),
    petals = PALETTE.items.flowerPetals.map(C),
    stem = new Mesh(),
    bloom = new Mesh(),
    spark = new Mesh();
  bloom.smoothEll = spark.smoothEll = true;
  tube(
    stem,
    [
      [0, 0, 0],
      [0.025, 0.2, -0.01],
      [CENTRE[0], CENTRE[1] - 0.02, CENTRE[2]],
    ],
    [0.022, 0.017, 0.013],
    green,
    7,
    0,
  );
  // three leaves around the lower stem
  for (let i = 0; i < 3; i++) {
    const a = i * 2.2 + 0.4,
      y = 0.05 + i * 0.06,
      base = [0.01, y, 0],
      dir = [Math.cos(a), 0.55, Math.sin(a)];
    petal(
      stem,
      base,
      add(base, mul(norm(dir), 0.2 - i * 0.03)),
      0.045,
      [0, 1, 0],
      0.5,
      shade(leafCol, 0.8),
      leafCol,
    );
  }
  // outer ring: 8 wide petals opening like a cup; inner ring: 6 smaller ones, nearly upright
  for (const [count, length, width, rise, turn, pale] of [
    [8, 0.2, 0.085, 0.72, 0, 0.55],
    [6, 0.14, 0.06, 1.2, 0.5, 0.35],
  ])
    for (let i = 0; i < count; i++) {
      const a = ((i + turn) * TAU) / count,
        dir = [Math.cos(a) * Math.cos(rise), Math.sin(rise), Math.sin(a) * Math.cos(rise)],
        tip = petals[(i * 3 + (count === 6 ? 1 : 0)) % petals.length];
      petal(
        bloom,
        CENTRE,
        add(CENTRE, mul(dir, length)),
        width,
        [0, 1, 0],
        0.55,
        mixc(tip, [1, 1, 1], pale),
        tip,
        0.3,
      );
    }
  ell(bloom, CENTRE, [0.034, 0.03, 0.034], C(PALETTE.items.flowerCore), 1, 12, 8);
  for (let i = 0; i < 7; i++) {
    const a = (i * TAU) / 7;
    ell(
      bloom,
      add(CENTRE, [Math.cos(a) * 0.045, 0.035, Math.sin(a) * 0.045]),
      [0.011, 0.011, 0.011],
      C(PALETTE.items.coinFace),
      1,
      6,
      4,
    );
  }
  ell(spark, [0, 0, 0], [0.014, 0.014, 0.014], C(PALETTE.items.flowerSpark), 1, 6, 4);
  return { stem: stem.build(), bloom: bloom.build(), spark: spark.build() };
}

// The lava flower (V0.3.8): the same three parts and size. A charred stem; petals like tongues of flame, from dark
// crust at the base to glowing tips; a molten core. In Look 1 world.frag draws the bloom as kind 6 (glowing cracks
// that pulse slowly); in the old look it keeps the colours of the model. Its sparks are embers rising from the bloom.
export function lavaMeshes() {
  const P = PALETTE.items,
    crust = C(P.lavaCrust),
    glow = C(P.lavaGlow),
    stem = new Mesh(),
    bloom = new Mesh(),
    spark = new Mesh();
  bloom.smoothEll = spark.smoothEll = true;
  tube(
    stem,
    [
      [0, 0, 0],
      [-0.03, 0.18, 0.015],
      [CENTRE[0], CENTRE[1] - 0.02, CENTRE[2]],
    ],
    [0.026, 0.019, 0.014],
    C(P.lavaStem),
    7,
    0,
  );
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 1.1,
      base = [0, 0.04 + i * 0.07, 0],
      dir = [Math.cos(a), 0.7, Math.sin(a)];
    petal(
      stem,
      base,
      add(base, mul(norm(dir), 0.18 - i * 0.03)),
      0.038,
      [0, 1, 0],
      0.4,
      C(P.lavaLeaf),
      C(P.lavaLeafTip),
    );
  }
  // outer ring: 8 long petals opening like a crown of flames; inner ring: 5 short ones around the core
  for (const [count, length, width, rise, turn, hot] of [
    [8, 0.25, 0.08, 0.62, 0, 0.7],
    [5, 0.16, 0.06, 1.1, 0.5, 0.6],
  ])
    for (let i = 0; i < count; i++) {
      const a = ((i + turn) * TAU) / count,
        dir = [Math.cos(a) * Math.cos(rise), Math.sin(rise), Math.sin(a) * Math.cos(rise)];
      petal(
        bloom,
        CENTRE,
        add(CENTRE, mul(dir, length)),
        width,
        [0, 1, 0],
        0.7,
        crust,
        mixc(crust, glow, hot),
        0.3,
      );
    }
  ell(bloom, CENTRE, [0.042, 0.034, 0.042], C(P.lavaCore), 1, 12, 8);
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5 + 0.3;
    ell(
      bloom,
      add(CENTRE, [Math.cos(a) * 0.04, 0.03, Math.sin(a) * 0.04]),
      [0.013, 0.013, 0.013],
      glow,
      1,
      6,
      4,
    );
  }
  ell(spark, [0, 0, 0], [0.012, 0.012, 0.012], C(P.lavaEmber), 1, 6, 4);
  return { stem: stem.build(), bloom: bloom.build(), spark: spark.build() };
}
