// Wickwood-Build: setzt src/ wieder zu genau einer spielbaren HTML-Datei zusammen.
// Ohne Abhaengigkeiten, nur Node. Die Teile werden in fester Reihenfolge Zeichen fuer Zeichen aneinandergehaengt.
//
//   node tools/build.js                          -> dist/wickwood.html, dist/wickwood.pure.html, dist/build-info.json
//   node tools/build.js --expect <datei>         -> Byte-Vergleich der Auslieferung (wickwood.html), Exit 1 bei Abweichung
//   node tools/build.js --expect-pure <datei>    -> Byte-Vergleich der Variante ohne Test-Hook (wickwood.pure.html)
//
// Zwei Ausgaben aus denselben Quellen:
//   wickwood.html       die Auslieferung. Enthaelt den Test-Hook (Teil 19b) und die Zeitmarken; beide ruhen,
//                       solange die Seite nicht vor dem Laden window.__WW_TEST__ = true setzt (nur die Tests tun das).
//   wickwood.pure.html  dasselbe ohne Hook und ohne Zeitmarken. Dient als Nachweis: Solange am Spielcode nichts
//                       geaendert ist, ist diese Datei Byte fuer Byte V0.3.4, der Unterschied zur Auslieferung also genau der Hook.
//
// Aufbau von src/ (Fundament, siehe ARCHITEKTUR_PLAN.md und src/README.md):
//   index.html             HTML-Geruest mit den Platzhaltern /*@CSS*/ und /*@JS*/
//   styles.css             das CSS, Regel-Reihenfolge unveraendert
//   js/NN_name.js          Abschnitte des Spielskripts. Zusammen ergeben sie EINE Funktion; die Reihenfolge
//                          unten ist die Ausfuehrungsreihenfolge und bestimmt die Welt (Zufallsfolge).
//   render/shaders/*.glsl  Shader-Quelltext; im Skript steht dafuer /*@GLSL datei*/ in einem Template-String
// Weitere Platzhalter im Skript:
//   /*@MARK name*/         Zeitmarke fuer die Tests; /*@MARK name seed*/ merkt zusaetzlich den Stand der Welt-Zufallsfolge
//   /*@VERSION*/           Versionsnummer aus package.json (nur im Test-Hook)
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src'), DIST = path.join(ROOT, 'dist');
const PARTS = [
  '00_boot', '01_config', '02_math_rng', '03_renderer', '04_geometry', '05_world', '06_owl', '07_scene',
  '08_state', '09_collision', '10_flight', '11_audio', '12_input', '13_resize', '14_camera', '15_render',
  '16_hud', '17_diagnostics', '18_frame', '19_living', '19b_testhook', '20_bootstrap',
];
const TEST_ONLY = new Set(['19b_testhook']);

const fail = msg => { console.error('BUILD-FEHLER: ' + msg); process.exit(1); };
const rel = p => path.relative(ROOT, p).replace(/\\/g, '/');
const read = p => {
  if (!fs.existsSync(p)) fail('Datei fehlt: ' + rel(p));
  const buf = fs.readFileSync(p);
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) fail('BOM am Dateianfang: ' + rel(p));
  if (buf.includes(13)) fail('CR-Zeichen (Windows-Zeilenende) in ' + rel(p) + ' – nur LF erlaubt');
  return buf.toString('utf8');
};
const fillOnce = (text, mark, value, where) => {
  const n = text.split(mark).length - 1;
  if (n !== 1) fail(mark + ' kommt in ' + where + ' ' + n + '-mal vor, erwartet genau 1-mal');
  return text.replace(mark, () => value);
};

// Quellen einmal lesen.
const jsDir = path.join(SRC, 'js');
const extra = fs.readdirSync(jsDir).filter(f => !PARTS.includes(f.replace(/\.js$/, '')));
if (extra.length) fail('Datei(en) in src/js/ stehen nicht in PARTS (tools/build.js): ' + extra.join(', '));
const parts = PARTS.map(n => ({ name: n, text: read(path.join(jsDir, n + '.js')) }));
const template = read(path.join(SRC, 'index.html')), css = read(path.join(SRC, 'styles.css'));
const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
if (!/^[\w.-]+$/.test(version)) fail('Version in package.json ungueltig: ' + version);

