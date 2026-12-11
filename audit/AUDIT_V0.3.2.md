# Wickwood V0.3.2 – Audit

Stand: 11.12.2026 · Referenz: `Wickwood_V0.3.2/wickwood_v0.3.2.html` (107.737 Bytes, SHA-256 `66a6eb0f…40fca15`). Die Datei wurde nicht verändert, der Hash ist nach allen Tests identisch.

## Kurzfazit

- **Technisch ist V0.3.2 solider, als ein 105-KB-Prototyp vermuten lässt.** Die Bildrate liegt stabil bei 60 FPS, auch bei 6-fach gedrosselter CPU. In 2.618 automatisierten Anflügen auf Felsen, Baumstämme und Häuser blieb die Eule kein einziges Mal hängen und durchdrang nichts.
- **Spielerisch ist es noch kein Spiel, sondern ein sehr gut fliegbarer Spielplatz.** Es gibt keine Schleife aus Ziel, Entscheidung und Konsequenz. Der Knopf „Heimkehr“ ersetzt sogar den Heimflug, auch mit Beute in den Krallen.
- **Visuell tragen die Stimmung und das Dorf.** Wiesen, Wälder, Ruinen und Rauch wirken dagegen generisch oder wie Platzhalter, ebenso die Rückansicht der Eule, also die Ansicht, die man fast immer sieht.
- **Drei reproduzierbare Fehler sind relevant:**
  - Gegenstände, die auf Ruinenpfeiler oder große Felsen fallen, gehen dauerhaft verloren, auch im Speicherstand.
  - In das eigene Nest kann man praktisch nicht hineinfliegen (0 von 60 Versuchen).
  - Im Tiefflug durchs Dorf springt die Kamera etwa 47-mal pro Minute.
- **Die Codebasis hat gute Grundideen, ist aber kaum noch sicher änderbar.** Gut sind die zentrale CONFIG, die 20-Hz-Simulation und die getrennte Zufallsquelle. Dagegen stehen Zeilen mit bis zu 4.100 Zeichen, fehlende Versionsverwaltung und Geometrie, die an mehreren Stellen doppelt gepflegt wird.

---

## 1. Methode und Grenzen

**Vorgehen**
- Den gesamten Code gelesen (937 Zeilen).
- Das Spiel in Chromium 148 über Playwright ausgeführt, mit echter GPU (AMD Radeon iGPU, D3D11/ANGLE) statt Software-Rendering.
- Für die Tests eine instrumentierte Kopie (`inst.html`) verwendet. Sie enthält nur Zeitmarken und einen Zugriff auf die vorhandenen Closure-Objekte (`window.__ww`). Die Spiellogik ist unverändert.
- Die Bewegungstests rufen die spieleigenen Funktionen `move()`, `updateCamera()` und `Living.update()` mit festem Zeitschritt von 1/60 s auf. Das ist deterministisch und reproduzierbar.
- Startpunkte, die bereits in einem anderen Hindernis lagen, habe ich ausgeschlossen. Sie hätten Testartefakte erzeugt, keine Spielfehler.
- Die Performance habe ich in Echtzeit auf einer Autopilot-Route gemessen: 15 Wegpunkte, 65 s, vom Nest über den Dorf-Tiefflug, die Mühle, den Wald, den Mondsee und das Ackerland bis zum Höhenflug.
- Für Mobilgeräte habe ich einen Viewport von 915×412 bei DPR 2,625 (typisches Android-Querformat) mit Touch-Emulation und 4- bzw. 6-facher CPU-Drosselung verwendet.

**Grenzen**
- Ich hatte kein echtes Smartphone. Die CPU-Drosselung simuliert nur eine langsamere CPU, keine Mobil-GPU, keine Wärmedrosselung und keine WebView-Eigenheiten. Die AMD-iGPU ist deutlich stärker als typische Mobil-GPUs.
- Das Audio habe ich nur im Code geprüft, nicht angehört.
- Es gibt keine 60-FPS-Videoaufnahme, nur Screenshots.
- Die sichtbare Überschneidung von Eulenkörper und Hang habe ich nicht gesondert gemessen, nur die logische Position.
- Ob etwas Spaß macht, kann man nicht automatisiert messen. Aussagen zum Spielgefühl beruhen auf Code und Mechanik-Messungen.

---

## 2. Messergebnisse

### 2.1 Codebasis

| Punkt | Befund |
|---|---|
| Umfang | 107.737 Bytes, 937 Zeilen, längste Zeile 4.113 Zeichen, über 30 Zeilen mit mehr als 400 Zeichen |
| Struktur | eine IIFE, 19 nummerierte Abschnitte, zentrale `CONFIG` |
| CSS | drei aufeinanderfolgende Blöcke, die sich gegenseitig überschreiben (Z. 5, 7, 9) |
| Versionierung | kein Git-Repository; die Oberfläche zeigt zweimal „0.3.1“ an (Z. 10) |
| Toter Zustand | `flight.manualTakeoff` wird nie auf `true` gesetzt |
| Fehlerbehandlung | kein try/catch in der Frame-Schleife (Z. 836–855): eine einzige Exception friert das Spiel ein |

### 2.2 Laden und Speicher

| Szenario | Weltgenerierung (Main-Thread blockiert) |
|---|---|
| Desktop | 0,6–0,7 s |
| CPU 4× | 2,3–2,5 s |
| CPU 6× | 3,6–3,9 s |

- **Ladeanzeige:** Während der Generierung ist der Main-Thread blockiert, und es gibt keine Ladeanzeige.
- **JS-Heap:**
  - Direkt nach dem Laden belegt der JS-Heap **170 MB**, nach der Garbage Collection nur noch **27 MB**. Die Meshgenerierung erzeugt also mindestens 140 MB temporären Müll: JS-Zahlenarrays mit 10 Werten pro Vertex und Zwischenarrays aus `add/sub/mul`.
  - Für speicherschwache WebViews, etwa In-App-Viewer, ist das ein plausibles Absturzrisiko. Nachgewiesen ist es nicht.
