# Wickwood V0.3.4-src – Testbericht

Datum: 11.12.2026 · Basis: V0.3.4 (SHA-256 `8a8112e5…4fd9275f`, unverändert)
Datei: `wickwood_v0.3.4-src.html` (150.494 Bytes, SHA-256 `437442e2…c0c8d1d55`)
ZIP: `Wickwood_V0.3.4-src.zip` (42.099 Bytes, SHA-256 `796c2f5a…a2fe2409b720`); beide eingefroren in `tools/frozen.json`

## Was das ist

Dasselbe Spiel wie V0.3.4, nur anders gebaut. Statt einer einzigen Datei mit 979 Zeilen gibt es jetzt den Quelltext
in `src/`. Daraus erzeugt `npm run release` diese Datei:

- **36 Module in 7 Schichten** (Kern, Grafik, Welt und Eule, Simulation, Lebewesen, Anzeige, Start).
  Dazu kommt `content/` mit reinen Daten: Orte, Häuser, Laternen, Wege, Bewohner mit Routen, Gegenstände und alle
  Spielertexte.
- **Lesbare, kommentierte Shader** mit `#include`. Weitere Programme für Bloom oder Schatten baut eine einzige Funktion.
- **Farbpalette an einer Stelle:** `PALETTE`, 102 Farben. Die Form des alten Baums steht ebenfalls an einer Stelle
  (`CONFIG.tree`).
- **Regressions-Gate** (`npm test`, 27 Prüfungen). Es prüft jede Änderung gegen die eingefrorene V0.3.4.

**Im Spiel ändert sich nichts** außer dem Schriftzug „0.3.4-src“ im Untertitel und auf dem Startbildschirm.
Gleich bleiben:

- Welt, Steuerung und Verhalten
- der Spielstand (`wickwood.living.v1`): V0.3.4 und V0.3.4-src teilen ihn sich

**Warum die Datei größer ist** (150.494 statt 115.095 Bytes):

- Der Code ist jetzt lesbar formatiert.
- Der Test-Zugang kommt mit. Er ruht, solange eine Seite nicht vor dem Laden `window.__WW_TEST__ = true` setzt; das tun
  nur die Tests.

## Nachweis: Gate

Das vollständige Gate lief zweimal grün: einmal im Release selbst und einmal für diesen Bericht.
27 Prüfungen, 93 s. Rechner: Ryzen 7 6800H, Windows 11, Chromium 148 (D3D11), Node 22.17.

**So funktioniert es:** Jeder Browser-Test läuft im selben Durchgang zweimal: gegen die eingefrorene V0.3.4 (Referenz)
und gegen den Build. Verglichen werden die Ergebnisdateien Byte für Byte.

**Die Gate-Kopie:** Der Build für die Tests trägt den Versionstext „0.3.4“ wie die Referenz, sonst wäre das Layout
nicht vergleichbar. Eine eigene Prüfung zeigt, dass sich diese Kopie von der Auslieferung nur an den Stellen mit dem
Versionstext unterscheidet (4 Stellen mit Test-Zugang, 3 ohne).

| Prüfung | Ergebnis |
|---|---|
| Eingefrorene Versionen (V0.3.2 bis V0.3.4-src, HTML und ZIP) | alle 8 Dateien unverändert |
| Build zweimal gebaut | Bytes gleich |
| Gate-Kopie = Auslieferung bis auf den Versionstext | ja |
| Formatierung (Prettier), ESLint | ok, 0 Fehler |
| Schichten: Importe nur nach unten, keine Kreise, Welt-Zufall nur in den Fabriken | ok (36 Module, 173 Importe) |
| Welt ohne Browser, aus `src/`: Zufallsfolge, 229.482 Zufallsaufrufe, Weltzahlen, Farb-Hash | gleich V0.3.4 |
| t12 Welt-Hash aus dem GPU-Speicher (Geometrie `7269840d`, Farbe `9b082672`) | Build = Referenz |
| t1 Laden: Konsolenfehler und -warnungen, mit und ohne Test-Zugang | 0 |
| t3 Bewegung: Flugbahnen, Kollision, Landen, Laufen, Abheben, Kamera | Build = Referenz |
| t4 Interaktion: Greifen, Nestanflug, Kamera-Routen, Spielstand | Build = Referenz |
| t11 Abnahme V0.3.4: Gegenstände auf Hindernissen, 29 Landeplätze, Tiefflug, Reparatur alter Spielstände | Build = Referenz |
| t14 Bilder: 8 feste Ansichten (Dorf, alter Baum, Mühle, Ruinen, Mondsee, Außenwelt, Eule nah, Figuren) | pixelgleich |
| t15 Layout: Lage, Größe und Stil jedes HTML-Elements, Handy und Rechner, vor und nach dem Start | Build = Referenz |
| t17 HUD-Texte nach 57 festen Aktionen (Greifen, Ablegen, Nest, Schlüssel, Fuchs, Ruf, Landen, Heimkehr …) | Build = Referenz |
| t13 Test-Zugang: ruht ohne Schalter, vollständig mit Schalter | ok |
| t16 kein exportierter Wert nach dem Start leer | 150 Exporte in 35 Modulen |

