// Release (ARCHITEKTUR_PLAN.md 3.4): bauen, vollstaendiges Gate, Auslieferung ablegen und einfrieren.
//   node tools/release.js                        (npm run release) Version aus package.json, Ablage im Repo-Wurzelordner:
//                                                Wickwood_V<version>/wickwood_v<version>.html und Wickwood_V<version>.zip
//                                                (genau diese eine Datei im Wurzelordner des Archivs); beide kommen in tools/frozen.json
//   node tools/release.js --dry-run [ordner]     Probelauf: alles in [ordner] (ohne Angabe ein neuer Temp-Ordner), frozen.json bleibt
//   node tools/release.js --dry-run --skip-gate  Probelauf ohne Gate, nur zum Ausprobieren des Ablaufs
// Bricht ab, wenn Versionsordner oder ZIP schon existieren. Es wird nie eine vorhandene Datei ueberschrieben.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { spawnSync } = require('child_process');
const { writeZip, readZip } = require('./zip');

const ROOT = path.join(__dirname, '..'), FROZEN = path.join(__dirname, 'frozen.json'), DIST = path.join(ROOT, 'dist', 'wickwood.html');
const fail = msg => { console.error('\nRELEASE ABGEBROCHEN: ' + msg); process.exit(1); };
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const step = msg => console.log('\n== ' + msg);
const runNode = script => spawnSync(process.execPath, [script], { cwd: ROOT, stdio: 'inherit' }).status;

// ---- Aufruf -------------------------------------------------------------------------------------------
const args = process.argv.slice(2), di = args.indexOf('--dry-run'), dry = di >= 0;
const dryDir = dry && args[di + 1] && !args[di + 1].startsWith('--') ? args[di + 1] : null;
const skipGate = args.includes('--skip-gate');
const unknown = args.filter((a, i) => a !== '--dry-run' && a !== '--skip-gate' && !(dryDir && i === di + 1));
if (unknown.length) fail('unbekannte Angabe: ' + unknown.join(' '));
if (skipGate && !dry) fail('--skip-gate ist nur zusammen mit --dry-run erlaubt. Ein echtes Release laeuft immer durch das Gate.');

const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
if (!/^\d[\w.-]*$/.test(version)) fail('Version in package.json ungueltig: ' + version);
// Ohne Ordnerangabe ein neuer Temp-Ordner; angelegt wird er erst beim Ablegen, ein Abbruch hinterlaesst nichts.
const out = dry ? path.resolve(dryDir || path.join(os.tmpdir(), 'wickwood-release-' + Date.now().toString(36) + process.pid)) : ROOT;
if (dry && path.relative(ROOT, out) === '') fail('ein Probelauf darf nicht in den Repo-Wurzelordner schreiben');
const dirName = 'Wickwood_V' + version, htmlName = 'wickwood_v' + version + '.html', zipName = dirName + '.zip';
const htmlRel = dirName + '/' + htmlName, dirPath = path.join(out, dirName), zipPath = path.join(out, zipName);
console.log((dry ? 'PROBELAUF' : 'RELEASE') + ' Version ' + version + ' -> ' + (dry ? out : 'Repo-Wurzelordner'));

// ---- Vorpruefungen: nichts ueberschreiben ---------------------------------------------------------------
for (const [p, name] of [[dirPath, dirName + '/'], [zipPath, zipName]])
  if (fs.existsSync(p)) fail(name + ' existiert schon' + (dry ? ' in ' + out : '') + '. Eine abgelegte Version wird nie ueberschrieben; '
    + 'fuer einen neuen Stand die Version in package.json erhoehen.');
const frozenText = fs.readFileSync(FROZEN, 'utf8'), frozen = JSON.parse(frozenText);
// Gleiches Layout wie die Datei von Hand: eine Zeile pro eingefrorener Datei.
const frozenLine = (k, v) => '    ' + JSON.stringify(k) + ': { "bytes": ' + v.bytes + ', "sha256": "' + v.sha256 + '" }';
const frozenJson = f => '{\n  "comment": ' + JSON.stringify(f.comment) + ',\n  "files": {\n'
  + Object.entries(f.files).map(([k, v]) => frozenLine(k, v)).join(',\n') + '\n  }\n}\n';
