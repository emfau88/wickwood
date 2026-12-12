// Start order and frame pipeline: the only place that decides order. Init order = world RNG order.
// Layer 6. Imports everything; no other module does anything at load (only declarations and init functions).
// World RNG: no draws here; calls the factories in their fixed order.

import { CONFIG } from './core/config.js';
import { $ } from './core/dom.js';
import { clamp, mix } from './core/math.js';
import { mark } from './debug/marks.js';
import { installTestHook } from './debug/testhook.js';
import { Living, initLiving } from './living/index.js';
import { initOwl1 } from './owl/look1.js';
import { initOwl } from './owl/model.js';
import { metrics } from './render/draw.js';
import { canvas, gl, initGL } from './render/gl.js';
import { initPost, post, readyPost } from './render/post.js';
import { finishLook1, initProgram } from './render/program.js';
import { initShadow, shadow, startShadow } from './render/shadow.js';
import { initSparkles, readySparkles } from './render/sparkles.js';
import { updateCamera } from './sim/camera.js';
import { initTerrainGrid } from './sim/collision.js';
import { move } from './sim/flight.js';
import { toast } from './sim/notify.js';
import { anim, camera, flight, graphics, initState, input, key, runtime } from './sim/state.js';
import { AudioSystem, initAudio } from './ui/audio.js';
import { updateDiagnostics } from './ui/diagnostics.js';
import { updateHUD } from './ui/hud.js';
import { bindInput } from './ui/input.js';
import { renderOwl } from './view/owl.js';
import { resize } from './view/resize.js';
import { finishFrame, renderWorld } from './view/scene.js';
import { decoChunks, initChunks, initCollisionGrid, worldChunks } from './world/chunks.js';
import { initEffects } from './world/effects.js';
import { coll, initWorld, locations, perches } from './world/index.js';
import { TEXT } from './content/texts.de.js';

// One frame: simulation, animation, camera, drawing, HUD. The order of the steps is part of the behaviour.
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
  AudioSystem.update();
  if (runtime.active) Living.update(dt);
  const target = updateCamera(dt);
  renderWorld(target);
  Living.render();
  renderOwl();
  finishFrame();
  updateHUD();
  if (runtime.frame % 4 === 0) Living.hud();
  updateDiagnostics(dt);
  runtime.frame++;
}

// requestAnimationFrame loop. V0.3.4: one failing frame must not freeze the game.
function render(now) {
  try {
    frame(now);
  } catch (e) {
    console.error(e);
    if (!runtime.errorShown) {
      runtime.errorShown = true;
      toast(TEXT.errors.frameFailed);
    }
  }
  requestAnimationFrame(render);
}

// window.__wickwood: read-only view of the game for the browser console and tools (since V0.2).
function exposeConsoleApi() {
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
    get audio() {
      return AudioSystem.stats;
    },
    // Look 1: which look is drawn, and whether post pass and moon shadows work on this device
    get look() {
      return { look: graphics.look, post: post.ready, shadow: shadow.ready, shadowSize: shadow.size };
    },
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
}

// Start. The init calls run in this fixed order: world, owl and fireflies draw from the one world RNG, so
// changing their order changes the world. The marks (ww:*) are for the tests and do nothing without the test switch.
function main() {
  mark('ww:start');
  initGL();
  if (!gl) {
    $('intro').innerHTML = '<div class="panel">' + TEXT.errors.noWebGL + '</div>';
    return;
  }
  // Look 1 shaders only start compiling here; the GPU process compiles them while the world is built (V0.3.6).
  initProgram();
  initPost();
  startShadow();
  initSparkles();
  mark('ww:world0');
  initWorld(); // world RNG: 229,482 draws
  mark('ww:world1', true);
  initOwl(); // world RNG: 966 draws
  mark('ww:owl1', true);
  initChunks();
  graphics.look = finishLook1() ? 1 : 0;
  readyPost();
  readySparkles();
  initOwl1(); // Look 1 owl, no world RNG
  initShadow([worldChunks, decoChunks]);
  mark('ww:chunks1');
  initCollisionGrid();
  initEffects(); // world RNG: 180 draws
  initState();
  initTerrainGrid();
  mark('ww:tgrid1');
  initAudio();
  initLiving();
  if (__WW_HOOK__) installTestHook();
  bindInput();
  addEventListener('resize', resize);
  resize();
  exposeConsoleApi();
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    $('intro').classList.remove('hide');
    $('intro').innerHTML = '<div class="panel">' + TEXT.errors.contextLost + '</div>';
  });
  addEventListener('pagehide', Living.save);
  requestAnimationFrame(render);
}

main();
