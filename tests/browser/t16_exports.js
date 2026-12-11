// Nach dem Start ist kein exportierter Wert mehr leer (ARCHITEKTUR_PLAN.md, Risiko 3).
// Ein Modul-Export, der erst in einer init-Funktion gesetzt wird (export let x; ... x = ...), ist bis dahin undefined und
// wirft beim Lesen keinen Fehler. Der Test baut dafuer eine Pruef-Fassung: ein Einstieg importiert jedes Modul aus src/
// als Namensraum und danach main.js (das startet das Spiel wie sonst). Nach dem Start prueft er im Browser jeden Export.
// Laeuft nur gegen den Build aus src/ (cwd = tests/out/dist). Ausgabe: res_exports.json.
'use strict';
const fs = require('fs'), path = require('path');
const esbuild = require('esbuild');
const { launch } = require('../lib');

const ROOT = path.join(__dirname, '..', '..'), SRC = path.join(ROOT, 'src');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const mods = walk(SRC).map(f => path.relative(SRC, f).replace(/\\/g, '/')).filter(f => f.endsWith('.js') && f !== 'main.js').sort();
const entry = [
  ...mods.map((m, i) => 'import * as m' + i + " from './src/" + m + "';"),
  "import './src/main.js';",
  'const all = {' + mods.map((m, i) => JSON.stringify(m) + ': m' + i).join(', ') + '};',
  'const empty = [], count = { modules: 0, exports: 0 };',
  'for (const [m, ns] of Object.entries(all)) { count.modules++; for (const k of Object.keys(ns)) { count.exports++; if (ns[k] === undefined) empty.push(m + ": " + k); } }',
  'window.__exportsCheck = { empty, ...count };',
].join('\n');

(async () => {
  const version = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
  const r = await esbuild.build({
    stdin: { contents: entry, resolveDir: ROOT, sourcefile: 'exports-probe.js' }, bundle: true, write: false, format: 'iife',
    target: 'esnext', charset: 'utf8', logLevel: 'silent', plugins: [require('../../tools/glsl').glslPlugin()], banner: { js: '"use strict";' },
    define: { __WW_HOOK__: 'true', __WW_VERSION__: JSON.stringify(version) },
  });
  const html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8')
    .replace('/*@CSS*/', () => fs.readFileSync(path.join(SRC, 'styles.css'), 'utf8'))
    .replace('/*@JS*/', () => r.outputFiles[0].text);
  fs.writeFileSync('exports_probe.html', html);
  const browser = await launch();
  const ctx = await browser.newContext({ viewport: { width: 915, height: 412 } });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  await page.goto('file:///' + path.resolve('exports_probe.html').replace(/\\/g, '/'));
  await page.waitForFunction(() => window.__exportsCheck, null, { timeout: 60000 });
  const res = await page.evaluate(() => window.__exportsCheck);
  await browser.close();
  res.errors = errors;
  fs.writeFileSync('res_exports.json', JSON.stringify(res, null, 1) + '\n');
  console.log(JSON.stringify(res));
  process.exit(res.empty.length || errors.length ? 1 : 0);
})();
