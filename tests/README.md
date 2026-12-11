# Tests (Fundament)

Voraussetzung: Node.js ab 22.2, einmal `npm ci` (esbuild, Prettier, ESLint, nur zur Entwicklung) und Playwright mit Chromium (`npm i -g playwright`, oder lokal; `lib.js` findet beides).

```
npm test             # alles: schnelle Prüfungen + Browser-Tests, etwa 90 s
npm run test:fast    # nur ohne Browser, etwa 2 s
npm run build        # nur bauen: dist/wickwood.html und dist/wickwood.pure.html
```

## Was das Gate prüft (`run.js`)

Anker ist die eingefrorene `Wickwood_V0.3.4/wickwood_v0.3.4.html`.

| Prüfung | Soll |
|---|---|
| eingefrorene Versionen (`tools/check-frozen.js`) | V0.3.2 bis V0.3.4, HTML und ZIP, unverändert |
| Build | läuft fehlerfrei, zweimal gebaut Byte für Byte gleich |
| Build ohne Hook (`dist/wickwood.pure.html`) | bis Schritt 4 gleich V0.3.4 in der Normalform von `tools/normalize.js` (Einstellung `PURE_CHECK` in `run.js`: `ws` = nur Leerraum und Schreibweise anders, `alpha` = nur Variablennamen anders). Seit Schritt 5 bündelt esbuild ES-Module (`PURE_CHECK = 'aus'`); den Nachweis tragen die Verhaltenstests darunter |
| Schichten (`tools/check-layers.js`) | Importe nur in die eigene oder eine tiefere Schicht, keine Kreise, Welt-Zufall (`rand`, `R`, `pick`) nur in `render/geometry.js`, `world/`, `owl/` |
| Formatierung (`tools/format.js --check`) | alle Quellen so, wie Prettier sie schreibt |
| ESLint (`tools/lint.js`, Regeln in `eslint.config.js`) | keine unbekannten Namen (`no-undef`), keine Verschattung (`no-shadow`), keine Nutzung vor der Deklaration, keine Zuweisung an Importe; Ausnahmen nur als begründeter Kommentar um die vier Fabriken |
| Welt ohne Browser (`tools/world-fingerprint.js`) | Zufallsfolge, Zahl der Zufallsaufrufe, Weltzahlen, Farb-Hash wie `golden/v0.3.4/world.json`; für `src/` (`--src`: esbuild bündelt die Weltmodule, Node führt sie mit einer WebGL-Attrappe aus) und für die eingefrorene V0.3.4 |
| t12 Welt-Hash, t3 Bewegung, t4 Interaktion, t11 Abnahme V0.3.4, t14 Bilder, t15 Layout | Ergebnis des Builds Byte für Byte gleich dem der Referenz im selben Lauf |
| dieselben Tests, Referenz gegen `golden/v0.3.4/` | gleich; sonst WARNUNG: Die Testumgebung hat sich geändert, z. B. durch ein Browser-Update |
| t1 Laden | 0 Konsolenfehler und -warnungen, Referenz und Build, jeweils mit und ohne Hook |
| t13 Test-Zugang | ohne Schalter kein `window.__ww` und keine Zeitmarken; mit Schalter alle 51 Namen, 7 Zeitmarken in Reihenfolge, Zufallsfolge wie die Sollwerte |
| t16 Exporte | nach dem Start ist kein exportierter Wert eines Moduls `undefined` (ein `init…()` vergessen oder zu spät) |

Ergebnisse und Protokolle jedes Laufs: `tests/out/ref/` und `tests/out/dist/` (nicht im Git).

## Aufbau

| Pfad | Inhalt |
|---|---|
| `run.js` | das Gate |
| `lib.js` | Browser starten, Seite öffnen, Testschalter setzen, Uhr anhalten |
| `ref-instrument.js` | macht aus einer eingefrorenen Einzeldatei die Referenz mit Test-Zugang (gleiche sechs Textstellen wie `audit/tests/instrument.js`) |
| `browser/t1 … t12` | Kopien aus `audit/tests/`, nur `require('../lib')` angepasst; t3, t4, t11 halten zusätzlich die Uhr an |
| `browser/t13_hook.js` | neu: prüft den eingebauten Test-Zugang |
| `browser/t14_images.js` | neu: Bildvergleich an acht festen Kamerapositionen, siehe unten |
| `browser/t15_layout.js` | neu: Lage, Größe und berechneter Stil jedes HTML-Elements (Handy und Rechner, vor und nach dem Start), bei angehaltener Uhr |
| `browser/t16_exports.js` | neu: baut eine Prüffassung, die jedes Modul als Namensraum importiert, startet das Spiel und prüft alle Exporte |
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

## Bildvergleich (t14)

`browser/t14_images.js` beweist, dass ein Umbau (ES-Module, umformatierte Shader) genau dasselbe Bild zeichnet.
Acht feste Ansichten: Dorf bei Nacht mit Laternenlicht des Nachtwächters, alter Baum, Fluss mit Wassermühle und Rad,
Ruinen, Mondsee mit Mond und Sternen, Außenwelt mit Ackerland und Waldrand, Eule nah im Nest, Figuren (Fuchs, Hühner,
Mäuse, Nachtwächter) nach 26 s lebendiger Welt.

- Die Uhr ist angehalten. Für jede Ansicht setzt der Test Eule, Kamera, Flügel und Spielzeit über `window.__ww` und lässt
  dann genau einen echten Frame des Spiels laufen (`frame()` mit `dt = 0`: Kamera, Welt, Wasser, Mühlrad,
  Glühwürmchen, Rauch, Figuren, Eule). Noch im selben Frame liest `gl.readPixels` die Leinwand. HUD und DOM zählen nicht.
- Fest eingestellt: 960 × 540 Pixel, DPR 1, Qualität Auto, Skalierung 1, keine adaptive Auflösung, kein Ton.
- Ergebnis `res_images.json`: je Ansicht ein FNV-1a-Hash über die RGBA-Bytes (Zeilen von oben nach unten), Größe,
  Zeichenaufrufe, Dreiecke, Zahl der Farben. Dazu `img_<name>.png` zum Ansehen; der Himmel ist dort einfarbig, weil der
  Himmelsverlauf im Spiel aus CSS hinter der durchsichtigen Leinwand kommt.
- Der Test scheitert bei Konsolenfehlern oder -warnungen, GL-Fehlern, leeren oder doppelten Bildern.
- Dauer: etwa 3 s je Ziel (Referenz und Build zusammen rund 7 s).
- Wiederholbar: dreimal Referenz und dreimal Build ergaben sechsmal dieselben Bytes, auch bei vier gleichzeitigen Läufen.
- Empfindlich: Eine Farbe um eine Stufe verändert (Mond `e5e9d8` → `e5e9d9`) ändert genau die zwei Ansichten mit Mond;
  der Nebelfaktor im Fragment-Shader von `.0060` auf `.0061` ändert alle acht.

Die Hashes hängen von Grafikkarte, Treiber und Browser ab. Deshalb vergleicht das Gate wie bei den anderen Tests das
Ergebnis des Builds mit dem der Referenz im selben Lauf. `golden/v0.3.4/images.json` ist nur ein Gegencheck: Weicht die
Referenz davon ab, hat sich die Testumgebung geändert (andere GPU, Treiber- oder Browser-Update), nicht das Spiel.

Einzeln starten (schreibt in den aktuellen Ordner, daher unter `tests/out/`):

```
mkdir -p tests/out/t14 && cd tests/out/t14 && WW_INST=../../../dist/wickwood.html node ../../browser/t14_images.js
```
