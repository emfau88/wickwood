import { seed } from '../core/rng.js';

// Test marks for the gate (performance.mark). Only with the test switch, and only in the build with test hook.
export function mark(name, withSeed = false) {
  if (__WW_HOOK__ && window.__WW_TEST__ === true)
    performance.mark(name, withSeed ? { detail: seed } : undefined);
}
