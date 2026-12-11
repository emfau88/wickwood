# Wickwood V0.3.5 – Testbericht

Datum: 12.12.2026 · Basis: V0.3.4-src (Fundament) · Spielverhalten wie V0.3.4
Datei: `wickwood_v0.3.5.html` (175.054 Bytes, SHA-256 `eedd76d8…2fb72da663`)
ZIP: `Wickwood_V0.3.5.zip` (49.065 Bytes); beide eingefroren in `tools/frozen.json`

## Was neu ist: Klang

Alle Klänge entstehen im Browser (Web Audio). Es gibt keine Sounddateien, die Datei bleibt eine einzige HTML-Datei und läuft
offline.

**Hintergrund** – kommt von seinem Ort, nah oder fern, links oder rechts:

- **Wind:** wird mit dem Tempo lauter und heller, leiser im Sitzen. Etwa ein Drittel leiser als in V0.3.4, damit die anderen
  Klänge durchkommen.
- **Grillen:** drei Grillen mit eigenem Takt, leiser in großer Höhe.
- **Wasser:** am Mondsee und am Fluss.
- **Mühle:** Das Schaufelrad klatscht im Takt des Bildes ins Wasser, die Achse knarrt zweimal pro Umdrehung.
- **Hühner und Frösche:** Hühner glucksen am Hühnerplatz, Frösche quaken am Mondsee.

**Ereignisse:**

| Was passiert | Klang |
|---|---|
| Flügelschlag | ein Luftstoß bei jedem Abschlag, genau im Takt der Flügel im Bild |
| Abheben | zwei kräftige Flügelschläge |
| Landen | zwei bremsende Flügelschläge und der Untergrund: Zweige im Nest, Klopfen auf Ast und Dach, heller Tick auf Stein, dumpf am Boden |
| Laufen | leise Schritte nach Untergrund |
| Gegen ein Hindernis | dumpfer Stoß |
| Greifen | Zugreifen der Krallen und ein kleines „Pling“; beim Schlüssel ein metallisches Klimpern, bei der Maus ein Fiepen |
| Loslassen | sanftes Rauschen nach unten |
| Fundstück landet im Nest | Zweige und eine aufsteigende Tonfolge |
| Schlüssel zurück beim Nachtwächter | längere, warme Tonfolge |
| Krallenstoß | Hieb und der Fuchs jault |
| Ruf | Eulenruf „Huu … hu-hu … huuu“ mit Echo im Tal |
| Fuchs flieht vor dem Ruf | Jaulen aus seiner Richtung |
| Hühner oder Mäuse erschrecken | aufgeregtes Gackern, Fiepen |
| Heimkehr | aufsteigendes Schimmern |

**Ein und aus:**

- Der Ton startet mit „Nachtflug beginnen“.
- „Ton aus“ oben links schaltet ab. Das Spiel merkt sich das und startet beim nächsten Mal ohne Ton.
- Geht der Tab in den Hintergrund, schweigt der Ton.

**Sonst ändert sich nichts.** Welt, Flug, Steuerung, Texte und Spielstand sind wie in V0.3.4.

**Hörproben:** `experimente/klang_v1/klangproben.html` spielt jeden Klang einzeln und vier Stimmungen als Schleife (Am Nest,
Flug übers Dorf, An der Mühle, Am Mondsee). Dafür muss man nicht spielen.

## Nachweis

Das vollständige Gate lief im Release grün: 28 Prüfungen, 106 s. Rechner: Ryzen 7 6800H, Windows 11, Chromium 148,
Node 22.17.

**Wie das mit Ton funktioniert:** Alle bisherigen Tests laufen mit der Einstellung „Ton aus“. Dann startet V0.3.5 ohne Ton
und zeigt „Ton an“, genau wie V0.3.4. So bleiben alle Vergleiche Byte für Byte mit der eingefrorenen V0.3.4 gültig. Was
der Ton tut, prüft der neue Test t18.

| Prüfung | Ergebnis |
|---|---|
| Eingefrorene Versionen (V0.3.2 bis V0.3.5, HTML und ZIP) | alle 10 Dateien unverändert |
| Build zweimal gebaut, Formatierung, ESLint, Schichten (38 Module) | ok |
| Welt ohne Browser und Welt-Hash aus dem GPU-Speicher | gleich V0.3.4 |
| t1 Laden: 0 Konsolenfehler und -warnungen, auch mit Ton (Start wie ein Spieler) | ok |
| t3 Bewegung, t4 Interaktion, t11 Abnahme V0.3.4, t14 Bilder, t15 Layout, t17 HUD-Texte | Build = V0.3.4, Byte für Byte |
| t13 Test-Zugang, t16 Exporte | ok |
| **t18 Klang** | siehe unten |

**t18 Klang** spielt 29 feste Aktionen zweimal, einmal ohne und einmal mit Ton: im Nest laufen, abheben, auf einem Dach
landen, gegen ein Haus fliegen, Feder greifen und im Nest ablegen, Schlüssel zum Nachtwächter bringen, Maus greifen, bei
den Hühnern rufen, den Fuchs verscheuchen und angreifen, zur Mühle und zum Mondsee, Heimkehr.

