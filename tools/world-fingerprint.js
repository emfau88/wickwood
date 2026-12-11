// Welt-Fingerabdruck ohne Browser (unter 1 s).
// Fuehrt die Abschnitte 01-07 einer Wickwood-HTML-Datei (Konfiguration bis Szene) in Node mit einer
// WebGL-Attrappe aus und gibt aus:
//   - seed nach createWorld, createOwl, createEffects (Zufalls-Fingerabdruck) und Anzahl rand()-Aufrufe
//   - Weltzahlen (Eckpunkte, Chunks, Hindernisse, Landeplaetze, Haeuser)
//   - Farb- und Geometrie-Hash ueber die Chunk-Puffer, gleiche Rechnung wie audit/tests/t12_hash.js
// Der Geometrie-Hash haengt von der JavaScript-Engine ab (letzte Bits von Math.sin/cos usw.): dieselbe Datei
// ergibt in Chromium 148 7269840d, unter Node 22 (V8 12.4) 5948ee46. Er wird deshalb nur verglichen, wenn die
// V8-Version der Sollwerte (_v8) mit der aktuellen uebereinstimmt; Zufall, Zahlen und Farb-Hash immer.
// Aufruf: node tools/world-fingerprint.js <datei.html> [--expect tests/golden/v0.3.4/world.json]
// Mit --expect: Exit-Code 1, wenn ein Wert von der Sollwert-Datei abweicht.
'use strict';
const fs = require('fs');
const args = process.argv.slice(2);
const file = args.find(a => !a.startsWith('--') && !a.endsWith('.json')) || 'Wickwood_V0.3.4/wickwood_v0.3.4.html';
const expectPath = args.includes('--expect') ? args[args.indexOf('--expect') + 1] : null;

const html = fs.readFileSync(file, 'utf8');
const js = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
// Abschnittskoepfe: '// ----' gefolgt von '// 01 /'; Einrueckung egal (V0.3.4: 4 Leerzeichen, formatiert ab Schritt 3: 2).
const banner = n => { const m = new RegExp('^[ \\t]*// -{20,}\\n[ \\t]*// ' + n + ' /', 'm').exec(js); return m ? m.index : -1; };
const a = banner('01'), b = banner('08');
if (a < 0 || b < 0) throw new Error('Abschnitte 01 und 08 nicht gefunden');
let part = js.slice(a, b);

// Messpunkte einsetzen, ohne die Rechnung zu veraendern (eindeutige Textstellen, Leerraum egal, sonst Abbruch).
const patch = (from, to) => {
  const re = new RegExp(from, 'g'), n = (part.match(re) || []).length;
  if (n !== 1) throw new Error('Textstelle nicht eindeutig (' + n + '-mal): ' + from);
  part = part.replace(re, to);
};
patch('(const rand = \\(\\) => \\{)(\\s*seed =)', '$1 __n.calls++;$2');
patch('(const worldData = createWorld\\(\\);)', '$1__n.mark("world");');
patch('(= createOwl\\(\\);)', '$1__n.mark("owl");');

// WebGL-Attrappe: merkt sich pro Vertex-Array den Puffer und dessen Daten (wie der Browser-Test per Readback).
const gl = (() => {
  let vao = null, buf = null;
  const fns = {
    createVertexArray: () => ({ buf: null }), bindVertexArray: v => { vao = v; },
    createBuffer: () => ({ data: null }), bindBuffer: (t, bb) => { buf = bb; if (vao && bb) vao.buf = bb; },
    bufferData: (t, data) => { if (buf) buf.data = data; },
    getShaderParameter: () => true, getProgramParameter: () => true, getUniformLocation: (p, n) => ({ n }),
  };
  return new Proxy({}, { get: (t, k) => fns[k] || (typeof k === 'string' && /^[A-Z_0-9]+$/.test(k) ? 1 : () => ({})) });
})();

const __n = { calls: 0, seeds: {}, randCalls: {}, mark(name) { this.seeds[name] = this.getSeed(); this.randCalls[name] = this.calls; } };
const t0 = process.hrtime.bigint();
// window ist leer: die ruhenden Zeitmarken einer Auslieferung (window.__WW_TEST__===true&&...) bleiben aus.
const out = new Function('gl', '__n', 'window', '"use strict";__n.getSeed=()=>seed;' + part +
  ';__n.mark("effects");return {worldChunks,decoChunks,waterChunks,coll:worldData.coll,perches:worldData.perches,houses:worldData.houses};')(gl, __n, {});
const ms = Number(process.hrtime.bigint() - t0) / 1e6;

const fnv = () => { let h = 2166136261 >>> 0; return { add(u) { h = Math.imul(h ^ u, 16777619) >>> 0; }, get v() { return h.toString(16).padStart(8, '0'); } }; };
const geo = fnv(), col = fnv(); let verts = 0;
for (const list of [out.worldChunks, out.decoChunks, out.waterChunks]) for (const c of list) {
  const u = new Uint32Array(c.gpu.vao.buf.data.buffer);
  for (let i = 0; i < u.length; i++) { const k = i % 10; (k >= 6 && k <= 8 ? col : geo).add(u[i]); }
  verts += u.length / 10;
}
const res = {
  seeds: __n.seeds, randCalls: __n.randCalls,
  verts, tris: verts / 3, chunks: [out.worldChunks.length, out.decoChunks.length, out.waterChunks.length],
  colliders: out.coll.length, perches: out.perches.length, houses: out.houses.length,
  colourHash: col.v, geoHashNode: geo.v, _v8: process.versions.v8,
};
console.log(JSON.stringify(res));
console.log('Dauer ' + ms.toFixed(0) + ' ms');
if (expectPath) {
  const want = JSON.parse(fs.readFileSync(expectPath, 'utf8'));
  const sameEngine = want._v8 === res._v8;
  if (!sameEngine) console.log('Hinweis: andere V8-Version als bei den Sollwerten (' + want._v8 + '), Geometrie-Hash wird nicht verglichen.');
  const diffs = Object.keys(want).filter(k => !k.startsWith('_') && (sameEngine || k !== 'geoHashNode') && JSON.stringify(want[k]) !== JSON.stringify(res[k]));
  for (const k of diffs) console.log('ABWEICHUNG ' + k + ': soll ' + JSON.stringify(want[k]) + ', ist ' + JSON.stringify(res[k]));
  console.log(diffs.length ? 'Welt-Fingerabdruck WEICHT AB' : 'Welt-Fingerabdruck stimmt mit ' + expectPath + ' ueberein.');
  process.exit(diffs.length ? 1 : 0);
}
