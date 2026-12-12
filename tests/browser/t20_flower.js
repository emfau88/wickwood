// t20 Schimmerblume (ab V0.3.7, nur Build): die Blume am alten Baum, Glitzer und Seifenblasen im Flug.
// Laeuft mit angehaltener Uhr und Blume (withFlower); jeder Schritt der Simulation ist ein fester 1/60-s-Schritt.
//   A  Blume: steht frei am Baum auf dem Boden, laesst sich greifen
//   B  Partikel nur im Flug mit Blume: keine im Sitzen, keine ohne Blume; Menge je Sekunde, halb so viele auf Niedrig
//   C  jeder Partikel landet auf der Oberflaeche unter seinem Landepunkt (Boden, Dach, Ast, Nest), faellt langsam,
//      liegt danach still; die Daten aendern sich spaeter nicht mehr
//   D  Obergrenze: nie mehr als 4000 Glitzer und 300 Blasen; die aeltesten machen Platz
//   E  die Blume aendert nichts am Spiel: derselbe Flug mit Blume (Seite mit Blume) und ohne (Seite ohne Blume) gibt
//      dieselbe Eule, Kamera, Tiere und Bewohner; die Feder landet im Nest auf demselben Platz
//   F  alter Spielstand ohne Blume: laedt, alles andere bleibt; die Blume liegt im Nest auf ihrem eigenen Platz
//   G  nach dem Neuladen sind Glitzer und Blasen weg (Wunsch des Auftraggebers)
//   H  Bilder (Look 1 und alter Look) und 0 Konsolenfehler
// Schreibt blume_*.png und res_flower.json.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { launch, open, freezeTime, withFlower, fileUrl } = require('../lib');
freezeTime();
withFlower();
const OUT = process.cwd(); // tests/run.js: tests/out/dist
const W = 960, H = 540, DT = 1 / 60;

