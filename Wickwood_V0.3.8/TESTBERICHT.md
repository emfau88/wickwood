# Wickwood V0.3.8 – Testbericht

Datum: 12.12.2026 · Basis: V0.3.7 · Spielverhalten wie V0.3.4 bis V0.3.7, dazu die Lavablume
Datei: `wickwood_v0.3.8.html` (228.455 Bytes, SHA-256 `5de8b6cf…eb6f9764`)
ZIP: `Wickwood_V0.3.8.zip` (64.888 Bytes); beide eingefroren in `tools/frozen.json`

## Was neu ist: die Lavablume

Dein Wunsch: eine Lavablume, die Häuser anzündet und zerstört, auch Bäume, Bewohner und Tiere. Der Plan dafür
(`PLAN_LAVABLUME.md`) hat vier Schritte. Dies ist der erste: Blume, Tropfen, Pfützen, Dampf und Klang. **Noch brennt
nichts.** Das Feuer kommt mit V0.3.9 (Häuser), V0.3.10 (Bäume) und V0.3.11 (Bewohner und Tiere).

**Die Blume**

- Sie steht im Steinkreis der Vergessenen Ruinen, zwischen den alten Pfeilern, 2,6 m von der Mitte des Kreises und
  etwa 50 m vom Dorf. Sie ist so groß wie die Schimmerblume, etwa 1,3 m hoch.
- Verkohlter Stiel, drei dunkle Blätter mit glühenden Spitzen, zwei Kränze Blütenblätter: außen dunkelrote Kruste, die
  zur Spitze hin glüht, innen heller, fast weißglühend. In der Mitte ein glühender Kern.
- **Im Look 1** ziehen feine glühende Risse durch die Kruste und pulsieren langsam. Die Blüte leuchtet im Bloom.
- Sechs Glutfunken steigen aus der Blüte auf, damit man sie aus der Luft findet.
- Im alten Look (nur auf Geräten, die Look 1 nicht können) hat sie feste Farben, von dunkelrot bis orange.

**Greifen und Tragen**

- Ein Fundstück wie die anderen: GREIFEN im Flug oder im Stehen daneben. Im HUD steht „Trägt: Lavablume“.
- Im Nest hat sie einen eigenen Platz (108°). Die anderen Fundstücke und die Schimmerblume behalten ihre Plätze.
- Der Spielstand merkt sich die Lavablume wie jedes Fundstück. Alte Spielstände laden wie vorher; die Lavablume steht
  dann in den Ruinen.

**Lavatropfen**

- Sie entstehen nur, wenn die Eule mit der Lavablume **fliegt**: etwa 2,5 pro Sekunde beim Gleiten, 7 beim
  Flügelschlag, auf „Niedrig“ halb so viele. Im Sitzen, beim Watscheln und ohne Blume tropft nichts.
- Ein Tropfen fällt aus der Ruhe immer schneller, fast senkrecht (höchstens 25 cm zur Seite), mit einer kurzen
  glühenden Schliere, die mit der Geschwindigkeit länger wird. Aus 15 m Höhe dauert der Fall etwa 2 Sekunden. Die
  Fallbeschleunigung ist etwas kleiner als echt (7 statt 9,8 m/s²), damit man dem Tropfen mit dem Auge folgen kann.
- **Pfützen:** Wo er landet, auf Boden, Dach oder Fels, liegt eine flache, glühende Pfütze, 36 bis 54 cm breit, mit
  ausgefranstem Rand. Sie breitet sich in einer Viertelsekunde aus und kühlt ab: nach 10 Sekunden glüht sie nur noch
  zu einem Drittel, nach etwa einer halben Minute ist sie dunkle Kruste. Die Kruste bleibt bis zum Neuladen.
- **Wasser:** Ein Tropfen, der in Fluss oder See fällt, erlischt an der Wasserfläche. Dort steigen drei Dampfwolken
  auf, 1,1 bis 1,8 m hoch, und sind nach 2,6 Sekunden weg.
