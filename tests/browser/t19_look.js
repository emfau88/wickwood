// Look 1 (V0.3.6): Bilder im neuen Look, Rueckfall, Himmel. Nur gegen den Build (die Referenz V0.3.4 hat keinen Look 1).
//
// 1. Elf feste Ansichten (die acht aus t14 plus drei Nahaufnahmen der Eule), je ein Frame im Look 1 und einer im
//    alten Look (graphics.look 0), wie t14 bei angehaltener Uhr mit dt = 0 und gl.readPixels direkt danach.
//    Soll: jedes Bild hat Inhalt (mindestens 256 Farben), Look 1 unterscheidet sich in jeder Ansicht vom alten Look,
//    keine zwei Ansichten gleich, kein GL-Fehler, genau ein Frame je Auftrag. Look 1 ist wiederholbar (die erste Ansicht
//    zweimal hintereinander: gleiche Bytes). Qualitaet Niedrig (ohne Nachbearbeitung und Mondschatten) zeichnet anders als Auto.
//    window.__wickwood.look meldet Look 1 mit Nachbearbeitung und Mondschatten.
// 2. Rueckfall: (a) Framebuffer gehen nicht (checkFramebufferStatus meldet Fehler): das Spiel zeichnet weiter im Look 1,
//    nur ohne Nachbearbeitung und ohne Mondschatten, mit genau zwei Warnungen dazu. (b) Der Shader von Look 1
//    uebersetzt nicht: das Spiel zeichnet im alten Look, Bild fuer Bild wie Teil 1 im alten Look, eine Warnung.
// 3. Himmel: der Verlauf aus sky.frag.glsl gleich dem CSS-Verlauf #sky aus styles.css, hoechstens 1/255 Abweichung,
//    bei Handy quer, Handy hoch und Rechner.
// 0 Konsolenfehler; Warnungen nur die erwarteten aus Teil 2.
// Schreibt res_look.json und Bilder look1_<ansicht>.png / look0_<ansicht>.png (Himmel im alten Look wie im Spiel: der
// CSS-Verlauf hinter der Leinwand) in das aktuelle Verzeichnis.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { launch, open, freezeTime, fileUrl } = require('../lib');
const { VIEWS, OWL_VIEWS } = require('./views');
freezeTime();

const W = 960, H = 540;
const SRC = path.join(__dirname, '..', '..', 'src');

// Im Browser, wie t14: Huelle um requestAnimationFrame, Ansicht setzen, Leinwand nach dem naechsten Frame lesen.
// window.__setup = { look, quality } gilt fuer den naechsten Auftrag.
const PRE = () => {
  const w = window.__ww, F = w.flight, canvas = document.getElementById('game'), gl = canvas.getContext('webgl2');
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
  const yawTo = (from, to) => Math.atan2(to[0] - from[0], -(to[1] - from[1]));
  window.__place = (v, setup) => {
    const L = w.Living;
    // look undefined: der Wert, den das Spiel selbst gewaehlt hat (Rueckfall-Test)
    Object.assign(w.graphics, { quality: setup.quality, scale: setup.quality === 1 ? 0.75 : 1, lowTime: 0 });
    if (setup.look !== undefined) w.graphics.look = setup.look;
    w.resize();
    w.runtime.active = false;
    w.input.keys = {}; Object.assign(w.input.touch, { x: 0, y: 0, flap: false });
    if (v.living) {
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

const fnv = buf => { let a = 2166136261 >>> 0; for (let i = 0; i < buf.length; i++) a = Math.imul(a ^ buf[i], 16777619) >>> 0; return a.toString(16).padStart(8, '0'); };

// Himmel wie #sky in styles.css (dieselbe Rechnung wie sky.frag.glsl), fuer die PNG-Bilder des alten Looks.
const C = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
const STOPS = [[0, C('31578a')], [0.26, C('18355f')], [0.68, C('0b1e40')], [1, C('07122b')]];
function cssSky(x, y, w, h) {
  const t = Math.min(1, Math.hypot((x / w - 0.68) / 0.68, (y / h - 0.24) / 0.76) * Math.SQRT1_2);
  let i = 0; while (i < STOPS.length - 2 && t > STOPS[i + 1][0]) i++;
  const [t0, a] = STOPS[i], [t1, b] = STOPS[i + 1], k = (t - t0) / (t1 - t0);
  return a.map((v, c) => v + (b[c] - v) * k);
}
// PNG (RGB) aus vormultiplizierten Leinwand-Pixeln; wo die Leinwand durchsichtig ist, der CSS-Himmel dahinter.
function png(rgba, w, h) {
  const chunk = (type, data) => { const len = Buffer.alloc(4), crc = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type, 'ascii'), data]); len.writeUInt32BE(data.length); crc.writeUInt32BE(zlib.crc32(td)); return Buffer.concat([len, td, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, o = y * (w * 3 + 1) + 1 + x * 3, k = 1 - rgba[i + 3] / 255, bg = k ? cssSky(x + 0.5, y + 0.5, w, h) : null;
    for (let c = 0; c < 3; c++) raw[o + c] = Math.min(255, Math.round(rgba[i + c] + (k ? bg[c] * k : 0)));
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 6 })), chunk('IEND', Buffer.alloc(0))]);
}

