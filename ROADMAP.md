# Wickwood – Roadmap

Stand: 12.12.2026. Grundlage: Übergabe-Roadmap, ergänzt um die Befunde aus `audit/AUDIT_V0.3.2.md` und den Look-Test V3 (`experimente/look-test_v3/`).

Grundregel: Jeder Schritt endet mit einer spielbaren HTML-Datei plus ZIP, Vorher/Nachher-Bildern, Testbericht und einem Handy-Test durch dich. Erst danach beginnt der nächste Schritt.

## Erledigt

| Version | Inhalt | Nachweis |
|---|---|---|
| V0.3.2 | Referenzstand aus der Übergabe, unverändert | `audit/AUDIT_V0.3.2.md` |
| V0.3.3 | Farblook V3 (von dir am 11.12.2026 gewählt): Farbtonkontrast, farbiges Himmelslicht, weniger Nebel, wärmere Lichter, Vignette. Welt, Flug und Speicherstand sind identisch. | `Wickwood_V0.3.3/TESTBERICHT.md` |
| V0.3.4 | Foundation Polish, auf deinen Wunsch vor dem Fundament: Gegenstände bleiben greifbar (auch alte Spielstände), Pfeiler, Mondinsel und Höhleneingang sind Landeplätze, Nestanflug ohne Hängenbleiben, ruhige Kamera, klarerer Landehinweis. „Heimkehr“ ist noch unverändert. | `Wickwood_V0.3.4/TESTBERICHT.md` |
| V0.3.4-src | Fundament: dasselbe Spiel, aus 36 Modulen in `src/` gebaut, mit Regressions-Gate (`npm test`) | `Wickwood_V0.3.4-src/TESTBERICHT.md` |
| V0.3.5 | Klang 1, auf deinen Wunsch vor dem Look: Wind, Grillen, Wasser, Mühle, Hühner, Frösche, Flügelschläge, Landen nach Untergrund, Schritte, Greifen, Nest, Schlüssel, Fuchs, Eulenruf, Heimkehr. Alles im Browser erzeugt, ohne Sounddateien. Ton startet mit dem Spiel, „Ton aus“ wird gemerkt. | `Wickwood_V0.3.5/TESTBERICHT.md` |
| V0.3.6 | Look 1: Mondschatten von Häusern, Bäumen und Hügeln, Kontaktschatten unter Eule, Figuren und Gegenständen, sanftes Leuchten (Bloom) auf Fenstern, Laternen, Glühwürmchen und Mond, Mondhof, Vignette, Farbflecken im Gelände, weicher Rauch, kleinere Mäuse, neue Eule (glatt, geschichtete Rückenfedern, gebänderte Flügel und Schwanz, gestreifte Brust). Spielverhalten unverändert. | `Wickwood_V0.3.6/TESTBERICHT.md` |
| V0.3.7 | Schimmerblume, auf deinen Wunsch vor V0.4: eine Regenbogenblume vor dem Eingang des alten Baums. Wer sie im Flug trägt, streut Glitzer und Seifenblasen, die langsam zu Boden fallen und liegen bleiben (bis zum Neuladen). Sonst ist das Spiel unverändert. | `Wickwood_V0.3.7/TESTBERICHT.md` |
| V0.3.8 | Lavablume, der erste von vier Schritten zu Feuer und Zerstörung (dein Wunsch vom 12.12.2026): eine glühende Blume im Steinkreis der Vergessenen Ruinen. Wer sie im Flug trägt, lässt glühende Tropfen fallen; sie werden zu Pfützen, die abkühlen, und zischen im Wasser (bis zum Neuladen). Noch brennt nichts. | `Wickwood_V0.3.8/TESTBERICHT.md` |
| V0.3.9 | Lavaschweif, auf dein Urteil „gar nicht spektakulär“: ein Feuerschweif aus Flammen und Glutfunken hinter der Lavablume, viel mehr Tropfen und größere Lachen, die etwa eine Minute glühen, sodass am Boden eine glühende Spur bleibt. Noch brennt nichts. | `Wickwood_V0.3.9/TESTBERICHT.md` |

## Übersicht

