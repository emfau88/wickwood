// Leistung im Wechsel: Referenz V0.3.4 gegen den Build (ARCHITEKTUR_PLAN.md 4.2/4.3). Nur bei ruhigem Rechner aussagekraeftig.
//   node tests/perf.js               Referenz, Build, Referenz, Build (2 Laeufe je Ziel, etwa 5 min)   (npm run test:perf)
//   node tests/perf.js --rounds 3    3 Laeufe je Ziel
//   node tests/perf.js --self        Referenz gegen Referenz: zeigt, wie stark die Messung von selbst streut
//   node tests/perf.js --blume       der Build fliegt die Route mit der Schimmerblume in den Krallen (Glitzer und Blasen)
//   node tests/perf.js --lava        der Build fliegt die Route mit der Lavablume in den Krallen (Tropfen, Pfuetzen, Dampf)
//   node tests/perf.js --lava --beide   auch die Referenz traegt die Blume (nur Referenzen, die sie haben: ab V0.3.8)
//   node tests/perf.js --ref Wickwood_V0.3.6/wickwood_v0.3.6.html   andere Referenz; ab V0.3.6 hat die Auslieferung den
//                                    Test-Zugang eingebaut und wird so gemessen, aeltere bekommen ihn aus ref-instrument.js
// Szenario phone_cpu4x_vsync aus audit/tests/t6_perf.js: 915x412, DPR 2,625, CPU 4x gedrosselt, Autopilot-Route etwa 65 s.
// Eine Huelle um requestAnimationFrame misst die JavaScript-Zeit jedes Spiel-Frames; am Spielcode aendert sich nichts.
// Referenz = V0.3.4 mit Test-Zugang aus ref-instrument.js, Build = dist/wickwood.html mit Testschalter (lib.js); beide setzen
// dieselben Zeitmarken ww:start ... ww:living1. Jeder Lauf startet einen eigenen Browser.
// Ergebnis: Tabelle hier, alle Werte in tests/out/perf.json. Kein Bestanden/Durchgefallen: die Schwelle folgt erst aus --self-Laeufen.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const { chromium, sleep, withSound, withFlower, withLava } = require('./lib');
// Ab V0.3.5 mit Ton wie bei einem Spieler: der Build spielt Klaenge, die Referenz V0.3.4 hat keine beim Start.
// Der Unterschied zeigt also, was der Ton kostet. Ab V0.3.7 ebenso mit der Schimmerblume am alten Baum, ab V0.3.8 mit
// der Lavablume an den Ruinen.
withSound();
withFlower();
withLava();

const ROOT = path.join(__dirname, '..'), OUT = path.join(__dirname, 'out'), WORK = path.join(OUT, 'perf');
const argv = process.argv.slice(2), fi = argv.indexOf('--ref');
const REFERENCE = fi >= 0 ? path.resolve(argv[fi + 1]) : path.join(ROOT, 'Wickwood_V0.3.4', 'wickwood_v0.3.4.html');
const HOOKED = fs.readFileSync(REFERENCE, 'utf8').includes('__WW_TEST__');
const self = argv.includes('--self');
// welches Fundstueck die Eule auf der Route traegt (nur der Build)
const carry = argv.includes('--lava') ? 'lava' : argv.includes('--blume') ? 'flower' : null,
  both = !!carry && argv.includes('--beide'),
  carryName = { flower: 'Schimmerblume', lava: 'Lavablume' }[carry];
const ri = argv.indexOf('--rounds'), rounds = ri >= 0 ? Number(argv[ri + 1]) : 2;
if (!Number.isInteger(rounds) || rounds < 1) { console.error('--rounds braucht eine ganze Zahl ab 1'); process.exit(2); }
const SCENARIO = { name: 'phone_cpu4x_vsync', viewport: { width: 915, height: 412 }, dpr: 2.625, throttle: 4, routeTimeoutMs: 75000 };
const fileUrl = f => 'file:///' + path.resolve(f).replace(/\\/g, '/');

