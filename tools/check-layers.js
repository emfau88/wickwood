// Prueft die Schichten der Module in src/ (ARCHITEKTUR_PLAN.md 2.2 und 2.3). Liest dazu die import-Zeilen.
//   0 core/      Konfiguration, Mathematik, Farbe, Zufall, DOM-Zugriff
//   1 render/    WebGL-Grundlage, Mesh, Grundformen, Zeichnen, Shader     kennt keinen Spielzustand
//   2 world/ owl/  Fabriken fuer Geometrie und Weltdaten                  lesen keinen Spielzustand
//   3 sim/       Zustand, Kollision, Flug, Kamera                          zeichnet nicht
//   4 living/    Figuren, Gegenstaende, Spielstand
//   5 view/ ui/  Zeichnen der Szene, HUD, Eingabe, Ton
//   6 main.js debug/  Startreihenfolge und Frame-Ablauf, Test-Zugang
//   - content/   nur Daten: importiert nichts, nutzbar ab Schicht 2
// Regeln (Exit 1 bei Verstoss):
//   1. Ein Modul importiert nur aus derselben oder einer tieferen Schicht.
//   2. Keine Kreise: kein Modul erreicht sich ueber seine Importe selbst.
//   3. Den Welt-Zufall (rand, R, pick aus core/rng.js) ziehen nur render/geometry.js, world/ und owl/; seed lesen
//      darf ausserdem debug/ (Test-Zugang, Zeitmarken). Alles Neue nimmt makeRng() mit eigenem Startwert.
//   4. Jede Datei in src/ (ausser index.html, styles.css) liegt in einer bekannten Schicht.
//   node tools/check-layers.js
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src');
const LAYER = { core: 0, render: 1, world: 2, owl: 2, sim: 3, living: 4, view: 5, ui: 5, debug: 6 };
const layerOf = f => (f === 'main.js' ? 6 : f.startsWith('content/') ? 'content' : LAYER[f.split('/')[0]]);
const RNG_DRAW = ['rand', 'R', 'pick'];
const mayDraw = f => f === 'render/geometry.js' || f.startsWith('world/') || f.startsWith('owl/') || f === 'core/rng.js';
const mayReadSeed = f => mayDraw(f) || f.startsWith('debug/');

const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = walk(SRC).map(f => path.relative(SRC, f).replace(/\\/g, '/')).filter(f => f.endsWith('.js')).sort();
const errors = [], graph = new Map();
for (const f of files) {
  const L = layerOf(f);
  if (L === undefined) { errors.push(f + ': liegt in keiner bekannten Schicht'); continue; }
  const text = fs.readFileSync(path.join(SRC, f), 'utf8');
  const deps = [];
  for (const m of text.matchAll(/^import\s+(?:([\s\S]*?)\s+from\s+)?'([^']+)';/gm)) {
    const spec = m[2], names = (m[1] || '').replace(/[{}\s]/g, '').split(',').filter(Boolean);
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(f), spec));
    if (target.endsWith('.glsl')) continue;
    deps.push(target);
    const TL = layerOf(target);
    if (L === 'content' ) errors.push(f + ': Inhaltsdaten importieren nichts (' + target + ')');
    else if (TL === 'content') { if (L < 2) errors.push(f + ' (Schicht ' + L + ') darf content/ nicht nutzen'); }
    else if (TL === undefined) errors.push(f + ': importiert unbekanntes Ziel ' + target);
    else if (TL > L) errors.push(f + ' (Schicht ' + L + ') importiert ' + target + ' (Schicht ' + TL + ')');
    if (target === 'core/rng.js') {
      const drawn = names.filter(n => RNG_DRAW.includes(n.split(/as/)[0]));
      if (drawn.length && !mayDraw(f)) errors.push(f + ': zieht Welt-Zufall (' + drawn.join(', ') + '); erlaubt nur in render/geometry.js, world/, owl/');
      if (names.some(n => n.split(/as/)[0] === 'seed') && !mayReadSeed(f)) errors.push(f + ': liest seed; erlaubt nur Fabriken und debug/');
    }
  }
  graph.set(f, deps);
}
// Kreise suchen (Tiefensuche).
const state = new Map(), stack = [];
const visit = f => {
  state.set(f, 1); stack.push(f);
  for (const d of graph.get(f) || []) {
    if (state.get(d) === 1) errors.push('Kreis: ' + [...stack.slice(stack.indexOf(d)), d].join(' -> '));
    else if (!state.has(d)) visit(d);
  }
  stack.pop(); state.set(f, 2);
};
for (const f of files) if (!state.has(f)) visit(f);
for (const e of errors) console.log('VERSTOSS ' + e);
const edges = [...graph.values()].reduce((a, d) => a + d.length, 0);
console.log(errors.length ? errors.length + ' Verstoesse' : 'Schichten ok (' + files.length + ' Module, ' + edges + ' Importe, keine Kreise)');
process.exit(errors.length ? 1 : 0);