if (frozenJson(frozen) !== frozenText) fail('tools/frozen.json hat nicht das erwartete Format (comment + files mit bytes/sha256); bitte pruefen.');
if (!dry && (frozen.files[htmlRel] || frozen.files[zipName])) fail(htmlRel + ' oder ' + zipName + ' steht schon in tools/frozen.json.');
const dirty = spawnSync('git', ['status', '--porcelain', '--', 'src', 'tools/build.js'], { cwd: ROOT, encoding: 'utf8' });
if (dirty.status === 0 && dirty.stdout.trim())
  console.log('HINWEIS: nicht eingecheckte Aenderungen in den Quellen. Die Auslieferung laesst sich erst nach dem Commit nachbauen:\n' + dirty.stdout.trimEnd());

// ---- 1. Bauen, 2. Gate ----------------------------------------------------------------------------------
step('1/4 Bauen (tools/build.js)');
if (runNode('tools/build.js') !== 0) fail('Build fehlgeschlagen.');
const built = sha(fs.readFileSync(DIST));
const info = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'build-info.json'), 'utf8'));
if (info.version !== version) fail('dist/build-info.json nennt Version ' + info.version + ', package.json ' + version + '.');

step('2/4 Vollstaendiges Gate (tests/run.js)');
if (skipGate) console.log('UEBERSPRUNGEN (--skip-gate, nur im Probelauf erlaubt)');
else if (runNode('tests/run.js') !== 0) fail('Gate nicht gruen. Es wurde nichts abgelegt.');
const html = fs.readFileSync(DIST);
if (sha(html) !== built) fail('dist/wickwood.html hat sich waehrend des Gates geaendert (Quellen bearbeitet?). Es wurde nichts abgelegt.');
if (!html.includes('V' + version)) console.log('HINWEIS: "V' + version + '" steht nirgends in der Datei (Kopfkommentar in src/index.html noch alt?).');

// ---- 3. Ablegen -----------------------------------------------------------------------------------------
step('3/4 Ablegen');
fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(dirPath); // ohne recursive: Fehler, falls der Ordner inzwischen existiert
fs.writeFileSync(path.join(dirPath, htmlName), html, { flag: 'wx' });
writeZip(zipPath, [{ name: htmlName, data: html }]);
const files = [[htmlRel, fs.readFileSync(path.join(dirPath, htmlName))], [zipName, fs.readFileSync(zipPath)]];
const entries = readZip(files[1][1]);
if (!files[0][1].equals(html) || entries.length !== 1 || entries[0].name !== htmlName || !entries[0].data.equals(html))
  fail('Kontrolle nach dem Schreiben fehlgeschlagen (HTML oder ZIP-Inhalt weicht ab). Die Dateien bleiben zur Untersuchung liegen.');
console.log('Kontrolle: HTML = dist/wickwood.html, ZIP enthaelt genau ' + htmlName + ' (CRC ok, Inhalt = HTML)');

// ---- 4. Bericht und Einfrieren --------------------------------------------------------------------------
step('4/4 Bytes und SHA-256 (fuer den Testbericht)');
const w = Math.max(...files.map(f => f[0].length));
for (const [name, buf] of files) console.log(name.padEnd(w + 2) + String(buf.length).padStart(7) + ' B  SHA-256 ' + sha(buf));
for (const [name, buf] of files) frozen.files[name] = { bytes: buf.length, sha256: sha(buf) };
if (dry) {
  console.log('\nPROBELAUF fertig: ' + out + '\ntools/frozen.json bleibt unveraendert. Ein echtes Release wuerde eintragen:');
  for (const [name] of files) console.log(frozenLine(name, frozen.files[name]));
  process.exit(0);
}
fs.writeFileSync(FROZEN, frozenJson(frozen));
console.log('\ntools/frozen.json ergaenzt um ' + htmlRel + ' und ' + zipName + '.');
if (runNode('tools/check-frozen.js') !== 0) fail('check-frozen meldet eine Abweichung.');
console.log('\nRELEASE ' + version + ' fertig. Noch von Hand: Link auf der Startseite index.html, in README.md und in spielen/index.html (fester Link zur besten Version), Testbericht in ' + dirName
  + '/, dann ' + dirName + '/, ' + zipName + ' und tools/frozen.json committen.');
