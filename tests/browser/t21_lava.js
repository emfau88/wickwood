// t21 Lavablume (ab V0.3.8, nur Build): die Blume an den Vergessenen Ruinen, Lavatropfen im Flug.
// Laeuft mit angehaltener Uhr und Lavablume (withLava), ohne Schimmerblume; jeder Schritt ist ein fester 1/60-s-Schritt.
//   A  Blume: steht frei im Steinkreis der Ruinen auf dem Boden, laesst sich greifen
//   B  Tropfen nur im Flug mit Lavablume: keine im Sitzen, keine ohne Blume; Menge je Sekunde, halb so viele auf Niedrig;
//      kein Glitzer dabei
//   C  jeder Tropfen faellt senkrecht (hoechstens 25 cm Drift), immer schneller (Fallzeit aus der Hoehe), und landet auf
//      der Oberflaeche unter seinem Landepunkt (Boden, Dach, Fels, Wasser), hoechstens 1 cm daneben; danach liegt er still.
//      Im Wasser erlischt er (eigene Art) und es steigen 3 Dampfwolken auf. Jede Landung wird genau einmal gemeldet.
//      Die Daten aendern sich spaeter nicht mehr.
//   D  Obergrenze: 400 Tropfen, 60 im Wasser, 180 Dampfwolken; die aeltesten machen Platz
//   E  die Lavablume aendert nichts am Spiel: derselbe Flug mit Lavablume und ohne gibt dieselbe Eule, Kamera, Tiere und
//      Bewohner; die Feder landet im Nest auf demselben Platz
//   F  alter Spielstand ohne Lavablume: laedt, alles andere bleibt; die Lavablume liegt im Nest auf ihrem eigenen Platz
//      (zwischen dem zweiten und dritten Fundstueck, auch ohne Schimmerblume)
//   G  nach dem Neuladen sind Tropfen, Pfuetzen und Dampf weg (wie der Glitzer); die Lavablume bleibt im Nest
//   H  Klang: mit Ton spielen Blubbern, Tropfen und Zischen; Bilder (Look 1 und alter Look) und 0 Konsolenfehler
// Schreibt lava_*.png und res_lava.json.
'use strict';
const fs = require('fs'), path = require('path');
const { launch, open, withLava } = require('../lib');
withLava();
// PRE, shot und png aus t20 (die Bildhilfen); laedt dort auch freezeTime und withFlower, also hier wieder ohne Blume
const { PRE, shot, png, W, H, OUT } = require('./t20_flower');
const lib = require('../lib');
lib.withFlower(false);

// Neue Seite mit eigenen Startskripten, gestartet wie ein Spieler, mit PRE (wie t20).
async function page2(browser, inits = []) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  for (const s of inits) await ctx.addInitScript(s.fn, s.arg);
  const page = await ctx.newPage(), errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.goto(lib.fileUrl('inst.html'));
  await page.waitForFunction(() => window.__wickwood, null, { timeout: 60000 });
  await page.click('#start'); await page.evaluate(PRE); await page.clock.runFor(16);
  return { ctx, page, errors };
}
const NO_LAVA = { fn: () => { window.__WW_LAVA__ = false; } };
const NO_FLOWER = { fn: () => { window.__WW_FLOWER__ = false; } };
const SOUND_ON = { fn: () => { localStorage.setItem('wickwood.sound.v1', 'on'); } };
const SAVE = raw => ({ fn: r => { if (!localStorage.getItem('wickwood.living.v1')) localStorage.setItem('wickwood.living.v1', r); }, arg: raw });

