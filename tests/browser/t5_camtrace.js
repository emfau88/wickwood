const { launch, open } = require('../lib');
(async () => {
  const browser = await launch(); const { page } = await open(browser, {}); await page.click('#start');
  const r = await page.evaluate(() => {
    const w = window.__ww, F = w.flight, DT = 1/60; w.runtime.active = false; w.anim.fold = 0;
    const yawTo = (a, b) => Math.atan2(b[0]-a[0], -(b[2]-a[2])), surf = (x,z) => w.physicalSurface(x,z);
    const routes = { meadow_skim_boost: { wp: [[-60,60],[-40,80],[-10,70],[10,85],[30,70],[50,90]], alt: .6, boost: 1 }, village_low: { wp: [[-30,-40],[-15,-30],[-5,-22],[5,-15],[15,-22],[12,-5],[-2,4],[-15,-5],[-25,-12],[-20,-28],[-3,-38],[20,-30]], alt: 2.5 } };
    const res = {};
    for (const [name, r] of Object.entries(routes)) {
      const p0 = [r.wp[0][0], surf(r.wp[0][0], r.wp[0][1]) + r.alt + 1, r.wp[0][1]];
      Object.assign(F, { pos: p0, yaw: yawTo(p0, [r.wp[1][0],0,r.wp[1][1]]), pitch: 0, bank: 0, speed: r.boost ? 17 : 9.5, perched: false, landTarget: null, autoLand: false, takeoffGrace: 0, contactTime: 0 });
      w.camera.cam = null; w.camera.distance = null; w.camera.orbit = 0; w.camera.elevation = 0;
      let idx = 1, fr = 0, prevCam = null, prevPos = F.pos.slice(), prevDist = null, ev = { distSnap: 0, posSnap: 0, other: 0 }, mags = [];
      while (idx < r.wp.length && fr < 5400) {
        const tgt = [r.wp[idx][0], 0, r.wp[idx][1]]; if (Math.hypot(tgt[0]-F.pos[0], tgt[2]-F.pos[2]) < 4) { idx++; continue; }
        const err = Math.atan2(Math.sin(yawTo(F.pos,tgt)-F.yaw), Math.cos(yawTo(F.pos,tgt)-F.yaw));
        const sy = Math.max(-.17, Math.min(1, (surf(F.pos[0],F.pos[2]) + r.alt - F.pos[1]) * .6));
        w.input.touch.x = Math.max(-1, Math.min(1, err*2.2)); w.input.touch.y = sy; w.input.touch.flap = !!r.boost;
        w.move(DT); w.updateCamera(DT);
        const d = Math.hypot(...F.pos.map((v,k)=>v-prevPos[k]));
        if (prevCam) { const cd = Math.hypot(...w.camera.cam.map((v,k)=>v-prevCam[k])); if (cd > Math.max(.35, d*2.5)) { mags.push(+(cd-d).toFixed(2)); if (w.camera.distance < prevDist - .02) ev.distSnap++; else ev.posSnap++; } }
        prevDist = w.camera.distance; prevCam = w.camera.cam.slice(); prevPos = F.pos.slice(); fr++;
      }
      mags.sort((a,b)=>a-b);
      res[name] = { ev, n: mags.length, median: mags[Math.floor(mags.length/2)], p90: mags[Math.floor(mags.length*.9)], max: mags.at(-1) };
    }
    return res;
  });
  console.log(JSON.stringify(r, null, 1)); await browser.close();
})();
