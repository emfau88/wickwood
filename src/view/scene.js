// renderWorld(): sky, world chunks, water, mill wheel, fireflies, smoke. finishFrame(): Look 1 smoke, glitter and soap
// bubbles from the shimmer flower (V0.3.7) and lava from the lava flower (V0.3.8) (any look, only once there are some),
// Look 1 post pass.
// The look of a frame: graphics.look 0 draws exactly as V0.3.4; 1 (V0.3.6) adds moon and contact shadows, soft smoke
// and, unless quality is Low, the post pass with sky, moon halo, bloom and vignette (render/post.js).
// Layer 5 (view). Owns no state (frameLook, framePost and frameView only carry the frame from renderWorld to
// finishFrame).
// World RNG: no.

import { CONFIG } from '../core/config.js';
import { I, MM, PI, RX, T, clamp, cross, dot, len, look, norm, persp, sub } from '../core/math.js';
import { Living } from '../living/index.js';
import { lava } from '../living/lava.js';
import { FLOATS, sparkleCount, sparkles } from '../living/sparkles.js';
import { draw, metrics } from '../render/draw.js';
import { canvas, gl } from '../render/gl.js';
import { beginPost, endPost, post } from '../render/post.js';
import { prog, selectWorld, u } from '../render/program.js';
import { shadow } from '../render/shadow.js';
import { drawSparkles } from '../render/sparkles.js';
import { camera, flight, graphics, runtime } from '../sim/state.js';
import { decoChunks, skyMesh, waterChunks, worldChunks } from '../world/chunks.js';
import { fireMesh, flies, smokeMesh, softSmokeMesh } from '../world/effects.js';
import { houses, wheelMesh, wy2 } from '../world/index.js';

let frameLook = 0,
  framePost = false,
  frameView = null;
const casterData = new Float32Array(48);

// Moon centre and radius in canvas pixels for the halo, or null if it is behind the camera. The sky moves with the
// camera (drawn at T(cam x, 0, cam z)), so the moon sits at camera + (-65, 85, -175), radius 10.5 (world/index.js).
function moonOnScreen(vp, fov) {
  const p = [camera.cam[0] - 65, 85, camera.cam[2] - 175],
    c = [0, 1, 3].map(i => vp[i] * p[0] + vp[4 + i] * p[1] + vp[8 + i] * p[2] + vp[12 + i]);
  if (c[2] <= 1) return null;
  return [
    (c[0] / c[2] / 2 + 0.5) * canvas.width,
    (c[1] / c[2] / 2 + 0.5) * canvas.height,
    ((10.5 / Math.tan(fov / 2) / c[2]) * canvas.height) / 2,
  ];
}

// Contact shadows: the twelve casters nearest the camera (owl, figures, items), as x, lowest point, z, radius.
function setCasters() {
  const list = [[flight.pos[0], flight.pos[1] - 0.26, flight.pos[2], flight.perched ? 0.36 : 0.5]];
  Living.casters((x, y, z, r) => list.push([x, y, z, r]));
  const cam = camera.cam,
    far = d => (d[0] - cam[0]) ** 2 + (d[2] - cam[2]) ** 2;
  list.sort((a, b) => far(a) - far(b));
  const n = Math.min(12, list.length);
  for (let i = 0; i < n; i++) casterData.set(list[i], i * 4);
  gl.uniform4fv(u.casters, casterData);
  gl.uniform1i(u.casterCount, n);
}

