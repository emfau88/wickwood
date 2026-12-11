// Timing marks for the tests (performance.mark), between the start phases in main.js.
// Layer 6 (debug). Only in the build with test hook and only with window.__WW_TEST__ = true.
// World RNG: reads seed only.

import { seed } from '../core/rng.js';

export function mark(name, withSeed = false) {
  if (__WW_HOOK__ && window.__WW_TEST__ === true)
    performance.mark(name, withSeed ? { detail: seed } : undefined);
}
