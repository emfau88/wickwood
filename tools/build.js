// Wickwood-Build: setzt src/ wieder zu genau einer spielbaren HTML-Datei zusammen.
// Ohne Abhaengigkeiten, nur Node. Die Teile werden in fester Reihenfolge Zeichen fuer Zeichen aneinandergehaengt.
//
//   node tools/build.js                      -> dist/wickwood.html und dist/build-info.json
//   node tools/build.js --expect <datei>     -> zusaetzlich Byte-Vergleich, Exit-Code 1 bei Abweichung
//
// Aufbau von src/ (Fundament Schritt 1, siehe ARCHITEKTUR_PLAN.md):
//   index.html             HTML-Geruest mit den Platzhaltern /*@CSS*/ und /*@JS*/
//   styles.css             das CSS, Regel-Reihenfolge unveraendert
//   js/NN_name.js          Abschnitte des Spielskripts. Zusammen ergeben sie EINE Funktion; die Reihenfolge
//                          unten ist die Ausfuehrungsreihenfolge und bestimmt die Welt (Zufallsfolge).
//   render/shaders/*.glsl  Shader-Quelltext; im Skript steht dafuer /*@GLSL datei*/ in einem Template-String
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src'), DIST = path.join(ROOT, 'dist');
const PARTS = [
  '00_boot', '01_config', '02_math_rng', '03_renderer', '04_geometry', '05_world', '06_owl', '07_scene',
  '08_state', '09_collision', '10_flight', '11_audio', '12_input', '13_resize', '14_camera', '15_render',
  '16_hud', '17_diagnostics', '18_frame', '19_living', '20_bootstrap',
];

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

// 1. Teile lesen; nur die aufgelisteten Dateien gehoeren zum Build.
const jsDir = path.join(SRC, 'js');
const extra = fs.readdirSync(jsDir).filter(f => !PARTS.includes(f.replace(/\.js$/, '')));
if (extra.length) fail('Datei(en) in src/js/ stehen nicht in PARTS (tools/build.js): ' + extra.join(', '));
let js = PARTS.map(n => read(path.join(jsDir, n + '.js'))).join('');

// 2. Shader einsetzen.
const shaders = [];
js = js.replace(/\/\*@GLSL ([\w.-]+)\*\//g, (_, name) => {
  const glsl = read(path.join(SRC, 'render', 'shaders', name));
  if (/`|\$\{/.test(glsl)) fail(name + ' enthaelt ` oder ${ und wuerde den Template-String brechen');
  shaders.push(name);
  return glsl;
});
if (shaders.length !== 2) fail('erwartet 2 Shader-Platzhalter, gefunden ' + shaders.length);

// 3. Das Skript darf den <script>-Block nicht vorzeitig beenden.
if (/<\/script/i.test(js) || js.includes('<!--')) fail('Skript enthaelt </script oder <!--');

// 4. Geruest fuellen.
let html = read(path.join(SRC, 'index.html'));
html = fillOnce(html, '/*@CSS*/', read(path.join(SRC, 'styles.css')), 'src/index.html');
html = fillOnce(html, '/*@JS*/', js, 'src/index.html');

// 5. Schreiben. Kein Zeitstempel: gleiche Quellen ergeben immer dieselben Bytes.
const out = Buffer.from(html, 'utf8');
const sha = crypto.createHash('sha256').update(out).digest('hex');
fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, 'wickwood.html'), out);
const info = { file: 'dist/wickwood.html', bytes: out.length, sha256: sha, parts: PARTS.length, shaders, node: process.version };
fs.writeFileSync(path.join(DIST, 'build-info.json'), JSON.stringify(info, null, 1) + '\n');
console.log('dist/wickwood.html  ' + out.length + ' B  SHA-256 ' + sha);

// 6. Optional: Byte-Vergleich mit einer Referenzdatei.
const ei = process.argv.indexOf('--expect');
if (ei > 0) {
  const refPath = process.argv[ei + 1];
  if (!refPath) fail('--expect braucht einen Dateipfad');
  const ref = fs.readFileSync(path.resolve(refPath));
  if (ref.equals(out)) { console.log('BYTE-IDENTISCH mit ' + refPath); process.exit(0); }
  let i = 0; while (i < ref.length && i < out.length && ref[i] === out[i]) i++;
  console.log('ABWEICHUNG zu ' + refPath + ' (' + ref.length + ' B) ab Byte ' + i + ':');
  console.log('  Referenz: ' + JSON.stringify(ref.subarray(i, i + 80).toString('utf8')));
  console.log('  Build:    ' + JSON.stringify(out.subarray(i, i + 80).toString('utf8')));
  process.exit(1);
}