- **Obergrenze:** 400 Pfützen, 60 Tropfen im Wasser, 180 Dampfwolken. Danach verblassen die ältesten.
- **Neuladen:** Pfützen und Kruste sind weg. Gespeichert wird davon nichts.
- **Für V0.3.9 vorbereitet:** Jede Landung wird genau einmal gemeldet, mit Ort und Fläche (Boden, Dach, Fels,
  Wasser). Dort wird V0.3.9 das Haus anzünden. Heute hört nur der Klang darauf.

**Klang** (im Browser erzeugt, wie alle Klänge)

- **Blubbern:** solange die Eule die Lavablume hält, alle 0,5 bis 1,4 Sekunden ein tiefes Blubbern.
- **Tropfen landet:** ein kurzes Zischen mit einem dumpfen Plopp, höchstens etwa viermal pro Sekunde.
- **Tropfen ins Wasser:** ein längeres Zischen mit Knistern.
- Alle drei kommen aus der Richtung, wo es passiert, und sind leiser, je weiter weg.

**Wie es gebaut ist:** wie beim Glitzer. Jeder Tropfen ist beim Entstehen fertig berechnet: Start, Landepunkt,
Startzeit, Falldauer. Wo er gerade ist, wie heiß die Pfütze noch ist und wie weit der Dampf schon gestiegen ist,
rechnet die Grafikkarte aus der Spielzeit. Tropfen und Pfützen sind ein Zeichenaufruf mit zwei Durchgängen (erst die
dunkle Kruste, dann das Glühen darüber), Tropfen ins Wasser und Dampf je einer.

## Bilder

In `bilder/`, aus der ausgelieferten Datei gezeichnet (Test t21, angehaltene Uhr, 960 × 540):

| Bild | Was zu sehen ist |
|---|---|
| `bilder/lava_nah.jpg` | die Lavablume im Steinkreis, die Eule davor (der goldene Ring zeigt: greifbar) |
| `bilder/lava_ruinen.jpg` | die Ruinen aus der Luft, die Lavablume zwischen den Pfeilern, dahinter das Dorf |
| `bilder/lava_flug.jpg` | Flug mit der Lavablume, darunter fallende Tropfen |
| `bilder/lava_dampf.jpg` | Schweben über dem Fluss: Dampf, wo ein Tropfen ins Wasser fiel; hinten fallen noch Tropfen vom Flug übers Dorf |
| `bilder/lava_pfuetze.jpg` | eine Pfütze im Dorf, 2 s nach der Landung: glühend |
| `bilder/lava_kruste.jpg` | dieselbe Pfütze 45 s nach der Landung: dunkle Kruste |
| `bilder/lava_spur.jpg` | die Spur von den Ruinen ins Dorf aus der Luft, 3 s nach dem Flug |
| `bilder/lava_spur_niedrig.jpg` | dieselbe Spur auf Qualität „Niedrig“ |
| `bilder/lava_nah_alt.jpg`, `bilder/lava_spur_alt.jpg` | im alten Look (nur auf Geräten ohne Look 1) |

## Nachweis

Das vollständige Gate lief im Release grün: 31 Prüfungen, 135 s. Danach habe ich den Klangtest t18 um die drei
Lava-Klänge ergänzt (er rechnete sie offline noch nicht nach) und das ganze Gate noch einmal laufen lassen: wieder grün,
31 Prüfungen, 141 s, die Datei unverändert. Rechner: Ryzen 7 6800H, Windows 11, Chromium 148, Node 22.17.

**Wie die Vergleiche mit V0.3.4 gültig bleiben:** wie bei der Schimmerblume. Alle Tests außer dem neuen t21 laufen ohne
die Lavablume, alle außer t20 auch ohne die Schimmerblume. Das Spiel lässt sie nur weg, wenn ein Test das vor dem Laden
verlangt (nur zusammen mit dem Testschalter, den ein Spieler nicht hat). Dann hat die Welt dieselben fünf Fundstücke wie
V0.3.4, und Bewegung, Interaktion, Bilder, Layout und HUD-Texte müssen weiter Byte für Byte gleich V0.3.4 sein. Auch t20
läuft so unverändert weiter.

