// ZIP-Archiv ohne Abhaengigkeiten, nur Node (fuer tools/release.js).
//   const { writeZip } = require('./zip');  writeZip('x.zip', [{ name: 'a.html', data: buffer }])
//   node tools/zip.js <ziel.zip> <datei>...   -> jede Datei unter ihrem Dateinamen im Wurzelordner des Archivs
// Gleiche Eingabe ergibt immer dieselben Bytes: Eintraege in der uebergebenen Reihenfolge, fester Zeitstempel
// 1980-01-01 00:00 (DOS), Deflate Stufe 9 aus Node-zlib (gleiche Node-Version vorausgesetzt), eigene CRC-32.
// Namen sind UTF-8 (Bit 11 gesetzt). Kein ZIP64: hoechstens 65535 Eintraege und 4 GiB.
// Eine vorhandene Zieldatei wird nie ueberschrieben.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const DOS_TIME = 0, DOS_DATE = (0 << 9) | (1 << 5) | 1; // 1980-01-01 00:00:00
const MAX = 0xffffffff;

function zipBuffer(entries) {
  const local = [], central = [], seen = new Set();
  let offset = 0;
  for (const { name, data } of entries) {
    if (typeof name !== 'string' || !name || name.startsWith('/') || name.includes('\\') || name.split('/').some(p => !p || p === '.' || p === '..') || seen.has(name))
      throw new Error('ZIP: ungueltiger oder doppelter Name: ' + JSON.stringify(name));
    seen.add(name);
    const nameBuf = Buffer.from(name, 'utf8'), deflated = zlib.deflateRawSync(data, { level: 9 });
    const stored = deflated.length >= data.length, body = stored ? data : deflated; // was nicht kleiner wird, bleibt unkomprimiert
    if (data.length > MAX || offset + 30 + nameBuf.length + body.length > MAX) throw new Error('ZIP: zu gross (kein ZIP64)');
    // Gemeinsamer Teil von lokalem und zentralem Kopf: Version 2.0, Flags (UTF-8), Methode, Zeit, Datum, CRC, Groessen, Namenslaenge, Extra 0
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0); common.writeUInt16LE(0x0800, 2); common.writeUInt16LE(stored ? 0 : 8, 4);
    common.writeUInt16LE(DOS_TIME, 6); common.writeUInt16LE(DOS_DATE, 8); common.writeUInt32LE(crc32(data), 10);
    common.writeUInt32LE(body.length, 14); common.writeUInt32LE(data.length, 18); common.writeUInt16LE(nameBuf.length, 22);
    const sig = n => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
    local.push(sig(0x04034b50), common, nameBuf, body);
    const tail = Buffer.alloc(14); tail.writeUInt32LE(offset, 10); // Kommentar, Disk, Attribute: 0
    central.push(sig(0x02014b50), Buffer.from([20, 0]), common, tail, nameBuf); // erstellt von: MS-DOS, Version 2.0
    offset += 30 + nameBuf.length + body.length;
  }
  if (seen.size > 0xffff) throw new Error('ZIP: zu viele Eintraege (kein ZIP64)');
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(seen.size, 8); end.writeUInt16LE(seen.size, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, cd, end]);
}

// Liest ein Archiv ueber sein Inhaltsverzeichnis wieder ein und prueft CRC und Groessen (Selbstkontrolle beim Release).
function readZip(buf) {
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  if (end < 0) throw new Error('ZIP: Endsatz fehlt');
  const out = [];
  for (let i = 0, p = buf.readUInt32LE(end + 16); i < buf.readUInt16LE(end + 10); i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('ZIP: Inhaltsverzeichnis defekt');
    const method = buf.readUInt16LE(p + 10), crc = buf.readUInt32LE(p + 16), csize = buf.readUInt32LE(p + 20), size = buf.readUInt32LE(p + 24);
    const nlen = buf.readUInt16LE(p + 28), skip = nlen + buf.readUInt16LE(p + 30) + buf.readUInt16LE(p + 32), at = buf.readUInt32LE(p + 42);
    const name = buf.subarray(p + 46, p + 46 + nlen).toString('utf8');
    const start = at + 30 + buf.readUInt16LE(at + 26) + buf.readUInt16LE(at + 28), raw = buf.subarray(start, start + csize);
    const data = method === 8 ? zlib.inflateRawSync(raw) : method === 0 ? raw : null;
    if (!data || data.length !== size || crc32(data) !== crc) throw new Error('ZIP: Eintrag fehlerhaft: ' + name);
    out.push({ name, data });
    p += 46 + skip;
  }
  return out;
}

function writeZip(outPath, entries) {
  const buf = zipBuffer(entries);
  fs.writeFileSync(outPath, buf, { flag: 'wx' });
  return buf;
}

module.exports = { writeZip, zipBuffer, readZip, crc32 };

if (require.main === module) {
  const [out, ...files] = process.argv.slice(2);
  if (!out || !files.length) { console.error('Aufruf: node tools/zip.js <ziel.zip> <datei>...'); process.exit(2); }
  if (fs.existsSync(out)) { console.error(out + ' existiert schon, wird nicht ueberschrieben'); process.exit(1); }
  const buf = writeZip(out, files.map(f => ({ name: path.basename(f), data: fs.readFileSync(f) })));
  console.log(out + '  ' + buf.length + ' B  ' + files.length + ' Eintrag/Eintraege');
}
