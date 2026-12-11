// Items the owl can grab, carry and store in the nest. name is shown to the player.
// Content: data only, imports nothing (tools/check-layers.js).
// id is the key in the save game (wickwood.living.v1): never rename an id. owner: resident who wants it back.
export const ITEMS = [
  { id: 'key', name: 'Messingschlüssel', type: 'key', x: -7, z: -11, owner: 'warden' },
  { id: 'gem', name: 'Mondstein', type: 'gem', x: -46, z: -34, owner: null },
  { id: 'feather', name: 'Silberfeder', type: 'feather', x: -12, z: -5, owner: null },
  { id: 'coin', name: 'Alte Münze', type: 'coin', x: -141, z: -56, owner: null },
  { id: 'gem2', name: 'Flusskristall', type: 'gem', x: 19, z: -12, owner: null },
];
