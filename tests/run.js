// Regressions-Gate (Fundament, siehe ARCHITEKTUR_PLAN.md Abschnitt 4.3).
//   node tests/run.js           alles: schnelle Pruefungen + Browser-Tests gegen Referenz und Build   (npm test)
//   node tests/run.js --fast    nur die schnellen Pruefungen ohne Browser, wenige Sekunden            (npm run test:fast)
//
// Anker ist immer die eingefrorene Wickwood_V0.3.4/wickwood_v0.3.4.html. Jeder Browser-Test laeuft im selben Durchgang
// einmal gegen sie (Referenz) und einmal gegen den Build (dist/gate/wickwood.html: die Auslieferung mit dem Versionstext
// der Referenz, siehe Gate-Kopie unten); verglichen werden die beiden Ergebnisse.
// So stoeren Browser- oder Treiber-Updates nicht. Die Sollwerte in tests/golden/v0.3.4/ zeigen zusaetzlich,
// ob sich die Referenzlaeufe selbst verschoben haben (dann hat sich die Testumgebung geaendert).
// Ergebnisse und Protokolle: tests/out/ref/ und tests/out/dist/ (nicht im Git).
'use strict';
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..'), OUT = path.join(__dirname, 'out'), GOLDEN = path.join(__dirname, 'golden', 'v0.3.4');
const REFERENCE = path.join(ROOT, 'Wickwood_V0.3.4', 'wickwood_v0.3.4.html'), REF_VERSION = '0.3.4';
const fast = process.argv.includes('--fast');
// Wie die Variante ohne Hook (dist/wickwood.pure.html) gegen V0.3.4 geprueft wird. Je Fundament-Schritt strenger
// moeglich: 'bytes' (Schritt 1/2), 'ws' = gleiche Normalform, nur Leerraum/Schreibweise anders (Schritt 3),
// 'alpha' = gleich bis auf Variablennamen (Schritt 4). Ab Schritt 5 buendelt esbuild ES-Module ('aus'); dann tragen die
// Verhaltenstests den Nachweis: Welt, Bewegung, Interaktion, Abnahme, Bilder, Layout, jeweils Build = Referenz.
const PURE_CHECK = 'aus';
const rows = [];
let failed = 0;
const report = (ok, name, detail = '') => { rows.push([ok === true ? 'ok' : ok === 'warn' ? 'WARNUNG' : 'FEHLER', name, detail]); if (ok === false) failed++; };
const node = (args, opts = {}) => {
  const r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20, ...opts });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
};
const lastLine = s => s.trim().split('\n').pop();
const t0 = Date.now();

