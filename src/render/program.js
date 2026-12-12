// Shader programs: createProgram() builds one from two shader texts and a list of uniform names.
// The world program (world.vert/world.frag) exists twice: look 0 is the V0.3.4 look token for token, look 1 adds
// moon and contact shadows, ground patches, soft smoke and the glow mask (V0.3.6). selectWorld() picks one.
// Post passes (render/post.js) and the shadow map (render/shadow.js) build their own programs.
// Layer 1 (render). Owns prog and u (program and uniform locations of the world program in use), worldLooks.
// World RNG: no.

import { gl } from './gl.js';
import vs from './shaders/world.vert.glsl';
import fs from './shaders/world.frag.glsl';

export let prog, u;
// worldLooks[0] and worldLooks[1]: { program, uniforms }; [1] is null if look 1 did not compile on this device.
export const worldLooks = [null, null];

// Starts compiling and linking without waiting for the result. The browser's GPU process compiles while the game
// builds the world; finishProgram() collects the result later (V0.3.6: Look 1 shaders cost no extra loading time).
export function startProgram(vertexSource, fragmentSource) {
  const p = gl.createProgram(),
    shaders = [
      [gl.VERTEX_SHADER, vertexSource],
      [gl.FRAGMENT_SHADER, fragmentSource],
    ].map(([type, src]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      return s;
    });
  gl.linkProgram(p);
  return { p, shaders };
}

// Waits for a started program; returns it with a table of uniform locations by name, or throws the compiler message.
export function finishProgram({ p, shaders }, uniformNames) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw Error(shaders.map(s => gl.getShaderInfoLog(s)).join(' ') || gl.getProgramInfoLog(p));
  const uniforms = {};
  for (const k of uniformNames) uniforms[k] = gl.getUniformLocation(p, k);
  return { program: p, uniforms };
}

// Compiles and links a program and waits for it.
export const createProgram = (vertexSource, fragmentSource, uniformNames) =>
  finishProgram(startProgram(vertexSource, fragmentSource), uniformNames);

// "#define LOOK n" right after "#version 300 es" (the shader text starts with that line, tools/glsl.js checks it).
const withLook = (source, look) => source.replace('\n', '\n#define LOOK ' + look + '\n');

const NAMES = ['vp', 'm', 'eye', 'tm', 'kind', 'lanternLight'];
const LOOK_NAMES = ['shadowVP', 'shadowMap', 'shadowOn', 'casters', 'casterCount', 'post', 'alpha'];
let pendingLook1 = null;

// Look 0 is ready at once; Look 1 only starts compiling here (finishLook1).
export function initProgram() {
  worldLooks[0] = createProgram(withLook(vs, 0), withLook(fs, 0), NAMES);
  pendingLook1 = startProgram(withLook(vs, 1), withLook(fs, 1));
  selectWorld(0);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 0);
}

// Collects the Look 1 world program started in initProgram(). Returns true if it can be used on this device.
export function finishLook1() {
  try {
    worldLooks[1] = finishProgram(pendingLook1, [...NAMES, ...LOOK_NAMES]);
  } catch (e) {
    console.warn('Wickwood: Look 1 nicht verfuegbar, alter Look: ' + e.message);
  }
  pendingLook1 = null;
  return !!worldLooks[1];
}

// Makes the world program of this look current (prog, u and gl.useProgram). Returns the look actually in use.
export function selectWorld(look) {
  const w = worldLooks[look] || worldLooks[0];
  prog = w.program;
  u = w.uniforms;
  gl.useProgram(prog);
  return w === worldLooks[0] ? 0 : 1;
}
