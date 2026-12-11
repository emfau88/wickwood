// Deterministic movement/collision/landing tests. Calls the game's own move()/updateCamera() at fixed 60 Hz.
const { launch, open } = require('./lib');
const fs = require('fs');
(async () => {
  const browser = await launch();
  const { page, errors } = await open(browser, {});
  await page.click('#start');
  const res = await page.evaluate(() => {
    const w = window.__ww, F = w.flight, DT = 1 / 60, OFF = w.CONFIG.walking.offset;
    w.runtime.active = false; w.anim.fold = 0;
    const set = (x, y, flap) => { w.input.touch.x = x; w.input.touch.y = y; w.input.touch.flap = flap; };
    const fly = (pos, yaw, speed) => { Object.assign(F, { pos: pos.slice(), yaw, pitch: 0, bank: 0, speed, perched: false, landTarget: null, collisionCool: 0, contactTime: 0, autoLand: false, takeoffGrace: 0, walkVelocity: 0, stuckTime: 0, waitForDownRelease: false }); w.camera.cam = null; w.camera.distance = null; w.camera.orbit = 0; w.camera.elevation = 0; w.camera.drag = false; };
    const yawTo = (from, to) => Math.atan2(to[0] - from[0], -(to[2] - from[2]));
    const surf = (x, z) => w.physicalSurface(x, z);
    // run a scenario; returns metrics
    function run(sec, inp, opts = {}) {
      let n = Math.round(sec / DT), stuck = 0, stuckMax = 0, pen = 0, pops = 0, maxPop = 0, minGap = 99, landedAt = null, prevCam = null, prevPos = F.pos.slice(), path = [];
      for (let i = 0; i < n; i++) {
        const t = i * DT; const s = typeof inp === 'function' ? inp(t) : inp; set(s[0], s[1], s[2]);
        w.move(DT);
        w.anim.fold = F.perched ? Math.min(1, w.anim.fold + DT * 5) : Math.max(0, w.anim.fold - DT * 5);
        w.updateCamera(DT);
        const p = F.pos, d = Math.hypot(p[0] - prevPos[0], p[1] - prevPos[1], p[2] - prevPos[2]);
        if (!F.perched && d < F.speed * DT * 0.25) { stuck += DT; stuckMax = Math.max(stuckMax, stuck); } else stuck = 0;
        if (w.solid(p, 0.0)) pen++;
        if (!F.perched) minGap = Math.min(minGap, p[1] - surf(p[0], p[2]));
        if (F.perched && landedAt === null) landedAt = t;
        if (prevCam) { const cd = Math.hypot(...w.camera.cam.map((v, k) => v - prevCam[k])); if (cd > Math.max(0.35, d * 2.5)) { pops++; } maxPop = Math.max(maxPop, cd - d); }
        prevCam = w.camera.cam.slice(); prevPos = p.slice();
        if (opts.trace && i % 6 === 0) path.push(p.map(v => +v.toFixed(2)));
      }
      return { stuckMax: +stuckMax.toFixed(2), pen, pops, maxCamExcess: +maxPop.toFixed(2), minGap: +minGap.toFixed(2), landedAt: landedAt === null ? null : +landedAt.toFixed(2), perched: F.perched, surface: F.walkSurface, end: F.pos.map(v => +v.toFixed(2)), path };
    }
    const out = {};
    const dirs = n => Array.from({ length: n }, (_, i) => i * 2 * Math.PI / n);

    // ---------- A: rocks ----------
    const rocks = w.coll.filter(o => o.rock && Math.max(Math.abs(o.x), Math.abs(o.z)) < 105 && o.r >= 0.8).slice(0, 24);
    const A = [];
    for (const o of rocks) for (const a of dirs(8)) for (const hgt of [0.62, 0.95, 1.25]) for (const boost of [0, 1]) {
      const base = surf(o.x, o.z); if (base + hgt > o.t + 0.15) continue;
      const start = [o.x - Math.sin(a) * 6, 0, o.z + Math.cos(a) * 6]; start[1] = Math.max(base + hgt, surf(start[0], start[2]) + 0.53);
      if (w.solid(start)) { out.skipA = (out.skipA||0)+1; continue; }
      fly(start, yawTo(start, [o.x, 0, o.z]), boost ? 17 : 9.5);
      const r = run(2.5, [0, 0, boost]);
      const along = (F.pos[0] - o.x) * Math.sin(a) - (F.pos[2] - o.z) * Math.cos(a);
      A.push({ r: +o.r.toFixed(2), h: hgt, boost, passed: along > o.r + 0.5, landed: r.perched, stuck: r.stuckMax, pen: r.pen, pops: r.pops, cam: r.maxCamExcess });
    }
    out.rocks = A;

    // ---------- B: tree trunks ----------
    const trees = w.coll.filter(o => o.type === 'cyl' && !o.rock && o.r > 0.3 && Math.max(Math.abs(o.x), Math.abs(o.z)) < 100).slice(0, 20);
    const B = [];
    for (const o of trees) for (const a of dirs(8)) for (const hgt of [1.4, 3.5]) for (const boost of [0, 1]) {
      const start = [o.x - Math.sin(a) * 7, 0, o.z + Math.cos(a) * 7]; start[1] = Math.max(o.b + hgt, surf(start[0], start[2]) + 0.9);
      if (start[1] > o.t) continue; if (w.solid(start)) { out.skipB = (out.skipB||0)+1; continue; }
      fly(start, yawTo(start, [o.x, 0, o.z]), boost ? 17 : 9.5);
      const r = run(2.5, [0, 0, boost]);
      const along = (F.pos[0] - o.x) * Math.sin(a) - (F.pos[2] - o.z) * Math.cos(a);
      B.push({ r: +o.r.toFixed(2), h: hgt, boost, passed: along > o.r + 0.5, landed: r.perched, stuck: r.stuckMax, pen: r.pen, pops: r.pops, cam: r.maxCamExcess });
    }
    out.trees = B;

    // ---------- C: houses (walls, at several heights, 8 directions) ----------
    const C = [];
    for (const o of w.coll.filter(o => o.type === 'house')) for (const a of dirs(8)) for (const hgt of [1.5, 3.0, o.H + o.roofH * 0.5]) for (const boost of [0, 1]) for (const sy of [0, -0.3]) {
      const start = [o.x - Math.sin(a) * 10, 0, o.z + Math.cos(a) * 10]; start[1] = Math.max(o.y + hgt, surf(start[0], start[2]) + 0.9);
      if (w.solid(start)) { out.skipC = (out.skipC||0)+1; continue; }
      fly(start, yawTo(start, [o.x, 0, o.z]), boost ? 17 : 9.5);
      const r = run(3.0, [0, sy, boost]);
      const along = (F.pos[0] - o.x) * Math.sin(a) - (F.pos[2] - o.z) * Math.cos(a);
      C.push({ h: +hgt.toFixed(1), boost, sy, passed: along > 0, landed: r.perched, surf: r.surface, stuck: r.stuckMax, pen: r.pen, pops: r.pops, cam: r.maxCamExcess });
    }
    out.houses = C;

    // ---------- D: ancient tree trunk ----------
    const Dt = [];
    for (const a of dirs(16)) for (const hgt of [3, 8, 14, 19]) {
      const start = [w.tx - Math.sin(a) * 14, w.ty + hgt, w.tz + Math.cos(a) * 14];
      fly(start, yawTo(start, [w.tx, 0, w.tz]), 9.5);
      const r = run(3.0, [0, 0, 0]);
      Dt.push({ a: +a.toFixed(2), h: hgt, landed: r.perched, surf: r.surface, stuck: r.stuckMax, pen: r.pen, pops: r.pops, cam: r.maxCamExcess, end: r.end });
    }
    out.bigtree = Dt;

    // ---------- E: landing & low flight over open meadows ----------
    // pick open meadow spots: dry, no collider within 4 units, slope moderate
    const spots = []; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    while (spots.length < 60) {
      const x = -95 + rnd() * 190, z = -95 + rnd() * 190;
      if (Math.abs(surf(x, z) - w.terrainHeight(x, z)) > 0.01) continue;
      let clear = true; for (let k = 0; k < 16 && clear; k++) { const aa = k / 16 * 6.283; for (const rr of [0, 2, 4, 7]) { const px = x + Math.cos(aa) * rr, pz = z + Math.sin(aa) * rr; if (w.solid([px, surf(px, pz) + 0.6, pz], 0.3) || w.solid([px, surf(px, pz) + 2, pz], 0.3)) clear = false; } }
      if (clear) spots.push([x, z]);
    }
    const E = {};
    const scen = { descend_neutral_after: t => t < 0.6 ? [0, -0.6, 0] : [0, 0, 0], hold_down_half: [0, -0.5, 0], hold_down_full: [0, -1, 0], skim_boost: t => [0, t < 0.6 ? -0.6 : -0.15, 1], skim_cruise_slight_down: t => [0, t < 0.6 ? -0.6 : -0.15, 0], level_neutral: [0, 0, 0], descend_then_up: t => t < 0.6 ? [0, -0.6, 0] : [0, 0.3, 0] };
    for (const [name, inp] of Object.entries(scen)) {
      const rows = [];
      for (const [x, z] of spots) {
        const yaw = rnd() * 6.283, start = [x - Math.sin(yaw) * 2, surf(x, z) + 3.2, z + Math.cos(yaw) * 2];
        fly(start, yaw, 9.5);
        const r = run(4, inp);
        let sink = null; if (r.perched) { const s = w.walkSupport(F.pos[0], F.pos[2], F.pos[1]); sink = s ? +(F.pos[1] - OFF - s.y).toFixed(3) : 'nosupport'; }
        rows.push({ landed: r.perched, t: r.landedAt, surf: r.surface, minGap: r.minGap, sink, pops: r.pops });
      }
      const L = rows.filter(r => r.landed);
      E[name] = { n: rows.length, landed: L.length, meanT: L.length ? +(L.reduce((s, r) => s + r.t, 0) / L.length).toFixed(2) : null, maxT: L.length ? Math.max(...L.map(r => r.t)) : null, sinkErr: L.filter(r => r.sink !== 0 && Math.abs(r.sink) > 0.005).length, minGap: Math.min(...rows.map(r => r.minGap)), pops: rows.reduce((s, r) => s + r.pops, 0) };
    }
    out.landing = E; out.spots = spots.length;

    // ---------- F: roof & branch & nest landings ----------
    const G = [];
    for (const o of w.coll.filter(o => o.type === 'house')) for (const a of dirs(4)) {
      const ridge = [o.x, o.y + o.H + o.roofH, o.z];
      const start = [o.x - Math.sin(a) * 6, ridge[1] + 2.5, o.z + Math.cos(a) * 6];
      fly(start, yawTo(start, ridge), 9.5);
      const r = run(4, t => t < 0.5 ? [0, -0.55, 0] : [0, -0.25, 0]);
      G.push({ type: 'roof', landed: r.perched, surf: r.surface, t: r.landedAt, stuck: r.stuckMax, pen: r.pen });
    }
    for (const b of w.walkBranches) for (const a of dirs(4)) {
      const mid = [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2, (b.a[2] + b.b[2]) / 2];
      const start = [mid[0] - Math.sin(a) * 5, mid[1] + 2.2, mid[2] + Math.cos(a) * 5];
      fly(start, yawTo(start, mid), 9.5);
      const r = run(4, t => t < 0.5 ? [0, -0.55, 0] : [0, -0.25, 0]);
      G.push({ type: 'branch', landed: r.perched, surf: r.surface, t: r.landedAt, stuck: r.stuckMax, pen: r.pen });
    }
    // manual landing button (E) towards perches from 10 units
    for (const p of w.perches) {
      const start = [p.p[0] + 7, p.p[1] + 3, p.p[2] + 7];
      if (w.solid(start)) continue;
      fly(start, yawTo(start, p.p), 9.5); w.runtime.active = true; w.landing(); w.runtime.active = false;
      const r = run(5, [0, 0, 0]);
      G.push({ type: 'manual:' + p.name, landed: r.perched, surf: r.surface, t: r.landedAt, stuck: r.stuckMax, pen: r.pen });
    }
    out.perchLanding = G;

    // ---------- H: walking: no unwanted takeoff, no sinking, no wandering off edges ----------
    const H = [];
    const walkStarts = [['meadow', ...spots.slice(0, 15).map(s => [s[0], s[1]])], ['roof', ...w.coll.filter(o => o.type === 'house').map(o => [o.x + 0.3, o.z])], ['branch', ...w.walkBranches.map(b => [(b.a[0] + b.b[0]) / 2, (b.a[2] + b.b[2]) / 2])], ['nest', [w.nestX, w.nestZ]]];
    for (const [kind, ...pts] of walkStarts) for (const [x, z] of pts) {
      const s = w.walkSupport(x, z, kind === 'meadow' ? surf(x, z) + 0.1 : 999); if (!s) { H.push({ kind, err: 'nosupport' }); continue; }
      Object.assign(F, { pos: [x, s.y + OFF, z], perched: true, speed: 0, walkVelocity: 0, walkSurface: s.name, takeoffGrace: 0, waitForDownRelease: false, yaw: 0 });
      let took = 0, sinkMax = 0, floatMax = 0, moved = 0, prev = F.pos.slice(), surfaces = new Set();
      for (let i = 0; i < 600; i++) { const t = i * DT; set(Math.sin(t * 1.3) * 0.9, Math.cos(t * 0.7), 0); w.move(DT); if (!F.perched) { took++; break; }
        const sp = w.walkSupport(F.pos[0], F.pos[2], F.pos[1] - OFF + 0.01); if (sp) { const e = F.pos[1] - OFF - sp.y; sinkMax = Math.min(sinkMax, e); floatMax = Math.max(floatMax, e); }
        moved += Math.hypot(F.pos[0] - prev[0], F.pos[2] - prev[2]); prev = F.pos.slice(); surfaces.add(F.walkSurface); }
      H.push({ kind, tookOff: took > 0, sink: +sinkMax.toFixed(3), float: +floatMax.toFixed(3), moved: +moved.toFixed(1), surfaces: [...surfaces].join('/') });
    }
    out.walking = H;
    // ---------- I: takeoff from each surface ----------
    const I = [];
    for (const [kind, x, z] of [['meadow', ...spots[0]], ['roof', w.coll.find(o => o.type === 'house').x, w.coll.find(o => o.type === 'house').z], ['nest', w.nestX, w.nestZ], ['hollow', w.tx + 1, w.tz]]) {
      const s = w.walkSupport(x, z, kind === 'hollow' ? w.ty + 1 : 999);
      Object.assign(F, { pos: [x, s.y + OFF, z], perched: true, speed: 0, walkSurface: s.name, yaw: kind === 'nest' || kind === 'hollow' ? 0 : 1 });
      const r = run(2.0, [0, 0, 1]);
      I.push({ kind, airborne: !F.perched, gain: +(F.pos[1] - (s.y + OFF)).toFixed(2), stuck: r.stuckMax, pen: r.pen, relanded: r.landedAt !== null && r.landedAt > 0.05 });
    }
    out.takeoff = I;
    return out;
  });
  fs.writeFileSync('res_move.json', JSON.stringify(res, null, 1));
  // summaries
  const sum = (arr, label) => { const n = arr.length; const c = f => arr.filter(f).length; console.log(label, { n, passed: c(r => r.passed), landed: c(r => r.landed), stuck_gt_0_3s: c(r => r.stuck > 0.3), stuck_gt_1s: c(r => r.stuck > 1), maxStuck: Math.max(...arr.map(r => r.stuck)), penetrations: c(r => r.pen > 0), camPops: arr.reduce((s, r) => s + r.pops, 0), runsWithPops: c(r => r.pops > 0), maxCamExcess: Math.max(...arr.map(r => r.cam)) }); };
  sum(res.rocks, 'ROCKS'); sum(res.trees, 'TREES'); sum(res.houses, 'HOUSES'); sum(res.bigtree, 'ANCIENT TREE');
  console.log('LANDING spots', res.spots); console.table(res.landing);
  const pl = res.perchLanding; const grp = {}; for (const r of pl) { const k = r.type.startsWith('manual') ? 'manual' : r.type; grp[k] = grp[k] || { n: 0, landed: 0, stuck: 0, pen: 0, surfaces: {} }; grp[k].n++; if (r.landed) grp[k].landed++; if (r.stuck > 0.3) grp[k].stuck++; if (r.pen) grp[k].pen++; grp[k].surfaces[r.surf] = (grp[k].surfaces[r.surf] || 0) + 1; }
  console.log('PERCH LANDING', JSON.stringify(grp)); console.log('MANUAL FAILS', pl.filter(r => r.type.startsWith('manual') && !r.landed).map(r => r.type));
  console.log('WALKING'); console.table(res.walking);
  console.log('TAKEOFF', JSON.stringify(res.takeoff));
  console.log('HOUSE stuck cases', JSON.stringify(res.houses.filter(r => r.stuck > 0.3).slice(0, 12)));
  console.log('BIGTREE', JSON.stringify(res.bigtree.filter(r => r.stuck > 0.3 || r.pen || r.pops)));
  console.log('skipped starts inside colliders', res.skipA, res.skipB, res.skipC);
  console.log('errors', errors);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
