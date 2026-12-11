// ESLint ueber die Spielquellen (Regeln in eslint.config.js).
// Bis Schritt 5 sind die JS-Teile keine eigenstaendigen Dateien: sie werden zusammengehaengt (mit Test-Hook) und als eine
// Datei geprueft; die Meldungen werden auf Teil und Zeile zurueckgerechnet.
//   node tools/lint.js     Exit 1 bei Fehlern
'use strict';
const fs = require('fs'), path = require('path');
const { ESLint } = require('eslint');
const { PARTS } = require('./parts');

const ROOT = path.join(__dirname, '..'), JS = path.join(ROOT, 'src', 'js');
(async () => {
  const texts = PARTS.map(n => fs.readFileSync(path.join(JS, n + '.js'), 'utf8'));
  const starts = []; let line = 1;
  for (const t of texts) { starts.push(line); line += t.split('\n').length - 1; }
  const where = l => { let i = 0; while (i + 1 < starts.length && starts[i + 1] <= l) i++; return 'src/js/' + PARTS[i] + '.js:' + (l - starts[i] + 1); };
  const eslint = new ESLint({ cwd: ROOT });
  const [res] = await eslint.lintText(texts.join(''), { filePath: path.join(ROOT, 'src', 'js', '_joined.js') });
  for (const m of res.messages) console.log(where(m.line) + ':' + m.column + '  ' + (m.ruleId || 'parse') + '  ' + m.message);
  console.log(res.errorCount ? res.errorCount + ' Fehler' : 'ESLint ok (' + PARTS.length + ' Teile, 0 Fehler)');
  process.exit(res.errorCount ? 1 : 0);
})().catch(e => { console.error('LINT-FEHLER: ' + e.message); process.exit(1); });
