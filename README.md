# Wickwood – The Owl of Wickwood

Ein nächtliches Märchen im Browser: Du fliegst als Eule über ein mittelalterliches Dorf unter einem uralten Baum, landest auf Dächern, greifst Fundstücke und bringst sie in dein Nest.
Das Spiel ist eine einzige HTML-Datei mit eigenem WebGL2-Renderer. Es läuft offline und ohne externe Abhängigkeiten, Mobile First (Android, Querformat).

## ▶ Spielen

**[Jetzt spielen: V0.3.3](https://emfau88.github.io/wickwood/Wickwood_V0.3.3/wickwood_v0.3.3.html)**

- Startseite mit allen Versionen: https://emfau88.github.io/wickwood/
- Referenz V0.3.2 (alter Farblook): https://emfau88.github.io/wickwood/Wickwood_V0.3.2/wickwood_v0.3.2.html
- Offline: [`Wickwood_V0.3.3.zip`](Wickwood_V0.3.3.zip) herunterladen, entpacken, die HTML-Datei im Browser öffnen.

### Steuerung

| | Touch | Tastatur |
|---|---|---|
| Fliegen, Laufen | Joystick links | WASD / Pfeiltasten |
| Abheben, Flügelschlag | FLÜGEL | Leertaste |
| Landen (tief und langsam landet die Eule auch automatisch) | LANDEN | E |
| Greifen und Ablegen | GREIFEN | F |
| Rufen | RUFEN | Q |
| Heimkehr | Heimkehr | R |
| Kameraansicht wechseln | Ansicht | C |
| Umsehen | Wischen | – |

Ton und Qualität liegen als Buttons am Bildschirmrand.

## Stand

| Version | Inhalt |
|---|---|
| **V0.3.3** | Neuer Farblook (Look-Test V3): Farbtonkontrast, farbiges Himmelslicht, weniger Nebel, wärmere Lichter. Spiellogik, Welt und Speicherstand sind identisch mit V0.3.2. Siehe [Testbericht](Wickwood_V0.3.3/TESTBERICHT.md). |
| V0.3.2 | Referenzstand aus der Projektübergabe, unverändert. Siehe [Audit](audit/AUDIT_V0.3.2.md). |

![Vergleich: Ist-Zustand, nur Sättigung, V3](experimente/look-test_v3/vergleich_farben.jpg)

Nächste Schritte: [ROADMAP.md](ROADMAP.md).

## Projektstruktur

```
Wickwood_V0.3.3/          aktuelle spielbare Version, Testbericht, Screenshots
Wickwood_V0.3.3.zip       Offline-Paket
Wickwood_V0.3.2/          Referenzversion (nie verändern; SHA-256 66a6eb0f…40fca15)
Wickwood_V0.3.2.zip
audit/                    technischer, visueller und Gameplay-Audit von V0.3.2, Screenshots, Messdaten
audit/tests/              automatisierte Tests mit Playwright (Kollision, Landen, Kamera, Leistung, Touch)
experimente/look-test_v3/ Look-Varianten, Vergleichsbild, Build-Skript für V0.3.3
ROADMAP.md                Plan bis V1.0
index.html                Startseite für GitHub Pages
```

## Tests

Siehe [`audit/tests/README.md`](audit/tests/README.md). Voraussetzung sind Node.js und Playwright mit Chromium.

```
node audit/tests/instrument.js Wickwood_V0.3.3/wickwood_v0.3.3.html
cd audit/tests && node t1_smoke.js && node t3_move.js && node t4_interact.js
```

V0.3.3 neu erzeugen: `node experimente/look-test_v3/build_v0.3.3.js`
