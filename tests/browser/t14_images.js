// Bildvergleich: acht feste Ansichten bei angehaltener Uhr, je ein Hash ueber die Pixel der Leinwand.
// Belegt, dass ein Umbau (ES-Module, umformatierte Shader ...) Bild fuer Bild genau dasselbe zeichnet.
//
// Ablauf je Ansicht: Eule, Kamera, Animation und Spielzeit werden ueber window.__ww gesetzt, dann laeuft genau ein
// echter Frame des Spiels (frame(): updateCamera, renderWorld mit Wasser, Muehlrad, Gluehwuermchen und Rauch,
// Living.render, renderOwl), angestossen durch einen Schritt der angehaltenen Playwright-Uhr. Der Frame laeuft mit
// dt = 0, zeichnet also genau den gesetzten Zustand. Direkt danach, noch in derselben Aufgabe des Browsers, liest
// gl.readPixels die Leinwand (preserveDrawingBuffer ist aus; spaeter waere der Puffer schon geleert). HUD und DOM
// zaehlen nicht mit. Aufloesung 960 x 540 bei DPR 1, Qualitaet Auto, Skalierung 1, Ton aus, alter Look (graphics.look 0).
//
// Schreibt res_images.json (je Ansicht FNV-1a-Hash ueber die RGBA-Bytes, Zeilen von oben nach unten, dazu Groesse,
// Zeichenaufrufe, Dreiecke und Zahl der Farben) und img_<name>.png zum Ansehen in das aktuelle Verzeichnis.
// Exit 1 bei Konsolenfehlern, GL-Fehlern, leeren oder doppelten Bildern oder wenn nicht genau ein Frame lief.
'use strict';
const { launch, open, freezeTime } = require('../lib');
freezeTime(); // kein Frame in Echtzeit, siehe tests/lib.js
const fs = require('fs'), zlib = require('zlib');

const W = 960, H = 540;
const { VIEWS } = require('./views'); // acht feste Ansichten, auch fuer t19_look.js

// Im Browser: Ansicht setzen und Leinwand nach dem naechsten Frame lesen.
const PRE = () => {
  const w = window.__ww, F = w.flight, canvas = document.getElementById('game'), gl = canvas.getContext('webgl2');
  // Feste Groesse und Qualitaet: keine adaptive Aufloesung (sie laeuft ohnehin nur bei runtime.active).
  // look 0: ab V0.3.6 zeichnet der Build damit genau wie V0.3.4 (Look 1 prueft t19_look.js); die Referenz kennt das Feld nicht.
  Object.assign(w.graphics, { quality: 0, scale: 1, lowTime: 0, look: 0 }); w.resize();
  const b64 = px => { let s = ''; for (let i = 0; i < px.length; i += 0x8000) s += String.fromCharCode.apply(null, px.subarray(i, i + 0x8000)); return btoa(s); };
  // Jeder Frame des Spiels endet mit requestAnimationFrame(render). Ab hier laeuft render durch diese Huelle:
  // Liegt ein Auftrag an, bekommt der Frame dt = 0 und die Leinwand wird gleich danach gelesen.
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = cb => raf.call(window, now => {
    if (!window.__job) return cb(now);
    window.__job = false;
    w.runtime.last = now; // dt = 0
    const f0 = w.runtime.frame;
    cb(now);
    const px = new Uint8Array(canvas.width * canvas.height * 4);
    gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, px);
    window.__shot = { frames: w.runtime.frame - f0, w: canvas.width, h: canvas.height, draws: w.metrics.draws, tris: w.metrics.tris, glError: gl.getError(), px: b64(px) };
  });
  const yawTo = (from, to) => Math.atan2(to[0] - from[0], -(to[1] - from[1]));
  window.__place = v => {
    const L = w.Living;
    w.runtime.active = false; // kein move(), kein Living.update() im Frame
    w.input.keys = {}; Object.assign(w.input.touch, { x: 0, y: 0, flap: false });
    if (v.living) { // lebendige Welt mit festem Schritt weiterrechnen, die Eule steht dabei schon am Ort
      F.pos = [v.at[0], w.physicalSurface(v.at[0], v.at[1]) + v.alt, v.at[1]];
      for (let i = 0; i < v.living * 60; i++) L.update(1 / 60);
    }
    const perched = !!v.home, pos = perched ? w.home.slice() : [v.at[0], w.physicalSurface(v.at[0], v.at[1]) + v.alt, v.at[1]];
    Object.assign(F, { pos, yaw: yawTo([pos[0], pos[2]], v.look), pitch: 0, bank: 0, speed: perched ? 0 : 9.5, perched, landTarget: null, autoLand: false,
      walkPhase: v.walk ? v.walk.phase : 0, walkBlend: v.walk ? v.walk.blend : 0, walkSurface: 'Nest', walkVelocity: 0 });
    Object.assign(w.anim, { flap: 0, fold: perched ? 1 : 0, phase: 0, brake: 0, attackUntil: 0 }, v.anim || {});
    Object.assign(w.camera, { cam: null, target: null, distance: null, viewMode: v.viewMode || 0, orbit: v.orbit || 0, elevation: v.elevation || 0, drag: false, idle: 0 });
    w.runtime.simTime = v.sim;
    window.__job = true; window.__shot = null;
  };
};

