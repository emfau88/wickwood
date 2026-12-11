// $(id): DOM lookup.
// Layer 0 (core). Owns no state.
// World RNG: no.

export const $ = id => document.getElementById(id);