- **Geometrie:**
  - insgesamt 213.649 Dreiecke, nicht indiziert, 40 Bytes pro Vertex, ergibt 24,5 MB Vertexpuffer
  - 196 Welt-Chunks, 42 Deko-Chunks, 24 Wasser-Chunks
  - 1.073 Kollisionskörper (12 Häuser, 848 Zylinder, 213 Felsen) und 29 Landeplätze

### 2.3 Laufzeit

| Szenario | Canvas | FPS | Frames > 20 ms | JS pro Frame (p50 / p95 / max) |
|---|---|---|---|---|
| Desktop 1280×720 | 1280×720 | 60,0 | 0 % | 0,4 / 0,6 / 1,2 ms |
| Smartphone 915×412 @2,6 | 1235×556, 4×MSAA | 60,0 | 0 % | 0,4 / 0,6 / 1,1 ms |
| … mit CPU 4× | 1235×556 | 60,0 | 0 % | 1,8 / 2,6 / 4,5 ms |
| … mit CPU 6× | 1235×556 | 60,0 | 0 % | 2,7 / 4,1 / 7,0 ms |

- **Pro Frame:** im Mittel rund 100 Draw Calls (maximal 196) und rund 98.000 Dreiecke (maximal 135.000).
- **Renderkosten inklusive GPU** (gemessen mit `gl.finish`) bei Smartphone-Auflösung: 0,1–0,5 ms.
- **Adaptive Auflösung:** Sie hat in keinem Lauf eingegriffen.
- **Einordnung:** CPU und GPU haben sehr viel Reserve. Nicht die Performance begrenzt künftige Qualität, sondern Inhalt und Struktur. Eine Mobil-GPU ist 5- bis 15-mal schwächer, deshalb ist eine Messung auf dem echten Gerät per Chrome Remote Debugging nötig.

### 2.4 Kollision (deterministisch, 60 Hz)

| Ziel | Anflüge | hängen > 0,3 s | Durchdringung | Anmerkung |
|---|---|---|---|---|
| Felsen (24 Stück, r ≥ 0,8) | 932 | 0 | 0 | 925 vorbei, 7 vorher automatisch gelandet |
| Baumstämme (20) | 610 | 0 | 0 | alle vorbei |
| Häuser (12; 3 Höhen, 2 Tempi, 2 Stickstellungen) | 1.076 | 0 (max. 0,13 s) | 0 | 890 vorbei, 194 endeten mit automatischer Landung |
| Alter Baum (16 Richtungen × 4 Höhen) | 64 | **13** (5 davon > 1 s, max. 1,32 s) | 0 | alle 13 von der Portalseite: die Eule landet im hohlen Stamm |

### 2.5 Landen, Laufen, Abheben

Wiesen: 60 offene Stellen, Start 3,2 Einheiten über dem Boden, Reisetempo.

| Eingabe | gelandet | Ø Zeit |
|---|---|---|
| Stick 50 % nach unten gehalten | 58/60 | 1,7 s |
| Stick 100 % nach unten gehalten | 59/60 | 1,8 s |
| erst sinken, dann loslassen | **1/60** | – |
| Tiefflug mit Flügelschlag | 0/60 | – (minimal 0,52 über dem Boden) |
| Tiefflug im Reisetempo, Stick leicht unten (−15 %) | 0/60 | – |
| geradeaus, Stick neutral | 0/60 | – |

- **Nach der Landung:** Die Position liegt in allen Fällen exakt auf der Oberfläche (Abweichung 0).
- **Dach, Ast und manuelle Landung:**
  - Dach beim Anflug: 33/48
  - Ast beim Anflug: 5/24
  - Knopf „Landen“ zu den Landeplätzen: 27/29. Es scheitern „Eingang zur Baumhöhle“ und „Mondinsel“.
- **Laufen:** 34 Läufe à 10 s mit kreisendem Joystick auf Wiese, Dach, Ast und Nest:
  - kein ungewolltes Abheben
  - keine Abweichung von der Oberfläche
  - an Kanten bleibt die Eule stehen, statt herunterzufallen
- **Abheben:** Mit dem Flügel-Knopf von Wiese, Dach, Nest und unterer Baumhöhle funktioniert es überall (3,1–3,5 Einheiten Höhengewinn in 2 s).

### 2.6 Nestanflug (der wichtigste Ort des Spiels)

60 Flüge durch das Portal Richtung Nest: 5 seitliche Versätze × 3 Höhen × 4 Eingaben.

| Eingabe | im Nest gelandet | im Stamm gefangen |
|---|---|---|
| Stick neutral | 0/15 | 15 |
| Stick 30 % unten | 0/15 | 15 |
| Stick 60 % unten | 0/15 | 12 (3 woanders gelandet) |
| Knopf „Landen“ | 0/15 | 0, landet stattdessen auf einem Ast |

Warum das passiert:
- **Neutraler Stick:** Die automatische Landung löst nur aus, wenn die Eule weniger als 0,36 Einheiten über der Laufhöhe ist (Z. 570). Fliegt man etwas höher an, fliegt die Eule über das Nest hinweg in die Rückwand.
- **Gedrückter Stick:** Die Eule sinkt in weniger als 1 s unter die Plattform und gerät in den hohlen Stamm. Dort bleibt sie in 41 von 45 Flügen länger als 0,3 s hängen.
- **Knopf „Landen“:** `landing()` (Z. 622–624) wählt das nächstgelegene Ziel. Vor dem Portal ist das bis etwa 6 m Abstand der „Heimatast“ oder ein „Alter Ast“. Das Nest wird erst ab etwa 3,5 m gewählt.

Praktisch ist das Nest also nur über den Knopf „Heimkehr“ erreichbar. Dieser Teleport nimmt auch einen getragenen Gegenstand mit. Im Test lag die Münze 145 m entfernt; nach Teleport und Ablegen war sie im Nest gespeichert.

### 2.7 Kamera

Ein Kamerasprung ist hier eine Bewegung der Kamera um mehr als 0,35 Einheiten in einem einzigen Frame, die zugleich mehr als das 2,5-Fache der Eulenbewegung beträgt.

