#version 300 es
// Glitter: a four-pointed spark in a rainbow colour that twinkles, also on the ground. Soap bubble: see-through with a
// shimmering rim and a bright spot of light. Output is premultiplied (render/sparkles.js blends it).
precision highp float;
precision highp int;

in vec2 uv;
in float seed, fade, landed, dist;

uniform float tm;
uniform int bubble;
uniform int post; // 1: the canvas alpha is the glow mask for the bloom (render/post.js)

out vec4 outColor;

vec3 rainbow(float h) {
  return .55 + .45 * cos(6.2831853 * (h + vec3(0., .33, .67)));
}

void main() {
  float d2 = dot(uv, uv);
  if (d2 > 1.) discard;
  // fog, like the world: far away they fade into the night
  float fog = 1. - .9 * (1. - exp(-dist * .0075));
  if (bubble == 0) {
    vec2 a = abs(uv);
    float core = exp(-d2 * 14.), rays = exp(-a.x * 22.) * exp(-a.y * 3.2) + exp(-a.y * 22.) * exp(-a.x * 3.2);
    float tw = .25 + .75 * pow(.5 + .5 * sin(tm * (2.5 + seed * 5.) + seed * 60.), 4.);
    float k = clamp(core + rays * .6 * tw, 0., 1.) * fade * fog;
    vec3 col = mix(rainbow(seed * 3.1 + tm * .05), vec3(1.), core * .6) * (.6 + .9 * tw);
    outColor = vec4(col * k, post == 1 ? k * .9 : k);
  } else {
    float d = sqrt(d2);
    float rim = smoothstep(.62, .96, d) * (1. - smoothstep(.96, 1., d));
    float spot = exp(-dot(uv - vec2(-.34, .38), uv - vec2(-.34, .38)) * 40.);
    vec3 film = rainbow(d * 1.6 + uv.y * .55 + seed * 2. + tm * .04);
    float k = (.07 + rim * .8 + spot * .9) * fade * fog;
    vec3 col = film * (.3 + rim * 1.1) + vec3(1.) * spot;
    outColor = vec4(col * k, k); // the bubble adds no glow: with the post pass its alpha does not reach the mask
  }
}
