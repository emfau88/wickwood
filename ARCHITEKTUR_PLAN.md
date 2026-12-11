# Wickwood – Architekturplan für das Fundament (V0.3.4-src)

Stand: 11.12.2026 · Grundlage: `Wickwood_V0.3.4/wickwood_v0.3.4.html` (115.095 Bytes, SHA-256 `8a8112e5…4fd9275f`, Tag `v0.3.4`).
Alle Zeilenangaben (Z.) beziehen sich auf genau diese Datei.
Dies ist ein Plan. Am Spiel, an den Tests und am Repository wurde nichts geändert.

## Kurzfassung

- **Was sich ändert:** Der Quelltext liegt heute in einer Datei mit 979 Zeilen, von denen einzelne über 4.000 Zeichen lang sind. Er wird in rund 40 kleine Dateien zerlegt, die Shader werden eigene `.glsl`-Dateien. Ein Build-Befehl setzt daraus wieder genau eine HTML-Datei plus ZIP zusammen.
- **Was für dich als Spieler gleich bleibt:** alles. Dieselbe Welt, derselbe Flug, derselbe Spielstand, dieselbe Bildrate, eine Offline-Datei ohne Internet und ohne Engine.
- **Wie das bewiesen wird:** Der erste Schritt liefert eine Datei, die Byte für Byte mit V0.3.4 übereinstimmt. Das habe ich bereits ausprobiert, die Prüfsumme ist identisch. Jeder weitere Schritt muss dieselbe Welt (Hash), dieselbe Zufallsfolge und dieselben Bewegungsspuren liefern.
- **Dauer:** 9 Schritte, zusammen geschätzt 27 bis 40 Stunden konzentrierte Arbeit, also 4 bis 6 Arbeitssitzungen. Das Audit nannte „eine Sitzung“; mit Einzelnachweis pro Schritt halte ich das für zu knapp. Am Ende steht dein Handy-Test.
- **Hauptrisiken:** Die Welt entsteht aus einer festen Zufallsfolge, und schon ein verschobener Aufruf verändert sie. Dazu kommen Namens- und Reihenfolgefallen beim Zerlegen. Gegen beides gibt es Prüfungen, die in unter einer Sekunde laufen.
- **Von dir brauche ich 4 Entscheidungen** (Abschnitt 10), jeweils mit meiner Empfehlung.

## Fortschritt

Entscheidungen vom 11.12.2026: alle vier Empfehlungen aus Abschnitt 10 angenommen. Gearbeitet wird auf dem Zweig `fundament`.

| Schritt | Stand | Ergebnis |
|---|---|---|
| 0 Messlatte | erledigt | `tools/frozen.json` + `check-frozen.js` (6 Dateien). Hash-Skript `audit/tests/t12_hash.js` ergibt `7269840d` / `9b082672`. `tools/world-fingerprint.js` prüft ohne Browser in 0,6 s Zufallsfolge, Weltzahlen und Farb-Hash. t3, t4, t11 und t12 zweimal gelaufen: Byte für Byte gleich, und gleich den Messdaten aus dem V0.3.4-Testbericht. Damit ist auch `res_interact.json` (offene Frage aus 1.8) vollständig wiederholbar. Sollwerte in `tests/golden/v0.3.4/` |
| 1 Mechanischer Schnitt | erledigt | `src/index.html`, `src/styles.css`, 21 Teile in `src/js/`, 2 Shader in `src/render/shaders/`. `node tools/build.js --expect Wickwood_V0.3.4/wickwood_v0.3.4.html` meldet BYTE-IDENTISCH. Der Build bricht ab bei geändertem Byte (mit `--expect`), CR-Zeilenenden, BOM, fremden Dateien und Shadern mit Backtick; alle vier Fälle ausprobiert |
| 2 Test-Hook und `npm test` | erledigt | Test-Zugang als Teil `src/js/19b_testhook.js` hinter `window.__WW_TEST__`, mit denselben 51 Namen wie bisher, dazu `hookVersion`, `version`, `rng`. Der Build erzeugt die Auslieferung `dist/wickwood.html` (Hook ruht, +1.840 Bytes) und `dist/wickwood.pure.html` (ohne Hook, Byte für Byte V0.3.4). `tests/` mit Gate `run.js`: 17 Prüfungen, etwa 75 s, dreimal grün mit identischen Ergebnissen. Gegenproben rot: Wendegeschwindigkeit 1,48 → 1,49 (Byte-Vergleich und t4), fehlender Hook-Name (t13), zusätzlicher Zufallsaufruf bei den Glühwürmchen (Welttest), harmloses `+ 0` (nur Byte-Vergleich) |
| 3 Werkzeuge und Formatierung | erledigt | esbuild, Prettier, ESLint mit exakten Versionen (`npm ci`). `tools/format.js` formatiert die 22 Teile gemeinsam und teilt sie wieder; 3.933 statt 979 Zeilen. Beweis mit `tools/normalize.js`: Build ohne Hook in Normalform gleich V0.3.4 (Markup, CSS, JS). Neuer Test t15: Lage und Stil aller HTML-Elemente gleich (Gegenprobe 1 px Schrift erkannt). Gate grün, 20 Prüfungen |
| 4 Namensfallen | erledigt | 23 Umbenennungen mit 114 Ersetzungen, scope-genau über den Parser statt Textsuche: die 8 Fallen aus 1.7 (`inside`→`hollow`, `walk`→`walkAmount`, `look`→`lookAhead`, `h`→`house`/`hex`, `T`→`tops`, `u`→`bu`/`gx`, `render`→`renderLiving`, `key`→`bin`) und 8 kleinere Verschattungen in Kollision und `Living`. ESLint scharf (`no-undef`, `no-shadow` mit `hoist: all`, `no-use-before-define`), 0 Fehler; die 36 bewussten Fabrik-Fälle stehen als begründete Ausnahme um die vier Fabriken. Beweis: gleich bis auf Variablennamen (Normalform `alpha`, Gegenproben erkannt). Gate grün, 21 Prüfungen |
| 5 Echte Module | erledigt | 30 ES-Module in 7 Schichten statt 22 Teilen einer Funktion; esbuild bündelt sie (`tools/build.js`). Jede der 97 Anweisungen der alten Funktion ist per Skript aus der Geltungsbereichs-Analyse in ihr Modul gewandert; Funktionskörper unverändert. Was beim Laden etwas tut, steht in 12 `init…()`-Funktionen, die `main()` in der alten Reihenfolge aufruft. Neue Prüfungen: `tools/check-layers.js` (Importe nur nach unten, keine Kreise, Welt-Zufall nur in den Fabriken), Welttest direkt aus `src/` (`world-fingerprint.js --src`), t16 (kein Export nach dem Start `undefined`, 137 Exporte). Gegenproben je erkannt. Beweis: alle Verhaltenstests Build = Referenz Byte für Byte (Welt-Hash, Bewegung, Interaktion, Abnahme, 8 Bilder pixelgleich, Layout). Gate grün, 24 Prüfungen, 88 s |
| 6 Shader und Programme | erledigt | Beide Shader umbrochen, eingerückt, kommentiert; die festen Koordinaten nennen ihre Quelle (7 Laternen, davon 6 mit Lichtkreis; 9 Häuser, davon 8 mit Schatten). `grade()` als `lib/grade.glsl` per `#include`, damit ein späterer Post-Pass es mitnutzen kann. `tools/glsl.js`: `#include` (Kreise, fehlende Dateien, `#version` im Teil brechen ab), Kommentare und Einrückung raus, Selbstkontrolle der Token. `createProgram(vertex, fragment, uniformNamen)` in `render/program.js`. Beweis: Token-Folge gleich V0.3.4 (Vertex 168, Fragment 1471 Token; Gegenprobe eine Zahl geändert erkannt), 8 Ansichten pixelgleich (t14), Gate grün, 24 Prüfungen. Leistung misst Schritt 8 im Wechsel mit V0.3.4 |
| 7a Palette und Stammform | erledigt | `PALETTE` in `core/config.js`: alle 102 verschiedenen Farbwerte (112 Stellen) aus Welt, Eule, Effekten und `Living`, benannt nach Bereichen; Zufallslisten (Wände, Dächer, Sterne) unverändert in Reihenfolge. Stammform als `CONFIG.tree` (Ringhöhe 2,05, Verjüngung 0,047, Neigung 0,12/0,09, Radien 3,5/4,8) an allen 7 Stellen in Welt, Kollision und Nestanflug. Beweis: Welttest (Zufall, Zahlen, Farb- und Geometrie-Hash) gleich; Gegenprobe zwei Wandfarben vertauscht: Farb-Hash weicht ab |
| 7b Inhalte als Daten | erledigt | `content/`: Orte, Häuser (Zufallsreihenfolge), Laternen, Wege, Bewohner mit Routen, Hühnerhof, Gegenstände (mit Besitzer), 59 Spielertexte mit Platzhaltern (`fill()` in `core/text.js`). Landeplatz- und Flächennamen bleiben, weil sie Schlüssel der Landeregeln sind (Entscheidung 5). Neuer Test t17: HUD-Inhalt nach 57 Aktionen, Build = Referenz = Sollwert; Gegenprobe ein Leerzeichen in „Krallen frei“ erkannt. Gate grün, 26 Prüfungen |
| 8 Abschluss | erledigt | Version nur noch in `package.json` (`0.3.4-src`), der Build setzt sie an 3 Stellen ein. Das Gate prüft eine Gate-Kopie mit dem Versionstext der Referenz und weist nach, dass sie sich von der Auslieferung nur dort unterscheidet. `npm run release`: `Wickwood_V0.3.4-src/wickwood_v0.3.4-src.html` (150.494 B) und ZIP (42.099 B), eingefroren. Gate grün, 27 Prüfungen. Leistung im Wechsel (3 Läufe je Ziel): 60 FPS, JS p95 2,6 ms bei beiden. Handybilder: nur der Schriftzug weicht ab. Testbericht `Wickwood_V0.3.4-src/TESTBERICHT.md`. Offen: Handy-Vergleich durch dich |