| Route (Autopilot) | Sprünge pro Minute |
|---|---|
| Dorf, tief (2,5 über Boden) | **46,6** |
| Wiese, Tiefflug mit Flügelschlag | 35,7 |
| Wald, tief (3 Einheiten) | 2,7 |
| Dorf über den Dächern (6,5) | 0 |
| Wald über den Kronen | 0 |

- **Größe der Sprünge:** 0,35–0,65 Einheiten, Median 0,43–0,56.
- **Ursache:**
  - In 19 von 24 untersuchten Fällen springt die Kamera hart auf die Zielposition (`next=want`, Z. 740), sobald die geglättete Position ein Hindernis oder das Terrain berühren würde.
  - In den übrigen Fällen verkürzt sich der Kameraabstand schlagartig (Z. 738).
- **Baumkronen:** Die Kamera ignoriert Laub. Im Wald kann eine Krone das ganze Bild verdecken (Screenshot 16).
- **Nach dem Abheben:** Startet man aus dem Nest und sieht sich um, kann das Innere des Stamms das Bild füllen (Screenshot 42).
- **Früherer Fix:** Die Korrektur aus V0.2 (Zucken bei Bodenkontakt) hält im offenen Gelände.

### 2.8 Greifen und Interaktion

Gegenstände im Flug: 5 Gegenstände × 8 Richtungen, gerader Überflug.

| Höhe über Gegenstand | seitlicher Versatz | Reisetempo: greifbar / Zeitfenster | Flügelschlag: greifbar / Zeitfenster |
|---|---|---|---|
| 0,8 | 0 | 29/36 · 0,69 s | 30/36 · 0,34 s |
| 1,6 | 0 | 32/36 · 0,63 s | 29/36 · 0,27 s |
| 1,6 | 1,2 | 29/36 · 0,57 s | 28/36 · 0,25 s |
| 2,6 | 0 | 27/36 · 0,46 s | 0/36 |
| 1,6 | 2,4 | 29/34 · 0,38 s | 20/34 · 0,10 s |

- **Füchse und Mäuse:**
  - Fuchs (tiefe Verfolgung): 27 von 32 Anflügen bieten ein Angriffsfenster, im Mittel nur **0,25 s**.
  - Maus: 50 von 53, im Mittel 0,91 s.
  - Wer im Flug greifen will, muss also innerhalb von etwa 0,3–0,7 s drücken. Eine Greifhilfe gibt es nicht.
- **Was funktioniert:**
  - Den Schlüssel dem Nachtwächter zurückgeben
  - Gegenstände im Nest ablegen, sowohl sitzend als auch aus dem Flug fallen gelassen
  - Nach dem Neuladen sind „im Nest“ und „zurückgegeben“ erhalten

**Verlust von Gegenständen (kritisch)**
- Auf einen Ruinenpfeiler fallen gelassen, sinkt die Münze in den Pfeiler hinein: Sie liegt auf y = −0,22, die Pfeileroberkante liegt bei 5,13.
- Ein Edelstein auf einem großen Felsen fällt ebenso in den Felsen.
- Danach ist der Gegenstand aus 65 Sitzpositionen und allen getesteten Flugpositionen nicht mehr greifbar. So wird er gespeichert, auch nach dem Neuladen. Er ist dauerhaft verloren.
- **Ursache:** Begehbare Flächen (`walkSupport`, Z. 530–534) und feste Körper (`solid`, Z. 536–539) sind zwei getrennt gepflegte Listen. Felsen, Ruinenpfeiler, die Mondinsel und die Stammwand sind fest, aber nicht begehbar.
- **Folge derselben Ursache:** Die Eule kann auch nicht auf Ruinenpfeilern oder der Mondinsel landen, obwohl beide als Landeplätze benannt sind.

### 2.9 Mobile Oberfläche und Touch

- **Layout:** Bei 915×412, 740×360 und 412×915 überlappen sich keine HUD-Elemente.
- **Knopfgröße:** 53×49 px im Querformat, knapp über der 48-dp-Richtlinie.
- **Multi-Touch:** Joystick und Flügel gleichzeitig funktioniert. Joystick und Umsehen per Wischen gleichzeitig funktioniert ebenfalls: Die Kamera dreht sich, während man lenkt.

### 2.10 Größenverhältnisse (aus den Modellmaßen)

| Figur | Höhe im Spiel | umgerechnet (Mensch 1,87 Einheiten ≙ 1,75 m) | real |
|---|---|---|---|
| Mensch | 1,87 | 1,75 m | – |
| Eule, stehend | ≈ 0,8 | ≈ 0,75 m | Uhu 0,6–0,75 m, Waldkauz ≈ 0,4 m |
| Huhn | 0,82 | 0,77 m | ≈ 0,4 m |
| Fuchs (bis Ohrspitzen) | 1,26 | 1,2 m | ≈ 0,5 m |
| Maus (Länge ohne Schwanz) | 0,76 | 0,7 m | 0,08–0,1 m |

- **Eule:** Sie hat jetzt etwa Uhu-Größe. Das ist vertretbar, die Federohren passen sogar zum Uhu.
- **Maus:** Sie ist der eigentliche Ausreißer, etwa neunmal zu groß. Neben den Hühnern wirkt sie wie eine Ratte oder ein kleiner Hund (Screenshot 31).

---

## 3. Visuelle Bestandsaufnahme

Screenshots: `audit/shots/`. Die Nummern unten beziehen sich auf die Dateinamen.

**Stärken**
- **Dorf** (10, 13, 30): Fachwerk, Schindelfugen, Fensterkreuze und Laternen-Lichtinseln im Shader. Das ist der überzeugendste Teil des Spiels.
- **Farbstimmung:** kühles Türkis, warmer Bernstein und Tiefennebel ergeben ein schlüssiges, wiedererkennbares Bild.
- **Eulengesicht** (19): große bernsteinfarbene Augen, sympathisch.
- **Nestkammer** (01): warm und geborgen.

**Schwächen**
- **Boden und Wald** (11, 14, 21, 22):
  - flach schattiertes Dreiecksterrain mit sichtbarem zweifarbigem Schachbrettmuster
  - Bäume als Kegel und facettierte Kugeln, nur spärliche Grasbüschel
  - Das sind im Flug 70–80 % des Bildes, und es ist genau die „generische Low-Poly-Techdemo“, die das Projekt vermeiden will.
