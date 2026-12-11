// Formatiert die Spielquellen mit Prettier (Fundament Schritt 3; Regeln in .prettierrc.json).
// Die JS-Teile in src/js/ sind bis Schritt 5 keine eigenstaendigen Dateien, sondern Stuecke EINER Funktion.
// Deshalb werden sie mit Trennmarken zusammengehaengt, als Ganzes formatiert und an den Marken wieder geteilt.
// src/styles.css wird direkt formatiert. Nicht formatiert: src/index.html (Leerraum im Markup ist sichtbar) und die Shader.
//
//   node tools/format.js           formatieren und schreiben
//   node tools/format.js --check   nur pruefen; Exit 1, wenn eine Datei nicht formatiert ist
'use strict';
const fs = require('fs'), path = require('path');
const prettier = require('prettier');
const { PARTS } = require('./parts');

const ROOT = path.join(__dirname, '..'), JS = path.join(ROOT, 'src', 'js'), CSS = path.join(ROOT, 'src', 'styles.css');
const check = process.argv.includes('--check');
const MARK = name => '/*@PART ' + name + '*/';

(async () => {
  const options = { ...(await prettier.resolveConfig(path.join(ROOT, 'src', 'x.js'))), parser: 'babel' };
  const before = PARTS.map(n => fs.readFileSync(path.join(JS, n + '.js'), 'utf8'));
  // Marke an den Anfang jedes Teils ausser dem ersten. Die Teile beginnen zwischen zwei Anweisungen der Funktion,
  // die Marke ist dort ein Kommentar in eigener Zeile und bleibt beim Formatieren an ihrer Stelle.
  const joined = before.map((t, i) => (i ? MARK(PARTS[i]) + '\n' : '') + t).join('');
  const formatted = await prettier.format(joined, options);
  const pieces = formatted.split(/^[ \t]*\/\*@PART (\w+)\*\/\n/m);
  // split mit Gruppe: [teil0, name1, teil1, name2, teil2, ...]
  const names = [PARTS[0]], after = [pieces[0]];
  for (let i = 1; i < pieces.length; i += 2) { names.push(pieces[i]); after.push(pieces[i + 1]); }
  if (names.join() !== PARTS.join()) throw new Error('Trennmarken nach dem Formatieren nicht wiedergefunden: ' + names.join());

  const changed = [];
  PARTS.forEach((n, i) => {
    // Der erste Teil beginnt im Geruest direkt nach <script>; die fuehrende Leerzeile bleibt erhalten.
    const text = i === 0 && before[0].startsWith('\n') && !after[0].startsWith('\n') ? '\n' + after[0] : after[i];
    if (text !== before[i]) { changed.push('src/js/' + n + '.js'); if (!check) fs.writeFileSync(path.join(JS, n + '.js'), text); }
  });
  const css = fs.readFileSync(CSS, 'utf8');
  const cssOut = await prettier.format(css, { ...options, parser: 'css' });
  if (cssOut !== css) { changed.push('src/styles.css'); if (!check) fs.writeFileSync(CSS, cssOut); }

  if (check) {
    console.log(changed.length ? 'NICHT FORMATIERT: ' + changed.join(', ') : 'Formatierung ok (' + (PARTS.length + 1) + ' Dateien)');
    process.exit(changed.length ? 1 : 0);
  }
  console.log(changed.length ? 'formatiert: ' + changed.length + ' Dateien' : 'nichts zu tun');
})().catch(e => { console.error('FORMAT-FEHLER: ' + e.message); process.exit(1); });