Abweichung in Schritt 4: Der Nachweis „minifizierte Ausgabe identisch“ trägt nicht, weil esbuild die Kurznamen nach der Zeichenhäufigkeit im Quelltext wählt; jede Umbenennung verschiebt sie. Stattdessen vergleicht `tools/normalize.js --alpha` nach kanonischer Umbenennung aller Variablen. Das ist strenger: Es erkennt auch eine Stelle, die nach dem Umbenennen versehentlich auf eine andere Variable zeigt.

Abweichungen in Schritt 5: Ein Commit statt neun Teilschritte (5.1–5.9), weil ein Skript alle Module in einem Durchgang erzeugt hat; Zwischenstände hätten keinen eigenen Prüfwert gehabt. `draw()` mit den Zählwerten (`metrics`) liegt in `render/draw.js` statt in `view/`, damit `living/` nicht nach oben greift. `reset()` (Heimkehr) liegt in `sim/flight.js`, sonst entstünde ein Kreis `state` ↔ `notify`. `hoot()` bleibt in `ui/audio.js` (ui → living ist erlaubt). `Living` zeichnet sich weiter selbst und schreibt HUD-Texte; das trennt erst 7d.

Abweichungen vom Plan in Schritt 2:
- Die Zeitmarken stehen als Platzhalter `/*@MARK …*/` im Quelltext. Ich habe die Teile dafür nicht an fünf Stellen zerschnitten. Der Nachweis bleibt derselbe: Ohne Hook und Marken ist der Build Byte für Byte V0.3.4.
- t4 war entgegen dem Befund aus Schritt 0 nicht vollständig wiederholbar. Die Greif-Werte an Fuchs und Maus hingen davon ab, wie viele Echtzeit-Frames zwischen Laden und Teststart liefen. t3, t4 und t11 halten deshalb jetzt die Browser-Uhr an (Playwright-Clock). Danach war t4 sechsmal gleich; t3 und t11 blieben unverändert. Das ist die „Testuhr“ aus Abschnitt 4.1, nur ohne Eingriff ins Spiel.

Befund aus Schritt 0: Der Geometrie-Hash hängt von der JavaScript-Engine ab. Identischer Code ergibt in Chromium 148 `7269840d`, unter Node 22 `5948ee46`. Zufall, Zahlen und Farb-Hash sind gleich. Deshalb gilt `7269840d` nur im Browser, und der Node-Test vergleicht seinen eigenen Wert nur bei gleicher V8-Version (Einzelheiten in `tests/golden/v0.3.4/README.md`).

---

## 1. Ausgangslage: was wirklich in der Datei steht

Ich habe die Datei vollständig gelesen und mit Skripten vermessen. Die Namensauflösung lief über einen Parser, also nicht über Textsuche. Verschattete Namen sind deshalb korrekt zugeordnet.

### 1.1 Aufbau

Die Datei besteht aus 7.651 Bytes HTML und CSS und 107.444 Bytes JavaScript in einer einzigen Funktion (IIFE, Z. 11–978).

| Nr. | Abschnitt | Zeilen | Bytes | längste Zeile |
|---|---|---|---|---|
| 00 | Start: Canvas, WebGL-Kontext | 11–17 | 488 | 173 |
| 01 | CONFIG | 19–30 | 1.397 | 227 |
| 02 | Mathematik, Welt-Zufall | 32–40 | 2.429 | 1.036 |
| 03 | Renderer: Shader, Programm, `Mesh` | 42–82 | 5.269 | 617 |
| 04 | Grundformen: `box`, `ell`, `tube`, `topTris`, `topAt` | 84–120 | 3.859 | 527 |
| 05 | Weltfabrik `createWorld` | 122–431 | 25.961 | 416 |
| 06 | Eulenfabrik `createOwl` | 433–486 | 5.026 | 593 |
| 07 | Szene: Chunks, Kollisionsraster, Glühwürmchen, Rauch | 488–505 | 2.036 | 659 |
| 08 | Laufzeit-Zustand, `toast`, `reset` | 507–521 | 1.996 | 540 |
| 09 | Kollision | 523–570 | 7.222 | 455 |
| 10 | Flugsteuerung | 573–653 | 11.107 | 950 |
| 11 | Audio | 655–701 | 2.531 | 246 |
| 12 | Eingabe | 703–754 | 4.334 | 410 |
| 13 | Rendergröße | 756–758 | 519 | 314 |
| 14 | Kamera | 760–775 | 2.882 | 414 |
| 15 | Zeichnen: Welt und Eule | 778–824 | 4.671 | 305 |
| 16 | HUD | 826–847 | 2.045 | 441 |
| 17 | Diagnose, adaptive Auflösung | 849–865 | 1.089 | 228 |
| 18 | Frame-Ablauf | 867–892 | 1.484 | 409 |
| 19 | Lebendige Welt (`Living`) | 893–969 | 19.953 | 1.529 |
| 20 | Start-Ende: `bindInput()`, `window.__wickwood`, erste Frame-Anforderung | 971–977 | 1.146 | 769 |

Die längste Zeile der ganzen Datei (4.113 Zeichen) ist das CSS in Z. 5.
Die beiden großen Brocken sind die Weltfabrik (26 KB) und `Living` (20 KB in 77 Zeilen, davon 32 Zeilen über 200 Zeichen).

### 1.2 Was das Zerlegen leichter macht als befürchtet

- **141 Namen** liegen auf der obersten Ebene. Nur **einer** wird nach der Deklaration neu zugewiesen: `seed` (Z. 35), und zwar nur im eigenen Abschnitt. Das ist wichtig, weil ein Modul importierte Namen nicht neu zuweisen darf.
- Es gibt nur **5 Vorwärtsbezüge** zwischen Abschnitten: viermal auf `Living` (aus 11, 12, 15, 18) und einmal auf `resize` (12 → 13). Alle stehen in Funktionen, die erst später laufen. Beim Laden selbst greift nichts auf einen noch nicht angelegten Namen zu.
- Die Weltfabrik läuft **ohne Browser**: In Node mit einem GL-Attrappenobjekt brauchen die Abschnitte 01–07 etwa 0,6 Sekunden. Die Zahlen stimmen mit dem Testbericht überein:
  - 610.425 + 15.150 + 1.980 = 627.555 Eckpunkte (Welt, Deko, Wasser) in 196, 42 und 24 Chunks
  - mit Himmel (13.392) 213.649 Dreiecke
  - 1.073 Hindernisse, 29 Landeplätze, 11 Häuser
  - Farb-Hash `9b082672`, in Node nachgerechnet (FNV-1a über die 32-Bit-Wörter der Farbwerte in Chunk-Reihenfolge)
- **Byte-identisches Zerlegen funktioniert.** Ich habe die Datei probeweise in ein HTML-Gerüst, eine CSS-Datei, 21 JavaScript-Teile und 2 Shader-Dateien geschnitten und wieder zusammengefügt. Die SHA-256 ist dieselbe wie bei V0.3.4.

### 1.3 Der Welt-Zufall

Die Welt hängt an einer einzigen Zufallsfolge (`seed`, `rand`, `R`, `pick`, Z. 35–36). Verbraucher sind:

| Verbraucher | Stelle | Aufrufe von `rand()` | `seed` danach |
|---|---|---|---|
| `createWorld` (72 Aufrufstellen, dazu `ell` mit Rauheit) | Z. 124–429 | 229.482 | 55267312 |
| `createOwl` (raue Ellipsoide, Rückenfedern) | Z. 438–442, 445 | 966 | 3170615222 |
| `createEffects` (45 Glühwürmchen) | Z. 499 | 180 | 1588269626 |

Diese drei Zahlen sind ein **Zufalls-Fingerabdruck**: Stimmt `seed` nach jeder der drei Phasen, wurde kein Aufruf verschoben, ergänzt oder entfernt.

Zwei Folgen daraus:
- Die Eule und die Glühwürmchen ziehen aus derselben Folge wie die Welt, aber **nach** ihr. Ein neues Eulenmodell (V0.3.5) verändert also nicht die Welt, wohl aber die Positionen der Glühwürmchen.
- `Living` hat eine eigene Folge (Z. 914) und berührt die Welt nicht. Der Ton nutzt `Math.random()` (Z. 664), das ist unkritisch.

### 1.4 Was beim Laden passiert (Reihenfolge ist Pflicht)

Auf der obersten Ebene stehen 48 Anweisungen, die sofort ausgeführt werden. In dieser Reihenfolge:

1. WebGL-Kontext holen; ohne WebGL 2 bricht das Skript mit `return` ab (Z. 13–17)
2. Shader übersetzen, Programm binden, Uniform-Tabelle `u` füllen (Z. 61–73)
3. `createWorld()` (Z. 430); lädt dabei schon das Mühlrad in die GPU (Z. 283)
4. `createOwl()` (Z. 486); lädt Füße und Flügel in die GPU (Z. 444, 482)
5. Chunks bauen und hochladen, Kollisionsraster füllen (Z. 491–493)
6. `createEffects()` (Z. 505)
7. Zustand anlegen; `flight.pos` braucht `home` aus der Welt (Z. 509–516)
8. Höhenraster mit 147 × 147 Werten vorberechnen (Z. 527–528)
9. `AudioSystem` anlegen (Z. 657)
10. `Living` anlegen: 15 Modelle hochladen, 21 Figuren und 5 Gegenstände setzen (braucht die fertige Kollision), Spielstand aus `localStorage` laden (Z. 939)
11. Eingabe binden, Größe setzen, `window.__wickwood` anlegen, ersten Frame anfordern (Z. 971–977)