- **Keine Schatten:**
  - Häuser, Bäume und Figuren schweben optisch.
  - Es gibt nur von Hand gesetzte dunkle Flecken an 9 festen Koordinaten im Shader (Z. 54).
- **Eule von hinten** (01, 41-Hochformat):
  - Die Ansicht, die man fast immer sieht, zeigt klumpige Ellipsoide, die wie Steine wirken.
  - Am Kopf sind sternförmige Pol-Artefakte zu sehen.
  - Es ist die schwächste Ansicht des wichtigsten Assets.
- **Platzhalter:**
  - Rauch als graue Kugeln (30)
  - Ruinen als gestapelte Würfel (15)
  - Mond als flache Scheibe ohne Hof (12)
  - „Mondklippen“ ohne Klippen (17)
  - Mondsee als flache Ellipse (14)
- **Alter Baum** (12):
  - Aus der Ferne wirkt er nicht monumental, die Krone besteht aus Kugeln.
  - Es fehlt eine ikonische Silhouette, und das Nestlicht ist von außen nicht zu sehen.
- **Tonwertumfang gestaucht:** Fast alles liegt im mittleren Türkis, es gibt wenige starke Silhouetten.

---

## 4. Antworten auf die 14 Fragen

### 1. Wie hochwertig ist das bestehende Projekt tatsächlich?

| Bereich | Einschätzung | Begründung |
|---|---|---|
| Technik (für den Umfang) | gut | 105 KB, offline, 60 FPS bei 4–6-facher CPU-Drosselung, 0 Hänger in 2.618 Anflügen |
| Bewegungsgefühl | gut, mit Lücken | Flug und Tiefflug funktionieren; Landen erfordert „Stick halten“; der Nestanflug ist defekt |
| Grafik | gemischt | Dorf und Stimmung gut; Natur, Eulen-Rückseite und Platzhalter schwach |
| Gameplay | früher Prototyp | keine Spielschleife; 5 Gegenstände, 1 Entscheidung (Schlüssel), 1 Ereignis (Fuchs) |
| Wartbarkeit | schwach | Zeilen bis 4.100 Zeichen, kein Repository, keine Tests, doppelt gepflegte Geometrie |

Insgesamt ein ungewöhnlich guter technischer Prototyp, aber noch kein Spiel. Die visuelle Identität ist erst zur Hälfte da.

### 2. Was funktioniert bereits besonders gut?

- **Flugmodell mit Geländeführung:** Schneller Tiefflug ohne ungewollte Landung (0 von 60 mit Flügelschlag) und kein Eindringen in den Boden.
- **Hindernisbehandlung:** Tangentiales Gleiten und Überklettern von Felsen sind nachgewiesen robust.
- **Kontextsteuerung ohne Modusschalter:**
  - Laufen löst nie ein Abheben aus.
  - Der Flügel-Knopf wird am Boden zu „Abheben“.
  - Der Greifen-Knopf wird je nach Lage zu „Angriff“ oder „Ablegen“.
- **Multi-Touch-Steuerung** mit zwei Daumen.
- **Speicherstand:** versioniert und gegen manipulierte Werte validiert.
- **Lebendige Welt:** mit eigener Zufallsquelle und festen 20 Hz sauber von der Weltgenerierung getrennt.
- **Leistungsreserve:** sehr groß.

### 3. Was sind die größten technischen und spielerischen Schwächen?

**Technisch**
1. **Zwei getrennte Geometrie-Wahrheiten** (fest und begehbar). Folge: verlorene Gegenstände und unbenutzbare Landeplätze.
2. **Der Heimatbaum:** Der Nestanflug ist praktisch unmöglich, und die Eule bleibt im Stamm gefangen.
3. **Kamerasprünge** im Tiefflug.
4. **Lade-Spitze:** 170 MB und 2–4 s Blockade ohne Ladeanzeige auf Smartphones.
5. **Hartkodierte, doppelte Koordinaten:**
   - Lichtpositionen und Schattenflecken stehen im Shader (Z. 52–54).
   - Die Stammkollision (Z. 538) dupliziert die Stammgeometrie (Z. 304).
   - Die Schornsteinprüfung (Z. 535) dupliziert Z. 241.
   - Der globale Zufallsgenerator ist reihenfolgeabhängig (Z. 35–36): Ein zusätzlicher Felsen verschiebt alle folgenden Bäume.
   - Jede Weltänderung kann also unbemerkt anderswo etwas zerstören.
6. **Kein Repository, keine Tests, unlesbare Zeilen:** Jede Änderung durch einen Agenten ist ein Risiko.

**Spielerisch**
1. **Kein Grund, irgendwohin zu fliegen:** kein Ziel, kein Einsatz, keine Konsequenz über einen Toast hinaus.
2. **„Heimkehr“ nimmt die Rückkehr weg:** Der Teleport inklusive Beute ersetzt den Kernmoment „zurück zu meinem Baum“.
3. **Entscheidungen ohne Folgen:**
   - Gibt man den Schlüssel zurück, passiert danach nichts.
   - Vertreibt man den Fuchs, wird nur ein Zähler erhöht.
4. **Keine Eulen-Fähigkeiten:**
   - Lautloser Flug, Nachtsicht, Gehör und Beobachten existieren nicht als Mechanik.
   - Die Eule kann im Moment nichts, was eine Drohne mit Greifer nicht auch könnte.
5. **Keine Beziehung zur Eule:** Die Bewohner zeigen nur einen kurzen „Alarm“.
6. **Greifen im Flug ist knapp:** 0,3–0,7 s Zeitfenster ohne Hilfe, beim Fuchs 0,25 s.

### 4. Welche der bisherigen Probleme sind tatsächlich behoben?

