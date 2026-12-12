# Plan: Die Schimmerblume (V0.3.7)

Stand: 12.12.2026 · Wunsch: „Nah am Heimatbaum eine ganz fancy Blume, die in allen Farben schimmert. Man kann sie greifen.
Solange man sie trägt, spawnen beim Fliegen Glitzerpartikel und Seifenblasen, die langsam zu Boden fallen und dort liegen
bleiben.“

Sie kommt als eigene kleine Version **V0.3.7** vor V0.4. Der Name „Schimmerblume“ ist ein Vorschlag; du kannst ihn ändern.

## Was du im Spiel siehst

1. **Die Blume:** Sie steht am Fuß des alten Baums, auf der Seite zum Dorf hin. Wenn man aus dem Nest fliegt, sieht man
   sie unten leuchten.
   - Blütenblätter in zwei Kränzen, leicht gewölbt wie Federn
   - Die Farben wandern langsam durch den Regenbogen und wechseln mit dem Blickwinkel, wie bei einer Seifenhaut
   - In der Mitte ein leuchtender Kern; im Look 1 strahlt er mit dem Bloom
   - Um die Blüte tanzen ein paar Funken, damit man sie aus der Luft findet
2. **Greifen:** Die Blume greift man wie jedes Fundstück, mit „Greifen“ im Flug oder im Stehen daneben. Oben rechts steht
   dann „Trägt: Schimmerblume“.
3. **Beim Fliegen mit der Blume:**
   - **Glitzer:** winzige Funken in allen Farben, die beim Fallen blinken. Viele beim Flügelschlag, wenige beim Gleiten.
   - **Seifenblasen:** einzelne Blasen, 5 bis 15 cm groß, durchsichtig mit schillerndem Rand. Sie trudeln langsamer als
     der Glitzer und treiben etwas zur Seite.
   - Beides fällt langsam zu Boden, auf ein Dach, einen Ast oder ins Nest, und bleibt dort liegen. Liegender Glitzer
     blinkt weiter, liegende Blasen bleiben als kleine schillernde Blasen sitzen.
   - Im Sitzen und beim Watscheln entsteht nichts, nur im Flug. Ohne Blume auch nicht.
4. **Loslassen:** Die Blume fällt wie jedes Fundstück. Ins Nest gelegt zählt sie mit („im Nest“) und schimmert dort weiter.
5. **Spuren:** Wo du mit der Blume geflogen bist, liegt danach eine glitzernde Spur durchs Tal.

## Deine Entscheidungen

| Frage | Entschieden |
|---|---|
| Liegen Glitzer und Blasen nach dem Neuladen noch da? | **Nein** (deine Antwort: „nach neuladen nicht noch daliegen“). Nichts wird gespeichert; nach dem Neuladen ist die Spur weg. Der Spielstand `wickwood.living.v1` bleibt, wie er ist; nur die Blume selbst merkt er sich wie jedes Fundstück (getragen, im Nest). |
| Was passiert, wenn sehr viel liegt? | Obergrenze **6.000 Glitzer und 400 Blasen** (beim Bauen von 4.000/300 erhöht: mit 4.000 war die Spur aus der Luft zu dünn). Dann verblassen die ältesten, und die Blume streut weiter. |
| Platzen Blasen irgendwann? | **Nein**, sie bleiben liegen. Ein späteres Extra wäre: Sie platzen, wenn die Eule durchläuft. |

## Wie es gebaut wird

**Die Blume ist ein Fundstück, kein Teil der Welt.**

- Sie kommt als sechster Eintrag in `content/items.js`: `id: 'flower'`, Typ `flower`.
- Gezeichnet wird sie wie die anderen Fundstücke in `living/`, nicht in den Welt-Chunks. Dadurch bleiben die Welt und
  ihr Fingerabdruck (Welt-Hash) unverändert.
- Weder für die Blume noch für die Partikel wird eine Zufallszahl aus der Welt oder der lebendigen Welt gezogen. Füchse,
  Mäuse und Bewohner laufen also genau wie vorher.
- **Nestplätze:** Die bisherigen fünf Fundstücke behalten ihren Platz im Nest. Heute hängt der Platz von der Anzahl der
  Fundstücke ab; ohne Anpassung würden alle verrutschen. Die Blume bekommt einen eigenen Platz.
- **Alte Spielstände** kennen keine Blume. Die Blume steht dann einfach an ihrem Platz, alles andere bleibt wie
  gespeichert.

**Schimmer.**

- Look 1: Der Welt-Shader bekommt eine neue Art „Schimmer“. Ihr Farbton ergibt sich aus Zeit, Blickwinkel und Lage.
- Alter Look: Die Blume zeigt feste Regenbogenfarben. Dieser Shader bleibt Zeichen für Zeichen der von V0.3.4.

**Partikel in einem neuen Modul `render/sparkles.js`.**

- Alle Glitzer zusammen sind ein einziger Zeichenaufruf, alle Blasen auch. Die Grafikkarte zeichnet tausende kleine
  Bildchen auf einmal (Instancing).