async function render(page, v, setup) {
  await page.evaluate(([v, s]) => window.__place(v, s), [v, setup]);
  await page.clock.runFor(16);
  const s = await page.evaluate(() => window.__shot);
  if (!s) return { error: 'kein Frame gelaufen' };
  const bottomUp = Buffer.from(s.px, 'base64'), row = s.w * 4, px = Buffer.alloc(bottomUp.length);
  for (let y = 0; y < s.h; y++) bottomUp.copy(px, y * row, (s.h - 1 - y) * row, (s.h - y) * row);
  const colours = new Set(); for (let i = 0; i < px.length; i += 4) colours.add(px.readUInt32LE(i));
  return { px, hash: fnv(px), w: s.w, h: s.h, frames: s.frames, glError: s.glError, colours: colours.size };
}

async function start(browser, initScript) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  if (initScript) await ctx.addInitScript(initScript);
  const page = await ctx.newPage();
  const errors = [], warnings = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); if (m.type() === 'warning') warnings.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  return { ctx, page, errors, warnings };
}

(async () => {
  const t0 = Date.now(), problems = [], out = { size: [W, H], views: [] };
  const check = (ok, msg) => { if (!ok) problems.push(msg); };
  const browser = await launch();

  // ---- Teil 1: Bilder ----------------------------------------------------------------------------------------------
  const { page, errors } = await open(browser, { viewport: { width: W, height: H } });
  await page.evaluate(PRE);
  await page.clock.runFor(16);
  out.status = await page.evaluate(() => window.__wickwood.look);
  check(out.status && out.status.look === 1 && out.status.post && out.status.shadow, 'Look 1 nicht vollstaendig aktiv: ' + JSON.stringify(out.status));
  const AUTO = { look: 1, quality: 0 }, OLD = { look: 0, quality: 0 }, LOW = { look: 1, quality: 1 };
  const look0 = {};
  // wiederholbar: die erste Ansicht vorab einmal (vor 'figuren', das die lebendige Welt weiterrechnet)
  const first = await render(page, VIEWS[0], AUTO);
  for (const v of [...VIEWS, ...OWL_VIEWS]) {
    const a = await render(page, v, AUTO), b = await render(page, { ...v, living: 0 }, OLD);
    for (const [r, tag] of [[a, 'Look 1'], [b, 'alter Look']]) {
      if (r.error) { problems.push(v.name + ' ' + tag + ': ' + r.error); continue; }
      check(r.frames === 1, v.name + ' ' + tag + ': ' + r.frames + ' Frames statt 1');
      check(!r.glError, v.name + ' ' + tag + ': GL-Fehler ' + r.glError);
      check(r.w === W && r.h === H, v.name + ' ' + tag + ': Leinwand ' + r.w + 'x' + r.h);
      check(r.colours >= 256, v.name + ' ' + tag + ': nur ' + r.colours + ' Farben');
    }
    if (a.error || b.error) continue;
    check(a.hash !== b.hash, v.name + ': Look 1 gleich dem alten Look');
    look0[v.name] = b.hash;
    out.views.push({ name: v.name, look1: a.hash, look0: b.hash, colours1: a.colours, colours0: b.colours });
    fs.writeFileSync('look1_' + v.name + '.png', png(a.px, a.w, a.h));
    fs.writeFileSync('look0_' + v.name + '.png', png(b.px, b.w, b.h));
  }
  const h1 = out.views.map(r => r.look1);
  check(new Set(h1).size === h1.length, 'zwei Ansichten im Look 1 mit gleichem Hash');
  out.repeat = first.hash === out.views[0].look1;
  check(out.repeat, 'Look 1 nicht wiederholbar: ' + VIEWS[0].name + ' ' + first.hash + ' und ' + out.views[0].look1);
  // Qualitaet Niedrig
  out.low = [];
  for (const v of [VIEWS[0], VIEWS[3]]) {
    const r = await render(page, v, LOW);
    if (r.error) { problems.push(v.name + ' Niedrig: ' + r.error); continue; }
    const auto = out.views.find(x => x.name === v.name).look1;
    check(!r.glError && r.frames === 1 && r.colours >= 256, v.name + ' Niedrig: Bild fehlerhaft');
    check(r.hash !== auto, v.name + ' Niedrig: gleich Auto (Nachbearbeitung nicht abgeschaltet?)');
    out.low.push({ name: v.name, hash: r.hash, size: [r.w, r.h] });
    fs.writeFileSync('look1_niedrig_' + v.name + '.png', png(r.px, r.w, r.h));
  }
  out.errors = errors;
  check(!errors.length, errors.length + ' Konsolenfehler/-warnungen im Look 1: ' + errors.slice(0, 3).join(' | '));
  await page.context().close();

  // ---- Teil 2: Rueckfall ---------------------------------------------------------------------------------------------
  const fallback = async (name, initScript, want) => {
    const s = await start(browser, initScript);
    await s.page.goto(fileUrl('inst.html'));
    await s.page.waitForFunction(() => window.__ww, null, { timeout: 60000 });
    await s.page.evaluate(PRE);
    await s.page.clock.runFor(16);
    const r = await render(s.page, VIEWS[0], { quality: 0 });
    const status = await s.page.evaluate(() => window.__wickwood.look);
    const res = { name, status, hash: r.hash, colours: r.colours, errors: s.errors, warnings: s.warnings };
    check(!r.error && r.frames === 1 && !r.glError && r.colours >= 256, name + ': Bild fehlerhaft');
    check(!s.errors.length, name + ': ' + s.errors.length + ' Konsolenfehler: ' + s.errors.slice(0, 2).join(' | '));
    check(s.warnings.length === want.warnings.length && want.warnings.every((p, i) => s.warnings[i].startsWith(p)), name + ': Warnungen ' + JSON.stringify(s.warnings));
    check(status.look === want.look && status.post === want.post && status.shadow === want.shadow, name + ': Zustand ' + JSON.stringify(status));
    if (want.sameAs) check(r.hash === want.sameAs, name + ': Bild ' + r.hash + ' statt ' + want.sameAs + ' (alter Look aus Teil 1)');
    await s.ctx.close();
    return res;
  };
  out.fallback = [
    await fallback('ohne Framebuffer', () => {
      const f = WebGL2RenderingContext.prototype.checkFramebufferStatus;
      WebGL2RenderingContext.prototype.checkFramebufferStatus = function (t) { f.call(this, t); return 0; };
    }, { look: 1, post: false, shadow: false, warnings: ['Wickwood: Mondschatten nicht verfuegbar', 'Wickwood: Nachbearbeitung abgeschaltet'] }),
    await fallback('Look-1-Shader uebersetzt nicht', () => {
      const f = WebGL2RenderingContext.prototype.shaderSource;
      WebGL2RenderingContext.prototype.shaderSource = function (s, src) { return f.call(this, s, src.includes('#define LOOK 1') ? src + '\n@' : src); };
    }, { look: 0, post: true, shadow: true, warnings: ['Wickwood: Look 1 nicht verfuegbar'], sameAs: look0[VIEWS[0].name] }),
  ];

  // ---- Teil 3: Himmel wie CSS ----------------------------------------------------------------------------------------
  const css = fs.readFileSync(path.join(SRC, 'styles.css'), 'utf8').match(/#sky \{[^}]*\}/)[0];
  const frag = fs.readFileSync(path.join(SRC, 'render/shaders/sky.frag.glsl'), 'utf8')
    .replace('#include "lib/dither.glsl"', 'vec3 dither() { return vec3(0.); }')
    .replace('outColor = vec4(c + dither(), 0.);', 'outColor = vec4(c + dither(), 1.);');
  const vert = fs.readFileSync(path.join(SRC, 'render/shaders/quad.vert.glsl'), 'utf8');
  out.sky = [];
  for (const [w, h] of [[915, 412], [412, 915], [1280, 720]]) {
    const s = await start(browser);
    await s.page.setViewportSize({ width: w, height: h });
    await s.page.setContent(`<style>body{margin:0}${css} canvas{position:absolute;inset:0;width:100%;height:100%}</style><div id="sky"></div>`);
    const shotCss = await s.page.screenshot();
    await s.page.evaluate(([vs, fsrc]) => {
      const c = document.createElement('canvas'); c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
      const gl = c.getContext('webgl2', { antialias: false });
      const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fsrc)); gl.linkProgram(p); gl.useProgram(p);
      gl.uniform2f(gl.getUniformLocation(p, 'res'), c.width, c.height); gl.uniform4f(gl.getUniformLocation(p, 'moon'), 0, 0, 1, 0);
      gl.bindVertexArray(gl.createVertexArray()); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }, [vert, frag]);
    const shotGl = await s.page.screenshot();
    // Pixel vergleichen: beide Bilder im Browser dekodieren
    const diff = await s.page.evaluate(async ([a, b]) => {
      const load = async src => { const img = new Image(); img.src = 'data:image/png;base64,' + src; await img.decode(); const c = new OffscreenCanvas(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); return g.getImageData(0, 0, img.width, img.height).data; };
      const A = await load(a), B = await load(b); let max = 0, sum = 0;
      for (let i = 0; i < A.length; i += 4) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); max = Math.max(max, d); sum += d; }
      return { max, mean: sum / (A.length / 4) };
    }, [shotCss.toString('base64'), shotGl.toString('base64')]);
    out.sky.push({ size: [w, h], ...diff, errors: s.errors });
    check(diff.max <= 1, 'Himmel ' + w + 'x' + h + ': Abweichung bis ' + diff.max + '/255');
    await s.ctx.close();
  }

  out.secs = (Date.now() - t0) / 1000;
  fs.writeFileSync('res_look.json', JSON.stringify(out, null, 1));
  for (const r of out.views) console.log(r.name.padEnd(16), 'Look 1', r.look1, 'alt', r.look0, 'Farben', r.colours1, '/', r.colours0);
  console.log('wiederholbar', out.repeat, '· Niedrig', out.low.map(r => r.name + ' ' + r.size.join('x')).join(', '));
  for (const f of out.fallback) console.log('Rueckfall', f.name + ':', JSON.stringify(f.status), f.warnings.length, 'Warnung(en)');
  console.log('Himmel = CSS:', out.sky.map(s => s.size.join('x') + ' max ' + s.max + '/255').join(', '));
  console.log(problems.length ? 'PROBLEME\n' + problems.join('\n') : 'OK: ' + out.views.length + ' Ansichten im Look 1, Rueckfall in 2 Faellen, Himmel = CSS · ' + out.secs.toFixed(1) + ' s');
  await browser.close();
  process.exit(problems.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
