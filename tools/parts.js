// Reihenfolge der Teile in src/js/. Zusammen ergeben sie EINE Funktion; die Reihenfolge ist die Ausfuehrungsreihenfolge
// und bestimmt die Welt (Zufallsfolge). Genutzt von tools/build.js und tools/format.js.
'use strict';
const PARTS = [
  '00_boot', '01_config', '02_math_rng', '03_renderer', '04_geometry', '05_world', '06_owl', '07_scene',
  '08_state', '09_collision', '10_flight', '11_audio', '12_input', '13_resize', '14_camera', '15_render',
  '16_hud', '17_diagnostics', '18_frame', '19_living', '19b_testhook', '20_bootstrap',
];
// Nur in der Auslieferung mit Test-Hook enthalten, nicht in der reinen Variante.
const TEST_ONLY = new Set(['19b_testhook']);
module.exports = { PARTS, TEST_ONLY };
