# Wickwood V0.3.4 – Testbericht

Datum: 11.12.2026 · Basis: V0.3.3 (SHA-256 `56790c53…81758c28`, unverändert)
Datei: `wickwood_v0.3.4.html` (115.095 Bytes, SHA-256 `8a8112e5…4fd9275f`)

## Was sich geändert hat

Nur Fehlerbehebungen aus dem Audit, keine neuen Inhalte:

1. **Gegenstände gehen nicht mehr verloren.**
   - Was auf einen Felsen, Ruinenpfeiler oder die Mondinsel fällt, liegt jetzt oben drauf oder direkt daneben, nie mehr darin.
   - Alte Spielstände werden beim Laden repariert. Steckte die Münze zum Beispiel im Pfeiler, liegt sie danach an seinem Fuß.
2. **Neue Landeplätze:** die Ruinenpfeiler (oben auf dem Stein), die Mondinsel, der Querbalken am Eingang zur Baumhöhle und die Oberseiten großer Felsen.
   - Dort landet die Eule nur, wenn du es willst: mit LANDEN oder mit dem Stick nach unten.
   - Ein flacher Tiefflug darüber setzt nicht von selbst auf.
3. **Das Nest ist im Flug erreichbar.**
   - Wer auf das Nest zufliegt, wird sanft hineingeführt („Anflug: Nest“). FLÜGEL bricht den Anflug ab.
   - Wer in den hohlen Stamm fliegt, landet auf dem Boden der Baumhöhle, statt festzustecken.
   - LANDEN wählt im Umkreis von 16 m das Nest, wenn der Weg frei ist.
4. **Ruhige Kamera:** Schiebt sich etwas zwischen Kamera und Eule, zieht die Kamera schnell, aber gleitend heran, statt zu springen.
5. **Klarerer Landehinweis:** Startbildschirm und Hinweis nennen beide Wege: „Stick runter: landen“ und „Landen / E · oder Stick nach unten halten“.
6. **Absturzsicherung:** Ein einzelner fehlerhafter Frame friert das Spiel nicht mehr ein. Es erscheint einmal „Kurzer Fehler – das Spiel läuft weiter“.

Unverändert:
- die Welt: Geometrie und Farben sind identisch mit V0.3.3
- der freie Flug und die Steuerung
- „Heimkehr“, das braucht noch deine Entscheidung
- das Speicherformat (`wickwood.living.v1`, Version 1): V0.3.2 bis V0.3.4 teilen sich denselben Spielstand

## Abnahme

Alle Tests laufen mit festem Zeitschritt (60 Hz) gegen die spieleigenen Funktionen, jeweils mit V0.3.3 und V0.3.4 unter gleichen Bedingungen. Grafik: Chromium mit D3D11.
Nach den Tests habe ich nur noch zwei Texte geändert: den Kopfkommentar der Datei und die Steuerungszeile im Startbildschirm. Danach habe ich erneut geladen: 0 Fehler, und die Zeile bricht bei 740 bis 915 px Breite sauber um.

| Ziel (aus dem Audit) | V0.3.3 | V0.3.4 | Erfüllt |
|---|---|---|---|
| Gegenstände bleiben auf Hindernissen erreichbar (Ziel: 100 %) | Münze im Pfeiler und Edelstein im Fels: von keinem Anflugpunkt aus greifbar | 890 Abwürfe an 890 Stellen (Felsen, Pfeiler, Mondinsel, Bäume, Häuser): 0 im Hindernis, alle greifbar | ja |
| Landen auf Pfeilern und Mondinsel | Pfeiler: Die Eule landet am Boden davor. Mondinsel: keine Landung | Anflug mit LANDEN aus 4 Richtungen an allen 29 Landeplätzen: 111 von 111 landen genau dort, wo das Spiel es ansagt, darunter Pfeiler 28/28, Mondinsel 4/4 und Höhleneingang 4/4 | ja |
| Nest: ≥ 90 % von 60 Anflügen im Nest, 0 × länger als 0,3 s hängen | 0 von 60 im Nest, 42 im Stamm gefangen | 46 von 60 im Nest, die übrigen 14 landen in der Baumhöhle; 0 hängen | teilweise (siehe unten) |
| Kamera: höchstens 5 Sprünge pro Minute im tiefen Dorfflug | 46,6 | **0** | ja |
| keine Rückschritte | – | siehe nächste Tabelle | ja |

**Nestanflüge im Detail** (je 15 Flüge aus 14 m Entfernung, 5 Winkel, 3 Höhen):

| Eingabe | V0.3.3 | V0.3.4 |
|---|---|---|
| Stick neutral | 0 im Nest, 15 gefangen | **15 im Nest** |
| LANDEN | 0 im Nest (landet woanders) | **15 im Nest** |
| Stick leicht nach unten (30 %) | 0 im Nest, 15 gefangen | **13 im Nest**, 2 Baumhöhle |
| Stick stark nach unten (60 %), die ganzen 14 m lang | 0 im Nest, 12 gefangen | 3 im Nest, **12 Baumhöhle** |

Wer die ganze Strecke kräftig nach unten drückt, taucht unter die Nestplattform und fliegt durch den Eingang in die Baumhöhle. Dort landet die Eule sicher auf dem Boden. Ins Nest kommt man von dort nur durch Hinausfliegen und einen neuen Anflug. Die Eule gegen den gedrückten Stick nach oben zu ziehen, halte ich für falsch. Deshalb ist das 90-%-Ziel bei dieser Eingabe nicht erreicht.

**Keine Rückschritte:**