// Im Browser: Schritte rechnen und einzelne Bilder zeichnen (wie t19).
const PRE = () => {
  const w = window.__ww, F = w.flight, L = w.Living, OFF = w.CONFIG.walking.offset;
  const canvas = document.getElementById('game'), gl = canvas.getContext('webgl2');
  const b64 = px => { let s = ''; for (let i = 0; i < px.length; i += 0x8000) s += String.fromCharCode.apply(null, px.subarray(i, i + 0x8000)); return btoa(s); };
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = cb => raf.call(window, now => {
    if (!window.__job) return cb(now);
    window.__job = false;
    w.runtime.last = now;
    const f0 = w.runtime.frame;
    cb(now);
    const px = new Uint8Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, px);
    window.__shot = { frames: w.runtime.frame - f0, w: canvas.width, h: canvas.height, glError: gl.getError(), px: b64(px) };
  });
  const yawTo = (from, to) => Math.atan2(to[0] - from[0], -(to[2] - from[2]));
  const item = id => L.state.items.find(a => a.id === id);
  const set = (x, y, flap) => { w.input.touch.x = x; w.input.touch.y = y; w.input.touch.flap = flap; };
  // ein Spielschritt wie im Spiel: Uhr, Flug, Fluegel, lebendige Welt, Kamera (ohne Zeichnen)
  const step = (inp = [0, 0, false]) => {
    set(...inp);
    w.runtime.simTime += 1 / 60;
    w.move(1 / 60);
    const flap = !F.perched && (inp[2] || F.pitch > 0.19 || F.landTarget);
    w.anim.flap += ((flap ? 0.64 : 0) - w.anim.flap) * (1 - Math.exp(-5 / 60));
    w.anim.fold += ((F.perched ? 1 : 0) - w.anim.fold) * (1 - Math.exp(-5 / 60));
    L.update(1 / 60);
    w.updateCamera(1 / 60);
  };
  const fly = (pos, yaw, speed = 9.5) => { Object.assign(F, { pos: pos.slice(), yaw, pitch: 0, bank: 0, speed, perched: false, landTarget: null, collisionCool: 0, contactTime: 0, autoLand: false, takeoffGrace: 0, walkVelocity: 0, stuckTime: 0, waitForDownRelease: false }); };
  const perch = (x, z, yaw = 0, maxY = 999) => { const s = w.walkSupport(x, z, maxY); Object.assign(F, { pos: [x, s.y + OFF, z], perched: true, speed: 0, walkVelocity: 0, walkSurface: s.name, yaw, pitch: 0, bank: 0, landTarget: null, autoLand: false, takeoffGrace: 0 }); };
  // greift ein Fundstueck aus der Luft: sucht einen Punkt in Reichweite (wie t11), dann Greifen
  const grab = id => {
    const it = item(id);
    for (let k = 0; k < 12; k++) for (const hh of [0.6, 1.2, 2.0]) for (const rr of [0.6, 1.2]) {
      const a = k / 12 * 6.283, p = [it.pos[0] + Math.cos(a) * rr, it.pos[1] + hh, it.pos[2] + Math.sin(a) * rr];
      if (w.solid(p)) continue;
      fly(p, yawTo(p, it.pos), 0);
      L.update(1 / 60);
      if (L.state.nearest === id) { L.interact(); return L.state.held === id; }
    }
    return false;
  };
  const counts = () => L.sparkles.kinds.map(k => k.total);
  window.__t = { w, F, L, OFF, step, fly, perch, grab, item, yawTo, counts };
  // Bild: Eule an pos (sitzend oder fliegend), Kamera wie im Spiel mit orbit/elevation, Spielzeit sim
  window.__shotAt = v => {
    Object.assign(w.graphics, { quality: v.quality || 0, scale: v.quality === 1 ? 0.75 : 1, lowTime: 0, look: v.look === undefined ? 1 : v.look });
    w.resize();
    w.runtime.active = false;
    if (v.keep) { /* Eule bleibt, wo die Simulation sie hingebracht hat */ } else if (v.perch) perch(v.perch[0], v.perch[1], yawTo([v.perch[0], 0, v.perch[1]], [v.look3[0], 0, v.look3[1]]), v.maxY);
    else if (v.pos) fly(v.pos, v.yaw);
    else if (v.at) fly([v.at[0], w.physicalSurface(v.at[0], v.at[1]) + v.alt, v.at[1]], yawTo([v.at[0], 0, v.at[1]], [v.look3[0], 0, v.look3[1]]));
    Object.assign(w.anim, { flap: 0, fold: F.perched ? 1 : 0, phase: 0, brake: 0, attackUntil: 0 }, v.anim || {});
    Object.assign(w.camera, { cam: null, target: null, distance: null, viewMode: v.viewMode || 0, orbit: v.orbit || 0, elevation: v.elevation || 0, drag: false, idle: 0 });
    if (v.sim !== undefined) w.runtime.simTime = v.sim;
    window.__job = true; window.__shot = null;
  };
};

const fnv = buf => { let a = 2166136261 >>> 0; for (let i = 0; i < buf.length; i++) a = Math.imul(a ^ buf[i], 16777619) >>> 0; return a.toString(16).padStart(8, '0'); };
// PNG (RGB) aus vormultiplizierten Leinwand-Pixeln, wo durchsichtig: der Himmel des CSS (nur alter Look, ohne Nachbearbeitung)
function png(rgba, w, h) {
  const chunk = (type, data) => { const len = Buffer.alloc(4), crc = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type, 'ascii'), data]); len.writeUInt32BE(data.length); crc.writeUInt32BE(zlib.crc32(td)); return Buffer.concat([len, td, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, o = y * (w * 3 + 1) + 1 + x * 3, k = 1 - rgba[i + 3] / 255;
    for (let c = 0; c < 3; c++) raw[o + c] = Math.min(255, Math.round(rgba[i + c] + k * [11, 30, 64][c]));
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}
async function shot(page, v) {
  await page.evaluate(x => window.__shotAt(x), v);
  await page.clock.runFor(16);
  const s = await page.evaluate(() => window.__shot);
  if (!s) return { error: 'kein Frame gelaufen' };
  const bottomUp = Buffer.from(s.px, 'base64'), row = s.w * 4, px = Buffer.alloc(bottomUp.length);
  for (let y = 0; y < s.h; y++) bottomUp.copy(px, y * row, (s.h - 1 - y) * row, (s.h - y) * row);
  return { px, hash: fnv(px), w: s.w, h: s.h, frames: s.frames, glError: s.glError };
}

module.exports = { PRE, shot, png, W, H, DT, OUT };

// Neue Seite mit eigenen Startskripten (Blume aus, alter Spielstand), gestartet wie ein Spieler, mit PRE.
async function page2(browser, inits = []) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  for (const s of inits) await ctx.addInitScript(s.fn, s.arg);
  const page = await ctx.newPage(), errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.goto(fileUrl('inst.html'));
  await page.waitForFunction(() => window.__wickwood, null, { timeout: 60000 });
  await page.click('#start'); await page.evaluate(PRE); await page.clock.runFor(16);
  return { ctx, page, errors };
}
const NO_FLOWER = { fn: () => { window.__WW_FLOWER__ = false; } };
// nur beim ersten Laden: beim Neuladen bleibt, was das Spiel inzwischen gespeichert hat
const SAVE = raw => ({ fn: r => { if (!localStorage.getItem('wickwood.living.v1')) localStorage.setItem('wickwood.living.v1', r); }, arg: raw });