### 1.5 Wer greift auf wessen Zustand zu

| Zustand | angelegt in | geschrieben von | gelesen von |
|---|---|---|---|
| `CONFIG` (eingefroren) | 01 | niemand | 14 Abschnitten |
| Weltdaten (`coll`, `perches`, `h`, `river`, `lake`, `tx/ty/tz`, `nestFloor`, `home` …) | 05 | nach dem Laden niemand | 07, 08, 09, 10, 14, 15, 16, 19, 20 |
| `flight` | 08 | 10 (19 Felder), 08 (`reset`), 09 (`slide` setzt `pos`) | 09, 11, 14, 15, 16, 17, 18, 19 (31-mal), 20 |
| `camera` | 08 | 14, 12 (Wischen, Ansicht), 08 (`reset`) | 15, 19, 20 |
| `input` | 08 | 12 | 10, 15, 16, 18 |
| `runtime` | 08 | 18, 12 (`active`) | 10, 11, 15, 16, 17, 19 |
| `graphics` | 08 | 12, 17 | 13, 15, 19 |
| `anim` | 08 | 18, 19 (`attackUntil`), 08 | 14, 15 |
| `gl`, `u`, `draw` | 00, 03, 15 | – | 15 und 19 (`Living` zeichnet selbst) |
| HUD-Element `#hint` | HTML | 16 **und** 19 | – |

Stärkste Verflechtungen, gezählt als Namensbezüge: Die Flugsteuerung greift 211-mal auf Abschnitt 08 zu (Zustand, `toast`, `forward`, `key`). `Living` nutzt Mathematik (147), Abschnitt 08 (54), Kollision (14), Zeichnen (13) und Weltdaten (12) und schreibt direkt in vier HUD-Elemente.

### 1.6 Doppelt gepflegte Daten

Im Fundament werden sie nur dokumentiert, nicht geändert, weil jede Korrektur sichtbar wäre.

- **Laternenlicht:** Die Laternen stehen in Z. 264 (7 Stück), ihre Lichtkreise fest im Shader (Z. 53, 6 Stück). Die Laterne bei (−20, 20) hat keinen Lichtkreis.
- **Hausschatten:** Z. 55 kennt 8 der 9 Dorfhäuser aus Z. 257; das Haus bei (19, −27) und die Mühle fehlen.
- **Stammform des alten Baums** (2,05 · 0,047 · 0,12 · 0,09 · 3,5 · 4,8): Z. 312, 427, 547, 552, 643.
- **Nestplattform** (Radius 2,42): Z. 326 und 537.
- **Flussbreite:** 3,6 beim Zeichnen (Z. 156, 408), 3,65 bei der Physik (Z. 143, 535).
- **Höhenraster** (−218, 147, 3): Z. 527 neben `CONFIG.world` und Z. 404.
- **Mühlrad:** gezeichnet bei x = 26 (Z. 794), die Mühle steht bei x = 23 (Z. 273).

### 1.7 Fallen beim Zerlegen

1. **Verschattete Namen.** 45 innere Deklarationen tragen denselben Namen wie ein Name der obersten Ebene. Die meisten sind harmlos (lokale Variablen der Fabriken, die unter gleichem Namen zurückgegeben werden). Echte Fallen sind:

   | Name | oben | verschattet in |
   |---|---|---|
   | `inside` | Funktion (Z. 550) | `updateCamera` (Z. 765) |
   | `walk` | Funktion (Z. 577) | `renderOwl` (Z. 809) |
   | `look` | Matrixfunktion (Z. 40) | `move` (Z. 613) |
   | `h` | Geländehöhe (Z. 129) | Schleife in `renderWorld` (Z. 799), Parameter von `C` (Z. 36) |
   | `T` | Verschiebematrix (Z. 40) | `topAt` (Z. 92) |
   | `u` | Uniform-Tabelle (Z. 68) | `topAt` (Z. 92), `terrainHeight` (Z. 530) |
   | `render` | Frame-Funktion (Z. 869) | `Living` (Z. 963) |
   | `key` | Tastenabfrage (Z. 518) | `createOwl` (Z. 444) |

   Heute ist keine davon ein Fehler. Wer aber später in `updateCamera` die Funktion `inside()` aufruft, bekommt einen Laufzeitfehler, der nur in diesem Codepfad auftritt.
2. **Hochgezogene Funktionen.** `mixColor` wird in Z. 148 benutzt und erst in Z. 152 deklariert. Das geht nur, solange es eine `function`-Deklaration in derselben Funktion bleibt.
3. **`return` auf oberster Ebene** (Z. 14–17) ist in einem Modul nicht erlaubt.
4. **Deutsche Anzeigenamen sind zugleich Logik-Schlüssel.** Die Landeregel fragt `s.name==='Fels'||…'Ruinenpfeiler'||…'Mondinsel'` (Z. 586) und `'Dach'`, `'Ast'` (Z. 589); die Fußstellung vergleicht mit `flight.walkSurface` (Z. 813). Wer einen dieser Texte umformuliert, ändert das Landeverhalten. Die Namen stehen auch in `res_move.json`.
5. **GPU-Uploads in den Fabriken** (Z. 283, 444, 482): Welt und Eule lassen sich nicht ohne GL-Objekt erzeugen, eine Attrappe genügt aber.
6. **HTML-Leerraum ist sichtbar:** Zwischen den drei kleinen Knöpfen in Z. 10 stehen absichtlich Leerzeichen. Ein Formatierer würde das Layout verändern.
7. **Das CSS besteht aus drei Schichten** (Z. 5, 7, 9), spätere Regeln überschreiben frühere. Die Reihenfolge muss bleiben.
8. Kleinigkeiten: `ui.callUntil` wird geschrieben, aber nie gelesen (Z. 685). `V` und das äußere `surface` sind unbenutzt; `surface` wird nur über den Test-Hook offengelegt.

### 1.8 Lücken in der heutigen Absicherung

- Das Skript, das den Geometrie-Hash `7269840d` berechnet, liegt **nicht im Repository**. Den Farb-Hash konnte ich nachrechnen, den Geometrie-Hash mit der naheliegenden Feldauswahl (Position, Normale, Kennung) nicht. Schritt 0 muss das Skript zurückholen.
- `instrument.js` hängt an 6 exakten Textstellen. Schon eine Umformatierung bricht es.
- Ob `res_interact.json` (t4) bei zwei Läufen Byte für Byte gleich ist, weiß ich nicht. Zwischen Laden und Teststart läuft `Living` in Echtzeit, das kann Positionen der Tiere verschieben. Auch das klärt Schritt 0.

---

## 2. Zielstruktur

### 2.1 Ordner und Dateien

