# Tests (Fundament)

Voraussetzung: Node.js ab 22.2, einmal `npm ci` (esbuild, Prettier, ESLint, nur zur Entwicklung) und Playwright mit Chromium (`npm i -g playwright`, oder lokal; `lib.js` findet beides).

```
npm test             # alles: schnelle Prüfungen + Browser-Tests, etwa 140 s
npm run test:fast    # nur ohne Browser, etwa 2 s
npm run build        # nur bauen: dist/wickwood.html und dist/wickwood.pure.html
npm run test:perf    # Leistung im Wechsel gegen V0.3.4, etwa 5 min, nur bei ruhigem Rechner (siehe unten)
```

## Was das Gate prüft (`run.js`)

Anker ist die eingefrorene `Wickwood_V0.3.4/wickwood_v0.3.4.html`.

**Ton (ab V0.3.5):** Alle Tests außer t18 laufen mit der Spieler-Einstellung „Ton aus“ (`lib.js` setzt
`wickwood.sound.v1 = 'off'` vor dem Laden). Dann startet das Spiel ohne Ton und zeigt „Ton an“ wie V0.3.4, und alle
Vergleiche mit der Referenz bleiben gültig. Dass der Ton am Spiel nichts ändert, zeigt t18. Browser ohne Testschalter
(t1 „ohne Hook“) bekommen die Einstellung nicht und laufen mit Ton wie bei einem Spieler. `perf.js` misst mit Ton.

**Look (ab V0.3.6):** Alle Tests laufen im Look 1, wie ein Spieler ihn sieht. Bewegung, Interaktion, Layout und HUD-Texte
gleichen der Referenz trotzdem Byte für Byte: Der Look ändert nichts am Spiel. Nur der Bildvergleich t14 stellt vor jedem
Bild `graphics.look = 0` ein; dann zeichnet der Build mit demselben Shader wie V0.3.4 und muss Bild für Bild gleich sein.
Look 1 selbst prüft t19. `perf.js` misst Look 1.

**Schimmerblume (ab V0.3.7):** Alle Tests außer t20 laufen ohne die Blume (`lib.js` setzt `window.__WW_FLOWER__ = false`
vor dem Laden; das Spiel beachtet den Schalter nur zusammen mit `__WW_TEST__`). Dann hat die lebendige Welt dieselben
fünf Fundstücke wie V0.3.4, und alle Vergleiche mit der Referenz bleiben gültig. Dass die Blume am Spiel nichts ändert,
zeigt t20 (Teil E). `perf.js` misst wie ein Spieler mit der Blume am Baum; `perf.js --blume` fliegt die ganze Route mit der
Blume in den Krallen (Glitzer und Blasen).

