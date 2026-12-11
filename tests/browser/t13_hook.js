// Prueft den eingebauten Test-Zugang einer gebauten Datei (nur fuer Builds, nicht fuer die Referenz):
//   1. wie ein Spieler, ohne Testschalter: kein window.__ww, keine Zeitmarken, Spiel laeuft, 0 Konsolenfehler
//   2. mit Testschalter: Hook-Version 1, Versionsnummer, alle Namen vorhanden, Zeitmarken vollstaendig und in
//      der richtigen Reihenfolge, Stand der Welt-Zufallsfolge gleich den Sollwerten aus tests/golden/v0.3.4/world.json
// Schreibt res_hook.json ins aktuelle Verzeichnis; Exit-Code 1 bei einem Fehler.
'use strict';
const fs = require('fs'), path = require('path');
const { launch, open } = require('../lib');
const golden = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'golden', 'v0.3.4', 'world.json'), 'utf8'));
// Erwartete Version: die, mit der die gepruefte Datei gebaut wurde (build-info.json daneben; im Gate die Gate-Kopie),
// sonst die aus package.json.
const info = process.env.WW_INST && path.join(path.dirname(process.env.WW_INST), 'build-info.json');
const version = JSON.parse(fs.readFileSync(info && fs.existsSync(info) ? info : path.join(__dirname, '..', '..', 'package.json'), 'utf8')).version;
const NAMES = ['flight', 'camera', 'input', 'anim', 'runtime', 'graphics', 'metrics', 'Living', 'move', 'walk', 'autoLanding', 'landing',
  'slide', 'solid', 'block', 'walkSupport', 'walkBlocked', 'terrainHeight', 'physicalSurface', 'ground', 'h', 'surface', 'coll',
  'collisionGrid', 'perches', 'houses', 'home', 'tx', 'tz', 'ty', 'nestFloor', 'nestX', 'nestZ', 'walkBranches', 'worldChunks',
  'decoChunks', 'waterChunks', 'skyMesh', 'CONFIG', 'updateCamera', 'renderWorld', 'renderOwl', 'resize', 'river', 'lake', 'locations',
  'feet', 'inside', 'topAt', 'nestAssist', 'pathClear'];
const MARKS = ['ww:start', 'ww:world0', 'ww:world1', 'ww:owl1', 'ww:chunks1', 'ww:tgrid1', 'ww:living1'];

(async () => {
  const fails = [], check = (ok, msg) => { if (!ok) fails.push(msg); return ok; };
  const res = {};

  // 1. Ohne Schalter
  const b0 = await launch({ testSwitch: false });
  {
    const { page, errors, ctx } = await open(b0, { file: 'inst.html' });
    await page.click('#start'); await page.waitForTimeout(1500);
    res.off = await page.evaluate(() => ({
      ww: typeof window.__ww, switch: typeof window.__WW_TEST__, wickwood: typeof window.__wickwood,
      marks: performance.getEntriesByType('mark').filter(m => m.name.startsWith('ww:')).length,
      frames: window.__wickwood.state ? 'ok' : 'none', perched: window.__wickwood.state && window.__wickwood.state.perched,
    }));
    res.off.errors = errors.slice();
    check(res.off.ww === 'undefined', 'ohne Schalter existiert window.__ww');
    check(res.off.switch === 'undefined', 'Schalter ist ohne Test gesetzt');
    check(res.off.marks === 0, 'ohne Schalter gibt es Zeitmarken');
    check(res.off.wickwood === 'object', 'window.__wickwood fehlt');
    check(res.off.errors.length === 0, 'Konsolenfehler ohne Schalter: ' + res.off.errors.join(' | '));
    await ctx.close();
  }
  await b0.close();

  // 2. Mit Schalter
  const b1 = await launch();
  {
    const { page, errors, ctx } = await open(b1, { file: 'inst.html' });
    res.on = await page.evaluate(names => {
      const w = window.__ww || {};
      return {
        hookVersion: w.hookVersion, version: w.version, rng: w.rng,
        missing: names.filter(n => w[n] === undefined || w[n] === null),
        extra: Object.keys(w).filter(k => !names.includes(k) && !['hookVersion', 'version', 'rng'].includes(k)),
        marks: performance.getEntriesByType('mark').filter(m => m.name.startsWith('ww:')).map(m => m.name),
      };
    }, NAMES);
    res.on.errors = errors.slice();
    check(res.on.hookVersion === 1, 'hookVersion ist ' + res.on.hookVersion);
    check(res.on.version === version, 'version ist ' + res.on.version + ', package.json sagt ' + version);
    check(res.on.missing.length === 0, 'fehlende Namen: ' + res.on.missing.join(', '));
    check(res.on.extra.length === 0, 'unerwartete Namen: ' + res.on.extra.join(', '));
    check(JSON.stringify(res.on.marks) === JSON.stringify(MARKS), 'Zeitmarken: ' + res.on.marks.join(', '));
    check(JSON.stringify(res.on.rng) === JSON.stringify(golden.seeds), 'Zufallsfolge ' + JSON.stringify(res.on.rng) + ', soll ' + JSON.stringify(golden.seeds));
    check(res.on.errors.length === 0, 'Konsolenfehler mit Schalter: ' + res.on.errors.join(' | '));
    await ctx.close();
  }
  await b1.close();

  res.fails = fails;
  fs.writeFileSync('res_hook.json', JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res, null, 1));
  console.log(fails.length ? 'TEST-ZUGANG: ' + fails.length + ' FEHLER' : 'TEST-ZUGANG: ok');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