Zusätzlich gilt für jedes Ergebnis der Referenz: Es ist gleich dem Sollwert in `tests/golden/v0.3.4/`. Damit hat sich auch die
Testumgebung (Browser, Treiber) seit dem Anlegen der Sollwerte nicht verändert.

**Gegenproben:** Ein Test, der nie rot wird, beweist nichts. Deshalb habe ich in jedem Umbauschritt absichtlich einen
Fehler eingebaut. Jeder wurde erkannt:

- ein zusätzlicher Zufallsaufruf bei den Glühwürmchen (Welttest)
- zwei vertauschte Hauswandfarben (Farb-Hash)
- eine geänderte Zahl im Shader (Token-Vergleich)
- ein Import nach oben, ein Kreis, Welt-Zufall in der Simulation (Schichtenprüfung)
- ein nie gesetzter Export (t16)
- ein Leerzeichen in „Krallen frei“ (t17)
- fehlende oder kreisende Shader-`#include`s und ungenutzte Dateien (Build)

## Leistung im Wechsel

Gemessen wurde im Wechsel: Referenz, Build, Referenz, Build, Referenz, Build. So treffen Schwankungen des Rechners beide
Seiten gleich.

- Szenario: Handy-Format 915 × 412, DPR 2,625, CPU 4-fach gedrosselt, Autopilot-Route etwa 65 s
- Rechner nicht ganz ruhig: 12–31 % CPU-Last, davon ein Kern durch einen Hintergrunddienst

| | FPS | Frame-Abstand p50 / p95 | JavaScript pro Frame p50 / p95 / p99 | Long Tasks | Laden | Weltaufbau |
|---|---|---|---|---|---|---|
| V0.3.4, Median aus 3 | 60,0 | 16,7 / 16,7 ms | 1,8 / 2,6 / 3,0 ms | 0 | 2.637 ms | 2.360 ms |
| V0.3.4-src, Median aus 3 | 60,0 | 16,7 / 16,7 ms | 1,8 / 2,6 / 3,2 ms | 0 | 2.628 ms | 2.336 ms |
| Unterschied | 0 | 0 | 0 / 0 / +0,2 ms | 0 | −9 ms | −24 ms |

Alle 6 Läufe schafften die Route vollständig (15 von 15 Wegpunkten) mit 60 FPS.

Die Unterschiede liegen im Rauschen. Zum Vergleich schwankt dieselbe Datei von Lauf zu Lauf:

- p99: um bis zu 0,6 ms
- Laden: um bis zu 76 ms

Kein Hinweis auf eine Verlangsamung.

## Bilder

Beide Versionen im Handy-Format, wie ein Spieler sie sieht (ohne Test-Zugang), bei angehaltener Uhr. Links V0.3.4,
rechts V0.3.4-src.

![Startbildschirm](shots/vergleich_start.png)

![Im Nest nach dem Start](shots/vergleich_nest.png)

Pixelvergleich:

- **Spielszene:** 251 von 2.598.964 Pixeln weichen ab, alle im Feld des Schriftzugs „-src“ oben links.
- **Startbildschirm:** Dazu kommt die Zeile „PROTOTYP 0.3.4-src“, die durch den längeren Text etwas breiter ist.
- **Sonst:** Alles ist pixelgleich.
- **Konsole:** 0 Fehler bei beiden.

Einzelbilder in voller Auflösung liegen in `shots/`.

## Was nicht geprüft ist

- **Echtes Handy:** Das ist dein Vergleich, siehe unten.
- **Texte, die im Texttest nicht vorkommen:** 8 von 59 Spielertexten. Sie sind wortgleich umgezogen, belegt ist das aber
  nur durch den Quelltextvergleich, nicht durch einen Testlauf. Betroffen:
  - die drei Fehlermeldungen
  - „Audio nicht verfügbar“
  - „Landeweg versperrt“
  - zwei Varianten der Ruf-Reaktion
  - „Speicher aus“
  - der Landehinweis über einem Landeplatz
- **Andere Browser und GPUs:** Bildvergleich und Leistung gelten für diesen Rechner.
- **Bewusst nicht Teil des Fundaments:** 7c (Weltfabrik in Bauphasen teilen) und 7d (`Living` teilen). Beides kommt später
  (Plan, Entscheidung 4).

## Dein Handy-Vergleich

Bitte beide Links nacheinander im Querformat öffnen und dasselbe tun: Start, eine Runde ums Dorf, landen, greifen,
Heimkehr.

Erwartet: kein Unterschied außer „0.3.4-src“ oben links. Fällt dir etwas auf, grenze ich es mit dem Gate ein, bevor
V0.3.5 beginnt.

- V0.3.4: https://emfau88.github.io/wickwood/Wickwood_V0.3.4/wickwood_v0.3.4.html
- V0.3.4-src: https://emfau88.github.io/wickwood/Wickwood_V0.3.4-src/wickwood_v0.3.4-src.html