**Lavablume (ab V0.3.8):** Ebenso laufen alle Tests außer t21 ohne die Lavablume (`window.__WW_LAVA__ = false`). So bleibt
auch t20 genau so, wie es für V0.3.7 nachgewiesen ist. t21 lädt die Bildhilfen aus t20 und schaltet danach die
Schimmerblume wieder ab (`withFlower(false)`); nur Teil F2 holt beide Blumen ins Nest. `perf.js` misst mit beiden Blumen an
ihrem Platz; `perf.js --lava` fliegt die ganze Route mit der Lavablume in den Krallen; mit `--beide` trägt sie auch die Referenz
(sinnvoll ab V0.3.8 als Referenz), so misst der Vergleich nur, was sich an der Lava geändert hat.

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
| t17 HUD-Texte | nach 57 festen Aktionen (Greifen, Ablegen, Nest, Schlüssel, Fuchs, Ruf, Ansicht, Qualität, Landen, Heimkehr) Inhalt aller HUD-Felder; Build Byte für Byte gleich der Referenz und `golden/v0.3.4/texts.json` |
| t13 Test-Zugang | ohne Schalter kein `window.__ww` und keine Zeitmarken; mit Schalter alle 51 Namen, 7 Zeitmarken in Reihenfolge, Zufallsfolge wie die Sollwerte |
| t16 Exporte | nach dem Start ist kein exportierter Wert eines Moduls `undefined` (ein `init…()` vergessen oder zu spät) |
| t18 Klang (ab V0.3.5, nur Build) | 29 feste Aktionen bei angehaltener Uhr einmal mit „Ton aus“ und einmal mit Ton: Eule, Kamera, lebendige Welt und HUD danach jeweils gleich (der Ton ändert nichts am Spiel); mit Ton alle 17 Klangarten gespielt (Flügel, Abheben, Landen, Schritte, Anstoßen, Greifen, Loslassen, Nest, Schlüssel, Krallenstoß, Fuchs, Ruf, Heimkehr, Hühner, Maus, Mühle, Frosch), Hintergrundspuren mit Pegel, höchstens 28 Stimmen, 0 Konsolenfehler; „Ton aus“ wird gemerkt und gilt nach Neuladen; alle Klänge offline gerechnet ohne Übersteuerung und ungültige Werte |
| t19 Look 1 (ab V0.3.6, nur Build) | elf feste Ansichten (die acht aus t14 und drei Nahaufnahmen der Eule) im Look 1 und im alten Look: jede mit Inhalt, Look 1 überall anders als der alte Look, wiederholbar, Qualität Niedrig anders als Auto; Rückfall, wenn Framebuffer nicht gehen (weiter im Look 1 ohne Nachbearbeitung und Mondschatten, genau zwei Warnungen) und wenn der Shader von Look 1 nicht übersetzt (alter Look, Bild gleich dem alten Look); Himmel aus `sky.frag.glsl` gleich dem CSS-Verlauf `#sky` (höchstens 1/255, drei Größen); 0 Konsolenfehler. Schreibt `look1_*.png` und `look0_*.png` |
| t20 Schimmerblume (ab V0.3.7, nur Build) | A: die Blume steht frei auf dem Boden vor dem alten Baum und ist greifbar; B: Glitzer und Blasen entstehen nur im Flug mit der Blume (nicht ohne Blume, nicht im Sitzen und Watscheln), so viele wie eingestellt (Gleiten, Flügelschlag, Qualität Niedrig halb so viele); C: jedes Teilchen landet auf dem Boden, Dach oder Fels darunter (höchstens 1 cm daneben), fällt so langsam wie eingestellt, ist nie unter dem Boden und liegt danach still, auch nach dem Loslassen und 60 s weiter; D: Obergrenze 6000 Glitzer und 400 Blasen, danach ersetzen neue die ältesten; E: zwei Seiten, eine mit und eine ohne Blume, gleicher Ablauf (an der Blume greifen, 6 s fliegen, Feder ins Nest): Eule, Kamera, Bewohner, Tiere und andere Fundstücke gleich; F: ein Spielstand ohne Blume lädt mit Blume wie ohne, die Blume kommt auf ihren eigenen Platz im Nest; G: nach dem Neuladen keine Teilchen mehr, Blume weiter im Nest, Spielstand weiter Version 1; H: 0 Konsolenfehler. Schreibt `blume_*.png` und `res_flower.json` |
| t21 Lavablume (ab V0.3.8, nur Build; Schweif ab V0.3.9) | A: die Lavablume steht frei auf dem Boden im Steinkreis der Vergessenen Ruinen und ist greifbar; B: Tropfen, Glutfunken und Flammen entstehen nur im Flug mit ihr (nicht ohne, nicht im Sitzen und Watscheln), so viele wie eingestellt (Tropfen Gleiten 10/s, Flügelschlag 24/s; Glutfunken 90/220; Flammen 40/80; Niedrig halb so viele), kein Glitzer dabei; C: jeder Tropfen fällt fast senkrecht (höchstens 40 cm Drift), immer schneller (Fallzeit aus der Höhe), landet auf Boden, Dach, Fels oder Wasser darunter (höchstens 1 cm daneben) und liegt danach still, auch nach dem Loslassen und 60 s weiter; ins Wasser fallende sind eigene Tropfen, die dort erlöschen, mit je 3 Dampfwolken; jede Landung wird genau einmal gemeldet; Glutfunken und Flammen bleiben in ihren Grenzen (Sinken, Steigen, Drift, Lebenszeit); D: Obergrenze 2000 Tropfen, 60 im Wasser, 180 Dampfwolken, 900 Glutfunken, 160 Flammen, danach ersetzen neue die ältesten; E: zwei Seiten, mit und ohne Lavablume, gleicher Ablauf (an ihr greifen, 6 s übers Dorf fliegen, Feder ins Nest): Eule, Kamera, Bewohner, Tiere und andere Fundstücke gleich; F: ein Spielstand ohne Lavablume lädt mit ihr wie ohne, sie kommt auf ihren eigenen Nestplatz (108°), auch ohne Schimmerblume; F2: mit beiden Blumen liegen beide auf ihren Plätzen; G: nach dem Neuladen keine Tropfen, Pfützen und Dampf mehr, Lavablume weiter im Nest, Spielstand weiter Version 1; H: mit Ton spielen Blubbern, Tropfen und Zischen; 0 Konsolenfehler. Schreibt `lava_*.png` und `res_lava.json` |

Ergebnisse und Protokolle jedes Laufs: `tests/out/ref/` und `tests/out/dist/` (nicht im Git).

## Leistung im Wechsel (`perf.js`)

```
npm run test:perf                 # = node tests/perf.js: Referenz, Build, Referenz, Build
node tests/perf.js --rounds 3     # 3 Läufe je Ziel
node tests/perf.js --self         # Referenz gegen Referenz: wie stark die Messung von selbst streut
```

**Nur bei ruhigem Rechner messen:** keine anderen Tests, Builds, Downloads oder Videos, Netzteil angeschlossen.
Ein Hintergrundprogramm verschiebt die Werte stärker als die meisten Codeänderungen.

Szenario wie `phone_cpu4x_vsync` aus `audit/tests/t6_perf.js`: Handy-Querformat 915×412, DPR 2,625, CPU 4× gedrosselt,
ein Autopilot fliegt eine feste Route von etwa 65 s. Jeder Lauf startet einen eigenen Browser. Referenz (V0.3.4 mit Test-Zugang
aus `ref-instrument.js`) und Build (`dist/wickwood.html`, vorher frisch gebaut, mit Testschalter) laufen abwechselnd,
damit langsame Schwankungen des Rechners beide gleich treffen.

