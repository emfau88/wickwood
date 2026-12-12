#version 300 es
// Bloom, one step up (double size): eight bilinear taps in a ring (dual Kawase filter), added onto the step below.
precision highp float;

in vec2 uv;

uniform sampler2D src;
uniform vec2 texel; // one texel of src

out vec4 outColor;

void main() {
  vec2 h = texel;
  vec3 c = texture(src, uv + vec2(-2. * h.x, 0.)).rgb + texture(src, uv + vec2(2. * h.x, 0.)).rgb +
    texture(src, uv + vec2(0., -2. * h.y)).rgb + texture(src, uv + vec2(0., 2. * h.y)).rgb +
    2. * (texture(src, uv + h).rgb + texture(src, uv - h).rgb + texture(src, uv + vec2(h.x, -h.y)).rgb + texture(src, uv + vec2(-h.x, h.y)).rgb);
  outColor = vec4(c / 12., 1.);
}
