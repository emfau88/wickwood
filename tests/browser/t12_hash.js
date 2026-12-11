// Welt-Fingerabdruck aus dem GPU-Speicher: liest alle Welt-, Deko- und Wasser-Chunks zurueck und bildet
// zwei FNV-1a-Hashes ueber die 32-Bit-Woerter: Geometrie (Position, Normale, Kennung = Felder 0-5 und 9)
// und Farbe (Felder 6-8). Soll in Chromium 148: Geometrie 7269840d (V0.3.2 bis V0.3.4), Farbe 9b082672
// (V0.3.3, V0.3.4; V0.3.2: 8f9af172). Der Geometrie-Hash haengt von der JavaScript-Engine ab, siehe tools/world-fingerprint.js.
// Schreibt res_hash.json in das aktuelle Verzeichnis.
const fs = require('fs');
const { launch, open } = require('../lib');
(async () => {
  const b = await launch();
  const { page, errors } = await open(b, { file: process.argv[2] || 'inst.html' });
  const r = await page.evaluate(() => {
    const w = window.__ww, gl = document.getElementById('game').getContext('webgl2');
    const fnv = () => { let a = 2166136261 >>> 0; return { add(u) { a = Math.imul(a ^ u, 16777619) >>> 0; }, get v() { return a.toString(16).padStart(8, '0'); } }; };
    const geo = fnv(), col = fnv(); let verts = 0;
    for (const list of [w.worldChunks, w.decoChunks, w.waterChunks]) for (const c of list) {
      gl.bindVertexArray(c.gpu.vao); const buf = gl.getVertexAttrib(0, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING); gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); const size = gl.getBufferParameter(gl.ARRAY_BUFFER, gl.BUFFER_SIZE);
      const fa = new Float32Array(size / 4); gl.getBufferSubData(gl.ARRAY_BUFFER, 0, fa); const u = new Uint32Array(fa.buffer);
      for (let i = 0; i < u.length; i++) { const k = i % 10; (k >= 6 && k <= 8 ? col : geo).add(u[i]); }
      verts += u.length / 10;
    }
    return { geoHash: geo.v, colourHash: col.v, verts, tris: verts / 3, chunks: [w.worldChunks.length, w.decoChunks.length, w.waterChunks.length],
      colliders: w.coll.length, perches: w.perches.length, houses: w.houses.length };
  });
  r.consoleErrors = errors.length;
  console.log(JSON.stringify(r));
  fs.writeFileSync('res_hash.json', JSON.stringify(r, null, 1));
  await page.context().close(); await b.close();
})();
