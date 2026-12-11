// Wickwood-Build: buendelt die ES-Module in src/ mit esbuild zu genau einer spielbaren HTML-Datei.
// Das Spiel selbst hat keine Abhaengigkeiten; esbuild ist nur Entwicklungswerkzeug (npm ci).
//
//   node tools/build.js   -> dist/wickwood.html, dist/wickwood.pure.html, dist/build-info.json
//
// Zwei Ausgaben aus denselben Quellen:
//   wickwood.html       die Auslieferung. Enthaelt den Test-Zugang (src/debug/testhook.js) und die Zeitmarken
//                       (src/debug/marks.js); beide ruhen, solange die Seite nicht vor dem Laden
//                       window.__WW_TEST__ = true setzt (nur die Tests tun das).
//   wickwood.pure.html  dasselbe ohne Test-Zugang und Zeitmarken (__WW_HOOK__ = false; esbuild laesst den Hook weg).
//
// Aufbau von src/ siehe src/README.md. Einstieg ist src/main.js; dort steht die Startreihenfolge.
// Das Geruest src/index.html bekommt CSS (/*@CSS*/) und Skript (/*@JS*/). Shader (.glsl) werden als Text importiert.
// Konstanten zur Bauzeit: __WW_HOOK__ (true/false), __WW_VERSION__ (aus package.json).
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const esbuild = require('esbuild');

const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src'), DIST = path.join(ROOT, 'dist');
const fail = msg => { console.error('BUILD-FEHLER: ' + msg); process.exit(1); };
const rel = p => path.relative(ROOT, p).replace(/\\/g, '/');

// Alle Quellen pruefen: nur LF, kein BOM; Shader beginnen mit #version.
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const sources = walk(SRC).filter(f => /\.(js|css|html|glsl)$/.test(f));
for (const f of sources) {
  const buf = fs.readFileSync(f);
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) fail('BOM am Dateianfang: ' + rel(f));
  if (buf.includes(13)) fail('CR-Zeichen (Windows-Zeilenende) in ' + rel(f) + ' – nur LF erlaubt');
  if (f.endsWith('.glsl') && !buf.toString('utf8').startsWith('#version 300 es\n')) fail(rel(f) + ': erste Zeile muss #version 300 es sein');
}
const read = p => fs.readFileSync(p, 'utf8');
const template = read(path.join(SRC, 'index.html')), css = read(path.join(SRC, 'styles.css'));
const version = JSON.parse(read(path.join(ROOT, 'package.json'))).version;
if (!/^[\w.-]+$/.test(version)) fail('Version in package.json ungueltig: ' + version);

function bundle(withHook) {
  let r;
  try {
    r = esbuild.buildSync({
      entryPoints: [path.join(SRC, 'main.js')], absWorkingDir: ROOT, bundle: true, write: false, format: 'iife',
      target: 'esnext', charset: 'utf8', legalComments: 'none', minify: false, logLevel: 'silent',
      loader: { '.glsl': 'text' },
      define: { __WW_HOOK__: String(withHook), __WW_VERSION__: JSON.stringify(version) },
      // Das Buendel ist ein normales Skript; ES-Module sind immer strikt, also auch das Buendel.
      banner: { js: '"use strict";' },
      metafile: true,
    });
  } catch (e) { fail('esbuild: ' + (e.errors || []).map(x => (x.location ? x.location.file + ':' + x.location.line + ' ' : '') + x.text).join(' | ')); }
  if (r.warnings.length) fail('esbuild-Warnungen: ' + r.warnings.map(x => (x.location ? x.location.file + ':' + x.location.line + ' ' : '') + x.text).join(' | '));
  const js = '\n' + r.outputFiles[0].text;
  // Das Skript darf den <script>-Block nicht vorzeitig beenden.
  if (/<\/script/i.test(js) || js.includes('<!--')) fail('Skript enthaelt </script oder <!--');
  const inputs = Object.keys(r.metafile.inputs);
  return { js, inputs };
}
const fillOnce = (text, mark, value) => {
  const n = text.split(mark).length - 1;
  if (n !== 1) fail(mark + ' kommt in src/index.html ' + n + '-mal vor, erwartet genau 1-mal');
  return text.replace(mark, () => value);
};
const page = js => Buffer.from(fillOnce(fillOnce(template, '/*@CSS*/', css), '/*@JS*/', js), 'utf8');

const ship = bundle(true), pure = bundle(false);
const shipBuf = page(ship.js), pureBuf = page(pure.js);
// Jede Quelldatei muss im Buendel landen; sonst liegt dort toter Code.
const used = new Set(ship.inputs.map(p => p.replace(/\\/g, '/')));
const unused = sources.filter(f => /\.(js|glsl)$/.test(f) && !used.has(rel(f)));
if (unused.length) fail('Datei(en) in src/ werden nirgends importiert: ' + unused.map(rel).join(', '));

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, 'wickwood.html'), shipBuf);
fs.writeFileSync(path.join(DIST, 'wickwood.pure.html'), pureBuf);
// Kein Zeitstempel: gleiche Quellen ergeben immer dieselben Bytes.
const info = {
  version, node: process.version, esbuild: esbuild.version, modules: ship.inputs.length,
  'dist/wickwood.html': { bytes: shipBuf.length, sha256: sha(shipBuf) },
  'dist/wickwood.pure.html': { bytes: pureBuf.length, sha256: sha(pureBuf) },
};
fs.writeFileSync(path.join(DIST, 'build-info.json'), JSON.stringify(info, null, 1) + '\n');
console.log('dist/wickwood.html       ' + shipBuf.length + ' B  SHA-256 ' + sha(shipBuf) + '  (Auslieferung, Hook ruht)');
console.log('dist/wickwood.pure.html  ' + pureBuf.length + ' B  SHA-256 ' + sha(pureBuf) + '  (ohne Hook)');