// Was das Spiel ausmacht: Eule, Kamera, Bewohner und Tiere, Fundstuecke ausser der Blume.
const SNAP = () => {
  const { w, F, L } = window.__t, s = L.state;
  return JSON.stringify({ F: [F.pos, F.yaw, F.pitch, F.bank, F.speed, F.perched], cam: w.camera.cam, agents: s.agents,
    items: s.items.filter(i => i.id !== 'flower'), fox: [s.foxMode, s.foxCount, s.returned] });
};
// Teil E auf beiden Seiten gleich: an der Blume greifen (ohne Blume greift das ins Leere), 6 s fliegen, loslassen,
// die Feder holen und im Nest ablegen
const SEQ = reach => {
  const { w, F, L, step, fly, grab } = window.__t;
  w.runtime.active = true;
  fly(reach.p, reach.yaw, 0); L.update(1 / 60); L.interact();
  const held = L.state.held;
  fly([reach.p[0] + 1, w.physicalSurface(reach.p[0] + 1, reach.p[2] - 2) + 6, reach.p[2] - 2], 0.1, 10);
  for (let i = 0; i < 360; i++) step([0.05, i < 150 ? 0.2 : 0, i < 150]);
  const flown = window.__snap();
  L.interact();
  const feather = grab('feather');
  Object.assign(F, { pos: w.home.slice(), perched: true, speed: 0, walkVelocity: 0, yaw: 0, pitch: 0, bank: 0, landTarget: null, autoLand: false });
  L.interact();
  for (let i = 0; i < 120; i++) L.update(1 / 60);
  return { held, feather, flown, nest: window.__snap(), save: localStorage.getItem('wickwood.living.v1') };
};

