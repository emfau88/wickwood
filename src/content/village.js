// The village of Wickwood: houses, lantern posts, trails.
// Content: data only, imports nothing (tools/check-layers.js).

// Houses: [x, z, width, depth, wall height, rotation]. ORDER IS WORLD RNG ORDER: every house draws its wall and roof
// colour (and more) from the world RNG in this order. Adding, removing or reordering changes the whole world after
// the village. The fragment shader has a soft shadow for the first 8 (render/shaders/world.frag.glsl).
export const HOUSES = [
  [-13, -8, 5.4, 6, 4.4, 0.13],
  [-15, -22, 5.7, 6.1, 4.7, -0.15],
  [-1, -24, 5.1, 5.5, 4.1, 0.1],
  [9, -7, 5.6, 6.3, 4.8, -0.25],
  [9, -24, 5.3, 5.5, 4.3, 0.14],
  [-2, 1, 4.8, 5.1, 3.8, 0.22],
  [-25, -10, 5.1, 5.6, 3.7, -0.3],
  [-1, -38, 5.7, 6, 4.8, 0.1],
  [19, -27, 4.8, 6, 4.1, 0],
];

// Lantern posts: [x, z]. The fragment shader has a warm light pool for the first 6 (world.frag.glsl).
export const LANTERNS = [
  [-7, -11],
  [3, -12],
  [-8, -29],
  [1, -3],
  [-21, -13],
  [17, -19],
  [-20, 20],
];

// Trails: points [x, z] and half width. Each segment draws its stone shades from the world RNG: keep the order.
export const TRAILS = [
  {
    points: [
      [-28, 35],
      [-18, 23],
      [-12, 9],
      [-6, -4],
      [-3, -20],
      [-5, -38],
    ],
    width: 1.3,
  },
  {
    points: [
      [-28, -13],
      [-15, -13],
      [-3, -12],
      [12, -15],
      [23, -26],
    ],
    width: 1.5,
  },
  {
    points: [
      [-15, -13],
      [-30, -23],
      [-46, -37],
    ],
    width: 1,
  },
];
