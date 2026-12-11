# Testumgebung (Audit V0.3.2, Abnahme V0.3.4)

Eingefrorener Stand. Ab dem Fundament werden die Tests in [`tests/`](../../tests/README.md) gepflegt (`npm test`).

Voraussetzung: Node.js und Playwright mit Chromium (`npm i -g playwright` oder lokal `npm i playwright`).
`lib.js` findet Playwright automatisch, lokal oder global.

```
cd audit/tests
node instrument.js            # erzeugt orig.html (Kopie) und inst.html (mit Test-Hook) aus V0.3.2
# andere Version testen, z. B.: node instrument.js ../../Wickwood_V0.3.3/wickwood_v0.3.3.html
mkdir shots
node t1_smoke.js              # Laden, GPU, Geometrie, Konsolenfehler
node t2_shots.js              # Screenshots aller Zonen
node t3_move.js               # Kollision, Landen, Laufen, Abheben (deterministisch, 60 Hz)
node t4_interact.js           # Greifen, Nestanflug, Kamera-Routen, Speicherstand
node t5_camtrace.js           # Ursache der Kamerasprünge
node t6_perf.js vsync         # Echtzeit-Performance (Desktop, Smartphone-Auflösung, CPU 4x/6x)
node t7_gpu_mem.js            # Speicher vor/nach GC, Renderkosten pro Frame
node t8_touch.js              # Mobile Layouts, Multi-Touch
node t9_misc.js               # Erster Paint, Heimkehr mit Gegenstand
node t10_landpick.js          # Zielwahl der manuellen Landung am Nest
node t11_v034.js              # Abnahme V0.3.4 (nur ab V0.3.4): Gegenstände auf Hindernissen, Landeplätze,
                              # Tiefflug über Felsen, Abheben, Reparatur alter Spielstände -> res_v034.json
node t12_hash.js              # Geometrie- und Farb-Hash der Welt aus dem GPU-Speicher -> res_hash.json
```

Sollwerte für V0.3.4 liegen in `tests/golden/v0.3.4/`. Ohne Browser prüft
`node tools/world-fingerprint.js <datei.html> --expect tests/golden/v0.3.4/world.json` (im Repo-Wurzelordner)
in unter einer Sekunde Zufallsfolge, Weltzahlen und Farb-Hash.

`inst.html` ändert keine Spiellogik. Es setzt nur Zeitmarken und legt die vorhandenen Closure-Objekte
unter `window.__ww` offen, damit die Tests die spieleigenen Funktionen (`move`, `walkSupport`, `solid`, …)
direkt mit festem Zeitschritt aufrufen können. Ab V0.3.4 legt es zusätzlich `inside`, `topAt`,
`nestAssist` und `pathClear` offen (fehlen sie in einer älteren Version, stehen sie auf `null`).
