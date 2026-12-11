// Shader-Werkzeug: liest eine .glsl-Datei, setzt #include ein, entfernt Kommentare und ueberfluessigen Leerraum.
// Die Shader in src/render/shaders/ sind lesbar formatiert und kommentiert; ins Spiel kommt die kompakte Form.
//
//   #include "lib/grade.glsl"   eigene Zeile; Pfad relativ zur einbindenden Datei. Eingebundene Dateien haben
//                               kein #version. Jede Datei hoechstens einmal pro Shader; Kreise brechen ab.
//
// Als Modul:  load(file) -> { text, files }      text kompakt, files = alle gelesenen Dateien
//             tokens(text) -> ['#version 300 es', 'precision', ...]
//             glslPlugin(used) -> esbuild-Plugin fuer import x from './x.glsl' (traegt gelesene Dateien in used ein)
// Aufruf:     node tools/glsl.js <datei.glsl>                 kompakte Form ausgeben
//             node tools/glsl.js --same <alt.glsl> <neu.glsl> gleiche Rechnung? (gleiche Token-Folge, Exit 1 sonst)
'use strict';
const fs = require('fs'), path = require('path');

// Token einer GLSL-Zeile; Praeprozessor-Zeilen sind ein Token. Unbekannte Zeichen brechen ab.
const TOKEN = /\s+|(?:\d+\.\d*|\.\d+|\d+)(?:[eE][+-]?\d+)?[uUfF]?|[A-Za-z_]\w*|<<=|>>=|\+\+|--|<<|>>|<=|>=|==|!=|&&|\|\||\^\^|[-+*/%&^|]=|[-+*/%<>=!&|^~?:;,.(){}[\]]/y;
function lineTokens(line, where) {
  const t = line.trim();
  if (t.startsWith('#')) return [t.replace(/\s+/g, ' ')];
  const out = [];
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < line.length) {
    const at = TOKEN.lastIndex, m = TOKEN.exec(line);
    if (!m) throw new Error(where + ': unbekanntes Zeichen ' + JSON.stringify(line[at]));
    if (!/^\s/.test(m[0])) out.push(m[0]);
  }
  return out;
}
const stripComments = text => text.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/\/\/[^\n]*/g, '');

function expand(file, stack, files) {
  const abs = path.resolve(file);
  if (stack.includes(abs)) throw new Error('#include-Kreis: ' + [...stack, abs].map(f => path.basename(f)).join(' -> '));
  if (stack.length && files.includes(abs)) throw new Error(path.basename(abs) + ' wird mehrfach eingebunden');
  files.push(abs);
  const lines = stripComments(fs.readFileSync(abs, 'utf8')).split('\n');
  const out = [];
  lines.forEach((line, i) => {
    const inc = /^\s*#include\s+"([^"]+)"\s*$/.exec(line);
    if (inc) {
      const target = path.join(path.dirname(abs), inc[1]);
      if (!fs.existsSync(target)) throw new Error(path.basename(abs) + ':' + (i + 1) + ': #include nicht gefunden: ' + inc[1]);
      out.push(...expand(target, [...stack, abs], files));
    } else {
      if (stack.length && /^\s*#version\b/.test(line)) throw new Error(path.basename(abs) + ': eingebundene Datei darf kein #version haben');
      if (line.trim()) out.push({ line, where: path.basename(abs) + ':' + (i + 1) });
    }
  });
  return out;
}

// Kompakt: je Zeile die Token, Leerzeichen nur, wo zwei Token sonst verschmelzen wuerden.
function compactLine(toks) {
  let s = toks[0];
  for (let i = 1; i < toks.length; i++) {
    const a = toks[i - 1], b = toks[i];
    const joined = lineTokens(a + b, 'compact');
    s += joined.length === 2 && joined[0] === a && joined[1] === b ? b : ' ' + b;
  }
  return s;
}

function load(file) {
  const files = [];
  const lines = expand(file, [], files).map(({ line, where }) => lineTokens(line, where));
  const text = lines.map(compactLine).join('\n') + '\n';
  if (!text.startsWith('#version 300 es\n')) throw new Error(path.basename(file) + ': erste Zeile muss #version 300 es sein');
  // Selbstkontrolle: die kompakte Form hat genau die Token der Quelle.
  if (tokens(text).join('\u0000') !== lines.flat().join('\u0000')) throw new Error(path.basename(file) + ': kompakte Form weicht ab');
  return { text, files };
}
const tokens = text => stripComments(text).split('\n').flatMap((l, i) => (l.trim() ? lineTokens(l, 'Zeile ' + (i + 1)) : []));

const glslPlugin = used => ({
  name: 'glsl',
  setup(b) {
    b.onLoad({ filter: /\.glsl$/ }, a => {
      try {
        const { text, files } = load(a.path);
        if (used) files.forEach(f => used.add(f));
        return { contents: text, loader: 'text', watchFiles: files };
      } catch (e) {
        return { errors: [{ text: e.message }] };
      }
    });
  },
});

module.exports = { load, tokens, glslPlugin };

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args[0] === '--same') {
    const ta = tokens(fs.readFileSync(args[1], 'utf8')), tb = tokens(load(args[2]).text);
    const i = ta.findIndex((t, k) => t !== tb[k]);
    if (i < 0 && ta.length === tb.length) { console.log('gleiche Rechnung: ' + ta.length + ' Token gleich'); process.exit(0); }
    const at = i < 0 ? Math.min(ta.length, tb.length) : i;
    console.log('ABWEICHUNG bei Token ' + at + ': alt ' + JSON.stringify(ta.slice(at, at + 6)) + ', neu ' + JSON.stringify(tb.slice(at, at + 6)));
    process.exit(1);
  }
  process.stdout.write(load(args[0]).text);
}
