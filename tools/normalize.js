// Normalform einer Spieldatei fuer Gleichheitsbeweise (Fundament Schritte 3 und 4).
// Zerlegt die HTML-Datei in Markup, CSS und Skript und bringt CSS und Skript mit esbuild in eine feste Form
// (CSS immer auch mit vereinheitlichter Zahlen- und Farbschreibweise):
//   ws   nur Leerraum und Kommentare entfernt; Anfuehrungszeichen, Zahlenschreibweise, Klammern vereinheitlicht.
//        Gleich in ws  =>  gleicher Syntaxbaum, also gleiches Programm (Schritt 3: Formatierung).
//   alpha  vorher bekommt jede deklarierte Variable einen Einheitsnamen (_$1, _$2 … in der Reihenfolge, in der der
//        Geltungsbereichs-Analysator sie findet). Gleich in alpha  =>  gleiches Programm bis auf die Namen von Variablen
//        (Schritt 4: Umbenennungen). Eigenschaftsnamen und globale Namen bleiben; kurze Objektschreibweise { y } wird
//        dabei zu { y: _$7 }, damit der Eigenschaftsname erhalten bleibt.
//        (Ein Vergleich nach esbuild-Minify taugt dafuer nicht: esbuild waehlt Kurznamen nach Zeichenhaeufigkeit im Quelltext.)
// Das Markup ausserhalb von <style> und <script> wird unveraendert verglichen.
//
//   node tools/normalize.js <a.html> <b.html> [--alpha]   Exit 0 bei Gleichheit, sonst 1 mit erster Abweichung
'use strict';
const fs = require('fs'), crypto = require('crypto');
const esbuild = require('esbuild');

function split(html) {
  const cut = (open, close) => {
    const a = html.indexOf(open), b = html.indexOf(close, a);
    if (a < 0 || b < 0 || html.indexOf(open, a + 1) >= 0) throw new Error('erwartet genau ein ' + open + '…' + close);
    return [a + open.length, b];
  };
  const [cs, ce] = cut('<style>', '</style>'), [js, je] = cut('<script>', '</script>');
  return {
    markup: html.slice(0, cs) + '<style/>' + html.slice(ce, js) + '<script/>' + html.slice(je),
    css: html.slice(cs, ce),
    js: html.slice(js, je),
  };
}

// Alle deklarierten Variablen kanonisch umbenennen (espree + eslint-scope kommen mit ESLint).
function alphaRename(js) {
  const espree = require('espree'), eslintScope = require('eslint-scope');
  const ast = espree.parse(js, { ecmaVersion: 'latest', sourceType: 'script', range: true });
  (function link(n, parent) {
    n.parent = parent;
    for (const k of Object.keys(n)) {
      if (k === 'parent') continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(c => c && typeof c.type === 'string' && link(c, n));
      else if (v && typeof v.type === 'string') link(v, n);
    }
  })(ast, null);
  const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType: 'script' });
  const edits = [];
  let n = 0;
  for (const scope of sm.scopes) for (const v of scope.variables) {
    if (!v.defs.length) continue; // implizite wie arguments
    const name = '_$' + ++n;
    for (const id of new Set([...v.identifiers, ...v.references.map(r => r.identifier)])) {
      const p = id.parent, shorthand = p && p.type === 'Property' && p.shorthand &&
        (p.value === id || (p.value && p.value.type === 'AssignmentPattern' && p.value.left === id));
      edits.push([id.range[0], id.range[1], shorthand ? id.name + ': ' + name : name]);
    }
  }
  edits.sort((a, b) => b[0] - a[0]);
  for (const [s, e, t] of edits) js = js.slice(0, s) + t + js.slice(e);
  return js;
}

function normalize(html, mode = 'ws') {
  const p = split(html);
  if (mode === 'alpha') p.js = alphaRename(p.js);
  const common = { minifyWhitespace: true, legalComments: 'none', charset: 'utf8', target: 'esnext', logLevel: 'silent' };
  return {
    markup: p.markup,
    // CSS zusaetzlich mit minifySyntax: Prettier schreibt .3px als 0.3px; esbuild vereinheitlicht solche Schreibweisen.
    css: esbuild.transformSync(p.css, { ...common, loader: 'css', minifySyntax: true }).code,
    js: esbuild.transformSync(p.js, { ...common, loader: 'js' }).code,
  };
}

const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);

function compare(aPath, bPath, mode) {
  const a = normalize(fs.readFileSync(aPath, 'utf8'), mode), b = normalize(fs.readFileSync(bPath, 'utf8'), mode);
  const diffs = [];
  for (const k of ['markup', 'css', 'js']) {
    if (a[k] === b[k]) continue;
    let i = 0; while (i < a[k].length && a[k][i] === b[k][i]) i++;
    diffs.push({ part: k, at: i, a: a[k].slice(Math.max(0, i - 40), i + 60), b: b[k].slice(Math.max(0, i - 40), i + 60) });
  }
  return { same: diffs.length === 0, diffs, sha: { markup: sha(a.markup), css: sha(a.css), js: sha(a.js) } };
}

module.exports = { normalize, compare, split };

if (require.main === module) {
  const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
  const mode = process.argv.includes('--alpha') ? 'alpha' : 'ws';
  if (args.length !== 2) { console.error('Aufruf: node tools/normalize.js <a.html> <b.html> [--alpha]'); process.exit(2); }
  const r = compare(args[0], args[1], mode);
  if (r.same) { console.log('GLEICH in Normalform ' + mode + ' (markup ' + r.sha.markup + ', css ' + r.sha.css + ', js ' + r.sha.js + ')'); process.exit(0); }
  for (const d of r.diffs) console.log('ABWEICHUNG ' + d.part + ' ab Zeichen ' + d.at + ':\n  a: ' + JSON.stringify(d.a) + '\n  b: ' + JSON.stringify(d.b));
  process.exit(1);
}
