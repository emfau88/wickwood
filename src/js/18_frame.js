  // -----------------------------------------------------------------------------
  // 18 / FRAME PIPELINE & BOOTSTRAP — explicit update order
  // -----------------------------------------------------------------------------
  function render(now) {
    // V0.3.4: one failing frame must not freeze the game.
    try {
      frame(now);
    } catch (e) {
      console.error(e);
      if (!runtime.errorShown) {
        runtime.errorShown = true;
        toast('Kurzer Fehler – das Spiel läuft weiter');
      }
    }
    requestAnimationFrame(render);
  }
  function frame(now) {
    let raw = (now - runtime.last) / 1000;
    runtime.last = now;
    let dt = clamp(raw, 0, CONFIG.timing.maxDelta);
    metrics.fps = mix(metrics.fps, 1 / Math.max(0.001, raw), CONFIG.timing.fpsSmoothing);
    runtime.simTime += dt;
    if (runtime.active) move(dt);
    const activeFlap =
      !flight.perched && (input.touch.flap || key(' ') || flight.pitch > 0.19 || flight.landTarget);
    anim.flap = mix(anim.flap, activeFlap ? 0.64 : 0, 1 - Math.exp(-dt * 5));
    anim.fold = mix(anim.fold, flight.perched ? 1 : 0, 1 - Math.exp(-dt * 5));
    anim.brake = mix(anim.brake, flight.landTarget || flight.autoLand ? 1 : 0, 1 - Math.exp(-dt * 4));
    anim.phase += dt * (input.touch.flap || key(' ') ? 11 : 7);
    if (runtime.frame % 8 === 0) AudioSystem.update();
    if (runtime.active) Living.update(dt);
    const target = updateCamera(dt);
    renderWorld(target);
    Living.render();
    renderOwl();
    updateHUD();
    if (runtime.frame % 4 === 0) Living.hud();
    updateDiagnostics(dt);
    runtime.frame++;
  }
