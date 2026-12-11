// Normalform einer Spieldatei fuer Gleichheitsbeweise (Fundament Schritte 3 und 4).
// Zerlegt die HTML-Datei in Markup, CSS und Skript und bringt CSS und Skript mit esbuild in eine feste Form
// (CSS immer auch mit vereinheitlichter Zahlen- und Farbschreibweise):
//   ws   nur Leerraum und Kommentare entfernt; Anfuehrungszeichen, Zahlenschreibweise, Klammern vereinheitlicht.
//        Gleich in ws  =>  gleicher Syntaxbaum, also gleiches Programm (Schritt 3: Formatierung).
//   min  zusaetzlich alle lokalen Namen gekuerzt. Gleich in min  =>  gleiches Programm bis auf Namen (Schritt 4).
// Das Markup ausserhalb von <style> und <script> wird unveraendert verglichen.
//
//   node tools/normalize.js <a.html> <b.html> [--min]   Exit 0 bei Gleichheit, sonst 1 mit erster Abweichung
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

function normalize(html, mode = 'ws') {
  const p = split(html);
  const common = { minifyWhitespace: true, legalComments: 'none', charset: 'utf8', target: 'esnext', logLevel: 'silent' };
  return {
    markup: p.markup,
    // CSS zusaetzlich mit minifySyntax: Prettier schreibt .3px als 0.3px; esbuild vereinheitlicht solche Schreibweisen.
    css: esbuild.transformSync(p.css, { ...common, loader: 'css', minifySyntax: true }).code,
    js: esbuild.transformSync(p.js, { ...common, loader: 'js', minifyIdentifiers: mode === 'min' }).code,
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
  const mode = process.argv.includes('--min') ? 'min' : 'ws';
  if (args.length !== 2) { console.error('Aufruf: node tools/normalize.js <a.html> <b.html> [--min]'); process.exit(2); }
  const r = compare(args[0], args[1], mode);
  if (r.same) { console.log('GLEICH in Normalform ' + mode + ' (markup ' + r.sha.markup + ', css ' + r.sha.css + ', js ' + r.sha.js + ')'); process.exit(0); }
  for (const d of r.diffs) console.log('ABWEICHUNG ' + d.part + ' ab Zeichen ' + d.at + ':\n  a: ' + JSON.stringify(d.a) + '\n  b: ' + JSON.stringify(d.b));
  process.exit(1);
}