- **Der Ton ändert nichts am Spiel:** Nach jeder der 29 Aktionen sind Eule, Kamera, Bewohner, Tiere, Gegenstände und HUD mit
  und ohne Ton gleich.
- **Alle 17 Klangarten erklingen:** Flügel, Abheben, Landen, Schritte, Anstoßen, Greifen (3×), Loslassen, Nest, Schlüssel
  zurück, Krallenstoß, Fuchs, Ruf, Heimkehr, Hühner, Maus, Mühlrad, Frosch. Höchstens 16 Klänge gleichzeitig (Grenze 28),
  keiner verworfen.
- **Hintergrund:** Wind und Grillen überall, Wasser am Mondsee und an der Mühle, das Mühlrad nur in ihrer Nähe.
- **Ton aus:** Der Knopf schaltet ab, der Audio-Kontext schläft danach. Nach Neuladen und Start bleibt es still. Wieder
  einschalten geht.
- **Jeder Klang einzeln, offline gerechnet:** 31 Klänge und 3 Hintergrundspuren. Alle hörbar, nirgends übersteuert (lautester
  Wert 0,54 beim Ruf, Grenze 0,9), keine ungültigen Werte, alle klingen innerhalb ihrer Länge plus Nachhall aus.
- **0 Konsolenfehler und -warnungen.**

**Gegenprobe:** Ich habe absichtlich eingebaut, dass der Ton die Blickrichtung der Eule um ein Milliardstel verschiebt.
t18 meldete sofort Abweichungen ab der ersten Aktion.

**Was ich beim Aussteuern gefunden und behoben habe:**

- ein Knacken am Anfang jedes Klangs: Ein Lautstärkeregler stand für den ersten Abtastwert auf voll
- ein Knacken in den glockenartigen Tönen: Obertöne endeten abrupt
- zu leise Mischung für Handy-Lautsprecher: Gesamtlautstärke um etwa 4 dB angehoben

Dafür habe ich die Klänge als Spektrum gezeichnet und die Pegel gemessen.

## Leistung im Wechsel

Gemessen im Wechsel: V0.3.4 ohne Ton gegen V0.3.5 mit Ton. Je 3 Läufe pro Version.

- Szenario: Handy-Format 915 × 412, DPR 2,625, CPU 4-fach gedrosselt, Autopilot-Route etwa 65 s
- Kontrolle: In diesem Aufbau läuft der Ton wirklich (Audio-Kontext „running“, Hintergrundspuren aktiv).

| | FPS | Frame-Abstand p50 / p95 | JavaScript pro Frame p50 / p95 / p99 | Long Tasks | Laden | Weltaufbau |
|---|---|---|---|---|---|---|
| V0.3.4 ohne Ton, Median aus 3 | 60,0 | 16,7 / 16,7 ms | 1,7 / 2,4 / 2,7 ms | 0 | 2.685 ms | 2.393 ms |
| V0.3.5 mit Ton, Median aus 3 | 60,0 | 16,7 / 16,8 ms | 1,8 / 2,6 / 3,0 ms | 0 | 2.624 ms | 2.314 ms |
| Unterschied | 0 | 0 / +0,1 ms | +0,1 / +0,2 / +0,3 ms | 0 | −61 ms | −79 ms |

Alle 6 Läufe schafften die Route vollständig.

- **Rechenzeit:** Der Ton kostet pro Bild etwa 0,1 bis 0,3 ms JavaScript. Das liegt im Bereich, in dem dieselbe Datei von
  Lauf zu Lauf schwankt.
- **Bildrate:** bleibt bei 60.
- **Rechnen des Klangs selbst:** Das passiert in einem eigenen Audio-Thread des Browsers und zählt hier nicht mit. Auf deinem
  Handy ist es nicht gemessen.

Eine erste Messung war ab dem zweiten Durchgang gestört: Auch V0.3.4 fiel dort auf 56 FPS, und ihre Ladezeit stieg von 2,6
auf 4 s. Diese Messung habe ich verworfen und bei ruhigem Rechner wiederholt; oben steht die Wiederholung.

## Was nicht geprüft ist

- **Wie es klingt:** Ich kann nicht hören. Geprüft sind Pegel, Übersteuerung, Ausklingen und die Form im Spektrum; ob es
  schön klingt, entscheidest du.
- **Echtes Handy:** Lautsprecher, Lautstärke und Leistung auf deinem Gerät.
- **Andere Browser:** Getestet mit Chromium 148. Safari und Firefox kennen dieselben Web-Audio-Bausteine, sind aber nicht
  geprüft.

## Was du testen kannst

1. Hörproben-Seite: jeden Knopf einmal, dann die vier Stimmungen.
2. Im Spiel: Start, eine Runde ums Dorf, auf einem Dach landen, etwas greifen und ins Nest bringen, bei den Hühnern rufen,
   zur Mühle und zum Mondsee fliegen, „Ton aus“ und neu laden.
3. Sag mir, was zu laut, zu leise oder zu künstlich klingt. Jeder Klang ist ein eigenes kleines Rezept und lässt sich
   einzeln nachstellen.

- V0.3.5: https://emfau88.github.io/wickwood/Wickwood_V0.3.5/wickwood_v0.3.5.html
- Hörproben: https://emfau88.github.io/wickwood/experimente/klang_v1/klangproben.html
