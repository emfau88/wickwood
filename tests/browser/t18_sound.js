// Klang (ab V0.3.5). Laeuft nur gegen den Build (cwd = tests/out/dist). Ausgabe: res_sound.json.
// 1. Spiel mit Ton = Spiel ohne Ton: dieselbe feste Folge von Aktionen bei angehaltener Uhr zweimal, einmal mit der
//    Einstellung "Ton aus", einmal mit Ton. Nach jeder Aktion werden Eule, Kamera, lebendige Welt und HUD (ohne den
//    Ton-Knopf) mitgeschrieben; beide Protokolle muessen gleich sein. Der Klang hoert nur zu und aendert nichts.
// 2. Im Lauf mit Ton: Jeder Ereignisklang wurde gespielt (Fluegel, Abheben, Landen, Schritte, Greifen, Loslassen,
//    Nest, Schluessel, Krallenstoss, Fuchs, Ruf, Heimkehr, Anstossen, Huehner, Maus, Muehle, Frosch), die Hintergrund-
//    spuren haben Pegel (Wind, Grillen, Wasser, Muehle), hoechstens 28 Stimmen, 0 Konsolenfehler und -warnungen.
// 3. Ton aus: Knopf schaltet ab und merkt es sich; nach Neuladen und Start bleibt der Ton aus; wieder an geht.
// 4. Alle Klaenge offline gerechnet (OfflineAudioContext, src/ui/sounds.js): hoerbar, keine Uebersteuerung, keine
//    ungueltigen Werte, klingen innerhalb ihrer Laenge plus Nachhall aus.
'use strict';
const fs = require('fs'), path = require('path');
const esbuild = require('esbuild');
const { launch, open, freezeTime, withSound } = require('../lib');
freezeTime();
withSound();

const ROOT = path.join(__dirname, '..', '..');
const HUD = ['toast', 'hint', 'place', 'state', 'speed', 'cargo', 'nestcount', 'grab', 'flap'];
const SOUND_OFF = () => localStorage.setItem('wickwood.sound.v1', 'off');
const PRE = () => {
  const w = window.__ww, F = w.flight, L = w.Living, OFF = w.CONFIG.walking.offset;
  const base = { pitch: 0, bank: 0, landTarget: null, collisionCool: 0, contactTime: 0, autoLand: false, takeoffGrace: 0, manualTakeoff: false, waitForDownRelease: false };
  const yawTo = (from, to) => Math.atan2(to[0] - from[0], -(to[2] - from[2]));
  const perch = (x, z, yaw = 0) => {
    const s = w.walkSupport(x, z, 999);
    Object.assign(F, base, { pos: [x, s.y + OFF, z], perched: true, speed: 0, walkVelocity: 0, walkSurface: s.name, yaw });
  };
  const fly = (pos, yaw, speed) => Object.assign(F, base, { pos: pos.slice(), yaw, speed, perched: false, walkVelocity: 0 });
  const item = id => L.state.items.find(a => a.id === id);
  const agent = id => L.state.agents.find(a => a.id === id);
  window.__t = { w, F, L, perch, fly, yawTo, item, agent };
};
const SNAP = hud => {
  const w = window.__ww, F = w.flight;
  return JSON.stringify({
    owl: [F.pos, F.yaw, F.pitch, F.bank, F.speed, F.perched, F.walkSurface, F.landTarget && F.landTarget.name, F.walkPhase],
    cam: [w.camera.cam, w.camera.target],
    living: w.Living.state,
    hud: hud.map(id => document.getElementById(id).innerHTML),
  });
};

