# Quelltext (Fundament, Stand Schritt 6)

Das Spiel besteht aus 30 ES-Modulen. `npm run build` (`node tools/build.js`) bündelt sie mit esbuild zu einer einzigen
HTML-Datei, die offline läuft und nichts nachlädt:

- `dist/wickwood.html` ist die Auslieferung. Sie enthält den Test-Zugang (`debug/testhook.js`) und 6 Zeitmarken
  (`debug/marks.js`). Beides ruht, solange die Seite nicht vor dem Laden `window.__WW_TEST__ = true` setzt. Das tun nur
  die Tests.
- `dist/wickwood.pure.html` ist dasselbe ohne Test-Zugang und Zeitmarken (esbuild lässt beides ganz weg).

```
npm ci            # einmalig: esbuild, Prettier, ESLint in den Versionen aus package-lock.json
npm run build
npm run format    # nach Änderungen
npm run lint      # unbekannte, verschattete, zu früh benutzte Namen; Zuweisung an Importe
npm run test:fast # Build, Formatierung, Schichten, ESLint, Welt ohne Browser (wenige Sekunden)
npm test          # das ganze Gate, etwa 90 s
```

## Schichten

Ein Modul importiert nur aus seiner eigenen oder einer tieferen Schicht. `tools/check-layers.js` prüft das bei jedem
`npm test`, dazu: keine Kreise, und den Welt-Zufall zieht nur, wer die Welt baut.

| Schicht | Ordner | Inhalt |
|---|---|---|
| 0 | `core/` | `config` (Tuning), `math`, `color`, `rng` (die Welt-Zufallsfolge), `dom` |
| 1 | `render/` | `gl` (Kontext), `program` (Shader, Uniforms `u`), `mesh`, `geometry` (box, ell, tube, Landeflächen), `draw` (+ Zähler `metrics`), `shaders/` |
| 2 | `world/`, `owl/` | Fabriken: `world/index` (Gelände, Fluss, Dorf, Baum, Natur, Himmel, Kollisionskörper), `world/chunks` (GPU-Upload, Kollisionsraster), `world/effects` (Glühwürmchen, Rauch), `owl/model` |
| 3 | `sim/` | `state` (flight, camera, input, runtime, graphics, ui, anim), `collision`, `flight` (inkl. Heimkehr `reset`), `camera`, `notify` (`toast`) |
| 4 | `living/` | Dorfbewohner, Tiere, Gegenstände, Spielstand `wickwood.living.v1` |
| 5 | `view/`, `ui/` | `view/scene`, `view/owl`, `view/resize`; `ui/hud`, `ui/input`, `ui/audio`, `ui/diagnostics` |
| 6 | `main.js`, `debug/` | Startreihenfolge und Frame-Ablauf; Test-Zugang und Zeitmarken |

Jedes Modul beginnt mit drei Kopfzeilen: was es enthält, Schicht und was es besitzt, ob es den Welt-Zufall zieht.

## Regeln

- **Beim Laden tut kein Modul etwas.** Module deklarieren nur. Was GPU, Zufall, DOM oder Zeit braucht, steht in einer
  `init…()`-Funktion; `main()` in `main.js` ruft alle in fester Reihenfolge auf.
- **Die Reihenfolge in `main()` ist die Welt.** Welt (229.482 Zufallswerte), Eule (966) und Glühwürmchen (180)
  ziehen nacheinander aus derselben Folge in `core/rng.js`. Wer etwas umstellt oder einen Zufallsaufruf einfügt, ändert
  die ganze Welt. `node tools/world-fingerprint.js --src --expect tests/golden/v0.3.4/world.json` prüft das in unter
  einer Sekunde. Neue Zufallsquellen (Figuren, Effekte) nehmen eine eigene Folge mit eigenem Startwert, wie `living/`.
- **Exporte, die erst `init…()` setzt** (`export let x;`), sind vorher `undefined`. Sie nur in Funktionen lesen, nie
  auf Modulebene. `tests/browser/t16_exports.js` prüft nach dem Start, dass keiner leer geblieben ist.
- Neue Namen im Test-Zugang brauchen auch einen Eintrag in `tests/browser/t13_hook.js`.
- `__WW_HOOK__` (Test-Zugang ja/nein) und `__WW_VERSION__` (aus `package.json`) setzt der Build.
- Dateien nur mit LF-Zeilenenden und ohne BOM speichern; der Build bricht sonst ab. Er bricht auch ab, wenn eine Datei
  in `src/` nirgends importiert wird.

| Datei | Inhalt |
|---|---|
| `index.html` | HTML-Gerüst mit HUD-Markup. `/*@CSS*/` und `/*@JS*/` setzt der Build ein. Der Leerraum zwischen den Knöpfen ist sichtbar: nicht umformatieren |
| `styles.css` | das CSS in drei Schichten; spätere Regeln überschreiben frühere, die Reihenfolge muss bleiben |
| `render/shaders/world.*.glsl` | Vertex- und Fragment-Shader, lesbar formatiert und kommentiert; importiert von `render/program.js` |
| `render/shaders/lib/*.glsl` | Shader-Teile für `#include "lib/….glsl"` (ohne `#version`), heute `grade.glsl` (Farbgebung) |

Shader: `tools/glsl.js` setzt beim Bauen `#include` ein und entfernt Kommentare und Einrückung; ins Spiel kommt die
kompakte Form. `node tools/glsl.js <datei>` zeigt sie. Weitere Programme (Bloom, Schatten) baut
`createProgram(vertex, fragment, uniformNamen)` in `render/program.js`. Die festen Koordinaten im Fragment-Shader
(Laternenlicht, Hausschatten) sind Kopien aus `world/index.js`; wer dort ein Haus oder eine Laterne verschiebt, muss
sie hier nachziehen (Kommentar im Shader).

Den weiteren Umbau beschreibt `ARCHITEKTUR_PLAN.md` (Schritte 7 und 8).
