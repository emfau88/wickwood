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
      version: '/*@VERSION*/',
      // world random sequence after world, owl and fireflies (nothing later may draw from it)
      rng: { world: markDetail('ww:world1'), owl: markDetail('ww:owl1'), effects: seed },
    };
  }
