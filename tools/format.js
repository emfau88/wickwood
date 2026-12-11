// Formatiert die Spielquellen mit Prettier (Regeln in .prettierrc.json): alle Module src/**/*.js und src/styles.css.
// Nicht formatiert: src/index.html (Leerraum im Markup ist sichtbar) und die Shader (.glsl).
//
//   node tools/format.js           formatieren und schreiben
//   node tools/format.js --check   nur pruefen; Exit 1, wenn eine Datei nicht formatiert ist
'use strict';
const fs = require('fs'), path = require('path');
const prettier = require('prettier');

const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src');
const check = process.argv.includes('--check');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

(async () => {
  const files = walk(SRC).filter(f => /\.(js|css)$/.test(f)).sort();
  const changed = [];
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    const options = { ...(await prettier.resolveConfig(f)), filepath: f };
    const out = await prettier.format(text, options);
    if (out !== text) { changed.push(path.relative(ROOT, f).replace(/\\/g, '/')); if (!check) fs.writeFileSync(f, out); }
  }
  if (check) {
    console.log(changed.length ? 'NICHT FORMATIERT: ' + changed.join(', ') : 'Formatierung ok (' + files.length + ' Dateien)');
    process.exit(changed.length ? 1 : 0);
  }
  console.log(changed.length ? 'formatiert: ' + changed.length + ' Dateien' : 'nichts zu tun');
})().catch(e => { console.error('FORMAT-FEHLER: ' + e.message); process.exit(1); });