// FNV-1a (32 Bit) ueber Bytes
const fnv = buf => { let a = 2166136261 >>> 0; for (let i = 0; i < buf.length; i++) a = Math.imul(a ^ buf[i], 16777619) >>> 0; return a.toString(16).padStart(8, '0'); };
// PNG zum Ansehen (RGB, 8 Bit, ohne Filter) mit zlib aus Node. Die Leinwand ist dort durchsichtig, wo nichts gezeichnet
// wird; im Spiel liegt dahinter der Himmelsverlauf aus CSS (#sky). Im PNG steht dort einfarbig #0b1e40.
// Die Leinwand-Pixel sind vormultipliziert (premultipliedAlpha), also: Bild + Hintergrund * (1 - Alpha).
function png(rgba, w, h) {
  const chunk = (type, data) => { const len = Buffer.alloc(4), crc = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type, 'ascii'), data]); len.writeUInt32BE(data.length); crc.writeUInt32BE(zlib.crc32(td)); return Buffer.concat([len, td, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const bg = [0x0b, 0x1e, 0x40], raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, o = y * (w * 3 + 1) + 1 + x * 3, k = 1 - rgba[i + 3] / 255;
    for (let c = 0; c < 3; c++) raw[o + c] = Math.min(255, Math.round(rgba[i + c] + bg[c] * k));
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}

(async () => {
  const t0 = Date.now();
  const browser = await launch();
  const { page, errors } = await open(browser, { viewport: { width: W, height: H } });
  const gpu = await page.evaluate(() => { const gl = document.getElementById('game').getContext('webgl2'), e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); });
  await page.evaluate(PRE);
  await page.clock.runFor(16); // der beim Laden angemeldete Frame laeuft noch ohne Huelle; danach ist sie aktiv
  const out = { size: [W, H], gpu, views: [], errors };
  const problems = [];
  for (const v of VIEWS) {
    await page.evaluate(v => window.__place(v), v);
    await page.clock.runFor(16);
    const s = await page.evaluate(() => window.__shot);
    if (!s) { problems.push(v.name + ': kein Frame gelaufen'); continue; }
    if (s.frames !== 1) problems.push(v.name + ': ' + s.frames + ' Frames statt 1');
    if (s.glError) problems.push(v.name + ': GL-Fehler ' + s.glError);
    if (s.w !== W || s.h !== H) problems.push(v.name + ': Leinwand ' + s.w + 'x' + s.h + ' statt ' + W + 'x' + H);
    const bottomUp = Buffer.from(s.px, 'base64'), row = s.w * 4, px = Buffer.alloc(bottomUp.length);
    for (let y = 0; y < s.h; y++) bottomUp.copy(px, y * row, (s.h - 1 - y) * row, (s.h - y) * row);
    const colours = new Set(); for (let i = 0; i < px.length; i += 4) colours.add(px.readUInt32LE(i));
    if (colours.size < 256) problems.push(v.name + ': nur ' + colours.size + ' Farben, Bild leer?');
    out.views.push({ name: v.name, hash: fnv(px), size: [s.w, s.h], draws: s.draws, tris: s.tris, colours: colours.size });
    fs.writeFileSync('img_' + v.name + '.png', png(px, s.w, s.h));
  }
  const hashes = out.views.map(r => r.hash);
  if (new Set(hashes).size !== hashes.length) problems.push('zwei Ansichten mit gleichem Hash');
  if (errors.length) problems.push(errors.length + ' Konsolenfehler/-warnungen');
  fs.writeFileSync('res_images.json', JSON.stringify(out, null, 1));
  for (const r of out.views) console.log(r.name.padEnd(16), r.hash, r.size.join('x'), 'draws', r.draws, 'tris', r.tris, 'Farben', r.colours);
  console.log('GPU', gpu, '·', ((Date.now() - t0) / 1000).toFixed(1), 's');
  if (problems.length) console.log('PROBLEME\n' + problems.join('\n'));
  await browser.close();
  process.exit(problems.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
