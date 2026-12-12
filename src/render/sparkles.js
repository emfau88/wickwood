// Draws glitter and soap bubbles (V0.3.7) and lava drops, puddles and steam (V0.3.8): each kind is one instanced draw
// of small squares, however many particles there are (lava drops two: crust, then glow). The particles themselves come
// from living/sparkles.js and living/lava.js as rows of floats; only new rows are uploaded. The program compiles while
// the world is built (like render/post.js); if it fails, nothing is drawn.
// Layer 1 (render). Owns sparkleGL (ready flag).
// World RNG: no.

import { gl } from './gl.js';
import { finishProgram, startProgram } from './program.js';
import vs from './shaders/sparkle.vert.glsl';
import fs from './shaders/sparkle.frag.glsl';

const NAMES = [
  'vp',
  'eye',
  'right',
  'up',
  'tm',
  'focal',
  'size',
  'style',
  'pass',
  'head',
  'cap',
  'full',
  'fadeShare',
  'post',
];
export const sparkleGL = { ready: false };
let pending = null,
  program = null;
const buffers = new Map(); // kind -> { vao, buffer }

export function initSparkles() {
  pending = startProgram(vs, fs);
}

export function readySparkles() {
  try {
    program = finishProgram(pending, NAMES);
    sparkleGL.ready = true;
  } catch (e) {
    console.warn('Wickwood: Glitzer nicht verfuegbar: ' + e.message);
  }
  pending = null;
}

function gpu(kind, floats) {
  let g = buffers.get(kind);
  if (g) return g;
  const vao = gl.createVertexArray(),
    buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, kind.data.byteLength, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, floats * 4, i * 12);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindVertexArray(null);
  g = { vao, buffer };
  buffers.set(kind, g);
  return g;
}

// Uploads the new rows of a kind, a run of neighbouring slots at a time.
function upload(kind, floats, g) {
  const slots = kind.pending;
  gl.bindBuffer(gl.ARRAY_BUFFER, g.buffer);
  if (kind.all) {
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, kind.data);
    kind.all = false;
    slots.length = 0;
  }
  if (!slots.length) return;
  for (let i = 0; i < slots.length;) {
    let j = i + 1;
    while (j < slots.length && slots[j] === slots[j - 1] + 1) j++;
    gl.bufferSubData(gl.ARRAY_BUFFER, slots[i] * floats * 4, kind.data, slots[i] * floats, (j - i) * floats);
    i = j;
  }
  slots.length = 0;
}

// kinds: glitter, bubbles (living/sparkles.js), lava drops, drops into water, steam, embers (living/lava.js); each has a
// style (0 glitter, 1 bubble, 2 lava drop and puddle, 3 lava drop into water, 4 steam, 5 ember).
// view: { vp, eye, right, up, tm, focal, post }. Returns true if it drew (then the world program is no longer current).
// Bubbles, steam and the dark crust of cooled lava lie over the picture (see-through), drawn first in reverse order;
// glitter, embers and glowing lava add light, and with the post pass also to the glow mask in alpha. The depth test
// stays on, so walls and the ground hide what is behind them; particles do not hide each other.
export function drawSparkles(kinds, floats, count, view) {
  if (!sparkleGL.ready || !kinds.some(k => count(k) > 0)) return false;
  const u = program.uniforms;
  gl.useProgram(program.program);
  gl.uniformMatrix4fv(u.vp, false, view.vp);
  gl.uniform3fv(u.eye, view.eye);
  gl.uniform3fv(u.right, view.right);
  gl.uniform3fv(u.up, view.up);
  gl.uniform1f(u.tm, view.tm);
  gl.uniform1f(u.focal, view.focal);
  gl.uniform1i(u.post, view.post ? 1 : 0);
  gl.uniform1f(u.fadeShare, 0.12);
  gl.enable(gl.BLEND);
  gl.depthMask(false);
  const list = [...kinds].reverse().filter(k => count(k) > 0);
  for (const kind of list) upload(kind, floats, gpu(kind, floats));
  // first everything that lies over the picture (pass 0), then everything that adds light (pass 1), so no see-through
  // layer covers light in front of it; lava drops and flames have both
  for (const pass of [0, 1]) {
    if (pass === 0)
      gl.blendFuncSeparate(
        gl.ONE,
        gl.ONE_MINUS_SRC_ALPHA,
        view.post ? gl.ZERO : gl.ONE,
        view.post ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA,
      );
    else gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE);
    gl.uniform1i(u.pass, pass);
    for (const kind of list) {
      const style = kind.style || 0,
        over = style === 1 || style === 4;
      if (pass === 0 ? !over && style !== 2 && style !== 6 : over) continue;
      gl.uniform2f(u.size, kind.size[0], kind.size[1]);
      gl.uniform1i(u.style, style);
      gl.uniform1i(u.head, kind.head);
      gl.uniform1i(u.cap, kind.cap);
      gl.uniform1i(u.full, kind.total >= kind.cap ? 1 : 0);
      gl.bindVertexArray(gpu(kind, floats).vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count(kind));
    }
  }
  gl.bindVertexArray(null);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
  return true;
}
