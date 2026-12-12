# Wickwood V0.3.7 – Testbericht

Datum: 12.12.2026 · Basis: V0.3.6 · Spielverhalten wie V0.3.4 bis V0.3.6, dazu die Schimmerblume
Datei: `wickwood_v0.3.7.html` (218.129 Bytes, SHA-256 `20811a19…69853c`)
ZIP: `Wickwood_V0.3.7.zip` (62.129 Bytes); beide eingefroren in `tools/frozen.json`

## Was neu ist: die Schimmerblume

Dein Wunsch: „eine ganz fancy Blume, die in allen Farben schimmert“, nah am Heimatbaum, zum Greifen. Solange man sie
trägt, entstehen beim Fliegen Glitzer und Seifenblasen. Sie fallen langsam zu Boden und bleiben dort liegen.

**Die Blume**

- Sie steht vor dem Eingang des alten Baums, neben dem Weg ins Dorf, etwa 1,3 m hoch, die Blüte etwa 70 cm breit.
- Zwei Kränze gewölbter Blütenblätter, ein leuchtender Kern mit goldenen Staubgefäßen, Stiel und drei Blätter.
- **Im Look 1 schimmert sie in allen Farben:** Der Farbton wandert langsam durch den Regenbogen und ändert sich mit
  dem Blickwinkel, wie bei einer Seifenhaut. Sie leuchtet leicht im Bloom.
- Fünf kleine Funken kreisen um die Blüte, damit man sie aus der Luft findet.
- Im alten Look (nur auf Geräten, die Look 1 nicht können) hat jedes Blütenblatt eine feste Regenbogenfarbe.

**Greifen und Tragen**

- Die Blume ist ein Fundstück wie die anderen: mit GREIFEN im Flug oder im Stehen daneben. Im HUD steht dann
  „Trägt: Schimmerblume“.
- Fallen lassen, aufheben, ins Nest legen: wie bei jedem Fundstück. Im Nest hat sie einen eigenen Platz, die anderen
  fünf Fundstücke behalten ihre Plätze.
- Der Spielstand merkt sich die Blume (getragen, im Nest). Alte Spielstände laden wie vorher; die Blume steht dann an
  ihrem Platz.

**Glitzer und Seifenblasen**

- Sie entstehen nur, wenn die Eule mit der Blume **fliegt**. Im Sitzen, beim Watscheln und ohne Blume entsteht nichts.
- **Glitzer:** vierzackige Funken in Regenbogenfarben, die beim Fallen blinken. Etwa 40 pro Sekunde beim Gleiten und
  120 beim Flügelschlag.
- **Seifenblasen:** 16 bis 36 cm Durchmesser, durchsichtig mit schillerndem Rand und hellem Glanzpunkt. Etwa 3 pro Sekunde beim
  Gleiten und 7 beim Flügelschlag. Sie fallen langsamer und treiben weiter zur Seite als der Glitzer.
- **Fallen:** Glitzer mit 0,5 bis 0,85 m pro Sekunde, Blasen mit 0,24 bis 0,36 m pro Sekunde, dabei leicht kreisend.
  Aus 15 m Höhe dauert das also eine halbe bis eine Minute.
- **Liegenbleiben:** auf Boden, Dächern, Felsen und Wasser, je nachdem, was darunter liegt. Liegender Glitzer blinkt
  weiter, liegende Blasen schillern weiter. Wo du geflogen bist, liegt danach eine glitzernde Spur.
- **Obergrenze:** 6.000 Glitzer und 400 Blasen. Danach verblassen die ältesten, und die Blume streut weiter. Im Plan
  standen 4.000 und 300. Ich habe erhöht, weil die Spur aus der Luft damit zu dünn aussah; die Messung unten ist mit
  den neuen Zahlen.
- **Neuladen:** Die Spur ist weg (deine Entscheidung). Gespeichert wird nichts davon.
- **Qualität „Niedrig“:** halb so viele neue Teilchen, ohne Leuchten.
- Nahe an der Kamera (unter 2 m) blenden die Teilchen aus, damit beim Durchfliegen der eigenen Spur nichts den Blick
  verdeckt.

