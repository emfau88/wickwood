const { chromium } = require('../lib');
const { fileUrl, sleep } = require('../lib');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--enable-precise-memory-info','--js-flags=--expose-gc'] });
  const ctx = await browser.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(fileUrl('inst.html')); await page.waitForFunction(() => window.__ww);
  const mem = await page.evaluate(() => { const pre = performance.memory.usedJSHeapSize; gc(); const post = performance.memory.usedJSHeapSize; return { preGcMB: +(pre/1048576).toFixed(1), postGcMB: +(post/1048576).toFixed(1) }; });
  const cdp = await ctx.newCDPSession(page); await cdp.send('Performance.enable'); const m = await cdp.send('Performance.getMetrics');
  mem.cdp = Object.fromEntries(m.metrics.filter(x => /JSHeap|Nodes|Documents/.test(x.name)).map(x => [x.name, x.name.includes('Size') ? +(x.value/1048576).toFixed(1) : x.value]));
  await page.click('#start');
  const gpu = await page.evaluate(async () => {
    const w = window.__ww, F = w.flight, gl = document.getElementById('game').getContext('webgl2');
    const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    w.runtime.active = false;
    const spots = { nest: [w.home, 0, true, 0], village: [[-3,16,18], 0, false, .15], forest_low: [[70, 4, 30], .7, false, 0], overview: [[-10,85,90], 0, false, .75], lake: [[-132,14,112],0,false,.1] };
    const res = { timerQuery: !!ext };
    for (const [k, [p, yaw, perched, el]] of Object.entries(spots)) {
      Object.assign(F, { pos: p.slice(), yaw, perched, speed: 9.5 }); w.camera.elevation = el; w.camera.drag = true; w.camera.cam = null; w.camera.distance = null;
      await new Promise(r => setTimeout(r, 400));
      const t = [];
      for (let i = 0; i < 60; i++) { gl.finish(); const t0 = performance.now(); w.updateCamera(1/60); w.renderWorld(w.camera.target); w.Living.render(); w.renderOwl(); gl.finish(); t.push(performance.now() - t0); }
      t.sort((a,b)=>a-b); res[k] = { cpuPlusGpuMs_p50: +t[30].toFixed(2), p90: +t[54].toFixed(2), draws: w.metrics.draws, tris: Math.round(w.metrics.tris) };
    }
    res.canvas = [gl.drawingBufferWidth, gl.drawingBufferHeight]; res.msaa = gl.getContextAttributes().antialias; res.samples = gl.getParameter(gl.SAMPLES);
    return res;
  });
  console.log(JSON.stringify({ mem, gpu }, null, 1));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
