// ESLint nur mit Fehlerregeln, die echte Fallen finden (ARCHITEKTUR_PLAN.md 1.7 und 8): unbekannte Namen (auch
// vergessene Importe in selten laufenden Zweigen), verschattete Namen, Nutzung vor der Deklaration, Zuweisung an
// importierte Namen. Keine Stilregeln; die Formatierung macht Prettier.
'use strict';
const globals = require('globals');

module.exports = [
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      // __WW_HOOK__ und __WW_VERSION__ setzt der Build (esbuild define), siehe tools/build.js.
      globals: { ...globals.browser, __WW_HOOK__: 'readonly', __WW_VERSION__: 'readonly' },
    },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      'no-undef': 'error',
      'no-shadow': ['error', { builtinGlobals: false, hoist: 'all' }],
      'no-use-before-define': ['error', { functions: false, classes: true, variables: false }],
      'no-import-assign': 'error',
    },
  },
];