**Wie es gebaut ist:** Jedes Teilchen ist beim Entstehen fertig berechnet: Start, Landepunkt, Startzeit, Falldauer. Wo
es gerade ist, rechnet die Grafikkarte aus der Spielzeit. Der Prozessor rechnet danach nichts mehr. Alle Glitzer
zusammen sind ein einziger Zeichenaufruf, alle Blasen ein zweiter. Hochgeladen werden nur neue Teilchen.

## Bilder

In `bilder/`, aus der ausgelieferten Datei gezeichnet (Test t20, angehaltene Uhr, 960 × 540):

| Bild | Was zu sehen ist |
|---|---|
| `bilder/blume_nah.jpg` | die Blume vor dem Baumeingang, die Eule davor (der goldene Ring zeigt: greifbar) |
| `bilder/blume_baum.jpg` | der alte Baum aus der Luft, die Blume unten am Eingang |
| `bilder/blume_flug.jpg` | Flug mit der Blume Richtung Dorf, hinter der Eule die fallende Spur |
| `bilder/blume_blasen.jpg` | nah an der fallenden Spur: Blasen und Glitzer in der Luft |
| `bilder/blume_spur.jpg` | 90 s später: die liegende Spur vom Baum bis ins Dorf |
| `bilder/blume_spur_niedrig.jpg` | dieselbe Spur auf Qualität „Niedrig“ |
| `bilder/blume_nah_alt.jpg`, `bilder/blume_spur_alt.jpg` | im alten Look (nur auf Geräten ohne Look 1) |

## Nachweis

Das vollständige Gate lief im Release grün: 30 Prüfungen, 128 s. Rechner: Ryzen 7 6800H, Windows 11, Chromium 148, Node 22.17.

**Wie die Vergleiche mit V0.3.4 gültig bleiben:** Alle Tests außer dem neuen t20 laufen ohne die Blume. Das Spiel lässt
sie weg, wenn ein Test das vor dem Laden verlangt (nur zusammen mit dem Testschalter, den ein Spieler nicht hat). Dann
hat die Welt dieselben fünf Fundstücke wie V0.3.4, und Bewegung, Interaktion, Bilder, Layout und HUD-Texte müssen
weiter Byte für Byte gleich V0.3.4 sein. Dass die Blume selbst nichts am Spiel ändert, prüft t20 (Teil E).

| Prüfung | Ergebnis |
|---|---|
| Eingefrorene Versionen (V0.3.2 bis V0.3.6, HTML und ZIP) | alle 12 Dateien unverändert |
| Build zweimal gebaut, Formatierung, ESLint, Schichten (44 Module) | ok |
| Welt ohne Browser und Welt-Hash aus dem GPU-Speicher | gleich V0.3.4: Die Blume ist kein Teil der Welt |
| t1 Laden: 0 Konsolenfehler und -warnungen (mit und ohne Test-Zugang) | ok |
| t3 Bewegung, t4 Interaktion, t11 Abnahme V0.3.4, t15 Layout, t17 HUD-Texte | Build = V0.3.4, Byte für Byte |
| t14 Bilder im alten Look, 8 feste Ansichten | Build = V0.3.4, Pixel für Pixel |
| t13 Test-Zugang, t16 Exporte, t18 Klang, t19 Look 1 | ok |
| **t20 Schimmerblume** | siehe unten |

**t20 Schimmerblume** (neu), bei angehaltener Uhr, Bild für Bild gerechnet:

- **A · Die Blume steht frei:** auf dem Boden (genau auf Bodenhöhe), in keinem Hindernis, 8,1 m von der Mitte des alten
  Baums, also gut 3 m vor dem Stamm. Aus der Luft daneben lässt sie sich greifen.
- **B · Nur im Flug mit Blume:**
  - 2 s Flug ohne Blume: 0 Teilchen.
  - Mit Blume 4 s sitzen und watscheln: 0 Teilchen.
  - Mit Blume 2 s gleiten: 79 Glitzer und 6 Blasen (Soll 80 und 6).
  - 1 s Flügelschlag: 120 Glitzer und 7 Blasen.
  - Auf „Niedrig“ 1 s Flügelschlag: 60 Glitzer und 3 Blasen, also die Hälfte.
