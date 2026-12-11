// Layout-Vergleich (Fundament ab Schritt 3): Lage, Groesse und berechneter Stil jedes HTML-Elements, auf dem Handy
// (915x412, DPR 2,625, Touch) und am Rechner (1280x720), vor und nach dem Start-Knopf. Die Uhr steht still (freezeTime),
// es laeuft also kein Frame, und das HUD zeigt seinen Anfangszustand. Getestet wird die Datei ohne Test-Zugang (orig.html).
// Ausgabe: res_layout.json. tests/run.js vergleicht sie Byte fuer Byte zwischen Referenz und Build.
const fs = require('fs');
const { launch, open, freezeTime } = require('../lib');
freezeTime();
const PROPS = ['display', 'visibility', 'opacity', 'position', 'z-index', 'color', 'background-color', 'background-image',
  'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'line-height', 'text-align', 'text-transform',
  'text-shadow', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-radius', 'box-shadow', 'padding',
  'margin', 'transform', 'filter', 'backdrop-filter', 'pointer-events', 'white-space', 'overflow', 'cursor', 'transition',
  'grid-template-columns', 'grid-template-rows', 'gap', 'justify-content', 'align-items'];
const SNAP = props => {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.tagName === 'SCRIPT') continue;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    const id = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '');
    const ps = {}; for (const p of props) ps[p] = cs.getPropertyValue(p);
    const pseudo = {}; for (const pe of ['::before', '::after']) { const c = getComputedStyle(el, pe).getPropertyValue('content'); if (c && c !== 'none' && c !== 'normal') pseudo[pe] = c; }
    out.push({ el: id, rect: [r.x, r.y, r.width, r.height].map(v => +v.toFixed(2)), text: el.children.length ? undefined : el.textContent.slice(0, 80), style: ps, pseudo });
  }
  return out;
};
(async () => {
  const browser = await launch();
  const res = {}, errors = [];
  for (const [name, o] of [['phone', { viewport: { width: 915, height: 412 }, dpr: 2.625, mobile: true, touch: true }], ['desktop', { viewport: { width: 1280, height: 720 }, dpr: 1 }]]) {
    const { ctx, page, errors: e } = await open(browser, { file: 'orig.html', ...o });
    res[name + '_intro'] = await page.evaluate(SNAP, PROPS);
    await page.evaluate(() => document.getElementById('start').click());
    res[name + '_play'] = await page.evaluate(SNAP, PROPS);
    errors.push(...e.map(x => name + ': ' + x));
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync('res_layout.json', JSON.stringify(res, null, 0) + '\n');
  const n = Object.values(res).reduce((a, l) => a + l.length, 0);
  console.log(JSON.stringify({ snapshots: Object.keys(res).length, elements: n, errors }));
  process.exit(errors.length ? 1 : 0);
})();
