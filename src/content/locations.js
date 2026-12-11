// Named places: the HUD shows the nearest one. [name, x, z] in world units.
// Content: data only, imports nothing (tools/check-layers.js).

// Central valley, in this order.
export const PLACES = [
  ['Der alte Baum', -28, 35],
  ['Wickwood', -3, -15],
  ['Die Wassermühle', 29, -26],
  ['Vergessene Ruinen', -46, -37],
  ['Flussufer', 47, 26],
];

// Outer world, appended after it is built. The first two take their position from the world (lake centre; river at
// z = -150), so world/index.js adds them; the others are fixed.
export const OUTER_PLACE_NAMES = { lake: 'Mondsee', cliffs: 'Mondklippen' };
export const OUTER_PLACES = [
  ['Nordwald', -60, -145],
  ['Altes Ackerland', -132, -70],
  ['Ostwald', 144, 20],
  ['Südwald', -30, 150],
];