| # | Version | Ziel | Was du danach siehst | Deine Entscheidung danach |
|---|---|---|---|---|
| 1 | ~~V0.3.4-src~~ | ~~Fundament~~ | erledigt am 11.12.2026, siehe oben | Verhalten von „Heimkehr“ (offen aus V0.3.4) |
| 2 | ~~V0.3.4~~ | ~~Nachgewiesene Fehler beheben~~ | erledigt am 11.12.2026, siehe oben | – |
| 3 | ~~V0.3.5 „Klang 1“~~ | ~~Klänge und Hintergrund~~ | erledigt am 12.12.2026, siehe oben | dein Urteil nach dem Hören (Hörproben-Seite und im Spiel) |
| 4 | ~~V0.3.6 „Look 1“~~ | ~~Licht, Schatten, Eule~~ | erledigt am 12.12.2026, siehe oben | von dir abgenommen am 12.12.2026 („ist ok“) |
| 4b | ~~V0.3.7 „Schimmerblume“~~ | ~~Blume mit Glitzer- und Blasenspur~~ | erledigt am 12.12.2026, siehe oben | dein Urteil auf dem Handy: Aussehen, Menge, flüssig? |
| 4c | ~~V0.3.8 „Lavablume“~~ | ~~Blume mit Lavatropfen, Pfützen, Dampf~~ | erledigt am 12.12.2026, siehe unten | dein Urteil: „gar nicht spektakulär“ |
| 4c2 | ~~V0.3.9 „Lavaschweif“~~ | ~~Feuerschweif, viel mehr Tropfen, glühende Spur am Boden~~ | erledigt am 12.12.2026, siehe unten | dein Urteil: „gefällt mir“ |
| 4d | V0.3.10 „Feuer 1: Häuser“ | Häuser brennen, Feuer springt über, Einsturz, Ruinen | ein Dorf, das abbrennen kann | dein Urteil auf dem Handy |
| 4e | V0.3.11 „Feuer 2: Bäume“ | Bäume brennen, Funkenflug in den Wald, Grenzen | ein Wald, der brennen kann | dein Urteil auf dem Handy |
| 4f | V0.3.12 „Feuer 3: Bewohner und Tiere“ | Flucht, Verbrennen, Folgen | Bewohner und Tiere fliehen oder verbrennen | dein Urteil auf dem Handy |
| 5 | V0.4 | Gameplay Discovery | Eine spielbare Nacht (Konzept „Nachtbote“) | Go/No-Go für das Konzept |
| 6 | V0.5 | Identität und Progression | Mehrere Nächte, Beziehungen, das Nest als Spiegel | Umfang für die Produktion |
| 7 | V0.6 „Look 2“ | Welt und Optik ausbauen | Vegetation, Landmarken, Ersatz der Platzhalter, Klang 2 (Musik, Stimmen der Bewohner) | Inhalt für V1.0 |
| 8 | V0.7–0.9 | Produktion und Feinschliff | Onboarding, Einstellungen, Balancing, Tests | Plattform und Veröffentlichung |
| 9 | V1.0 | Veröffentlichung | Browser, Spieleportale, eventuell Android | – |

## 1 · V0.3.4-src – Fundament (ohne sichtbare Änderung, abgelegt am 11.12.2026)

- Erledigt: Git-Repository (github.com/emfau88/wickwood), GitHub Pages als Playlink, jede Version als Tag.
- Code in Module aufgeteilt, Shader als eigene `.glsl`-Dateien. Ein Build erzeugt `dist/wickwood.html` plus ZIP, ohne Laufzeit-Abhängigkeiten.
- Die Audit-Tests werden zur Regressionssuite (`npm test`).
- Ablauf nach [`ARCHITEKTUR_PLAN.md`](ARCHITEKTUR_PLAN.md). Stand 11.12.2026: Schritte 0 bis 6, 7a, 7b und 8 erledigt; abgelegt als `Wickwood_V0.3.4-src/` (siehe [Testbericht](Wickwood_V0.3.4-src/TESTBERICHT.md)). 36 ES-Module in 7 Schichten, Build mit esbuild, lesbare Shader mit `#include`, Farbpalette und Inhalte als Daten, Gate mit 27 Prüfungen. Offen und verschoben (Entscheidung 4): 7c (Weltfabrik in Bauphasen) und 7d (`Living` teilen).
- **Offen:** dein Handy-Vergleich V0.3.4 gegen V0.3.4-src.
- **Abnahme:**
  - identische Welt (213.649 Dreiecke, gleicher Vertexpuffer-Hash wie V0.3.4)
  - identische Bewegungsspuren
  - Handy-Test: Das Spiel verhält sich wie vorher
- **Warum zuerst:** Die Look-Arbeit findet fast komplett im Shader statt. In einer Datei mit 4.000-Zeichen-Zeilen ist das fehleranfällig; als eigene Shader-Datei ist es sauber.

## 2 · V0.3.4 – Foundation Polish (erledigt)

Umgesetzt wie unten beschrieben, Ergebnisse im Testbericht. Offen ist nur „Heimkehr“, weil das deine Entscheidung braucht.