| Problem | seit | Status | Beleg |
|---|---|---|---|
| Kamerazucken bei Bodenkollision | V0.1 | **behoben** im offenen Gelände; neue Sprünge an Hindernissen im Tiefflug | 2.7 |
| Kein freies Umsehen | V0.1 | **behoben** | Multi-Touch-Test |
| Redundanter Sturzflug-Button | V0.1 | **behoben** | Code |
| Kleine Welt | V0.1 | **behoben** (400×400) | Code |
| Greifen im Flug schwer | V0.3 | **teilweise**: Zeitfenster 0,3–0,7 s, keine Greifhilfe | 2.8 |
| Bewegung zu schnell für Präzision | V0.3 | am Boden **behoben** (Laufen mit 1,55/s); im Flug weiterhin mindestens 4/s | Code |
| Laufen auf Dächern und Boden fehlt | V0.3 | **behoben** | 34 Laufläufe |
| Nest zu weit unten | V0.3 | höher gelegt, aber per Flug **kaum erreichbar** | 0/60 |
| Eule zu groß | V0.3.1 | jetzt Uhu-Größe (≈ 46 % der Menschenhöhe), vertretbar; Mäuse sind der eigentliche Ausreißer | 2.10 |
| Landen auf Wiesen schwierig | V0.3.1 | **behoben, wenn man den Stick hält** (97 %); beim Loslassen keine Landung (2 %); der Hinweis „Tief & langsam“ (Z. 811) führt in die Irre | 2.5 |
| Versinken im Terrain | V0.3.1 | **logisch behoben**: Die Höhenabfrage entspricht exakt den gerenderten Dreiecken (rechnerisch geprüft, 0 Abweichung). Optische Überschneidung am Hang nicht gemessen | 2.5 |
| Hängenbleiben an Steinen | V0.3.1 | **behoben** | 0/932 |
| Fuchs nicht angreifbar | V0.3.1 | **behoben**, aber nur 0,25 s Fenster | 2.8 |

### 5. Wie gut ist die aktuelle Architektur erweiterbar?

**Gut**
- zentrale CONFIG und nummerierte Abschnitte
- Living World gekapselt, mit eigener Uhr und eigenem Zufallsgenerator
- fester Simulationsschritt
- `window.__wickwood` als lesender Zustand für Tests

**Schwach**
- **Alles in einer Closure.** Systeme greifen direkt auf fremden Zustand zu: Living liest `flight`, `camera` und `graphics` und schreibt in HUD-Elemente; zwei Systeme schreiben in `#hint`.
- **Die Welt ist Code, keine Daten.** Positionen von Häusern, Laternen, Routen und Gegenständen stehen an bis zu vier Stellen: in der Weltfabrik, im Shader, in der Kollision und in Living.
- **Reihenfolgeabhängiger Zufall:** Ein globaler Zufallsgenerator bestimmt die ganze Welt.
- **Rendering:**
  - ein Uber-Shader mit `kind`-Schalter
  - jedes animierte Teil ist ein eigener Draw Call
  - kein Instancing, kein Materialkonzept
- **Mesh-Builder** erzeugen viele kleine Arrays. Heute reicht das (0,4 ms pro Frame), es skaliert aber nicht auf Hunderte Lebewesen oder Generierung zur Laufzeit.

Urteil: Für 2–3 weitere kleine Features reicht es. Für V0.4 mit systemischem Gameplay, mehreren Bewohnern und Konsequenzen braucht es:
- eine Weltbeschreibung als Daten
- ein einheitliches Kollisionsmodell
- ein einfaches Zustands- und Ereignissystem für Konsequenzen

### 6. Wie weit lässt sich der direkte WebGL-Ansatz sinnvoll ausreizen?

Gemessen sind 0,1–0,5 ms GPU-Zeit und 0,4 ms JS pro Frame. Selbst wenn eine Mittelklasse-Mobil-GPU zehnmal langsamer ist, bleibt Platz für:

- **Schatten:** eine Mondlicht-Shadow-Map (statische Teile einmalig oder selten aktualisiert) plus Kontaktschatten unter Figuren
- **Post-Pass:** Tone Mapping, dezentes Bloom für Fenster, Laternen und Mond, Color Grading, Vignette
- **Vegetation:** Instancing für Tausende Gras- und Blumenbüschel mit Wind im Vertex-Shader
- **Terrain:** glatte Normalen, Färbung nach Neigung, Höhe und Rauschen, kleine prozedural erzeugte Texturen (zur Laufzeit generiert, kein Download)
- **Ferne und Wasser:** LOD bzw. Impostors für ferne Bäume, Höhennebel, eine Spiegelung auf dem Mondsee

Teuer wird eigenes WebGL nicht wegen der GPU, sondern wegen fehlender Werkzeuge: kein Szeneneditor, kein Debugger, keine glTF-Pipeline, kein Skelett-Animationssystem, keine Physik.

Three.js brächte Shadow Maps, Post-Processing, glTF, Instancing, Inspector und eine große Community. Der Preis wären rund 150 KB gzip zusätzlich und eine Portierung des Renderers; die Mesh-Builder könnten bleiben.

**Empfehlung:** Bei eigenem WebGL 2 bleiben, für V0.3.3 bis V0.5. Neu bewerten, sobald (a) modellierte, geriggte Figuren über glTF nötig werden oder (b) Schatten und Post-Processing mehr als etwa zwei Arbeitssitzungen kosten. Jetzt nicht wechseln: Es gibt kein gemessenes Problem, das ein Wechsel lösen würde.

### 7. Welche kostenlosen Werkzeuge bringen erheblichen Qualitätsgewinn?

Nach Nutzen geordnet:

1. **Git und GitHub:** privates Repository, GitHub Pages als kostenloser Playlink. Sofort sinnvoll, denn es gibt aktuell keine Versionsverwaltung.
2. **Die Playwright-Testumgebung aus diesem Audit** als Regressionstest-Suite. Sie liegt bereits in `audit/tests/`.
3. **esbuild** (oder Vite mit vite-plugin-singlefile): modularer Quellcode und automatischer Build zu einer HTML-Datei plus ZIP.
4. **Chrome Remote Debugging:** Android-Smartphone per USB, `chrome://inspect`. Liefert echte Frame-Zeiten, Speicher und GPU auf dem Zielgerät und schließt damit die größte Lücke dieses Audits.
5. **Blender mit Python:**
   - Eule und alten Baum von Hand oder halbprozedural formen und kompakt exportieren (quantisierte Vertices, Base64).
   - Die beiden wichtigsten Identitätsträger erreichen so eine Qualität, die Ellipsoid-Stapel nicht schaffen.
