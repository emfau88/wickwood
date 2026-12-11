import { CONFIG } from './core/config.js';
import { $ } from './core/dom.js';
import { clamp, mix } from './core/math.js';
import { mark } from './debug/marks.js';
import { installTestHook } from './debug/testhook.js';
import { Living, initLiving } from './living/index.js';
import { initOwl } from './owl/model.js';
import { metrics } from './render/draw.js';
import { canvas, gl, initGL } from './render/gl.js';
import { initProgram } from './render/program.js';
import { updateCamera } from './sim/camera.js';
import { initTerrainGrid } from './sim/collision.js';
import { move } from './sim/flight.js';
import { toast } from './sim/notify.js';
import { anim, camera, flight, initState, input, key, runtime } from './sim/state.js';
import { AudioSystem, initAudio } from './ui/audio.js';
import { updateDiagnostics } from './ui/diagnostics.js';
import { updateHUD } from './ui/hud.js';
import { bindInput } from './ui/input.js';
import { renderOwl } from './view/owl.js';
import { resize } from './view/resize.js';
import { renderWorld } from './view/scene.js';
import { initChunks, initCollisionGrid, worldChunks } from './world/chunks.js';
import { initEffects } from './world/effects.js';
import { coll, initWorld, locations, perches } from './world/index.js';

function main() {
  mark('ww:start');
  initGL();

  if (!gl) {
    $('intro').innerHTML =
      '<div class="panel">WebGL 2 ist in diesem Browser nicht verfügbar. Öffne die Datei in einem aktuellen Chrome oder Firefox.</div>';
    return;
  }
  initProgram();
  mark('ww:world0');
  initWorld();
  mark('ww:world1', true);
  initOwl();
  mark('ww:owl1', true);
  initChunks();
  mark('ww:chunks1');
  initCollisionGrid();
  initEffects();
  initState();
  initTerrainGrid();
  mark('ww:tgrid1');
  initAudio();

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
  initLiving();
  if (__WW_HOOK__) installTestHook();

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
}

main();