// ---- aus audit/tests/t6_perf.js; Long Tasks zaehlen hier nur waehrend der Route (ohne den Weltaufbau beim Laden) ----
const INIT = () => {
  const raf = window.requestAnimationFrame.bind(window);
  const P = window.__perf = { on: false, t0: 0, t1: 0, js: [], iv: [], last: 0, long: [] };
  window.requestAnimationFrame = cb => raf(ts => {
    if (cb.__ap) return cb(ts);
    const t0 = performance.now(); cb(ts); const t1 = performance.now();
    if (P.on) { P.js.push(t1 - t0); if (P.last) P.iv.push(ts - P.last); }
    P.last = ts;
  });
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) P.long.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
};
const AUTOPILOT = () => {
  const w = window.__ww, F = w.flight;
  const wp = [[-28, 20, 12], [-12, -2, 5], [-3, -20, 3.5], [12, -25, 3.5], [25, -28, 6], [45, -5, 8], [70, 30, 4], [90, 60, 10], [40, 90, 25], [-40, 80, 40], [-100, 60, 15], [-132, 76, 6], [-130, -40, 10], [-60, -60, 30], [-10, -10, 60]];
  let i = 0; const t0 = performance.now(); window.__ap = { done: false, idx: 0, of: wp.length };
  const yawTo = (a, b) => Math.atan2(b[0] - a[0], -(b[1] - a[2]));
  function tick() {
    if (F.perched) { w.input.touch.flap = true; } else {
      const tg = wp[i]; if (Math.hypot(tg[0] - F.pos[0], tg[1] - F.pos[2]) < 6) { i++; window.__ap.idx = i; if (i >= wp.length) { window.__ap.done = true; w.input.touch.x = w.input.touch.y = 0; w.input.touch.flap = false; return; } }
      const g = wp[i]; const err = Math.atan2(Math.sin(yawTo(F.pos, g) - F.yaw), Math.cos(yawTo(F.pos, g) - F.yaw));
      const want = w.physicalSurface(F.pos[0], F.pos[2]) + g[2];
      w.input.touch.x = Math.max(-1, Math.min(1, err * 2)); w.input.touch.y = Math.max(-0.17, Math.min(1, (want - F.pos[1]) * 0.4)); w.input.touch.flap = (performance.now() - t0) % 4000 < 900;
    }
    requestAnimationFrame(tick);
  }
  tick.__ap = true;
  requestAnimationFrame(tick);
};
// --blume, --lava: vor der Route die Blume greifen (aus der Luft neben ihr), dann traegt die Eule sie die ganze Route
const GRAB = id => {
  const w = window.__ww, F = w.flight, L = w.Living, it = L.state.items.find(i => i.id === id);
  if (!it) return false;
  const yawTo = (a, b) => Math.atan2(b[0] - a[0], -(b[2] - a[2]));
  for (let k = 0; k < 12; k++) for (const hh of [0.6, 1.2]) {
    const a = (k / 12) * 6.283, p = [it.pos[0] + Math.cos(a) * 1.2, it.pos[1] + hh, it.pos[2] + Math.sin(a) * 1.2];
    if (w.solid(p)) continue;
    Object.assign(F, { pos: p, yaw: yawTo(p, it.pos), pitch: 0, bank: 0, speed: 0, perched: false, landTarget: null, autoLand: false });
    L.update(1 / 60);
    if (L.state.nearest === id) { L.interact(); return L.state.held === id; }
  }
  return false;
};
const q = (s, p) => s[Math.min(s.length - 1, Math.floor(s.length * p))];
const r2 = v => Math.round(v * 100) / 100;
function stats(a) {
  const s = a.slice().sort((x, y) => x - y);
  return { n: s.length, p50: r2(q(s, 0.5)), p95: r2(q(s, 0.95)), p99: r2(q(s, 0.99)), max: r2(s.at(-1)), over20pct: r2(a.filter(v => v > 20).length / a.length * 100) };
}

