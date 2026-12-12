# Wickwood V0.3.6 – Testbericht

Datum: 12.12.2026 · Basis: V0.3.5 · Spielverhalten wie V0.3.4/V0.3.5
Datei: `wickwood_v0.3.6.html` (203.548 Bytes, SHA-256 `3f6213eb…3c92d8`)
ZIP: `Wickwood_V0.3.6.zip` (57.424 Bytes); beide eingefroren in `tools/frozen.json`

## Was neu ist: Look 1

Nur die Optik. Welt, Flug, Landen, Fundstücke, Bewohner, Texte und Ton sind unverändert, ebenso der Spielstand.

**Licht und Schatten**

- **Mondschatten:** Häuser, Bäume, der alte Baum, Felsen und Hügel werfen Schatten in Richtung des Mondlichts. Der Mond
  steht still, darum wird die Schattenkarte einmal beim Laden gezeichnet und kostet danach pro Bild fast nichts. Die
  Schatten sind weich gefiltert und laufen am Rand der Kernwelt (±125 m) sanft aus. Im alten Baum bleibt das warme
  Laternenlicht wie bisher.
- **Kontaktschatten:** ein weicher dunkler Fleck unter der Eule, den Figuren (Nachtwächter, Müller, Fuchs, Hühner, Mäuse)
  und den Fundstücken. Unter der fliegenden Eule wird er größer und blasser, je höher sie fliegt. Das zeigt beim
  Anflug, wo sie landen wird.
- **Sanftes Leuchten (Bloom):** nur auf Fenstern, Laternen, Glühwürmchen, Mond und Sternen, nicht auf hellen Wänden.
- **Mondhof:** ein heller Ring und ein weiter, schwacher Schleier um den Mond.
- **Vignette:** die Ecken leicht dunkler.
- **Himmel:** derselbe Farbverlauf wie bisher, jetzt im Bild selbst gezeichnet (nötig für das Leuchten); auf 1/255 gleich
  dem alten Verlauf.

**Welt**

- **Gelände:** hellere und dunklere Flecken, trockene Stellen, an steilen Hängen Stein.
- **Rauch:** weiche, durchsichtige Schwaden statt grauer Kugeln; sie steigen auf, wachsen und verblassen.
- **Mäuse:** auf 45 % verkleinert, von etwa 0,7 m auf 0,3 m Länge. Das Audit fand sie etwa neunmal zu groß; echte Mäuse
  sind 8 bis 10 cm lang. Ganz so klein habe ich sie nicht gemacht, weil man sie aus der Luft sonst kaum sieht. Nur das Bild
  ist kleiner, Greifen und Reichweite sind wie vorher. Wenn du sie noch kleiner willst, ist das eine Zahl.

**Die Eule**

Gleiche Größe, Form und Gelenke wie bisher, damit jede Bewegung passt. Neu:

- glatter Körper und Kopf statt kantiger, unregelmäßiger Kugeln
- Rückengefieder aus sechs Reihen Federn, die wie Dachziegel übereinanderliegen, mit hellem Saum an der Spitze
- Flügel und Schwanz mit dunklen und hellen Bändern, Deckfedern auf den Flügeln
- Brust mit dunklen Streifen und Bändern, helles Lätzchen unter dem Gesicht
- Gesichtsschleier mit dunklerem Rand, helle Tupfen auf dem Scheitel, Federohren aus zwei Federn
- Augen, Schnabel, Krallen wie bisher

**Qualität „Niedrig“:** ohne Leuchten und Mondschatten, für schwache Handys. Kontaktschatten, Rauch, Mäuse und die neue
Eule bleiben.

**Rückfall:** Kann ein Gerät die Nachbearbeitung oder die Schattenkarte nicht, läuft das Spiel ohne sie weiter. Kann es den
neuen Shader gar nicht übersetzen, zeichnet es genau wie V0.3.5.

## Vorher und nachher

Gleiche Kamera, gleiche Spielzeit, oben vorher (V0.3.5), unten nachher (V0.3.6). Die Bilder zeichnet t19; „vorher“ ist
der alte Look aus demselben Build. Für die acht Ansichten aus t14 ist er nachweislich Pixel für Pixel gleich V0.3.4
und V0.3.5. Fünf Bilder in `vergleich/`:

| Bild | Ansichten |
|---|---|
| `vergleich/vergleich_dorf.jpg` | Dorf mit Nachtwächter; Brunnen, Fuchs, Hühner, Laternen |
| `vergleich/vergleich_baum_see.jpg` | alter Baum; Mondsee mit Mond |
| `vergleich/vergleich_muehle_ruinen.jpg` | Mühle am Fluss; Ruinen |
| `vergleich/vergleich_eule.jpg` | Eule im Nest von vorn und von hinten |
| `vergleich/vergleich_eule_fluegel.jpg` | Eule mit ausgebreiteten Flügeln; Nahaufnahme |

