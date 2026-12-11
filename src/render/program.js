// The shader program (world.vert/world.frag) and its uniform table u.
// Layer 1 (render). Owns prog and u, set once by initProgram().
// World RNG: no.

import { gl } from './gl.js';
import vs from './shaders/world.vert.glsl';
import fs from './shaders/world.frag.glsl';

export let prog;
export const u = {}; // uniform locations by name

function shader(type, src) {
  let s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
  return s;
}

export function initProgram() {
  prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  for (const k of ['vp', 'm', 'eye', 'tm', 'kind', 'lanternLight']) u[k] = gl.getUniformLocation(prog, k);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 0);
}
