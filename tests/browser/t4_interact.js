// Interaction, nest approach, camera-on-route and persistence tests.
// Fundament: runs with a frozen browser clock, so no real-time frame moves the animals between page load and the
// test (the original audit/tests/t4_interact.js depended on that timing in its fox/mouse and grab numbers).
const { launch, open, sleep, freezeTime } = require('../lib');
freezeTime();
const fs = require('fs');
const PRE = () => {
  const w = window.__ww, F = w.flight, L = w.Living, DT = 1 / 60, OFF = w.CONFIG.walking.offset;
  const set = (x, y, flap) => { w.input.touch.x = x; w.input.touch.y = y; w.input.touch.flap = flap; };
  const fly = (pos, yaw, speed) => { Object.assign(F, { pos: pos.slice(), yaw, pitch: 0, bank: 0, speed, perched: false, landTarget: null, collisionCool: 0, contactTime: 0, autoLand: false, takeoffGrace: 0, walkVelocity: 0, stuckTime: 0, waitForDownRelease: false }); w.camera.cam = null; w.camera.distance = null; w.camera.orbit = 0; w.camera.elevation = 0; w.camera.drag = false; };
  const perch = (x, z, maxY = 999, yaw = 0) => { const s = w.walkSupport(x, z, maxY); Object.assign(F, { pos: [x, s.y + OFF, z], perched: true, speed: 0, walkVelocity: 0, walkSurface: s.name, yaw, pitch: 0, bank: 0, landTarget: null, autoLand: false, takeoffGrace: 0 }); return s; };
  const yawTo = (from, to) => Math.atan2(to[0] - from[0], -(to[2] - from[2]));
  const surf = (x, z) => w.physicalSurface(x, z);
  const item = id => L.state.items.find(a => a.id === id);
  const agent = id => L.state.agents.find(a => a.id === id);
  const stepAll = (inp) => { set(...inp); w.move(DT); w.anim.fold = F.perched ? Math.min(1, w.anim.fold + DT * 5) : Math.max(0, w.anim.fold - DT * 5); L.update(DT); w.updateCamera(DT); };
  window.__t = { w, F, L, DT, OFF, set, fly, perch, yawTo, surf, item, agent, stepAll };
};
(async () => {
  const browser = await launch();
  const out = {};
  // ---------------- 1. grab windows in flight ----------------
  {
    const { page } = await open(browser, {});
    await page.click('#start'); await page.evaluate(PRE);
    out.grab = await page.evaluate(() => {
      const { w, F, L, DT, fly, yawTo, surf, item, stepAll } = window.__t; w.runtime.active = false;
      const rows = [];
      for (const it0 of L.state.items) {
        for (let k = 0; k < 8; k++) for (const hgt of [0.8, 1.6, 2.6]) for (const lat of [0, 1.2, 2.4]) for (const boost of [0, 1]) {
          const it = item(it0.id), a = k / 8 * 6.283, side = [Math.cos(a), 0, Math.sin(a)];
          const start = [it.pos[0] - Math.sin(a) * 12 + side[0] * lat, 0, it.pos[2] + Math.cos(a) * 12 + side[2] * lat];
          start[1] = Math.max(it.pos[1] + hgt, surf(start[0], start[2]) + 0.6);
          if (w.solid(start)) continue;
          const aim = [it.pos[0] + side[0] * lat, 0, it.pos[2] + side[2] * lat];
          fly(start, yawTo(start, aim), boost ? 17 : 9.5);
          let win = 0, best = 0, first = null;
          for (let i = 0; i < 150; i++) { stepAll([0, 0, boost]); if (L.state.nearest === it.id) { win += DT; best = Math.max(best, win); if (first === null) first = i * DT; } else win = 0; if (F.perched) break; }
          rows.push({ id: it.id, hgt, lat, boost, win: +best.toFixed(3), landed: F.perched });
        }
      }
      const agg = {}; for (const r of rows) { const key = `h${r.hgt}_lat${r.lat}_${r.boost ? 'boost' : 'cruise'}`; agg[key] = agg[key] || { n: 0, grabbable: 0, sumWin: 0 }; agg[key].n++; if (r.win > 0) { agg[key].grabbable++; agg[key].sumWin += r.win; } }
      for (const k in agg) { agg[k].meanWindow_s = agg[k].grabbable ? +(agg[k].sumWin / agg[k].grabbable).toFixed(2) : 0; delete agg[k].sumWin; }
      return { agg, landedDuring: rows.filter(r => r.landed).length, n: rows.length };
    });
    // fox & mouse windows (moving targets). Fox moves along its route; we chase from behind at low altitude.
    out.foxMouse = await page.evaluate(() => {
      const { w, F, L, DT, fly, yawTo, surf, agent, stepAll } = window.__t;
      const res = { fox: [], mouse: [] };
      for (const [type, ids] of [['fox', ['fox', 'fox2']], ['mouse', ['mouse0', 'mouse3', 'mouse8']]]) for (const id of ids) for (const hgt of [0.7, 1.1, 1.5]) for (let k = 0; k < 6; k++) {
        const ag = agent(id), a = k / 6 * 6.283; const start = [ag.pos[0] - Math.sin(a) * 9, 0, ag.pos[2] + Math.cos(a) * 9]; start[1] = Math.max(ag.pos[1] + hgt, surf(start[0], start[2]) + 0.55);
        if (w.solid(start)) continue;
        fly(start, yawTo(start, ag.pos), 9.5);
        let win = 0, best = 0, struck = false;
        for (let i = 0; i < 120; i++) { const cur = agent(id).pos; const err = Math.atan2(Math.sin(yawTo(F.pos, cur) - F.yaw), Math.cos(yawTo(F.pos, cur) - F.yaw)); stepAll([Math.max(-1, Math.min(1, err * 2)), 0, 0]); if (L.state.nearest === id) { win += DT; best = Math.max(best, win); } else win = 0; if (F.perched) break; }
        res[type].push({ id, hgt, win: +best.toFixed(2), landed: F.perched });
      }
      const s = arr => ({ n: arr.length, grabbable: arr.filter(r => r.win > 0).length, meanWin: +(arr.filter(r => r.win > 0).reduce((q, r) => q + r.win, 0) / Math.max(1, arr.filter(r => r.win > 0).length)).toFixed(2), byHeight: [0.7, 1.1, 1.5].map(h => arr.filter(r => r.hgt === h && r.win > 0).length + '/' + arr.filter(r => r.hgt === h).length).join(' ') });
      return { fox: s(res.fox), mouse: s(res.mouse) };
    });
    await page.context().close();
  }
  // ---------------- 2. nest approach & ancient tree ----------------
  {
    const { page } = await open(browser, {});
    await page.click('#start'); await page.evaluate(PRE);
    out.nest = await page.evaluate(() => {
      const { w, F, DT, fly, yawTo, stepAll } = window.__t; w.runtime.active = false;
      const home = w.home, rows = [];
      for (const off of [-0.5, -0.25, 0, 0.25, 0.5]) for (const dh of [0.4, 1.0, 1.8]) for (const [mode, inp] of [['neutral', [0, 0, 0]], ['down0.3', [0, -0.3, 0]], ['down0.6', [0, -0.6, 0]], ['manualE', [0, 0, 0]]]) {
        const a = Math.PI + off; // approach from -z (portal side)
        const start = [home[0] - Math.sin(a) * 14, home[1] + dh, home[2] + Math.cos(a) * 14];
        if (w.solid(start)) continue;
        fly(start, yawTo(start, home), 9.5);
        if (mode === 'manualE') { w.runtime.active = true; w.landing(); w.runtime.active = false; }
        let t = null, stuck = 0, stuckMax = 0, prev = F.pos.slice(), camJ = 0, prevCam = null;
        for (let i = 0; i < 300; i++) { stepAll(inp); const d = Math.hypot(...F.pos.map((v, k) => v - prev[k])); if (!F.perched && d < F.speed * DT * 0.25) { stuck += DT; stuckMax = Math.max(stuckMax, stuck); } else stuck = 0; prev = F.pos.slice(); if (prevCam) { const cd = Math.hypot(...w.camera.cam.map((v, k) => v - prevCam[k])); if (cd > Math.max(0.35, d * 2.5)) camJ++; } prevCam = w.camera.cam.slice(); if (F.perched) { t = i * DT; break; } }
        rows.push({ off, dh, mode, landed: F.perched, surface: F.perched ? F.walkSurface : null, t: t && +t.toFixed(2), stuckMax: +stuckMax.toFixed(2), camJumps: camJ, endInsideTrunk: Math.hypot(F.pos[0] - w.tx, F.pos[2] - w.tz) < 3.6 });
      }
      const by = {}; for (const r of rows) { by[r.mode] = by[r.mode] || { n: 0, nest: 0, otherSurface: 0, none: 0, stuck03: 0, camJumps: 0, trappedInTrunk: 0 }; const b = by[r.mode]; b.n++; if (r.surface === 'Nest') b.nest++; else if (r.landed) b.otherSurface++; else b.none++; if (r.stuckMax > 0.3) b.stuck03++; b.camJumps += r.camJumps; if (!r.landed && r.endInsideTrunk) b.trappedInTrunk++; }
      return by;
    });
    // ---------------- 3. camera on realistic low routes (autopilot) ----------------
    out.cameraRoutes = await page.evaluate(() => {
      const { w, F, DT, fly, yawTo, surf, stepAll } = window.__t;
      const routes = {
        village_low: { wp: [[-30, -40], [-15, -30], [-5, -22], [5, -15], [15, -22], [12, -5], [-2, 4], [-15, -5], [-25, -12], [-20, -28], [-3, -38], [20, -30]], alt: 2.5 },
        village_roofs: { wp: [[-30, -40], [-15, -30], [-5, -22], [5, -15], [15, -22], [12, -5], [-2, 4], [-15, -5], [-25, -12], [-20, -28], [-3, -38], [20, -30]], alt: 6.5 },
        forest_low: { wp: [[60, 40], [75, 55], [90, 40], [80, 20], [65, 5], [55, -20], [70, -40], [85, -60], [60, -75], [45, -60]], alt: 3.0 },
        forest_canopy: { wp: [[60, 40], [75, 55], [90, 40], [80, 20], [65, 5], [55, -20], [70, -40], [85, -60], [60, -75], [45, -60]], alt: 8.0 },
        meadow_skim_boost: { wp: [[-60, 60], [-40, 80], [-10, 70], [10, 85], [30, 70], [50, 90]], alt: 0.6, boost: 1 },
      };
      const res = {};
      for (const [name, r] of Object.entries(routes)) {
        const p0 = [r.wp[0][0], surf(r.wp[0][0], r.wp[0][1]) + r.alt + 1, r.wp[0][1]]; fly(p0, yawTo(p0, [r.wp[1][0], 0, r.wp[1][1]]), r.boost ? 17 : 9.5);
        let idx = 1, frames = 0, jumps = 0, big = 0, distChanges = 0, prevCam = null, prevPos = F.pos.slice(), prevDist = null, occluded = 0, landed = 0, stuckT = 0;
        while (idx < r.wp.length && frames < 60 * 90) {
          const tgt = [r.wp[idx][0], 0, r.wp[idx][1]]; if (Math.hypot(tgt[0] - F.pos[0], tgt[2] - F.pos[2]) < 4) { idx++; continue; }
          const err = Math.atan2(Math.sin(yawTo(F.pos, tgt) - F.yaw), Math.cos(yawTo(F.pos, tgt) - F.yaw));
          const want = surf(F.pos[0], F.pos[2]) + r.alt, sy = Math.max(-0.17, Math.min(1, (want - F.pos[1]) * 0.6));
          stepAll([Math.max(-1, Math.min(1, err * 2.2)), sy, r.boost || 0]);
          if (F.perched) { landed++; w.flight.perched = false; F.speed = 9.5; F.takeoffGrace = 1; }
          const d = Math.hypot(...F.pos.map((v, k) => v - prevPos[k])); if (d < F.speed * DT * 0.25) stuckT += DT;
          if (prevCam) { const cd = Math.hypot(...w.camera.cam.map((v, k) => v - prevCam[k])); if (cd > Math.max(0.35, d * 2.5)) jumps++; if (cd - d > 1.0) big++; }
          if (prevDist !== null && Math.abs(w.camera.distance - prevDist) > 0.15) distChanges++;
          if (w.camera.distance < 0.6) occluded++;
          prevDist = w.camera.distance; prevCam = w.camera.cam.slice(); prevPos = F.pos.slice(); frames++;
        }
        res[name] = { seconds: +(frames * DT).toFixed(1), reachedEnd: idx >= r.wp.length, camJumpsPerMin: +(jumps / (frames * DT) * 60).toFixed(1), bigJumps_gt1u: big, distSnapsPerMin: +(distChanges / (frames * DT) * 60).toFixed(1), shortenedCamShare: +(occluded / frames).toFixed(2), unwantedLandings: landed, stuckSeconds: +stuckT.toFixed(2) };
      }
      return res;
    });
    await page.context().close();
  }
  // ---------------- 4. key return, nest storage, persistence, item loss ----------------
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.goto(require('../lib').fileUrl('inst.html')); await page.waitForFunction(() => window.__ww);
    await page.click('#start'); await page.evaluate(PRE);
    const r1 = await page.evaluate(() => {
      const { w, F, L, DT, perch, item, agent, stepAll } = window.__t; const log = [];
      const grabAt = id => { const it = item(id); perch(it.pos[0] + 0.5, it.pos[2], it.pos[1] + 0.6, -Math.PI / 2); for (let i = 0; i < 3; i++) L.update(DT); const n = L.state.nearest; L.interact(); return { nearest: n, held: L.state.held }; };
      // key -> warden
      log.push(['grabKey', grabAt('key')]);
      const wd = agent('warden'); perch(wd.pos[0] + 2, wd.pos[2], wd.pos[1] + 0.6); L.update(DT); L.interact(); for (let i = 0; i < 60; i++) L.update(DT);
      log.push(['keyReturned', item('key').returned]);
      // gem -> nest (perched in nest)
      log.push(['grabGem', grabAt('gem')]);
      perch(w.nestX, w.nestZ, 999); L.interact(); for (let i = 0; i < 90; i++) L.update(DT);
      log.push(['gemStored', item('gem').stored, item('gem').pos.map(v => +v.toFixed(2))]);
      // feather dropped from flight above the nest
      log.push(['grabFeather', grabAt('feather')]);
      Object.assign(F, { pos: [w.nestX + 0.3, w.nestFloor + 2.0, w.nestZ], perched: false }); L.interact(); for (let i = 0; i < 90; i++) L.update(DT);
      log.push(['featherStoredFromFlight', item('feather').stored]);
      // coin dropped onto a ruin pillar (natural owl perch) and gem2 onto a big rock
      log.push(['grabCoin', grabAt('coin')]);
      const pil = w.coll.find(o => o.type === 'cyl' && Math.hypot(o.x + 46, o.z + 37) < 6 && o.r === 0.75);
      Object.assign(F, { pos: [pil.x, pil.t + 1.2, pil.z], perched: false }); L.interact(); for (let i = 0; i < 120; i++) L.update(DT);
      const coin = item('coin'); log.push(['coinOnPillar', { y: +coin.pos[1].toFixed(2), pillarTop: +pil.t.toFixed(2), insidePillar: Math.hypot(coin.pos[0] - pil.x, coin.pos[2] - pil.z) < pil.r && coin.pos[1] < pil.t }]);
      log.push(['grabGem2', grabAt('gem2')]);
      const rk = w.coll.filter(o => o.rock && o.r > 1.1 && Math.max(Math.abs(o.x), Math.abs(o.z)) < 90)[0];
      Object.assign(F, { pos: [rk.x, rk.t + 1.2, rk.z], perched: false }); L.interact(); for (let i = 0; i < 120; i++) L.update(DT);
      const g2 = item('gem2'); log.push(['gem2OnRock', { y: +g2.pos[1].toFixed(2), rockTop: +rk.t.toFixed(2), insideRock: Math.hypot(g2.pos[0] - rk.x, g2.pos[2] - rk.z) < rk.r && g2.pos[1] < rk.t }]);
      // reachability scan for coin & gem2: perched around (ground) and flying above/around
      const reach = (id, o) => { let perchOK = 0, flyOK = 0, tries = 0; const it = item(id);
        for (let k = 0; k < 24; k++) for (const rr of [o.r + 0.15, o.r + 0.4, o.r + 0.8]) { const a = k / 24 * 6.283, x = it.pos[0] + Math.cos(a) * rr, z = it.pos[2] + Math.sin(a) * rr; const s = w.walkSupport(x, z, it.pos[1] + 0.8); if (!s || w.walkBlocked([x, s.y + w.CONFIG.walking.offset, z])) continue; tries++; perch(x, z, it.pos[1] + 0.8, Math.atan2(it.pos[0] - x, -(it.pos[2] - z))); L.update(DT); if (L.state.nearest === id) perchOK++; }
        for (let k = 0; k < 24; k++) for (const hh of [0.6, 1.2, 2.0, 3.0]) for (const rr of [0, 0.5, 1.0, 2.0]) { const a = k / 24 * 6.283, p = [it.pos[0] + Math.cos(a) * rr, it.pos[1] + hh, it.pos[2] + Math.sin(a) * rr]; if (w.solid(p)) continue; Object.assign(F, { pos: p, perched: false, yaw: Math.atan2(it.pos[0] - p[0], -(it.pos[2] - p[2])) }); L.update(DT); if (L.state.nearest === id) flyOK++; }
        return { perchTries: tries, perchOK, flyOK }; };
      log.push(['coinReach', reach('coin', pil)]);
      log.push(['gem2Reach', reach('gem2', rk)]);
      L.save();
      return log;
    });
    out.items = r1;
    await page.reload(); await page.waitForFunction(() => window.__ww); await page.click('#start'); await page.evaluate(PRE);
    out.afterReload = await page.evaluate(() => { const { item } = window.__t; return ['key', 'gem', 'feather', 'coin', 'gem2'].map(id => { const it = item(id); return { id, stored: it.stored, returned: it.returned, pos: it.pos.map(v => +v.toFixed(2)) }; }); });
    out.saveRaw = await page.evaluate(() => localStorage.getItem('wickwood.living.v1'));
    out.realtimeFrames = await page.evaluate(() => window.__ww.runtime.frame); // must stay 0 with the frozen clock
    out.errs = errs;
    await ctx.close();
  }
  fs.writeFileSync('res_interact.json', JSON.stringify(out, null, 1));
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
