// Game events for listeners that only observe, such as the sound: on(name, fn), emit(name, data).
// Layer 0 (core). Emitting changes no game state; a failing listener is reported once and never stops the game.
// World RNG: no.

const listeners = new Map();
const reported = new Set();

export function on(name, fn) {
  if (!listeners.has(name)) listeners.set(name, []);
  listeners.get(name).push(fn);
}

export function emit(name, data) {
  const list = listeners.get(name);
  if (!list) return;
  for (const fn of list) {
    try {
      fn(data);
    } catch (e) {
      if (!reported.has(name)) {
        reported.add(name);
        console.warn('Wickwood: Ereignis ' + name + ': ' + e.message);
      }
    }
  }
}
