#version 300 es
// Fragment shader for every pass: moonlit lighting, warm village light, house shadows, fog, water, grading.
// The fixed coordinates below are world x/z positions copied from world/index.js; they are not read from there.
// Changing a lantern or house in the world does not move its light or shadow here (ARCHITEKTUR_PLAN.md 1.6).
//
// render/program.js compiles this file twice. LOOK 0 is the V0.3.4 look, token for token: everything between
// "#if LOOK" and "#else" falls away, the "#else" parts are the old lines. LOOK 1 (V0.3.6, "Look 1") adds moon shadows,
// contact shadows, ground patches, soft smoke and the glow mask for the post pass (lib/look.glsl, render/post.js).
precision highp float;
precision highp int;

in vec3 pos, N, col; // world position, normal, colour
in float em; // emission code: -1 ground, 0 lit, 1 glowing, 2 sky body (moon): no light, no fog

uniform vec3 eye; // camera position
uniform vec3 lanternLight; // lantern carried by the nearest villager (living/index.js light()), far away if none
uniform float tm; // simulation time in seconds
uniform int kind; // pass: 0 world, 1 water, 2 vegetation, 3 everything else; LOOK 1 also 4 smoke, 5 shimmer, 6 lava
#if LOOK
uniform mat4 shadowVP; // world to moon shadow map (render/shadow.js)
uniform highp sampler2DShadow shadowMap;
uniform float shadowOn; // 1 with moon shadows, 0 without (no shadow map, or quality Low)
uniform vec4 casters[12]; // contact shadows: x, height of the lowest point, z, radius (view/scene.js)
uniform int casterCount;
uniform int post; // 1: the post pass follows and reads the glow mask from alpha; 0: straight to the canvas
uniform float alpha; // smoke opacity (kind 4)
#endif

out vec4 outColor;

// Round soft spot on the ground: 1 at the centre q, 0 at radius r and beyond.
float warm(vec2 p, vec2 q, float r) {
  vec2 d = (p - q) / r;
  return max(0., 1. - dot(d, d));
}

#include "lib/grade.glsl"
#if LOOK
#include "lib/look.glsl"
#endif

