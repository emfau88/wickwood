// fill(text, values): replaces {key} in a text from content/texts.de.js with String(values.key).
// Layer 0 (core). Owns no state.
// World RNG: no.

export const fill = (text, values) =>
  text.replace(/\{(\w+)\}/g, (m, k) => {
    if (!(k in values)) throw Error('fill: no value for {' + k + '} in "' + text + '"');
    return String(values[k]);
  });