```
wickwood/
├─ package.json             Befehle (build, test, release) und Entwicklungswerkzeuge mit exakter Version
├─ package-lock.json        hält die Werkzeugversionen fest
├─ .editorconfig            UTF-8, LF-Zeilenenden, 2 Leerzeichen
├─ .prettierrc              Formatierregeln
├─ eslint.config.js         nur Fehlerregeln: unbekannte Namen, Verschattung, Nutzung vor Deklaration
├─ src/
│  ├─ index.html            HTML-Gerüst mit HUD-Markup; Platzhalter für CSS, JS und Version
│  ├─ styles.css            das CSS, in unveränderter Regel-Reihenfolge
│  ├─ main.js               Start-Reihenfolge und Frame-Ablauf; die einzige Stelle, die Reihenfolgen festlegt
│  ├─ core/
│  │  ├─ config.js          CONFIG (Tuning), ab Schritt 7 auch die Palette
│  │  ├─ math.js            Vektoren, Matrizen, clamp, mix
│  │  ├─ rng.js             Welt-Zufall (seed, rand, R, pick); makeRng(seed) für alles Neue
│  │  └─ dom.js             $(id)
│  ├─ render/
│  │  ├─ gl.js              Canvas, WebGL-2-Kontext, resize
│  │  ├─ program.js         Shader übersetzen, Programm binden, Uniform-Tabelle
│  │  ├─ mesh.js            Mesh: Eckpunkte sammeln, in die GPU laden
│  │  ├─ geometry.js        box, ell, tube, topTris, topAt
│  │  └─ shaders/
│  │     ├─ world.vert.glsl
│  │     └─ world.frag.glsl      (V0.3.5: post.frag.glsl, shadow.*.glsl, common/*.glsl)
│  ├─ world/
│  │  ├─ index.js           createWorld(): Reihenfolge der Bauphasen, exportiert die Weltdaten
│  │  ├─ terrain.js         h, river, riverY, lake, surface
│  │  ├─ village.js         Haus, Laterne, Brunnen, Mühle, Brücke
│  │  ├─ oldtree.js         Stamm, Nest, Äste; die Stammform als benannte Konstanten
│  │  ├─ nature.js          Baum, Fels, Gras, Wälder, Außenwelt, See, Acker, Klippen
│  │  ├─ sky.js             Mond und Sterne
│  │  ├─ chunks.js          buildChunks, Kollisionsraster
│  │  └─ effects.js         Glühwürmchen, Rauch
│  ├─ owl/
│  │  └─ model.js           createOwl()
│  ├─ sim/
│  │  ├─ state.js           flight, camera, input, runtime, graphics, metrics, ui, anim; forward, key, angleDiff, reset
│  │  ├─ notify.js          toast()
│  │  ├─ collision.js       terrainHeight, walkSupport, solid, inside, block, slide …
│  │  ├─ flight.js          move, walk, autoLanding, landing, nestAssist, pathClear
│  │  └─ camera.js          updateCamera
│  ├─ living/
│  │  ├─ index.js           Fassade: update, interact, onCall, save, light, state
│  │  ├─ models.js          Fuchs, Maus, Mensch, Huhn, Gegenstände
│  │  ├─ agents.js          Verhalten der Figuren
│  │  ├─ items.js           Greifen, Ablegen, Nest
│  │  ├─ save.js            Spielstand wickwood.living.v1
│  │  ├─ render.js          Figuren und Gegenstände zeichnen, Laternenlicht
│  │  └─ hud.js             Hinweistexte der lebendigen Welt
│  ├─ view/
│  │  ├─ draw.js            draw(mesh, matrix)
│  │  ├─ scene.js           renderWorld: Chunks, Sichtkegel, Mühlrad, Glühwürmchen, Rauch
│  │  └─ owl.js             renderOwl        (V0.3.5: post.js, shadow.js)
│  ├─ ui/
│  │  ├─ input.js           Tastatur, Touch, Knöpfe
│  │  ├─ hud.js             Ort, Zustand, Tempo, Hinweise
│  │  ├─ audio.js           Rauschen, Ruf
│  │  └─ diagnostics.js     F2-Anzeige, adaptive Auflösung
│  ├─ content/              nur Daten, kein Code
│  │  ├─ locations.js       Ortsnamen und Koordinaten
│  │  ├─ village.js         Häuserliste, Laternen, Wege
│  │  ├─ residents.js       Figuren und ihre Routen
│  │  ├─ items.js           Gegenstände
│  │  └─ texts.de.js        alle deutschen Texte für Spieler
│  └─ debug/
│     └─ testhook.js        window.__ww, nur mit gesetztem Testschalter
├─ tools/
│  ├─ build.js              src → dist/wickwood.html
│  ├─ glsl.js               Shader einbinden: #include auflösen, Kommentare entfernen
│  ├─ zip.js                ZIP schreiben, ohne Abhängigkeit
│  ├─ release.js            dist → Wickwood_Vx.y.z/ plus ZIP plus Prüfsumme
│  ├─ check-layers.js       prüft die erlaubte Import-Richtung
│  └─ frozen.json           SHA-256 der eingefrorenen Versionen
├─ tests/
│  ├─ fast/                 ohne Browser: Zufalls-Fingerabdruck, Weltzahlen, Farb-Hash, Build-Prüfungen
│  ├─ browser/              Playwright: t1 … t11, aus audit/tests übernommen
│  ├─ golden/v0.3.4/        Referenzergebnisse
│  ├─ lib.js                Browser starten, Testschalter setzen
│  └─ run.js                führt das Regressions-Gate aus
├─ dist/                    Build-Ausgabe, nicht im Git
├─ Wickwood_V0.3.2/ … Wickwood_V0.3.4/    eingefrorene Versionen, unverändert
└─ audit/, experimente/, ROADMAP.md, README.md, index.html, .github/
```

`audit/tests/` bleibt eingefroren liegen. Die Testberichte verweisen darauf, und `instrument.js` wird weiter gebraucht, um die alten Einzeldateien als Vergleich zu starten. Gepflegt wird ab dann nur `tests/`.

### 2.2 Schichten

Ein Modul darf nur aus derselben oder einer tieferen Schicht importieren. `tools/check-layers.js` liest dazu die `import`-Zeilen aller Dateien und läuft in `npm test` mit.

| Schicht | Ordner | Aufgabe | Regel |
|---|---|---|---|
| 0 | `core/` | Konfiguration, Mathematik, Zufall | importiert nichts |
| 1 | `render/` | WebGL-Grundlage, Mesh, Grundformen, Shader | kennt keinen Spielzustand |
| 2 | `world/`, `owl/` | Fabriken: erzeugen Geometrie und Weltdaten | lesen keinen Spielzustand; nur sie und `geometry.js` dürfen den Welt-Zufall benutzen |
| 3 | `sim/` | Zustand, Kollision, Flug, Kamera | zeichnet nicht und fasst das HUD nicht an (Ausnahme: `notify.js` für `toast`) |
| 4 | `living/` (V0.4: `night/`) | Figuren, Gegenstände, Spielstand | – |
| 5 | `view/`, `ui/` | Zeichnen, HUD, Eingabe, Ton | liest Zustand; `input.js` schreibt `input` und die Kamera-Drehung |
| 6 | `main.js`, `debug/` | Start und Frame-Ablauf, Test-Hook | darf alles importieren |
| – | `content/` | Daten | importiert nichts; nutzbar ab Schicht 2 |

Heutige Verstöße und was aus ihnen wird:
- `renderWorld` ruft `Living.light()` (Z. 788). Künftig bekommt `renderWorld` das Laternenlicht als Parameter aus dem Frame-Ablauf. Das ist die einzige geänderte Signatur im Fundament.
- `hoot()` (Z. 701) verbindet Ton und `Living`. Es wandert in den Frame- und Aktionsteil von `main.js`.
- `Living` zeichnet selbst und schreibt ins HUD. Diese Teile kommen in `living/render.js` und `living/hud.js`. Sie sind Dateien der Schicht 5, die im Ordner `living/` liegen; `check-layers.js` führt sie so. `main.js` ruft sie direkt auf. Das Objekt `Living` mit allen acht Funktionen, das die Tests erwarten, setzt der Test-Hook zusammen.
- Dass `#hint` von zwei Stellen beschrieben wird, bleibt im Fundament so. Eine gemeinsame HUD-Quelle ist ein Thema für V0.4.

### 2.3 Wem der gemeinsame Zustand gehört

Der Zustand bleibt, was er ist: wenige einfache Objekte, die es je einmal gibt. Die Laufzeit-Objekte (`flight`, `camera`, `input`, `runtime`, `graphics`, `metrics`, `ui`, `anim`) sind alle in `sim/state.js` deklariert. Module importieren sie direkt. Ein Durchreichen als Parameter würde jede der langen Zeilen berühren und ist für das Fundament zu riskant.

| Zustand | Besitzer (wer schreibt) | Weitergabe |
|---|---|---|
| `CONFIG`, Palette | `core/config.js` | eingefroren, nur lesen |
| Welt-Zufall | `core/rng.js` | Import nur in `render/geometry.js`, `world/`, `owl/` |
| Weltdaten | `world/index.js` | `initWorld()` füllt sie einmal, danach nur lesen |
| `flight` | `sim/flight.js` | andere lesen; bekannte Ausnahmen `reset` und `slide` bleiben vorerst |
| `camera` | `sim/camera.js` | `ui/input.js` schreibt Drehung, Neigung und Ansicht |
| `input` | `ui/input.js` | andere lesen |
| `runtime`, `metrics` | `main.js` | `active` setzt der Start-Knopf |
| Figuren, Gegenstände, „in den Krallen“ | `living/` | privat; nach außen nur `Living.state` (Kopie) |
| Spielstand | `living/save.js` | Schlüssel `wickwood.living.v1`, Format 1, unverändert |

Zwei feste Regeln für alle Module:

1. **Kein Modul tut beim Laden etwas.** Kein GL-Aufruf, kein Zufall, kein DOM-Zugriff, kein `localStorage`. Jedes Modul bietet eine `init…()`-Funktion. `main.js` ruft sie in der Reihenfolge aus Abschnitt 1.4 auf. Damit steht die Zufallsreihenfolge an genau einer Stelle und hängt nicht davon ab, in welcher Reihenfolge Dateien importiert werden.
2. **Daten, die erst beim Start entstehen** (Weltdaten, Chunks, Modelle), sind `export let` und werden nur im eigenen Modul gesetzt. So bleiben die Funktionskörper unverändert: `solid()` benutzt weiter `tx`, `tz` und `collisionGrid` unter denselben Namen.

### 2.4 Wo Neues hinkommt

| Vorhaben | Ort |
|---|---|
| V0.3.5 Post-Pass, Bloom, Vignette | `view/post.js`, `render/shaders/post.frag.glsl`; gemeinsame Shader-Teile in `shaders/common/` per `#include` |
| V0.3.5 Schatten | `view/shadow.js` (einmal beim Laden), eigene Shader |
| V0.3.5 Eule | `owl/model.js`; die Eule bekommt dann eine eigene Zufallsfolge |
| V0.3.5 Qualitätsstufen | Tabelle in `core/config.js` |
| V0.4 Nacht, Bewohner, Folgen | neuer Ordner `night/` (Schicht 4) mit `init`, `update(dt)`, optional `render`, `hud`, `save`; `main.js` trägt ihn an fester Stelle im Frame-Ablauf ein |
| V0.4 Inhalte | `content/residents.js`, `content/items.js`, `content/night01.js`, Texte in `content/texts.de.js` |
| V0.4 Spielstand mit Nachtzustand | Format 2 mit Übernahme von Format 1 in `living/save.js` |

Für alles Neue gilt: **nie den Welt-Zufall benutzen**, sondern `makeRng(eigenerSeed)`. Der Welt-Zufall ist ab dem Fundament eingefroren.

---

## 3. Build

### 3.1 Entscheidung

Ich empfehle **zwei Stufen**:

- **Schritte 1 und 2:** ein eigenes Node-Skript ohne jede Abhängigkeit, das die Teile in fester Reihenfolge aneinanderhängt. Nur so ist eine byte-identische Ausgabe möglich, und das ist der stärkste Beweis, dass beim Zerschneiden nichts verloren ging.
- **Ab Schritt 3:** **esbuild** als einziges Pflicht-Werkzeug für das Bündeln echter Module. `tools/build.js` bleibt der Rahmen für Gerüst, CSS, Shader, Version, Prüfsumme und ZIP. Nur die Stufe „JavaScript zusammenfügen“ wechselt.

Abwägung:

| | eigenes Skript für immer | esbuild (nur zur Entwicklung) |
|---|---|---|
| Installation | nichts außer Node | einmal `npm ci`; ein Paket ohne weitere JavaScript-Abhängigkeiten. Node und npm sind für Playwright ohnehin nötig |
| Wiederholbarkeit | trivial | exakte Version in `package.json` plus `package-lock.json` |
| Byte-stabile Ausgabe | ja | gleiche Version und gleiche Quellen ergeben dieselben Bytes. Ob Windows und Linux identisch ausgeben, prüfe ich in Schritt 5a (siehe 3.3) |
| Modulgrenzen | keine: alle 141 Namen bleiben in einem Topf, jede Datei erreicht alles | echte `import`/`export`; gleichnamige Modul-Namen (`render`, `safe`, `floor`, `light`) werden automatisch getrennt |
| Shader als Dateien | ja, über Platzhalter | ja, als Text-Import |
| Nutzen für die Nachweise | – | normalisiert Code. Damit lassen sich reine Formatierungen und reine Umbenennungen als „Ausgabe identisch“ beweisen |

Den Ausschlag gibt die Zeile „Modulgrenzen“. Das Audit nennt „alles in einer Closure“ als Hauptschwäche; ein reines Aneinanderhängen würde genau das behalten. Für V0.4 mit neuen Systemen brauchen wir Grenzen, die ein Werkzeug prüft.

Einen eigenen Modul-Bündler zu schreiben, lehne ich ab. Das wäre ein zweites Projekt mit eigenen Fehlern.

Zwei weitere Werkzeuge empfehle ich, beide nur zur Entwicklung:
- **Prettier** bricht die langen Zeilen um. Von Hand wäre das bei 62 Zeilen über 300 Zeichen fehleranfällig.
- **ESLint** mit drei Fehlerregeln (`no-undef`, `no-shadow`, `no-use-before-define`). Es fängt genau die Fallen aus 1.7 ab, auch in selten ausgeführten Zweigen, die kein Test erreicht. Nachteil: rund 100 indirekte Pakete. Wer das nicht will, kann ESLint weglassen; dann fehlt die statische Prüfung auf vergessene Importe.

### 3.2 Ablauf von `npm run build`

1. Prüfen: keine CR-Zeichen und kein BOM in `src/`.
2. JavaScript bündeln: Einstieg `src/main.js`, Format IIFE, kein Minify, `target: esnext` (keine Umschreibung der Syntax), `charset: utf8` (sonst werden die 71 Nicht-ASCII-Zeichen wie Umlaute und `✦` als `\u…` ausgegeben).
3. Shader: `.glsl` wird als Text importiert. `tools/glsl.js` löst `#include "…"` auf, entfernt Kommentare und Einrückung und lässt Zeilenumbrüche stehen. `#version 300 es` bleibt die erste Zeile.
4. Gerüst füllen: `src/index.html` bekommt CSS, Bündel und Versionsnummer. Die Version steht nur in `package.json`; heute steht sie an drei Stellen in der HTML-Datei (Z. 2 und zweimal in Z. 10).
5. Prüfen: Das Bündel enthält weder `</script` noch `<!--`.
6. Schreiben: `dist/wickwood.html` und `dist/build-info.json` (Bytes, SHA-256, Version, Werkzeugversionen). Kein Zeitstempel in der Ausgabe.

Die Ausgabe wird nicht minifiziert. Fehlermeldungen vom Handy bleiben so lesbar. Die Datei wird dadurch größer als heute; wie viel, habe ich nicht gemessen. Sollte die Ladezeit leiden, ist Whitespace-Minify ein eigener, geprüfter Schritt.

### 3.3 Byte-stabile Ausgabe

- Im Repository gilt bereits `* -text`, Dateien werden also nicht umkodiert. Dazu kommt `.editorconfig` mit LF.
- Der Build läuft in `npm test` zweimal; beide Ausgaben müssen identisch sein.
- In Schritt 5a, sobald esbuild bündelt, wird einmal auf Windows und einmal unter Linux (GitHub Actions) gebaut und die SHA-256 verglichen. Weicht sie ab, vermute ich Pfadkommentare im Bündel und stelle sie ab.
- Die Node-Version steht in `package.json` unter `engines`. Installiert ist 22.17; `tools/zip.js` braucht mindestens 22.2.
- Maßgeblich für eine Auslieferung ist ohnehin die **eingecheckte** Datei im Versionsordner. Ein Neubau dient nur der Kontrolle.

### 3.4 Release, ZIP und GitHub Pages

`npm run release`:
1. baut und führt das vollständige Gate aus
2. kopiert `dist/wickwood.html` nach `Wickwood_V<Version>/wickwood_v<version>.html`
3. schreibt `Wickwood_V<Version>.zip` mit genau dieser einen Datei, wie bisher. `tools/zip.js` braucht dafür etwa 60 Zeilen: feste Reihenfolge, fester Zeitstempel, CRC und Deflate aus Node
4. gibt Bytes und SHA-256 für den Testbericht aus
5. bricht ab, wenn der Versionsordner schon existiert. Alte Versionen können so nicht überschrieben werden

GitHub Pages bleibt, wie es ist: Der Workflow veröffentlicht das Repository-Wurzelverzeichnis. Die Spiel-Links zeigen weiter auf eingecheckte Versionsordner. In der Pipeline wird nichts gebaut, und `dist/` liegt nicht im Git. Die Startseite `index.html` wird beim Release wie bisher von Hand um den neuen Link ergänzt.

Optional und später: ein zweiter Workflow, der baut, die schnellen Tests ausführt und die SHA-256 mit der eingecheckten Datei vergleicht.

---

## 4. Test-Hook und `npm test`

### 4.1 Der Hook

Heute schneidet `instrument.js` an 6 Textstellen Code in die HTML-Datei. Künftig ist der Hook ein normales Modul (`src/debug/testhook.js`) mit einer festen Namensliste.

**Empfehlung: eine einzige Datei für Test und Auslieferung, der Hook hinter einem Schalter.**

- Der Hook ist immer enthalten, tut aber nichts, solange `window.__WW_TEST__` nicht gesetzt ist.
- Playwright setzt den Schalter, bevor die Seite lädt (`addInitScript`). Das geht auch mit `file://`.
- Ohne Schalter kostet der Hook eine einzige Abfrage beim Start, pro Frame nichts.
- Vorteil: **Getestet wird exakt die Datei, die du spielst.** Bei getrennten Test- und Release-Builds wäre das nie ganz sicher.
- Nachteil: Wer die Entwicklerkonsole öffnet und den Schalter kennt, kommt an die Interna. Bei einem Offline-Einzelspieler-Spiel halte ich das für unerheblich; `window.__wickwood` verrät schon heute den Zustand.

Inhalt von `window.__ww` in Version 1:
- dieselben Namen wie heute, damit die 11 Testdateien unverändert laufen: `flight, camera, input, anim, runtime, graphics, metrics, Living, move, walk, autoLanding, landing, slide, solid, block, walkSupport, walkBlocked, terrainHeight, physicalSurface, ground, h, surface, coll, collisionGrid, perches, houses, home, tx, tz, ty, nestFloor, nestX, nestZ, walkBranches, worldChunks, decoChunks, waterChunks, skyMesh, CONFIG, updateCamera, renderWorld, renderOwl, resize, river, lake, locations, feet, inside, topAt, nestAssist, pathClear`
- neu: `hookVersion: 1`, `rng` (die drei `seed`-Werte aus 1.3) und `version`
- die 7 Zeitmarken (`ww:start` … `ww:living1`) setzt `main.js` zwischen den Startphasen, ebenfalls nur mit Schalter

`window.__wickwood` (Z. 974) bleibt unverändert im Spiel.

Später, wenn die Gleichheit bewiesen ist, kann der Hook eine Testuhr bekommen (`pause()`, `step(dt)`). Dann hängen die Tests nicht mehr von der Echtzeit zwischen Laden und Teststart ab.

### 4.2 Befehle

| Befehl | Inhalt | Dauer |
|---|---|---|
| `npm run build` | siehe 3.2 | Sekunden |
| `npm run test:fast` | ohne Browser: eingefrorene Versionen, Zufalls-Fingerabdruck, Weltzahlen, Farb-Hash, Schichten, ESLint, Build zweimal identisch. Der Welttest führt den Weltteil des Builds in Node mit einer GL-Attrappe aus | Sekunden |
| `npm test` | Build, `test:fast` und das Browser-Gate | Minuten |
| `npm run test:perf` | Leistung im Wechsel gegen die Referenz | mehrere Minuten, nur bei ruhigem Rechner |
| `npm run release` | siehe 3.4 | – |

Playwright wird als Entwicklungsabhängigkeit mit exakter Version eingetragen (installiert ist 1.60.0). `tests/lib.js` findet weiterhin auch eine globale Installation.

### 4.3 Das Regressions-Gate

Der Anker ist immer die eingefrorene Datei `Wickwood_V0.3.4/wickwood_v0.3.4.html`. Jeder Browser-Test läuft **in derselben Sitzung** einmal gegen die Referenz (über das alte `instrument.js`) und einmal gegen `dist/wickwood.html`. Verglichen werden die beiden Ausgaben. So stören weder Browser-Updates noch Grafiktreiber. Die Dateien in `tests/golden/` sind eine zusätzliche Kontrolle, dass sich auch die Referenzläufe nicht verschieben.