void main() {
  vec3 n = normalize(N);
#if LOOK
  vec3 n0 = n; // before the softening below: the real slope of the terrain
#endif
  // ground: normals half-way to straight up, softer light on the terrain
  if (em < -.9) {
    n = normalize(mix(n, vec3(0., 1., 0.), .5));
  }
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(eye - pos);
  float l = max(0., dot(n, normalize(vec3(-.5, .85, -.35)))); // moonlight
#if LOOK
  float sh = moonShadow(pos, n); // 1 lit by the moon, 0 in the shadow of a house, tree or hill
  l *= mix(.3, 1., sh);
#endif
  float rim = pow(1. - abs(dot(n, v)), 3.);
  float d = length(eye - pos);
  vec3 base = col;

  // ground: meadow colour pattern from two crossing waves
  if (em < -.9) {
    float a = sin(pos.x * .09 + sin(pos.z * .061) * 2.3) * .5 + .5, b = sin(pos.z * .13 - pos.x * .047 + 1.7) * .5 + .5;
    vec3 mead = mix(mix(vec3(.14, .29, .22), vec3(.21, .36, .23), a), vec3(.12, .25, .30), b * .6);
    base = mix(col, mead * (.9 + .2 * (col.g - .3)), .75);
#if LOOK
    base = groundPatches(base, n0, pos);
#endif
  }
#if LOOK
  // shimmer flower (V0.3.7): petal colours move through the rainbow with time, viewing angle and place
  if (kind == 5 && em < .9) base = shimmer(col, n, v, pos);
  // lava flower (V0.3.8): dark crust, glowing cracks that pulse slowly
  float molten = kind == 6 && em < .9 ? lavaCracks(pos) : 0.;
  if (kind == 6 && em < .9) base = mix(col, col * .4, .6);
#endif
  vec3 hemi = mix(vec3(.05, .04, .09), vec3(.11, .15, .26), n.y * .5 + .5); // sky light from above
  vec3 lit = base * ((.38 + .80 * l) * vec3(.95, 1., 1.05) + hemi) + vec3(.03, .07, .17) * rim * .4;

  // world and vegetation: warm light pools under the village lanterns and at the old tree
  if (kind == 0 || kind == 2) {
    vec2 p = pos.xz;
    float w = 0.;
    // village lanterns at (-7,-11) (3,-12) (-8,-29) (17,-19), radius 6; (-21,-13) (1,-3), radius 5.
    // The seventh lantern at (-20,20) has no light pool.
    if (d < 100. && abs(p.x) < 43. && abs(p.y + 14.) < 38.) {
      w = max(max(warm(p, vec2(-7, -11), 6.), warm(p, vec2(3, -12), 6.)), max(warm(p, vec2(-8, -29), 6.), warm(p, vec2(17, -19), 6.)));
      w = max(w, max(warm(p, vec2(-21, -13), 5.), warm(p, vec2(1, -3), 5.)));
    }
    w = max(w, warm(p, vec2(-28, 35), 4.) * 1.05); // lanterns inside the old tree (tx, tz)
    lit += vec3(.42, .21, .05) * w * exp(-max(pos.y - 4., 0.) * .055);
    // fine surface detail, fading with distance
    float detail = (sin(pos.x * 8.1 + sin(pos.z * 3.1)) * sin(pos.z * 7.7 + pos.y * 4.)) * exp(-d * .06);
    lit *= 1. + detail * .045;
  }

  // the lantern a villager carries (moves with them)
  if (kind != 1 && d < 85. && em < 1.5) {
    vec3 lp = lanternLight - pos;
    float ld = dot(lp, lp);
    float glow = max(0., 1. - ld / 29.);
    lit += vec3(.48, .25, .07) * glow * glow * (.42 + .58 * max(0., dot(n, normalize(lp + vec3(.0001)))));
  }

  // ground: soft shadow around the old tree (radius 8) and around 8 village houses (radius 4.5 to 4.8).
  // Houses (x,z) from the house list: (-13,-8) (-15,-22) (-1,-24) (9,-7) (9,-24) (-2,1) (-25,-10) (-1,-38).
  // The ninth house at (19,-27) and the mill have no shadow.
  if (em < -.9 && d < 100.) {
    vec2 p = pos.xz;
    float ao = warm(p, vec2(-28, 35), 8.) * .30;
    if (abs(p.x) < 35. && abs(p.y + 15.) < 30.) {
      ao = max(ao, .23 * max(max(warm(p, vec2(-13, -8), 4.8), warm(p, vec2(-15, -22), 4.8)), max(warm(p, vec2(-1, -24), 4.5), warm(p, vec2(9, -7), 4.8))));
      ao = max(ao, .23 * max(max(warm(p, vec2(9, -24), 4.5), warm(p, vec2(-2, 1), 4.5)), max(warm(p, vec2(-25, -10), 4.5), warm(p, vec2(-1, -38), 4.8))));
    }
    lit *= 1. - ao;
  }
#if LOOK
  // contact shadows under the owl, figures and items, on the world, water and plants
  if (kind <= 2 && em < .1) lit *= 1. - .55 * contact(pos);
#endif

  // fog: grows with distance, thicker near the ground; bluer higher up
  float f = 1. - exp(-d * .0060);
  f = clamp(f + .12 * exp(-max(pos.y, 0.) * .105) * (1. - exp(-d * .045)), 0., .94);
  vec3 fog = mix(vec3(.06, .15, .21), vec3(.11, .18, .34), clamp(pos.y / 55., 0., 1.));
  vec3 rgb = mix(lit, col, clamp(em, 0., 1.)); // glowing parts keep their own colour
#if LOOK
  if (kind == 5 && em < .9) rgb = mix(rgb, base * 1.1, .5); // the petals shine a little by themselves
  rgb = mix(rgb, vec3(1., .42, .09) * 1.25, molten); // lava glows by itself
#endif

  // water: waves, fresnel and a moon glint along the line from the camera towards the moon
  if (kind == 1) {
    float wave = sin(pos.x * 2.7 + pos.z * .86 + tm * 1.6) + .45 * sin(pos.z * 4.3 - pos.x * .3 - tm * 2.2);
    float fr = pow(1. - abs(dot(n, v)), 3.);
    float moon = exp(-abs(pos.x - eye.x + (pos.z - eye.z) * .36) * .32);
    float glint = pow(max(0., sin(pos.z * 8. + pos.x * 1.8 + tm * 2.)), 12.) * moon;
    rgb = mix(col * .72, vec3(.32, .44, .49), .17 + fr * .55) + vec3(.10, .18, .20) * (wave * .12) + vec3(.47, .48, .36) * glint * .43;
#if LOOK
    rgb *= mix(.72, 1., sh) * (1. - .45 * contact(pos));
#endif
  }

  // sky bodies: no fog; glowing parts: less fog
  if (em > 1.5) {
    rgb = col;
    f = 0.;
  } else if (em > .1 && kind != 1) {
    f *= .6;
  }
#if LOOK
  vec3 graded = grade(clamp(mix(rgb, fog, f), 0., 1.));
  // smoke: soft at the edges, see-through (blending in view/scene.js)
  if (kind == 4) {
    outColor = vec4(mix(graded, vec3(.42, .48, .57), .4), alpha * pow(abs(dot(n, v)), 1.6));
    return;
  }
  // glow mask for the bloom: windows, lanterns, fireflies, eye shine (emission 1) and moon and stars (2)
  float glow = em > 1.5 ? 1. : smoothstep(.6, 1., em);
  if (kind == 5) glow = max(glow, .22); // the shimmer flower glows softly
  if (kind == 6) glow = max(glow, molten * .9); // the cracks of the lava flower
  outColor = vec4(graded, post == 1 ? glow : 1.);
#else
  outColor = vec4(grade(clamp(mix(rgb, fog, f), 0., 1.)), 1.);
#endif
}
