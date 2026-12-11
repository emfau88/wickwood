// Same camera positions for every variant; freezes simulation time so animation phase is comparable.
// Usage (from this folder): node lookshots.js ../../audit/tests/inst.html look_v3.html  -> look/<name>_<scene>.png
const path = require('path'), fs = require('fs');
const { launch, open, sleep, DIR } = require('../../audit/tests/lib');
const SHOTS = [
  ['village', [-3, 16, 18], 0, false, 0.15, 0],
  ['tree', [-28, 13, 66], 0, false, 0.05, 0],
  ['mill', [33, 7, -6], -0.2, false, 0.1, 0],
  ['meadow', [40, null, 60], 2.6, false, 0.05, 0],
  ['roof', 'roof', 0.3, true, 0.3, 0.6],
];
(async () => {
  const files = process.argv.slice(2);
  const browser = await launch();
  for (const file of files) {
    const { page, errors } = await open(browser, { file: path.relative(DIR, path.resolve(file)) });
    await page.click('#start'); await sleep(300);
    for (const [name, pos, yaw, perched, elev, orbit] of SHOTS) {
      await page.evaluate(([pos, yaw, perched, elev, orbit]) => {
        const w = window.__ww; let p;
        if (pos === 'roof') { const hs = w.houses[0]; const s = w.walkSupport(hs.x + 0.6, hs.z, 999); p = [hs.x + 0.6, s.y + w.CONFIG.walking.offset, hs.z]; w.flight.walkSurface = 'Dach'; }
        else { p = pos.slice(); if (p[1] === null) p[1] = w.physicalSurface(p[0], p[2]) + 1.4; }
        w.runtime.active = false; w.runtime.simTime = 12.0; w.flight.pos = p; w.flight.yaw = yaw; w.flight.perched = perched; w.flight.speed = perched ? 0 : 9.5; w.flight.pitch = 0; w.flight.bank = 0;
        w.anim.fold = perched ? 1 : 0;
        w.camera.viewMode = 0; w.camera.elevation = elev; w.camera.orbit = orbit; w.camera.drag = true; w.camera.cam = null; w.camera.distance = null;
        document.getElementById('hud').style.display = 'none'; document.getElementById('toast').style.opacity = 0;
      }, [pos, yaw, perched, elev, orbit]);
      await sleep(1400);
      fs.mkdirSync(path.join(__dirname, 'look'), { recursive: true }); await page.screenshot({ path: path.join(__dirname, 'look', `${path.basename(file, '.html')}_${name}.png`) });
    }
    if (errors.length) console.log(file, errors);
    await page.context().close();
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
