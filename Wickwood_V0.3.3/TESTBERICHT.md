# Wickwood V0.3.3 – Testbericht

Datum: 11.12.2026 · Basis: V0.3.2 (SHA-256 `66a6eb0f…40fca15`, unverändert)
Datei: `wickwood_v0.3.3.html` (108.485 Bytes, SHA-256 `56790c53…81758c28`)

## Was sich geändert hat

Nur die Optik, nach dem Look-Test V3 (siehe `../experimente/look-test_v3/vergleich_farben.jpg`):

- **Palette:** grünere Wiesen, dunklere blaugrüne Nadelbäume, wärmere Wege und wärmeres Holz, warmbraune Eule.
- **Gelände:**
  - Wiesen bekommen großflächige, weiche Farbvariation statt Schachbrettmuster.
  - Die Facetten sind weicher schattiert.
- **Licht:**
  - farbiges Himmelslicht (oben blau, unten dunkel) statt grauem Dunst
  - wärmere und kräftigere Fenster- und Laternenlichter
- **Nebel:** weniger dicht und dunkler blau, dadurch mehr Tiefe und kräftigere Farben.
- **Farbkorrektur:** leichtes Anheben der Sättigung, kühle Schatten, warme Lichter, sanfte Kontrastkurve.
- **Himmel und Bild:** dazu passender Himmelsverlauf und eine dezente Vignette.
- **Versionsanzeige:** korrekt „0.3.3“ (V0.3.2 zeigte noch „0.3.1“).

Unverändert sind die Spiellogik, Geometrie, Kollision, Steuerung, Kamera, Living World und der Speicherstand (`wickwood.living.v1`, Format Version 1). Ein vorhandener Spielstand aus V0.3.2 läuft weiter.

## Geprüft (Chromium 148, Grafik über D3D11)

| Prüfung | V0.3.2 | V0.3.3 |
|---|---|---|
| Welt-Geometrie: Position, Normale, Kennung aller 627.555 Eckpunkte | Hash `7269840d` | Hash `7269840d` (identisch) |
| Farbdaten | `8f9af172` | `9b082672` (beabsichtigt anders) |
| Hindernisse / Landepunkte / Häuser | 1.073 / 29 / 11 | 1.073 / 29 / 11 |
| Bewegungstests: Kollision, Landen, Laufen, Abheben; rund 3.000 Szenarien bei festen 60 Hz | Ergebnisdatei 432.293 Bytes | **Byte für Byte identisch** |
| Interaktion: Greifen, Nestanflug, Kamerarouten, Speichern und Neuladen | – | **0 Unterschiede** |
| Konsolenfehler | 0 | 0 |
| Smartphone-Auflösung 915×412, DPR 2,625, CPU 4× gedrosselt, 65 s Autopilot | 60 FPS, 0 % Frames > 20 ms, JS p95 2,5 ms | 60 FPS, 0 % Frames > 20 ms, JS p95 2,6 ms |
| Renderzeit pro Frame (CPU + GPU, gl.finish), 5 Orte | 0,1–0,3 ms | 0,1–0,3 ms |
| Bedienoberfläche auf dem Handy: Buttons frei, nicht verdeckt | ja | ja (Vignette lässt Berührungen durch) |

Ein erster Messlauf von V0.3.3 hatte einzelne lange Frames. Dabei liefen andere Prozesse parallel. In der ungestörten Wiederholung trat das nicht mehr auf.

Screenshots: `shots/mobil_start.png`, `shots/mobil_nest.png`, `shots/mobil_flug_dorf.png`.

## Nicht geprüft

- Echte Handy-GPU: Der Fragment-Shader ist etwas aufwendiger, gemessen habe ich nur auf einer Laptop-iGPU. Bitte auf deinem Handy prüfen, ob es flüssig bleibt.
- Wirkung auf einem echten Handy-Display (Helligkeit, OLED-Schwarz).

## Weiter offen (aus dem Audit, unverändert)

Gegenstände gehen in Felsen und Ruinenpfeilern verloren, das Nest ist im Flug nicht erreichbar, die Kamera springt im tiefen Dorfflug, der Landehinweis ist unklar. Geplant ist das für V0.3.4 (siehe `ROADMAP.md`).
