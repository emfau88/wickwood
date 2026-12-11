// Prueft, dass keine eingefrorene Auslieferung veraendert wurde (Groesse und SHA-256 aus tools/frozen.json).
// Aufruf: node tools/check-frozen.js   -> Exit-Code 1 bei jeder Abweichung.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const { files } = JSON.parse(fs.readFileSync(path.join(__dirname, 'frozen.json'), 'utf8'));
let bad = 0;
for (const [rel, want] of Object.entries(files)) {
  const p = path.join(root, rel);
  if (!fs.existsSync(p)) { console.log('FEHLT      ' + rel); bad++; continue; }
  const buf = fs.readFileSync(p), sha = crypto.createHash('sha256').update(buf).digest('hex');
  const ok = buf.length === want.bytes && sha === want.sha256;
  if (!ok) bad++;
  console.log((ok ? 'ok         ' : 'GEAENDERT  ') + rel + '  ' + buf.length + ' B  ' + sha.slice(0, 8));
}
console.log(bad ? bad + ' Abweichung(en)' : 'Alle ' + Object.keys(files).length + ' eingefrorenen Dateien unveraendert.');
process.exit(bad ? 1 : 0);