Dazu `vergleich/handy_start_v0.3.5.jpg` und `vergleich/handy_start_v0.3.6.jpg`: der Start wie auf deinem Handy
(915 × 412, Pixeldichte 2,625), 4 Sekunden nach „Nachtflug beginnen“, aus den ausgelieferten Dateien.

## Nachweis

Das vollständige Gate lief im Release grün: 29 Prüfungen, 127 s. Rechner: Ryzen 7 6800H, Windows 11, Chromium 148, Node 22.17.

**Wie der Look geprüft wird, ohne die Vergleiche mit V0.3.4 zu verlieren:** Der neue Shader enthält den alten Look
vollständig. Mit `#define LOOK 0` übersetzt, ist er Zeichen für Zeichen der Shader von V0.3.4 (1.471 Zeichen-Bausteine,
alle gleich). Alle Spieltests laufen im Look 1, wie ein Spieler ihn sieht. Nur der Bildvergleich t14 schaltet auf den
alten Look und muss dann Bild für Bild gleich V0.3.4 sein. Den Look 1 selbst prüft der neue Test t19.

| Prüfung | Ergebnis |
|---|---|
| Eingefrorene Versionen (V0.3.2 bis V0.3.5, HTML und ZIP) | alle 10 Dateien unverändert |
| Build zweimal gebaut, Formatierung, ESLint, Schichten (41 Module) | ok |
| Welt ohne Browser und Welt-Hash aus dem GPU-Speicher | gleich V0.3.4 |
| t1 Laden: 0 Konsolenfehler und -warnungen (mit und ohne Test-Zugang) | ok |
| t3 Bewegung, t4 Interaktion, t11 Abnahme V0.3.4, t15 Layout, t17 HUD-Texte | Build = V0.3.4, Byte für Byte: Der Look ändert nichts am Spiel |
| t14 Bilder im alten Look, 8 feste Ansichten | Build = V0.3.4, Pixel für Pixel |
| t13 Test-Zugang, t16 Exporte, t18 Klang | ok |
| **t19 Look 1** | siehe unten |

**t19 Look 1** zeichnet elf feste Ansichten (die acht aus t14 und drei Nahaufnahmen der Eule) bei angehaltener Uhr, je
einmal im Look 1 und im alten Look:

- **Jede Ansicht hat Inhalt und sieht im Look 1 anders aus** als im alten Look. Im Look 1 hat jedes Bild etwa doppelt so
  viele verschiedene Farben, zum Beispiel das Dorf 53.551 statt 28.389. Das kommt von den weichen Übergängen.
- **Wiederholbar:** Dieselbe Ansicht zweimal gezeichnet gibt dasselbe Bild.
- **Status:** Look 1, Nachbearbeitung an, Mondschatten an, Schattenkarte 2048 × 2048.
- **Qualität „Niedrig“** zeichnet anders als „Auto“ (ohne Leuchten und Mondschatten).
- **Rückfall ohne Framebuffer:** Ich habe dem Spiel vorgespielt, dass das Gerät nicht in Bilder zeichnen kann. Das Spiel
  bleibt im Look 1 ohne Leuchten und Mondschatten und meldet das genau zweimal in der Konsole, ohne Fehler.
- **Rückfall ohne Look-1-Shader:** Ich habe den neuen Shader absichtlich kaputt gemacht. Das Spiel zeichnet dann den
  alten Look, und das Bild ist genau das Bild des alten Looks.
- **Himmel:** Der neu im Bild gezeichnete Himmel weicht höchstens um 1/255 vom alten CSS-Verlauf ab, im Mittel um 0,53/255.
  Geprüft in 915 × 412, 412 × 915 und 1280 × 720.
- **0 Konsolenfehler.**

**Was ich anhand der Bilder gefunden und nachgebessert habe:**

- Die Eule war im alten Baum grau, weil der Mondschatten des Baums auf sie fiel. Im Baum gibt es jetzt keinen
  Mondschatten, dort leuchten die Laternen wie bisher.
- Schatten zu schwarz: aufgehellt.
- Rauch zu dunkel: heller und bläulicher.
- Eule zu dunkel: aufgehellt.
- Federohren wie Stacheln: breitere Federn.
- Flügel fleckig, Deckfedern im Flügel versteckt: Flügel schlanker, Deckfedern liegen jetzt obenauf.
- Eine Vergleichsansicht erwischte die Eule beim Blinzeln: Ansicht auf einen anderen Zeitpunkt gelegt.

## Leistung im Wechsel

Gemessen im Wechsel: V0.3.4 gegen V0.3.6, je 3 Läufe pro Version, jeder Lauf in einem frischen Browser.

