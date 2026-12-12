#version 300 es
// Last pass (Look 1): scene plus bloom, a soft vignette and dither, opaque onto the canvas.
precision highp float;

in vec2 uv;

uniform sampler2D scene; // the frame as drawn, glow mask in alpha
uniform sampler2D bloom; // half size, all bloom steps added up
uniform vec2 res; // canvas size in pixels
uniform float strength; // bloom strength
uniform float vignette; // darkening in the corners, 0 = none

out vec4 outColor;

#include "lib/dither.glsl"

void main() {
  vec3 c = texelFetch(scene, ivec2(gl_FragCoord.xy), 0).rgb;
  vec3 b = texture(bloom, uv).rgb * strength;
  c += b * (1. - .6 * c); // add the glow, softer where the picture is already bright
  vec2 q = (uv - .5) * vec2(res.x / res.y, 1.);
  c *= 1. - vignette * smoothstep(.25, 1.05, length(q));
  outColor = vec4(c + dither(), 1.);
}