| Prüfung | V0.3.3 | V0.3.4 |
|---|---|---|
| Durchflüge an Felsen | 932: 925 vorbei, 7 Landungen, 0 hängen, 0 Eindringen | identisch |
| Durchflüge an Bäumen | 610 vorbei, 0 hängen | identisch, plus 14 neue Fälle am Höhleneingang ohne Befund |
| Durchflüge an Häusern | 1.076: 890 vorbei, 194 Dachlandungen, 0 hängen, 0 Eindringen | identisch |
| Landeregel Wiese: Stick halb/voll nach unten | 58/60 und 59/60 Landungen | identisch |
| Wiese, Tiefflug mit Boost / geradeaus | 0 ungewollte Landungen | identisch |
| Tiefflug über Felsen, Pfeiler und Mondinsel (1.090 Durchflüge) | 0 Landungen, 5 × hängen | 0 Landungen darauf, 4 × hängen (frontal gegen den alten Baum oder einen Felshang, an denselben Stellen wie vorher). 1 Durchflug führt durchs Portal in die Baumhöhle, das ist gewollt |
| Abheben von allen 209 neuen Oberseiten | – | 209/209 |
| Abheben (Wiese, Dach, Nest, Höhle) und Laufen (kein Einsinken, kein Schweben) | ok | identisch |
| Greifen im Vorbeiflug (636 Anflüge) | 389 greifbar | 390 greifbar |
| Fuchs / Maus fangen | 27/32 · 50/53 | 29/32 · 47/52 (die Tiere stehen beim Test an anderen Stellen, deshalb sind die Anflüge nicht identisch) |
| Speichern und Neuladen (Schlüssel zurück, zwei Gegenstände im Nest, Positionen) | ok | ok |
| Kamera-Ruckler in den Bewegungstests (Felsen / Bäume / Häuser) | 61 / 166 / 918 | 4 / 68 / 44 |
| Kamera auf Routen (Sprünge pro Minute): Dorf hoch, Wald tief, Wald hoch, Wiese mit Boost | 0 · 2,7 · 0 · 35,7 | 0 · 0 · 0 · 11,9 |
| Eule von Geometrie verdeckt / Kamera in Geometrie (4 Routen) | – | 0 / 0 Frames |
| Welt-Geometrie (Hash aller 627.555 Eckpunkte) / Farben | `7269840d` / `9b082672` | `7269840d` / `9b082672` (identisch) |
| Konsolenfehler | 0 | 0 |

**Leistung** (Smartphone-Auflösung 915×412, DPR 2,625, CPU 4× gedrosselt, 65 s Autopilot, abwechselnd gemessen):

| | V0.3.3 | V0.3.4 |
|---|---|---|
| Bildrate (2 Läufe je Version) | 59,8 / 60 FPS | 60 / 60 FPS |
| Frames über 20 ms | 0,3 % / 0 % | 0 % / 0 % |
| JavaScript pro Frame (95 % der Frames darunter) | 3,3 / 2,6 ms | 2,8 / 2,7 ms |
| Ladezeit | 4,0 / 2,5 s | 2,7 / 2,6 s |

Die reine Spiellogik pro Frame (Flug, Living World und Kamera, ohne Zeichnen; 3.400 Frames auf 4 Routen) liegt in beiden Versionen bei 0,04 ms.
Einzelne frühere Läufe von V0.3.4 lagen bei 55,7 bis 59,7 FPS. Währenddessen zog ein fremdes Hintergrundprogramm viel CPU. Aussagekräftig sind deshalb nur die abwechselnden Läufe oben.

Screenshots (Handy-Querformat):
- `shots/mobil_start.png`
- `shots/mobil_pfeiler.png`: Eule oben auf einem Ruinenpfeiler
- `shots/mobil_nest_anflug.png` und `shots/mobil_nest_gelandet.png`: Anflug ohne Tastendruck und Landung im Nest
- `shots/vergleich_fels.jpg`: derselbe Flusskristall, auf denselben Felsen fallen gelassen, links V0.3.3, rechts V0.3.4

Die Rohdaten liegen in `messdaten/`. Die Abnahmetests stehen in `audit/tests/t11_v034.js`, aufgerufen wie in `audit/tests/README.md` beschrieben.

## Nicht geprüft

- **Echtes Handy:** Touch-Gefühl, Leistung der Handy-GPU, Lesbarkeit der Hinweise.
- **Kameragefühl:** Gemessen ist nur, dass die Kamera nicht mehr springt und die Eule nicht verdeckt wird. Ob das schnelle Heranziehen sich gut anfühlt, kannst nur du beurteilen.

## Bekannte Schwächen

1. **Heimkehr** teleportiert die Eule weiterhin samt Gegenstand im Schnabel ins Nest. Das ist unverändert, bis du entschieden hast.
2. **Stark nach unten gedrückt vor dem Nest** landet die Eule in der Baumhöhle statt im Nest (siehe oben). Mein Vorschlag: so lassen.
3. **LANDEN in Baumnähe** wählt das Nest. Wer gezielt auf einem Ast am alten Baum landen will, nimmt den Stick nach unten.
4. **Felsen:** LANDEN klappt zuverlässig. Mit Stick nach unten aus 2 m Höhe klappte es nur in 5 von 39 Versuchen, weil die Eule über kleine Felsen hinausgleitet.
5. **Wiesen-Tiefflug mit Boost:** zwei kurze Kamera-Nachführungen an Baumstämmen in 10 s (vorher 35,7 Sprünge pro Minute).
6. Aus dem Audit, für spätere Schritte: Optik (Eulenrücken, Platzhalter, zu große Maus) folgt in V0.3.5. Der Code steckt weiter in einer einzigen Datei; das löst das Fundament.