// Die feste Folge. Jede Aktion: Funktion im Seitenskript (oder Knopf-Klick), dann n Frames.
const ACTIONS = [
  ['start', 'click:start', 13],
  ['vorbereiten', PRE, 1],
  ['laeuft im nest', () => { const { w } = window.__t; w.input.touch.y = 0.7; }, 40],
  ['steht', () => { window.__t.w.input.touch.y = 0; }, 10],
  ['hebt ab', () => { window.__t.w.input.touch.flap = true; }, 30],
  ['gleitet', () => { window.__t.w.input.touch.flap = false; }, 20],
  ['nah am dach', () => { const { w, fly, yawTo } = window.__t, r = w.perches.find(q => q.name === 'Dachfirst').p, from = [r[0] + 3, r[1] + 1, r[2] + 3]; fly(from, yawTo(from, r), 4); }, 2],
  ['landet dach', 'click:land', 90],
  ['auf haus zu', () => { const { w, fly, yawTo } = window.__t, h = w.houses[0], from = [h.x, h.y + h.H * 0.5, h.z + 9]; fly(from, yawTo(from, [h.x, 0, h.z]), 9.5); }, 60],
  ['neben feder', () => { const { item, perch } = window.__t, p = item('feather').pos; perch(p[0] + 0.6, p[2]); }, 13],
  ['greift feder', () => window.__t.L.interact(), 13],
  ['im nest', () => { const { w, perch } = window.__t; perch(w.home[0], w.home[2]); }, 13],
  ['legt ab', () => window.__t.L.interact(), 60],
  ['neben schluessel', () => { const { item, perch } = window.__t, p = item('key').pos; perch(p[0] + 0.6, p[2]); }, 13],
  ['greift schluessel', () => window.__t.L.interact(), 13],
  ['beim waechter', () => { const { agent, perch } = window.__t, p = agent('warden').pos; perch(p[0] + 1.5, p[2]); }, 13],
  ['gibt ab', () => window.__t.L.interact(), 13],
  ['bei der maus', () => { const { agent, perch } = window.__t, p = agent('mouse0').pos; perch(p[0] + 0.5, p[2]); }, 2],
  ['greift maus', () => window.__t.L.interact(), 13],
  ['laesst maus los', () => window.__t.L.interact(), 30],
  ['bei den huehnern', () => { const { agent, perch } = window.__t, p = agent('hen0').pos; perch(p[0] + 3, p[2] + 3); }, 10],
  ['ruft', 'click:call', 120],
  ['beim fuchs', () => { const { agent, perch } = window.__t, p = agent('fox').pos; perch(p[0] + 5, p[2] + 5); }, 10],
  // Der Fuchs flieht 4 s lang; solange ist er kein Ziel fuer einen Krallenstoss. Danach angreifen.
  ['ruft fuchs', 'click:call', 300],
  ['fuchs nah', () => { const { agent, fly, yawTo } = window.__t, p = agent('fox').pos; fly([p[0] + 1, p[1] + 0.9, p[2] + 1], yawTo([p[0] + 1, 0, p[2] + 1], p), 4); }, 4],
  ['krallenstoss', () => window.__t.L.interact(), 30],
  // neben der Muehle (das Rad steht bei x 26, z -28; der Fluss fliesst bei x 21 bis 22 vorbei): erster Punkt mit Boden
  ['an der muehle', () => { const { w, perch } = window.__t, at = [[14, -26], [16, -33], [12, -20], [18, -38]].find(([x, z]) => w.walkSupport(x, z, 999)); perch(at[0], at[1]); }, 150],
  ['am mondsee', () => { const { w, perch } = window.__t; perch(w.lake.x + w.lake.rx + 4, w.lake.z); }, 330],
  ['heimkehr', 'click:reset', 30],
];

async function play(browser, withAudio) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  if (!withAudio) await ctx.addInitScript(SOUND_OFF);
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.goto('file:///' + path.resolve(process.env.WW_INST).replace(/\\/g, '/'));
  await page.waitForFunction(() => window.__ww, null, { timeout: 60000 });
  const frameNo = () => page.evaluate(() => window.__ww.runtime.frame);
  const frames = async n => {
    const target = (await frameNo()) + n;
    for (let i = 0; i < n; i++) await page.clock.runFor(16);
    const got = await frameNo();
    if (got !== target) throw new Error('Frames: erwartet ' + target + ', gelaufen ' + got);
  };
  await frames(2);
  await page.evaluate(() => { window.__ww.runtime.simTime = 0; });
  const log = [], audio = [];
  for (const [step, fn, n] of ACTIONS) {
    if (typeof fn === 'string') await page.evaluate(id => document.getElementById(id).click(), fn.slice(6));
    else await page.evaluate(fn);
    await frames(n);
    log.push({ step, state: await page.evaluate(SNAP, HUD) });
    audio.push({ step, ...(await page.evaluate(() => window.__wickwood.audio)) });
  }
  return { ctx, page, frames, log, audio, errors };
}

