// Post pass for Look 1 (V0.3.6): sky with moon halo, bloom on what glows, vignette.
// A frame with post pass: beginPost() draws the sky into the canvas, the world is drawn as usual (glow mask in
// alpha, world.frag LOOK 1), endPost() copies the canvas into a texture (resolving the antialiasing), blurs the glowing
// parts in four steps down and back up, and draws scene plus bloom opaque onto the canvas.
// If anything here fails (no framebuffer support, GL error), post.ready stays false and the game draws without it.
// Layer 1 (render). Owns post (ready flag and settings) and its GL resources.
// World RNG: no.

import { canvas, gl } from './gl.js';
import { finishProgram, startProgram } from './program.js';
import quadVS from './shaders/quad.vert.glsl';
import skyFS from './shaders/sky.frag.glsl';
import downFS from './shaders/bloom_down.frag.glsl';
import upFS from './shaders/bloom_up.frag.glsl';
import compositeFS from './shaders/composite.frag.glsl';

export const post = { ready: false, strength: 0.9, vignette: 0.32, checked: false };

const LEVELS = 4;
let sky, down, up, composite, vao, sceneFB, sceneTex, levels, size, floatFormat, pending;

// Starts compiling the four post programs (they compile while the world is built); readyPost() collects them.
export function initPost() {
  pending = [
    [skyFS, ['res', 'moon']],
    [downFS, ['src', 'texel', 'first']],
    [upFS, ['src', 'texel']],
    [compositeFS, ['scene', 'bloom', 'res', 'strength', 'vignette']],
  ].map(([fs, names]) => ({ started: startProgram(quadVS, fs), names }));
}

export function readyPost() {
  try {
    [sky, down, up, composite] = pending.map(p => finishProgram(p.started, p.names));
    vao = gl.createVertexArray();
    // Bloom steps in half floats where the device can render into them (smoother faint glow), otherwise 8 bit.
    floatFormat = !!(
      gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
    );
    size = [0, 0];
    levels = [];
    post.ready = true;
  } catch (e) {
    console.warn('Wickwood: Nachbearbeitung nicht verfuegbar: ' + e.message);
    post.ready = false;
  }
}

function texture(w, h, half) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  if (half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (!ok) throw Error('Framebuffer ' + w + 'x' + h + (half ? ' RGBA16F' : ' RGBA8') + ' unvollstaendig');
  return { t, fb, w, h };
}

function release() {
  for (const l of [sceneTex, ...levels]) {
    if (!l) continue;
    gl.deleteTexture(l.t);
    gl.deleteFramebuffer(l.fb);
  }
  sceneTex = null;
  levels = [];
}

// Textures in canvas size (scene) and half, quarter, eighth, sixteenth (bloom), made again when the canvas changes.
function fit() {
  const w = canvas.width,
    h = canvas.height;
  if (w === size[0] && h === size[1]) return;
  release();
  size = [w, h];
  sceneTex = texture(w, h, false);
  sceneFB = sceneTex.fb;
  for (let i = 1; i <= LEVELS; i++) {
    const lw = Math.max(1, w >> i),
      lh = Math.max(1, h >> i);
    try {
      levels.push(texture(lw, lh, floatFormat));
    } catch (e) {
      if (!floatFormat) throw e;
      floatFormat = false; // half floats announced but not renderable: start again in 8 bit
      size = [0, 0];
      return fit();
    }
  }
}

function pass(p, target, w, h) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.viewport(0, 0, w, h);
  gl.useProgram(p.program);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// Start of a frame with post pass: clear, sky gradient and moon halo. moon = [x, y, radius] in pixels or null.
// Returns false (and switches the post pass off for good) if the textures for this canvas size cannot be made.
export function beginPost(moon) {
  try {
    fit();
  } catch (e) {
    console.warn('Wickwood: Nachbearbeitung abgeschaltet: ' + e.message);
    release();
    size = [0, 0];
    post.ready = false;
    return false;
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);
  gl.bindVertexArray(vao);
  gl.useProgram(sky.program);
  gl.uniform2f(sky.uniforms.res, canvas.width, canvas.height);
  gl.uniform4f(sky.uniforms.moon, moon ? moon[0] : 0, moon ? moon[1] : 0, moon ? moon[2] : 1, moon ? 1 : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.DEPTH_TEST);
  return true;
}

// End of a frame with post pass: bloom and composite onto the canvas. The caller makes its world program current again.
export function endPost() {
  const w = canvas.width,
    h = canvas.height;
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, sceneFB);
  gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
  gl.disable(gl.DEPTH_TEST);
  gl.bindVertexArray(vao);
  gl.activeTexture(gl.TEXTURE0);
  // down: scene -> 1/2 -> 1/4 -> 1/8 -> 1/16
  gl.useProgram(down.program);
  gl.uniform1i(down.uniforms.src, 0);
  let src = sceneTex;
  for (let i = 0; i < LEVELS; i++) {
    gl.bindTexture(gl.TEXTURE_2D, src.t);
    gl.uniform2f(down.uniforms.texel, 1 / src.w, 1 / src.h);
    gl.uniform1i(down.uniforms.first, i === 0 ? 1 : 0);
    pass(down, levels[i].fb, levels[i].w, levels[i].h);
    src = levels[i];
  }
  // up: 1/16 -> 1/8 -> 1/4 -> 1/2, each added onto the step below
  gl.useProgram(up.program);
  gl.uniform1i(up.uniforms.src, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  for (let i = LEVELS - 1; i > 0; i--) {
    gl.bindTexture(gl.TEXTURE_2D, levels[i].t);
    gl.uniform2f(up.uniforms.texel, 1 / levels[i].w, 1 / levels[i].h);
    pass(up, levels[i - 1].fb, levels[i - 1].w, levels[i - 1].h);
  }
  gl.disable(gl.BLEND);
  // composite onto the canvas
  gl.useProgram(composite.program);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, levels[0].t);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, sceneTex.t);
  gl.uniform1i(composite.uniforms.scene, 0);
  gl.uniform1i(composite.uniforms.bloom, 1);
  gl.uniform2f(composite.uniforms.res, w, h);
  gl.uniform1f(composite.uniforms.strength, post.strength);
  gl.uniform1f(composite.uniforms.vignette, post.vignette);
  pass(composite, null, w, h);
  gl.enable(gl.DEPTH_TEST);
  // The first frame with post pass checks for GL errors once; on an error the game continues without post pass.
  if (!post.checked) {
    post.checked = true;
    const err = gl.getError();
    if (err) {
      console.warn('Wickwood: Nachbearbeitung abgeschaltet, GL-Fehler ' + err);
      post.ready = false;
    }
  }
}