if (require.main === module) (async () => {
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
    fs.writeFileSync(path.join(OUT, 'blume_' + name + '.png'), png(r.px, r.w, r.h));
    return r;
  };

  // ---- A: die Blume steht frei am Baum -----------------------------------------------------------------------------
  out.flower = await page.evaluate(() => {
    const { w, item } = window.__t, f = item('flower'), s = w.walkSupport(f.pos[0], f.pos[2], f.pos[1] + 0.5, true);
    return { ...f, support: s && s.name, supportY: s && s.y, inside: w.inside([f.pos[0], f.pos[1] + 0.06, f.pos[2]]),
      tree: Math.hypot(f.pos[0] + 28, f.pos[2] - 35) };
  });
  const fp = out.flower.pos;
  // ein Punkt in der Luft, von dem aus die Blume greifbar ist (fuer Teil E, bevor sich hier etwas bewegt)
  const reach = await page.evaluate(() => {
    const { w, L, fly, yawTo, item } = window.__t, it = item('flower');
    for (let k = 0; k < 12; k++) for (const hh of [0.6, 1.2]) {
      const a = k / 12 * 6.283, p = [it.pos[0] + Math.cos(a) * 1.2, it.pos[1] + hh, it.pos[2] + Math.sin(a) * 1.2];
      if (w.solid(p)) continue;
      fly(p, yawTo(p, it.pos), 0); L.update(1 / 60);
      if (L.state.nearest === 'flower') return { p, yaw: yawTo(p, it.pos) };
    }
    return null;
  });
  check(!!reach, 'A: kein Punkt, von dem aus die Blume greifbar ist');
  check(out.flower.name === 'Schimmerblume' && !out.flower.stored && !out.flower.carried, 'A: Blume fehlt oder ist nicht frei');
  check(out.flower.support === 'Boden' && near(out.flower.supportY, fp[1], 0.01) && !out.flower.inside, 'A: Blume steht nicht frei auf dem Boden');
  check(out.flower.tree < 10, 'A: Blume nicht am alten Baum (' + out.flower.tree.toFixed(1) + ' m)');

  const NEAR = { perch: [fp[0] + 1.3, fp[2] - 2.4], look3: [fp[0], fp[2]], orbit: 0.5, elevation: -0.1, sim: 5 };
  await save('nah', NEAR);
  await save('baum', { at: [fp[0] + 4, fp[2] - 12], alt: 4, look3: [fp[0], fp[2]], sim: 5 });
  await save('nah_alt', { ...NEAR, look: 0 });

  // ---- B: Partikel nur im Flug mit Blume ---------------------------------------------------------------------------
  out.only = await page.evaluate(() => {
    const { w, F, L, step, fly, perch, grab, item, counts } = window.__t, r = {}, fp = item('flower').pos;
    const diff = c => counts().map((v, i) => v - c[i]);
    w.runtime.active = true;
    fly([fp[0] + 3, w.physicalSurface(fp[0] + 3, fp[2] - 20) + 8, fp[2] - 20], 0, 10);
    for (let i = 0; i < 120; i++) step([0, 0, true]);
    r.withoutFlower = counts();
    r.grabbed = grab('flower');
    perch(fp[0] + 1, fp[2] - 1.5, 0);
    let c = counts();
    for (let i = 0; i < 120; i++) step([0, 0, false]);
    for (let i = 0; i < 120; i++) step([0, 0.7, false]);
    r.perched = diff(c); r.stillPerched = F.perched; r.stillHeld = L.state.held;
    fly([fp[0] + 2, w.physicalSurface(fp[0] + 2, fp[2] - 10) + 10, fp[2] - 10], 0, 10);
    w.anim.flap = 0; c = counts();
    for (let i = 0; i < 120; i++) step([0, 0, false]);
    r.glide = diff(c);
    w.anim.flap = 0.64; c = counts();
    for (let i = 0; i < 60; i++) step([0, 0, true]);
    r.flap = diff(c);
    w.graphics.quality = 1; w.anim.flap = 0.64; c = counts();
    for (let i = 0; i < 60; i++) step([0, 0, true]);
    r.flapLow = diff(c); w.graphics.quality = 0;
    return r;
  });
  const o = out.only;
  check(o.withoutFlower.every(v => v === 0), 'B: Partikel ohne Blume: ' + o.withoutFlower);
  check(o.grabbed, 'B: Blume nicht gegriffen');
  check(o.perched.every(v => v === 0) && o.stillPerched && o.stillHeld === 'flower', 'B: Partikel im Sitzen/Watscheln: ' + o.perched);
  check(near(o.glide[0], 80, 1) && near(o.glide[1], 6, 1), 'B: Gleiten 2 s: ' + o.glide + ' statt 80/6');
  check(near(o.flap[0], 120, 1) && near(o.flap[1], 7, 1), 'B: Fluegelschlag 1 s: ' + o.flap + ' statt 120/7');
  check(near(o.flapLow[0], 60, 1) && near(o.flapLow[1], 3.5, 1), 'B: Niedrig 1 s: ' + o.flapLow + ' statt 60/3-4');

  // ---- Flug fuer die Bilder und Teil C: greifen, 3 s Fluegelschlag Richtung Dorf, 5 s gleiten ----------------------
  out.flight = await page.evaluate(() => {
    const { w, F, L, step, fly, item, counts } = window.__t, fp = [-25, 0, 27.5];
    fly([fp[0] + 1, w.physicalSurface(fp[0], fp[2]) + 6, fp[2] - 2], 0.1, 10);
    for (let i = 0; i < 180; i++) step([0.05, 0.2, true]);
    for (let i = 0; i < 300; i++) step([-0.1, 0, false]);
    return { held: L.state.held, counts: counts(), pos: F.pos, t: w.runtime.simTime };
  });
  check(out.flight.held === 'flower', 'Flug: Blume nicht mehr in den Krallen');
  await save('flug', { keep: true, orbit: 2.5, elevation: 0.2, anim: { flap: 0.3, fold: 0, phase: 1 } });
  // nah an der Spur: die Eule 3 m neben einer Blase, die vor etwa 2 s entstand, Blick auf sie
  const bub = await page.evaluate(() => {
    const { w, L } = window.__t, k = L.sparkles.kinds[1], i = (k.head - 10 + k.cap) % k.cap, d = k.data.subarray(i * 9, i * 9 + 9);
    const s = Math.min(1, (w.runtime.simTime - d[6]) / d[7]);
    return [0, 1, 2].map(j => d[j] + (d[3 + j] - d[j]) * s);
  });
  const from = [bub[0] + 2.4, bub[1] + 0.5, bub[2] + 1.8];
  await save('blasen', { pos: from, yaw: Math.atan2(bub[0] - from[0], -(bub[2] - from[2])), elevation: 0.05, anim: { flap: 0.3, fold: 0, phase: 1 } });
  await save('spur', { at: [-4, -6], alt: 7, look3: [fp[0], fp[2]], elevation: 0.35, sim: out.flight.t + 90 });
  await save('spur_niedrig', { at: [-4, -6], alt: 7, look3: [fp[0], fp[2]], elevation: 0.35, sim: out.flight.t + 90, quality: 1 });
  await save('spur_alt', { at: [-4, -6], alt: 7, look3: [fp[0], fp[2]], elevation: 0.35, sim: out.flight.t + 90, look: 0 });

  // ---- C: Landen und Liegenbleiben ---------------------------------------------------------------------------------
  out.landing = await page.evaluate(() => {
    const { w, L, step } = window.__t, bad = [];
    w.runtime.active = true; // die Bilder davor haben das Spiel angehalten
    const posAt = (d, t, bubble) => {
      const s = Math.min(1, Math.max(0, (t - d[6]) / Math.max(d[7], 0.001))), p = [0, 1, 2].map(i => d[i] + (d[3 + i] - d[i]) * s);
      const sway = Math.min(1, ((1 - s) * d[7]) / 1.5) * (bubble ? 0.32 : 0.16);
      p[0] += Math.sin(t * 1.3 + d[8] * 40) * sway; p[2] += Math.cos(t * 1.1 + d[8] * 31) * sway;
      return p;
    };
    let n = 0, maxErr = 0, surfaces = {};
    const now = w.runtime.simTime;
    for (const k of L.sparkles.kinds) for (let i = 0; i < Math.min(k.total, k.cap); i++) {
      const d = Array.from(k.data.subarray(i * 9, i * 9 + 9)), [x0, y0, , x1, y1, z1, t0, fall, seed] = d, bubble = k.name === 'bubble';
      const s = w.walkSupport(x1, z1, y0, true), ground = s ? s.y : w.physicalSurface(x1, z1);
      surfaces[s ? s.name : 'Wasser/Boden'] = (surfaces[s ? s.name : 'Wasser/Boden'] || 0) + 1;
      const lift = bubble ? (k.size[0] + (k.size[1] - k.size[0]) * ((seed * 13.7) % 1)) * 0.6 : 0.012;
      const err = Math.abs(y1 - Math.min(y0, ground + lift)), v = fall > 0 ? (y0 - y1) / fall : null;
      maxErr = Math.max(maxErr, err);
      if (err > 0.01) bad.push(k.name + i + ' landet ' + err.toFixed(3) + ' m daneben');
      if (v !== null && (v < k.speed[0] - 1e-3 || v > k.speed[1] + 1e-3)) bad.push(k.name + i + ' faellt mit ' + v.toFixed(2) + ' m/s');
      if (!(t0 <= now)) bad.push(k.name + i + ' aus der Zukunft');
      // Bahn: nie unter dem Landepunkt, zum Schluss genau dort und dann still
      const end = t0 + fall;
      for (const t of [t0, t0 + fall / 3, t0 + fall * 0.9]) if (posAt(d, t, bubble)[1] < y1 - 1e-6) bad.push(k.name + i + ' unter dem Boden');
      for (const t of [end, end + 1, end + 600]) { const p = posAt(d, t, bubble); if (p[0] !== x1 || p[1] !== y1 || p[2] !== z1) bad.push(k.name + i + ' liegt nicht still'); }
      n++;
    }
    // loslassen und 60 s weiter: keine neuen, die alten unveraendert
    const before = L.sparkles.kinds.map(k => Array.from(k.data.subarray(0, Math.min(k.total, k.cap) * 9)).join());
    const totals = L.sparkles.kinds.map(k => k.total);
    L.interact();
    for (let i = 0; i < 3600; i++) step([0, 0, false]);
    const same = L.sparkles.kinds.every((k, j) => k.total === totals[j] && Array.from(k.data.subarray(0, Math.min(k.total, k.cap) * 9)).join() === before[j]);
    return { n, maxErr, surfaces, nBad: bad.length, bad: bad.slice(0, 5), same, heldAfter: L.state.held };
  });
  const lc = out.landing;
  check(lc.n > 500 && lc.nBad === 0, 'C: ' + lc.nBad + ' Fehler: ' + lc.bad.join(' | '));
  check(lc.same && lc.heldAfter === null, 'C: nach dem Loslassen neue oder veraenderte Partikel');

  // ---- D: Obergrenze -------------------------------------------------------------------------------------------------
  out.cap = await page.evaluate(() => {
    const { w, L, fly, grab } = window.__t;
    w.runtime.active = true;
    const grabbed = grab('flower'), p = [-10, w.physicalSurface(-10, -40) + 12, -40];
    for (let i = 0; i < 3900; i++) { fly(p, 0, 0); w.anim.flap = 0.64; w.runtime.simTime += 1 / 60; L.update(1 / 60); }
    return { grabbed, kinds: L.sparkles.kinds.map(k => ({ name: k.name, total: k.total, cap: k.cap, head: k.head })) };
  });
  check(out.cap.grabbed, 'D: Blume nicht wieder gegriffen');
  for (const k of out.cap.kinds) check(k.total > k.cap && k.head === k.total % k.cap, 'D: Obergrenze ' + JSON.stringify(k));

  // ---- E: die Blume aendert nichts am Spiel ----------------------------------------------------------------------------
  const A = await page2(browser), B = await page2(browser, [NO_FLOWER]);
  const run = async x => { await x.page.evaluate(src => { window.__snap = eval('(' + src + ')'); }, SNAP.toString()); return x.page.evaluate(SEQ, reach); };
  const ea = await run(A), eb = await run(B);
  out.same = { heldA: ea.held, heldB: eb.held, featherA: ea.feather, featherB: eb.feather, flown: ea.flown === eb.flown, nest: ea.nest === eb.nest };
  check(ea.held === 'flower' && eb.held === null, 'E: Greifen ' + ea.held + ' / ' + eb.held);
  check(ea.feather && eb.feather, 'E: Feder nicht gegriffen');
  check(out.same.flown, 'E: Flug mit Blume anders als ohne');
  check(out.same.nest, 'E: Feder im Nest mit Blume anders als ohne');
  if (!out.same.flown) out.same.diff = [ea.flown.slice(0, 300), eb.flown.slice(0, 300)];

  // ---- F/G: alter Spielstand (aus Seite B, ohne Blume), Blume ins Nest, Neuladen ---------------------------------------
  const C = await page2(browser, [SAVE(eb.save)]), D = await page2(browser, [NO_FLOWER, SAVE(eb.save)]);
  const settle = s => s.page.evaluate(() => { for (let i = 0; i < 120; i++) window.__t.L.update(1 / 60); return window.__t.L.state.items; });
  const ic = await settle(C), id = await settle(D);
  const strip = items => JSON.stringify(items.filter(i => i.id !== 'flower'));
  check(strip(ic) === strip(id), 'F: alter Spielstand laedt mit Blume anders als ohne');
  check(ic.find(i => i.id === 'feather').stored && ic.find(i => i.id === 'flower') && !ic.find(i => i.id === 'flower').stored, 'F: Feder nicht im Nest oder Blume fehlt');
  out.nest = await C.page.evaluate(() => {
    const { w, F, L, step, fly, grab, item, counts } = window.__t;
    w.runtime.active = true;
    const grabbed = grab('flower');
    fly([-24, w.physicalSurface(-24, 20) + 6, 20], 0, 10);
    for (let i = 0; i < 120; i++) step([0, 0.1, true]);
    const made = counts();
    Object.assign(F, { pos: w.home.slice(), perched: true, speed: 0, walkVelocity: 0, yaw: 0, pitch: 0, bank: 0, landTarget: null, autoLand: false });
    L.interact();
    for (let i = 0; i < 120; i++) L.update(1 / 60);
    const f = item('flower'), a = Math.atan2(f.pos[2] - w.home[2], f.pos[0] - w.home[0]);
    return { grabbed, made, stored: f.stored, angle: a, r: Math.hypot(f.pos[0] - w.home[0], f.pos[2] - w.home[2]), feather: item('feather').pos };
  });
  check(out.nest.grabbed && out.nest.made[0] > 0 && out.nest.stored, 'F: Blume nicht im Nest abgelegt ' + JSON.stringify(out.nest));
  check(near(out.nest.angle, Math.PI / 5, 0.01) && near(out.nest.r, 1.05, 0.01), 'F: Blume nicht auf ihrem Nestplatz: ' + out.nest.angle.toFixed(3) + ' rad, ' + out.nest.r.toFixed(3) + ' m');
  check(JSON.stringify(out.nest.feather) === JSON.stringify(id.find(i => i.id === 'feather').pos), 'F: Feder hat ihren Nestplatz verloren');
  await C.page.reload();
  await C.page.waitForFunction(() => window.__ww);
  out.reload = await C.page.evaluate(() => {
    const w = window.__ww, raw = JSON.parse(localStorage.getItem('wickwood.living.v1'));
    return { totals: w.Living.sparkles.kinds.map(k => k.total), flower: w.Living.state.items.find(i => i.id === 'flower'), version: raw.version, ids: raw.items.map(i => i.id) };
  });
  check(out.reload.totals.every(v => v === 0), 'G: nach dem Neuladen noch Partikel: ' + out.reload.totals);
  check(out.reload.flower && out.reload.flower.stored, 'G: Blume nach dem Neuladen nicht mehr im Nest');
  check(out.reload.version === 1 && out.reload.ids.join() === 'key,gem,feather,coin,gem2,flower', 'G: Spielstand ' + JSON.stringify(out.reload));

  // ---- H: Konsole --------------------------------------------------------------------------------------------------------
  out.errors = [...errors, ...A.errors, ...B.errors, ...C.errors, ...D.errors];
  check(!out.errors.length, 'H: ' + out.errors.length + ' Konsolenmeldungen: ' + out.errors.slice(0, 3).join(' | '));
  fs.writeFileSync(path.join(OUT, 'res_flower.json'), JSON.stringify(out, null, 1));
  const k = out.cap.kinds;
  console.log(problems.length ? 'FEHLER: ' + problems.join('; ')
    : 'OK: ' + lc.n + ' Partikel gelandet (hoechstens ' + (lc.maxErr * 100).toFixed(2) + ' cm daneben), Obergrenze ' + k[0].cap + '/' + k[1].cap + ', Spiel gleich, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  await browser.close();
  process.exit(problems.length ? 1 : 0);
})();
