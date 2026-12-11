# Tests (Fundament)

Voraussetzung: Node.js ab 22.2, einmal `npm ci` (esbuild, Prettier, ESLint, nur zur Entwicklung) und Playwright mit Chromium (`npm i -g playwright`, oder lokal; `lib.js` findet beides).

```
npm test             # alles: schnelle Prüfungen + Browser-Tests, etwa 80 s
npm run test:fast    # nur ohne Browser, etwa 2 s
npm run build        # nur bauen: dist/wickwood.html und dist/wickwood.pure.html
```

## Was das Gate prüft (`run.js`)

Anker ist die eingefrorene `Wickwood_V0.3.4/wickwood_v0.3.4.html`.

| Prüfung | Soll |
|---|---|
| eingefrorene Versionen (`tools/check-frozen.js`) | V0.3.2 bis V0.3.4, HTML und ZIP, unverändert |
| Build | läuft fehlerfrei, zweimal gebaut Byte für Byte gleich |
| Build ohne Hook (`dist/wickwood.pure.html`) | gleich V0.3.4 in der Normalform von `tools/normalize.js` (Einstellung `PURE_CHECK` in `run.js`): Schritt 3 `ws` = nur Leerraum und Schreibweise anders, Schritt 4 `alpha` = nur Variablennamen anders (jede Variable bekommt vor dem Vergleich einen Einheitsnamen nach ihrer Deklarationsreihenfolge). Ab Schritt 5 (Bündeln) entfällt der Vergleich, dann tragen die Verhaltenstests |
| Formatierung (`tools/format.js --check`) | alle Quellen so, wie Prettier sie schreibt |
| ESLint (`tools/lint.js`, Regeln in `eslint.config.js`) | keine unbekannten Namen (`no-undef`), keine Verschattung (`no-shadow`), keine Nutzung vor der Deklaration; Ausnahmen nur als begründeter Kommentar um die vier Fabriken |
| Welt ohne Browser (`tools/world-fingerprint.js`) | Zufallsfolge, Weltzahlen, Farb-Hash wie `golden/v0.3.4/world.json` |
| t12 Welt-Hash, t3 Bewegung, t4 Interaktion, t11 Abnahme V0.3.4, t15 Layout | Ergebnis des Builds Byte für Byte gleich dem der Referenz im selben Lauf |
| dieselben Tests, Referenz gegen `golden/v0.3.4/` | gleich; sonst WARNUNG: Die Testumgebung hat sich geändert, z. B. durch ein Browser-Update |
| t1 Laden | 0 Konsolenfehler und -warnungen, Referenz und Build, jeweils mit und ohne Hook |
| t13 Test-Zugang | ohne Schalter kein `window.__ww` und keine Zeitmarken; mit Schalter alle 51 Namen, 7 Zeitmarken in Reihenfolge, Zufallsfolge wie die Sollwerte |

Ergebnisse und Protokolle jedes Laufs: `tests/out/ref/` und `tests/out/dist/` (nicht im Git).

## Aufbau

| Pfad | Inhalt |
|---|---|
| `run.js` | das Gate |
| `lib.js` | Browser starten, Seite öffnen, Testschalter setzen, Uhr anhalten |
| `ref-instrument.js` | macht aus einer eingefrorenen Einzeldatei die Referenz mit Test-Zugang (gleiche sechs Textstellen wie `audit/tests/instrument.js`) |
| `browser/t1 … t12` | Kopien aus `audit/tests/`, nur `require('../lib')` angepasst; t3, t4, t11 halten zusätzlich die Uhr an |
| `browser/t13_hook.js` | neu: prüft den eingebauten Test-Zugang |
| `browser/t15_layout.js` | neu: Lage, Größe und berechneter Stil jedes HTML-Elements (Handy und Rechner, vor und nach dem Start), bei angehaltener Uhr |
| `golden/v0.3.4/` | Sollwerte, siehe dortige README |

`audit/tests/` bleibt als eingefrorener Stand des Audits liegen, weil die Testberichte darauf verweisen. Gepflegt wird ab jetzt nur `tests/`.

## Wie ein Test die richtige Datei findet

Die Tests sprechen wie früher von `inst.html` (mit Test-Zugang) und `orig.html` (ohne). `run.js` setzt dafür die
Umgebungsvariablen `WW_INST` und `WW_ORIG`. Für den Build sind das `dist/wickwood.html` und `dist/wickwood.pure.html`,
für die Referenz die beiden Dateien aus `ref-instrument.js`. Jedes Ergebnis landet im Arbeitsverzeichnis des Tests.

Der Test-Zugang einer gebauten Datei ruht, bis die Seite vor dem Laden `window.__WW_TEST__ = true` setzt.
Das erledigt `lib.js` für jeden Browser-Kontext. `launch({ testSwitch: false })` startet einen Browser wie bei einem Spieler.

## Angehaltene Uhr

`freezeTime()` aus `lib.js` gibt jedem neuen Kontext eine angehaltene Uhr (Playwright-Clock), bevor die Seite lädt.
Dann läuft kein Frame in Echtzeit, und die lebendige Welt bewegt sich nur durch die Rechenschritte des Tests.
Ohne das hingen die Greif-Werte von t4 davon ab, wie viele Echtzeit-Frames zwischen Laden und Teststart liefen.
Neue Tests, die mit festem Zeitschritt rechnen, sollten `freezeTime()` ebenfalls aufrufen.
Tests, die echte Frames brauchen, dürfen es nicht aufrufen, etwa für Bildschirmfotos (t1, t2) oder Leistungsmessung (t6).
