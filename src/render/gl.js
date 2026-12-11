import { $ } from '../core/dom.js';

export let canvas, gl;

export function initGL() {
  canvas = $('game');
  gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' });
}