| Prüfung | Ergebnis |
|---|---|
| Eingefrorene Versionen (V0.3.2 bis V0.3.7, HTML und ZIP) | alle 14 Dateien unverändert |
| Build zweimal gebaut, Formatierung, ESLint, Schichten (45 Module) | ok |
| Welt ohne Browser und Welt-Hash aus dem GPU-Speicher | gleich V0.3.4: Die Lavablume ist kein Teil der Welt |
| t1 Laden: 0 Konsolenfehler und -warnungen (mit und ohne Test-Zugang) | ok |
| t3 Bewegung, t4 Interaktion, t11 Abnahme V0.3.4, t15 Layout, t17 HUD-Texte | Build = V0.3.4, Byte für Byte |
| t14 Bilder im alten Look, 8 feste Ansichten | Build = V0.3.4, Pixel für Pixel |
| t13 Test-Zugang, t16 Exporte (196 in 44 Modulen), t19 Look 1 | ok |
| t18 Klang: Spiel mit und ohne Ton gleich; alle 34 Klänge offline gerechnet, auch die drei neuen: hörbar, nicht übersteuert | ok |
| t20 Schimmerblume, unverändert | ok |
| **t21 Lavablume** | siehe unten |

**t21 Lavablume** (neu), bei angehaltener Uhr, Bild für Bild gerechnet:

- **A · Die Blume steht frei:** auf dem Boden (genau auf Bodenhöhe), in keinem Hindernis, 2,5 m von der Mitte des
  Steinkreises. Aus der Luft daneben lässt sie sich greifen.
- **B · Nur im Flug mit der Lavablume:**
  - 2 s Flug ohne sie: 0 Tropfen.
  - Mit ihr 4 s sitzen und watscheln: 0 Tropfen.
  - 2 s gleiten: 4 Tropfen (Soll 5, die Zahl der Tropfen ist ganzzahlig, der Rest kommt im nächsten Bild).
  - 1 s Flügelschlag: 7 Tropfen (Soll 7).
  - Auf „Niedrig“ 1 s Flügelschlag: 4 Tropfen (Soll 3,5).
  - Kein Glitzer dabei: Die Lavablume streut nur Lava.
- **C · Fallen und Landen:** 5 s Flug von den Ruinen über das Dorf, dann 2,5 s Schweben über dem Fluss. Alle 73
  Tropfen habe ich nachgerechnet.
  - Jeder landet auf der Fläche darunter: 50 auf dem Boden, 5 auf Dächern, 1 auf Fels, 17 im Wasser. Die größte
    Abweichung ist 0,002 mm (Rundung).
  - Jeder fällt immer schneller: Die Fallzeit passt zur Höhe, und zur halben Zeit hat er genau ein Viertel der Höhe
    hinter sich. Er treibt höchstens 25 cm zur Seite und ist nie unter dem Boden.
  - Die 17 Tropfen über dem Wasser sind Wassertropfen, die anderen 56 nicht; zu jedem Wassertropfen steigen genau 3
    Dampfwolken an seiner Landestelle auf, wenn er landet (51).
  - Jede Landung wurde genau einmal gemeldet (73, davon 17 Zischen im Wasser), keine fehlt.
  - Ab der Landung liegt jeder still: bei der Landung, 1 s später und 10 min später.
  - Nach dem Loslassen und 60 s weiter: keine neuen Tropfen, alle liegenden unverändert.
  - Wie schnell eine Pfütze abkühlt und dass ein Wassertropfen an der Wasserfläche verschwindet, rechnet die
    Grafikkarte; das zeigen die Bilder (`lava_pfuetze`, `lava_kruste`, `lava_dampf`), nicht eine Zahl.
- **D · Obergrenze:** 65 s Schweben mit Flügelschlag über dem Land, dann 20 s über dem Wasser: 511 Tropfen, 157 im
  Wasser, 471 Dampfwolken. Es liegen höchstens 400, 60 und 180, und neue ersetzen die ältesten.
- **E · Die Lavablume ändert nichts am Spiel:** zwei frische Seiten, eine mit und eine ohne Lavablume, derselbe
  Ablauf: an der Stelle der Lavablume greifen, 6 s fliegen, loslassen, die Feder holen und ins Nest legen.
  - Mit Lavablume trägt die Eule sie, und 32 Tropfen landen; ohne greift sie ins Leere.
  - Danach sind Eule, Kamera, Bewohner, Tiere und die anderen Fundstücke Zahl für Zahl gleich, auch der Nestplatz der
    Feder.
