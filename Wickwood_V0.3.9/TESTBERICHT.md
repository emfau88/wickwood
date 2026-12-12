# Wickwood V0.3.9 – Testbericht

Datum: 12.12.2026 · Basis: V0.3.8 · Spielverhalten wie V0.3.4 bis V0.3.8, die Lavablume mit Feuerschweif
Datei: `wickwood_v0.3.9.html` (230.988 Bytes, SHA-256 `e6c29db0…5b11d7e54`)
ZIP: `Wickwood_V0.3.9.zip` (65.611 Bytes); beide eingefroren in `tools/frozen.json`

## Warum diese Version

Dein Urteil zu V0.3.8: „Das Lava scheint mir gar nicht spektakulär auszusehen. Ist das kein Lava-Schweif wie bei der
anderen Blume?“ Zu Recht: V0.3.8 ließ nur 2,5 bis 7 einzelne Tropfen pro Sekunde fallen, ohne Schweif, und die Pfützen
waren nach einer halben Minute aus. Ich hatte das bewusst sparsam gebaut, weil später jeder Tropfen auf einem Dach ein
Haus anzünden soll. Das war zu vorsichtig. Du hast die Vorschau gesehen und „freigeben“ gesagt.

Das Feuer rückt damit um eine Nummer: Häuser in V0.3.10, Bäume in V0.3.11, Bewohner und Tiere in V0.3.12
(`PLAN_LAVABLUME.md`, `ROADMAP.md`).

## Was neu ist

**Feuerschweif** (nur im Flug mit der Lavablume, auf „Niedrig“ halb so viel)

- **Flammen:** 40 pro Sekunde beim Gleiten, 80 beim Flügelschlag. Jede steigt hinter der Blüte etwas auf, treibt zur
  Seite, wird dreimal so groß und vergeht in 0,6 bis 1,3 Sekunden, von Orange zu Rot. Aus der Luft sieht das aus wie
  ein brennender Komet.
- **Glutfunken:** 90 pro Sekunde beim Gleiten, 220 beim Flügelschlag. Sie sinken langsam, flackern und verglühen in 0,8
  bis 2,2 Sekunden.
- Flammen und Funken landen nie. Sie zünden also auch später nichts an; das tun nur die Tropfen.

**Lavaspur am Boden**

- **Tropfen:** 10 pro Sekunde beim Gleiten, 24 beim Flügelschlag (V0.3.8: 2,5 und 7). Sie treiben beim Fallen bis 40 cm
  zur Seite, damit die Spur nicht wie mit dem Lineal gezogen aussieht.
- **Lachen:** 60 bis 90 cm breit (V0.3.8: 36 bis 54 cm). Sie glühen etwa eine Minute (V0.3.8: eine halbe): nach 22
  Sekunden noch gut ein Drittel, danach dunkle Kruste bis zum Neuladen. Wo du geflogen bist, zieht sich eine glühende
  Linie über Wiesen und Dächer.

**Obergrenzen:** 2.000 Lachen (V0.3.8: 400), 60 Tropfen im Wasser, 180 Dampfwolken, 900 Glutfunken, 160 Flammen. Danach
verblassen die ältesten.

**Kleineres**

- **Zischen im Wasser:** höchstens etwa dreimal pro Sekunde. Bei so vielen Tropfen wären es sonst Dutzende Stimmen
  gleichzeitig gewesen.
- **Sprünge:** Wird die Eule in einem Bild mehr als 6 m versetzt, entsteht entlang dieses Wegs nichts. Im Test zog sich
  sonst eine Linie aus Flammen durch die Luft.
- **Zeichenreihenfolge:** Erst alles, was über dem Bild liegt (Blasen, Dampf, Kruste, Flammenfarbe), dann alles, was
  Licht dazugibt (Glitzer, Glühen, Funken). So deckt keine Wolke ein Licht davor ab. Die Bilder der Schimmerblume sind
  dadurch nicht anders: Pixel für Pixel dieselben wie mit V0.3.8.
- **Flammen werden nicht weiß:** Flammen liegen in Orange über dem Bild und geben nur ein wenig Licht dazu. Würden sie
  nur Licht addieren, würden viele übereinander weiß wie bei einer Wunderkerze.

Blume, Greifen, Nestplatz, Dampf, Blubbern und Spielstand sind wie in V0.3.8.

## Bilder

In `bilder/`, aus der ausgelieferten Datei gezeichnet (960 × 540, angehaltene Uhr):