// Was das Spiel ausmacht: Eule, Kamera, Bewohner und Tiere, Fundstuecke ausser der Lavablume.
const SNAP = () => {
  const { w, F, L } = window.__t, s = L.state;
  return JSON.stringify({ F: [F.pos, F.yaw, F.pitch, F.bank, F.speed, F.perched], cam: w.camera.cam, agents: s.agents,
    items: s.items.filter(i => i.id !== 'lava'), fox: [s.foxMode, s.foxCount, s.returned] });
};
// Teil E auf beiden Seiten gleich: an der Lavablume greifen (ohne sie greift das ins Leere), 6 s uebers Dorf fliegen,
// 3 s warten (die letzten Tropfen landen), loslassen, die Feder holen und im Nest ablegen
const SEQ = reach => {
  const { w, F, L, step, fly, grab, yawTo } = window.__t;
  w.runtime.active = true;
  fly(reach.p, reach.yaw, 0); L.update(1 / 60); L.interact();
  const held = L.state.held, p = [-38, w.physicalSurface(-38, -32) + 9, -32];
  fly(p, yawTo(p, [5, 0, -14]), 10);
  for (let i = 0; i < 360; i++) step([0.03, i < 200 ? 0.15 : 0, i < 200]);
  for (let i = 0; i < 180; i++) step([0, 0, false]);
  const flown = window.__snap();
  L.interact();
  const feather = grab('feather');
  Object.assign(F, { pos: w.home.slice(), perched: true, speed: 0, walkVelocity: 0, yaw: 0, pitch: 0, bank: 0, landTarget: null, autoLand: false });
  L.interact();
  for (let i = 0; i < 120; i++) L.update(1 / 60);
  return { held, feather, flown, nest: window.__snap(), save: localStorage.getItem('wickwood.living.v1'), landed: L.lava ? L.lava.landed : -1 };
};
// Flug fuer C und die Bilder: von den Ruinen uebers Dorf, dann ueber dem Fluss schweben (Tropfen ins Wasser)
const FLIGHT = () => {
  const { w, F, L, step, fly, yawTo } = window.__t;
  w.runtime.active = true;
  const p = [-38, w.physicalSurface(-38, -32) + 9, -32];
  fly(p, yawTo(p, [5, 0, -14]), 10);
  for (let i = 0; i < 200; i++) step([0, 0.1, true]);
  for (let i = 0; i < 100; i++) step([0, 0, false]);
  const village = { pos: F.pos.slice(), t: w.runtime.simTime };
  const z = 20, x = w.river(z) - 3;
  fly([x, w.physicalSurface(x, z) + 6, z], 0, 3);
  for (let i = 0; i < 150; i++) { step([0, 0, true]); F.pos[0] = x; F.pos[2] = z - i * 0.02; }
  return { village, river: { x, z, y: w.physicalSurface(x, z), t: w.runtime.simTime }, held: L.state.held };
};