async function offline(browser) {
  const js = (await esbuild.build({ entryPoints: [path.join(ROOT, 'src', 'ui', 'sounds.js')], bundle: true, format: 'iife', globalName: 'S', write: false })).outputFiles[0].text;
  fs.writeFileSync('sound_probe.html', '<!DOCTYPE html><meta charset="utf-8"><script>' + js + '</script>');
  const page = await (await browser.newContext()).newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await page.goto('file:///' + path.resolve('sound_probe.html').replace(/\\/g, '/'));
  const list = [['hoot'], ['wing', { strength: 1 }], ['wing', { strength: 0.3 }], ['takeoff'], ...['nest', 'wood', 'roof', 'stone', 'ground'].map(m => ['land', { material: m }]),
    ...['nest', 'wood', 'roof', 'stone', 'ground'].map(m => ['step', { material: m }]), ['bump'], ...['item', 'key', 'mouse'].map(k => ['pickup', { kind: k }]), ['release'],
    ['itemLand', { stored: true }], ['itemLand', { stored: false }], ['keyReturned'], ['fox'], ['strike'], ['home'], ['cluck'], ['cluck', { alarm: true }], ['squeak'], ['frog'], ['paddle'], ['paddle', { creak: true }],
    ['lavaDrop'], ['lavaHiss'], ['lavaBlub']]; // ab V0.3.8: Lavablume
  const sounds = await page.evaluate(async list => {
    const out = [];
    for (const [name, opts] of list) {
      const sr = 44100, ac = new OfflineAudioContext(2, sr * 4, sr), kit = S.createKit(ac);
      const length = S.SOUNDS[name](kit, { dry: kit.dry, wet: kit.wet }, 0.05, opts || {});
      const buf = await ac.startRendering();
      let peak = 0, bad = 0, last = 0;
      for (let c = 0; c < 2; c++) {
        const d = buf.getChannelData(c);
        for (let i = 0; i < d.length; i++) {
          const a = Math.abs(d[i]);
          if (!Number.isFinite(d[i])) bad++;
          else if (a > peak) peak = a;
          if (a > 0.001) last = Math.max(last, i / sr);
        }
      }
      out.push({ name: name + (opts ? ' ' + JSON.stringify(opts) : ''), length: +length.toFixed(2), peak: +peak.toFixed(3), until: +(last - 0.05).toFixed(2), bad });
    }
    // Hintergrund: jede Spur 4 s bei vollem Pegel
    const layers = {};
    for (const name of ['wind', 'crickets', 'water']) {
      const sr = 44100, ac = new OfflineAudioContext(2, sr * 4, sr), kit = S.createKit(ac), o = { dry: kit.dry, wet: kit.wet };
      const l = S.AMBIENT[name](kit, o);
      l.set({ level: name === 'crickets' ? 1 : 0.25, cutoff: 900, speed: 15, pan: 0 }, 0);
      if (l.tick) l.tick(0, 4);
      const buf = await ac.startRendering(), d = buf.getChannelData(0);
      let peak = 0, sum = 0, bad = 0;
      for (let i = sr; i < d.length; i++) { if (!Number.isFinite(d[i])) bad++; else { peak = Math.max(peak, Math.abs(d[i])); sum += d[i] * d[i]; } }
      layers[name] = { peak: +peak.toFixed(3), rmsDb: +(10 * Math.log10(sum / (d.length - sr))).toFixed(1), bad };
    }
    return { sounds: out, layers };
  }, list);
  return { ...sounds, errors };
}