export function renderWorld(target) {
  const fov =
    PI * (innerWidth < innerHeight ? CONFIG.camera.fovPortrait : CONFIG.camera.fovLandscape) +
    0.1 * clamp((flight.speed - 9) / 16, 0, 1);
  let vp = MM(
    persp(fov, canvas.width / canvas.height, CONFIG.camera.near, CONFIG.camera.far),
    look(camera.cam, target),
  );
  const ahead = norm(sub(target, camera.cam)),
    side = norm(cross(ahead, [0, 1, 0]));
  frameView = {
    vp,
    eye: camera.cam,
    right: side,
    up: cross(side, ahead),
    tm: runtime.simTime,
    focal: canvas.height / 2 / Math.tan(fov / 2),
  };
  frameLook = selectWorld(graphics.look);
  framePost = frameLook === 1 && post.ready && graphics.quality !== 1;
  if (framePost && !beginPost(moonOnScreen(vp, fov))) framePost = false;
  if (!framePost) gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(prog);
  gl.uniformMatrix4fv(u.vp, false, vp);
  gl.uniform3fv(u.eye, camera.cam);
  gl.uniform1f(u.tm, runtime.simTime);
  gl.uniform3fv(u.lanternLight, Living.light());
  if (frameLook) {
    gl.uniform1i(u.post, framePost ? 1 : 0);
    gl.uniform1f(u.shadowOn, shadow.ready && graphics.quality !== 1 ? 1 : 0);
    gl.uniformMatrix4fv(u.shadowVP, false, shadow.vp || I());
    gl.uniform1i(u.shadowMap, shadow.unit);
    setCasters();
  }
  metrics.draws = metrics.tris = 0;
  gl.uniform1i(u.kind, 3);
  draw(skyMesh, T(camera.cam[0], 0, camera.cam[2]));
  const dir = norm(sub(target, camera.cam)),
    viewDist = graphics.quality === 1 ? 140 : graphics.quality === 2 ? 260 : 190,
    aspect = canvas.width / canvas.height,
    halfY =
      (PI * (innerWidth < innerHeight ? CONFIG.camera.fovPortrait : CONFIG.camera.fovLandscape) + 0.1) / 2,
    cosCone = Math.cos(Math.atan(Math.tan(halfY) * Math.hypot(1, aspect)));
  function chunks(list, kind, dist) {
    gl.uniform1i(u.kind, kind);
    for (let c of list) {
      let off = sub(c.center, camera.cam),
        d = len(off);
      if (d - c.radius > dist) continue;
      if (d > c.radius + 5 && dot(off, dir) < cosCone * d - c.radius * 2.0) continue;
      draw(c.gpu);
    }
  }
  chunks(worldChunks, 0, viewDist);
  chunks(waterChunks, 1, viewDist);
  chunks(decoChunks, 2, graphics.quality === 1 ? 55 : 100);
  gl.uniform1i(u.kind, 3);
  draw(wheelMesh, MM(T(26.0, wy2, -28), RX(runtime.simTime * 0.7)));
  for (let p of flies) {
    if (Math.hypot(p.x - flight.pos[0], p.z - flight.pos[2]) < 36)
      draw(
        fireMesh,
        T(
          p.x + Math.sin(runtime.simTime * 0.7 + p.p) * 0.6,
          p.y + Math.sin(runtime.simTime * 1.8 + p.p) * 0.35,
          p.z + Math.cos(runtime.simTime * 0.8 + p.p) * 0.5,
        ),
      );
  }
  if (frameLook) return; // Look 1: soft smoke after all solid things, in finishFrame()
  for (let house of houses) {
    if (Math.hypot(house.x - flight.pos[0], house.z - flight.pos[2]) < 48)
      for (let j = 0; j < 3; j++) {
        let q = (runtime.simTime * 0.65 + j / 3) % 1;
        draw(
          smokeMesh,
          T(house.x + 1.3 + q * 1.6, house.y + house.H + house.roofH + 1.1 + q * 3, house.z - 1.3 + q * 0.5),
        );
      }
  }
}

// See-through things after everything solid: Look 1 soft chimney smoke, then glitter, bubbles and lava; then the
// post pass. In look 0 without glitter and lava nothing happens here.
const particleKinds = [...sparkles.kinds, ...lava.kinds];
export function finishFrame() {
  if (frameLook) smoke();
  if (frameView && drawSparkles(particleKinds, FLOATS, sparkleCount, { ...frameView, post: framePost }))
    gl.useProgram(prog);
  if (framePost) {
    endPost();
    gl.useProgram(prog);
  }
}

function smoke() {
  gl.uniform1i(u.kind, 4);
  gl.enable(gl.BLEND);
  // colour over the picture; the canvas alpha keeps the glow mask (post pass) or becomes coverage (no post pass)
  gl.blendFuncSeparate(
    gl.SRC_ALPHA,
    gl.ONE_MINUS_SRC_ALPHA,
    framePost ? gl.ZERO : gl.ONE,
    framePost ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA,
  );
  gl.depthMask(false);
  for (let house of houses) {
    if (Math.hypot(house.x - flight.pos[0], house.z - flight.pos[2]) < 48)
      for (let j = 0; j < 4; j++) {
        let q = (runtime.simTime * 0.42 + j / 4) % 1,
          s = 0.55 + q * 1.5,
          m = MM(
            T(
              house.x + 1.3 + q * 2.2,
              house.y + house.H + house.roofH + 0.9 + q * 3.6,
              house.z - 1.3 + q * 0.7,
            ),
            [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1],
          );
        gl.uniform1f(u.alpha, 0.42 * Math.sin(PI * q) * (1 - q * 0.4));
        draw(softSmokeMesh, m);
      }
  }
  gl.depthMask(true);
  gl.disable(gl.BLEND);
}