6. **Spector.js:** Frame-Debugging, sobald Schatten und Post-Processing dazukommen.
7. **ZzFX bzw. eigene Web-Audio-Synthese sowie FFmpeg mit Opus** für wenige kurze Aufnahmen (Eulenruf, Wind). Audio ist bisher minimal: nur ein Rauschen und ein Sinus-Ruf.

### 8. Ist eine modulare Struktur mit Single-File-Build bereits sinnvoll?

**Ja, jetzt**, als reines Refactoring ohne Verhaltensänderung.

Warum jetzt:
- Mit Zeilen bis 4.100 Zeichen sind Diffs und Reviews unmöglich.
- Die gefundenen Fehler stammen aus Doppelungen, die Module und Weltdaten sichtbar machen würden.
- V0.4 bringt neue Systeme dazu.

**Aufwand:** etwa eine Arbeitssitzung.

**Absicherung durch ein Golden Master:**
- Die gebaute Datei muss exakt dieselbe Welt erzeugen: 213.649 Dreiecke und ein identischer Vertexpuffer-Hash.
- Die deterministischen Bewegungstests müssen identische Spuren liefern.
- Die Reihenfolge der Zufallsaufrufe bleibt dafür erhalten.

**Zielstruktur:**
- `src/config`, `math`
- `render/` (GL, `shaders/*.glsl`)
- `world/` (Terrain, Dorf, Baum, …)
- `owl/`
- `sim/` (Flug, Kollision, Kamera)
- `living/`, `ui/`, `main`
- Build nach `dist/wickwood.html` plus ZIP. Zur Laufzeit bleibt es bei null Abhängigkeiten.

### 9. Welche grafischen Verbesserungen bringen den größten sichtbaren Mehrwert?

Nach sichtbarem Nutzen pro Aufwand:

1. **Rücken und Silhouette der Eule**, also die Ansicht, die man fast immer sieht:
   - geschichtete Federn statt Stein-Ellipsoiden
   - Gefiedermuster über Vertexfarben, weiche Normalen, keine Pol-Artefakte
   - Das hat den größten Effekt auf die Identität.
2. **Schatten:** Kontaktschatten unter Eule, Figuren und Gegenständen (billig) plus eine Mondlicht-Shadow-Map. Objekte stehen dann fest, und es entsteht Tiefe.
3. **Boden und Vegetation:**
   - weiche Terrain-Schattierung mit Variation nach Neigung, Höhe und Rauschen statt Schachbrett
   - verschiedene Baumarten (krumme Eichen, Weiden am Fluss, Birken)
   - instanziertes Gras mit Wind
4. **Post-Pass:** Tone Mapping, dezentes Bloom (Fenster, Laternen, Mondhof) und leichtes Color Grading.
5. **Der alte Baum als Landmarke:**
   - knorrige Silhouette, Brettwurzeln, Moos
   - warmes Nestlicht, das man vom Dorf aus sieht
6. **Platzhalter ersetzen:** Rauch, Ruinen, Klippen mit Wasserfall, Mond.

Dabei gilt: kein Bloom auf alles, und Dunkelheit ist kein Ersatz für Detail.

### 10. Welche Gameplay-Mechaniken haben das größte Potenzial?

1. **Tragen und Fallenlassen als universelles Verb.** Es existiert bereits und funktioniert zuverlässig, kann aber viel mehr auslösen als „ins Nest legen“:
   - Dinge auf Fensterbänke legen
   - in Brunnen oder auf Dächer fallen lassen
   - Gegenstände zwischen Bewohnern vertauschen
   - Mit wenigen Regeln entsteht so ein großer Kombinationsraum.
2. **Beobachten und beobachtet werden.** Wer die Eule bemerkt, hängt von Licht, Abstand, Tempo und Rufen ab. Die Eule kann dadurch heimlicher Beobachter, Omen oder vertraute Gestalt sein, und die Nacht bekommt Bedeutung: Dunkelheit ist Deckung.
3. **Eulensinne als Informationsquelle:**
   - Gehör: Mäuse, Flüstern hinter Wänden, ein weinendes Kind
   - Nachtsicht
   - Das kann nur eine Eule.
4. **Rufen als Signal mit Bedeutung.** Warnung, Omen oder Gruß, je nach Beziehung unterschiedlich gedeutet.
5. **Beziehungen pro Bewohner** (Vertrauen, Angst, Dankbarkeit), abgeleitet aus beobachteten Handlungen statt aus einem globalen Punktestand.
6. **Das Nest als Spiegel:** Was im Nest liegt, ist sichtbar und verändert den Baum.

### 11. Drei ungewöhnliche, aber realistische Spielkonzepte

**A · „Der Nachtbote“ (systemisch)**
- **Idee:**
  - In Wickwood glaubt man, dass Eulen nachts Botschaften tragen.
  - Abends legen Bewohner Dinge auf ihre Fensterbänke: Briefe, kleine Gegenstände, Gaben, manchmal etwas, das für jemand anderen bestimmt ist.
  - Die Eule entscheidet selbst: zustellen, lesen, vertauschen, zurückhalten, stehlen oder an die falsche Person liefern.
  - In der nächsten Nacht reagiert das Dorf. Liebende treffen sich oder zerstreiten sich, Schulden werden bezahlt oder ein Streit bricht aus. Fensterlichter, Wege und das, was man der Eule hinlegt, verändern sich.
- **Spielschleife:** beobachten → Route wählen → präzise auf Fensterbank oder Dach landen → zustellen oder stehlen → Morgengrauen → sichtbare Konsequenzen → das Nest sammelt, was man behalten hat.
- **Moralische Achse:** entsteht aus Handlungen. Ehrlicher Bote, Trickster, Dieb, Kuppler oder Unglücksbote.
- **Vorhanden:** Tragen und Ablegen, Dächer, Fenster (Geometrie existiert), Routen der Bewohner, Nestablage, Speicherstand.
- **Neu nötig:**
  - Fensterbänke als Ablageziele
  - ein kleines Beziehungsgeflecht zwischen 6–8 Bewohnern
  - ein Nachtzyklus mit Morgen-Zusammenfassung
