// Draws glitter and soap bubbles (V0.3.7): each kind is one instanced draw of camera-facing squares, however many
// particles there are. The particles themselves come from living/sparkles.js as rows of floats; only new rows are
// uploaded. The program compiles while the world is built (like render/post.js); if it fails, nothing is drawn.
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
  'bubble',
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

// kinds: [glitter, bubbles] from living/sparkles.js; view: { vp, eye, right, up, tm, focal, post }.
// Returns true if it drew (then the world program is no longer current).
// Bubbles first (see-through, over the picture), then the glitter (adds light). The depth test stays on, so walls
// and the ground hide what is behind them; particles do not hide each other.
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
  for (const kind of [...kinds].reverse()) {
    const n = count(kind);
    if (!n) continue;
    const g = gpu(kind, floats),
      bubble = kind.name === 'bubble';
    upload(kind, floats, g);
    if (bubble)
      gl.blendFuncSeparate(
        gl.ONE,
        gl.ONE_MINUS_SRC_ALPHA,
        view.post ? gl.ZERO : gl.ONE,
        view.post ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA,
      );
    else gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE);
    gl.uniform2f(u.size, kind.size[0], kind.size[1]);
    gl.uniform1i(u.bubble, bubble ? 1 : 0);
    gl.uniform1i(u.head, kind.head);
    gl.uniform1i(u.cap, kind.cap);
    gl.uniform1i(u.full, kind.total >= kind.cap ? 1 : 0);
    gl.bindVertexArray(g.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }
  gl.bindVertexArray(null);
  gl.depthMask(true);
  gl.disable(gl.BLEND);
  return true;
}