function build(withHook) {
  let js = parts.filter(p => withHook || !TEST_ONLY.has(p.name)).map(p => p.text).join('');

  // Shader einsetzen.
  const shaders = [];
  js = js.replace(/\/\*@GLSL ([\w.-]+)\*\//g, (_, name) => {
    const glsl = read(path.join(SRC, 'render', 'shaders', name));
    if (/`|\$\{/.test(glsl)) fail(name + ' enthaelt ` oder ${ und wuerde den Template-String brechen');
    shaders.push(name);
    return glsl;
  });
  if (shaders.length !== 2) fail('erwartet 2 Shader-Platzhalter, gefunden ' + shaders.length);

  // Zeitmarken: in der Auslieferung ruhend hinter dem Testschalter, in der reinen Variante entfernt.
  const marks = [];
  js = js.replace(/\/\*@MARK (ww:\w+)( seed)?\*\//g, (_, name, seed) => {
    if (marks.includes(name)) fail('Zeitmarke doppelt: ' + name);
    marks.push(name);
    return withHook ? "window.__WW_TEST__===true&&performance.mark('" + name + "'" + (seed ? ',{detail:seed}' : '') + ');' : '';
  });
  js = js.replace(/\/\*@VERSION\*\//g, () => version);
  const left = js.match(/\/\*@[A-Z]+[^*]*\*\//);
  if (left) fail('unbekannter Platzhalter im Skript: ' + left[0]);

  // Das Skript darf den <script>-Block nicht vorzeitig beenden.
  if (/<\/script/i.test(js) || js.includes('<!--')) fail('Skript enthaelt </script oder <!--');

  let html = fillOnce(template, '/*@CSS*/', css, 'src/index.html');
  html = fillOnce(html, '/*@JS*/', js, 'src/index.html');
  return { buf: Buffer.from(html, 'utf8'), shaders, marks };
}

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const ship = build(true), pure = build(false);
fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, 'wickwood.html'), ship.buf);
fs.writeFileSync(path.join(DIST, 'wickwood.pure.html'), pure.buf);
// Kein Zeitstempel: gleiche Quellen ergeben immer dieselben Bytes.
const info = {
  version, node: process.version, parts: PARTS.length, shaders: ship.shaders, marks: ship.marks,
  'dist/wickwood.html': { bytes: ship.buf.length, sha256: sha(ship.buf) },
  'dist/wickwood.pure.html': { bytes: pure.buf.length, sha256: sha(pure.buf) },
};
fs.writeFileSync(path.join(DIST, 'build-info.json'), JSON.stringify(info, null, 1) + '\n');
console.log('dist/wickwood.html       ' + ship.buf.length + ' B  SHA-256 ' + sha(ship.buf) + '  (Auslieferung, Hook ruht)');
console.log('dist/wickwood.pure.html  ' + pure.buf.length + ' B  SHA-256 ' + sha(pure.buf) + '  (ohne Hook)');

// Optional: Byte-Vergleich mit Referenzdateien.
let bad = 0;
for (const [flag, out] of [['--expect', ship.buf], ['--expect-pure', pure.buf]]) {
  const i = process.argv.indexOf(flag);
  if (i < 0) continue;
  const refPath = process.argv[i + 1];
  if (!refPath || refPath.startsWith('--')) fail(flag + ' braucht einen Dateipfad');
  const ref = fs.readFileSync(path.resolve(refPath));
  const what = flag === '--expect' ? 'wickwood.html' : 'wickwood.pure.html';
  if (ref.equals(out)) { console.log('BYTE-IDENTISCH: ' + what + ' = ' + refPath); continue; }
  bad++;
  let k = 0; while (k < ref.length && k < out.length && ref[k] === out[k]) k++;
  console.log('ABWEICHUNG: ' + what + ' zu ' + refPath + ' (' + ref.length + ' B) ab Byte ' + k + ':');
  console.log('  Referenz: ' + JSON.stringify(ref.subarray(k, k + 80).toString('utf8')));
  console.log('  Build:    ' + JSON.stringify(out.subarray(k, k + 80).toString('utf8')));
}
process.exit(bad ? 1 : 0);