| Prüfung | Soll | Art |
|---|---|---|
| eingefrorene Versionen | SHA-256 von V0.3.2 `66a6eb0f…`, V0.3.3 `56790c53…`, V0.3.4 `8a8112e5…` | fast |
| Zufalls-Fingerabdruck | `seed` nach Welt, Eule, Effekten: 55267312 · 3170615222 · 1588269626 | fast |
| Weltzahlen | 627.555 Eckpunkte in 196/42/24 Chunks, 213.649 Dreiecke, 1.073 Hindernisse, 29 Landeplätze, 11 Häuser | fast |
| Farb-Hash | `9b082672` | fast und Browser |
| Geometrie-Hash | `7269840d` | Browser, aus dem GPU-Puffer (Skript aus Schritt 0) |
| t1 Laden | 0 Konsolenfehler und -warnungen | Browser |
| t3 Bewegung | `res_move.json` Byte für Byte gleich der Referenz | Browser |
| t4 Interaktion | 0 Abweichungen in allen Feldern, die Schritt 0 als wiederholbar eingestuft hat | Browser |
| t11 Abnahme V0.3.4 | identisch zur Referenz | Browser |
| t8 Touch-Layouts | Bildschirmfotos gleich | Browser, bei Änderungen an HTML oder CSS |
| Bildvergleich | 8 feste Kamerapositionen bei angehaltener Zeit, Pixel-Hash gleich | Browser, ab Schritt 5f |
| Spielstand | Speichern, Neuladen und Reparatur alter Stände wie in t4 und t11 | Browser |
| Leistung | 915×412, DPR 2,625, CPU 4×, 65 s Autopilot, im Wechsel gemessen: nicht schlechter als die Referenz im selben Durchgang | perf |

Zur Leistung: Die Toleranz lege ich erst fest, wenn die Streuung bekannt ist. Zwei Läufe derselben Version lagen im Testbericht bei 2,6 und 3,3 ms JavaScript pro Frame (95 %-Wert). Die Schwelle muss also über dieser Streuung liegen. Ich schlage vor, die Referenz dreimal gegen sich selbst zu messen und daraus die Grenze abzuleiten.

---

## 5. Migration in kleinen Schritten

Für jeden Schritt gilt:
- ein eigener Commit auf einem eigenen Zweig, der von `v0.3.4` ausgeht
- Rücknahme durch `git revert` dieses einen Commits
- die Versionsordner werden nie angefasst
- während der Schritte 1 bis 5 wird nichts am Spielverhalten geändert, auch keine Fehler behoben

| Schritt | Inhalt | Nachweis | Aufwand (Schätzung) |
|---|---|---|---|
| 0 | Messlatte festschreiben | Referenzläufe zweimal gleich | 2–3 h |
| 1 | Mechanischer Schnitt | SHA-256 = V0.3.4 | 2 h |
| 2 | Test-Hook, `tests/`, `npm test` | Datei ohne Hook = V0.3.4; Gate grün | 3–4 h |
| 3 | Werkzeuge und Formatierung | normalisierte Ausgabe identisch; Gate | 2–3 h |
| 4 | Namensfallen entschärfen | minifizierte Ausgabe identisch; Gate | 1–2 h |
| 5 | Echte Module, Schicht für Schicht (9 Teilschritte) | Gate nach jedem Teilschritt | 8–12 h |
| 6 | Shader lesbar, Renderer vorbereitet | Bildvergleich pixelgleich; Gate | 2–3 h |
| 7 | Daten, Palette, große Dateien teilen | schnelle Tests nach jedem Teilschritt; Gate | 5–8 h |
| 8 | Abschluss und Release | Gate, Leistung, dein Handy-Test | 2–3 h plus dein Test |

### Schritt 0 – Messlatte festschreiben

- **Was:** Am Spiel ändert sich nichts.
  - `tools/frozen.json` mit den drei Prüfsummen
  - das Hash-Skript für `7269840d` und `9b082672` ins Repository holen. Reproduziert es beide Werte an V0.3.2 und V0.3.4 nicht, wird es so lange korrigiert, bis es das tut
  - t3, t4 und t11 je zweimal gegen V0.3.4 laufen lassen und Feld für Feld festhalten, was wiederholbar ist
  - Ergebnisse nach `tests/golden/v0.3.4/`; die Rohdaten aus `Wickwood_V0.3.4/messdaten/` dienen als Gegenprobe
  - auf Wunsch die Analyse-Skripte dieses Plans (Abschnittsgrößen, Abhängigkeiten, Verschattung) nach `tools/analyze/` übernehmen; sie brauchen einen Parser als Entwicklungsabhängigkeit
- **Zufall:** kein Risiko. Der Fingerabdruck aus 1.3 wird als Sollwert eingetragen.
- **Namen und Reihenfolge:** kein Risiko.
- **Rückweg:** Dateien löschen.

### Schritt 1 – Mechanischer Schnitt, byte-identisch

- **Was:** `src/index.html` (Gerüst mit Platzhaltern), `src/styles.css`, 21 Teil-Dateien `src/js/00_boot.js` … `20_bootstrap.js` und die zwei Shader-Dateien. Die Schnitte liegen genau an den vorhandenen Abschnittskommentaren. `tools/build.js` hängt alles in fester Reihenfolge zusammen. Kein Zeichen wird verändert, auch kein Leerzeichen.
- **Nachweis:** SHA-256 von `dist/wickwood.html` ist `8a8112e5…4fd9275f`. Ein Browser ist dafür nicht nötig. Probeweise bereits gelungen.
- **Zufall:** kein Risiko, der Code ist identisch.
- **Namen und Reihenfolge:** kein Risiko. Alles liegt weiter in einer Funktion, in derselben Reihenfolge.
- **Rückweg:** `src/` und `tools/` löschen.

### Schritt 2 – Test-Hook und `npm test`

- **Was:**
  - ein zusätzlicher Teil `src/js/19b_testhook.js` an der Stelle, an der `instrument.js` heute einfügt (vor `bindInput()`), mit denselben Namen und dem Schalter aus 4.1
  - die 7 Zeitmarken als eigene Mini-Teile an ihren heutigen Stellen, ebenfalls hinter dem Schalter. Dafür werden die Teile 00, 05, 06, 07 und 09 an der jeweiligen Stelle geteilt, ohne ein Zeichen zu ändern
  - `tests/` anlegen: Tests aus `audit/tests/` kopieren, `lib.js` um die Ziele „dist“ und „Referenz“ erweitern, `run.js` als Gate
  - `package.json` mit den Befehlen
- **Nachweis:**
  - Der Build ohne die Hook-Teile ergibt weiter die SHA-256 von V0.3.4. Der Unterschied zur Auslieferung ist also genau der Hook.
  - Das vollständige Gate ist grün: `res_move.json` Byte für Byte wie bei der Referenz, t4, t11, beide Hashes, 0 Konsolenfehler.
  - Ohne Schalter existiert `window.__ww` nicht (eigener Test).
- **Zufall:** kein Risiko. Der Hook liest `seed` nur.
- **Namen und Reihenfolge:** Der Hook nennt 51 Namen; fehlt einer, bricht der Start **mit** Schalter ab. Der Test „ohne Schalter startet fehlerfrei“ sichert die andere Richtung.
- **Rückweg:** Commit zurücknehmen; Schritt 1 bleibt gültig.
- **Ab hier** unterscheidet sich die ausgelieferte Datei von V0.3.4, und zwar genau um den ruhenden Hook.

### Schritt 3 – Werkzeuge und Formatierung

- **Was:** `npm ci` richtet esbuild, Prettier und ESLint mit exakten Versionen ein. Prettier formatiert die JavaScript-Teile und das CSS. **Nicht** formatiert werden das HTML-Markup (Leerraum ist sichtbar, 1.7 Nr. 6) und die Shader (Schritt 6). Die Teile bleiben in derselben Reihenfolge in einer Funktion; das Zusammenhängen bleibt noch das eigene Skript.
- **Nachweis:**
  - Der zusammengefügte Code wird vor und nach dem Formatieren von esbuild auf seine Normalform gebracht (nur Leerraum entfernen). Beide Ergebnisse müssen Byte für Byte gleich sein. Das beweist, dass sich nur Leerraum, Kommentare und die Schreibweise von Zahlen geändert haben.
  - Zusätzlich das vollständige Gate und der Vergleich der Touch-Layouts, weil das CSS umbrochen wurde.
- **Zufall:** kein Risiko, solange der Normalform-Vergleich stimmt. Prettier formt keine Rechenausdrücke um; es setzt höchstens Klammern, die nichts ändern.
- **Namen und Reihenfolge:** kein Risiko, Reihenfolge und Geltungsbereiche bleiben.
- **Rückweg:** Commit zurücknehmen. Die Werkzeuge liegen nur in `node_modules/`, das nicht im Git ist.

### Schritt 4 – Namensfallen entschärfen

- **Was:** Die acht Verschattungen aus 1.7 Nr. 1 werden lokal umbenannt, zum Beispiel `inside` → `hollow` in `updateCamera`, `walk` → `walkAmount` in `renderOwl`, `look` → `lookAhead` in `move`, `h` → `house` in der Schleife in `renderWorld`. ESLint wird scharf geschaltet. Die harmlosen Fabrik-Verschattungen stehen in einer Ausnahmeliste und lösen sich in Schritt 5 von selbst auf.
- **Nachweis:** Mit esbuild minifiziert, inklusive kurzer Namen, sollte die Ausgabe vor und nach den Umbenennungen identisch sein, denn die Kurznamen hängen nicht von den Originalnamen ab. Das ist meine Erwartung, ich habe es nicht ausprobiert. Stimmt sie nicht, gilt das vollständige Gate allein.
- **Zufall:** kein Risiko.
- **Namen und Reihenfolge:** Genau das ist der Inhalt. Das Risiko ist eine unvollständige Umbenennung; `no-undef` und der Minify-Vergleich fangen sie ab.
- **Rückweg:** Commit zurücknehmen.