- **F · Alter Spielstand:** der Spielstand der Seite ohne Lavablume (Feder im Nest).
  - Er lädt mit Lavablume genau wie ohne; die Lavablume steht dann in den Ruinen.
  - Ins Nest gelegt bekommt sie ihren eigenen Platz (108°, 1,05 m von der Mitte), auch ohne Schimmerblume. Die Feder
    behält ihren.
  - Mit beiden Blumen liegen beide auf ihren Plätzen (36° und 108°).
- **G · Neuladen:** keine Tropfen, Pfützen und kein Dampf mehr. Die Lavablume liegt weiter im Nest, und der Spielstand
  ist weiter Version 1.
- **H · Klang:** Mit Ton spielen Blubbern (4-mal in 3 s), Tropfen (19-mal) und Zischen im Wasser (8-mal). **0
  Konsolenfehler und -warnungen** auf allen Seiten des Tests.

**Was ich anhand der Bilder gefunden und nachgebessert habe:**

- Die Blütenblätter glühten erst gleichmäßig orange, wie eine Fackel: jetzt dunkle Kruste, die nur zur Spitze hin
  glüht, und feine Risse.
- Tropfen und Pfützen waren aus der Luft zu klein: Tropfen größer, Pfützen dreimal so breit wie der Tropfen.
- Der Dampf über dem Wasser war kaum zu sehen: größer und etwas dichter.

## Leistung im Wechsel

Gemessen im Wechsel, jeder Lauf in einem frischen Browser, je 3 Läufe pro Seite. Szenario wie immer: Handy-Format
915 × 412, DPR 2,625, CPU 4-fach gedrosselt, Autopilot-Route etwa 65 s, mit Ton, Look 1, Qualität Auto. Beide Blumen
stehen an ihrem Platz.

**Normal gespielt** (die Lavablume steht in den Ruinen), V0.3.7 gegen V0.3.8:

| | FPS | Frame-Abstand p50 / p95 | JavaScript pro Frame p50 / p95 / p99 | Long Tasks | Laden | Weltaufbau |
|---|---|---|---|---|---|---|
| V0.3.7, Median aus 3 | 60,0 | 16,7 / 16,7 ms | 2,3 / 3,5 / 5,0 ms | 0 | 3.136 ms | 2.711 ms |
| V0.3.8, Median aus 3 | 60,0 | 16,7 / 16,7 ms | 2,2 / 3,3 / 4,2 ms | 0 | 3.211 ms | 2.839 ms |
| Unterschied | 0 | 0 / 0 | −0,1 / −0,2 / −0,8 ms | 0 | +75 ms (+2 %) | +128 ms |

**Die ganze Route mit der Lavablume in den Krallen.** Am Ende liegen etwa 345 Pfützen (Obergrenze 400), dazu 10 bis
11 Tropfen im Wasser und 30 bis 33 Dampfwolken:

| | FPS | JavaScript pro Frame p50 / p95 / p99 | Long Tasks |
|---|---|---|---|
| V0.3.7 (ohne Lavablume), Median aus 3 | 60,0 | 2,2 / 3,1 / 3,8 ms | 0 |
| V0.3.8 mit Lavablume, Median aus 3 | 60,0 | 2,4 / 3,6 / 4,3 ms | 0 |
| Unterschied | 0 | +0,2 / +0,5 / +0,5 ms | 0 |

**Was die Tropfen allein kosten:** dieselbe Datei V0.3.8 ohne und mit der Lavablume in den Krallen. Diese Messung
habe ich zweimal gemacht, und beide Male war der Rechner nebenbei beschäftigt: Auch die Läufe ohne Lavablume schwankten
stark (JavaScript p95 von 3,5 bis 14,9 ms, Laden bis 4,6 s, einmal 57 FPS). Hier läuft dauernd ein Hintergrundprogramm
mit (WzBGTools64), das ich nicht abschalte.