| Spalte | Bedeutung |
|---|---|
| FPS | mittlere Bildrate auf der Route (mit Vsync höchstens 60) |
| Int p50 / p95 | Abstand zweier Frames in ms |
| JS p50 / p95 / p99 | JavaScript-Zeit je Spiel-Frame in ms, gemessen mit einer Hülle um `requestAnimationFrame` (Spielcode unverändert). Solange die Bildrate bei 60 liegt, ist das die aussagekräftigste Zahl |
| Long | Long Tasks (über 50 ms) während der Route; der Weltaufbau beim Laden zählt nicht mit |
| Laden | Seitenaufruf, bis der Test-Zugang bereit ist, in ms |
| Welt | Zeitmarken `ww:start` bis `ww:living1` in ms |

Ausgabe: eine Zeile je Lauf, Median je Ziel und die Differenz Build minus Referenz. Alle Werte, dazu Spanne je Ziel,
Prozessor und Chromium-Version, stehen in `tests/out/perf.json`. Ein Lauf, der die Route nicht beendet oder einen Seitenfehler hat,
wird als UNGÜLTIG gemeldet (Exit-Code 1). Sonst urteilt `perf.js` nicht: Die Toleranz für das Gate (ARCHITEKTUR_PLAN.md 4.3)
wird aus mehreren `--self`-Läufen abgeleitet.

Die JS-Zeiten kommen in Schritten von 0,1 ms, weil Chromium `performance.now()` für `file://`-Seiten auf 100 µs vergröbert.
Bei rund 3.900 Frames je Lauf sind p50 und p95 trotzdem brauchbar; Unterschiede unter 0,1 ms sind nicht messbar.

Erste Messung (11.12.2026, Ryzen 7 6800H, Chromium 148, je 2 Läufe; ein fremdes Hintergrundprogramm zog etwa 1 von 16 Kernen):

| | JS p95 je Lauf | JS p95 Median, Differenz | Welt Median, Differenz |
|---|---|---|---|
| Referenz gegen Build | Ref 3,6 / 4,1 ms, Build 3,8 / 3,7 ms | Build − Ref: −0,10 ms | +229 ms |
| `--self` (Referenz gegen Referenz) | Ref 4,4 / 3,0 ms, Ref2 3,7 / 4,0 ms | +0,15 ms | +363 ms |

Alle Läufe 60 FPS (59,4 bis 60), Route vollständig. Der Unterschied Build zu Referenz liegt innerhalb der Streuung derselben Datei.
Dieselbe Datei schwankt von Lauf zu Lauf um bis zu 1,4 ms (JS p95) und 300 bis 600 ms (Laden, Welt). Eine Gate-Schwelle
muss darüber liegen, oder es braucht mehr Runden und einen ruhigeren Rechner.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `run.js` | das Gate |
| `perf.js` | Leistung im Wechsel, Referenz gegen Build (nicht Teil des Gates) |
| `lib.js` | Browser starten, Seite öffnen, Testschalter setzen, Uhr anhalten |
| `ref-instrument.js` | macht aus einer eingefrorenen Einzeldatei die Referenz mit Test-Zugang (gleiche sechs Textstellen wie `audit/tests/instrument.js`) |
| `browser/t1 … t12` | Kopien aus `audit/tests/`, nur `require('../lib')` angepasst; t3, t4, t11 halten zusätzlich die Uhr an |
| `browser/t13_hook.js` | neu: prüft den eingebauten Test-Zugang |
| `browser/t14_images.js` | neu: Bildvergleich an acht festen Kamerapositionen im alten Look, siehe unten |
| `browser/views.js` | die festen Ansichten für t14 und t19 |
| `browser/t19_look.js` | neu (V0.3.6): Look 1, siehe Tabelle oben |
| `browser/t20_flower.js` | neu (V0.3.7): Schimmerblume, siehe Tabelle oben |
| `browser/t21_lava.js` | neu (V0.3.8): Lavablume, siehe Tabelle oben |
| `browser/t15_layout.js` | neu: Lage, Größe und berechneter Stil jedes HTML-Elements (Handy und Rechner, vor und nach dem Start), bei angehaltener Uhr |
| `browser/t17_texts.js` | neu: HUD-Texte bei angehaltener Uhr, Frame für Frame (siehe `golden/v0.3.4/README.md`) |
| `browser/t18_sound.js` | neu (V0.3.5): Klang, siehe Tabelle oben; baut für den Offline-Teil `src/ui/sounds.js` mit esbuild in eine Prüfseite |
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
- Fest eingestellt: 960 × 540 Pixel, DPR 1, Qualität Auto, Skalierung 1, keine adaptive Auflösung, kein Ton, alter Look
  (`graphics.look = 0`, ab V0.3.6; die Referenz kennt das Feld nicht und zeichnet ohnehin so).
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