async function measure(file, grab) {
  const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
  try {
    const ctx = await browser.newContext({ viewport: SCENARIO.viewport, deviceScaleFactor: SCENARIO.dpr, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(INIT);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: SCENARIO.throttle });
    const t0 = Date.now();
    await page.goto(fileUrl(file));
    await page.waitForFunction(() => window.__ww, null, { timeout: 120000 });
    const loadMs = Date.now() - t0;
    const marks = await page.evaluate(() => Object.fromEntries(performance.getEntriesByType('mark').map(e => [e.name, e.startTime])));
    await page.click('#start');
    const grabbed = grab ? await page.evaluate(GRAB, grab) : null;
    await page.evaluate(AUTOPILOT); await sleep(1500);
    await page.evaluate(() => { const P = window.__perf; P.js = []; P.iv = []; P.t0 = performance.now(); P.on = true; });
    const tr = Date.now();
    while (!(await page.evaluate(() => window.__ap.done)) && Date.now() - tr < SCENARIO.routeTimeoutMs) await sleep(1000);
    const r = await page.evaluate(() => {
      const P = window.__perf; P.on = false; P.t1 = performance.now();
      const long = P.long.filter(([s]) => s >= P.t0 && s <= P.t1);
      const L = window.__ww.Living, sp = L.sparkles && [...L.sparkles.kinds, ...(L.lava ? L.lava.kinds : [])];
      return { js: P.js, iv: P.iv, long: long.length, longMs: long.reduce((a, l) => a + l[1], 0), ap: window.__ap,
        held: L.state.held, particles: sp ? sp.map(k => k.name + ' ' + k.total + (k.total > k.cap ? ' (liegen ' + k.cap + ')' : '')).join(', ') : null };
    });
    const sumIv = r.iv.reduce((a, b) => a + b, 0);
    return {
      fpsMean: r2(1000 / (sumIv / r.iv.length)), seconds: r2(sumIv / 1000),
      frameInterval: stats(r.iv), jsPerFrame: stats(r.js), longTasks: r.long, longTaskMs: Math.round(r.longMs),
      loadMs, worldGenMs: Math.round(marks['ww:living1'] - marks['ww:start']),
      createWorldMs: Math.round(marks['ww:world1'] - marks['ww:world0']), chunksMs: Math.round(marks['ww:chunks1'] - marks['ww:owl1']),
      route: r.ap.idx + '/' + r.ap.of, routeDone: r.ap.done, pageErrors: errors,
      ...(grab ? { grabbed, heldAtEnd: r.held, particles: r.particles } : {}),
    };
  } finally { await browser.close(); }
}

// Kennzahlen fuer Tabelle und Median (Pfad im Ergebnis, Kurzname, Nachkommastellen)
const COLS = [['fpsMean', 'FPS', 1], ['frameInterval.p50', 'Int p50', 2], ['frameInterval.p95', 'Int p95', 2], ['jsPerFrame.p50', 'JS p50', 2],
  ['jsPerFrame.p95', 'JS p95', 2], ['jsPerFrame.p99', 'JS p99', 2], ['longTasks', 'Long', 0], ['loadMs', 'Laden', 0], ['worldGenMs', 'Welt', 0]];
const get = (o, k) => k.split('.').reduce((a, p) => a[p], o);
const median = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

