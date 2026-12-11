import { CONFIG } from '../core/config.js';
import { canvas, gl } from '../render/gl.js';
import { graphics } from '../sim/state.js';

// -----------------------------------------------------------------------------
// 13 / RENDER SIZE & QUALITY
// -----------------------------------------------------------------------------
export function resize() {
  let d =
    Math.min(devicePixelRatio, graphics.quality === 2 ? CONFIG.render.highDPR : CONFIG.render.normalDPR) *
    graphics.scale;
  canvas.width = Math.max(1, Math.round(innerWidth * d));
  canvas.height = Math.max(1, Math.round(innerHeight * d));
  gl.viewport(0, 0, canvas.width, canvas.height);
}