- **Kollisionsmodell:** Jedes Hindernis hat zugleich „fest“ und „Oberseite“. Gegenstände gehen nicht mehr verloren, und die Eule kann auf Ruinenpfeilern und der Mondinsel landen.
- **Nest:** Der Anflug durchs Portal landet im Nest, und „Landen“ bevorzugt in Baumnähe das Nest.
- **Kamera:** keine harten Sprünge an Hindernissen.
- **Landehinweis:** wird ehrlich formuliert, oder die Landeregel wird vereinheitlicht.
- **Heimkehr:** nach deiner Entscheidung.
- **Abnahme:** wie in Abschnitt 5 des Audits, AP2.

## 3 · V0.3.5 „Klang 1“ (erledigt am 12.12.2026)

- Alle Klänge entstehen im Browser (Web Audio), ohne Sounddateien und ohne externe Abhängigkeiten. Die Datei bleibt offline spielbar.
- Hintergrund: Wind (leiser als in V0.3.4, abhängig von Tempo und Höhe), Grillen (leiser in großer Höhe), Wasser am Mondsee und am Fluss, die Mühle mit Schaufelrad, Hühner am Hühnerplatz, Frösche am See. Alles kommt von seinem Ort, links oder rechts.
- Ereignisse: Flügelschläge im Takt des Bildes, Abheben, Landen je nach Untergrund (Nest, Ast, Dach, Stein, Boden), Schritte, Anstoßen, Greifen (Gegenstand, Schlüssel, Maus), Loslassen, Ablegen im Nest, Schlüssel zurück, Krallenstoß, Fuchs, erschreckte Hühner und Mäuse, Eulenruf mit Echo, Heimkehr.
- Ton startet mit „Nachtflug beginnen“. „Ton aus“ wird gemerkt und gilt beim nächsten Start weiter.
- Hörproben zum Antippen: `experimente/klang_v1/klangproben.html`.
- **Offen für dich:** Klingt es gut? Was ist zu laut, zu leise, zu künstlich? Danach Feinschliff oder später Klang 2 (Musik, Bewohner) in V0.6.

## 4 · V0.3.6 „Look 1“ – Hochwertigere Märchennacht (erledigt am 12.12.2026)

Umgesetzt: Punkte 2, 3, 4 und 6 ganz, Punkt 5 zur Hälfte (Farbflecken nach Neigung, Höhe und Rauschen; die exakten weichen Normalen nicht, sie würden die Weltgeometrie ändern). Die Eule ist im Code gebaut, nicht in Blender. Ergebnisse und Messwerte im Testbericht.

- **Abgenommen:** Du hast Look 1 am 12.12.2026 auf dem Handy angesehen und für gut befunden („ist ok“).

Ursprünglicher Plan:

Alle Punkte gelten unabhängig vom späteren Spielkonzept: Dorf, Baum und Eule bleiben in jedem Konzept erhalten. Reihenfolge nach Nutzen pro Aufwand:

1. **Farbe und Licht:** mit V0.3.3 erledigt (Look V3). Die Palette steht seit dem Fundament als `PALETTE` in `src/core/config.js`.
2. **Post-Pass** (ein zusätzlicher Bildschirm-Durchgang):
   - Tone Mapping und Farbkorrektur (kühle Schatten, warme Lichter)
   - dezentes Bloom nur auf Fenstern, Laternen, Mond und Glühwürmchen
   - Mondhof und Vignette
   - Auf der Qualitätsstufe „Niedrig“ ist Bloom abschaltbar
3. **Schatten:**
   - Kontaktschatten unter Eule, Figuren und Gegenständen
   - Mondschatten für Häuser, Bäume und den alten Baum: Der Mond bewegt sich nicht, deshalb wird die Shadow-Map **einmal beim Laden** berechnet. Das kostet pro Frame fast nichts.
4. **Eule:**
   - Rückengefieder aus geschichteten Federn statt Stein-Ellipsoiden, weiche Silhouette, keine Pol-Artefakte
   - Gefiederzeichnung über Vertexfarben
   - eventuell in Blender modelliert und kompakt eingebettet
5. **Gelände:** exakte weiche Normalen aus der Höhenfunktion und Farbflecken nach Neigung, Höhe und Rauschen.
6. **Schnelle Platzhalter-Ersetzungen:** weicher Rauch, Mondhof, Mausgröße (heute etwa neunmal zu groß).

**Abnahme:**
- Vergleichsbilder von festen Kamerapositionen (die 5 aus dem Look-Test plus Nest, Baumhöhle und See) und dein Urteil auf dem Handy
- 60 FPS bei 4-facher CPU-Drosselung; Renderzeit auf deinem Handy höchstens 8 ms (gemessen per Chrome Remote Debugging)
- Ladezeit höchstens 20 % länger
- alle Bewegungs- und Interaktionstests unverändert grün

## 4b · V0.3.7 „Schimmerblume“ (erledigt am 12.12.2026)

Dein Wunsch vom 12.12.2026, eingeschoben vor V0.4. Plan und Entscheidungen: [`PLAN_SCHIMMERBLUME.md`](PLAN_SCHIMMERBLUME.md).