- **Aufwand und Risiko:** inhaltsarm, weil Kombinationen statt geschriebener Quests den Umfang tragen. Risiko: Zustellen könnte sich wie Pflichtarbeit anfühlen. Deshalb zuerst ein Spieltest mit 3 Bewohnern.

**B · „Die Nachtwache“ (ereignisgetrieben)**
- **Idee:**
  - Eine Nacht pro Sitzung. Im Tal passieren Dinge: ein Fuchs am Hühnerstall, ein Dieb an der Mühle, ein Kind im Wald verirrt, eine Laterne fällt ins Heu.
  - Die Eule hört und sieht diese Ereignisse und entscheidet, wohin sie fliegt. Sie kann nicht überall sein.
  - Am Morgen werden die Konsequenzen sichtbar.
- **Moralische Achse:** schützen, ignorieren oder ausnutzen (etwa dem Dieb die Beute abnehmen und selbst behalten).
- **Vorhanden:** Fuchs-Ereignis, Rufen, Angriff. Gehör wäre neu.
- **Risiko:** kann zu Hektik ohne Tiefe werden. Hoher Balancing-Aufwand und mehr KI pro Ereignis.

**C · „Das Gedächtnis des Baumes“ (erzählerisch, Sammeln)**
- **Idee:**
  - Der alte Baum verliert seine Erinnerungen. Bestimmte Gegenstände im Dorf sind „Echos“ seiner Geschichte.
  - Jedes Echo im Nest schaltet eine kurze Szene frei (Diorama oder Erinnerung), und der Baum verändert sich sichtbar.
  - Manche Echos gehören lebenden Menschen, etwa der Ring einer Witwe oder das Spielzeug eines Kindes. Sie zu nehmen, verletzt jemanden.
- **Vorhanden:** Gegenstände, Nest, der Baum als Herzstück.
- **Risiko:** braucht geschriebene Geschichten, also Texterstellung. Wenig Wiederspielwert und wenig systemische Tiefe.

### 12. Welches davon würde ich empfehlen und warum?

**A als Kern, dazu aus C die Idee „das Nest als Spiegel“ als leichte Progression.** Die Gründe:

- **Baut auf dem auf, was nachweislich funktioniert:** Fliegen, Landen auf Dächern, Greifen, Ablegen und Rufen. Das ist gemessen.
- **Nutzt das Dorf und gibt dem Baum eine Funktion:** Das Dorf ist der visuell stärkste Bereich, und der Baum wird zu Postamt und Schatzkammer.
- **Die moralischen Rollen entstehen aus Handlungen:** Beschützer, Dieb, Trickster und Omen.
- **Systemisch und günstig zu testen:** 3 Bewohner und 4 Gegenstandsarten genügen für einen ersten Test. Der Inhalt wächst über Kombinationen.
- **Starke, eigenständige Fantasie:** „Die Eule als Botin“ ist leicht zu verstehen und nicht generisch.

Bevor du dich festlegst: Teste A in V0.4 als eine Nacht von 10–15 Minuten. Fühlt sich das Zustellen nach Pflicht an, lässt sich die Ereignisebene aus B (Fuchs, Dieb) als Unterbrechung ergänzen.

### 13. Welche Funktionen sollten ausdrücklich noch nicht entwickelt werden?

- **Welt:** keine Vergrößerung, keine neuen Biome.
- **Tag/Nacht und Wetter:** kein Tag-Nacht-Wechsel mit Tagphase, kein Wetter.
- **Kampf und Progression:** kein Kampfsystem, keine Lebenspunkte, kein Skilltree, keine Inventar-Oberfläche.
- **Erzählung:** keine Dialogbäume, keine ausgeschriebene Quest-Kampagne.
- **Zuhause:** kein Base-Building und kein Ausbau der Bauminnenräume über das Zeigen gesammelter Dinge hinaus.
- **Extras:** keine weiteren Eulenarten oder Erscheinungsbilder, kein Fotomodus.
- **Plattform:** keine Android- bzw. Capacitor-Verpackung, keine Monetarisierung.
- **Technik:** kein Engine-Wechsel.
- **KI:** keine komplexe Wegfindung und kein Ökosystem; nur so viel KI, wie die V0.4-Situation braucht.

### 14. Was ist der sinnvollste nächste Entwicklungsschritt?

1. Zuerst ein 10-minütiger Gegencheck von V0.3.2 durch dich auf dem Smartphone (Abschnitt 6). Er bestätigt oder widerlegt meine Befunde auf dem echten Gerät.
2. Danach AP1, dann AP2, dann AP3.

---

## 5. Arbeitspakete (priorisiert, maximal drei)

### AP1 – Fundament (ohne sichtbare Änderung)

**Inhalt**
- Git-Repository mit V0.3.2 als markierter Ausgangsversion
- Aufteilung in Module
- Build-Skript, das `dist/wickwood.html` und eine ZIP-Datei erzeugt
- Regressionstests aus diesem Audit, aufrufbar mit `npm test`

**Abnahmekriterien**
- Die gebaute Datei erzeugt eine identische Welt:
  - 213.649 Dreiecke
  - identischer Vertexpuffer-Hash
  - 1.073 Kollisionskörper und 29 Landeplätze
- Die deterministischen Bewegungsspuren für Felsen, Häuser und Landungen sind identisch mit V0.3.2.
- Zur Laufzeit gibt es keine Abhängigkeit. Die Datei ist höchstens 130 KB groß, die ZIP entsteht automatisch.
- `npm test` läuft in unter 10 Minuten und erzeugt einen Bericht mit den Kennzahlen aus Abschnitt 2.
- Dein Smartphone-Test bestätigt: Das Spiel verhält sich genau wie V0.3.2.

### AP2 – V0.3.3 Foundation Polish (nur nachgewiesene Fehler)

