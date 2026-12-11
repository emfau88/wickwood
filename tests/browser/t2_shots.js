// Visual survey: freeze simulation, place the owl at vantage points, let the camera settle, screenshot.
const { launch, open, sleep } = require('../lib');
const SHOTS = [
  // name, pos, yaw, perched, viewMode, elevation, orbit
  ['10_village_flyover', [-3, 16, 18], 0, false, 0, 0.15, 0],
  ['11_tree_exterior', [-28, 13, 66], 0, false, 0, 0.05, 0],
  ['12_tree_far', [-20, 30, 110], -0.08, false, 0, 0.0, 0],
  ['13_mill_river', [33, 7, -6], -0.2, false, 0, 0.1, 0],
  ['14_moonlake', [-132, 14, 112], 0, false, 0, 0.1, 0],
  ['15_ruins', [-46, 7, -18], 0, false, 0, 0.12, 0],
  ['16_farm', [-128, 10, -40], 0.1, false, 0, 0.15, 0],
  ['17_cliffs_north', [null, 34, -100], 0, false, 0, 0.12, 0],
  ['18_overview_high', [-10, 85, 90], 0, false, 0, 0.75, 0],
  ['19_owl_portrait_flight', [-3, 12, 10], 0.4, false, 2, 0, 0],
  ['20_owl_side_flight', [-3, 12, 10], 0.4, false, 1, 0, 0],
  ['21_lowflight_meadow', [40, null, 60], 2.6, false, 0, 0.05, 0],
  ['22_forest_inside', [70, null, 30], 0.7, false, 0, 0.0, 0],
];
(async () => {
  const browser = await launch();
  const { page } = await open(browser, {});
  await page.click('#start');
  await sleep(500);
  for (const [name, pos, yaw, perched, view, elev, orbit] of SHOTS) {
    await page.evaluate(([pos, yaw, perched, view, elev, orbit]) => {
      const w = window.__ww; const p = pos.slice();
      if (p[0] === null) p[0] = w.river(p[2]);
      if (p[1] === null) p[1] = w.physicalSurface(p[0], p[2]) + 1.4;
      w.runtime.active = false; w.flight.pos = p; w.flight.yaw = yaw; w.flight.perched = perched; w.flight.speed = 9.5; w.flight.pitch = 0; w.flight.bank = 0;
      w.camera.viewMode = view; w.camera.elevation = elev; w.camera.orbit = orbit; w.camera.drag = true; w.camera.cam = null; w.camera.distance = null;
    }, [pos, yaw, perched, view, elev, orbit]);
    await sleep(1600);
    await page.screenshot({ path: `shots/${name}.png` });
    const st = await page.evaluate(() => ({ draws: window.__wickwood.state.draws, tris: Math.round(window.__wickwood.state.tris), place: document.getElementById('place').textContent }));
    console.log(name, JSON.stringify(st));
  }
  // Ground / perched scenes with simulation running
  const ground = [
    ['30_roof_perched', 'roof'], ['31_meadow_walk', 'meadow'], ['32_branch', 'branch'], ['33_tree_hollow', 'hollow'],
  ];
  for (const [name, kind] of ground) {
    await page.evaluate(kind => {
      const w = window.__ww; let x, z, s;
      if (kind === 'roof') { const hs = w.houses[0]; x = hs.x + 0.6; z = hs.z; }
      if (kind === 'meadow') { x = -4; z = -27; }
      if (kind === 'branch') { const b = w.walkBranches[w.walkBranches.length - 1]; x = (b.a[0] + b.b[0]) / 2; z = (b.a[2] + b.b[2]) / 2; }
      if (kind === 'hollow') { x = w.tx + 0.5; z = w.tz - 1.5; }
      s = w.walkSupport(x, z, 999);
      w.runtime.active = true; w.flight.perched = true; w.flight.pos = [x, s.y + w.CONFIG.walking.offset, z]; w.flight.walkSurface = s.name; w.flight.speed = 0; w.flight.yaw = kind === 'meadow' ? 3.1 : 0.3;
      w.camera.viewMode = 0; w.camera.elevation = kind === 'roof' ? 0.3 : 0.1; w.camera.orbit = kind === 'roof' ? 0.6 : 0; w.camera.drag = true; w.camera.cam = null; w.camera.distance = null;
      window.__surf = s.name;
    }, kind);
    await sleep(1800);
    await page.screenshot({ path: `shots/${name}.png` });
    console.log(name, await page.evaluate(() => window.__surf + ' ' + JSON.stringify(window.__wickwood.state.pos.map(v => +v.toFixed(2)))));
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