| Bild | Was zu sehen ist |
|---|---|
| `bilder/vorher_nachher.jpg` | Übersicht: V0.3.8 links, V0.3.9 rechts, dazu zwei Ansichten des Schweifs |
| `bilder/lava_schweif_dorf.jpg` | Flug mit Flügelschlag übers Dorf: der Feuerschweif hinter der Eule |
| `bilder/lava_schweif_seite.jpg` | derselbe Schweif von der Seite: Flammen, dahinter die Glutfunken |
| `bilder/lava_flug.jpg`, `bilder/lava_schweif.jpg`, `bilder/lava_schweif_hinten.jpg` | über dem Fluss, die Eule schwebt fast auf der Stelle: Die Flammen sammeln sich an den Krallen, die Funken fallen in den Fluss |
| `bilder/lava_dampf.jpg` | Dampf über dem Fluss |
| `bilder/lava_pfuetze.jpg`, `bilder/lava_kruste.jpg` | Lachen im Dorf 2 s nach der Landung (glühend) und 45 s danach (fast Kruste) |
| `bilder/lava_spur.jpg` | die Spur von den Ruinen ins Dorf aus der Luft, 3 s nach dem Flug |
| `bilder/lava_spur_niedrig.jpg`, `bilder/lava_spur_alt.jpg` | dieselbe Spur auf „Niedrig“ und im alten Look |
| `bilder/lava_nah.jpg`, `bilder/lava_ruinen.jpg`, `bilder/lava_nah_alt.jpg` | die Lavablume in den Ruinen (unverändert) |

Die meisten Bilder zeichnet der Test t21. `lava_schweif_dorf` und `lava_schweif_seite` habe ich mit denselben
Bildhilfen aus einem eigenen Flug übers Dorf gezeichnet, weil t21 seine Bilder über dem Fluss macht.

## Nachweis

Das vollständige Gate lief im Release grün: 31 Prüfungen, 157 s. Rechner: Ryzen 7 6800H, Windows 11, Chromium 148,
Node 22.17.

| Prüfung | Ergebnis |
|---|---|
| Eingefrorene Versionen (V0.3.2 bis V0.3.8, HTML und ZIP) | alle 16 Dateien unverändert |
| Build zweimal gebaut, Formatierung, ESLint, Schichten (45 Module) | ok |
| Welt ohne Browser und Welt-Hash aus dem GPU-Speicher | gleich V0.3.4 |
| t1 Laden, t3 Bewegung, t4 Interaktion, t11 Abnahme V0.3.4, t14 Bilder im alten Look, t15 Layout, t17 HUD-Texte | Build = V0.3.4, Byte für Byte und Pixel für Pixel (ohne Blumen, wie seit V0.3.7) |
| t13 Test-Zugang, t16 Exporte, t18 Klang (34 Klänge offline), t19 Look 1 | ok |
| t20 Schimmerblume | ok; ihre 8 Bilder dazu Pixel für Pixel gleich mit V0.3.8 (einzeln verglichen) |
| **t21 Lavablume mit Schweif** | siehe unten |

**t21** (erweitert um den Schweif), bei angehaltener Uhr, Bild für Bild gerechnet:

- **A · Die Blume steht frei** in den Ruinen und lässt sich greifen (unverändert).
- **B · Nur im Flug mit der Lavablume:** ohne sie und im Sitzen und Watscheln weder Tropfen noch Flammen noch Funken.
  Gemessen gegen die eingestellten Mengen:

  | | Tropfen | Glutfunken | Flammen |
  |---|---|---|---|
  | 2 s Gleiten | 19 (Soll 20) | 180 (Soll 180) | 79 (Soll 80) |
  | 1 s Flügelschlag | 24 (Soll 24) | 219 (Soll 220) | 80 (Soll 80) |
  | 1 s Flügelschlag auf „Niedrig“ | 12 (Soll 12) | 110 (Soll 110) | 40 (Soll 40) |

  Die Abweichung um eins ist der Rest, der ins nächste Bild übergeht. Kein Glitzer dabei.
