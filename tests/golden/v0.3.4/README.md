# Sollwerte V0.3.4

Diese Dateien halten fest, wie sich `Wickwood_V0.3.4/wickwood_v0.3.4.html` (SHA-256 `8a8112e5…4fd9275f`) im Test verhält.
Jede neue Version, die nur den Aufbau des Quelltexts ändert, muss genau dieselben Werte liefern.
Erstellt am 11.12.2026 mit Node 22.17.1, Playwright 1.60.0 und Chromium 148 (`--use-angle=d3d11`) unter Windows 11.

| Datei | erzeugt von | Inhalt |
|---|---|---|
| `world.json` | `node tools/world-fingerprint.js <datei> --expect tests/golden/v0.3.4/world.json` | Zufalls-Fingerabdruck (`seed` nach Welt, Eule, Glühwürmchen), Weltzahlen, Farb-Hash, Geometrie-Hash unter Node. Ohne Browser, unter 1 s |
| `hash.json` | `tests/browser/t12_hash.js` | Geometrie-Hash `7269840d` und Farb-Hash `9b082672` aus dem GPU-Speicher, Weltzahlen, 0 Konsolenfehler |
| `move.json` | `tests/browser/t3_move.js` (wie `audit/tests/t3_move.js`) | Flugbahnen: Kollision, Landen, Laufen, Abheben, Kamera (60 Hz, fester Zeitschritt) |
| `interact.json` | `tests/browser/t4_interact.js` | Greifen, Nestanflug, Kamera-Routen, Spielstand; dazu `realtimeFrames` (muss 0 sein, siehe unten) |
| `v034.json` | `tests/browser/t11_v034.js` (wie `audit/tests/t11_v034.js`) | Abnahme V0.3.4: Gegenstände auf Hindernissen, Landeplätze, Tiefflug, Abheben, Reparatur alter Spielstände |
| `images.json` | `tests/browser/t14_images.js` | Bild-Hashes von acht festen Ansichten (960 × 540). Gilt nur für die hier eingetragene GPU (`gpu`) mit demselben Treiber und Browser |
| `texts.json` | `tests/browser/t17_texts.js` | Inhalt aller HUD-Felder nach 57 festen Aktionen (Meldung, Hinweis, Ort, Zustand, Tempo, Krallen, Nest, Knöpfe); 51 der 59 Texte aus `src/content/texts.de.js` kommen darin vor. Erzeugt in Schritt 7b aus der Referenz |

## Wiederholbarkeit

Stand nach Schritt 2. Die Erkenntnis aus Schritt 0 war zu optimistisch und ist hier korrigiert.

- **Schritt 0:** Alle vier Browser-Ergebnisse kamen zweimal Byte für Byte gleich heraus und glichen den Messdaten aus
  `Wickwood_V0.3.4/messdaten/`. Ich hatte daraus geschlossen, dass kein Feld schwankt.
- **Schritt 2:** Im ersten vollständigen Gate wich t4 ab, und zwar auch die Referenz selbst. Betroffen waren die Greif-Werte
  (`grab`, `foxMouse`). Ursache: Zwischen dem Laden der Seite und dem Teststart laufen Echtzeit-Frames, in denen Fuchs und
  Mäuse weiterlaufen. Wie viele es sind, hängt vom Rechnertakt ab.
- **Lösung:** t3, t4 und t11 halten jetzt die Browser-Uhr beim Laden an (`freezeTime()` in `tests/lib.js`, Playwright-Clock).
  Dann läuft kein einziger Frame in Echtzeit; alles bewegt sich nur durch die Rechenschritte des Tests. t4 schreibt zur
  Kontrolle `realtimeFrames` (muss 0 sein). Am Spiel ändert sich dafür nichts.
- **Nachweis:** t4 dreimal gegen die Referenz und dreimal gegen den Build: sechsmal dieselben Bytes. t3 und t11 liefern mit
  angehaltener Uhr unverändert dieselben Bytes wie zuvor.
- **Abweichung zu den Messdaten:** `interact.json` unterscheidet sich von `messdaten/interaktion_v034.json` nur durch die
  neue Zeile `realtimeFrames`. `move.json` und `v034.json` sind weiterhin gleich den Messdaten.
- **t1_smoke** meldet 0 Konsolenfehler und -warnungen. Seine Ladezeit (`loadWall`) ist Echtzeit und kein Sollwert.

## Geometrie-Hash und JavaScript-Engine

Derselbe Weltcode ergibt in Chromium 148 den Geometrie-Hash `7269840d`, unter Node 22 (V8 12.4) aber `5948ee46`.
Geprüft wurde das mit identischem Code in beiden Umgebungen. Zufallsfolge, Zahlen und Farb-Hash sind gleich.
Die Abweichung liegt in den letzten Bits von Winkelfunktionen und ist im Bild nicht sichtbar.
Folgen:

- Der Geometrie-Hash ist nur innerhalb derselben Engine-Version ein Sollwert. `world-fingerprint.js` vergleicht ihn nur,
  wenn die V8-Version mit `_v8` in `world.json` übereinstimmt.
- Nach einem Update von Playwright oder Chromium kann sich `7269840d` verschieben, ohne dass sich die Welt geändert hat.
  Deshalb vergleicht das Regressions-Gate neue Builds immer mit der eingefrorenen V0.3.4 im selben Lauf.
- Auf Handys mit anderer Chrome-Version liegen einzelne Eckpunkte womöglich um Bruchteile eines Mikrometers anders. Das ist ohne Auswirkung.

## Neu erzeugen

`npm test` erzeugt sie bei jedem Lauf neu für die Referenz (`tests/out/ref/`) und vergleicht sie mit diesen Dateien.
Weicht die Referenz ab, obwohl V0.3.4 unverändert ist (`tools/check-frozen.js`), hat sich die Testumgebung geändert,
etwa durch ein Browser-Update. Dann gilt weiter der Vergleich Build = Referenz im selben Lauf, und die Sollwerte werden
nach Prüfung aus `tests/out/ref/` neu übernommen.

## Texttest t17 und die angehaltene Uhr (Schritt 7b)

t17 lässt echte Frames laufen (`page.clock.runFor`), weil nur der Frame-Ablauf das HUD schreibt. Zwei Fallen, beide im
Test gelöst, am Spiel ändert sich nichts:

- Der erste Frame nach dem Laden ist je nach Lauf 1 ms länger oder kürzer: Die angehaltene Uhr liegt nicht immer gleich
  zum 16-ms-Raster der Frames. Der Test wartet deshalb zwei Frames ab und setzt dann `runtime.simTime = 0`.
- `runFor(17 × n)` lässt je nach Lage n oder n+1 Frames laufen. Der Test rückt deshalb in 16-ms-Fenstern vor (genau ein
  Frame je Fenster) und bricht ab, wenn die Zahl nicht stimmt. Klicks löst er im Seitenskript aus, nicht mit
  `page.click()`, das selbst auf Animationsframes wartet.

Nachweis: je dreimal Referenz und Build, sechsmal dieselben Bytes. Vorher wichen zwei von sechs Läufen ab, Referenz wie
Build, immer ab dem Schritt „fliegt nah nest“.
