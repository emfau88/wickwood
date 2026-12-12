// Items the owl can grab, carry and store in the nest. name is shown to the player.
// Content: data only, imports nothing (tools/check-layers.js).
// id is the key in the save game (wickwood.living.v1): never rename an id. owner: resident who wants it back.
// New items go at the end: an item's place in this list is its place in the nest (living/index.js nestAngle).
export const ITEMS = [
  { id: 'key', name: 'Messingschlüssel', type: 'key', x: -7, z: -11, owner: 'warden' },
  { id: 'gem', name: 'Mondstein', type: 'gem', x: -46, z: -34, owner: null },
  { id: 'feather', name: 'Silberfeder', type: 'feather', x: -12, z: -5, owner: null },
  { id: 'coin', name: 'Alte Münze', type: 'coin', x: -141, z: -56, owner: null },
  { id: 'gem2', name: 'Flusskristall', type: 'gem', x: 19, z: -12, owner: null },
  // the shimmer flower, in front of the old tree's entrance; carried in flight it scatters glitter and soap bubbles
  { id: 'flower', name: 'Schimmerblume', type: 'flower', x: -25, z: 27.5, owner: null },
  // the lava flower, in the stone circle of the forgotten ruins; carried in flight it drips glowing lava
  { id: 'lava', name: 'Lavablume', type: 'lava', x: -46.5, z: -39.5, owner: null },
];
