// Baut klangproben.html: eine einzelne HTML-Datei mit allen Klängen aus src/ui/sounds.js zum Antippen.
// Aufruf im Repo-Wurzelordner: node experimente/klang_v1/make_klangproben.js
'use strict';
const fs = require('fs'),
  path = require('path'),
  esbuild = require('esbuild');

const DIR = __dirname;
const VERSION = JSON.parse(fs.readFileSync(path.join(DIR, '..', '..', 'package.json'), 'utf8')).version;

const b = (sound, label, options) =>
  `<button data-sound="${sound}"${options ? ` data-options='${JSON.stringify(options)}'` : ''}>${label}</button>`;
const GROUPS = [
  ['Eule', [b('hoot', 'Ruf'), b('wing', 'Flügelschlag', { strength: 1 }), b('takeoff', 'Abheben'), b('bump', 'Anstoßen'), b('home', 'Heimkehr')]],
  [
    'Landen',
    [
      b('land', 'im Nest', { material: 'nest' }),
      b('land', 'auf dem Ast', { material: 'wood' }),
      b('land', 'auf dem Dach', { material: 'roof' }),
      b('land', 'auf Stein', { material: 'stone' }),
      b('land', 'am Boden', { material: 'ground' }),
      b('step', 'Schritt (Dach)', { material: 'roof' }),
    ],
  ],
  [
    'Fundstücke',
    [
      b('pickup', 'Greifen', { kind: 'item' }),
      b('pickup', 'Schlüssel greifen', { kind: 'key' }),
      b('pickup', 'Maus greifen', { kind: 'mouse' }),
      b('release', 'Loslassen'),
      b('itemLand', 'Landet im Nest', { stored: true }),
      b('keyReturned', 'Schlüssel zurück'),
    ],
  ],
  [
    'Tiere und Welt',
    [
      b('fox', 'Fuchs'),
      b('strike', 'Krallenstoß'),
      b('cluck', 'Hühner'),
      b('cluck', 'Hühner erschreckt', { alarm: true }),
      b('squeak', 'Maus'),
      b('frog', 'Frosch'),
      b('paddle', 'Mühlrad', { creak: true }),
    ],
  ],
];
const SCENES = [
  ['nest', 'Am Nest'],
  ['dorf', 'Flug übers Dorf'],
  ['muehle', 'An der Mühle'],
  ['mondsee', 'Am Mondsee'],
];

(async () => {
  const js = (await esbuild.build({ entryPoints: [path.join(DIR, 'board.js')], bundle: true, format: 'iife', write: false })).outputFiles[0].text;
  const html = `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0b1e40">
<title>Wickwood – Hörproben</title>
<style>
  html,body{margin:0;min-height:100%;background:radial-gradient(ellipse at 68% 18%,#31578a 0%,#18355f 30%,#0b1e40 70%,#07122b 100%) fixed;color:#e9e2cf;font:15px/1.45 system-ui,sans-serif}
  main{max-width:880px;margin:0 auto;padding:max(18px,env(safe-area-inset-top)) 16px 36px}
  h1{font:400 26px/1.2 Georgia,serif;letter-spacing:.14em;color:#f2d9a0;margin:6px 0 4px}
  h2{font:600 12px/1 system-ui,sans-serif;letter-spacing:.24em;color:#b9c6d8;margin:22px 0 10px;text-transform:uppercase}
  p{margin:6px 0;color:#c9d2df}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:9px}
  button{font:600 15px/1.2 system-ui,sans-serif;color:#e9e2cf;background:rgba(10,20,40,.45);border:1px solid #5b6f8f;border-radius:12px;padding:15px 10px;cursor:pointer;touch-action:manipulation}
  button:active{background:rgba(230,194,126,.25)}
  button.scene{border-color:#e6c27e}
  button.scene.on{background:#e6c27e;color:#1b1a1f}
  small{display:block;margin-top:24px;color:#8f9bb0}
</style>
</head>
<body>
<main>
  <h1>WICKWOOD · HÖRPROBEN</h1>
  <p>Alle Klänge aus V${VERSION}, im Browser erzeugt, ohne Sounddateien. Antippen zum Abspielen. Am besten mit Kopfhörern, Ton am Handy laut stellen.</p>
  <h2>Stimmungen (Schleife, nochmal tippen zum Stoppen)</h2>
  <div class="grid">${SCENES.map(([k, l]) => `<button class="scene" data-scene="${k}">${l}</button>`).join('')}</div>
${GROUPS.map(([title, buttons]) => `  <h2>${title}</h2>\n  <div class="grid">${buttons.join('')}</div>`).join('\n')}
  <small>Im Spiel kommen die Klänge von ihrem Ort: links, rechts, nah oder fern. Hier spielen sie mittig.</small>
</main>
<script>${js}</script>
</body>
</html>
`;
  fs.writeFileSync(path.join(DIR, 'klangproben.html'), html);
  console.log('experimente/klang_v1/klangproben.html  ' + Buffer.byteLength(html) + ' B');
})();
