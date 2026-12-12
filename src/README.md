# Quelltext (Stand V0.3.9)

Das Spiel besteht aus 45 ES-Modulen. `npm run build` (`node tools/build.js`) bündelt sie mit esbuild zu einer einzigen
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
npm test          # das ganze Gate, etwa 140 s
```

## Schichten

Ein Modul importiert nur aus seiner eigenen oder einer tieferen Schicht. `tools/check-layers.js` prüft das bei jedem
`npm test`, dazu: keine Kreise, und den Welt-Zufall zieht nur, wer die Welt baut.

| Schicht | Ordner | Inhalt |
|---|---|---|
| 0 | `core/` | `config` (Tuning `CONFIG` mit Stammform `CONFIG.tree`, Farbpalette `PALETTE`), `math`, `color`, `rng` (die Welt-Zufallsfolge), `dom`, `text` (`fill()` für Platzhalter), `events` (Spielereignisse für Zuhörer wie den Ton: `on`, `emit`) |
| 1 | `render/` | `gl` (Kontext), `program` (Welt-Shader in zwei Looks, Uniforms `u`), `mesh` (auch Farben je Ecke), `geometry` (box, ell, tube, Landeflächen), `draw` (+ Zähler `metrics`), `post` (Himmel, Bloom, Vignette), `shadow` (Mondschatten), `sparkles` (Glitzer, Blasen und Lava, Instancing), `shaders/` |
| 2 | `world/`, `owl/` | Fabriken: `world/index` (Gelände, Fluss, Dorf, Baum, Natur, Himmel, Kollisionskörper), `world/chunks` (GPU-Upload, Kollisionsraster), `world/effects` (Glühwürmchen, Rauch), `owl/model` (Eule V0.3.4), `owl/look1` (Eule Look 1, ohne Welt-Zufall) |
| 3 | `sim/` | `state` (flight, camera, input, runtime, graphics, ui, anim), `collision`, `flight` (inkl. Heimkehr `reset`), `camera`, `notify` (`toast`) |
| 4 | `living/` | Dorfbewohner, Tiere, Gegenstände, Spielstand `wickwood.living.v1`; `flower` (Modelle der Schimmerblume und der Lavablume), `sparkles` (Glitzer und Blasen entstehen lassen, Landepunkt), `lava` (Lavatropfen, Pfützen, Dampf, Landungen) |
| 5 | `view/`, `ui/` | `view/scene`, `view/owl`, `view/resize`; `ui/hud`, `ui/input`, `ui/audio` (Ton: Hintergrund, Ereignisse, Ein/Aus), `ui/sounds` (alle Klänge als Rezepte, ohne Spielzustand), `ui/diagnostics` |
| 6 | `main.js`, `debug/` | Startreihenfolge und Frame-Ablauf; Test-Zugang und Zeitmarken |
| – | `content/` | nur Daten, importiert nichts; nutzbar ab Schicht 2: `locations` (Orte), `village` (Häuser, Laternen, Wege), `residents` (Bewohner mit Routen, Hühnerhof), `items` (Gegenstände), `texts.de` (alle Spielertexte, die das Spiel schreibt) |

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
| `render/shaders/world.*.glsl` | Vertex- und Fragment-Shader der Welt, lesbar formatiert und kommentiert; importiert von `render/program.js` |
| `render/shaders/{quad,sky,bloom_down,bloom_up,composite,depth}.*.glsl` | Nachbearbeitung (`render/post.js`) und Schattenkarte (`render/shadow.js`) |
| `render/shaders/lib/*.glsl` | Shader-Teile für `#include "lib/….glsl"` (ohne `#version`): `grade.glsl` (Farbgebung), `look.glsl` (Mond- und Kontaktschatten, Bodenflecken), `dither.glsl` |

Shader: `tools/glsl.js` setzt beim Bauen `#include` ein und entfernt Kommentare und Einrückung; ins Spiel kommt die
kompakte Form. `node tools/glsl.js <datei>` zeigt sie. Weitere Programme (Bloom, Schatten) baut
`createProgram(vertex, fragment, uniformNamen)` in `render/program.js`. Der Welt-Shader wird zweimal übersetzt, mit
`#define LOOK 0` und `#define LOOK 1`; was nur Look 1 betrifft, steht zwischen `#if LOOK` und `#else` (siehe unten).
Die Shader von Look 1 (Welt, Nachbearbeitung, Schattenkarte) stößt `startProgram()` beim Start nur an; abgeholt werden
sie mit `finishProgram()` erst nach dem Weltaufbau. So übersetzt der Browser sie, während das Spiel die Welt baut, und
das Laden dauert kaum länger. Die festen Koordinaten im Fragment-Shader
(Laternenlicht, Hausschatten) sind Kopien aus `world/index.js`; wer dort ein Haus oder eine Laterne verschiebt, muss
sie hier nachziehen (Kommentar im Shader).

## Farben und Inhalte

- **Farben** stehen als Hex-Werte in `PALETTE` (`core/config.js`), nach Bereichen: Boden, Natur, Wasser, Dorf, alter
  Baum, Himmel, Eule, Effekte, Tiere, Bewohner, Gegenstände. Listen, aus denen der Welt-Zufall wählt (`houseWalls`,
  `roofs`, `stars`), gehören zur Welt: Reihenfolge und Länge nicht ändern, sonst ändert sich alles danach.
- **Die Häuserliste** (`content/village.js`) ist Zufallsreihenfolge: Jedes Haus zieht seine Farben aus der Welt-Folge.
- **Texte:** Was der Spieler liest, steht in `content/texts.de.js`; `{name}` und Ähnliches füllt `fill()` ein. Noch
  nicht dort: Startbildschirm und Knopfbeschriftungen (`index.html`) und die Namen von Landeplätzen und Flächen (Nest,
  Ast, Dach, Fels …), weil die Landeregeln sie zugleich als Schlüssel vergleichen. Das trennt erst eine `id` neben dem
  Anzeigenamen, und die ändert `res_move.json` (Plan, Entscheidung 5).
- **Gegenstands-`id`s** stehen im Spielstand `wickwood.living.v1`: nie umbenennen.

## Ton (ab V0.3.5)

- **Klänge** sind Rezepte in `ui/sounds.js`: `SOUNDS.name(kit, out, t, optionen)` plant Web-Audio-Knoten ab Zeitpunkt `t`
  und gibt die Länge zurück; `AMBIENT` sind die Hintergrundspuren (Wind, Grillen, Wasser). Es gibt keine Sounddateien.
  Das Modul kennt das Spiel nicht und läuft auch in einem `OfflineAudioContext` (Test t18, `experimente/klang_v1/`).
- **Wer was auslöst:** Simulation und lebendige Welt melden Ereignisse mit `emit()` aus `core/events.js` (`takeoff`, `land`,
  `bump`, `home`, `pickup`, `release`, `itemLanded`, `keyReturned`, `strike`, `foxFlee`, `alarm`). `ui/audio.js` hört zu
  und liest den Zustand (Flügelschlag im Takt von `anim.phase`, Schritte, Mühlrad, Abstand zu Wasser, Hühnern, See).
  Ein Zuhörer ändert nie den Spielzustand; ein Fehler darin wird einmal gemeldet und hält das Spiel nicht an.
- **Zeit:** Abstände zwischen Hintergrundklängen laufen in Spielzeit (`runtime.simTime`), das Abspielen in Audiozeit.
- **Ein/Aus:** Der Ton startet mit „Nachtflug beginnen“ (der Tipp erlaubt dem Browser den Ton). „Ton aus“ steht in
  `localStorage` unter `wickwood.sound.v1` und gilt beim nächsten Start weiter; der Spielstand bleibt davon getrennt.

## Look 1 (ab V0.3.6)

- **Zwei Looks:** `graphics.look` ist 1 (Look 1) oder 0 (der Look von V0.3.4, Zeichen für Zeichen derselbe Shader, alte
  Eule, alter Rauch). `main.js` setzt es einmal beim Start: 0 nur, wenn der Shader von Look 1 auf dem Gerät nicht
  übersetzt. Die Bildtests setzen es selbst: t14 zeichnet im alten Look und beweist damit Bild für Bild „gleich V0.3.4“,
  t19 prüft Look 1.
- **Ein Frame im Look 1** (`view/scene.js`): `beginPost()` zeichnet den Himmel (der CSS-Verlauf von `#sky`, jetzt in der
  Leinwand, dazu der Mondhof), dann die Welt wie bisher; der Welt-Shader schreibt in den Alphakanal, was leuchtet
  (Fenster, Laternen, Glühwürmchen, Mond, Sterne). Nach der Eule zeichnet `finishFrame()` den weichen Rauch und
  `endPost()` das Bloom (vier Stufen hinunter und wieder hinauf) und die Vignette.
- **Mondschatten:** Der Mond steht still, darum zeichnet `render/shadow.js` die Schattenkarte einmal beim Laden
  (2048 × 2048, der zentrale Bereich ±125 m). Im alten Baum gibt es keinen Mondschatten (Laternenlicht wie vorher).
- **Kontaktschatten** unter Eule, Figuren und Gegenständen: die zwölf nächsten zur Kamera (`Living.casters()`), im
  Shader als weicher Fleck, der mit der Höhe wächst und verblasst.
- **Qualität Niedrig:** ohne Nachbearbeitung und Mondschatten; Kontaktschatten, Rauch und neue Eule bleiben.
- **Rückfall:** Klappt die Nachbearbeitung oder die Schattenkarte auf einem Gerät nicht, meldet das Spiel das einmal
  in der Konsole und zeichnet ohne sie weiter. `window.__wickwood.look` zeigt, was aktiv ist.

## Schimmerblume (ab V0.3.7)

- **Fundstück:** `content/items.js` hat die Blume als sechsten Eintrag (Typ `flower`), vor dem Eingang des alten Baums.
  Neue Fundstücke kommen ans Ende der Liste: Der Platz in der Liste ist der Platz im Nest (`nestAngle` in
  `living/index.js`; die ersten fünf behalten ihre Plätze aus V0.3.4). Das Modell baut `living/flower.js` aus Stiel,
  Blättern, zwei Kränzen gewölbter Blütenblätter und Staubgefäßen, ohne Welt-Zufall.
- **Schimmer:** Im Look 1 zeichnet der Welt-Shader die Blüte als Art 5 (`shimmer()` in `shaders/lib/look.glsl`). Der
  Farbton wandert mit Zeit, Lage und Blickwinkel, und die Blüte leuchtet leicht im Bloom. Im alten Look hat jedes
  Blütenblatt eine feste Farbe.
- **Glitzer und Blasen:** `living/sparkles.js` erzeugt sie, solange die Eule mit der Blume fliegt: mehr beim
  Flügelschlag, auf „Niedrig“ halb so viele. Jedes Teilchen ist beim Entstehen fertig berechnet: Start, Landepunkt,
  Startzeit und Falldauer. Der Landepunkt ist die Fläche darunter (`walkSupport` mit Wasser, sonst
  `physicalSurface`). Wo ein Teilchen gerade ist, rechnet der Vertex-Shader aus `runtime.simTime` (`render/sparkles.js`,
  `shaders/sparkle.*.glsl`); die CPU rechnet nach dem Entstehen nichts mehr.
  - Je Art ein Ringpuffer: 6000 Glitzer, 400 Blasen. Ist er voll, verblassen die ältesten.
  - Hochgeladen werden nur neue Teilchen.
  - Je Art ein Zeichenaufruf (Instancing).
- **Nicht gespeichert:** Nach dem Neuladen ist die Spur weg. Der Spielstand merkt sich nur die Blume selbst, wie jedes
  Fundstück.
- **Zufall:** ein zustandsloser Hash aus der Teilchennummer, nichts aus der Welt- oder einer anderen Folge. Bewohner und
  Tiere laufen mit und ohne Blume gleich (t20).
- **Tests:** Mit Testschalter und `window.__WW_FLOWER__ = false` vor dem Laden lässt das Spiel die Blume weg.
  `tests/lib.js` tut das für alle Tests außer t20; so bleiben die Vergleiche mit V0.3.4 gültig.

## Lavablume (ab V0.3.8)

Plan und Entscheidungen: `PLAN_LAVABLUME.md` (V0.3.8 Lavablume, V0.3.9 Lavaschweif; das Feuer kommt ab V0.3.10).

- **Fundstück:** siebter Eintrag in `content/items.js` (Typ `lava`), im Steinkreis der Vergessenen Ruinen. Den Nestplatz
  liefert jetzt der Platz in `content/items.js`, nicht mehr in der Liste der geladenen Fundstücke. So liegt die
  Lavablume auch dann auf ihrem Platz (108°), wenn die Schimmerblume fehlt. Das Modell (`lavaMeshes` in
  `living/flower.js`) hat dieselben drei Teile und dieselbe Größe wie die Schimmerblume: verkohlter Stiel, Blütenblätter
  von dunkler Kruste zu glühenden Spitzen, ein glühender Kern; um die Blüte steigen sechs Funken auf.
- **Glut:** Im Look 1 zeichnet der Welt-Shader die Blüte als Art 6 (`lavaCracks()` in `shaders/lib/look.glsl`): dunkle
  Kruste mit feinen glühenden Rissen, die langsam pulsieren, im Bloom. Der alte Look behält die Farben des Modells; sein
  Shader bleibt Zeichen für Zeichen der von V0.3.4.
- **Tropfen:** `living/lava.js` lässt sie fallen, solange die Eule die Lavablume im Flug trägt: 10 je Sekunde beim
  Gleiten, 24 beim Flügelschlag, auf „Niedrig“ halb so viele (bis V0.3.8: 2,5 und 7). Wie beim Glitzer ist jeder
  Tropfen beim Entstehen fertig berechnet; er fällt aus der Ruhe immer schneller (Höhe y0 − (y0 − y1)·s², `GRAVITY`
  7 m/s²) und fast senkrecht (höchstens 40 cm zur Seite). Gelandet wird er zur Lache, fünfmal so breit wie der Tropfen,
  die flach liegt, glüht und in etwa einer Minute zu dunkler Kruste abkühlt (`shaders/sparkle.*.glsl`: Stil 2, zwei
  Durchgänge, erst die Kruste über das Bild, dann das Glühen dazu). So zieht sich eine glühende Spur über den Boden.
  - Fällt er ins Wasser, gehört er zu einer eigenen Art (Stil 3), die an der Wasserfläche erlischt; dort steigen 3
    Dampfwolken auf (Stil 4).
  - Ringpuffer: 2000 Tropfen, 60 im Wasser, 180 Dampfwolken.
  - Jede Landung meldet `living/lava.js` genau einmal (Ereignis `lavaLanded` mit Ort, Fläche und ob Wasser). Darauf hört
    der Klang; mit dem Feuer zündet eine Landung auf einem Dach das Haus an.
  - Springt die Eule in einem Bild mehr als 6 m weit (`JUMP`), entsteht entlang des Sprungs nichts.
- **Schweif (ab V0.3.9):** hinter der Blüte, ebenfalls nur im Flug, auf „Niedrig“ halb so viele. Beide landen nie und
  werden nicht gemeldet; sie zünden also auch später nichts an.
  - Flammen (Stil 6): 40 je Sekunde beim Gleiten, 80 beim Flügelschlag. Jede steigt 0,1 bis 0,6 m, treibt höchstens
    0,45 m zur Seite, wird dabei dreimal so groß und vergeht in 0,6 bis 1,3 s. Sie liegen in Orange über dem Bild und
    geben nur etwas Licht dazu, so werden viele übereinander nicht weiß. Nahe der Kamera bis 120 Pixel groß (alle
    anderen Teilchen höchstens 48).
  - Glutfunken (Stil 5): 90 je Sekunde beim Gleiten, 220 beim Flügelschlag. Jeder sinkt 0,2 bis 1,4 m, treibt
    höchstens 0,9 m zur Seite, flackert und verglüht in 0,8 bis 2,2 s.
  - Ringpuffer: 900 Glutfunken, 160 Flammen.
- **Zeichnen:** `render/sparkles.js` zeichnet erst alles, was über dem Bild liegt (Blasen, Dampf, Kruste, Flammen),
  dann alles, was Licht dazugibt (Glitzer, Glühen, Funken, Flammenlicht). Für Glitzer und Blasen allein ändert das
  nichts: Die Bilder der Schimmerblume sind Pixel für Pixel dieselben wie in V0.3.8.
- **Klang:** `lavaBlub` (Blubbern, solange die Eule die Lavablume hält), `lavaDrop` (Zischen beim Landen, höchstens
  etwa viermal je Sekunde), `lavaHiss` (Zischen im Wasser, höchstens etwa dreimal je Sekunde) in `ui/sounds.js`.
- **Nicht gespeichert:** wie die Glitzerspur. Der Spielstand merkt sich nur die Lavablume selbst.
- **Tests:** `window.__WW_LAVA__ = false` (mit Testschalter) lässt sie weg; `tests/lib.js` tut das für alle Tests außer
  t21.

Den Umbau beschreibt `ARCHITEKTUR_PLAN.md` (7c und 7d später).
