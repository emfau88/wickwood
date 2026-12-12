// Look 1 (V0.3.6): moon shadows, contact shadows and ground patches. Included by world.frag, only for LOOK 1.

// Moon shadow: 1 lit, 0 in shadow. The shadow map is drawn once at load (render/shadow.js), because the moon does
// not move. The point is pushed a little along its normal against shadow acne; four hardware-filtered taps give a
// soft edge. Towards the edge of the map the shadow fades out instead of stopping at a line.
float moonShadow(vec3 p, vec3 n) {
  if (shadowOn < .5) return 1.;
  // inside the old tree (trunk at x -28, z 35, crown from about 26 m up): lantern light, no moon shadow, as in V0.3.4
  vec2 t = p.xz - vec2(-28., 35.);
  if (dot(t, t) < 19.4 && p.y < 26.) return 1.;
  vec3 s = (shadowVP * vec4(p + n * .1, 1.)).xyz * .5 + .5;
  vec2 e = abs(s.xy - .5);
  float edge = 1. - smoothstep(.44, .5, max(e.x, e.y));
  if (edge <= 0. || s.z >= 1.) return 1.;
  vec2 k = .75 / vec2(textureSize(shadowMap, 0));
  float r = texture(shadowMap, vec3(s.xy + vec2(-k.x, -k.y), s.z)) + texture(shadowMap, vec3(s.xy + vec2(k.x, -k.y), s.z)) +
    texture(shadowMap, vec3(s.xy + vec2(-k.x, k.y), s.z)) + texture(shadowMap, vec3(s.xy + vec2(k.x, k.y), s.z));
  return mix(1., r * .25, edge);
}

// Contact shadow: a soft dark spot under each caster (owl, figures, items). It grows and fades with the height of
// the caster above the surface, so a flying owl still shows where it will land.
float contact(vec3 p) {
  float s = 0.;
  for (int i = 0; i < 12; i++) {
    if (i >= casterCount) break;
    vec4 c = casters[i];
    float gap = c.y - p.y;
    vec2 d = (p.xz - c.xz) / (c.w * (1. + max(gap, 0.) * .22));
    float k = max(0., 1. - dot(d, d));
    s = max(s, k * k * smoothstep(-.35, 0., gap) * (1. - smoothstep(0., 7., gap)));
  }
  return s;
}

// Value noise 0..1, smooth, about one feature per unit.
float hash12(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash12(i), hash12(i + vec2(1., 0.)), f.x), mix(hash12(i + vec2(0., 1.)), hash12(i + 1.), f.x), f.y);
}

// Ground: lighter and darker patches, dry spots, and stone where the terrain is steep.
vec3 groundPatches(vec3 base, vec3 n0, vec3 p) {
  float nz = vnoise(p.xz * .09) * .65 + vnoise(p.xz * .41) * .35;
  base *= .88 + .24 * nz;
  base = mix(base, base * vec3(1.12, 1., .8), smoothstep(.58, .82, nz) * .55);
  float slope = 1. - abs(n0.y);
  return mix(base, vec3(.29, .29, .28) * (.85 + .3 * nz), smoothstep(.22, .5, slope) * .5);
}

// Shimmer flower (V0.3.7, kind 5): the petal's own colour c, pulled towards a rainbow colour that moves with time tm,
// the viewing angle (like a soap film) and the place on the petal.
vec3 shimmer(vec3 c, vec3 n, vec3 v, vec3 p) {
  float h = tm * .08 + dot(p, vec3(2.1, 3.3, 1.7)) + (1. - abs(dot(n, v))) * 1.2;
  return mix(c, .55 + .45 * cos(6.2831853 * (h + vec3(0., .33, .67))), .7);
}

// Lava flower (V0.3.8): how much a point of a petal glows, 0..1. Thin cracks where two crossing waves meet zero, and
// the very tips (brightest vertex colour) glow too; it all pulses slowly, the pulse runs up the flower.
float lavaCracks(vec3 p) {
  float w = sin(p.x * 31. + sin(p.y * 19. + tm * .6) * 1.8) + sin(p.z * 29. + sin(p.x * 15.) * 1.4 + p.y * 11.);
  float crack = 1. - smoothstep(0., .22, abs(w));
  float pulse = .62 + .38 * sin(tm * 1.9 - p.y * 5.);
  return clamp((crack * .85 + smoothstep(.7, .95, col.r) * .35) * pulse, 0., 1.);
}
