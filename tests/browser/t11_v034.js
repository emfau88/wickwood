// V0.3.4 acceptance tests: items on obstacles, perch landing on the intended spot, save repair,
// no skim landings on rocks/island, takeoff from the new surfaces. Deterministic 60 Hz like t3/t4.
const { launch, open, freezeTime } = require('../lib');
freezeTime(); // Fundament: no real-time frames between page load and test, see tests/lib.js
const fs = require('fs');
const PRE = () => {
  const body = p => [[0, .06, 0], [0, .35, 0], [.22, .35, 0], [-.22, .35, 0], [0, .35, .22], [0, .35, -.22]].some(o => window.__ww.inside([p[0] + o[0], p[1] + o[1], p[2] + o[2]])); // item body (r .22) touching geometry
  const w = window.__ww, F = w.flight, L = w.Living, DT = 1 / 60, OFF = w.CONFIG.walking.offset;
  const set = (x, y, flap) => { w.input.touch.x = x; w.input.touch.y = y; w.input.touch.flap = flap; };
  const fly = (pos, yaw, speed) => { Object.assign(F, { pos: pos.slice(), yaw, pitch: 0, bank: 0, speed, perched: false, landTarget: null, collisionCool: 0, contactTime: 0, autoLand: false, takeoffGrace: 0, walkVelocity: 0, stuckTime: 0, waitForDownRelease: false, assistCool: 0 }); w.camera.cam = null; w.camera.distance = null; };
  const perch = (x, z, maxY = 999, yaw = 0) => { const s = w.walkSupport(x, z, maxY); Object.assign(F, { pos: [x, s.y + OFF, z], perched: true, speed: 0, walkVelocity: 0, walkSurface: s.name, yaw, pitch: 0, bank: 0, landTarget: null, autoLand: false, takeoffGrace: 0 }); return s; };
  const yawTo = (from, to) => Math.atan2(to[0] - from[0], -(to[2] - from[2]));
  const item = id => L.state.items.find(a => a.id === id);
  const step = inp => { set(...inp); w.move(DT); w.anim.fold = F.perched ? Math.min(1, w.anim.fold + DT * 5) : Math.max(0, w.anim.fold - DT * 5); L.update(DT); w.updateCamera(DT); };
  // all flying positions around an item from which GREIFEN would pick it
  const reach = id => { const it = item(id); let ok = 0, tried = 0;
    for (let k = 0; k < 12; k++) for (const hh of [0.6, 1.2, 2.0, 3.0]) for (const rr of [0, 0.6, 1.2, 2.2]) { const a = k / 12 * 6.283, p = [it.pos[0] + Math.cos(a) * rr, it.pos[1] + hh, it.pos[2] + Math.sin(a) * rr]; if (w.solid(p)) continue; tried++; Object.assign(F, { pos: p, perched: false, yaw: Math.atan2(it.pos[0] - p[0], -(it.pos[2] - p[2])) }); L.update(DT); if (L.state.nearest === id) { ok++; if (!reach.first) reach.first = p.slice(); } }
    return { ok, tried }; };
  window.__t = { w, F, L, DT, OFF, set, fly, perch, yawTo, item, step, reach , body};
};
(async () => {
  const browser = await launch();
  const out = {};
  const { page, errors } = await open(browser, {});
  await page.click('#start'); await page.evaluate(PRE);

  // ---------- A. items dropped onto obstacles: must rest on top or beside, never inside, and stay grabbable ----------
  out.items = await page.evaluate(() => {
    const { w, F, L, DT, perch, item, reach, body } = window.__t; w.runtime.active = true;
    const hold = id => { const it = item(id); reach.first = null; const r = reach(id); if (!reach.first) return false; Object.assign(F, { pos: reach.first, perched: false }); L.update(DT); if (L.state.nearest !== id) return false; L.interact(); return L.state.held === id; };
    const cyl = w.coll.filter(o => o.type === 'cyl'), tops = cyl.filter(o => o.tops), trees = cyl.filter(o => !o.tops).filter((o, i) => i % 8 === 0), houses = w.coll.filter(o => o.type === 'house');
    const targets = [];
    for (const o of tops) for (const [fx, fz] of [[0, 0], [0.55, 0], [0, -0.55]]) targets.push({ kind: o.name, x: o.x + fx * o.r + (o.lean ? o.lean * (o.t - o.b) : 0), z: o.z + fz * o.r, top: o.t });
    for (const o of trees) targets.push({ kind: 'Baum', x: o.x, z: o.z, top: o.t }), targets.push({ kind: 'Baum', x: o.x + o.r * 0.9, z: o.z, top: o.t });
    for (const o of houses) for (const f of [0, 0.6]) targets.push({ kind: 'Haus', x: o.x + Math.cos(o.angle) * o.w * f, z: o.z - Math.sin(o.angle) * o.w * f, top: o.y + o.H + o.roofH });
    const ids = ['coin', 'gem2', 'feather', 'gem', 'key']; let id = ids.shift(); let held = hold(id);
    const rows = []; let colliders = new Set();
    for (const tg of targets) {
      if (!held) { id = ids.shift(); if (!id) break; held = hold(id); if (!held) continue; }
      const drop = [tg.x, tg.top + 2.4, tg.z]; if (w.solid(drop)) continue;
      Object.assign(F, { pos: drop, perched: false }); L.interact(); // release
      for (let i = 0; i < 240 && item(id).fall; i++) L.update(DT);
      const it = item(id), p = it.pos, inside = body(p), sup = w.walkSupport(p[0], p[2], p[1] + 0.05, true);
      const r = reach(id); colliders.add(tg.x.toFixed(2) + ',' + tg.z.toFixed(2));
      rows.push({ kind: tg.kind, restedOn: sup ? sup.name : 'none', moved: +Math.hypot(p[0] - tg.x, p[2] - tg.z).toFixed(2), inside, reachable: r.ok > 0, still: !it.fall });
      held = r.ok > 0 ? hold(id) : false;
    }
    const by = {}; for (const r of rows) { const b = by[r.kind] = by[r.kind] || { drops: 0, inside: 0, unreachable: 0, restedOn: {} }; b.drops++; if (r.inside) b.inside++; if (!r.reachable) b.unreachable++; b.restedOn[r.restedOn] = (b.restedOn[r.restedOn] || 0) + 1; }
    w.runtime.active = false;
    return { drops: rows.length, distinctSpots: colliders.size, inside: rows.filter(r => r.inside).length, unreachable: rows.filter(r => !r.reachable).length, by, fails: rows.filter(r => r.inside || !r.reachable).slice(0, 10) };
  });

  // ---------- B. manual landing (Landen/E) towards every perch from 4 sides ----------
  out.perchLanding = await page.evaluate(() => {
    const { w, F, DT, fly, yawTo, step } = window.__t; const rows = [];
    // Start 4 m from the perch (closer than its neighbours), 1.5 m above it, from 4 sides.
    // honored: the owl ends up exactly where the game announced ("Anflug: …"); atPerch: on that perch.
    for (const q of w.perches) for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, start = [q.p[0] + Math.sin(a) * 4, q.p[1] + 1.5, q.p[2] - Math.cos(a) * 4];
      start[1] = Math.max(start[1], w.physicalSurface(start[0], start[2]) + 1.2); if (w.solid(start)) continue;
      fly(start, yawTo(start, q.p), 6); w.runtime.active = true; w.landing(); const tgt = F.landTarget ? { name: F.landTarget.name, p: F.landTarget.p.slice() } : null; w.runtime.active = false;
      let stuck = 0, stuckMax = 0, prev = F.pos.slice();
      for (let i = 0; i < 600 && !F.perched; i++) { step([0, 0, 0]); const d = Math.hypot(...F.pos.map((v, j) => v - prev[j])); if (!F.perched && d < F.speed * DT * 0.25) { stuck += DT; stuckMax = Math.max(stuckMax, stuck); } else stuck = 0; prev = F.pos.slice(); }
      const honored = !!tgt && F.perched && Math.hypot(...F.pos.map((v, j) => v - tgt.p[j])) < 0.3;
      const atPerch = F.perched && Math.hypot(F.pos[0] - q.p[0], F.pos[2] - q.p[2]) < 1.2 && Math.abs(F.pos[1] - q.p[1]) < 1.0;
      rows.push({ perch: q.name, side: k, chosen: tgt ? tgt.name : null, landed: F.perched, honored, atPerch, surface: F.perched ? F.walkSurface : null, stuckMax: +stuckMax.toFixed(2) });
    }
    const by = {}; for (const r of rows) { const b = by[r.perch] = by[r.perch] || { n: 0, atPerch: 0, honored: 0, noTarget: 0, stuck03: 0, chosen: {} }; b.n++; if (r.atPerch) b.atPerch++; if (r.honored) b.honored++; if (!r.chosen) b.noTarget++; if (r.stuckMax > 0.3) b.stuck03++; b.chosen[r.chosen] = (b.chosen[r.chosen] || 0) + 1; }
    return { by, fails: rows.filter(r => !r.honored || r.stuckMax > 0.3) };
  });

  // ---------- C. no skim landings: neutral and boost low passes over every big rock and the moon island ----------
  out.skim = await page.evaluate(() => {
    const { w, F, DT, fly, step } = window.__t; let n = 0, landed = 0, onWhat = {}, stuck = 0;
    const tops = w.coll.filter(o => o.tops && (o.r > 0.9 || o.name !== 'Fels'));
    for (const o of tops) for (let k = 0; k < 4; k++) for (const boost of [0, 1]) {
      const a = k * Math.PI / 2, start = [o.x - Math.sin(a) * 8, o.t + 0.55, o.z + Math.cos(a) * 8]; start[1] = Math.max(start[1], w.physicalSurface(start[0], start[2]) + 0.6); if (w.solid(start)) continue;
      fly(start, a, boost ? 17 : 9.5); n++; let st = 0;
      for (let i = 0; i < 150; i++) { const p0 = F.pos.slice(); step([0, 0, boost]); if (F.perched) { landed++; onWhat[F.walkSurface] = (onWhat[F.walkSurface] || 0) + 1; break; } if (Math.hypot(...F.pos.map((v, j) => v - p0[j])) < F.speed * DT * 0.25) st += DT; }
      if (st > 0.3) stuck++;
    }
    return { passes: n, landed, onWhat, stuck03: stuck };
  });

  // ---------- D. deliberate landing (stick down) on rocks and island, then take off again ----------
  out.deliberate = await page.evaluate(() => {
    const { w, F, DT, fly, perch, step } = window.__t; const res = { downLanding: { n: 0, onTop: 0 }, takeoff: { n: 0, ok: 0 } };
    const tops = w.coll.filter(o => o.tops && o.r > 1.2);
    for (const o of tops.slice(0, 40)) {
      const start = [o.x, o.t + 2.2, o.z + 5]; if (w.solid(start)) continue; fly(start, 0, 6); res.downLanding.n++;
      for (let i = 0; i < 360 && !F.perched; i++) step([0, -0.6, 0]); // from 2.2 m above, 5 m before the rock
      if (F.perched && F.walkSurface === o.name) res.downLanding.onTop++;
    }
    for (const o of w.coll.filter(o => o.tops)) {
      const c = o.tops.center, s = w.walkSupport(c[0], c[2], c[1] + 0.5); if (!s || s.name !== o.name || w.walkBlocked([c[0], s.y + w.CONFIG.walking.offset, c[2]])) continue; // only spots the game lets you land on
      perch(c[0], c[2], c[1] + 0.5); res.takeoff.n++; const y0 = F.pos[1];
      for (let i = 0; i < 90; i++) step([0, 0, 1]); for (let i = 0; i < 30; i++) step([0, 0, 0]);
      if (!F.perched && F.pos[1] > y0 + 1.5) res.takeoff.ok++; else (res.takeoff.fails = res.takeoff.fails || []).push({ name: o.name, at: c.map(v => +v.toFixed(2)), end: F.pos.map(v => +v.toFixed(2)), perched: F.perched, rise: +(F.pos[1] - y0).toFixed(2) });
    }
    return res;
  });
  out.errors = errors;
  await page.context().close();

  // ---------- E. old save with items inside a pillar and a rock (positions from the V0.3.2 audit) ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto(require('../lib').fileUrl('inst.html')); await pg.waitForFunction(() => window.__ww);
    // the game saves on pagehide; detach that first so the prepared old save survives the reload
    await pg.evaluate(() => removeEventListener('pagehide', window.__ww.Living.save));
    await pg.evaluate(() => localStorage.setItem('wickwood.living.v1', JSON.stringify({ version: 1, items: [{ id: 'coin', p: [-41.09, -0.22, -37], stored: false, returned: false }, { id: 'gem2', p: [-10.07, 0.27, -62.14], stored: false, returned: false }], foxCount: 0, returned: 0 })));
    await pg.reload(); await pg.waitForFunction(() => window.__ww); await pg.click('#start'); await pg.evaluate(PRE);
    out.saveRepair = await pg.evaluate(() => { const { w, L, DT, item, reach, body } = window.__t; w.runtime.active = false; for (let i = 0; i < 60; i++) L.update(DT);
      return ['coin', 'gem2'].map(id => { const it = item(id), p = it.pos; return { id, pos: p.map(v => +v.toFixed(2)), inside: body(p), reachableFrom: reach(id).ok }; }); });
    out.saveRepairErrors = errs; await ctx.close();
  }
  await browser.close();
  fs.writeFileSync('res_v034.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