(async () => {
  const t0 = Date.now(), problems = [], out = {};
  const check = (ok, msg) => { if (!ok) problems.push(msg); };
  const near = (a, b, d) => Math.abs(a - b) <= d;
  const browser = await launch();
  const { page, errors } = await open(browser, { viewport: { width: W, height: H } });
  await page.click('#start');
  await page.evaluate(PRE);
  await page.clock.runFor(16);
  const save = async (name, v) => {
    const r = await shot(page, v);
    if (r.error) { problems.push(name + ': ' + r.error); return r; }
    check(r.frames === 1 && !r.glError, name + ': Bild fehlerhaft');
    fs.writeFileSync(path.join(OUT, 'lava_' + name + '.png'), png(r.px, r.w, r.h));
    return r;
  };

  // ---- A: die Lavablume steht frei im Steinkreis ------------------------------------------------------------------
  out.flower = await page.evaluate(() => {
    const { w, item } = window.__t, f = item('lava'), s = w.walkSupport(f.pos[0], f.pos[2], f.pos[1] + 0.5, true);
    return { ...f, support: s && s.name, supportY: s && s.y, inside: w.inside([f.pos[0], f.pos[1] + 0.06, f.pos[2]]),
      ruins: Math.hypot(f.pos[0] + 46, f.pos[2] + 37), flower: !!item('flower') };
  });
  const fp = out.flower.pos;
  const reach = await page.evaluate(() => {
    const { w, L, fly, yawTo, item } = window.__t, it = item('lava');
    for (let k = 0; k < 12; k++) for (const hh of [0.6, 1.2]) {
      const a = k / 12 * 6.283, p = [it.pos[0] + Math.cos(a) * 1.2, it.pos[1] + hh, it.pos[2] + Math.sin(a) * 1.2];
      if (w.solid(p)) continue;
      fly(p, yawTo(p, it.pos), 0); L.update(1 / 60);
      if (L.state.nearest === 'lava') return { p, yaw: yawTo(p, it.pos) };
    }
    return null;
  });
  check(!!reach, 'A: kein Punkt, von dem aus die Lavablume greifbar ist');
  check(out.flower.name === 'Lavablume' && !out.flower.stored && !out.flower.carried, 'A: Lavablume fehlt oder ist nicht frei');
  check(out.flower.support === 'Boden' && near(out.flower.supportY, fp[1], 0.01) && !out.flower.inside, 'A: Lavablume steht nicht frei auf dem Boden');
  check(out.flower.ruins < 5, 'A: Lavablume nicht im Steinkreis der Ruinen (' + out.flower.ruins.toFixed(1) + ' m von der Mitte)');
  check(!out.flower.flower, 'A: Schimmerblume da, obwohl der Test ohne sie laeuft');

  const NEAR = { perch: [fp[0] + 0.9, fp[2] - 1.5], look3: [fp[0], fp[2]], orbit: 0.7, elevation: 0.12, sim: 5 };
  await save('nah', NEAR);
  await save('ruinen', { at: [fp[0] - 9, fp[2] + 7], alt: 5, look3: [fp[0], fp[2]], orbit: 0.45, elevation: 0.2, sim: 5 });
  await save('nah_alt', { ...NEAR, look: 0 });

  // ---- B: Tropfen nur im Flug mit Lavablume -------------------------------------------------------------------------
  out.only = await page.evaluate(() => {
    const { w, F, L, step, fly, perch, grab, item } = window.__t, r = {}, fp = item('lava').pos;
    const made = () => L.lava.made, tail = () => [L.lava.embers, L.lava.flames], glitter = () => L.sparkles.kinds.map(k => k.total);
    const tailSince = c => tail().map((v, i) => v - c[i]);
    w.runtime.active = true;
    fly([fp[0] + 3, w.physicalSurface(fp[0] + 3, fp[2] + 20) + 8, fp[2] + 20], 0, 10);
    for (let i = 0; i < 120; i++) step([0, 0, true]);
    r.withoutFlower = made() + L.lava.embers + L.lava.flames;
    r.grabbed = grab('lava');
    perch(fp[0] + 1, fp[2] - 1.5, 0);
    let c = made(), ct = tail();
    for (let i = 0; i < 120; i++) step([0, 0, false]);
    for (let i = 0; i < 120; i++) step([0, 0.7, false]);
    r.perched = made() - c + tailSince(ct)[0] + tailSince(ct)[1]; r.stillPerched = F.perched; r.stillHeld = L.state.held;
    fly([fp[0] + 2, w.physicalSurface(fp[0] + 2, fp[2] - 10) + 10, fp[2] - 10], 0, 10);
    w.anim.flap = 0; c = made(); ct = tail();
    for (let i = 0; i < 120; i++) step([0, 0, false]);
    r.glide = made() - c; r.glideTail = tailSince(ct);
    w.anim.flap = 0.64; c = made(); ct = tail();
    for (let i = 0; i < 60; i++) step([0, 0, true]);
    r.flap = made() - c; r.flapTail = tailSince(ct);
    w.graphics.quality = 1; w.anim.flap = 0.64; c = made(); ct = tail();
    for (let i = 0; i < 60; i++) step([0, 0, true]);
    r.flapLow = made() - c; r.flapLowTail = tailSince(ct); w.graphics.quality = 0;
    r.glitter = glitter();
    return r;
  });
  const o = out.only;
  check(o.withoutFlower === 0, 'B: Tropfen ohne Lavablume: ' + o.withoutFlower);
  check(o.grabbed, 'B: Lavablume nicht gegriffen');
  check(o.perched === 0 && o.stillPerched && o.stillHeld === 'lava', 'B: Tropfen im Sitzen/Watscheln: ' + o.perched);
  // Soll aus living/lava.js: Tropfen 10/24 je s, Glutfunken 90/220, Flammen 40/80, auf Niedrig halb so viele
  check(near(o.glide, 20, 1), 'B: Gleiten 2 s: ' + o.glide + ' Tropfen statt 20');
  check(near(o.flap, 24, 1), 'B: Fluegelschlag 1 s: ' + o.flap + ' Tropfen statt 24');
  check(near(o.flapLow, 12, 1), 'B: Niedrig 1 s: ' + o.flapLow + ' Tropfen statt 12');
  check(near(o.glideTail[0], 180, 1) && near(o.glideTail[1], 80, 1), 'B: Gleiten 2 s: Glutfunken/Flammen ' + o.glideTail + ' statt 180/80');
  check(near(o.flapTail[0], 220, 1) && near(o.flapTail[1], 80, 1), 'B: Fluegelschlag 1 s: Glutfunken/Flammen ' + o.flapTail + ' statt 220/80');
  check(near(o.flapLowTail[0], 110, 1) && near(o.flapLowTail[1], 40, 1), 'B: Niedrig 1 s: Glutfunken/Flammen ' + o.flapLowTail + ' statt 110/40');
  check(o.glitter.every(v => v === 0), 'B: Glitzer ohne Schimmerblume: ' + o.glitter);

  // ---- Flug fuer Bilder und Teil C: uebers Dorf, dann ueber dem Fluss -----------------------------------------------
  out.flight = await page.evaluate(FLIGHT);
  check(out.flight.held === 'lava', 'Flug: Lavablume nicht mehr in den Krallen');
  const fv = out.flight.village, fr = out.flight.river;
  await save('flug', { keep: true, orbit: 2.6, elevation: 0.15, anim: { flap: 0.4, fold: 0, phase: 1 } });
  await save('schweif', { keep: true, orbit: 1.35, elevation: 0.12, anim: { flap: 0.3, fold: 0, phase: 1 } });
  await save('schweif_hinten', { keep: true, orbit: 0, elevation: 0.05, anim: { flap: 0.3, fold: 0, phase: 1 } });
  await save('dampf', { pos: [fr.x + 4, fr.y + 3, fr.z + 3], yaw: Math.atan2(-4, 3), elevation: -0.25, sim: fr.t - 0.2, anim: { flap: 0.3, fold: 0, phase: 1 } });
  const pud = await page.evaluate(t => {
    const { L } = window.__t, k = L.lava.kinds[0];
    for (let j = 1; j <= k.total; j++) { const i = (k.head - j + k.cap) % k.cap, d = k.data.subarray(i * 9, i * 9 + 9); if (d[6] + d[7] < t - 1) return Array.from(d); }
    return null;
  }, fv.t);
  if (pud) {
    const P = { perch: [pud[3] + 0.9, pud[5] - 1.6], look3: [pud[3], pud[5]], orbit: 0.6, elevation: 0.35 };
    await save('pfuetze', { ...P, sim: pud[6] + pud[7] + 2 });
    await save('kruste', { ...P, sim: pud[6] + pud[7] + 45 });
  } else problems.push('Bilder: keine Pfuetze im Dorf');
  await save('spur', { at: [-14, -38], alt: 9, look3: [-20, -24], elevation: 0.35, sim: fv.t + 3 });
  await save('spur_niedrig', { at: [-14, -38], alt: 9, look3: [-20, -24], elevation: 0.35, sim: fv.t + 3, quality: 1 });
  await save('spur_alt', { at: [-14, -38], alt: 9, look3: [-20, -24], elevation: 0.35, sim: fv.t + 3, look: 0 });

  // ---- C: Fallen, Landen, Liegenbleiben, Dampf, Meldungen -------------------------------------------------------------
  out.landing = await page.evaluate(() => {
    const { w, L, step } = window.__t, bad = [], G = 7, now0 = w.runtime.simTime;
    w.runtime.active = true; // die Bilder davor haben das Spiel angehalten
    for (let i = 0; i < 300; i++) step([0, 0, false]); // in der Luft weiter: letzte Tropfen landen
    L.interact(); // loslassen
    for (let i = 0; i < 300; i++) step([0, 0, false]);
    const now = w.runtime.simTime;
    const [drops, dips, steam] = L.lava.kinds;
    const posAt = (d, t) => { const s = Math.min(1, Math.max(0, (t - d[6]) / Math.max(d[7], 0.001))); return [d[0] + (d[3] - d[0]) * s, d[1] + (d[4] - d[1]) * s * s, d[2] + (d[5] - d[2]) * s]; };
    let n = 0, maxErr = 0, surfaces = {}, landedNow = 0;
    const dipEnds = [];
    for (const k of [drops, dips]) for (let i = 0; i < Math.min(k.total, k.cap); i++) {
      const d = Array.from(k.data.subarray(i * 9, i * 9 + 9)), [x0, y0, z0, x1, y1, z1, t0, fall] = d;
      const s = w.walkSupport(x1, z1, y0, true), top = s ? s.y : w.physicalSurface(x1, z1);
      const water = (!s || s.name === 'Boden') && w.physicalSurface(x1, z1) - w.terrainHeight(x1, z1) >= 0.04;
      const name = water ? 'Wasser' : s ? s.name : 'Boden';
      surfaces[name] = (surfaces[name] || 0) + 1;
      if (water !== (k === dips)) bad.push(k.name + i + (water ? ' faellt ins Wasser, ist aber kein Wassertropfen' : ' ist ein Wassertropfen ueber ' + name));
      const err = Math.abs(y1 - Math.min(y0, top + (water ? 0 : 0.015)));
      maxErr = Math.max(maxErr, err);
      if (err > 0.01) bad.push(k.name + i + ' landet ' + err.toFixed(3) + ' m daneben');
      if (Math.abs(fall - Math.sqrt(2 * (y0 - y1) / G)) > 1e-3) bad.push(k.name + i + ' Fallzeit ' + fall.toFixed(3) + ' s passt nicht zur Hoehe');
      if (Math.hypot(x1 - x0, z1 - z0) > 0.4 + 1e-4) bad.push(k.name + i + ' treibt ' + Math.hypot(x1 - x0, z1 - z0).toFixed(2) + ' m');
      if (!(t0 <= now)) bad.push(k.name + i + ' aus der Zukunft');
      const end = t0 + fall;
      if (end <= now) landedNow++;
      if (k === dips) dipEnds.push(end);
      // Bahn: immer schneller (zweite Haelfte der Zeit mehr als drei Viertel der Hoehe), nie unter dem Landepunkt
      if (fall > 0.2) { const half = posAt(d, t0 + fall / 2)[1]; if (!(half > y1 + (y0 - y1) * 0.74 && half < y1 + (y0 - y1) * 0.76)) bad.push(k.name + i + ' faellt nicht immer schneller'); }
      for (const t of [t0, t0 + fall / 3, t0 + fall * 0.9]) if (posAt(d, t)[1] < y1 - 1e-6) bad.push(k.name + i + ' unter dem Boden');
      for (const t of [end, end + 1, end + 600]) { const p = posAt(d, t); if (p[0] !== x1 || p[1] !== y1 || p[2] !== z1) bad.push(k.name + i + ' liegt nicht still'); }
      n++;
    }
    // Dampf: zu jedem Wassertropfen 3 Wolken, die an seiner Landestelle aufsteigen, wenn er landet
    let steamBad = 0;
    for (let i = 0; i < Math.min(steam.total, steam.cap); i++) {
      const d = steam.data.subarray(i * 9, i * 9 + 9);
      if (!dipEnds.some(e => Math.abs(d[6] - e) < 1e-3 || Math.abs(d[6] - e - 0.14) < 1e-3 || Math.abs(d[6] - e - 0.28) < 1e-3) || !(d[4] > d[1] + 1)) steamBad++;
    }
    if (steamBad) bad.push(steamBad + ' Dampfwolken ohne passenden Wassertropfen');
    // Schweif: Glutfunken sinken 0,2 bis 1,4 m und treiben hoechstens 0,9 m, Flammen steigen 0,1 bis 0,6 m und treiben
    // hoechstens 0,45 m; beide verloeschen in der Luft nach ihrer Zeit (keiner landet, keiner wird gemeldet)
    const [, , , embers, flames] = L.lava.kinds;
    let tailBad = 0;
    for (const [k, lo, hi, side, life] of [[embers, -1.4, -0.2, 0.9, [0.8, 2.2]], [flames, 0.1, 0.6, 0.45, [0.6, 1.3]]])
      for (let i = 0; i < Math.min(k.total, k.cap); i++) {
        const d = k.data.subarray(i * 9, i * 9 + 9), dy = d[4] - d[1];
        if (dy < lo - 1e-4 || dy > hi + 1e-4 || Math.hypot(d[3] - d[0], d[5] - d[2]) > side + 1e-4 || d[7] < life[0] - 1e-4 || d[7] > life[1] + 1e-4) tailBad++;
      }
    if (tailBad) bad.push(tailBad + ' Glutfunken oder Flammen ausserhalb ihrer Grenzen');
    const totals = L.lava.kinds.map(k => k.total);
    // 60 s weiter ohne Blume: keine neuen, die alten unveraendert
    const before = L.lava.kinds.map(k => Array.from(k.data.subarray(0, Math.min(k.total, k.cap) * 9)).join());
    for (let i = 0; i < 3600; i++) step([0, 0, false]);
    const same = L.lava.kinds.every((k, j) => k.total === totals[j] && Array.from(k.data.subarray(0, Math.min(k.total, k.cap) * 9)).join() === before[j]);
    return { n, maxErr, surfaces, nBad: bad.length, bad: bad.slice(0, 5), totals, landed: L.lava.landed, landedNow, hissed: L.lava.hissed,
      inAir: L.lava.landings.length, same, heldAfter: L.state.held, now0 };
  });
  const lc = out.landing;
  check(lc.n > 30 && lc.nBad === 0, 'C: ' + lc.nBad + ' Fehler: ' + lc.bad.join(' | '));
  check((lc.surfaces.Wasser || 0) >= 5 && (lc.surfaces.Boden || 0) >= 5, 'C: zu wenige Landungen im Wasser oder auf dem Boden: ' + JSON.stringify(lc.surfaces));
  check(lc.totals[2] === lc.totals[1] * 3, 'C: Dampf ' + lc.totals[2] + ' statt 3 je Wassertropfen (' + lc.totals[1] + ')');
  check(lc.landed === lc.landedNow && lc.inAir === 0 && lc.hissed === lc.totals[1], 'C: Landungen gemeldet ' + lc.landed + ' statt ' + lc.landedNow + ', Zischen ' + lc.hissed + ' statt ' + lc.totals[1]);
  check(lc.same && lc.heldAfter === null, 'C: nach dem Loslassen neue oder veraenderte Tropfen');

  // ---- D: Obergrenze ---------------------------------------------------------------------------------------------------
  out.cap = await page.evaluate(() => {
    const { w, L, fly, grab } = window.__t;
    w.runtime.active = true;
    const grabbed = grab('lava'), land = [-10, w.physicalSurface(-10, -40) + 12, -40], z = 20, x = w.river(z), water = [x, w.physicalSurface(x, z) + 8, z];
    const hover = (p, n) => { for (let i = 0; i < n; i++) { fly(p, 0, 0); w.anim.flap = 0.64; w.runtime.simTime += 1 / 60; L.update(1 / 60); } };
    hover(land, 5400);
    hover(water, 1200);
    return { grabbed, kinds: L.lava.kinds.map(k => ({ name: k.name, total: k.total, cap: k.cap, head: k.head })) };
  });
  check(out.cap.grabbed, 'D: Lavablume nicht wieder gegriffen');
  for (const k of out.cap.kinds) check(k.total > k.cap && k.head === k.total % k.cap, 'D: Obergrenze ' + JSON.stringify(k));
  check(out.cap.kinds.map(k => k.cap).join() === '2000,60,180,900,160', 'D: Obergrenzen ' + out.cap.kinds.map(k => k.cap));

  // ---- E: die Lavablume aendert nichts am Spiel ------------------------------------------------------------------------
  const A = await page2(browser), B = await page2(browser, [NO_LAVA]);
  const run = async x => { await x.page.evaluate(src => { window.__snap = eval('(' + src + ')'); }, SNAP.toString()); return x.page.evaluate(SEQ, reach); };
  const ea = await run(A), eb = await run(B);
  out.same = { heldA: ea.held, heldB: eb.held, featherA: ea.feather, featherB: eb.feather, flown: ea.flown === eb.flown, nest: ea.nest === eb.nest, landedA: ea.landed, landedB: eb.landed };
  check(ea.held === 'lava' && eb.held === null, 'E: Greifen ' + ea.held + ' / ' + eb.held);
  check(ea.landed > 10 && eb.landed === 0, 'E: Tropfen gelandet ' + ea.landed + ' / ' + eb.landed);
  check(ea.feather && eb.feather, 'E: Feder nicht gegriffen');
  check(out.same.flown, 'E: Flug mit Lavablume anders als ohne');
  check(out.same.nest, 'E: Feder im Nest mit Lavablume anders als ohne');
  if (!out.same.flown) out.same.diff = [ea.flown.slice(0, 300), eb.flown.slice(0, 300)];

  // ---- F/G: alter Spielstand (aus Seite B, ohne Lavablume), Lavablume ins Nest, Neuladen ------------------------------
  const C = await page2(browser, [SAVE(eb.save)]), D = await page2(browser, [NO_LAVA, SAVE(eb.save)]);
  const settle = s => s.page.evaluate(() => { for (let i = 0; i < 120; i++) window.__t.L.update(1 / 60); return window.__t.L.state.items; });
  const ic = await settle(C), id = await settle(D);
  const strip = items => JSON.stringify(items.filter(i => i.id !== 'lava'));
  check(strip(ic) === strip(id), 'F: alter Spielstand laedt mit Lavablume anders als ohne');
  check(ic.find(i => i.id === 'feather').stored && ic.find(i => i.id === 'lava') && !ic.find(i => i.id === 'lava').stored, 'F: Feder nicht im Nest oder Lavablume fehlt');
  out.nest = await C.page.evaluate(() => {
    const { w, F, L, step, fly, grab, item } = window.__t;
    w.runtime.active = true;
    const grabbed = grab('lava');
    fly([-24, w.physicalSurface(-24, 20) + 6, 20], 0, 10);
    for (let i = 0; i < 120; i++) step([0, 0.1, true]);
    const made = L.lava.made;
    Object.assign(F, { pos: w.home.slice(), perched: true, speed: 0, walkVelocity: 0, yaw: 0, pitch: 0, bank: 0, landTarget: null, autoLand: false });
    L.interact();
    for (let i = 0; i < 120; i++) L.update(1 / 60);
    const f = item('lava'), a = Math.atan2(f.pos[2] - w.home[2], f.pos[0] - w.home[0]);
    return { grabbed, made, stored: f.stored, angle: a, r: Math.hypot(f.pos[0] - w.home[0], f.pos[2] - w.home[2]), feather: item('feather').pos };
  });
  check(out.nest.grabbed && out.nest.made > 0 && out.nest.stored, 'F: Lavablume nicht im Nest abgelegt ' + JSON.stringify(out.nest));
  check(near(out.nest.angle, 3 * Math.PI / 5, 0.01) && near(out.nest.r, 1.05, 0.01), 'F: Lavablume nicht auf ihrem Nestplatz: ' + out.nest.angle.toFixed(3) + ' rad, ' + out.nest.r.toFixed(3) + ' m');
  check(JSON.stringify(out.nest.feather) === JSON.stringify(id.find(i => i.id === 'feather').pos), 'F: Feder hat ihren Nestplatz verloren');
  await C.page.reload();
  await C.page.waitForFunction(() => window.__ww);
  out.reload = await C.page.evaluate(() => {
    const w = window.__ww, raw = JSON.parse(localStorage.getItem('wickwood.living.v1'));
    return { totals: w.Living.lava.kinds.map(k => k.total), made: w.Living.lava.made, inAir: w.Living.lava.landings.length,
      lava: w.Living.state.items.find(i => i.id === 'lava'), version: raw.version, ids: raw.items.map(i => i.id) };
  });
  check(out.reload.totals.every(v => v === 0) && out.reload.made === 0 && out.reload.inAir === 0, 'G: nach dem Neuladen noch Lava: ' + out.reload.totals);
  check(out.reload.lava && out.reload.lava.stored, 'G: Lavablume nach dem Neuladen nicht mehr im Nest');
  check(out.reload.version === 1 && out.reload.ids.join() === 'key,gem,feather,coin,gem2,lava', 'G: Spielstand ' + JSON.stringify(out.reload));

  // ---- F2: mit beiden Blumen liegen beide auf ihren Plaetzen ------------------------------------------------------------
  const E = await page2(browser, [{ fn: () => { delete window.__WW_FLOWER__; } }]);
  out.both = await E.page.evaluate(() => {
    const { w, F, L, grab, item } = window.__t, res = {};
    w.runtime.active = true;
    for (const id of ['flower', 'lava']) {
      res[id + 'Grabbed'] = grab(id);
      Object.assign(F, { pos: w.home.slice(), perched: true, speed: 0, walkVelocity: 0, yaw: 0, pitch: 0, bank: 0, landTarget: null, autoLand: false });
      L.interact();
      for (let i = 0; i < 120; i++) L.update(1 / 60);
      const f = item(id);
      res[id] = { stored: f.stored, angle: Math.atan2(f.pos[2] - w.home[2], f.pos[0] - w.home[0]) };
    }
    return res;
  });
  const bo = out.both;
  check(bo.flowerGrabbed && bo.lavaGrabbed && bo.flower.stored && bo.lava.stored && near(bo.flower.angle, Math.PI / 5, 0.01) && near(bo.lava.angle, 3 * Math.PI / 5, 0.01),
    'F2: beide Blumen im Nest ' + JSON.stringify(bo));

  // ---- H: Klang, Konsole -------------------------------------------------------------------------------------------------
  const S = await page2(browser, [SOUND_ON]);
  out.sound = await S.page.evaluate(() => {
    const { w, F, L, step, fly, grab } = window.__t;
    w.runtime.active = true;
    const grabbed = grab('lava');
    for (let i = 0; i < 90; i++) step([0, 0, false]);
    const z = 20, x = w.river(z) - 3;
    fly([x, w.physicalSurface(x, z) + 4, z], 0, 3);
    for (let i = 0; i < 150; i++) { step([0, 0, true]); F.pos[0] = x; F.pos[2] = z - i * 0.02; }
    fly([-20, w.physicalSurface(-20, -20) + 4, -20], 0, 3);
    for (let i = 0; i < 150; i++) { step([0, 0, true]); F.pos[0] = -20; F.pos[2] = -20; }
    for (let i = 0; i < 120; i++) step([0, 0, false]);
    return grabbed;
  });
  // das Blubbern gehoert zum Bildtakt (ui/audio.js update): 3 s echte Bilder mit der Lavablume in den Krallen
  await S.page.evaluate(() => { window.__t.w.runtime.active = true; });
  await S.page.clock.runFor(3000);
  out.sound = { grabbed: out.sound, ...(await S.page.evaluate(() => { const a = window.__wickwood.audio; return { on: a.on, played: a.played, held: window.__t.L.state.held }; })) };
  const pl = out.sound.played || {};
  check(out.sound.grabbed && out.sound.on, 'H: Ton nicht an oder Lavablume nicht gegriffen ' + JSON.stringify(out.sound));
  check(pl.lavaBlub > 0 && pl.lavaDrop > 0 && pl.lavaHiss > 0, 'H: Lava-Klaenge nicht gespielt: ' + JSON.stringify(pl));
  out.errors = [...errors, ...A.errors, ...B.errors, ...C.errors, ...D.errors, ...E.errors, ...S.errors];
  check(!out.errors.length, 'H: ' + out.errors.length + ' Konsolenmeldungen: ' + out.errors.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(OUT, 'res_lava.json'), JSON.stringify(out, null, 1));
  console.log(problems.length ? 'FEHLER: ' + problems.join('; ')
    : 'OK: ' + lc.n + ' Tropfen gelandet (hoechstens ' + (lc.maxErr * 100).toFixed(2) + ' cm daneben, ' + (lc.surfaces.Wasser || 0) + ' im Wasser), Obergrenze ' + out.cap.kinds.map(k => k.cap).join('/') + ', Spiel gleich, Klang, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  await browser.close();
  process.exit(problems.length ? 1 : 0);
})();
