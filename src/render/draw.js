import { CONFIG } from '../core/config.js';
import { I } from '../core/math.js';
import { gl } from './gl.js';
import { u } from './program.js';

export const metrics = { draws: 0, tris: 0, fps: CONFIG.timing.initialFPS, debug: false };

// -----------------------------------------------------------------------------
// 15 / SCENE RENDERING — distinct world & character passes
// -----------------------------------------------------------------------------
export function draw(mesh, m = I()) {
  gl.uniformMatrix4fv(u.m, false, m);
  gl.bindVertexArray(mesh.vao);
  gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  metrics.draws++;
  metrics.tris += mesh.count / 3;
}
