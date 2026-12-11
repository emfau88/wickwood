// Residents that walk a route: villagers and foxes. route: points [x, z], walked in a loop.
// Content: data only, imports nothing (tools/check-layers.js).
// Order is the order of the agents in living/ (who moves first each tick). Hens and mice are placed by living/.
export const RESIDENTS = [
  {
    id: 'warden', // the night watchman; owner of the lost key
    type: 'human',
    x: -8,
    z: 2,
    route: [
      [-8, 2],
      [-7, -6],
      [-7, -14],
      [-7, -19],
      [-6, -28],
      [1, -31],
      [4, -17],
      [3, -7],
      [3, 4],
    ],
  },
  {
    id: 'walker',
    type: 'human',
    x: 14,
    z: -13,
    route: [
      [14, -13],
      [13, -3],
      [6, 4],
      [-7, 4],
      [-7, -15],
      [-7, -28],
      [4, -32],
      [14, -30],
    ],
  },
  {
    id: 'miller',
    type: 'human',
    x: 24,
    z: -13,
    route: [
      [24, -13],
      [19, -11],
      [13, -13],
      [20, -17],
      [24, -22],
    ],
  },
  {
    id: 'fox', // sneaks to the hen yard
    type: 'fox',
    x: -25,
    z: -35,
    route: [
      [-25, -35],
      [-17, -36],
      [-11, -32],
      [-7, -26],
      [-8, -19],
      [-17, -17],
      [-23, -28],
    ],
  },
  {
    id: 'fox2',
    type: 'fox',
    x: -143,
    z: -60,
    route: [
      [-143, -60],
      [-154, -48],
      [-145, -42],
      [-124, -52],
      [-119, -66],
    ],
  },
];

// Hen yard: hens start around this point [x, z] and wander near it.
export const HEN_YARD = [-8, -19];
