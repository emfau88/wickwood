// Welt-Fingerabdruck ohne Browser (unter 1 s).
// Fuehrt die Weltentstehung (Konfiguration bis Szene: GPU-Programm, Welt, Eule, Chunks, Kollisionsraster, Effekte) in
// Node mit einer WebGL-Attrappe aus und gibt aus:
//   - seed nach createWorld, createOwl, createEffects (Zufalls-Fingerabdruck) und Anzahl rand()-Aufrufe
//   - Weltzahlen (Eckpunkte, Chunks, Hindernisse, Landeplaetze, Haeuser)
//   - Farb- und Geometrie-Hash ueber die Chunk-Puffer, gleiche Rechnung wie tests/browser/t12_hash.js
// Zwei Quellen:
//   --src              die ES-Module in src/ (ab Fundament Schritt 5): esbuild buendelt einen kleinen Einstieg, der
//                      dieselben init-Funktionen in derselben Reihenfolge aufruft wie src/main.js
//   <datei.html>       eine Einzeldatei bis V0.3.4 (Abschnitte 01-07 werden aus dem Skript geschnitten)
// Der Geometrie-Hash haengt von der JavaScript-Engine ab (letzte Bits von Math.sin/cos usw.): dieselbe Welt ergibt
// in Chromium 148 7269840d, unter Node 22 (V8 12.4) 5948ee46. Er wird deshalb nur verglichen, wenn die V8-Version
// der Sollwerte (_v8) mit der aktuellen uebereinstimmt; Zufall, Zahlen und Farb-Hash immer.
// Aufruf: node tools/world-fingerprint.js (--src | <datei.html>) [--expect tests/golden/v0.3.4/world.json]
// Mit --expect: Exit-Code 1, wenn ein Wert von der Sollwert-Datei abweicht.
'use strict';
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2);
const fromSrc = args.includes('--src');
const file = args.find(a => !a.startsWith('--') && !a.endsWith('.json')) || 'Wickwood_V0.3.4/wickwood_v0.3.4.html';
const expectPath = args.includes('--expect') ? args[args.indexOf('--expect') + 1] : null;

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
(async () => {
let out, ms;
if (fromSrc) {
  // Einstieg: dieselben init-Aufrufe wie src/main.js bis einschliesslich der Effekte, mit Messpunkten dazwischen.
  const entry = [
    "import { initGL } from './src/render/gl.js';",
    "import { initProgram } from './src/render/program.js';",
    "import { initWorld, coll, perches, houses } from './src/world/index.js';",
    "import { initOwl } from './src/owl/model.js';",
    "import { initChunks, initCollisionGrid, worldChunks, decoChunks, waterChunks } from './src/world/chunks.js';",
    "import { initEffects } from './src/world/effects.js';",
    "import { seed } from './src/core/rng.js';",
    'export function run(n) {',
    '  n.getSeed = () => seed;',
    "  initGL(); initProgram(); initWorld(); n.mark('world'); initOwl(); n.mark('owl');",
    "  initChunks(); initCollisionGrid(); initEffects(); n.mark('effects');",
    '  return { worldChunks, decoChunks, waterChunks, coll, perches, houses };',
    '}',
  ].join('\n');
  const esbuild = require('esbuild');
  const ROOT = path.join(__dirname, '..');
  // rand() zaehlt mit, ohne die Rechnung zu veraendern (eindeutige Textstelle in src/core/rng.js, sonst Abbruch).
  const countRand = {
    name: 'count-rand',
    setup(b) {
      b.onLoad({ filter: /[\\/]core[\\/]rng\.js$/ }, a => {
        const src = fs.readFileSync(a.path, 'utf8'), re = /(const rand = \(\) => \{)/g;
        if ((src.match(re) || []).length !== 1) throw new Error('rand() in src/core/rng.js nicht eindeutig gefunden');
        return { contents: src.replace(re, '$1 globalThis.__wwCount();'), loader: 'js' };
      });
    },
  };
  const r = await esbuild.build({
    stdin: { contents: entry, resolveDir: ROOT, sourcefile: 'world-entry.js' }, bundle: true, write: false, format: 'cjs',
    platform: 'neutral', target: 'esnext', charset: 'utf8', logLevel: 'silent', plugins: [countRand, require('./glsl').glslPlugin()],
    define: { __WW_HOOK__: 'false', __WW_VERSION__: '"fingerprint"' },
  });
  const mod = { exports: {} };
  new Function('module', 'exports', r.outputFiles[0].text)(mod, mod.exports);
  globalThis.__wwCount = () => { __n.calls++; };
  globalThis.document = { getElementById: id => (id === 'game' ? { getContext: () => gl } : {}) };
  const t0 = process.hrtime.bigint();
  out = mod.exports.run(__n);
  ms = Number(process.hrtime.bigint() - t0) / 1e6;
} else {
  const html = fs.readFileSync(file, 'utf8');
  const js = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
  // Abschnittskoepfe: '// ----' gefolgt von '// 01 /'; Einrueckung egal.
  const banner = n => { const m = new RegExp('^[ \\t]*// -{20,}\\n[ \\t]*// ' + n + ' /', 'm').exec(js); return m ? m.index : -1; };
  const a = banner('01'), b = banner('08');
  if (a < 0 || b < 0) throw new Error('Abschnitte 01 und 08 nicht gefunden (Einzeldatei bis V0.3.4 erwartet; fuer src/ --src benutzen)');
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
  const t0 = process.hrtime.bigint();
  // window ist leer: die ruhenden Zeitmarken einer Auslieferung (window.__WW_TEST__===true&&...) bleiben aus.
  out = new Function('gl', '__n', 'window', '"use strict";__n.getSeed=()=>seed;' + part +
    ';__n.mark("effects");return {worldChunks,decoChunks,waterChunks,coll:worldData.coll,perches:worldData.perches,houses:worldData.houses};')(gl, __n, {});
  ms = Number(process.hrtime.bigint() - t0) / 1e6;
}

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
})().catch(e => { console.error(e.message || e); process.exit(1); });
