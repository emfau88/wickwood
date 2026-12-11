const { chromium } = require('../lib');
const { fileUrl, sleep } = require('../lib');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11'] });
  const ctx = await browser.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(fileUrl('inst.html')); await page.waitForFunction(() => window.__ww);
  const paint = await page.evaluate(() => ({ paints: performance.getEntriesByType('paint').map(e => [e.name, Math.round(e.startTime)]), scriptStart: Math.round(performance.getEntriesByName('ww:start')[0].startTime), scriptEnd: Math.round(performance.getEntriesByName('ww:living1')[0].startTime) }));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await page.tap('#start');
  const home = await page.evaluate(() => { const w = window.__ww, L = w.Living, F = w.flight; const it = L.state.items.find(a => a.id === 'coin');
    const s = w.walkSupport(it.pos[0] + .5, it.pos[2], it.pos[1] + .6); Object.assign(F, { pos: [it.pos[0] + .5, s.y + .34, it.pos[2]], perched: true, yaw: -Math.PI/2 }); L.update(1/60); L.interact();
    const dist = Math.hypot(F.pos[0] - w.home[0], F.pos[2] - w.home[2]);
    document.getElementById('reset').click(); L.interact(); for (let i = 0; i < 90; i++) L.update(1/60);
    const c = L.state.items.find(a => a.id === 'coin'); return { flightDistanceSaved_m: Math.round(dist), heldAfterReset: L.state.held, coinStored: c.stored, hint: document.getElementById('hint').textContent }; });
  console.log(JSON.stringify({ paint, home }, null, 1)); await browser.close();
})();
