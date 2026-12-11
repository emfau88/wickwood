// Shader programs: createProgram() builds one from two shader texts and a list of uniform names. Today there is one
// program (world.vert/world.frag, initProgram); post passes such as bloom or a shadow map add their own.
// Layer 1 (render). Owns prog and u (uniform locations of the world program), set once by initProgram().
// World RNG: no.

import { gl } from './gl.js';
import vs from './shaders/world.vert.glsl';
import fs from './shaders/world.frag.glsl';

export let prog, u;

function shader(type, src) {
  let s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
  return s;
}

// Compiles and links a program; returns it with a table of uniform locations by name.
export function createProgram(vertexSource, fragmentSource, uniformNames) {
  const p = gl.createProgram();
  gl.attachShader(p, shader(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  const uniforms = {};
  for (const k of uniformNames) uniforms[k] = gl.getUniformLocation(p, k);
  return { program: p, uniforms };
}

export function initProgram() {
  ({ program: prog, uniforms: u } = createProgram(vs, fs, ['vp', 'm', 'eye', 'tm', 'kind', 'lanternLight']));
  gl.useProgram(prog);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 0);
}
