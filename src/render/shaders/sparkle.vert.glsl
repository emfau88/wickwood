#version 300 es
// Glitter and soap bubbles (render/sparkles.js): one small square per particle, always facing the camera.
// Each particle is one instance with its start, landing point, time it appeared, seconds to fall and a seed
// (living/sparkles.js). Where it is now follows from the time: straight down at constant speed from start to landing
// point, with a gentle sway that dies out before it touches down. After that it lies still.
precision highp float;
precision highp int;

layout(location = 0) in vec3 from; // start
layout(location = 1) in vec3 to; // landing point
layout(location = 2) in vec3 life; // time it appeared, seconds to fall, seed 0..1

uniform mat4 vp;
uniform vec3 eye, right, up; // camera position and its right and up directions
uniform float tm; // simulation time
uniform float focal; // pixels per unit at distance 1: canvas height / 2 / tan(fov / 2)
uniform vec2 size; // smallest and largest radius in metres (the same as in living/sparkles.js)
uniform int bubble; // 0 glitter, 1 soap bubble
uniform int head, cap, full; // ring of particles: next slot, size, and 1 once the ring has gone round
uniform float fadeShare; // share of the oldest particles that fade out while the ring is full

out vec2 uv; // -1..1 across the square
out float seed, fade, landed, dist;

void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  seed = life.z;
  float s = clamp((tm - life.x) / max(life.y, .001), 0., 1.);
  landed = step(1., s);
  vec3 p = mix(from, to, s);
  // sway: a slow circle, gone in the last 1.5 s of the fall
  float left = (1. - s) * life.y, sway = min(1., left / 1.5) * (bubble == 1 ? .32 : .16);
  p.xz += vec2(sin(tm * 1.3 + seed * 40.), cos(tm * 1.1 + seed * 31.)) * sway;

  // glitter: room for its rays, and a little larger once it lies on the ground
  float r = mix(size.x, size.y, fract(seed * 13.7)) * (bubble == 1 ? 1. : 2.6 * (1. + .3 * landed));
  vec4 centre = vp * vec4(p, 1.);
  // never smaller than 1.6 pixels: far ones grow, but fade by the same amount, so they do not flicker;
  // never larger than 48 pixels (close to the camera)
  float px = r * focal / max(centre.w, .01), grow = max(1., 1.6 / max(px, .001));
  r *= grow * min(1., 48. / max(px * grow, .001));
  fade = 1. / (grow * grow);
  // the camera flies through the falling trail: what comes closer than 2 m fades and is not drawn under 0.7 m
  dist = length(eye - p);
  fade *= smoothstep(.7, 2., dist);
  // the oldest particles of a full ring fade out before their place is taken
  if (full == 1) fade *= clamp(float((gl_InstanceID - head + cap) % cap) / (fadeShare * float(cap)), 0., 1.);
  uv = c;
  gl_Position = fade > 0. ? vp * vec4(p + (right * c.x + up * c.y) * r, 1.) : vec4(2., 2., 2., 1.);
}
