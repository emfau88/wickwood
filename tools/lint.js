// ESLint ueber alle Module in src/ (Regeln in eslint.config.js).
//   node tools/lint.js     Exit 1 bei Fehlern
'use strict';
const path = require('path');
const { ESLint } = require('eslint');

const ROOT = path.join(__dirname, '..');
(async () => {
  const eslint = new ESLint({ cwd: ROOT });
  const results = await eslint.lintFiles(['src/**/*.js']);
  let errors = 0;
  for (const r of results) for (const m of r.messages) {
    errors += m.severity === 2 ? 1 : 0;
    console.log(path.relative(ROOT, r.filePath).replace(/\\/g, '/') + ':' + m.line + ':' + m.column + '  ' + (m.ruleId || 'parse') + '  ' + m.message);
  }
  console.log(errors ? errors + ' Fehler' : 'ESLint ok (' + results.length + ' Module, 0 Fehler)');
  process.exit(errors ? 1 : 0);
})().catch(e => { console.error('LINT-FEHLER: ' + e.message); process.exit(1); });
