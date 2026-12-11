#version 300 es
// Vertex shader for every pass: world chunks, water, vegetation, sky, owl, villagers, effects.
precision highp float;
precision highp int;

layout(location = 0) in vec3 p; // position (object space)
layout(location = 1) in vec3 n; // normal
layout(location = 2) in vec3 c; // colour
layout(location = 3) in float e; // emission code: -1 ground, 0 lit, 1 glowing (lantern glass), 2 sky body (moon)

uniform mat4 vp, m; // view-projection, model
uniform float tm; // simulation time in seconds
uniform int kind; // pass: 0 world, 1 water, 2 vegetation (sways), 3 everything else (see view/scene.js)

out vec3 pos, N, col;
out float em;

void main() {
  vec4 w = m * vec4(p, 1.);
  // vegetation sways in the wind, along a slow wave across the map
  if (kind == 2) {
    float a = sin(w.x * .34 + w.z * .18 + tm * 1.6);
    w.x += a * .065;
    w.z += a * .035;
  }
  pos = w.xyz;
  N = mat3(m) * n;
  col = c;
  em = e;
  gl_Position = vp * w;
}
