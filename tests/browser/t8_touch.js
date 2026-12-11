const { chromium } = require('../lib');
const { fileUrl, sleep } = require('../lib');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11'] });
  const out = {};
  for (const [name, vp] of [['landscape', { width: 915, height: 412 }], ['portrait', { width: 412, height: 915 }], ['small_landscape', { width: 740, height: 360 }]]) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true });
    const page = await ctx.newPage(); await page.goto(fileUrl('inst.html')); await page.waitForFunction(() => window.__ww);
    await page.screenshot({ path: `shots/40_mobile_${name}_intro.png` });
    await page.tap('#start'); await sleep(1200);
    await page.screenshot({ path: `shots/41_mobile_${name}_nest.png` });
    // HUD element overlap check
    out[name] = await page.evaluate(() => { const r = id => document.getElementById(id).getBoundingClientRect(); const ids = ['pad','flap','grab','call','land','hint','reset','quality','toast']; const R = Object.fromEntries(ids.map(i => [i, r(i)])); const ov = []; for (let i = 0; i < ids.length; i++) for (let j = i+1; j < ids.length; j++) { const a = R[ids[i]], b = R[ids[j]]; if (a.width && b.width && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) ov.push(ids[i]+'/'+ids[j]); } return { overlaps: ov, btn: Math.round(R.flap.width) + 'x' + Math.round(R.flap.height), pad: Math.round(R.pad.width) }; });
    if (name === 'landscape') {
      const cdp = await ctx.newCDPSession(page);
      const pad = await page.evaluate(() => { const r = document.getElementById('pad').getBoundingClientRect(); return [r.left + r.width/2, r.top + r.height/2]; });
      const flap = await page.evaluate(() => { const r = document.getElementById('flap').getBoundingClientRect(); return [r.left + r.width/2, r.top + r.height/2]; });
      const T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
      // 1) take off with flap while joystick held up; 2) then swipe camera with second finger while steering
      await T('touchStart', [[pad[0], pad[1], 1]]);
      await T('touchMove', [[pad[0], pad[1] - 35, 1]]);
      await T('touchStart', [[pad[0], pad[1] - 35, 1], [flap[0], flap[1], 2]]); await sleep(900);
      const s1 = await page.evaluate(() => ({ touch: { ...window.__ww.input.touch }, perched: window.__ww.flight.perched }));
      await T('touchEnd', [[pad[0], pad[1] - 35, 1]]); // releases finger 2 (flap); finger 1 remains
      await sleep(300);
      const o0 = await page.evaluate(() => window.__ww.camera.orbit);
      await T('touchStart', [[pad[0] + 30, pad[1] - 20, 1], [600, 200, 3]]);
      for (let i = 1; i <= 10; i++) { await T('touchMove', [[pad[0] + 30, pad[1] - 20, 1], [600 - i * 15, 200 + i * 3, 3]]); await sleep(30); }
      const s2 = await page.evaluate(() => ({ touch: { ...window.__ww.input.touch }, orbit: window.__ww.camera.orbit, drag: window.__ww.camera.drag, perched: window.__ww.flight.perched }));
      await page.screenshot({ path: 'shots/42_mobile_touch_flight_look.png' });
      await T('touchEnd', []); await sleep(200);
      const s3 = await page.evaluate(() => ({ touch: { ...window.__ww.input.touch }, drag: window.__ww.camera.drag }));
      out.multitouch = { afterTakeoff: s1, orbitBefore: +o0.toFixed(3), whileSteeringAndLooking: s2, afterRelease: s3 };
    }
    await ctx.close();
  }
  console.log(JSON.stringify(out, null, 1)); await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