(async () => {
  const IDLE = 'Der Rechner muss waehrenddessen ruhig sein: keine anderen Tests, Builds, Downloads oder Videos; Netzteil angeschlossen.';
  console.log('Leistung im Wechsel, Szenario ' + SCENARIO.name + ' (915x412, DPR 2,625, CPU 4x, Autopilot ~65 s), ' + rounds + ' Lauf/Laeufe je Ziel.\n' + IDLE);
  fs.rmSync(WORK, { recursive: true, force: true });
  if (!HOOKED) {
    const prep = spawnSync(process.execPath, [path.join(__dirname, 'ref-instrument.js'), REFERENCE, path.join(WORK, 'ref')], { encoding: 'utf8' });
    if (prep.status !== 0) { console.error('Referenz vorbereiten fehlgeschlagen:\n' + prep.stdout + prep.stderr); process.exit(1); }
  }
  const targets = [{ label: 'ref', file: HOOKED ? REFERENCE : path.join(WORK, 'ref', 'inst.html') }];
  if (self) targets.push({ label: 'ref2', file: targets[0].file });
  else {
    const b = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'build.js')], { cwd: ROOT, encoding: 'utf8' });
    if (b.status !== 0) { console.error('Build fehlgeschlagen:\n' + b.stdout + b.stderr); process.exit(1); }
    targets.push({ label: 'build', file: path.join(ROOT, 'dist', 'wickwood.html') });
  }
  const probe = await chromium.launch({ headless: true }), browserVersion = probe.version(); await probe.close();
  const result = {
    note: IDLE, mode: self ? 'self (Referenz gegen Referenz)' : 'Referenz gegen Build' + (carry ? (both ? ', beide' : ', Build') + ' mit der ' + carryName + ' in den Krallen' : ''), scenario: SCENARIO, rounds,
    targets: Object.fromEntries(targets.map(t => [t.label, path.relative(ROOT, t.file).replace(/\\/g, '/')])),
    machine: { cpu: os.cpus()[0].model.trim(),cores: os.cpus().length, ramGB: Math.round(os.totalmem() / 2 ** 30), platform: os.platform() + ' ' + os.release(), node: process.version, chromium: browserVersion },
    started: new Date().toISOString(), runs: [],
  };
  const save = () => fs.writeFileSync(path.join(OUT, 'perf.json'), JSON.stringify(result, null, 1) + '\n');
  for (let round = 1; round <= rounds; round++) {
    for (const t of targets) {
      process.stdout.write('Lauf ' + t.label + ' #' + round + ' ... ');
      const m = await measure(t.file, t.label === 'build' || both ? carry : null);
      result.runs.push({ target: t.label, round, ...m }); save();
      console.log(m.fpsMean + ' FPS, JS p95 ' + m.jsPerFrame.p95 + ' ms, Route ' + m.route + (m.particles ? ', ' + carryName + ' ' + (m.grabbed && m.heldAtEnd === carry ? 'getragen' : 'NICHT getragen') + ', ' + m.particles : '') + (m.pageErrors.length ? ', FEHLER: ' + m.pageErrors.join(' | ') : ''));
    }
  }
  result.median = {};
  for (const t of targets) {
    const runs = result.runs.filter(r => r.target === t.label);
    result.median[t.label] = Object.fromEntries(COLS.map(([k]) => [k, r2(median(runs.map(r => get(r, k))))]));
    result.median[t.label].spread = Object.fromEntries(COLS.map(([k]) => [k, r2(Math.max(...runs.map(r => get(r, k))) - Math.min(...runs.map(r => get(r, k))))]));
  }
  const [A, B] = targets.map(t => result.median[t.label]);
  result.delta = { what: targets[1].label + ' minus ' + targets[0].label + ' (Median)', ...Object.fromEntries(COLS.map(([k]) => [k, r2(B[k] - A[k])])) };
  result.finished = new Date().toISOString(); save();

  // ---- Tabelle ----
  const fmt = (v, d) => (typeof v === 'number' ? v.toFixed(d) : String(v));
  const line = (name, vals, extra = '') => console.log(name.padEnd(15) + COLS.map(([, h, d], i) => fmt(vals[i], d).padStart(Math.max(h.length, 6) + 2)).join('') + extra);
  console.log('\n' + ''.padEnd(15) + COLS.map(([, h]) => h.padStart(Math.max(h.length, 6) + 2)).join('') + '   Route');
  for (const r of result.runs) line(r.target + ' #' + r.round, COLS.map(([k]) => get(r, k)), '   ' + r.route);
  for (const t of targets) line('Median ' + t.label, COLS.map(([k]) => result.median[t.label][k]));
  line(targets[1].label + ' - ' + targets[0].label, COLS.map(([k]) => result.delta[k]));
  console.log('\nFPS = mittlere Bildrate · Int = Frame-Abstand in ms · JS = JavaScript pro Frame in ms · Long = Long Tasks waehrend der Route'
    + ' · Laden = bis Test-Zugang bereit, ms · Welt = ww:start bis ww:living1, ms');
  const bad = result.runs.filter(r => !r.routeDone || r.pageErrors.length || (r.particles && !(r.grabbed && r.heldAtEnd === carry)));
  if (bad.length) console.log('UNGUELTIG: ' + bad.map(r => r.target + ' #' + r.round + (r.routeDone ? ' Seitenfehler' : ' Route nicht beendet')).join(', '));
  console.log('Alle Werte: tests/out/perf.json. ' + IDLE);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
