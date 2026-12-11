  // -----------------------------------------------------------------------------
  // 02 / CORE MATH & SEEDED RANDOM — world generation order is significant
  // -----------------------------------------------------------------------------
  const PI = Math.PI,
    TAU = PI * 2,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    mix = (a, b, t) => a + (b - a) * t,
    V = (x = 0, y = 0, z = 0) => [x, y, z],
    add = (a, b) => a.map((v, i) => v + b[i]),
    sub = (a, b) => a.map((v, i) => v - b[i]),
    mul = (a, s) => a.map(v => v * s),
    dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0),
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm = a => mul(a, 1 / (Math.hypot(...a) || 1)),
    len = a => Math.hypot(...a);
  let seed = CONFIG.world.seed;
  const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    },
    R = (a, b) => mix(a, b, rand()),
    pick = a => a[Math.floor(rand() * a.length)],
    C = hex => {
      let n = parseInt(hex.replace('#', ''), 16);
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    },
    shade = (c, s) => c.map(v => clamp(v * s, 0, 1));
  const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    MM = (a, b) => {
      let m = new Array(16).fill(0);
      for (let c = 0; c < 4; c++)
        for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) m[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
      return m;
    },
    T = (x, y, z) => {
      let m = I();
      m[12] = x;
      m[13] = y;
      m[14] = z;
      return m;
    },
    RX = a => {
      let c = Math.cos(a),
        s = Math.sin(a);
      return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
    },
    RY = a => {
      let c = Math.cos(a),
        s = Math.sin(a);
      return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
    },
    RZ = a => {
      let c = Math.cos(a),
        s = Math.sin(a);
      return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    },
    transform = (m, p) => [
      m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
      m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
      m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
    ],
    persp = (f, a, n, F) => {
      let q = 1 / Math.tan(f / 2);
      return [q / a, 0, 0, 0, 0, q, 0, 0, 0, 0, (F + n) / (n - F), -1, 0, 0, (2 * F * n) / (n - F), 0];
    },
    look = (eye, target) => {
      let z = norm(sub(eye, target)),
        x = norm(cross([0, 1, 0], z)),
        y = cross(z, x);
      return [
        x[0],
        y[0],
        z[0],
        0,
        x[1],
        y[1],
        z[1],
        0,
        x[2],
        y[2],
        z[2],
        0,
        -dot(x, eye),
        -dot(y, eye),
        -dot(z, eye),
        1,
      ];
    };