- Heute zeichnet das Spiel jedes Glühwürmchen einzeln. Für tausende Partikel wäre das auf dem Handy zu langsam.
- Eigener kleiner Shader:
  - Glitzer: ein vierzackiger Funke in Regenbogenfarbe, der blinkt
  - Blase: eine durchsichtige Scheibe mit schillerndem Rand und hellem Glanzpunkt
- Im Look 1 leuchtet beides mit dem Bloom.

**Physik in `living/sparkles.js`.**

- Nur fallende Partikel werden gerechnet: langsames Fallen, leichtes Trudeln, ein Hauch Wind.
- Beim Aufsetzen sucht das Spiel die Oberfläche darunter, mit derselben Funktion wie bei den Fundstücken: Boden, Dach,
  Ast oder Nest. Dann liegt der Partikel still und kostet keine Rechenzeit mehr.
- Was liegt, steht fest im Grafikspeicher. Hochgeladen werden nur die Neuen.

**Qualität „Niedrig“:** halb so viele neue Partikel; die Obergrenze bleibt gleich (liegende Partikel kosten fast nichts).

**Speichern:** keines (siehe Entscheidungen).

**Optional, wenn du willst:** ein leises Glitzer-Klingeln, solange du die Blume trägst.

## Schritte

Jeder Schritt endet mit grünem Gate und Bildern zum Ansehen.

1. **Blume als Fundstück:** Modell, Platz am Baum (per Bild ausgesucht), Greifen, Tragen, Loslassen, Nest, Nestplätze
   unverändert, alte Spielstände.
2. **Schimmer:** Regenbogenschimmer im Look 1, Funken um die Blüte, Leuchten im Bloom.
3. **Glitzer:** Partikelmodul mit Instancing, Entstehen nur im Flug mit Blume, Fallen, Liegenbleiben, Obergrenze,
   Verblassen der ältesten.
4. **Seifenblasen:** eigener Look, langsameres Trudeln, liegen als Halbkugeln.
5. Qualität „Niedrig“.
6. **Release V0.3.7:** Leistungsmessung, Vergleichsbilder, Testbericht, ZIP, Link.

## Prüfungen

**Gate:** Die Vergleiche mit V0.3.4 laufen ohne Blume. Dafür schaltet `tests/lib.js` die Blume in den Tests ab, so wie
heute den Ton. Ein Spieler bekommt die Blume immer. So bleibt der Nachweis „Bewegung und Interaktion Byte für Byte wie
V0.3.4“ gültig.

**Neuer Test t20 Schimmerblume:**

- Die Blume steht am Baum, frei, nicht in einem Hindernis, und lässt sich greifen.
- Fester Flug mit Blume:
  - Glitzer und Blasen entstehen.
  - Im Sitzen, beim Watscheln und ohne Blume entsteht nichts.
- **Fallen und Liegen:**
  - Jeder Partikel fällt langsam und landet auf der Oberfläche darunter, höchstens 1 cm daneben.
  - Danach bewegt er sich nicht mehr, auch nicht nach weiteren 60 Sekunden.
- **Obergrenze:** Auch bei sehr langem Flug liegen nie mehr Partikel als die Grenze.
- **Die Blume ändert nichts am Spiel:** Derselbe Flug mit Blume und mit einem anderen Fundstück ergibt dieselbe Eule,
  dieselbe Kamera, dieselben Tiere und Bewohner.
- **Nest:** Die Blume liegt nach dem Ablegen im Nest, und die anderen Nestplätze bleiben gleich.
- **Alter Spielstand** ohne Blume: lädt, und alles andere bleibt an seinem Platz.
- **Neuladen:** Die Spur ist weg, die Blume bleibt, wo sie war (z. B. im Nest).
- 0 Konsolenfehler.
- Bilder: die Blume nah, die Blume aus dem Nest gesehen, eine Glitzerspur über dem Dorf.

**Leistung:** `perf.js --blume --ref Wickwood_V0.3.6/wickwood_v0.3.6.html`: Die Eule fliegt die bekannte Route mit der
Blume in den Krallen. Am Ende liegen etwa so viele Partikel wie die Obergrenze erlaubt. Gemessen im Wechsel gegen V0.3.6.

**Abnahme:**

- mit voller Obergrenze 60 FPS bei 4-fach gedrosselter CPU
- JavaScript pro Bild höchstens 1 ms mehr (p95)
- Laden höchstens 10 % länger
- alle Bewegungs- und Interaktionstests grün
- dein Urteil auf dem Handy

## Risiken

- **Handy-Grafik:** Viele durchsichtige Blasen kosten Grafikzeit. Deshalb sind es nur wenige Blasen, aber viel Glitzer.
  Glitzer ist winzig und billig. Wenn es auf deinem Handy ruckelt, senke ich die Obergrenzen.
- **Platz am Baum:** Am Baum liegt der Eingang zur Höhlung, und das Gelände ist uneben. Den genauen Platz suche ich anhand
  von Bildern aus, und der Test prüft, dass die Blume frei steht.
