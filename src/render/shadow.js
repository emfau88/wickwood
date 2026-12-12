// Moon shadow map for Look 1 (V0.3.6). The moon does not move, so the map is drawn once at load: the depth of the
// central world seen from the moon direction, in an orthographic view. world.frag (LOOK 1) compares against it.
// Texture unit 3 holds the map for the whole game; without a map it holds a 1 x 1 stand-in, so the sampler is valid.
// Layer 1 (render). Owns shadow (ready flag, matrix, size).
// World RNG: no.

import { MM, look, norm } from '../core/math.js';
import { gl } from './gl.js';
import { finishProgram, prog, startProgram } from './program.js';
import depthVS from './shaders/depth.vert.glsl';
import depthFS from './shaders/depth.frag.glsl';

// MOON: direction towards the moon, the same as the moonlight in world.frag. AREA: the central world, x and z.
const MOON = norm([-0.5, 0.85, -0.35]),
  AREA = 125,
  HEIGHT = [-25, 75];

export const shadow = { ready: false, vp: null, size: 0, unit: 3 };
let pending = null;

function ortho(l, r, b, t, n, f) {
  return [
    2 / (r - l),
    0,
    0,
    0,
    0,
    2 / (t - b),
    0,
    0,
    0,
    0,
    -2 / (f - n),
    0,
    -(r + l) / (r - l),
    -(t + b) / (t - b),
    -(f + n) / (f - n),
    1,
  ];
}

function depthTexture(n) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + shadow.unit);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT16, n, n, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  gl.activeTexture(gl.TEXTURE0);
  return t;
}

// The light's view: from the moon direction onto the centre; the box around the central world decides the extent.
function lightMatrix() {
  const view = look(
    MOON.map(v => v * 300),
    [0, 0, 0],
  );
  let mn = [Infinity, Infinity, Infinity],
    mx = [-Infinity, -Infinity, -Infinity];
  for (const x of [-AREA, AREA])
    for (const y of HEIGHT)
      for (const z of [-AREA, AREA]) {
        const q = [0, 1, 2].map(i => view[i] * x + view[4 + i] * y + view[8 + i] * z + view[12 + i]);
        mn = mn.map((v, i) => Math.min(v, q[i]));
        mx = mx.map((v, i) => Math.max(v, q[i]));
      }
  return MM(ortho(mn[0], mx[0], mn[1], mx[1], -mx[2] - 1, -mn[2] + 1), view);
}

// Starts compiling the depth program early; it compiles while the world is built.
export function startShadow() {
  pending = startProgram(depthVS, depthFS);
}

// lists: arrays of chunks ({ gpu: { vao, count } }) that cast shadows. Draws the map once.
export function initShadow(lists) {
  const fallback = () => depthTexture(1);
  try {
    const n = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    const tex = depthTexture(n),
      fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw Error('Schatten-Framebuffer unvollstaendig');
    const depth = finishProgram(pending || startProgram(depthVS, depthFS), ['vp', 'm']);
    pending = null;
    shadow.vp = lightMatrix();
    gl.viewport(0, 0, n, n);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(depth.program);
    gl.uniformMatrix4fv(depth.uniforms.vp, false, shadow.vp);
    gl.uniformMatrix4fv(depth.uniforms.m, false, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(2.5, 6);
    for (const list of lists)
      for (const c of list) {
        gl.bindVertexArray(c.gpu.vao);
        gl.drawArrays(gl.TRIANGLES, 0, c.gpu.count);
      }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    gl.deleteProgram(depth.program);
    const err = gl.getError();
    if (err) throw Error('GL-Fehler ' + err);
    shadow.size = n;
    shadow.ready = true;
    gl.useProgram(prog);
  } catch (e) {
    console.warn('Wickwood: Mondschatten nicht verfuegbar: ' + e.message);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    fallback();
    shadow.ready = false;
    gl.useProgram(prog);
  }
}
