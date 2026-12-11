// Canvas and WebGL 2 context.
// Layer 1 (render). Owns canvas and gl, set once by initGL() (gl is null without WebGL 2).
// World RNG: no.

import { $ } from '../core/dom.js';

export let canvas, gl;

export function initGL() {
  canvas = $('game');
  gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' });
}
