# Quelltext (Fundament, Stand Schritt 4)

Aus diesen Dateien baut `npm run build` (`node tools/build.js`) zwei Dateien:

- `dist/wickwood.html` ist die Auslieferung. Sie enthält den Test-Zugang (`js/19b_testhook.js`) und 6 Zeitmarken.
  Beides ruht, solange die Seite nicht vor dem Laden `window.__WW_TEST__ = true` setzt. Das tun nur die Tests.
- `dist/wickwood.pure.html` ist dasselbe ohne Test-Zugang und Zeitmarken. Seit Schritt 3 ist der Code mit Prettier
  formatiert; in der Normalform (ohne Leerraum, einheitliche Schreibweise) ist die Datei weiter gleich
  `Wickwood_V0.3.4/wickwood_v0.3.4.html`.

```
npm run build
node tools/normalize.js dist/wickwood.pure.html Wickwood_V0.3.4/wickwood_v0.3.4.html
npm test
```

| Datei | Inhalt |
|---|---|
| `index.html` | HTML-Gerüst mit HUD-Markup. `/*@CSS*/` und `/*@JS*/` setzt der Build ein. Der Leerraum zwischen den Knöpfen ist sichtbar: nicht umformatieren |
| `styles.css` | das CSS in drei Schichten; spätere Regeln überschreiben frühere, die Reihenfolge muss bleiben |
| `js/00_boot.js` … `js/20_bootstrap.js` | die 22 Abschnitte des Spielskripts, davon `19b_testhook.js` nur in der Auslieferung |
| `render/shaders/world.*.glsl` | Vertex- und Fragment-Shader; im Skript steht dafür `/*@GLSL datei*/` |

Platzhalter im Skript, die der Build ersetzt:

| Platzhalter | in der Auslieferung | ohne Hook |
|---|---|---|
| `/*@GLSL datei*/` | Shader-Text | Shader-Text |
| `/*@MARK ww:name*/` | `window.__WW_TEST__===true&&performance.mark('ww:name');` | entfällt |
| `/*@MARK ww:name seed*/` | dasselbe, merkt zusätzlich den Stand der Welt-Zufallsfolge | entfällt |
| `/*@VERSION*/` | Version aus `package.json` (nur im Test-Zugang) | – |

Wichtig in diesem Zwischenstand:

- Die JavaScript-Teile sind **keine Module**. Erst aneinandergehängt ergeben sie eine einzige Funktion. Ein Teil allein ist kein gültiges JavaScript (`00_boot.js` öffnet die Funktion, `20_bootstrap.js` schließt sie).
- Die Reihenfolge steht in `PARTS` in `tools/parts.js`. Sie ist die Ausführungsreihenfolge und legt die Zufallsfolge der Welt fest.
- Neue Namen im Test-Zugang brauchen auch einen Eintrag in `tests/browser/t13_hook.js`.
- Die Welt hängt an dieser Zufallsfolge. Nach jeder Änderung prüft
  `node tools/world-fingerprint.js dist/wickwood.html --expect tests/golden/v0.3.4/world.json`
  in unter einer Sekunde, ob sie noch stimmt.
- Dateien nur mit LF-Zeilenenden und ohne BOM speichern. Der Build bricht sonst ab.
- Nach Änderungen `npm run format` und `npm run lint` (ESLint findet unbekannte, verschattete und zu früh benutzte Namen). Weil die Teile keine eigenständigen Dateien sind, formatiert `tools/format.js` sie zusammen und teilt sie wieder; ein Editor-Formatierer würde an einem einzelnen Teil scheitern.

Den weiteren Umbau zu echten Modulen beschreibt `ARCHITEKTUR_PLAN.md` (Schritte 3 bis 8).