- Die Blume steht vor dem Eingang des alten Baums und ist ein Fundstück wie die anderen: greifen, tragen, fallen
  lassen, ins Nest legen. Im Look 1 wandern ihre Farben durch den Regenbogen.
- Solange die Eule sie im Flug trägt, entstehen Glitzer und Seifenblasen (mehr beim Flügelschlag). Sie fallen langsam
  auf Boden, Dächer, Felsen oder Wasser und bleiben liegen. Höchstens 6000 Glitzer und 400 Blasen; danach verblassen die
  ältesten.
- Nach dem Neuladen ist die Spur weg (deine Entscheidung). Spielstand und Spielverhalten sind sonst unverändert.
- **Offen für dich:** Gefällt dir die Blume und die Spur auf dem Handy, und läuft es flüssig?

## 4c–4f · V0.3.8 bis V0.3.12 „Lavablume und Feuer“

Dein Wunsch vom 12.12.2026, eingeschoben vor V0.4. Plan und Entscheidungen: [`PLAN_LAVABLUME.md`](PLAN_LAVABLUME.md).
Deine Entscheidungen: Nach dem Neuladen ist alles wieder aufgebaut (nichts wird gespeichert), Dorfbewohner können
verbrennen, Häuser und Bäume brennen, Lava schadet der Eule nicht.

- **V0.3.8 „Lavablume“ (erledigt am 12.12.2026):** die Lavablume im Steinkreis der Vergessenen Ruinen, ein Fundstück wie
  die anderen mit eigenem Nestplatz. Im Flug tropft sie glühende Lava: mehr beim Flügelschlag, die Tropfen fallen immer
  schneller und landen als Pfützen, die in etwa einer halben Minute zu dunkler Kruste abkühlen. Im Wasser zischen sie
  und dampfen. Blubbern, Zischen und Dampfen sind zu hören. Noch brennt nichts; jede Landung wird aber schon gemeldet,
  damit das Feuer dort ansetzen kann.
  - **Dein Urteil:** „gar nicht spektakulär“, kein Schweif wie bei der Schimmerblume. Daraus wurde V0.3.9.
- **V0.3.9 „Lavaschweif“ (erledigt am 12.12.2026):** hinter der Blüte ein Feuerschweif aus Flammen (40 bis 80 je
  Sekunde) und Glutfunken (90 bis 220), die in der Luft vergehen. Dazu 10 bis 24 Tropfen je Sekunde statt 2,5 bis 7;
  die Lachen sind größer und glühen etwa eine Minute, sodass am Boden eine glühende Spur bleibt.
  - **Dein Urteil (12.12.2026):** „ja gefällt mir“. Seitdem steht V0.3.9 auf der Startseite und im README als beste
    Version; der feste Link `https://emfau88.github.io/wickwood/spielen/` führt immer zur besten Version.
  - **Vor V0.3.10 zu klären:** Bei so vielen Tropfen trifft ein Flug übers Dorf viele Dächer. Zündet jeder Tropfen auf
    einem Dach oder nur manche?
- **V0.3.10 „Feuer 1: Häuser“:** Häuser fangen Feuer, das Feuer springt von Haus zu Haus, Einsturz, Ruinen.
- **V0.3.11 „Feuer 2: Bäume“:** Bäume brennen, Funkenflug vom Dorf in den Wald; der alte Baum bleibt verschont.
- **V0.3.12 „Feuer 3: Bewohner und Tiere“:** Flucht, Verbrennen, Asche und die Folgen im Spiel.

## 5 · V0.4 – Gameplay Discovery („Der Nachtbote“, nach deiner Konzeptentscheidung)

- **Umfang:** eine Nacht von 10–15 Minuten mit 3 Bewohnern, 4–5 Gegenständen auf Fensterbänken und 1 Geheimnis; danach eine Zusammenfassung im Morgengrauen und sichtbare Folgen in der nächsten Nacht.
- **Grenzen:** keine Dialogbäume, keine Inventar-Oberfläche.
- **Abnahme:**
  - mindestens 3 unterschiedliche Ausgänge, die nur durch Handlungen entstehen
  - die Folgen sind in der Welt sichtbar
  - dein Go/No-Go nach mindestens 3 Durchgängen

## 6–9 · Danach

Diese Phasen folgen der Übergabe-Roadmap. Sie werden erst konkretisiert, wenn V0.4 trägt.

## Ausdrücklich noch nicht

- Weltvergrößerung, Tag/Nacht-Zyklus, Wetter
- Kampf und Lebenspunkte, Skilltree, Inventar-Oberfläche, Dialogbäume
- Base-Building, weitere Eulenarten
- Android-Verpackung, Monetarisierung, Engine-Wechsel
