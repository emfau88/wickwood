// ESLint nur mit Fehlerregeln, die echte Fallen finden (ARCHITEKTUR_PLAN.md 1.7 und 8): unbekannte Namen,
// verschattete Namen, Nutzung vor der Deklaration. Keine Stilregeln; die Formatierung macht Prettier.
// Bis Schritt 5 prueft tools/lint.js die zusammengesetzten JS-Teile als eine Datei.
'use strict';
const globals = require('globals');

module.exports = [
  {
    files: ['src/**/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'script', globals: { ...globals.browser } },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      'no-undef': 'error',
      'no-shadow': ['error', { builtinGlobals: false, hoist: 'all' }],
      'no-use-before-define': ['error', { functions: false, classes: true, variables: false }],
    },
  },
];