// ---- schnelle Pruefungen ------------------------------------------------------------------------------
{
  const r = node(['tools/check-frozen.js']);
  report(r.code === 0, 'Eingefrorene Versionen unveraendert', lastLine(r.out));
}
{
  const dist = f => path.join(ROOT, 'dist', f);
  const r1 = node(['tools/build.js']);
  const first = r1.code === 0 && [fs.readFileSync(dist('wickwood.html')), fs.readFileSync(dist('wickwood.pure.html'))];
  const r2 = node(['tools/build.js']);
  const second = r2.code === 0 && [fs.readFileSync(dist('wickwood.html')), fs.readFileSync(dist('wickwood.pure.html'))];
  report(r1.code === 0 && r2.code === 0, 'Build ohne Fehler', r1.code === 0 && r2.code === 0 ? '' : (r1.code ? r1 : r2).out.trim());
  if (!first || !second) { console.log(rows.map(r => r.join('  ')).join('\n')); process.exit(1); }
  report(first[0].equals(second[0]) && first[1].equals(second[1]), 'Build zweimal gebaut, Bytes gleich');
  // Gate-Kopie: derselbe Build mit dem Versionstext der Referenz (REF_VERSION), damit Layout und Texte vergleichbar
  // sind. Gegen sie laufen die Browser-Tests. Sie darf sich von der Auslieferung nur im Versionstext unterscheiden.
  const g = node(['tools/build.js', '--version', REF_VERSION, '--out', 'dist/gate']);
  if (g.code !== 0) report(false, 'Gate-Kopie bauen', g.out.trim());
  else {
    const version = JSON.parse(fs.readFileSync(dist('build-info.json'), 'utf8')).version;
    const same = ['wickwood.html', 'wickwood.pure.html'].map(f => {
      const real = fs.readFileSync(dist(f), 'utf8'), gate = fs.readFileSync(dist('gate/' + f), 'utf8');
      return { n: real.split(version).length - 1, ok: real.split(version).join(REF_VERSION) === gate };
    });
    report(same.every(x => x.ok), 'Gate-Kopie (Version ' + REF_VERSION + ') = Auslieferung (Version ' + version + ') bis auf den Versionstext',
      same.map((x, i) => (i ? 'ohne Hook ' : 'Auslieferung ') + x.n + ' Stellen').join(', '));
  }
  const ref = fs.readFileSync(REFERENCE), pure = second[1];
  if (PURE_CHECK === 'bytes') {
    let k = 0; while (k < ref.length && k < pure.length && ref[k] === pure[k]) k++;
    report(ref.equals(pure), 'Build ohne Hook = V0.3.4 Byte fuer Byte', ref.equals(pure) ? '' : 'erste Abweichung bei Byte ' + k + ': ' + JSON.stringify(pure.subarray(Math.max(0, k - 20), k + 40).toString('utf8')));
  } else if (PURE_CHECK === 'ws' || PURE_CHECK === 'alpha') {
    const r = require('../tools/normalize').compare(dist('wickwood.pure.html'), REFERENCE, PURE_CHECK);
    report(r.same, 'Build ohne Hook = V0.3.4 in Normalform ' + PURE_CHECK + (PURE_CHECK === 'ws' ? ' (nur Leerraum/Schreibweise anders)' : ' (nur Variablennamen anders)'),
      r.same ? '' : r.diffs.map(d => d.part + ' ab Zeichen ' + d.at + ': ' + JSON.stringify(d.a.slice(30))).join(' / '));
  }
}
{
  const r = node(['tools/format.js', '--check']);
  report(r.code === 0, 'Quellen formatiert (Prettier)', r.code === 0 ? '' : lastLine(r.out));
}
{
  const r = node(['tools/check-layers.js']);
  report(r.code === 0, 'Schichten: Importe nur nach unten, keine Kreise, Welt-Zufall nur in den Fabriken', r.code === 0 ? lastLine(r.out) : r.out.trim().split('\n').slice(0, 3).join(' / '));
}
{
  const r = node(['tools/lint.js']);
  report(r.code === 0, 'ESLint: keine unbekannten, verschatteten oder zu frueh benutzten Namen', r.code === 0 ? '' : r.out.trim().split('\n').slice(0, 3).join(' / '));
}
{
  const golden = path.join(GOLDEN, 'world.json');
  for (const [f, label] of [['--src', 'src/ (Module)'], ['Wickwood_V0.3.4/wickwood_v0.3.4.html', 'Wickwood_V0.3.4/wickwood_v0.3.4.html']]) {
    const r = node(['tools/world-fingerprint.js', f, '--expect', golden]);
    report(r.code === 0, 'Welt ohne Browser (Zufallsfolge, Zahlen, Farbe): ' + label, r.code === 0 ? '' : r.out.trim().split('\n').filter(l => l.startsWith('ABWEICHUNG')).join(' / ') || lastLine(r.out));
  }
}

