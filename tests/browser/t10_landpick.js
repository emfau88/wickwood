const { launch, open } = require('../lib');
(async () => {
  const browser = await launch(); const { page } = await open(browser, {}); await page.click('#start');
  const r = await page.evaluate(() => { const w = window.__ww, F = w.flight; const out = [];
    for (const dist of [14, 9, 6, 3.5]) for (const dh of [0.4, 1.0, 1.8]) { const p = [w.home[0], w.home[1] + dh, w.home[2] - dist]; Object.assign(F, { pos: p, yaw: 0, perched: false, landTarget: null, autoLand: false, speed: 9.5 }); w.landing(); out.push(`${dist}m/+${dh}: ${F.landTarget ? F.landTarget.name + ' (y ' + F.landTarget.p[1].toFixed(1) + ')' : 'none'}`); }
    return { nestY: w.home[1].toFixed(1), picks: out }; });
  console.log(JSON.stringify(r, null, 1)); await browser.close();
})();