- **C · Fallen, Landen, Schweif:** 5 s Flug von den Ruinen über das Dorf, dann 2,5 s Schweben über dem Fluss.
  - Alle 262 Tropfen nachgerechnet: 184 auf dem Boden, 17 auf Dächern, 3 auf Fels, 58 im Wasser. Die größte Abweichung
    von der Fläche darunter ist 0,001 mm (Rundung).
  - Jeder fällt immer schneller (Fallzeit passt zur Höhe), treibt höchstens 40 cm zur Seite, ist nie unter dem Boden und
    liegt nach der Landung still (bei der Landung, 1 s und 10 min später).
  - Zu jedem der 58 Wassertropfen steigen genau 3 Dampfwolken auf (174). Jede Landung wurde genau einmal gemeldet (262).
  - Alle 2.393 Glutfunken und 933 Flammen des Flugs bleiben in ihren Grenzen: Funken sinken 0,2 bis 1,4 m und treiben
    höchstens 0,9 m, Flammen steigen 0,1 bis 0,6 m und treiben höchstens 0,45 m, jeder vergeht in seiner Zeit.
  - Nach dem Loslassen und 60 s weiter: nichts Neues, alles Liegende unverändert.
- **D · Obergrenze:** 90 s Schweben mit Flügelschlag über Land, dann 20 s über Wasser: 2.364 Tropfen, 538 im Wasser,
  1.614 Dampfwolken, 26.593 Glutfunken, 9.733 Flammen. Es liegen höchstens 2.000, 60, 180, 900 und 160, neue ersetzen
  die ältesten.
- **E · Die Lavablume ändert nichts am Spiel:** dieselbe Runde mit und ohne Lavablume (an ihr greifen, 6 s fliegen,
  Feder ins Nest): Eule, Kamera, Bewohner, Tiere und Fundstücke Zahl für Zahl gleich; mit ihr landen 115 Tropfen.
- **F · Alter Spielstand und Nestplatz:** lädt mit und ohne Lavablume gleich; sie liegt im Nest bei 108°, mit der
  Schimmerblume bei 36° daneben.
- **G · Neuladen:** keine Tropfen, Lachen, Flammen und Funken mehr; die Lavablume liegt weiter im Nest; Spielstand
  weiter Version 1.
- **H · Klang:** Blubbern, Tropfen und Zischen spielen (im Testflug 26 Tropfen- und 5 Wasserzischer, also begrenzt).
  **0 Konsolenfehler und -warnungen** auf allen Seiten des Tests.

## Leistung im Wechsel

Gemessen im Wechsel, jeder Lauf in einem frischen Browser, je 3 Läufe pro Seite. Szenario wie immer: Handy-Format
915 × 412, DPR 2,625, CPU 4-fach gedrosselt, Autopilot-Route etwa 65 s, mit Ton, Look 1, Qualität Auto.

**Die erste Messrunde habe ich verworfen.** Der Rechner war knapp an Speicher (1,9 GB frei, einmal brach sogar ein
Hilfsprozess mit „Auslagerungsdatei zu klein“ ab), und das Hintergrundprogramm WzBGTools64 belegte 2 GB. Auch die
unveränderte V0.3.8 kam dabei nur auf 49 bis 60 FPS, mit bis zu 35 Long Tasks pro Lauf (V0.3.9 bis 92), und vier von
18 Läufen schafften die Route nicht in der Zeit: einer mit V0.3.8, drei mit V0.3.9 und Lavablume. Danach war wieder
mehr Speicher frei (3,8 GB), das Hintergrundprogramm lief nicht mehr (beendet habe ich es nicht), und ich habe die
beiden wichtigen Vergleiche wiederholt. Die verworfenen Rohdaten liegen trotzdem bei (`messdaten/leistung_normal`,
`leistung_beide`, `leistung_lava`).

**Normal gespielt** (die Lavablume steht in den Ruinen), V0.3.8 gegen V0.3.9, ruhige Wiederholung:

| | FPS | Frame-Abstand p50 / p95 | JavaScript pro Frame p50 / p95 / p99 | Long Tasks | Laden | Weltaufbau |
|---|---|---|---|---|---|---|
| V0.3.8, Median aus 3 | 60,0 | 16,7 / 16,7 ms | 2,1 / 3,0 / 3,5 ms | 0 | 2.778 ms | 2.484 ms |
| V0.3.9, Median aus 3 | 60,0 | 16,7 / 16,7 ms | 2,1 / 3,2 / 3,9 ms | 0 | 2.845 ms | 2.500 ms |
| Unterschied | 0 | 0 / 0 | 0 / +0,2 / +0,4 ms | 0 | +67 ms (+2 %) | +16 ms |

**Die ganze Route mit der Lavablume in den Krallen, in beiden Versionen** (neu in `perf.js`: `--lava --beide`). Das
zeigt, was Schweif und mehr Tropfen kosten. Am Ende liegen in V0.3.9 etwa 1.230 Lachen, und die Ringe für Glutfunken
und Flammen sind voll (900 und 160); in V0.3.8 etwa 340 Pfützen.

