// Smoke test: load, GPU info, startup timing, geometry totals, console errors, first screenshots.
const { launch, open, sleep } = require('../lib');
(async () => {
  const browser = await launch({ headless: true });
  const out = {};
  for (const file of ['orig.html', 'inst.html']) {
    const { page, errors, loadWall, ctx } = await open(browser, { file });
    const info = await page.evaluate(() => {
      const c = document.createElement('canvas').getContext('webgl2'); const ext = c.getExtension('WEBGL_debug_renderer_info');
      return { renderer: ext ? c.getParameter(ext.UNMASKED_RENDERER_WEBGL) : c.getParameter(c.RENDERER), ua: navigator.userAgent };
    });
    out[file] = { loadWall, info, errors: errors.slice() };
    if (file === 'inst.html') {
      const marks = await page.evaluate(() => {
        const m = {}; for (const e of performance.getEntriesByType('mark')) m[e.name] = +e.startTime.toFixed(1);
        const ww = window.__ww; const sum = l => l.reduce((s, c) => s + c.gpu.count, 0);
        const verts = { world: sum(ww.worldChunks), deco: sum(ww.decoChunks), water: sum(ww.waterChunks), sky: ww.skyMesh.count };
        const totalVerts = Object.values(verts).reduce((a, b) => a + b, 0);
        return { marks: m, verts, totalTris: totalVerts / 3, vboMB: +(totalVerts * 40 / 1048576).toFixed(1), chunks: { world: ww.worldChunks.length, deco: ww.decoChunks.length, water: ww.waterChunks.length }, colliders: ww.coll.length, colliderTypes: ww.coll.reduce((a, o) => (a[o.type + (o.rock ? '-rock' : '')] = (a[o.type + (o.rock ? '-rock' : '')] || 0) + 1, a), {}), perches: ww.perches.length, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null };
      });
      out[file].stats = marks;
      await page.screenshot({ path: 'shots/00_intro.png' });
      await page.click('#start');
      await sleep(2500);
      await page.screenshot({ path: 'shots/01_start_nest.png' });
      out[file].state = await page.evaluate(() => ({ s: window.__wickwood.state, cam: window.__wickwood.camera }));
    }
    await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
