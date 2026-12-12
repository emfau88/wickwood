#version 300 es
// Glitter, soap bubbles (V0.3.7) and lava (V0.3.8) (render/sparkles.js): one small square per particle.
// Each particle is one instance with its start, landing point, time it appeared, seconds to fall and a seed
// (living/sparkles.js, living/lava.js). Where it is now follows from the time:
//   glitter, bubbles  straight down at constant speed from start to landing point, with a gentle sway that dies out
//                     before it touches down; then it lies still. The square always faces the camera.
//   lava drop         from rest, faster and faster (height y0 - (y0 - y1) s², as living/lava.js), a streak that grows
//                     with its speed; landed, a puddle lying flat that spreads in a quarter of a second and cools.
//                     A drop into water goes out when it touches the water.
//   steam             rises from where a drop went into the water, slowing down, growing; gone after its time.
//   ember             drifts aside and sinks from the bloom, slowing down, shrinks and goes out in the air.
//   flame             rises a little from the bloom, slowing down, swells to three times its size and fades.
precision highp float;
precision highp int;

layout(location = 0) in vec3 from; // start
layout(location = 1) in vec3 to; // landing point
layout(location = 2) in vec3 life; // time it appeared, seconds to fall, seed 0..1

uniform mat4 vp;
uniform vec3 eye, right, up; // camera position and its right and up directions
uniform float tm; // simulation time
uniform float focal; // pixels per unit at distance 1: canvas height / 2 / tan(fov / 2)
uniform vec2 size; // smallest and largest radius in metres (the same as in living/sparkles.js, living/lava.js)
uniform int style; // 0 glitter, 1 soap bubble, 2 lava drop and puddle, 3 lava drop into water, 4 steam, 5 ember,
                // 6 flame
uniform int head, cap, full; // ring of particles: next slot, size, and 1 once the ring has gone round
uniform float fadeShare; // share of the oldest particles that fade out while the ring is full

out vec2 uv; // -1..1 across the square
out float seed, fade, landed, dist;
out float heat; // lava, ember: 1 hot, falling towards 0 as it cools; steam: share of its time gone

void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  uv = c;
  seed = life.z;
  heat = 0.;
  float s = (tm - life.x) / max(life.y, .001);
  // a drop into water is gone once it touches the water; steam and embers exist only for their own time
  if (style >= 3 && (s < 0. || s >= 1.)) {
    fade = 0.;
    landed = 0.;
    dist = 0.;
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  s = clamp(s, 0., 1.);
  landed = step(1., s);
  vec3 p = mix(from, to, s), side = right, high = up;
  float r = mix(size.x, size.y, fract(seed * 13.7)), tail = 0.;
  if (style <= 1) {
    // sway: a slow circle, gone in the last 1.5 s of the fall
    float left = (1. - s) * life.y, sway = min(1., left / 1.5) * (style == 1 ? .32 : .16);
    p.xz += vec2(sin(tm * 1.3 + seed * 40.), cos(tm * 1.1 + seed * 31.)) * sway;
    // glitter: room for its rays, and a little larger once it lies on the ground
    r *= style == 1 ? 1. : 2.6 * (1. + .3 * landed);
  } else if (style <= 3) {
    p.y = mix(from.y, to.y, s * s);
    if (landed > .5) {
      float since = tm - life.x - life.y; // seconds since it landed
      heat = exp(-since / 22.);
      side = vec3(1., 0., 0.);
      high = vec3(0., 0., 1.);
      r *= 5. * min(1., .35 + since * 2.6);
    } else {
      heat = 1.;
      // speed 2 (y0 - y1) s / fall; the streak shows where the drop was a sixteenth of a second ago
      tail = min(.45, 2. * (from.y - to.y) * s / max(life.y, .001) * .06);
    }
  } else if (style == 5) {
    // ember: fast at first, slowing down; shrinks as it cools
    heat = 1. - s;
    float e = 1. - (1. - s) * (1. - s);
    p = vec3(mix(from.x, to.x, e), mix(from.y, to.y, s), mix(from.z, to.z, e));
    r *= .45 + .55 * heat;
  } else if (style == 6) {
    heat = 1. - s;
    p = mix(from, to, 1. - (1. - s) * (1. - s));
    r *= 1. + 2.2 * s;
  } else {
    // steam: fast at first, slowing down; grows to three times its size
    heat = s;
    p = mix(from, to, 1. - (1. - s) * (1. - s));
    r *= 1. + 2.2 * s;
  }
  vec4 centre = vp * vec4(p, 1.);
  // never smaller than 1.6 pixels: far ones grow, but fade by the same amount, so they do not flicker;
  // never larger than 48 pixels (close to the camera; flames 120, they are soft and meant to be big)
  float px = r * focal / max(centre.w, .01), grow = max(1., 1.6 / max(px, .001));
  r *= grow * min(1., (style == 6 ? 120. : 48.) / max(px * grow, .001));
  fade = 1. / (grow * grow);
  // the camera flies through the falling trail: what comes closer than 2 m fades and is not drawn under 0.7 m
  dist = length(eye - p);
  fade *= smoothstep(.7, 2., dist);
  // the oldest particles of a full ring fade out before their place is taken
  if (full == 1) fade *= clamp(float((gl_InstanceID - head + cap) % cap) / (fadeShare * float(cap)), 0., 1.);
  vec3 corner = p + (side * c.x + high * c.y) * r;
  corner.y += max(c.y, 0.) * tail;
  gl_Position = fade > 0. ? vp * vec4(corner, 1.) : vec4(2., 2., 2., 1.);
}
