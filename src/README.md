# Quelltext (Fundament, Stand Schritt 1)

Aus diesen Dateien baut `node tools/build.js` die spielbare Einzeldatei `dist/wickwood.html`.
Heute ergibt der Build Byte für Byte `Wickwood_V0.3.4/wickwood_v0.3.4.html`:

```
node tools/build.js --expect Wickwood_V0.3.4/wickwood_v0.3.4.html
```

| Datei | Inhalt |
|---|---|
| `index.html` | HTML-Gerüst mit HUD-Markup. `/*@CSS*/` und `/*@JS*/` setzt der Build ein. Der Leerraum zwischen den Knöpfen ist sichtbar: nicht umformatieren |
| `styles.css` | das CSS in drei Schichten; spätere Regeln überschreiben frühere, die Reihenfolge muss bleiben |
| `js/00_boot.js` … `js/20_bootstrap.js` | die 21 Abschnitte des Spielskripts |
| `render/shaders/world.*.glsl` | Vertex- und Fragment-Shader; im Skript steht dafür `/*@GLSL datei*/` |

Wichtig in diesem Zwischenstand:

- Die 21 JavaScript-Teile sind **keine Module**. Erst aneinandergehängt ergeben sie eine einzige Funktion. Ein Teil allein ist kein gültiges JavaScript (`00_boot.js` öffnet die Funktion, `20_bootstrap.js` schließt sie).
- Die Reihenfolge steht in `PARTS` in `tools/build.js`. Sie ist die Ausführungsreihenfolge und legt die Zufallsfolge der Welt fest.
- Die Welt hängt an dieser Zufallsfolge. Nach jeder Änderung prüft
  `node tools/world-fingerprint.js dist/wickwood.html --expect tests/golden/v0.3.4/world.json`
  in unter einer Sekunde, ob sie noch stimmt.
- Dateien nur mit LF-Zeilenenden und ohne BOM speichern. Der Build bricht sonst ab.

Den weiteren Umbau zu echten Modulen beschreibt `ARCHITEKTUR_PLAN.md` (Schritte 2 bis 8).
