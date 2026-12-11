// renderWorld(): sky, world chunks, water, mill wheel, fireflies, smoke, living world.
// Layer 5 (view). Owns no state.
// World RNG: no.

import { CONFIG } from '../core/config.js';
import { MM, PI, RX, T, clamp, dot, len, look, norm, persp, sub } from '../core/math.js';
import { Living } from '../living/index.js';
import { draw, metrics } from '../render/draw.js';
import { canvas, gl } from '../render/gl.js';
import { prog, u } from '../render/program.js';
import { camera, flight, graphics, runtime } from '../sim/state.js';
import { decoChunks, skyMesh, waterChunks, worldChunks } from '../world/chunks.js';
import { fireMesh, flies, smokeMesh } from '../world/effects.js';
import { houses, wheelMesh, wy2 } from '../world/index.js';

export function renderWorld(target) {
  let vp = MM(
    persp(
      PI * (innerWidth < innerHeight ? CONFIG.camera.fovPortrait : CONFIG.camera.fovLandscape) +
        0.1 * clamp((flight.speed - 9) / 16, 0, 1),
      canvas.width / canvas.height,
      CONFIG.camera.near,
      CONFIG.camera.far,
    ),
    look(camera.cam, target),
  );
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(prog);
  gl.uniformMatrix4fv(u.vp, false, vp);
  gl.uniform3fv(u.eye, camera.cam);
  gl.uniform1f(u.tm, runtime.simTime);
  gl.uniform3fv(u.lanternLight, Living.light());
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
