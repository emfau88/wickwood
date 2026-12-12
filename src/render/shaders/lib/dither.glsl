// About half a step of 8-bit noise per pixel against banding in soft gradients (sky, halo, bloom).
// Fixed per pixel, so the same picture always gives the same bytes.
vec3 dither() {
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  return vec3((n - .5) / 255.);
}
