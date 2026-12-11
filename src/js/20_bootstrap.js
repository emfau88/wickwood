  bindInput();
  addEventListener('resize', resize);
  resize();
  window.__wickwood = {
    get living() {
      return Living.state;
    },
    get state() {
      return {
        pos: flight.pos.slice(),
        speed: flight.speed,
        perched: flight.perched,
        movement: flight.perched
          ? flight.speed > 0.05
            ? 'walk'
            : 'idle'
          : flight.autoLand || flight.landTarget
            ? 'landing'
            : 'flight',
        walkSurface: flight.walkSurface,
        yaw: flight.yaw,
        pitch: flight.pitch,
        bank: flight.bank,
        landTarget: flight.landTarget?.name || null,
        draws: metrics.draws,
        tris: metrics.tris,
        fps: metrics.fps,
        active: runtime.active,
      };
    },
    perches,
    locations,
    get camera() {
      return {
        pos: camera.cam?.slice(),
        target: camera.target?.slice(),
        orbit: camera.orbit,
        elevation: camera.elevation,
        drag: camera.drag,
      };
    },
    get world() {
      return {
        bounds: [CONFIG.world.min, CONFIG.world.max],
        chunks: worldChunks.length,
        colliders: coll.length,
      };
    },
  };
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    $('intro').classList.remove('hide');
    $('intro').innerHTML = '<div class="panel">Grafikkontext verloren. Bitte lade die Seite neu.</div>';
  });
  addEventListener('pagehide', Living.save);
  requestAnimationFrame(render);
})();
