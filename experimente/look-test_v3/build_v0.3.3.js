// Builds Wickwood_V0.3.3/wickwood_v0.3.3.html = V0.3.2 reference + approved look V3 + version label 0.3.3.
// Usage: node experimente/look-test_v3/build_v0.3.3.js
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { V3 } = require('./lookdev.js');
const ROOT = path.join(__dirname, '../..');
const REF = path.join(ROOT, 'Wickwood_V0.3.2/wickwood_v0.3.2.html');
const OUT = path.join(ROOT, 'Wickwood_V0.3.3/wickwood_v0.3.3.html');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
if (sha(fs.readFileSync(REF)) !== '66a6eb0ff34ed053046e8cacb957b93b17d5de1f5074886ba15fac95740fca15') throw new Error('reference V0.3.2 changed');
let s = fs.readFileSync(REF, 'utf8');
for (const [a, b] of V3.concat([
  ['THE OWL · NATURAL MOVEMENT / 0.3.1', 'THE OWL · NATURAL MOVEMENT / 0.3.3'],
  ['PROTOTYP 0.3.1', 'PROTOTYP 0.3.3'],
])) { const n = s.split(a).length - 1; if (n !== 1) throw new Error('anchor x' + n + ' ' + a.slice(0, 40)); s = s.replace(a, b); }
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, s);
console.log('written', path.relative(ROOT, OUT), Buffer.byteLength(s), 'bytes, sha256', sha(s));
