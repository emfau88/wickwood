// Real-time performance: game loop runs normally; an autopilot sets touch input each frame.
const path = require('path');
const { chromium } = require('../lib');
const { fileUrl, sleep } = require('../lib');
const INIT = () => {
  // wrap rAF to time JS work of each callback (game frame) without touching game code
  const raf = window.requestAnimationFrame.bind(window);
  window.__perf = { js: [], iv: [], last: 0, long: 0 };
  window.requestAnimationFrame = cb => raf(ts => { if (cb.__ap) return cb(ts); const t0 = performance.now(); cb(ts); const t1 = performance.now(); const P = window.__perf; if (P.on) { P.js.push(t1 - t0); if (P.last) P.iv.push(ts - P.last); } P.last = ts; });
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__perf.long++; }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
};
const AUTOPILOT = () => {
  const w = window.__ww, F = w.flight; const wp = [[-28, 20, 12], [-12, -2, 5], [-3, -20, 3.5], [12, -25, 3.5], [25, -28, 6], [45, -5, 8], [70, 30, 4], [90, 60, 10], [40, 90, 25], [-40, 80, 40], [-100, 60, 15], [-132, 76, 6], [-130, -40, 10], [-60, -60, 30], [-10, -10, 60]];
  let i = 0, t0 = performance.now(); w.CONFIG; window.__ap = { done: false, idx: 0 };
  const yawTo = (a, b) => Math.atan2(b[0] - a[0], -(b[1] - a[2]));
  function tick() {
    if (F.perched) { w.input.touch.flap = true; } else {
      const tg = wp[i]; if (Math.hypot(tg[0] - F.pos[0], tg[1] - F.pos[2]) < 6) { i++; window.__ap.idx = i; if (i >= wp.length) { window.__ap.done = true; w.input.touch.x = w.input.touch.y = 0; w.input.touch.flap = false; return; } }
      const g = wp[i]; const err = Math.atan2(Math.sin(yawTo(F.pos, g) - F.yaw), Math.cos(yawTo(F.pos, g) - F.yaw));
      const want = w.physicalSurface(F.pos[0], F.pos[2]) + g[2];
      w.input.touch.x = Math.max(-1, Math.min(1, err * 2)); w.input.touch.y = Math.max(-0.17, Math.min(1, (want - F.pos[1]) * 0.4)); w.input.touch.flap = (performance.now() - t0) % 4000 < 900;
    }
    requestAnimationFrame(tick);
  }
  tick.__ap = true;
  requestAnimationFrame(tick);
};
const stats = a => { const s = a.slice().sort((x, y) => x - y), q = p => +s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(2); return { n: s.length, p50: q(.5), p95: q(.95), p99: q(.99), max: +s.at(-1).toFixed(1), over20: +(a.filter(v => v > 20).length / a.length * 100).toFixed(1) + '%', over34: +(a.filter(v => v > 34).length / a.length * 100).toFixed(1) + '%' }; };
async function scenario(name, { viewport, dpr, throttle = 1, uncapped = false, quality = 0 }) {
  const args = ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'].concat(uncapped ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []);
  const browser = await chromium.launch({ headless: true, args });
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: dpr, isMobile: dpr > 1.5, hasTouch: dpr > 1.5 });
  const page = await ctx.newPage(); await page.addInitScript(INIT);
  const cdp = await ctx.newCDPSession(page);
  if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  const t0 = Date.now(); await page.goto(fileUrl('inst.html')); await page.waitForFunction(() => window.__ww, null, { timeout: 120000 }); const loadMs = Date.now() - t0;
  const marks = await page.evaluate(() => Object.fromEntries(performance.getEntriesByType('mark').map(e => [e.name, +e.startTime.toFixed(0)])));
  const heapPre = await page.evaluate(() => performance.memory.usedJSHeapSize); await cdp.send('HeapProfiler.collectGarbage'); const heap = { usedSize: await page.evaluate(() => performance.memory.usedJSHeapSize) };
  await page.evaluate(q => { for (let i = 0; i < q; i++) document.getElementById('quality').click(); }, quality);
  await page.click('#start'); await page.evaluate(AUTOPILOT); await sleep(1500);
  await page.evaluate(() => { window.__perf.on = true; window.__perf.js = []; window.__perf.iv = []; window.__samples = []; window.__si = setInterval(() => { const s = window.__wickwood.state; window.__samples.push([s.draws, s.tris]); }, 250); });
  const tStart = Date.now(); while (!(await page.evaluate(() => window.__ap.done)) && Date.now() - tStart < 75000) await sleep(1000);
  const r = await page.evaluate(() => { clearInterval(window.__si); const P = window.__perf; const sm = window.__samples; return { js: P.js, iv: P.iv, long: P.long, draws: Math.round(sm.reduce((a, s) => a + s[0], 0) / sm.length), drawsMax: Math.max(...sm.map(s => s[0])), tris: Math.round(sm.reduce((a, s) => a + s[1], 0) / sm.length), trisMax: Math.round(Math.max(...sm.map(s => s[1]))), canvas: [document.getElementById('game').width, document.getElementById('game').height], ap: window.__ap.idx }; });
  await cdp.send('HeapProfiler.collectGarbage'); const heap2 = { usedSize: await page.evaluate(() => performance.memory.usedJSHeapSize) };
  const out = { name, loadMs, worldGenMs: marks['ww:living1'] - marks['ww:start'], createWorldMs: marks['ww:world1'] - marks['ww:world0'], chunksMs: marks['ww:chunks1'] - marks['ww:owl1'], heapBeforeGcMB: +(heapPre / 1048576).toFixed(1), heapAfterLoadMB: +(heap.usedSize / 1048576).toFixed(1), heapAfterRunMB: +(heap2.usedSize / 1048576).toFixed(1), seconds: +(r.iv.reduce((a, b) => a + b, 0) / 1000).toFixed(1), fpsMean: +(1000 / (r.iv.reduce((a, b) => a + b, 0) / r.iv.length)).toFixed(1), frameInterval: stats(r.iv), jsPerFrame: stats(r.js), longTasks: r.long, draws: r.draws, drawsMax: r.drawsMax, tris: r.tris, trisMax: r.trisMax, canvasEnd: r.canvas.join('x'), waypoints: r.ap };
  await browser.close(); return out;
}
(async () => {
  const phone = { width: 915, height: 412 };
  const runs = [
    ['desktop_720p_vsync', { viewport: { width: 1280, height: 720 }, dpr: 1 }],
    ['phone_915x412_dpr2.6_vsync', { viewport: phone, dpr: 2.625 }],
    ['phone_cpu4x_vsync', { viewport: phone, dpr: 2.625, throttle: 4 }],
    ['phone_cpu6x_vsync', { viewport: phone, dpr: 2.625, throttle: 6 }],
    ['phone_uncapped_iGPU', { viewport: phone, dpr: 2.625, uncapped: true }],
    ['phone_uncapped_iGPU_qualityHigh', { viewport: phone, dpr: 2.625, uncapped: true, quality: 2 }],
    ['desktop_1080p_uncapped_iGPU', { viewport: { width: 1920, height: 1080 }, dpr: 1, uncapped: true }],
  ];
  const only = process.argv[2];
  for (const [n, o] of runs) { if (only && !n.includes(only)) continue; const r = await scenario(n, o); console.log(JSON.stringify(r)); }
})().catch(e => { console.error(e); process.exit(1); });
