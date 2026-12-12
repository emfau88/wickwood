#version 300 es
// Sky behind the world (Look 1 with post pass): the same gradient as #sky in styles.css, drawn into the canvas so that
// the canvas alpha is free for the glow mask; plus the moon halo. Alpha 0: the sky itself does not glow.
precision highp float;

in vec2 uv;

uniform vec2 res; // canvas size in pixels
uniform vec4 moon; // moon centre in pixels (x, y), radius in pixels (z), 1 if in front of the camera (w)

out vec4 outColor;

#include "lib/dither.glsl"

void main() {
  // radial-gradient(ellipse at 68% 24%, #31578a 0%, #18355f 26%, #0b1e40 68%, #07122b 100%): the ellipse through the
  // farthest corner (bottom left), CSS y runs from the top
  vec2 q = vec2(uv.x, 1. - uv.y);
  float t = length(vec2((q.x - .68) / .68, (q.y - .24) / .76)) * .70710678;
  vec3 c0 = vec3(49., 87., 138.) / 255., c1 = vec3(24., 53., 95.) / 255., c2 = vec3(11., 30., 64.) / 255., c3 = vec3(7., 18., 43.) / 255.;
  vec3 c = t < .26 ? mix(c0, c1, t / .26) : t < .68 ? mix(c1, c2, (t - .26) / .42) : mix(c2, c3, clamp((t - .68) / .32, 0., 1.));
  // moon halo: a bright inner ring and a wide faint veil, pale blue-white
  if (moon.w > .5) {
    float d = max(length(gl_FragCoord.xy - moon.xy) - moon.z, 0.) / moon.z;
    c += vec3(.62, .70, .78) * (.16 * exp(-d * 1.1) + .07 * exp(-d * .22));
  }
  outColor = vec4(c + dither(), 0.);
}