// ---- Browser-Tests --------------------------------------------------------------------------------------
if (!fast) {
  const targets = {
    ref: { dir: path.join(OUT, 'ref') },
    dist: { dir: path.join(OUT, 'dist'), inst: path.join(ROOT, 'dist', 'gate', 'wickwood.html'), orig: path.join(ROOT, 'dist', 'gate', 'wickwood.pure.html') },
  };
  fs.rmSync(OUT, { recursive: true, force: true });
  for (const t of Object.values(targets)) fs.mkdirSync(path.join(t.dir, 'shots'), { recursive: true });
  const prep = node(['tests/ref-instrument.js', REFERENCE, targets.ref.dir]);
  if (prep.code !== 0) { report(false, 'Referenz vorbereiten', prep.out.trim()); }
  targets.ref.inst = path.join(targets.ref.dir, 'inst.html'); targets.ref.orig = path.join(targets.ref.dir, 'orig.html');

  const TESTS = ['t12_hash', 't1_smoke', 't3_move', 't4_interact', 't11_v034', 't14_images', 't15_layout', 't17_texts'];
  const RESULTS = { t12_hash: 'res_hash.json', t3_move: 'res_move.json', t4_interact: 'res_interact.json', t11_v034: 'res_v034.json', t14_images: 'res_images.json', t15_layout: 'res_layout.json', t17_texts: 'res_texts.json' };
  const GOLD = { 'res_hash.json': 'hash.json', 'res_move.json': 'move.json', 'res_interact.json': 'interact.json', 'res_v034.json': 'v034.json', 'res_images.json': 'images.json', 'res_layout.json': 'layout.json', 'res_texts.json': 'texts.json' };
  const run = (name, t) => {
    const s = Date.now();
    const r = node([path.join(__dirname, 'browser', name + '.js')], { cwd: t.dir, env: { ...process.env, WW_INST: t.inst, WW_ORIG: t.orig } });
    fs.writeFileSync(path.join(t.dir, 'out_' + name + '.txt'), r.out);
    return { ...r, secs: ((Date.now() - s) / 1000).toFixed(0) };
  };
  for (const name of TESTS) {
    for (const [label, t] of Object.entries(targets)) {
      const r = run(name, t);
      if (r.code !== 0) report(false, name + ' laeuft (' + label + ')', 'Exit ' + r.code + ', siehe tests/out/' + label + '/out_' + name + '.txt');
      t[name] = r;
    }
    const res = RESULTS[name];
    if (res) {
      const a = path.join(targets.ref.dir, res), b = path.join(targets.dist.dir, res);
      const same = fs.existsSync(a) && fs.existsSync(b) && fs.readFileSync(a).equals(fs.readFileSync(b));
      report(same, name + ': Build = Referenz (' + res + ' Byte fuer Byte)', targets.ref[name].secs + ' s + ' + targets.dist[name].secs + ' s');
      const g = path.join(GOLDEN, GOLD[res]);
      if (fs.existsSync(a) && !fs.existsSync(g)) report('warn', name + ': Sollwert tests/golden/v0.3.4/' + GOLD[res] + ' fehlt');
      else if (fs.existsSync(a)) report(fs.readFileSync(a).equals(fs.readFileSync(g)) ? true : 'warn', name + ': Referenz = Sollwert tests/golden/v0.3.4/' + GOLD[res],
        fs.readFileSync(a).equals(fs.readFileSync(g)) ? '' : 'Testumgebung hat sich geaendert (Browser/Treiber?); massgeblich ist Build = Referenz');
    }
    if (name === 't1_smoke') {
      for (const [label, t] of Object.entries(targets)) {
        let errs = null;
        try { const j = JSON.parse(t[name].out.slice(t[name].out.indexOf('{'))); errs = [...j['orig.html'].errors, ...j['inst.html'].errors]; } catch (e) { /* unten gemeldet */ }
        report(errs !== null && errs.length === 0, 't1_smoke: 0 Konsolenfehler und -warnungen (' + label + ', mit und ohne Hook)', errs === null ? 'Ausgabe nicht lesbar' : errs.join(' | '));
      }
    }
  }
  const hook = run('t13_hook', targets.dist);
  report(hook.code === 0, 't13_hook: Test-Zugang ruht ohne Schalter, vollstaendig mit Schalter, Zufallsfolge stimmt', hook.code === 0 ? '' : hook.out.trim().split('\n').slice(-1)[0] + ' (tests/out/dist/res_hook.json)');
  const ex = run('t16_exports', targets.dist);
  let exInfo = '';
  try { const j = JSON.parse(fs.readFileSync(path.join(targets.dist.dir, 'res_exports.json'), 'utf8')); exInfo = j.empty.length ? 'leer: ' + j.empty.join(', ') : j.exports + ' Exporte in ' + j.modules + ' Modulen'; } catch (e) { exInfo = 'Ausgabe fehlt'; }
  report(ex.code === 0, 't16_exports: nach dem Start ist kein exportierter Wert undefined', exInfo);
  const snd = run('t18_sound', targets.dist);
  const sndInfo = lastLine(snd.out);
  report(snd.code === 0, 't18_sound: Spiel mit Ton = ohne Ton, alle Klaenge gespielt, Ton aus merkt sich, Klaenge offline sauber', sndInfo + (snd.code === 0 ? '' : ' (tests/out/dist/res_sound.json)'));
  const lk = run('t19_look', targets.dist);
  report(lk.code === 0, 't19_look: Look 1 zeichnet alle Ansichten, wiederholbar, Rueckfall ohne Framebuffer und ohne Look-1-Shader, Himmel = CSS', lastLine(lk.out) + (lk.code === 0 ? '' : ' (tests/out/dist/res_look.json)'));
  const fl = run('t20_flower', targets.dist);
  report(fl.code === 0, 't20_flower: Schimmerblume greifbar, Glitzer und Blasen nur im Flug mit Blume, landen und bleiben liegen, Obergrenze, Spiel gleich, alter Spielstand, Neuladen leert', lastLine(fl.out) + (fl.code === 0 ? '' : ' (tests/out/dist/res_flower.json)'));
  const lv = run('t21_lava', targets.dist);
  report(lv.code === 0, 't21_lava: Lavablume greifbar, Tropfen nur im Flug mit ihr, fallen und landen genau, im Wasser Dampf, Obergrenze, Spiel gleich, alter Spielstand, Nestplatz, Neuladen leert, Klang', lastLine(lv.out) + (lv.code === 0 ? '' : ' (tests/out/dist/res_lava.json)'));
}

// ---- Bericht --------------------------------------------------------------------------------------------
const w = Math.max(...rows.map(r => r[1].length));
for (const [s, n, d] of rows) console.log(s.padEnd(8) + n.padEnd(w + 2) + d);
console.log('\n' + (failed ? failed + ' FEHLER' : 'GATE GRUEN') + ' · ' + rows.length + ' Pruefungen · ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s' + (fast ? ' (nur schnelle Pruefungen)' : ''));
process.exit(failed ? 1 : 0);
