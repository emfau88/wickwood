// Gemeinsame Hilfen fuer die Browser-Tests in tests/browser/.
// Welche Datei getestet wird, legt tests/run.js ueber zwei Umgebungsvariablen fest:
//   WW_INST  Spiel mit Test-Zugang (fuer einen Build: dist/wickwood.html; fuer die Referenz: instrumentierte V0.3.4)
//   WW_ORIG  dasselbe Spiel ohne Test-Zugang (dist/wickwood.pure.html bzw. die unveraenderte V0.3.4)
// Die Tests sprechen weiter von 'inst.html' und 'orig.html'; fileUrl() setzt die echten Pfade ein.
// Ohne die Variablen gelten wie frueher inst.html und orig.html neben dieser Datei.
'use strict';
const path = require('path');
// Playwright: lokal (npm i playwright) oder global (npm i -g playwright).
function loadPlaywright() {
  try { return require('playwright'); } catch (e) {
    const root = require('child_process').execSync('npm root -g').toString().trim();
    return require(path.join(root, 'playwright'));
  }
}
const pw = loadPlaywright();
const DIR = __dirname;
const target = { 'inst.html': process.env.WW_INST, 'orig.html': process.env.WW_ORIG };
const fileUrl = name => 'file:///' + path.resolve(target[name] || path.join(DIR, name)).replace(/\\/g, '/');

// Jeder Browser-Kontext bekommt den Testschalter, bevor ein Skript der Seite laeuft. Ohne ihn ruht der
// Test-Zugang einer gebauten Datei. Fuer die instrumentierte Referenz ist der Schalter bedeutungslos.
const TEST_SWITCH = () => { window.__WW_TEST__ = true; };
// freezeTime(): ab dem Aufruf bekommt jeder neue Kontext eine angehaltene Uhr (Playwright-Clock), bevor die Seite laedt.
// Dann laeuft kein einziger Frame in Echtzeit, und die lebendige Welt (Fuchs, Maeuse ...) bewegt sich nur, wenn der Test
// selbst Schritte rechnet. Sonst haengen Ergebnisse davon ab, wie viele Echtzeit-Frames zwischen Laden und Teststart liefen.
let frozen = false;
const freezeTime = () => { frozen = true; };
// Ton (ab V0.3.5): Die Tests laufen mit der Spieler-Einstellung "Ton aus" (localStorage wickwood.sound.v1 = 'off'). Dann
// verhaelt sich das Spiel wie V0.3.4: kein Ton beim Start, Knopf "Ton an". So bleiben alle Vergleiche mit der Referenz
// gueltig. withSound() vor launch() schaltet das ab: dann startet der Ton wie bei einem Spieler (t18_sound, perf.js).
// Browser ohne Testschalter (launch({ testSwitch: false })) bekommen die Einstellung nie, wie ein Spieler.
let soundOff = true;
const withSound = () => { soundOff = false; };
const SOUND_OFF = () => { try { localStorage.setItem('wickwood.sound.v1', 'off'); } catch (e) { /* kein Speicher */ } };
// Schimmerblume (ab V0.3.7): Die Tests laufen ohne die Blume (window.__WW_FLOWER__ = false, gilt nur mit Testschalter).
// Dann hat die lebendige Welt dieselben fuenf Fundstuecke wie V0.3.4, und alle Vergleiche mit der Referenz bleiben
// gueltig. withFlower() vor launch() laesst die Blume da wie bei einem Spieler (t20_flower, perf.js --blume).
let flowerOff = true;
const withFlower = (on = true) => { flowerOff = !on; }; // withFlower(false): wieder ohne (t21 nach dem Laden von t20)
const FLOWER_OFF = () => { window.__WW_FLOWER__ = false; };
// Lavablume (ab V0.3.8): ebenso ohne Lavablume (window.__WW_LAVA__ = false). Dann bleibt auch t20 so, wie es fuer
// V0.3.7 nachgewiesen ist. withLava() vor launch() laesst sie da wie bei einem Spieler (t21_lava, perf.js --lava).
let lavaOff = true;
const withLava = () => { lavaOff = false; };
const LAVA_OFF = () => { window.__WW_LAVA__ = false; };
function withSwitch(browser) {
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (...a) => {
    const ctx = await newContext(...a);
    await ctx.addInitScript(TEST_SWITCH);
    if (soundOff) await ctx.addInitScript(SOUND_OFF);
    if (flowerOff) await ctx.addInitScript(FLOWER_OFF);
    if (lavaOff) await ctx.addInitScript(LAVA_OFF);
    if (frozen) { await ctx.clock.install({ time: 0 }); await ctx.clock.pauseAt(1000); }
    return ctx;
  };
  return browser;
}
// chromium wie bei Playwright, nur dass launch() Browser mit Testschalter liefert.
const chromium = new Proxy(pw.chromium, {
  get(t, k) {
    if (k === 'launch') return async (...a) => withSwitch(await t.launch(...a));
    const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
  },
});

const GPU_ARGS = ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-unsafe-swiftshader'];
// testSwitch: false startet einen Browser ohne Testschalter (wie ein Spieler).
async function launch({ headless = true, gpu = true, testSwitch = true } = {}) {
  const opts = { headless, args: gpu ? GPU_ARGS : [] };
  return testSwitch ? chromium.launch(opts) : pw.chromium.launch(opts);
}
async function open(browser, { file = 'inst.html', viewport = { width: 1280, height: 720 }, dpr = 1, mobile = false, touch = false } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: touch });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  const t0 = Date.now();
  await page.goto(fileUrl(file));
  await page.waitForFunction(() => window.__wickwood, null, { timeout: 60000 });
  const loadWall = Date.now() - t0;
  return { ctx, page, errors, loadWall };
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
module.exports = { launch, open, sleep, DIR, fileUrl, chromium, freezeTime, withSound, withFlower, withLava };