### Schritt 5 – Echte Module, Schicht für Schicht

Ab hier bündelt esbuild. Die noch nicht umgezogenen Teile liegen so lange gemeinsam in `src/legacy.js`, einer Funktion mit dem alten Ablauf. Jeder Teilschritt zieht eine Schicht heraus, `legacy.js` importiert sie. Weil untere Schichten nichts von oberen brauchen, bleiben die Funktionskörper unverändert. Neu sind nur `import`-Zeilen, `export` und `init…()`-Funktionen.

| Teil | Zieht um | Besonderheit |
|---|---|---|
| 5a | `main()` als Rahmen, `core/` (config, math, rng, dom) | das `return` ohne WebGL (Z. 14–17) wird ein `return` in `main()` |
| 5b | `render/` (gl, program, mesh, geometry), Shader als Text-Import | `initRenderer()` wird an der alten Stelle aufgerufen |
| 5c | `world/index.js` (noch als eine Datei), `owl/model.js`, Chunks, Effekte | Zufallsreihenfolge, siehe unten |
| 5d | `sim/state.js`, `sim/notify.js`, `sim/collision.js` | `flight.pos` wird in `initState()` aus `home` gesetzt; Höhenraster in `initCollision()` |
| 5e | `sim/flight.js`, `sim/camera.js` | – |
| 5f | `view/` (draw, scene, owl) | `renderWorld(target, lanternLight)` statt `Living.light()` im Inneren |
| 5g | `living/index.js` (noch als eine Datei) | `initLiving()` nach der Kollision; lädt den Spielstand wie bisher beim Start |
| 5h | `ui/` (audio, input, hud, diagnostics) | `hoot()` wandert nach `main.js` |
| 5i | Frame-Ablauf und Start nach `main.js`, Hook nach `debug/`, `legacy.js` entfällt | `check-layers.js` wird scharf geschaltet |

- **Nachweis nach jedem Teilschritt:** `test:fast` und das vollständige Browser-Gate. Nach 5a der Vergleich des Builds auf Windows und Linux (3.3). Ab 5f zusätzlich der Bildvergleich an festen Kamerapositionen, wegen der geänderten Signatur; die Sollbilder entstehen unmittelbar davor aus dem Stand 5e. Nach 5i die Leistungsmessung im Wechsel.
- **Zufall (hohes Risiko in 5c):**
  - Die drei Aufrufe `createWorld()`, `createOwl()`, `createEffects()` stehen in `main.js` in genau dieser Reihenfolge, mit einem Kommentar, der sie als unveränderlich kennzeichnet.
  - Kein Modul darf beim Laden Zufall ziehen (Regel 1 aus 2.3). Sonst entschiede die Import-Reihenfolge über die Welt.
  - `ell()` zieht Zufall, sobald `rough` gesetzt ist. `geometry.js` importiert deshalb `rng.js`; die Aufrufreihenfolge in den Fabriken bleibt unberührt.
  - Der Fingerabdruck mit drei Zahlen zeigt jede Abweichung in unter einer Sekunde.
- **Namen und Reihenfolge (hohes Risiko):**
  - **Unbemerkt leere Werte.** Ein `export let`, das vor seinem `init…()` gelesen wird, ist `undefined` und wirft keinen Fehler. `solid()` würde dann mit `NaN` rechnen und still „frei“ melden. Gegenmittel: die Startreihenfolge aus 1.4 steht nur in `main.js`; ein schneller Test prüft nach dem Start, dass kein exportierter Wert `undefined` ist.
  - **Vergessene Importe** in selten laufenden Zweigen, zum Beispiel `toast` im `catch` des Tons (Z. 683). Gegenmittel: `no-undef`.
  - **Importierte Namen sind nur lesbar.** Nach 1.2 betrifft das nur `seed`, und der bleibt in `rng.js`.
  - **Kreisbezüge** `living` ↔ `view` ↔ `ui`. Sie werden durch 5f (Parameter statt Aufruf) und 5h (`hoot` nach `main.js`) aufgelöst; danach wacht `check-layers.js`.
  - **Hochgezogene Funktionen** wie `mixColor` (1.7 Nr. 2) bleiben `function`-Deklarationen. Die Weltfabrik wird in 5c nicht aufgeteilt.
  - **Die Klasse `Mesh`** wird nicht hochgezogen. Über den Import steht sie immer rechtzeitig bereit.
- **Rückweg:** jeder Teilschritt einzeln. `legacy.js` macht Zwischenstände lauffähig.

### Schritt 6 – Shader lesbar, Renderer vorbereitet

- **Was:**
  - Die beiden Shader werden umbrochen, eingerückt und kommentiert. Die Rechnung bleibt Zeichen für Zeichen dieselbe; die festen Koordinaten aus 1.6 bekommen einen Hinweis auf ihre Quelle in der Welt.
  - `tools/glsl.js` entfernt Kommentare und unterstützt `#include`.
  - `render/program.js` bekommt eine Funktion, die aus zwei Shader-Texten und einer Namensliste ein Programm mit Uniform-Tabelle baut. Heute gibt es genau ein fest verdrahtetes Programm (Z. 61–70); der Post-Pass braucht ein zweites.
- **Nachweis:** Bildvergleich aus Schritt 5f (8 feste Kamerapositionen, angehaltene Zeit): pixelgleich auf demselben Rechner. Dazu Gate und Leistung. Sollte der Grafiktreiber trotz gleicher Rechnung einzelne Pixel anders runden, wird der Unterschied beziffert und dir gezeigt.
- **Zufall:** kein Risiko, Shader ziehen keinen Zufall.
- **Namen und Reihenfolge:** gering. `#version` muss die erste Zeile bleiben; der Build prüft das.
- **Rückweg:** Commit zurücknehmen.

### Schritt 7 – Daten, Palette, große Dateien teilen

Vier unabhängige Teile. 7a und 7b empfehle ich für das Fundament; 7c und 7d lassen sich verschieben (Entscheidung 4).

| Teil | Inhalt | Nachweis | Zufall |
|---|---|---|---|
| 7a | Palette nach `CONFIG` (der offene Punkt aus der Roadmap) und die Stammform als benannte Konstanten an einer Stelle | beide Hashes, Gate | `C('…')` zieht keinen Zufall. `pick([…])` zieht genau einen Wert; die **Reihenfolge der Listenelemente** muss bleiben |
| 7b | `content/`: Orte, Häuserliste, Laternen, Wege, Figuren, Routen, Gegenstände, Texte | Hashes, Gate, Spielstand-Tests | **Die Reihenfolge der Häuserliste ist Zufallsreihenfolge**, denn jedes Haus zieht Wand- und Dachfarbe. Die Listen werden unverändert verschoben. Die Anzeigenamen aus 1.7 Nr. 4 bleiben wortgleich |
| 7c | `createWorld` in Bauphasen-Dateien (Gelände, Dorf, alter Baum, Natur, Himmel); `world/index.js` ruft sie in fester Reihenfolge | `test:fast` nach **jeder** verschobenen Phase, am Ende das Gate | höchstes Risiko im ganzen Plan; siehe unten |
| 7d | `Living` in Modelle, Figuren, Gegenstände, Spielstand, Zeichnen, HUD | Gate (t4, t11), Spielstand | eigene Folge (Z. 914). Die Reihenfolge der Figuren in `tick` muss bleiben, sonst ändern sich die Wege |

Zu 7c:
- Die Phasen teilen sich `world`, `deco`, `water`, `coll`, `perches`, `h` und weitere über die umschließende Funktion. Sie bekommen dafür ein gemeinsames Kontext-Objekt.
- Innerhalb einer Phase wird nichts umgestellt, auch keine Schleifen zusammengelegt.
- Der schnelle Test braucht unter einer Sekunde. Nach jeder einzelnen verschobenen Phase zeigt er, ob Zufalls-Fingerabdruck, Zahlen und Farb-Hash noch stimmen.

Zu 7d:
- Die Variablen `held`, `nearest`, `foxAlarm` und ähnliche gehören `Living` allein. Sie bleiben in dem einen Modul, das sie schreibt; die anderen Dateien lesen sie nur.
- Schlüssel und Format des Spielstands bleiben unangetastet.

**Rückweg:** jeder Teil einzeln.

### Schritt 8 – Abschluss

- **Was:** Versionsbezeichnung setzen, `npm run release`, Testbericht mit allen Gate-Ergebnissen, README und Startseite ergänzen, Roadmap aktualisieren.
- **Nachweis:** vollständiges Gate, Leistung im Wechsel gegen V0.3.4, danach **dein Handy-Test** im direkten Vergleich mit V0.3.4.
- **Rückweg:** Der Play-Link von V0.3.4 bleibt bestehen. Fällt dir ein Unterschied auf, wird er mit dem Gate eingegrenzt, bevor V0.3.5 beginnt.

---

## 6. Konventionen

Bewusst wenige:

1. **Formatierung macht Prettier:** Zeilenbreite 110, einfache Anführungszeichen, Semikolons, eine Anweisung pro Zeile. Niemand formatiert von Hand.
2. **Rechenausdrücke werden im Fundament nicht umgeformt.** Kein Ausklammern, kein Umsortieren, kein „Vereinfachen“. Gleitkomma-Ergebnisse hängen von der Reihenfolge ab, und die Welt-Hashes prüfen das letzte Bit.
3. **Namen:** Die vorhandenen Kurznamen (`add`, `sub`, `mul`, `T`, `RX`, `MM`, `C`, `R`) bleiben. Neuer Code benutzt sprechende Namen, keine einbuchstabigen Namen auf Modulebene und keine Verschattung.
4. **Sprache:** Code und Kommentare englisch, wie bisher. Alles, was der Spieler liest, steht deutsch in `content/texts.de.js`. Dokumente für dich sind deutsch.
5. **Kennung und Anzeigetext sind zwei Felder.** Neue Daten bekommen eine `id` für die Logik und ein `label` für die Anzeige. Die bestehenden Oberflächennamen werden erst getrennt, wenn du es freigibst, weil sich dabei `res_move.json` ändert.
6. **Modulkopf:** drei Zeilen. Was gehört dem Modul, aus welcher Schicht ist es, zieht es Welt-Zufall.
7. **Zufall:** Schleifen, die den Welt-Zufall ziehen, tragen den Kommentar `// RNG-ORDER`. Neues bekommt `makeRng()`.
8. **Kein Code auf Modulebene, der etwas tut.** Nur Deklarationen und `init…()`.
9. **Einheiten:** Meter, Sekunden, Bogenmaß.
10. **Shader:** eine Datei pro Stufe, gemeinsame Teile per `#include`. Jede feste Koordinate bekommt einen Kommentar mit ihrer Quelle.
11. **Ein Schritt, ein Commit.** Die Commit-Nachricht nennt die Gate-Ergebnisse.

---

## 7. Aufwand

| Schritt | Schätzung |
|---|---|
| 0 Messlatte | 2–3 h |
| 1 Mechanischer Schnitt | 2 h |
| 2 Hook und `npm test` | 3–4 h |
| 3 Werkzeuge, Formatierung | 2–3 h |
| 4 Namensfallen | 1–2 h |
| 5 Module (9 Teilschritte) | 8–12 h |
| 6 Shader, Renderer | 2–3 h |
| 7a + 7b Palette, Daten | 2–3 h |
| 7c + 7d Welt und `Living` teilen | 3–5 h |
| 8 Abschluss | 2–3 h plus dein Handy-Test |
| **Summe** | **27–40 h** |

Das sind Schätzungen, keine Messungen. Die größte Unbekannte ist die Laufzeit des Browser-Gates: Es läuft in Schritt 5 neunmal vollständig. Dauert es deutlich länger als wenige Minuten, verlängert sich Schritt 5 entsprechend.

Nach Schritt 6 ist das Roadmap-Ziel erreicht (Module, Shader als Dateien, Build, `npm test`). Ohne Schritt 7 sind es 22 bis 32 Stunden.

---

## 8. Risiken und Gegenmaßnahmen

| # | Risiko | Gegenmaßnahme |
|---|---|---|
| 1 | Ein Zufallsaufruf verschiebt sich, die Welt ändert sich | Reihenfolge nur in `main.js` und `world/index.js`; Fingerabdruck mit drei Zahlen; schneller Welttest ohne Browser; Hashes aus dem GPU-Puffer im Gate |
| 2 | Verschattung, Nutzung vor Deklaration | Schritt 4; ESLint mit `no-shadow` und `no-use-before-define` |
| 3 | Wert wird vor seinem `init` gelesen und ist still `undefined` | keine Arbeit auf Modulebene; Startreihenfolge an einer Stelle; Test „nach dem Start ist nichts `undefined`“ |
| 4 | Vergessener Import in einem selten laufenden Zweig | `no-undef` |
| 5 | Formatierung oder Werkzeug verändert eine Rechnung | Normalform-Vergleich in Schritt 3; kein Minify in der Auslieferung; Regel 2 aus Abschnitt 6 |
| 6 | Getestete und ausgelieferte Datei unterscheiden sich | eine Datei, Hook hinter Schalter; Test „ohne Schalter kein `__ww`“ |
| 7 | Browser- oder Treiber-Update verschiebt Sollwerte | Vergleich immer gegen die eingefrorene Referenz in derselben Sitzung |
| 8 | Zeitabhängige Tests (`Living` läuft vor Teststart in Echtzeit) | Schritt 0 stuft jedes Feld ein; später Testuhr im Hook |
| 9 | Ein Anzeigetext wird geändert und verändert das Landen | Texte aus 1.7 Nr. 4 bleiben wortgleich; Kennung und Anzeige später trennen |
| 10 | HTML oder CSS verrutschen | Markup wird nicht formatiert; CSS-Reihenfolge bleibt; Vergleich der Touch-Layouts |
| 11 | Zeilenenden oder Zeichensatz kippen | `* -text` gilt schon; `.editorconfig`; Build bricht bei CR oder BOM ab; `charset: utf8` |
| 12 | Leistung sinkt durch das Bündeln | Messung im Wechsel nach 5i, 6 und 8. Ich erwarte keinen Unterschied, weil das Bündel wieder eine einzige Funktion ist |
| 13 | Eine alte Version wird versehentlich geändert | Prüfsummen in jedem Testlauf; das Release-Skript überschreibt nichts |
| 14 | Spielstand wird unlesbar | Schlüssel und Format unverändert; Speichern, Laden und Reparatur im Gate |
| 15 | Werkzeuge ändern sich oder fallen weg | exakte Versionen, `package-lock.json`, `npm ci`. Zur Laufzeit gibt es weiterhin null Abhängigkeiten; die eingecheckten Versionsdateien brauchen keinen Build |
| 16 | Parallele Arbeit an der alten Einzeldatei läuft auseinander | Während des Fundaments wird V0.3.4 nicht weiterentwickelt. Gewünschte Änderungen kommen danach in `src/` |
| 17 | Der Geometrie-Hash lässt sich nicht reproduzieren | Schritt 0 klärt das vor allem anderen. Bis dahin tragen Farb-Hash, Weltzahlen und Fingerabdruck |

---

## 9. Ausdrücklich nicht jetzt

- **TypeScript.** Es würde jede Datei berühren und einen zweiten Übersetzungsschritt einführen, während wir gerade Gleichheit beweisen wollen. Wenn überhaupt, dann nach V0.4 und zuerst nur als Prüfung der vorhandenen JavaScript-Dateien.
- **Framework, Engine, ECS, Zustandsbibliothek.** Der Frame-Ablauf bleibt eine lesbare Liste von Funktionsaufrufen in `main.js`.
- **Vite, Entwicklungsserver, Hot Reload.** Das Spiel läuft von `file://`; `npm run build` und Neuladen genügen.
- **Minify der Auslieferung.**
- **Fehler beheben oder Verhalten ändern.** Dazu zählen die fehlende Laterne im Shader, die Flussbreite 3,6 gegen 3,65, die Mühlrad-Position und „Heimkehr“.
- **Doppelte Daten zusammenführen**, soweit es das Bild oder die Physik ändert, etwa Laternenpositionen als Uniforms. Das gehört zu V0.3.5 und wird dort mit Vergleichsbildern abgenommen.
- **Eigene Zufallsfolgen für Eule und Glühwürmchen.** Das würde die Glühwürmchen versetzen; es passt zum Eulen-Umbau in V0.3.5.
- **Zustand als Parameter durchreichen** oder Kollision und Flug in reine Funktionen umbauen.
- **Eine gemeinsame HUD-Quelle** statt zweier Schreiber für `#hint`: V0.4.
- **Mesh-Daten und GPU-Upload trennen.** Sinnvoll, aber für das Fundament nicht nötig.
- **HTML-Markup umformatieren.**
- **Build in GitHub Actions** als Voraussetzung für den Play-Link.
- **Neues Spielstand-Format.**

---

## 10. Deine Entscheidungen

1. **Build-Werkzeug.**
   - Empfehlung: esbuild als Entwicklungswerkzeug, dazu Prettier und ESLint. Das Spiel selbst bleibt ohne Abhängigkeiten.
   - Alternative: für immer ein eigenes Skript ohne Installation. Dann gibt es keine geprüften Modulgrenzen, und Schritt 5 entfällt in dieser Form.
2. **Test-Hook.**
   - Empfehlung: Er ist in der ausgelieferten Datei enthalten und ruht hinter einem Schalter. Getestet wird so exakt die Datei, die du spielst.
   - Alternative: getrennte Test- und Release-Datei. Die Release-Datei ist dann frei vom Hook, aber nie selbst vollständig getestet.
   - Für V1.0 kann das neu entschieden werden.
3. **Wie das Ergebnis heißt und erscheint.**
   - Empfehlung: eigener Ordner `Wickwood_V0.3.4-src/` mit eigenem Play-Link neben V0.3.4, Schriftzug „0.3.4-src“ im Untertitel. So kannst du beide auf dem Handy direkt vergleichen.
   - Alternative: kein eigener Link; das Fundament wird erst mit V0.3.5 sichtbar. Dann fehlt dir der Eins-zu-eins-Vergleich.
4. **Umfang.**
   - Empfehlung: Schritte 0 bis 6 sowie 7a und 7b jetzt. 7c und 7d (Weltfabrik und `Living` teilen) unmittelbar danach, aber nicht als Bedingung für den Start von V0.3.5, weil der Look fast nur Shader und Renderer berührt.
   - Alternative: alles vor V0.3.5. Das kostet 3 bis 5 Stunden mehr, bevor du wieder etwas Sichtbares bekommst.

Nicht Teil dieses Plans, aber weiterhin offen: das Verhalten von „Heimkehr“ (siehe Roadmap).
