import { CONFIG } from '../core/config.js';
import { $ } from '../core/dom.js';
import { metrics } from '../render/draw.js';
import { canvas } from '../render/gl.js';
import { flight, graphics, runtime } from '../sim/state.js';
import { resize } from '../view/resize.js';

// -----------------------------------------------------------------------------
// 17 / DIAGNOSTICS & ADAPTIVE RESOLUTION
// -----------------------------------------------------------------------------
export function updateDiagnostics(dt) {
  if (metrics.debug && runtime.frame % 10 === 0)
    $('debug').textContent =
      `FPS ${metrics.fps.toFixed(1)}\nDraws ${metrics.draws}\nTriangles ${Math.round(metrics.tris)}\nPos ${flight.pos.map(v => v.toFixed(1)).join(', ')}\nRender ${canvas.width} × ${canvas.height}`;
  if (graphics.quality === 0 && runtime.active) {
    if (metrics.fps < CONFIG.render.lowFPS) graphics.lowTime += dt;
    else graphics.lowTime = Math.max(0, graphics.lowTime - dt);
    if (graphics.lowTime > CONFIG.render.lowDuration && graphics.scale > CONFIG.render.minAutoScale) {
      graphics.scale = Math.max(CONFIG.render.minAutoScale, graphics.scale - CONFIG.render.scaleStep);
      graphics.lowTime = 0;
      resize();
    }
  }
}
