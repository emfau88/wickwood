# Tests (Fundament)

Voraussetzung: Node.js ab 22.2 und Playwright mit Chromium (`npm i -g playwright`, oder lokal; `lib.js` findet beides).

```
npm test             # alles: schnelle Prüfungen + Browser-Tests, etwa 75 s
npm run test:fast    # nur ohne Browser, etwa 2 s
npm run build        # nur bauen: dist/wickwood.html und dist/wickwood.pure.html
npm run test:perf    # Leistung im Wechsel gegen V0.3.4, etwa 5 min, nur bei ruhigem Rechner (siehe unten)
```

## Was das Gate prüft (`run.js`)

Anker ist die eingefrorene `Wickwood_V0.3.4/wickwood_v0.3.4.html`.

| Prüfung | Soll |
|---|---|
| eingefrorene Versionen (`tools/check-frozen.js`) | V0.3.2 bis V0.3.4, HTML und ZIP, unverändert |
| Build | läuft fehlerfrei, zweimal gebaut Byte für Byte gleich |
| Build ohne Hook (`dist/wickwood.pure.html`) | Byte für Byte V0.3.4 (gilt bis Schritt 3, solange der Spielcode unverändert ist) |
| Welt ohne Browser (`tools/world-fingerprint.js`) | Zufallsfolge, Weltzahlen, Farb-Hash wie `golden/v0.3.4/world.json` |
| t12 Welt-Hash, t3 Bewegung, t4 Interaktion, t11 Abnahme V0.3.4 | Ergebnis des Builds Byte für Byte gleich dem der Referenz im selben Lauf |
| dieselben Tests, Referenz gegen `golden/v0.3.4/` | gleich; sonst WARNUNG: Die Testumgebung hat sich geändert, z. B. durch ein Browser-Update |
| t1 Laden | 0 Konsolenfehler und -warnungen, Referenz und Build, jeweils mit und ohne Hook |
| t13 Test-Zugang | ohne Schalter kein `window.__ww` und keine Zeitmarken; mit Schalter alle 51 Namen, 7 Zeitmarken in Reihenfolge, Zufallsfolge wie die Sollwerte |

Ergebnisse und Protokolle jedes Laufs: `tests/out/ref/` und `tests/out/dist/` (nicht im Git).

## Leistung im Wechsel (`perf.js`)

```
npm run test:perf                 # = node tests/perf.js: Referenz, Build, Referenz, Build
node tests/perf.js --rounds 3     # 3 Läufe je Ziel
node tests/perf.js --self         # Referenz gegen Referenz: wie stark die Messung von selbst streut
```

**Nur bei ruhigem Rechner messen:** keine anderen Tests, Builds, Downloads oder Videos, Netzteil angeschlossen.
Ein Hintergrundprogramm verschiebt die Werte stärker als die meisten Codeänderungen.

Szenario wie `phone_cpu4x_vsync` aus `audit/tests/t6_perf.js`: Handy-Querformat 915×412, DPR 2,625, CPU 4× gedrosselt,
ein Autopilot fliegt eine feste Route von etwa 65 s. Jeder Lauf startet einen eigenen Browser. Referenz (V0.3.4 mit Test-Zugang
aus `ref-instrument.js`) und Build (`dist/wickwood.html`, vorher frisch gebaut, mit Testschalter) laufen abwechselnd,
damit langsame Schwankungen des Rechners beide gleich treffen.

| Spalte | Bedeutung |
|---|---|
| FPS | mittlere Bildrate auf der Route (mit Vsync höchstens 60) |
| Int p50 / p95 | Abstand zweier Frames in ms |
| JS p50 / p95 / p99 | JavaScript-Zeit je Spiel-Frame in ms, gemessen mit einer Hülle um `requestAnimationFrame` (Spielcode unverändert). Solange die Bildrate bei 60 liegt, ist das die aussagekräftigste Zahl |
| Long | Long Tasks (über 50 ms) während der Route; der Weltaufbau beim Laden zählt nicht mit |
| Laden | Seitenaufruf, bis der Test-Zugang bereit ist, in ms |
| Welt | Zeitmarken `ww:start` bis `ww:living1` in ms |