- **C · Landen und Liegenbleiben:** Alle 888 Teilchen eines 8-s-Flugs vom Baum ins Dorf habe ich nachgerechnet.
  - Jedes landet auf der Fläche darunter: 800 auf dem Boden, 86 auf Dächern, 2 auf Fels. Die größte Abweichung ist
    0,002 mm (Rundung).
  - Jedes fällt mit der eingestellten Geschwindigkeit und ist auf seiner Bahn nie unter dem Boden.
  - Ab der Landung liegt jedes still, geprüft bei der Landung, 1 s später und 10 min später.
  - Nach dem Loslassen der Blume und 60 s weiter: keine neuen Teilchen, und alle liegenden sind unverändert.
- **D · Obergrenze:** 65 s Dauerflug mit Flügelschlag erzeugen 8.635 Glitzer und 508 Blasen. Es liegen höchstens
  6.000 und 400, und die neuen ersetzen die ältesten.
- **E · Die Blume ändert nichts am Spiel:** Ich habe zwei frische Seiten verglichen, eine mit und eine ohne Blume, mit
  demselben Ablauf: an der Stelle der Blume greifen, 6 s fliegen, loslassen, die Feder holen und ins Nest legen.
  - Mit Blume trägt die Eule die Blume, ohne greift sie ins Leere.
  - Danach sind Eule, Kamera, Bewohner, Tiere und die anderen Fundstücke Zahl für Zahl gleich, auch der Nestplatz der
    Feder.
- **F · Alter Spielstand:** Ich habe den Spielstand der Seite ohne Blume genommen (Feder im Nest).
  - Er lädt mit Blume genau wie ohne; die Blume steht dann an ihrem Platz.
  - Ins Nest gelegt bekommt die Blume einen eigenen Platz (36° neben dem ersten, 1,05 m von der Mitte). Die Feder
    behält ihren.
- **G · Neuladen:** keine Teilchen mehr. Die Blume liegt weiter im Nest, und der Spielstand ist weiter Version 1, jetzt
  mit sechs Fundstücken.
- **H · 0 Konsolenfehler und -warnungen** auf allen fünf Seiten des Tests.

**Was ich anhand der Bilder gefunden und nachgebessert habe:**

- Die Blume war zu klein, aus der Luft kaum zu finden: jetzt etwa 1,3 m hoch, in den Krallen etwas kleiner.
- Der Kern überstrahlte im Bloom die vorderen Blütenblätter: Kern kleiner, die Blütenblätter leuchten etwas schwächer.
- Die goldene Raute über greifbaren Fundstücken steckte bei der großen Blume im Stiel: sie schwebt jetzt über der Blüte.
- Die Spur war aus der Luft zu dünn: mehr Teilchen, größer, die Blasen heller (Obergrenze dafür 6.000/400 statt 4.000/300).

## Leistung im Wechsel

Gemessen im Wechsel, jeder Lauf in einem frischen Browser, je 3 Läufe pro Seite. Szenario wie immer: Handy-Format
915 × 412, DPR 2,625, CPU 4-fach gedrosselt, Autopilot-Route etwa 65 s, mit Ton, Look 1, Qualität Auto.

**Normal gespielt** (die Blume steht am Baum), V0.3.6 gegen V0.3.7:

| | FPS | Frame-Abstand p50 / p95 | JavaScript pro Frame p50 / p95 / p99 | Long Tasks | Laden | Weltaufbau |
|---|---|---|---|---|---|---|
| V0.3.6, Median aus 3 | 60,0 | 16,7 / 16,7 ms | 2,1 / 3,0 / 3,6 ms | 0 | 2.975 ms | 2.639 ms |
| V0.3.7, Median aus 3 | 60,0 | 16,7 / 16,7 ms | 2,2 / 3,1 / 3,8 ms | 0 | 2.890 ms | 2.565 ms |
| Unterschied | 0 | 0 / 0 | +0,1 / +0,1 / +0,2 ms | 0 | −85 ms (−3 %) | −74 ms |

**Die ganze Route mit der Blume in den Krallen.** Am Ende liegen etwa 5.380 Glitzer und 338 Blasen:

| | FPS | JavaScript pro Frame p50 / p95 / p99 | Long Tasks |
|---|---|---|---|
| V0.3.6 (ohne Blume), Median aus 3 | 60,0 | 2,2 / 3,3 / 4,5 ms | 0 |
| V0.3.7 mit Blume, Median aus 3 | 60,0 | 2,3 / 3,5 / 4,5 ms | 0 |
| Unterschied | 0 | +0,1 / +0,2 / 0 ms | 0 |
| V0.3.7, Blume am Baum, Median aus 3 | 60,0 | 2,2 / 3,9 / 6,0 ms | 0 |
| V0.3.7 mit Blume, dieselbe Datei, Median aus 3 | 59,9 | 2,4 / 3,9 / 6,1 ms | 0 |
| Unterschied: was Glitzer und Blasen kosten | −0,0 | +0,2 / 0 / +0,1 ms | 0 |

Alle Läufe schafften die Route vollständig, ohne Fehler, die Blume blieb die ganze Route in den Krallen. Rohdaten:
`messdaten/leistung_normal.txt`, `messdaten/leistung_blume2.txt` und `messdaten/leistung_blume_iso.txt`, dazu je die
`.json`.

**Abnahme aus dem Plan:**

- 60 FPS bei 4-fach gedrosselter CPU mit langer Spur: ja (Median 60,0 und 59,9).
- JavaScript pro Bild höchstens 1 ms mehr (p95): +0,2 ms gegen V0.3.6, 0 ms für die Teilchen selbst.
- Laden höchstens 10 % länger: −3 % im normalen Lauf. Im Lauf mit Blume +203 ms (+7 %). Das Laden passiert dort vor
  dem Greifen und ist derselbe Ablauf wie im normalen Lauf; der Unterschied zeigt, wie stark das Laden von selbst um
  etwa 0,2 s streut.

**Volle Obergrenze:** Die Route hat sie nicht ganz erreicht, es lagen 90 % beim Glitzer und 85 % bei den Blasen.

**Eine erste Messung mit Blume habe ich verworfen.** Darin wurde auch V0.3.6 selbst deutlich langsamer: JS p95 von 3,2
auf 5,3 ms, Laden bis 4,7 s, unter 60 FPS. Der Rechner war also nebenbei beschäftigt. Die Rohdaten liegen trotzdem bei
(`messdaten/leistung_blume.txt`).

**Was diese Messung nicht zeigt:** Tausende durchsichtige Teilchen kosten vor allem Grafikzeit. Die Grafik des Rechners
hier (Radeon 680M) hält die 60 FPS; wie viel Luft sie dabei hat, zeigt die Messung nicht. Eine Handy-Grafik ist
schwächer, und das kann ich nicht messen.

## Was nicht geprüft ist

- **Dein Urteil:** ob dir Blume und Spur gefallen, und ob es zu viel oder zu wenig Glitzer ist. Jede Menge ist eine Zahl.
- **Dein Handy:** Die Messung lief auf einem Rechner mit gedrosselter CPU. Tausende durchsichtige Teilchen kosten vor
  allem Grafikzeit, und die Grafik eines Handys ist schwächer als die hier. Wenn es mit langer Spur ruckelt: Qualität
  „Niedrig“, und sag mir Bescheid, dann senke ich die Obergrenzen.
- **Ast und Nest als Landeplatz der Teilchen:** Die Teilchen landen auf derselben Fläche, auf der die Eule stehen kann.
  t20 hat Landungen auf Boden, Dach und Fels gezählt; Äste und Nest nutzen dieselbe Funktion, kamen im Testflug aber
  nicht vor.
- **Andere Browser:** nur Chromium geprüft, nicht Safari und Firefox.
- **Klang:** Die Blume hat keinen eigenen Klang (im Plan optional).

## Was du testen kannst

1. Die Bilder in `bilder/` ansehen.
2. Auf dem Handy: aus dem Nest nach unten zum Baumeingang, die Blume greifen, losfliegen, eine Runde übers Dorf
   (Flügel schlagen gibt mehr Glitzer), dann landen und die Spur ansehen.
3. Läuft es flüssig, auch wenn schon viel liegt? Wenn nicht: „Qualität: Niedrig“ und sag mir, ob es dann besser ist.
4. Sag mir, was du anders willst: mehr oder weniger Glitzer, größere Blasen, andere Farben, langsamer fallen.

- V0.3.7: https://emfau88.github.io/wickwood/Wickwood_V0.3.7/wickwood_v0.3.7.html
- V0.3.6 zum Vergleich: https://emfau88.github.io/wickwood/Wickwood_V0.3.6/wickwood_v0.3.6.html
