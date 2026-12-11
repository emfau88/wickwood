# Sollwerte V0.3.4

Diese Dateien halten fest, wie sich `Wickwood_V0.3.4/wickwood_v0.3.4.html` (SHA-256 `8a8112e5…4fd9275f`) im Test verhält.
Jede neue Version, die nur den Aufbau des Quelltexts ändert, muss genau dieselben Werte liefern.
Erstellt am 11.12.2026 mit Node 22.17.1, Playwright 1.60.0 und Chromium 148 (`--use-angle=d3d11`) unter Windows 11.

| Datei | erzeugt von | Inhalt |
|---|---|---|
| `world.json` | `node tools/world-fingerprint.js <datei> --expect tests/golden/v0.3.4/world.json` | Zufalls-Fingerabdruck (`seed` nach Welt, Eule, Glühwürmchen), Weltzahlen, Farb-Hash, Geometrie-Hash unter Node. Ohne Browser, unter 1 s |
| `hash.json` | `audit/tests/t12_hash.js` | Geometrie-Hash `7269840d` und Farb-Hash `9b082672` aus dem GPU-Speicher, Weltzahlen, 0 Konsolenfehler |
| `move.json` | `audit/tests/t3_move.js` | Flugbahnen: Kollision, Landen, Laufen, Abheben, Kamera (60 Hz, fester Zeitschritt) |
| `interact.json` | `audit/tests/t4_interact.js` | Greifen, Nestanflug, Kamera-Routen, Spielstand |
| `v034.json` | `audit/tests/t11_v034.js` | Abnahme V0.3.4: Gegenstände auf Hindernissen, Landeplätze, Tiefflug, Abheben, Reparatur alter Spielstände |

## Wiederholbarkeit

Alle vier Browser-Ergebnisse wurden zweimal hintereinander erzeugt und waren beide Male Byte für Byte gleich.
`move.json`, `interact.json` und `v034.json` sind außerdem Byte für Byte gleich mit `bewegung_v034.json`,
`interaktion_v034.json` und `abnahme_v034.json` aus `Wickwood_V0.3.4/messdaten/`, die Tage vorher für den Testbericht entstanden.
Es gibt also kein Feld, das von Lauf zu Lauf schwankt; alle Felder gelten als Sollwert.
`t1_smoke.js` meldet in beiden Läufen 0 Konsolenfehler und -warnungen; seine Ladezeit (`loadWall`) ist Echtzeit und kein Sollwert.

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

```
cd audit/tests
node instrument.js ../../Wickwood_V0.3.4/wickwood_v0.3.4.html
node t12_hash.js && node t1_smoke.js && node t3_move.js && node t4_interact.js && node t11_v034.js
```

Die Ergebnisse landen als `res_*.json` im aktuellen Verzeichnis.