Ausgabe: eine Zeile je Lauf, Median je Ziel und die Differenz Build minus Referenz. Alle Werte, dazu Spanne je Ziel,
Prozessor und Chromium-Version, stehen in `tests/out/perf.json`. Ein Lauf, der die Route nicht beendet oder einen Seitenfehler hat,
wird als UNGÜLTIG gemeldet (Exit-Code 1). Sonst urteilt `perf.js` nicht: Die Toleranz für das Gate (ARCHITEKTUR_PLAN.md 4.3)
wird aus mehreren `--self`-Läufen abgeleitet.

Die JS-Zeiten kommen in Schritten von 0,1 ms, weil Chromium `performance.now()` für `file://`-Seiten auf 100 µs vergröbert.
Bei rund 3.900 Frames je Lauf sind p50 und p95 trotzdem brauchbar; Unterschiede unter 0,1 ms sind nicht messbar.

Erste Messung (11.12.2026, Ryzen 7 6800H, Chromium 148, je 2 Läufe; ein fremdes Hintergrundprogramm zog etwa 1 von 16 Kernen):

| | JS p95 je Lauf | JS p95 Median, Differenz | Welt Median, Differenz |
|---|---|---|---|
| Referenz gegen Build | Ref 3,6 / 4,1 ms, Build 3,8 / 3,7 ms | Build − Ref: −0,10 ms | +229 ms |
| `--self` (Referenz gegen Referenz) | Ref 4,4 / 3,0 ms, Ref2 3,7 / 4,0 ms | +0,15 ms | +363 ms |

Alle Läufe 60 FPS (59,4 bis 60), Route vollständig. Der Unterschied Build zu Referenz liegt innerhalb der Streuung derselben Datei.
Dieselbe Datei schwankt von Lauf zu Lauf um bis zu 1,4 ms (JS p95) und 300 bis 600 ms (Laden, Welt). Eine Gate-Schwelle
muss darüber liegen, oder es braucht mehr Runden und einen ruhigeren Rechner.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `run.js` | das Gate |
| `perf.js` | Leistung im Wechsel, Referenz gegen Build (nicht Teil des Gates) |
| `lib.js` | Browser starten, Seite öffnen, Testschalter setzen, Uhr anhalten |
| `ref-instrument.js` | macht aus einer eingefrorenen Einzeldatei die Referenz mit Test-Zugang (gleiche sechs Textstellen wie `audit/tests/instrument.js`) |
| `browser/t1 … t12` | Kopien aus `audit/tests/`, nur `require('../lib')` angepasst; t3, t4, t11 halten zusätzlich die Uhr an |
| `browser/t13_hook.js` | neu: prüft den eingebauten Test-Zugang |
| `golden/v0.3.4/` | Sollwerte, siehe dortige README |

`audit/tests/` bleibt als eingefrorener Stand des Audits liegen, weil die Testberichte darauf verweisen. Gepflegt wird ab jetzt nur `tests/`.

## Wie ein Test die richtige Datei findet

Die Tests sprechen wie früher von `inst.html` (mit Test-Zugang) und `orig.html` (ohne). `run.js` setzt dafür die
Umgebungsvariablen `WW_INST` und `WW_ORIG`. Für den Build sind das `dist/wickwood.html` und `dist/wickwood.pure.html`,
für die Referenz die beiden Dateien aus `ref-instrument.js`. Jedes Ergebnis landet im Arbeitsverzeichnis des Tests.

Der Test-Zugang einer gebauten Datei ruht, bis die Seite vor dem Laden `window.__WW_TEST__ = true` setzt.
Das erledigt `lib.js` für jeden Browser-Kontext. `launch({ testSwitch: false })` startet einen Browser wie bei einem Spieler.

## Angehaltene Uhr

`freezeTime()` aus `lib.js` gibt jedem neuen Kontext eine angehaltene Uhr (Playwright-Clock), bevor die Seite lädt.
Dann läuft kein Frame in Echtzeit, und die lebendige Welt bewegt sich nur durch die Rechenschritte des Tests.
Ohne das hingen die Greif-Werte von t4 davon ab, wie viele Echtzeit-Frames zwischen Laden und Teststart liefen.
Neue Tests, die mit festem Zeitschritt rechnen, sollten `freezeTime()` ebenfalls aufrufen.
Tests, die echte Frames brauchen, dürfen es nicht aufrufen, etwa für Bildschirmfotos (t1, t2) oder Leistungsmessung (t6).
