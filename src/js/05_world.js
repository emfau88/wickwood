  // -----------------------------------------------------------------------------
  // 05 / WORLD FACTORY — static scenery, collision proxies, perches
  // -----------------------------------------------------------------------------
  /* eslint-disable no-shadow -- factory locals deliberately share names with the world data it returns */
  function createWorld() {
    const world = new Mesh(),
      deco = new Mesh(),
      sky = new Mesh(),
      water = new Mesh(),
      coll = [],
      perches = [],
      locations = [
        ['Der alte Baum', -28, 35],
        ['Wickwood', -3, -15],
        ['Die Wassermühle', 29, -26],
        ['Vergessene Ruinen', -46, -37],
        ['Flussufer', 47, 26],
      ];
    const river = z => 30 + 7 * Math.sin(z * 0.042) + 3 * Math.sin(z * 0.09);
    const lake = { x: -132, z: 76, rx: 26, rz: 22, y: 3.1 };
    const riverY = z => -0.8 + 19 * clamp((-z - 122) / 38, 0, 1) ** 2;
    function h(x, z) {
      let base = 0.7 * Math.sin(x * 0.07) * Math.cos(z * 0.067) + 0.45 * Math.sin(z * 0.14 + x * 0.08);
      let hill = 5.1 * Math.exp(-((x + 28) ** 2 + (z - 35) ** 2) / 560);
      let edges =
        12 * ((Math.max(0, Math.abs(x) - 58) / 45) ** 2 + (Math.max(0, Math.abs(z) - 62) / 45) ** 2);
      let valley = 2.1 * Math.exp(-(((x - river(z)) / 5.4) ** 2));
      let old = base + hill + edges - valley,
        outer = clamp((Math.max(Math.abs(x), Math.abs(z)) - 83) / 35, 0, 1);
      outer = outer * outer * (3 - 2 * outer);
      let ridges = 5 + 4 * Math.sin(x * 0.037) * Math.cos(z * 0.039) + 2 * Math.sin(x * 0.09 + z * 0.04);
      ridges +=
        24 * Math.exp(-((x - 118) ** 2 / 1600 + (z + 141) ** 2 / 2600)) +
        19 * Math.exp(-((x + 160) ** 2 / 1400 + (z + 145) ** 2 / 2600));
      ridges += 12 * (Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - 180) / 38) ** 2;
      let r = Math.abs(x - river(z));
      let bank = Math.exp(-((r / 8) ** 2));
      ridges = mix(ridges, riverY(z) - 2.5, bank);
      let k = Math.hypot((x - lake.x) / lake.rx, (z - lake.z) / lake.rz);
      ridges = mix(lake.y - 2.6 + Math.min(k, 1.3) ** 2 * 2.15, ridges, clamp((k - 0.95) / 0.44, 0, 1));
      let farm = Math.exp(-((x + 130) ** 2 + (z + 72) ** 2) / 850);
      ridges = mix(ridges, 2.7 + base * 0.45, farm * 0.9);
      return mix(old, ridges, outer);
    }
    function surface(x, z) {
      let y = h(x, z);
      if (Math.abs(x - river(z)) < 3.65) y = Math.max(y, riverY(z));
      let k = Math.hypot((x - lake.x) / lake.rx, (z - lake.z) / lake.rz);
      if (k < 1.01) y = Math.max(y, lake.y);
      return y;
    }

    const grass = C('2d5a3f'),
      grass2 = C('3f6c45'),
      pathcol = C('8f7b55'),
      stone = C('6b7482'),
      bark = C('5f4939'),
      pine = [C('163d3b'), C('1d4a44'), C('25574b')];
    for (let x = -CONFIG.world.terrainExtent; x < CONFIG.world.terrainExtent; x += CONFIG.world.terrainStep)
      for (
        let z = -CONFIG.world.terrainExtent;
        z < CONFIG.world.terrainExtent;
        z += CONFIG.world.terrainStep
      ) {
        let p = (a, b) => [a, h(a, b), b],
          c = shade(mixColor(grass, grass2, 0.5 + 0.5 * Math.sin(x * 0.1 + z * 0.15)), R(0.92, 1.08));
        world.tri(p(x, z), p(x, z + CONFIG.world.terrainStep), p(x + CONFIG.world.terrainStep, z), c, -1);
        world.tri(
          p(x + CONFIG.world.terrainStep, z),
          p(x, z + CONFIG.world.terrainStep),
          p(x + CONFIG.world.terrainStep, z + CONFIG.world.terrainStep),
          shade(c, R(0.96, 1.04)),
          -1,
        );
      }
    function mixColor(a, b, t) {
      return a.map((v, i) => mix(v, b[i], t));
    }
    // water follows a continuous curved channel; thin luminous current marks
    for (let z = -109; z < 109; z += 2) {
      let a = river(z),
        b = river(z + 2);
      water.quad(
        [a - 3.6, -0.8, z],
        [b - 3.6, -0.8, z + 2],
        [b + 3.6, -0.8, z + 2],
        [a + 3.6, -0.8, z],
        shade(C('387584'), R(0.86, 1.1)),
        0.16,
      );
      if (rand() < 0.48) {
        let x = a + R(-2.8, 2.8),
          w = R(0.35, 1.7);
        water.quad(
          [x, -0.77, z],
          [x + w, -0.77, z + 0.06],
          [x + w + 0.15, -0.77, z + 0.18],
          [x, -0.77, z + 0.13],
          C('79a7a5'),
          0.32,
        );
      }
    }
    function trail(points, w = 1.6) {
      for (let j = 0; j < points.length - 1; j++) {
        let a = points[j],
          b = points[j + 1],
          d = norm([b[0] - a[0], 0, b[1] - a[1]]),
          n = [-d[2] * w, 0, d[0] * w],
          N = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
        for (let i = 0; i < N; i++) {
          let p = t => [mix(a[0], b[0], t), 0, mix(a[1], b[1], t)],
            q = (t, s) => {
              let v = add(p(t), mul(n, s));
              v[1] = h(v[0], v[2]) + 0.055;
              return v;
            };
          world.quad(
            q(i / N, -1),
            q((i + 1) / N, -1),
            q((i + 1) / N, 1),
            q(i / N, 1),
            shade(pathcol, R(0.83, 1.05)),
          );
        }
      }
    }
    trail(
      [
        [-28, 35],
        [-18, 23],
        [-12, 9],
        [-6, -4],
        [-3, -20],
        [-5, -38],
      ],
      1.3,
    );
    trail(
      [
        [-28, -13],
        [-15, -13],
        [-3, -12],
        [12, -15],
        [23, -26],
      ],
      1.5,
    );
    trail(
      [
        [-15, -13],
        [-30, -23],
        [-46, -37],
      ],
      1,
    );
    function rock(x, z, s = 1) {
      let y = h(x, z),
        i0 = world.a.length;
      ell(world, [x, y + s * 0.25, z], [s, s * 0.65, s * 0.77], shade(stone, R(0.65, 0.95)), 0, 7, 4, 0.2);
      if (s > 0.55)
        coll.push({
          type: 'cyl',
          rock: true,
          x,
          z,
          r: s * 0.82,
          b: y - 0.3,
          t: y + s * 0.88,
          name: 'Fels',
          tops: topTris(world, i0),
        });
    }
    function tree(x, z, H = R(5, 12), type = 0) {
      let y = h(x, z),
        r = H * 0.045;
      let p = [x, y, z],
        q = [x + R(-0.4, 0.4), y + H * 0.7, z + R(-0.4, 0.4)];
      tube(world, [p, q, [q[0], y + H, z]], [r * 1.35, r * 0.55, 0.025], bark, 7);
      if (type === 0) {
        for (let j = 0; j < 4; j++) {
          let cy = y + H * (0.37 + j * 0.16),
            rad = H * (0.28 - j * 0.05);
          let pts = [];
          for (let i = 0; i < 9; i++) {
            let a = (TAU * i) / 9;
            pts.push([
              x + Math.cos(a) * rad * R(0.87, 1.13),
              cy + R(-0.28, 0.25),
              z + Math.sin(a) * rad * R(0.85, 1.15),
            ]);
          }
          let top = [x + R(-0.2, 0.2), cy + H * 0.34, z + R(-0.2, 0.2)];
          for (let i = 0; i < 9; i++) {
            world.tri(pts[i], pts[(i + 1) % 9], top, shade(pick(pine), R(0.82, 1.1)));
            world.tri(pts[(i + 1) % 9], pts[i], [x, cy - 0.5, z], pine[0]);
          }
        }
      } else {
        for (let j = 0; j < 5; j++) {
          let a = j * 2.4,
            rr = H * 0.16,
            cp = [x + Math.cos(a) * rr, y + H * (0.7 + R(-0.08, 0.14)), z + Math.sin(a) * rr];
          tube(world, [add(p, [0, H * 0.46, 0]), cp], [r * 0.7, r * 0.12], bark, 6);
          ell(world, cp, [H * 0.22, H * 0.18, H * 0.23], pick(pine), 0, 8, 4, 0.18);
        }
      }
      coll.push({ type: 'cyl', x, z, r: r * 1.25, b: y, t: y + H * 0.9 });
    }
    // village, individually varied timbered houses
    function house(x, z, w, d, H, angle = 0, kind = 0) {
      let y = h(x, z),
        roofH = H * 0.57;
      world.mat = MM(T(x, y, z), RY(angle));
      let wall = pick([C('b0a18a'), C('a6a18b'), C('9e9179'), C('c0ad92')]),
        beam = C('4d4541'),
        roof = pick([C('60545e'), C('63504e'), C('4d5960'), C('74605c')]);
      box(world, [0, H * 0.5, 0], [w, H, d], wall);
      box(world, [0, 0.28, 0], [w + 0.15, 0.5, d + 0.15], stone);
      let A = [-w / 2 - 0.35, H, -d / 2 - 0.45],
        B = [w / 2 + 0.35, H, -d / 2 - 0.45],
        D = [-w / 2 - 0.35, H, d / 2 + 0.45],
        E = [w / 2 + 0.35, H, d / 2 + 0.45],
        F = [0, H + roofH, -d / 2 - 0.45],
        G = [0, H + roofH, d / 2 + 0.45];
      world.quad(A, D, G, F, roof);
      world.quad(F, G, E, B, shade(roof, 0.82));
      world.tri(A, F, B, wall);
      world.tri(D, E, G, wall);
      for (let j = 1; j < 6; j++) {
        let t = j / 6;
        for (let side of [-1, 1]) {
          let xx = side * (w / 2 + 0.35) * (1 - t),
            yy = H + roofH * t + 0.025;
          tube(
            world,
            [
              [xx, yy, -d / 2 - 0.47],
              [xx, yy, d / 2 + 0.47],
            ],
            [0.035, 0.035],
            shade(roof, 0.7),
            4,
            0,
          );
        }
      }
      for (let side of [-1, 1]) {
        let zz = side * (d / 2 + 0.06);
        for (let xx of [-w / 2 + 0.08, 0, w / 2 - 0.08]) box(world, [xx, H * 0.5, zz], [0.16, H, 0.13], beam);
        for (let yy of [0.42, H * 0.56, H - 0.13]) box(world, [0, yy, zz], [w, 0.15, 0.15], beam);
        for (let xx of [-1, 1]) {
          tube(
            world,
            [
              [xx * w * 0.43, H * 0.58, zz],
              [xx * w * 0.08, H - 0.15, zz],
            ],
            [0.065, 0.065],
            beam,
            4,
            0,
          );
          let wx = xx * w * 0.25,
            wy = H * 0.72;
          box(world, [wx, wy, zz + side * 0.025], [0.85, 0.94, 0.13], beam);
          box(world, [wx, wy, zz + side * 0.1], [0.65, 0.73, 0.08], C('ffc16f'), 1);
          box(world, [wx, wy, zz + side * 0.16], [0.055, 0.74, 0.05], beam);
          box(world, [wx, wy, zz + side * 0.16], [0.66, 0.055, 0.05], beam);
        }
        if (side === 1) {
          box(world, [0, 1, zz + 0.05], [0.88, 1.85, 0.12], beam);
          box(world, [0.28, 0.95, zz + 0.14], [0.07, 0.07, 0.07], C('d4ac70'), 0.5);
        }
      }
      for (let side of [-1, 1]) {
        let xx = side * (w / 2 + 0.04);
        for (let zz of [-d * 0.42, 0, d * 0.42]) box(world, [xx, H * 0.5, zz], [0.12, H, 0.15], beam);
        for (let yy of [0.45, H * 0.56, H - 0.12]) box(world, [xx, yy, 0], [0.12, 0.15, d], beam);
        for (let zz of [-d * 0.24, d * 0.24]) {
          box(world, [xx + side * 0.04, H * 0.72, zz], [0.12, 0.9, 0.8], beam);
          box(world, [xx + side * 0.12, H * 0.72, zz], [0.08, 0.68, 0.59], C('edb26c'), 0.93);
          box(world, [xx + side * 0.17, H * 0.72, zz], [0.05, 0.68, 0.06], beam);
        }
      }
      // Staggered roof shingle seams: geometry, no texture downloads.
      for (let row = 0; row < 8; row++) {
        let t = (row + 0.5) / 8;
        for (let side of [-1, 1])
          for (let q = 0; q < 7; q++) {
            let zz = -d / 2 - 0.34 + ((q + (row % 2) * 0.5) * (d + 0.5)) / 7;
            if (zz > d / 2 + 0.28) continue;
            let x0 = side * (w / 2 + 0.35) * (1 - t),
              x1 = side * (w / 2 + 0.35) * (1 - Math.min(0.99, t + 0.083));
            let y0 = H + roofH * t + 0.045,
              y1 = H + roofH * Math.min(0.99, t + 0.083) + 0.045;
            world.quad(
              [x0, y0, zz],
              [x1, y1, zz],
              [x1, y1, zz + 0.032],
              [x0, y0, zz + 0.032],
              shade(roof, 0.64),
            );
          }
      }
      let chimney = [w * 0.27, H + roofH * 0.78, -d * 0.22];
      box(world, chimney, [0.62, 1.9, 0.68], C('77716b'));
      box(world, add(chimney, [0, 1, 0]), [0.78, 0.23, 0.82], stone);
      world.mat = I();
      let pos = transform(MM(T(x, y, z), RY(angle)), [0, H + roofH + 0.18, 0]);
      perches.push({ p: pos, name: 'Dachfirst' });
      coll.push({ type: 'house', x, z, y, w: w / 2 + 0.18, d: d / 2 + 0.3, H, roofH, angle });
      return { x, z, y, H, roofH };
    }
    let houses = [];
    for (let a of [
      [-13, -8, 5.4, 6, 4.4, 0.13],
      [-15, -22, 5.7, 6.1, 4.7, -0.15],
      [-1, -24, 5.1, 5.5, 4.1, 0.1],
      [9, -7, 5.6, 6.3, 4.8, -0.25],
      [9, -24, 5.3, 5.5, 4.3, 0.14],
      [-2, 1, 4.8, 5.1, 3.8, 0.22],
      [-25, -10, 5.1, 5.6, 3.7, -0.3],
      [-1, -38, 5.7, 6, 4.8, 0.1],
      [19, -27, 4.8, 6, 4.1, 0],
    ])
      houses.push(house(...a));
    // village well and lantern posts
    function lamp(x, z) {
      let y = h(x, z);
      tube(
        world,
        [
          [x, y, z],
          [x, y + 3.1, z],
        ],
        [0.1, 0.075],
        bark,
        6,
      );
      box(world, [x, y + 3.2, z], [0.36, 0.5, 0.36], C('ffc577'), 1);
      box(world, [x, y + 3.49, z], [0.48, 0.13, 0.48], C('554a42'));
      box(world, [x, y + 2.9, z], [0.46, 0.11, 0.46], C('554a42'));
      for (let i = 0; i < 5; i++) {
        let r = 0.5 + i * 0.38;
        deco.quad(
          [x - r, y + 0.025, z - r],
          [x - r, y + 0.025, z + r],
          [x + r, y + 0.025, z + r],
          [x + r, y + 0.025, z - r],
          shade(grass, 1.04),
        );
      }
    }
    for (let p of [
      [-7, -11],
      [3, -12],
      [-8, -29],
      [1, -3],
      [-21, -13],
      [17, -19],
      [-20, 20],
    ])
      lamp(...p);
    let wy = h(-3, -13);
    for (let i = 0; i < 12; i++) {
      let a = (i * TAU) / 12,
        b = ((i + 1) * TAU) / 12;
      world.quad(
        [-3 + 1.25 * Math.cos(a), wy, -13 + 1.25 * Math.sin(a)],
        [-3 + 1.25 * Math.cos(b), wy, -13 + 1.25 * Math.sin(b)],
        [-3 + 1.25 * Math.cos(b), wy + 1, -13 + 1.25 * Math.sin(b)],
        [-3 + 1.25 * Math.cos(a), wy + 1, -13 + 1.25 * Math.sin(a)],
        stone,
      );
      world.quad(
        [-3 + 1.25 * Math.cos(a), wy + 1, -13 + 1.25 * Math.sin(a)],
        [-3 + 1.25 * Math.cos(b), wy + 1, -13 + 1.25 * Math.sin(b)],
        [-3 + 0.9 * Math.cos(b), wy + 1, -13 + 0.9 * Math.sin(b)],
        [-3 + 0.9 * Math.cos(a), wy + 1, -13 + 0.9 * Math.sin(a)],
        shade(stone, 1.2),
      );
    }
    // mill wheel, bridge and stone ruins
    const mill = house(23, -28, 5, 6, 4.7, 0.0);
    let wheel = new Mesh();
    let wy2 = mill.y + 1.8;
    for (let i = 0; i < 12; i++) {
      let a = (i * TAU) / 12,
        b = ((i + 1) * TAU) / 12;
      let p = t => [0, Math.sin(t) * 2, Math.cos(t) * 2];
      tube(wheel, [p(a), p(b)], [0.14, 0.14], C('846c50'), 5, 0);
      tube(wheel, [[0, 0, 0], p(a)], [0.09, 0.09], bark, 5, 0);
      box(wheel, p(a), [0.78, 0.28, 0.37], C('987b57'));
    }
    const wheelMesh = wheel.build();
    let bz = -10,
      bx = river(bz);
    for (let i = 0; i < 17; i++) {
      let x = bx - 5 + i * 0.63;
      box(world, [x, 1.2 + 0.65 * Math.sin((i / 16) * PI), bz], [0.64, 0.24, 2.8], bark);
      if (i % 4 === 0)
        for (let s of [-1, 1]) {
          let y = 1.2 + 0.65 * Math.sin((i / 16) * PI);
          box(world, [x, y + 0.65, bz + s * 1.34], [0.14, 1.3, 0.14], bark);
          if (i < 16)
            tube(
              world,
              [
                [x, y + 1.24, bz + s * 1.34],
                [x + 2.5, 1.2 + 0.65 * Math.sin(((i + 4) / 16) * PI) + 1.24, bz + s * 1.34],
              ],
              [0.07, 0.07],
              bark,
              5,
              0,
            );
        }
    }
    for (let i = 0; i < 7; i++) {
      let a = (i * TAU) / 7,
        x = -46 + Math.cos(a) * 5,
        z = -37 + Math.sin(a) * 5,
        y = h(x, z),
        H = R(2.4, 5.5),
        i0 = world.a.length;
      world.mat = MM(T(x, y, z), RZ(R(-0.13, 0.13)));
      for (let j = 0; j < H; j += 0.8)
        box(world, [0, j + 0.4, 0], [1.15, 0.77, 1.03], shade(stone, R(0.72, 1.15)));
      world.mat = I();
      // V0.3.4: collider follows the real (tilted) column up to its real top; perch sits on the top stone.
      let tops = topTris(world, i0),
        top = tops.center;
      perches.push({ p: top.slice(), name: 'Ruinenpfeiler' });
      coll.push({
        type: 'cyl',
        x,
        z,
        r: 0.75,
        b: y,
        t: top[1],
        lean: (top[0] - x) / (top[1] - y),
        name: 'Ruinenpfeiler',
        tops,
      });
    }
    // ancient tree: hollow trunk is an open, irregular ring with a broad portal on north side.
    const tx = -28,
      tz = 35,
      ty = h(tx, tz);
    const nestFloor = ty + 8.48,
      nestX = tx + 0.52,
      nestZ = tz + 0.5,
      walkBranches = [];
    const portalOpen = (j, i) => (j < 4 || (j >= 4 && j < 7)) && (i < 3 || i >= 25);
    let trunkR = 4.8;
    function trunkPoint(j, i, inner = false) {
      let a = (TAU * i) / 28,
        y = ty + j * 2.05,
        r = (inner ? 3.5 : trunkR) * (1 - j * 0.047) * (1 + 0.09 * Math.sin(i * 2.1 + j * 0.35));
      return [tx + Math.sin(a) * r + 0.12 * j, y, tz - Math.cos(a) * r + 0.09 * j];
    }
    for (let j = 0; j < 10; j++)
      for (let i = 0; i < 28; i++) {
        if (portalOpen(j, i)) continue;
        let k = (i + 1) % 28;
        world.quad(
          trunkPoint(j, i),
          trunkPoint(j, k),
          trunkPoint(j + 1, k),
          trunkPoint(j + 1, i),
          shade(bark, 0.68 + 0.46 * (0.5 + 0.5 * Math.sin(i * 2.2 + j * 0.4))),
        );
        world.quad(
          trunkPoint(j, i, true),
          trunkPoint(j + 1, i, true),
          trunkPoint(j + 1, k, true),
          trunkPoint(j, k, true),
          shade(C('594b3d'), 0.8 + 0.15 * Math.sin(i)),
        );
        if (j < 7 && (i === 3 || i === 24)) {
          let e = i === 3 ? i : k;
          world.quad(
            trunkPoint(j, e),
            trunkPoint(j + 1, e),
            trunkPoint(j + 1, e, true),
            trunkPoint(j, e, true),
            C('8e7456'),
          );
        }
      }
    // Raised nest platform: disk and outward shelf, open northern flight corridor.
    for (let i = 0; i < 32; i++) {
      let a = (i * TAU) / 32,
        b = ((i + 1) * TAU) / 32;
      let A = [nestX + 2.42 * Math.cos(a), nestFloor, nestZ + 2.42 * Math.sin(a)],
        B = [nestX + 2.42 * Math.cos(b), nestFloor, nestZ + 2.42 * Math.sin(b)];
      world.tri([nestX, nestFloor, nestZ], B, A, shade(C('8a7052'), 0.88 + 0.12 * Math.sin(i * 2)));
      world.quad(A, B, add(B, [0, -0.32, 0]), add(A, [0, -0.32, 0]), C('5f4b39'));
      world.tri([nestX, nestFloor - 0.32, nestZ], add(A, [0, -0.32, 0]), add(B, [0, -0.32, 0]), C('594733'));
    }
    box(world, [nestX, nestFloor - 0.13, tz - 2.85], [2.5, 0.26, 3.8], C('806345'));
    for (let k = 0; k < 8; k++) {
      let z = tz - 1.05 - k * 0.48;
      box(world, [nestX, nestFloor + 0.008, z], [2.45, 0.025, 0.025], C('5e4d3a'));
    }
    for (let k of [-1, 1]) {
      box(world, [nestX + k * 1.12, nestFloor + 0.6, tz - 2.95], [0.1, 1.1, 0.1], C('866c4d'));
      box(world, [nestX + k * 1.12, nestFloor + 0.6, tz - 4.5], [0.1, 1.1, 0.1], C('866c4d'));
    }
    for (let k of [-1, 1]) {
      let x = nestX + k * 1.9,
        z = nestZ + 0.6;
      box(world, [x, nestFloor + 1.12, z], [0.27, 0.46, 0.27], C('ffbc6e'), 1);
      box(world, [x, nestFloor + 1.4, z], [0.39, 0.1, 0.39], bark);
    }
    // broad landing shelf and luminous interior floor
    for (let i = 0; i < 28; i++) {
      let a = (i * TAU) / 28,
        b = ((i + 1) * TAU) / 28;
      world.tri(
        [tx, ty + 0.45, tz],
        [tx + 3.3 * Math.sin(a), ty + 0.45, tz + 3.3 * Math.cos(a)],
        [tx + 3.3 * Math.sin(b), ty + 0.45, tz + 3.3 * Math.cos(b)],
        shade(C('826c50'), R(0.8, 1.12)),
      );
    }
    for (let i = 0; i < 9; i++) {
      let a = (i * TAU) / 9 + 0.2,
        rr = R(8, 13),
        x = tx + Math.sin(a) * rr,
        z = tz + Math.cos(a) * rr;
      if (Math.abs(Math.atan2(Math.sin(a), -Math.cos(a))) > 0.72)
        tube(
          world,
          [
            [tx + Math.sin(a) * 4.65, ty + 2.1, tz + Math.cos(a) * 4.65],
            [tx + Math.sin(a) * 6.4, ty + 0.85, tz + Math.cos(a) * 6.4],
            [x, h(x, z) + 0.12, z],
          ],
          [1.02, 0.78, 0.05],
          bark,
          9,
        );
    }
    for (let i = 0; i < 10; i++) {
      let a = i * 2.4,
        yy = ty + 11 + i * 0.9,
        rr = R(10, 16),
        p = [tx + Math.sin(a) * rr, yy + R(2, 5), tz + Math.cos(a) * rr],
        mid = [tx + Math.sin(a) * rr * 0.49, yy + 1, tz + Math.cos(a) * rr * 0.49];
      tube(
        world,
        [[tx + Math.sin(a) * 3.9, yy + 0.5, tz + Math.cos(a) * 3.9], mid, p],
        [R(0.9, 1.6), 0.74, 0.12],
        bark,
        10,
      );
      for (let j = 0; j < 3; j++) {
        let q = [p[0] + R(-4, 4), p[1] + R(1, 4), p[2] + R(-4, 4)];
        tube(world, [mid, p, q], [0.45, 0.24, 0.06], bark, 7);
        ell(world, q, [R(3.2, 5.6), R(2.0, 3.7), R(3.2, 5.4)], pick(pine), 0, 9, 5, 0.16);
      }
      if (i < 5) {
        perches.push({ p: add(mid, [0, 0.9, 0]), name: 'Alter Ast' });
        walkBranches.push({ a: mid, b: p, r0: 0.74, r1: 0.12 });
      }
    }
    ell(world, [tx, ty + 25, tz], [8, 5, 8], C('34584c'), 0, 12, 6, 0.22);
    // trunk portal perch protrudes above the entry; interior lanterns and nest
    let portalPerch = [tx, ty + 4.65, tz - 4.1];
    let branchHome = [tx, ty + 12.4, tz - 13.6],
      home = [nestX, nestFloor + CONFIG.walking.offset, nestZ];
    let homeBranch = [
      [tx - 3.5, ty + 12.8, tz - 1],
      [tx - 3.4, ty + 12.3, tz - 7],
      [tx, ty + 11.8, tz - 13.6],
      [tx - 0.6, ty + 12, tz - 15.5],
    ];
    tube(world, homeBranch, [1.1, 0.72, 0.42, 0.12], bark, 10);
    walkBranches.push({ a: homeBranch[1], b: homeBranch[2], r0: 0.72, r1: 0.42 });
    tube(
      world,
      [
        [tx - 2.8, ty + 4.0, tz - 3.6],
        [tx, ty + 4.0, tz - 4.1],
        [tx + 2.8, ty + 4.0, tz - 3.7],
      ],
      [0.45, 0.52, 0.45],
      bark,
      9,
    );
    walkBranches.push(
      { a: [tx - 2.8, ty + 4, tz - 3.6], b: [tx, ty + 4, tz - 4.1], r0: 0.45, r1: 0.52 },
      { a: [tx, ty + 4, tz - 4.1], b: [tx + 2.8, ty + 4, tz - 3.7], r0: 0.52, r1: 0.45 },
    ); // V0.3.4: portal perch is walkable
    perches.push({ p: branchHome, name: 'Heimatast' });
    perches.push({ p: home, name: 'Nestkammer', home: true });
    perches.push({ p: portalPerch, name: 'Eingang zur Baumhöhle' });
    perches.push({ p: [tx, ty + 0.55, tz], name: 'Baumhöhle' });
    for (let a of [-1.6, 1.6, 3.1]) {
      let x = tx + Math.sin(a) * 2.7,
        z = tz + Math.cos(a) * 2.7;
      box(world, [x, ty + 2.1, z], [0.35, 0.65, 0.35], C('ffbc6e'), 1);
      box(world, [x, ty + 2.49, z], [0.5, 0.13, 0.5], bark);
    }
    for (let i = 0; i < 18; i++) {
      let a = (i * TAU) / 18;
      tube(
        world,
        [
          [tx + Math.cos(a) * 1.5, ty + 0.54, tz + Math.sin(a) * 1.5],
          [tx + Math.cos(a + 0.48) * 1.5, ty + 0.65, tz + Math.sin(a + 0.48) * 1.5],
        ],
        [0.11, 0.1],
        C('a48a61'),
        5,
        0,
      );
    }
    // forest distribution avoids village, channel and ancient tree
    for (let i = 0; i < 290; i++) {
      let x = R(-96, 96),
        z = R(-96, 96);
      if (
        (Math.abs(x + 5) < 36 && z > -43 && z < 14) ||
        Math.hypot(x - tx, z - tz) < 20 ||
        Math.abs(x - river(z)) < 6 ||
        Math.hypot(x + 46, z + 37) < 9
      )
        continue;
      tree(x, z, R(5, 13), rand() < 0.23 ? 1 : 0);
    }
    for (let i = 0; i < 140; i++) {
      let x = R(-79, 79),
        z = R(-79, 79);
      if (
        (Math.abs(x + 5) < 27 && z > -42 && z < 10) ||
        Math.abs(x - river(z)) < 5 ||
        Math.hypot(x - tx, z - tz) < 7
      )
        continue;
      rock(x, z, R(0.25, 1.6));
    }
    for (let i = 0; i < 900; i++) {
      let x = R(-78, 78),
        z = R(-78, 78),
        y = h(x, z);
      if (Math.abs(x - river(z)) < 5 || (Math.abs(x + 5) < 23 && z > -40 && z < 9)) continue;
      let c = pick(pine),
        s = R(0.25, 0.8);
      for (let j = 0; j < 3; j++) {
        let a = R(0, TAU),
          dx = Math.cos(a) * s,
          dz = Math.sin(a) * s;
        deco.tri([x - 0.07, y, z], [x + 0.07, y, z], [x + dx * 0.6, y + s, z + dz * 0.6], shade(c, 1.3));
      }
      if (i % 17 === 0) {
        tube(
          deco,
          [
            [x, y, z],
            [x, y + 0.35, z],
          ],
          [0.05, 0.045],
          C('b09c77'),
          5,
          0,
        );
        ell(deco, [x, y + 0.36, z], [0.21, 0.1, 0.2], C('c28a69'), 0.1, 7, 3);
      }
    }
    // sky landmarks and stars
    ell(sky, [-65, 85, -175], [10.5, 10.5, 10.5], C('e5e9d8'), 2, 24, 14);
    for (let i = 0; i < 240; i++) {
      let a = R(0, TAU),
        e = R(0.16, 1.4),
        r = 220,
        sz = R(0.09, 0.3);
      ell(
        sky,
        [Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r],
        [sz, sz, sz],
        pick([C('a2b9cb'), C('e4e6d9'), C('91a9c5')]),
        2,
        4,
        3,
      );
    }
    // V0.2 / outer biomes. Keep central composition, extend on same grid.
    for (let x = -218; x < 218; x += 3)
      for (let z = -218; z < 218; z += 3) {
        if (x >= -110 && x < 112 && z >= -110 && z < 112) continue;
        let p = (a, b) => [a, h(a, b), b],
          field = Math.exp(-((x + 130) ** 2 + (z + 72) ** 2) / 1000),
          c = mixColor(grass, grass2, 0.5 + 0.5 * Math.sin(x * 0.1 + z * 0.15));
        c = mixColor(c, C('746c44'), field * 0.65);
        c = shade(c, R(0.91, 1.08));
        world.tri(p(x, z), p(x, z + 3), p(x + 3, z), c, -1);
        world.tri(p(x + 3, z), p(x, z + 3), p(x + 3, z + 3), shade(c, 0.97), -1);
      }
    for (let z = -219; z < 219; z += 2) {
      if (z >= -109 && z < 109) continue;
      let a = river(z),
        b = river(z + 2),
        ya = riverY(z),
        yb = riverY(z + 2);
      water.quad(
        [a - 3.6, ya, z],
        [b - 3.6, yb, z + 2],
        [b + 3.6, yb, z + 2],
        [a + 3.6, ya, z],
        C('397787'),
        0.16,
      );
    }
    // Moon lake, irregular shore, island and reeds.
    for (let i = 0; i < 80; i++) {
      let a = (TAU * i) / 80,
        b = (TAU * (i + 1)) / 80;
      water.tri(
        [lake.x, lake.y, lake.z],
        [lake.x + lake.rx * Math.cos(a), lake.y, lake.z + lake.rz * Math.sin(a)],
        [lake.x + lake.rx * Math.cos(b), lake.y, lake.z + lake.rz * Math.sin(b)],
        C('3c7685'),
        0.16,
      );
    }
    {
      let i0 = world.a.length;
      ell(world, [lake.x + 8, lake.y - 0.5, lake.z - 5], [3.3, 1.35, 2.7], C('485e4b'), 0, 16, 6, 0.12);
      coll.push({
        type: 'cyl',
        x: lake.x + 8,
        z: lake.z - 5,
        r: 2.6,
        b: lake.y - 0.7,
        t: lake.y + 0.7,
        name: 'Mondinsel',
        tops: topTris(world, i0),
      });
    }
    perches.push({ p: [lake.x + 8, lake.y + 1.08, lake.z - 5], name: 'Mondinsel' });
    for (let i = 0; i < 130; i++) {
      let a = R(0, TAU),
        r = R(0.98, 1.12),
        x = lake.x + Math.cos(a) * lake.rx * r,
        z = lake.z + Math.sin(a) * lake.rz * r,
        y = surface(x, z);
      let H = R(0.35, 1.05);
      deco.tri([x - 0.05, y, z], [x + 0.05, y, z], [x + 0.12, y + H, z + 0.04], C('6e7850'));
    }
    // New farm clearing with furrows, two cottages and fences.
    houses.push(house(-132, -78, 6.6, 7.8, 4.7, 0.12), house(-119, -83, 5.4, 6.2, 3.8, -0.25));
    for (let i = 0; i < 18; i++) {
      let x = -150 + i * 1.25;
      for (let z = -66; z < -47; z += 1.3) {
        let y = h(x, z);
        deco.tri(
          [x - 0.16, y + 0.03, z],
          [x + 0.15, y + 0.03, z],
          [x + 0.04, y + 0.55, z + 0.12],
          C('a89a60'),
        );
        deco.tri([x, y + 0.03, z - 0.16], [x, y + 0.03, z + 0.16], [x + 0.08, y + 0.47, z], C('84794b'));
      }
    }
    for (let i = 0; i < 13; i++) {
      let x = -153 + i * 2.5,
        z = -69,
        y = h(x, z);
      box(world, [x, y + 0.6, z], [0.16, 1.2, 0.16], bark);
      if (i < 12)
        for (let k of [0.48, 0.91])
          tube(
            world,
            [
              [x, y + k, z],
              [x + 2.5, h(x + 2.5, z) + k, z],
            ],
            [0.065, 0.065],
            bark,
            5,
            0,
          );
    }
    // Cliff cluster & cascading north river. Terrain and waterfall share the height field.
    for (let side of [-1, 1])
      for (let i = 0; i < 17; i++) {
        let z = -151 + R(-20, 17),
          x = river(z) + side * R(5.5, 14);
        rock(x, z, R(1.7, 4.0));
      }
    for (let i = 0; i < 18; i++) {
      let z = -158 + i * 1.6,
        x = river(z) + R(-2.2, 2.2),
        y = riverY(z) + 0.055;
      water.quad(
        [x - 0.15, y, z],
        [x + 0.15, y, z],
        [x + 0.32, riverY(z + 1.3) + 0.055, z + 1.3],
        [x - 0.12, riverY(z + 1.3) + 0.055, z + 1.3],
        C('94bcc0'),
        0.35,
      );
    }
    // Wooded outskirts, avoid lake, farms, channel and central map.
    for (let i = 0; i < 840; i++) {
      let x = R(-204, 204),
        z = R(-204, 204);
      if (
        Math.max(Math.abs(x), Math.abs(z)) < 99 ||
        Math.abs(x - river(z)) < 8 ||
        Math.hypot((x - lake.x) / lake.rx, (z - lake.z) / lake.rz) < 1.3 ||
        (Math.abs(x + 133) < 24 && Math.abs(z + 66) < 24)
      )
        continue;
      tree(x, z, R(5, 13), rand() < 0.16 ? 1 : 0);
    }
    for (let i = 0; i < 160; i++) {
      let x = R(-200, 200),
        z = R(-200, 200);
      if (
        Math.max(Math.abs(x), Math.abs(z)) < 108 ||
        Math.abs(x - river(z)) < 5 ||
        Math.hypot((x - lake.x) / lake.rx, (z - lake.z) / lake.rz) < 1.08
      )
        continue;
      rock(x, z, R(0.4, 2.1));
    }
    locations.push(
      ['Mondsee', lake.x, lake.z],
      ['Mondklippen', river(-150), -150],
      ['Nordwald', -60, -145],
      ['Altes Ackerland', -132, -70],
      ['Ostwald', 144, 20],
      ['Südwald', -30, 150],
    );
    // Nest: woven twigs, bedding and warm wall niche. Open exit remains unobstructed.
    for (let i = 0; i < 36; i++) {
      let a = (i * TAU) / 36,
        r = 1.65 + R(-0.12, 0.12);
      tube(
        world,
        [
          [nestX + Math.cos(a) * r, nestFloor + 0.035, nestZ + Math.sin(a) * r],
          [nestX + Math.cos(a + 0.35) * r, nestFloor + 0.11, nestZ + Math.sin(a + 0.35) * r],
        ],
        [0.065, 0.045],
        shade(C('a58a61'), R(0.7, 1.1)),
        5,
        0,
      );
    }
    for (let i = 0; i < 32; i++) {
      let a = R(0, TAU),
        r = R(0.2, 1.48),
        x = nestX + Math.cos(a) * r,
        z = nestZ + Math.sin(a) * r;
      world.tri(
        [x, nestFloor + 0.015, z],
        [x + 0.17, nestFloor + 0.025, z + 0.05],
        [x + 0.08, nestFloor + 0.055, z + 0.16],
        C('b6a47b'),
      );
    }
    for (let j = 0; j < 7; j++) {
      let a = 1.05 + j * 0.64;
      let pts = [];
      for (let k = 0; k < 8; k++) {
        let level = k * 1.35,
          r = 4.8 * (1 - (level / 2.05) * 0.047) + 0.11;
        pts.push([
          tx + Math.sin(a + 0.05 * k) * r + (0.12 * level) / 2.05,
          ty + level,
          tz - Math.cos(a + 0.05 * k) * r + (0.09 * level) / 2.05,
        ]);
      }
      tube(
        world,
        pts,
        pts.map((_, k) => 0.15 - 0.01 * k),
        C('524a40'),
        5,
        0,
      );
    }
    return {
      world,
      deco,
      sky,
      water,
      coll,
      perches,
      locations,
      river,
      riverY,
      lake,
      surface,
      h,
      houses,
      wheelMesh,
      wy2,
      tx,
      tz,
      ty,
      trunkR,
      home,
      nestFloor,
      nestX,
      nestZ,
      walkBranches,
    };
  }
  /* eslint-enable no-shadow */
  /*@MARK ww:world0*/ const worldData = createWorld(); /*@MARK ww:world1 seed*/
  const {
    world,
    deco,
    sky,
    water,
    coll,
    perches,
    locations,
    river,
    riverY,
    lake,
    surface,
    h,
    houses,
    wheelMesh,
    wy2,
    tx,
    tz,
    ty,
    trunkR,
    home,
    nestFloor,
    nestX,
    nestZ,
    walkBranches,
  } = worldData;
