// Colour grading, applied last to every pixel: a little more saturation, cool shadows, warm highlights, a soft
// S-curve. A later post pass (bloom) can apply it there instead. Included by world.frag.
vec3 grade(vec3 c) {
  c *= 1.0; // exposure, 1.0 = unchanged
  float L = dot(c, vec3(.2126, .7152, .0722)); // luminance (Rec. 709)
  c = mix(vec3(L), c, 1.12); // saturation +12 %
  c += (1. - smoothstep(0., .32, L)) * vec3(-.012, .0, .03) + smoothstep(.42, 1., L) * vec3(.035, .012, -.025);
  c = clamp(c, 0., 1.);
  return c * c * (3. - 2. * c) * .38 + c * .62; // 38 % smoothstep curve
}