(async () => {
  const browser = await launch();
  const fails = [];
  const check = (ok, what) => { if (!ok) fails.push(what); };
  // 1. ohne und mit Ton
  const quiet = await play(browser, false);
  const loud = await play(browser, true);
  const diff = quiet.log.map((r, i) => (r.state === loud.log[i].state ? null : r.step)).filter(Boolean);
  check(diff.length === 0, 'Spiel mit Ton weicht ab bei: ' + diff.join(', '));
  check(quiet.audio.every(a => a.context === 'none' && !a.on), 'Lauf mit "Ton aus" hat einen Audio-Kontext');
  // 2. Klaenge im Lauf mit Ton
  const last = loud.audio.at(-1), at = step => loud.audio.find(a => a.step === step);
  check(last.context === 'running' && last.on, 'Ton nach dem Start nicht an (' + last.context + ')');
  const NEEDED = ['wing', 'takeoff', 'land', 'step', 'bump', 'pickup', 'release', 'itemLand', 'keyReturned', 'strike', 'fox', 'hoot', 'home', 'cluck', 'squeak', 'paddle', 'frog'];
  const missing = NEEDED.filter(n => !last.played[n]);
  check(missing.length === 0, 'nie gespielt: ' + missing.join(', '));
  check(last.peakVoices <= 28 && last.dropped === 0, 'Stimmen: hoechstens ' + last.peakVoices + ', verworfen ' + last.dropped);
  check(at('an der muehle').levels.mill > 0.05 && at('am mondsee').levels.water > 0.1, 'Wasser oder Muehle ohne Pegel');
  check(loud.audio.every(a => a.step === 'start' || a.levels.crickets > 0) && last.levels.wind > 0, 'Wind oder Grillen ohne Pegel');
  check(loud.errors.length === 0 && quiet.errors.length === 0, 'Konsole: ' + [...quiet.errors, ...loud.errors].join(' | '));
  // 3. Ton aus und wieder an
  const { page, frames } = loud;
  const button = () => page.evaluate(() => document.getElementById('sound').textContent);
  const pref = () => page.evaluate(() => localStorage.getItem('wickwood.sound.v1'));
  const mute = { before: await button() };
  await page.evaluate(() => document.getElementById('sound').click());
  await frames(70);
  Object.assign(mute, { after: await button(), pref: await pref(), context: (await page.evaluate(() => window.__wickwood.audio)).context });
  await page.reload();
  await page.waitForFunction(() => window.__ww, null, { timeout: 60000 });
  await frames(2);
  await page.evaluate(() => document.getElementById('start').click());
  await frames(13);
  Object.assign(mute, { afterReload: await button(), contextAfterReload: (await page.evaluate(() => window.__wickwood.audio)).context });
  await page.evaluate(() => document.getElementById('sound').click());
  await frames(13);
  Object.assign(mute, { again: await button(), prefAgain: await pref(), contextAgain: (await page.evaluate(() => window.__wickwood.audio)).context });
  check(mute.before === 'Ton aus' && mute.after === 'Ton an' && mute.pref === 'off' && mute.context === 'suspended', 'Ton aus: ' + JSON.stringify(mute));
  check(mute.afterReload === 'Ton an' && mute.contextAfterReload === 'none', 'nach Neuladen nicht stumm: ' + JSON.stringify(mute));
  check(mute.again === 'Ton aus' && mute.prefAgain === 'on' && mute.contextAgain === 'running', 'wieder an: ' + JSON.stringify(mute));
  check(loud.errors.length === 0, 'Konsole nach Ton aus/an: ' + loud.errors.join(' | '));
  // 4. offline
  const off = await offline(browser);
  for (const s of off.sounds) {
    check(s.bad === 0 && s.peak > 0.01 && s.peak < 0.9, s.name + ': Spitze ' + s.peak + ', ungueltig ' + s.bad);
    check(s.until <= s.length + 1.3, s.name + ': klingt bis ' + s.until + ' s, Laenge ' + s.length + ' s');
  }
  for (const [n, l] of Object.entries(off.layers)) check(l.bad === 0 && l.peak > 0.005 && l.peak < 0.9, 'Spur ' + n + ': ' + JSON.stringify(l));
  check(off.errors.length === 0, 'Konsole offline: ' + off.errors.join(' | '));
  await browser.close();
  const res = { fails, steps: loud.audio.map(a => ({ step: a.step, played: a.played, voices: a.voices, levels: a.levels })), played: last.played, peakVoices: last.peakVoices, mute, offline: off };
  fs.writeFileSync('res_sound.json', JSON.stringify(res, null, 1) + '\n');
  const plays = Object.values(last.played).reduce((a, b) => a + b, 0);
  console.log(ACTIONS.length + ' Aktionen mit und ohne Ton ' + (diff.length ? 'NICHT gleich' : 'gleich') + ', ' + Object.keys(last.played).length + ' Klangarten ' + plays + '-mal gespielt, hoechstens ' + last.peakVoices + ' Stimmen, ' + off.sounds.length + ' Klaenge offline geprueft');
  if (fails.length) console.log('FEHLER: ' + fails.join('\n  '));
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