| | FPS | Frame-Abstand p50 / p95 | JavaScript pro Frame p50 / p95 / p99 | Long Tasks |
|---|---|---|---|---|
| V0.3.8 mit Lavablume, Median aus 3 | 60,0 | 16,7 / 16,7 ms | 2,3 / 4,1 / 6,6 ms | 0 |
| V0.3.9 mit Lavaschweif, Median aus 3 | 60,0 | 16,7 / 16,8 ms | 2,4 / 3,3 / 4,0 ms | 0 |
| Unterschied | 0 | 0 / +0,1 | +0,1 / −0,8 / −2,6 ms | 0 |

Alle 12 Läufe der Wiederholung schafften die Route vollständig, ohne Fehler; die Lavablume blieb die ganze Route in den
Krallen. Dass p95 und p99 mit Schweif sogar niedriger sind, ist Streuung: Die Läufe derselben Datei schwanken hier um
bis zu 1,9 ms (p95). Rohdaten: `messdaten/leistung_normal2` und `leistung_beide2`, je als `.txt` und `.json`; dazu
`res_lava.json` aus t21.

**Abnahme aus dem Plan:**

- 60 FPS bei 4-fach gedrosselter CPU, auch mit dem Schweif: ja (Median 60,0 in allen ruhigen Läufen).
- JavaScript pro Bild höchstens 1 ms mehr (p95): +0,2 ms normal gespielt; mit Schweif +0,1 ms im Median (p50), p95
  innerhalb der Streuung.
- Laden höchstens 10 % länger: +2 %.

**Was diese Messung nicht zeigt:** wie viel Grafikzeit die Flammen auf dem Handy kosten. Sie sind groß und durchsichtig,
nahe der Kamera bis 120 Pixel, und das ist vor allem Arbeit für die Grafik. Die Grafik dieses Rechners (Radeon 680M) hält
die 60 FPS. Unter Last kam V0.3.9 mit Schweif in der verworfenen Runde dreimal nicht ans Ende der Route, V0.3.8 einmal;
das kann Zufall sein, ist aber ein Grund, auf dem Handy genau hinzuschauen.

## Was nicht geprüft ist

- **Dein Urteil:** ob der Schweif jetzt spektakulär genug ist, oder zu viel.
- **Dein Handy:** Die großen, durchsichtigen Flammen kosten vor allem Grafikzeit, und die kann ich hier nicht messen.
  Die Grafik dieses Rechners hält die 60 FPS; eine Handy-Grafik ist schwächer. Ruckelt es im Flug mit der Lavablume:
  „Qualität: Niedrig“ halbiert Flammen, Funken und Tropfen, und sag mir Bescheid, dann mache ich die Flammen kleiner.
- **Schweben auf der Stelle:** Fliegt die Eule sehr langsam, sammeln sich die Flammen an den Krallen zu einem hellen,
  gelben Glutball (`lava_flug.jpg`). Im normalen Flug zieht er sich zum Schweif auseinander.
- **Die Klänge:** Ich kann nicht hören. Geprüft ist, dass sie spielen, hörbar sind und nicht übersteuern.
- **Andere Browser:** nur Chromium geprüft, nicht Safari und Firefox.

## Was du testen kannst

1. `bilder/vorher_nachher.jpg` ansehen.
2. Auf dem Handy: in den Ruinen die Lavablume greifen und übers Dorf fliegen, mit Flügelschlägen. Dann landen und die
   glühende Spur ansehen; nach etwa einer Minute ist sie Kruste.
3. Läuft es flüssig, auch während des Flugs mit Schweif? Wenn nicht: „Qualität: Niedrig“, und sag mir, ob es dann
   besser ist.
4. Sag mir, was du anders willst: längerer oder kürzerer Schweif, mehr oder weniger Funken, röter, breitere Spur.

Danach kommt das Feuer. Vorher klären wir: Bei so vielen Tropfen trifft ein Flug übers Dorf viele Dächer. Soll jeder
Tropfen auf einem Dach zünden, oder nur manche?

- V0.3.9: https://emfau88.github.io/wickwood/Wickwood_V0.3.9/wickwood_v0.3.9.html
- V0.3.8 zum Vergleich: https://emfau88.github.io/wickwood/Wickwood_V0.3.8/wickwood_v0.3.8.html