- Szenario: Handy-Format 915 × 412, DPR 2,625, CPU 4-fach gedrosselt, Autopilot-Route etwa 65 s
- V0.3.6 läuft dabei im Look 1 mit Nachbearbeitung und Mondschatten (Qualität Auto) und mit Ton

| | FPS | Frame-Abstand p50 / p95 | JavaScript pro Frame p50 / p95 / p99 | Long Tasks | Laden | Weltaufbau |
|---|---|---|---|---|---|---|
| V0.3.4, Median aus 3 | 60,0 | 16,7 / 16,7 ms | 1,8 / 3,1 / 4,7 ms | 0 | 2.712 ms | 2.414 ms |
| V0.3.6, Median aus 3 | 60,0 | 16,7 / 16,8 ms | 2,0 / 3,5 / 5,9 ms | 0 | 2.940 ms | 2.623 ms |
| Unterschied | 0 | 0 / +0,1 ms | +0,2 / +0,4 / +1,2 ms | 0 | +228 ms (+8 %) | +209 ms (+9 %) |

Alle 6 Läufe schafften die Route vollständig, ohne Fehler. Rohdaten: `messdaten/leistung.txt`.

- **Bildrate:** bleibt bei 60, in allen drei Läufen.
- **Rechenzeit pro Bild:** +0,2 ms im Mittel, +0,4 ms bei den langsamen 5 % der Bilder. Der Wert p99 (+1,2 ms) schwankt
  stark: Bei V0.3.4 lag er zwischen 2,8 und 8,4 ms, bei V0.3.6 zwischen 5,1 und 6,6 ms.
- **Laden:** +8 %, erlaubt sind laut Roadmap 20 %. Es kosten vor allem die neue Eule (etwa 0,2 s bei gedrosselter CPU) und
  die Schattenkarte.

**Erste Messung über der Grenze:** Die erste Messung ergab +21 % Ladezeit, also knapp zu viel. Ursache waren die neuen
Shader: Das Spiel hat gewartet, bis der Browser sie übersetzt hatte. Jetzt stößt das Spiel das Übersetzen beim Start nur
an und baut währenddessen die Welt. Gleiche Kurzmessung vorher und nachher (5 Läufe, nur Laden): +17 % vorher, +4 %
nachher. Oben steht die volle Messung mit dem fertigen Stand.

**Was diese Messung nicht zeigt:** Nachbearbeitung und Schatten kosten vor allem Grafikzeit. Die Grafik des Rechners hier
(Radeon 680M) hält die 60 FPS; wie viel Luft sie dabei hat, zeigt die Messung nicht. Eine Handy-Grafik ist schwächer, und das kann ich nicht messen (siehe unten).

## Was nicht geprüft ist

- **Dein Urteil:** ob dir der Look gefällt. Das kann nur ein Mensch entscheiden; ich habe die Bilder angesehen und
  nachgebessert (Eule heller, breitere Federohren, schlankere Flügel mit sichtbaren Deckfedern, Rauch heller, Schatten
  etwas weicher), aber nicht auf einem echten Bildschirm neben dir.
- **Dein Handy:** Die Messung lief auf einem Rechner mit gedrosselter CPU. Die Grafikkarte eines Handys ist viel
  schwächer; Nachbearbeitung und Schatten kosten dort Grafikzeit, die ich nicht messen kann. Ziel laut Roadmap: höchstens
  8 ms Renderzeit (per Chrome-Fernanalyse). Wenn es ruckelt: Qualität „Niedrig“, und sag mir Bescheid.
- **Andere Browser:** nur Chromium geprüft, nicht Safari und Firefox.
- **Roadmap-Punkt 5 nur zur Hälfte:** Die Farbflecken im Gelände sind da. Die exakten weichen Normalen fehlen: Sie
  würden die Weltgeometrie ändern und damit den Welt-Fingerabdruck, an dem das Gate hängt. Das kommt in einem eigenen
  Schritt.
- **Die Eule ist im Code gebaut**, nicht in Blender.

## Was du testen kannst

1. Die Vergleichsbilder in `vergleich/` ansehen.
2. Auf dem Handy: Start, eine Runde ums Dorf, tief über die Häuser fliegen (Schatten, leuchtende Fenster), zum Mondsee
   (Mondhof), im Nest sitzen und die Eule von hinten ansehen (Rückengefieder).
3. Läuft es flüssig? Wenn nicht: „Qualität: Niedrig“ antippen und sagen, ob es dann besser ist.
4. Sag mir, was dir gefällt und was nicht: zu dunkel, zu viel Leuchten, Schatten zu hart, Eule, Rauch, Mäuse. Jeder Punkt
   ist ein eigener Regler.

- V0.3.6: https://emfau88.github.io/wickwood/Wickwood_V0.3.6/wickwood_v0.3.6.html
- V0.3.5 zum Vergleich: https://emfau88.github.io/wickwood/Wickwood_V0.3.5/wickwood_v0.3.5.html
