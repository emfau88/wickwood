#version 300 es
// Bloom, one step down (half size): five bilinear taps (dual Kawase filter). The first step reads the scene and keeps
// only what glows: colour times the glow mask in alpha (world.frag LOOK 1).
precision highp float;

in vec2 uv;

uniform sampler2D src;
uniform vec2 texel; // one texel of src
uniform int first; // 1: src is the scene with its glow mask

out vec4 outColor;

vec3 tap(vec2 p) {
  vec4 s = texture(src, p);
  return first == 1 ? s.rgb * s.a : s.rgb;
}

void main() {
  vec3 c = tap(uv) * 4. + tap(uv - texel) + tap(uv + texel) + tap(uv + vec2(texel.x, -texel.y)) + tap(uv - vec2(texel.x, -texel.y));
  outColor = vec4(c * .125, 1.);
}