**Inhalt**
- **Einheitliches Kollisionsmodell:**
  - Jedes Hindernis liefert sowohl „fest“ als auch „Oberseite“ (Felsen, Ruinenpfeiler, Insel, Stammwand).
  - Beim Laden werden Gegenstände repariert, die bereits in Hindernissen liegen.
- **Nestanflug:**
  - Ein Flug durch das Portal auf Nesthöhe landet im Nest.
  - „Landen“ in Baumnähe bevorzugt das Nest.
  - Die Eule kann nicht mehr im Stamm gefangen werden.
- **Kamera:** keine harten Positionssprünge; weiches Heran- und Herausziehen an Hindernissen.
- **Landeregel:** einheitlich und kommuniziert. Entweder landet das Loslassen in geringer Höhe, oder der Hinweis sagt „Joystick nach unten halten“.
- **Heimkehr:** deine Entscheidung. Mein Vorschlag: bleibt als Notfall-Rückkehr, lässt Getragenes aber an Ort und Stelle fallen.
- **Kleinigkeiten:** Versionsanzeige, toter Zustand `manualTakeoff`, Fehlerschutz in der Frame-Schleife.

**Abnahmekriterien**
- **Ablagetest** auf allen Hindernistypen (Stichprobe von mindestens 200 Kollisionskörpern):
  - 100 % der Gegenstände sind danach greifbar.
  - Kein Speicherstand enthält Gegenstände in Hindernissen.
- **Landeplätze:** Die Eule kann auf Ruinenpfeilern und der Mondinsel landen.
- **Nestanflugtest** (60 Flüge):
  - mindestens 90 % landen bei neutralem oder leicht gedrücktem Stick im Nest
  - 0 Fälle mit mehr als 0,3 s Hängen im Stamm
- **Kamera:** höchstens 5 Sprünge pro Minute im Dorf-Tiefflug (heute 46,6). Die Kamera ist nie in einem Hindernis.
- **Keine Regression:**
  - Felsen, Bäume und Häuser weiterhin 0 Hänger
  - Tiefflug mit Flügelschlag weiterhin 0 Landungen
  - Wiesenlandungen mit gedrücktem Stick mindestens 95 %
  - 60 FPS bei 4-facher CPU-Drosselung
- **Dein Smartphone-Test:** Nestanflug, Gegenstand auf einem Pfeiler, Kamera im Dorf.

### AP3 – V0.4 Gameplay Discovery (nach deiner Konzeptentscheidung)

**Inhalt** (für Konzept A)
- eine Nacht mit 3 Bewohnern und 4–5 Gegenständen auf Fensterbänken
- 1 beobachtbares Geheimnis
- eine Zusammenfassung im Morgengrauen
- Konsequenzen sind in der nächsten Nacht sichtbar: Lichter, Wege, was auf Fensterbänken liegt, Nestinhalt
- keine Dialogbäume, keine Inventar-Oberfläche

**Abnahmekriterien**
- Mindestens 3 klar verschiedene Nachtausgänge, die nur durch Handlungen erreichbar sind, nicht durch Dialogwahl.
- Jede Konsequenz ist spätestens in der nächsten Nacht in der Welt sichtbar, nicht nur als Text.
- Eine Nacht dauert 10–15 Minuten und ist auf dem Smartphone mit einem Daumen pro Seite spielbar.
- Der Speicherstand trägt die Konsequenzen weiter; die neuen Daten sind durch die Regressionstests abgedeckt.
- Dein Urteil nach mindestens 3 Durchgängen: Willst du eine vierte Nacht spielen? Das ist die Go/No-Go-Entscheidung für V0.5.

**Option:** Hat die visuelle Identität Vorrang, lassen sich Eulen-Rücken, Kontaktschatten, Tone Mapping und die Mausgröße als eigener Schritt zwischen AP2 und AP3 einschieben. Das ist deine Entscheidung.

---

## 6. Smartphone-Gegencheck für dich (etwa 10 Minuten, V0.3.2)

Bitte in einem privaten Tab testen. Punkt 4 zerstört sonst dauerhaft die Münze in deinem Speicherstand.

1. Aus dem Nest abheben, eine Kurve fliegen, zurück durchs Portal fliegen und ohne „Heimkehr“ im Nest landen. Erwartung aus den Tests: sehr schwer.
2. Tief (2–3 m) zwischen den Häusern durchs Dorf fliegen. Fallen dir Kamerarucke auf?
3. Über einer Wiese sinken und den Stick loslassen: Landet die Eule? Dann den Stick nach unten halten: Landet sie jetzt?
4. Die Münze vom Ackerland zu den Ruinen tragen und auf einem Pfeiler fallen lassen: Ist sie weg?
5. Den Mondstein im Flug greifen, ohne zu landen: Wie viele Versuche brauchst du?
6. Wie lange bleibt der Bildschirm nach dem Öffnen leer, bevor der Startbildschirm erscheint?
7. Stört dich die Rückansicht der Eule im Nest?

---

## Anhang

- Screenshots: `audit/shots/` (00–22 Zonen, 30–33 am Boden, 40–42 Smartphone)
- Testskripte: `audit/tests/` (siehe README; das Original bleibt unberührt)
- Rohdaten: `audit/results/`

**Wichtige Code-Stellen** (Zeilen in `wickwood_v0.3.2.html`):

| Zeile | Thema |
|---|---|
| 35–36 | globaler, reihenfolgeabhängiger Zufallsgenerator |
| 52–54 | Shader mit hartkodierten Licht- und Schatten-Koordinaten |
| 304 / 538 | Stammgeometrie und separat nachgebaute Stammkollision |
| 241 / 535 | Schornstein und separat nachgebaute Schornsteinprüfung |
| 512 | `reset()`: Heimkehr-Teleport behält den getragenen Gegenstand |
| 530–539 | `walkSupport` und `solid`: getrennte Geometrie-Wahrheiten |
| 570 | Landeabsicht (nur unter 0,36 oder bei gedrücktem Stick) |
| 622–624 | Zielwahl der manuellen Landung |
| 737–740 | Kamera: harter Sprung und schlagartige Abstandsverkürzung |
| 811 | Hinweistext „Tief & langsam: automatisch landen“ |
| 836–855 | Frame-Schleife ohne Fehlerschutz |
