#version 300 es
// Glitter: a four-pointed spark in a rainbow colour that twinkles, also on the ground. Soap bubble: see-through with a
// shimmering rim and a bright spot of light. Lava (V0.3.8): a glowing drop with a streak; landed, a puddle with a
// ragged edge, glowing white-yellow, then orange and red as it cools, the last glow in its cracks; under it a dark crust
// that stays. Steam: a soft pale puff. Ember: a flickering spark with a soft glow, from white-yellow to dark red.
// Flame: a soft blob of fire, orange at first, then red as it fades, with a little glow. Output is premultiplied (render/sparkles.js blends it: pass 0 lies over the
// picture, pass 1 adds light).
precision highp float;
precision highp int;

in vec2 uv;
in float seed, fade, landed, dist, heat;

uniform float tm;
uniform int style; // 0 glitter, 1 soap bubble, 2 lava drop and puddle, 3 lava drop into water, 4 steam, 5 ember,
                // 6 flame
uniform int pass; // lava drops: 0 the dark crust, 1 the glow; flames: 0 the colour, 1 the glow
uniform int post; // 1: the canvas alpha is the glow mask for the bloom (render/post.js)

out vec4 outColor;

vec3 rainbow(float h) {
  return .55 + .45 * cos(6.2831853 * (h + vec3(0., .33, .67)));
}

// colour of lava by its heat: dark red, orange, white-yellow
vec3 molten(float h) {
  return mix(mix(vec3(.5, .04, .02), vec3(1., .4, .07), smoothstep(0., .5, h)), vec3(1., .86, .5), smoothstep(.65, 1., h));
}

void main() {
  float d2 = dot(uv, uv);
  if (d2 > 1.) discard;
  // fog, like the world: far away they fade into the night
  float fog = 1. - .9 * (1. - exp(-dist * .0075));
  if (style == 0) {
    vec2 a = abs(uv);
    float core = exp(-d2 * 14.), rays = exp(-a.x * 22.) * exp(-a.y * 3.2) + exp(-a.y * 22.) * exp(-a.x * 3.2);
    float tw = .25 + .75 * pow(.5 + .5 * sin(tm * (2.5 + seed * 5.) + seed * 60.), 4.);
    float k = clamp(core + rays * .6 * tw, 0., 1.) * fade * fog;
    vec3 col = mix(rainbow(seed * 3.1 + tm * .05), vec3(1.), core * .6) * (.6 + .9 * tw);
    outColor = vec4(col * k, post == 1 ? k * .9 : k);
  } else if (style == 1) {
    float d = sqrt(d2);
    float rim = smoothstep(.62, .96, d) * (1. - smoothstep(.96, 1., d));
    float spot = exp(-dot(uv - vec2(-.34, .38), uv - vec2(-.34, .38)) * 40.);
    vec3 film = rainbow(d * 1.6 + uv.y * .55 + seed * 2. + tm * .04);
    float k = (.07 + rim * .8 + spot * .9) * fade * fog;
    vec3 col = film * (.3 + rim * 1.1) + vec3(1.) * spot;
    outColor = vec4(col * k, k); // the bubble adds no glow: with the post pass its alpha does not reach the mask
  } else if (style == 5) {
    float flicker = .7 + .3 * sin(tm * (17. + seed * 13.) + seed * 50.);
    float k = (exp(-d2 * 10.) + exp(-d2 * 2.4) * .3) * flicker * smoothstep(0., .2, heat) * fade * fog;
    outColor = vec4(molten(.15 + .47 * heat) * k * 1.2, post == 1 ? k * .9 : k);
  } else if (style == 6) {
    // pass 0 lays the colour over the picture (stays orange however many overlap), pass 1 adds a little light
    float k = exp(-d2 * 3.) * heat * smoothstep(0., .25, 1. - heat) * fade * fog;
    vec3 col = molten(.05 + .5 * heat);
    if (pass == 0) outColor = vec4(col * k * .6, k * .6);
    else outColor = vec4(col * k * .3, post == 1 ? k * .35 : k * .3);
  } else if (style == 4) {
    float k = exp(-d2 * 2.6) * .4 * smoothstep(0., .12, heat) * (1. - heat) * fade * fog;
    outColor = vec4(vec3(.72, .76, .82) * k, k);
  } else if (landed < .5) {
    // a falling drop: the bright head at the bottom of the square, the streak above it fades upwards
    if (pass == 0) discard;
    float head = exp(-dot(uv - vec2(0., -.35), uv - vec2(0., -.35)) * 7.), streak = exp(-uv.x * uv.x * 9.) * smoothstep(1., -.4, uv.y) * .5;
    float k = clamp(head + streak, 0., 1.) * fade * fog;
    vec3 col = mix(molten(.45), molten(.8), head);
    outColor = vec4(col * k * 1.4, post == 1 ? k * .85 : k);
  } else {
    // a puddle: a ragged round edge, hotter in the middle
    float d = sqrt(d2), ang = atan(uv.y, uv.x);
    float edge = d * (1. + .1 * sin(ang * 5. + seed * 40.) + .06 * sin(ang * 11. - seed * 23.));
    float body = 1. - smoothstep(.7, .95, edge);
    if (pass == 0) {
      float a = body * .9 * fade * fog;
      outColor = vec4(vec3(.05, .033, .03) * a, a);
    } else {
      float cracks = 1. - smoothstep(0., .16, abs(sin(uv.x * 7. + seed * 20.) + sin(uv.y * 6.3 - seed * 11.)));
      float g = body * max(heat * (1. - .45 * d), cracks * .55 * min(1., heat * 3.)) * fade * fog;
      outColor = vec4(molten(heat * (1. - .3 * d)) * g * 1.2, post == 1 ? g * .8 : g);
    }
  }
}
