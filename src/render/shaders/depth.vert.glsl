#version 300 es
// Moon shadow map (render/shadow.js): only the depth of the world seen from the moon.
precision highp float;

layout(location = 0) in vec3 p;

uniform mat4 vp, m;

void main() {
  gl_Position = vp * m * vec4(p, 1.);
}
