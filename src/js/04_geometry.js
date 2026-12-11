  // -----------------------------------------------------------------------------
  // 04 / PROCEDURAL GEOMETRY — shared primitives
  // -----------------------------------------------------------------------------
  function box(m, p, s, c, e = 0) {
    let [x, y, z] = p,
      [a, b, d] = s.map(v => v / 2),
      q = [
        [x - a, y - b, z - d],
        [x + a, y - b, z - d],
        [x + a, y + b, z - d],
        [x - a, y + b, z - d],
        [x - a, y - b, z + d],
        [x + a, y - b, z + d],
        [x + a, y + b, z + d],
        [x - a, y + b, z + d],
      ];
    for (let f of [
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 4, 7, 3],
      [1, 2, 6, 5],
      [3, 7, 6, 2],
      [0, 1, 5, 4],
    ])
      m.quad(...f.map(i => q[i]), c, e);
  }
  // V0.3.4: exact upper surface of an obstacle, taken from its own triangles (rocks, ruin pillars, moon island).
  // The upper envelope (highest triangle over a point) is the top; normal sign is not relied on.
  function topTris(m, i0) {
    const a = m.a,
      t = [],
      n = [],
      mn = [Infinity, Infinity, Infinity],
      mx = [-Infinity, -Infinity, -Infinity];
    for (let i = i0; i < a.length; i += 30) {
      let ny = Math.abs(a[i + 4]);
      if (ny < 0.02) continue;
      n.push(ny);
      for (let k = 0; k < 3; k++) {
        let o = i + k * 10;
        t.push(a[o], a[o + 1], a[o + 2]);
        for (let c = 0; c < 3; c++) {
          mn[c] = Math.min(mn[c], a[o + c]);
          mx[c] = Math.max(mx[c], a[o + c]);
        }
      }
    }
    let cx = 0,
      cz = 0,
      cn = 0;
    for (let i = 0; i < t.length; i += 3)
      if (t[i + 1] > mx[1] - 0.06) {
        cx += t[i];
        cz += t[i + 2];
        cn++;
      }
    return {
      t: new Float32Array(t),
      n: new Float32Array(n),
      min: mn,
      max: mx,
      center: [cx / cn, mx[1], cz / cn],
    };
  }
  function topAt(o, x, z, minNy = 0) {
    const tops = o.tops;
    if (!tops || x < tops.min[0] || x > tops.max[0] || z < tops.min[2] || z > tops.max[2]) return null;
    const t = tops.t;
    let best = null;
    for (let i = 0, k = 0; i < t.length; i += 9, k++) {
      if (tops.n[k] < minNy) continue;
      let ax = t[i],
        az = t[i + 2],
        bx = t[i + 3],
        bz = t[i + 5],
        cx = t[i + 6],
        cz = t[i + 8],
        d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-9) continue;
      let bu = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d,
        bv = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d,
        bw = 1 - bu - bv;
      if (bu < -1e-6 || bv < -1e-6 || bw < -1e-6) continue;
      let y = bu * t[i + 1] + bv * t[i + 4] + bw * t[i + 7];
      if (best === null || y > best) best = y;
    }
    return best;
  }
  function ell(m, p, s, c, e = 0, seg = 10, rings = 6, rough = 0) {
    let grid = [];
    const normals = (...pts) =>
      m.smoothEll ? pts.map(q => norm(q.map((v, i) => (v - p[i]) / (s[i] * s[i])))) : null;
    for (let j = 0; j <= rings; j++) {
      let v = (PI * j) / rings,
        row = [];
      for (let i = 0; i < seg; i++) {
        let a = (TAU * i) / seg,
          k = 1 + (rough && j > 0 && j < rings ? R(-rough, rough) : 0);
        row.push(
          add(p, [
            Math.sin(v) * Math.cos(a) * s[0] * k,
            Math.cos(v) * s[1] * k,
            Math.sin(v) * Math.sin(a) * s[2] * k,
          ]),
        );
      }
      grid.push(row);
    }
    for (let j = 0; j < rings; j++)
      for (let i = 0; i < seg; i++) {
        let k = (i + 1) % seg,
          col = shade(c, rough ? R(0.88, 1.12) : 1);
        if (j > 0)
          m.tri(
            grid[j][i],
            grid[j + 1][i],
            grid[j][k],
            col,
            e,
            normals(grid[j][i], grid[j + 1][i], grid[j][k]),
          );
        if (j < rings - 1)
          m.tri(
            grid[j][k],
            grid[j + 1][i],
            grid[j + 1][k],
            col,
            e,
            normals(grid[j][k], grid[j + 1][i], grid[j + 1][k]),
          );
      }
  }
  function tube(m, pts, rs, c, seg = 8, rough = 0.08) {
    let rings = [];
    for (let j = 0; j < pts.length; j++) {
      let t = norm(sub(pts[Math.min(j + 1, pts.length - 1)], pts[Math.max(0, j - 1)])),
        a = norm(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
        b = cross(t, a),
        row = [];
      for (let i = 0; i < seg; i++) {
        let ang = (TAU * i) / seg,
          r = rs[j] * (1 + rough * Math.sin(i * 3 + j * 0.9));
        row.push(add(pts[j], add(mul(a, r * Math.cos(ang)), mul(b, r * Math.sin(ang)))));
      }
      rings.push(row);
    }
    for (let j = 0; j < rings.length - 1; j++)
      for (let i = 0; i < seg; i++) {
        let k = (i + 1) % seg;
        m.quad(
          rings[j][i],
          rings[j][k],
          rings[j + 1][k],
          rings[j + 1][i],
          shade(c, 0.82 + (0.26 * (i % 3)) / 2),
        );
      }
    for (let i = 0; i < seg; i++) m.tri(pts.at(-1), rings.at(-1)[i], rings.at(-1)[(i + 1) % seg], c);
  }