| | FPS | JavaScript pro Frame p50 / p95 / p99 | Long Tasks |
|---|---|---|---|
| 1. Messung: ohne / mit Lavablume, Median aus 3 | 59,9 / 60,0 | 2,3 / 3,8 / 6,1 gegen 2,4 / 4,7 / 6,1 ms | 1 / 0 |
| Unterschied | +0,1 | +0,1 / +0,9 / 0 ms | −1 |
| 2. Messung: ohne / mit Lavablume, Median aus 3 | 59,9 / 59,7 | 2,8 / 5,7 / 9,0 gegen 3,0 / 6,1 / 10,2 ms | 0 / 2 |
| Unterschied | −0,2 | +0,2 / +0,4 / +1,2 ms | +2 |

Beide liegen unter der Grenze von 1 ms (p95), sind aber unsicher. Verlässlicher ist die ruhige Messung darüber
(+0,5 ms gegen V0.3.7): Dort schwankte die Vergleichsdatei nur zwischen 2,9 und 3,2 ms.

Alle Läufe schafften die Route vollständig, ohne Fehler, und die Lavablume blieb die ganze Route in den Krallen.
Rohdaten in `messdaten/`: `leistung_normal`, `leistung_lava`, `leistung_lava_iso` und `leistung_lava_iso2`, je als
`.txt` und `.json`; dazu `res_lava.json` aus t21.

**Abnahme aus dem Plan:**

- 60 FPS bei 4-fach gedrosselter CPU, auch mit der Lavablume: ja (Median 60,0; nur in der unruhigen zweiten Messung
  59,7, dort auch ohne Lavablume nur 59,9).
- JavaScript pro Bild höchstens 1 ms mehr (p95): −0,2 ms normal gespielt, +0,5 ms mit der Lavablume gegen V0.3.7 (in
  den unruhigen Messungen derselben Datei +0,9 und +0,4 ms).
- Laden höchstens 10 % länger: +2 %.

**Was diese Messung nicht zeigt:** wie viel Grafikzeit die Pfützen und der Dampf auf dem Handy kosten. Die Grafik des
Rechners hier (Radeon 680M) hält die 60 FPS, eine Handy-Grafik ist schwächer. Es sind aber höchstens 400 Pfützen und
180 Dampfwolken, viel weniger als die 6.000 Glitzer der Schimmerblume.

## Was nicht geprüft ist

- **Dein Urteil:** ob dir Blume, Tropfen, Pfützen und Dampf gefallen, und ob es zu viele oder zu wenige Tropfen sind.
- **Dein Handy:** Die Messung lief auf einem Rechner mit gedrosselter CPU. Wie viel Grafikzeit die Pfützen auf dem Handy
  kosten, kann ich nicht messen. Es sind höchstens 400, viel weniger als die 6.000 Glitzer der Schimmerblume.
- **Die Klänge:** Ich kann nicht hören. Geprüft ist nur, dass sie spielen, hörbar sind und nicht übersteuern. Ob
  Blubbern und Zischen nach Lava klingen, sagst du mir.
- **Ast und Nest als Landeplatz:** Die Tropfen landen auf derselben Fläche, auf der die Eule stehen kann. t21 hat
  Landungen auf Boden, Dach, Fels und Wasser gezählt; Äste und Nest nutzen dieselbe Funktion, kamen im Testflug aber
  nicht vor.
- **Andere Browser:** nur Chromium geprüft, nicht Safari und Firefox.

## Was du testen kannst

1. Die Bilder in `bilder/` ansehen.
2. Auf dem Handy: zu den Vergessenen Ruinen fliegen, die Lavablume im Steinkreis greifen, losfliegen, übers Dorf
   (Flügel schlagen gibt mehr Tropfen) und einmal über den Fluss. Dann landen und die Pfützen ansehen: Nach einer halben
   Minute sind sie Kruste.
3. Mit Ton: Blubbert sie in den Krallen, zischen die Tropfen?
4. Läuft es flüssig? Wenn nicht: „Qualität: Niedrig“, und sag mir, ob es dann besser ist.
5. Sag mir, was du anders willst: mehr oder weniger Tropfen, größere Pfützen, länger glühen, anderer Klang. Danach kommt
   V0.3.9, das erste Feuer: Häuser.

- V0.3.8: https://emfau88.github.io/wickwood/Wickwood_V0.3.8/wickwood_v0.3.8.html
- V0.3.7 zum Vergleich: https://emfau88.github.io/wickwood/Wickwood_V0.3.7/wickwood_v0.3.7.html
