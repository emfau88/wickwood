import { CONFIG } from '../core/config.js';
import { seed } from '../core/rng.js';
import { Living } from '../living/index.js';
import { feet } from '../owl/model.js';
import { metrics } from '../render/draw.js';
import { topAt } from '../render/geometry.js';
import { updateCamera } from '../sim/camera.js';
import {
  block,
  ground,
  inside,
  physicalSurface,
  slide,
  solid,
  terrainHeight,
  walkBlocked,
  walkSupport,
} from '../sim/collision.js';
import { autoLanding, landing, move, nestAssist, pathClear, walk } from '../sim/flight.js';
import { anim, camera, flight, graphics, input, runtime } from '../sim/state.js';
import { renderOwl } from '../view/owl.js';
import { resize } from '../view/resize.js';
import { renderWorld } from '../view/scene.js';
import { collisionGrid, decoChunks, skyMesh, waterChunks, worldChunks } from '../world/chunks.js';
import {
  coll,
  h,
  home,
  houses,
  lake,
  locations,
  nestFloor,
  nestX,
  nestZ,
  perches,
  river,
  surface,
  tx,
  ty,
  tz,
  walkBranches,
} from '../world/index.js';

export function installTestHook() {
  // -----------------------------------------------------------------------------
  // 19b / TEST HOOK — for the regression tests in tests/ only. Active only if the page set
  // window.__WW_TEST__ = true before loading (Playwright addInitScript); otherwise this block does nothing.
  // It exposes existing objects and changes no game state. Names as in audit/tests/instrument.js (hook version 1).
  // -----------------------------------------------------------------------------
  if (window.__WW_TEST__ === true) {
    performance.mark('ww:living1');
    const markDetail = name => {
      const e = performance.getEntriesByName(name, 'mark')[0];
      return e ? e.detail : null;
    };
    window.__ww = {
      flight,
      camera,
      input,
      anim,
      runtime,
      graphics,
      metrics,
      Living,
      move,
      walk,
      autoLanding,
      landing,
      slide,
      solid,
      block,
      walkSupport,
      walkBlocked,
      terrainHeight,
      physicalSurface,
      ground,
      h,
      surface,
      coll,
      collisionGrid,
      perches,
      houses,
      home,
      tx,
      tz,
      ty,
      nestFloor,
      nestX,
      nestZ,
      walkBranches,
      worldChunks,
      decoChunks,
      waterChunks,
      skyMesh,
      CONFIG,
      updateCamera,
      renderWorld,
      renderOwl,
      resize,
      river,
      lake,
      locations,
      feet,
      inside,
      topAt,
      nestAssist,
      pathClear,
      hookVersion: 1,
      version: __WW_VERSION__,
      // world random sequence after world, owl and fireflies (nothing later may draw from it)
      rng: { world: markDetail('ww:world1'), owl: markDetail('ww:owl1'), effects: seed },
    };
  }
}
