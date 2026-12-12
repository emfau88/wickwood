# Plan: Lavablume und Feuer (V0.3.8 bis V0.3.12)

Stand: 12.12.2026 · Wunsch: „Eine Lava-Blume, welche die Häuser anzündet und tatsächlich auch zerstört, ebenso auch die
Tiere.“

Deine Entscheidungen vom selben Tag:
- Ruinen werden nach dem Neuladen wieder aufgebaut.
- Dorfbewohner können verbrennen.
- Häuser und Bäume brennen.
- Lava schadet der Eule nicht.

Wie die Schimmerblume kommt das vor V0.4. Weil es viel größer ist, kommt es in vier kleinen Versionen. Jede davon nimmst
du auf dem Handy ab. Der Name „Lavablume“ ist ein Vorschlag.

## Was du im Spiel siehst

1. **Die Blume:** Vorschlag für den Ort sind die Vergessenen Ruinen, zwischen den alten Pfeilern, etwa 50 m vom Dorf.
   Den genauen Platz suche ich anhand von Bildern aus.
   - dunkle, schwarzrote Blütenblätter mit glühenden Adern
   - ein Kern wie flüssige Lava, der langsam pulsiert; ein paar Funken steigen auf
   - im Look 1 glüht sie mit dem Bloom
   - Man greift sie wie jedes Fundstück. Oben rechts steht dann „Trägt: Lavablume“.
2. **Lavatropfen:** Im Flug fallen glühende Tropfen aus der Blüte, beim Flügelschlag mehr als beim Gleiten.
   - Sie fallen schneller als der Glitzer und ziehen eine feine Funkenspur.
   - Wo sie landen, bleibt eine kleine glühende Pfütze. Sie kühlt in etwa 30 Sekunden zu dunkler Kruste ab.
   - Im Wasser zischt es, und eine Dampfwolke steigt auf.
   - Im Sitzen, beim Watscheln und ohne Blume tropft nichts. Die Blume selbst zündet nichts an, auch nicht im Nest.
3. **Häuser brennen:** Ein Tropfen auf dem Dach reicht, oder eine heiße Pfütze direkt an der Wand.
   - Das Feuer beginnt klein an dieser Stelle, wächst und erfasst das ganze Haus.
   - Flammen schlagen aus Dach und Fenstern, Funken steigen auf, dichter Rauch zieht ab.
   - Die Fenster gehen aus.
   - Im Look 1 verkohlen die Wände, und das Feuer wirft flackerndes Licht auf die Umgebung.
   - Nach etwa einer halben Minute Vollbrand stürzt das Haus ein: erst das Dach, dann die Wände, mit Funkenregen und
     Staubwolke.
   - Übrig bleibt eine Brandruine: verkohlte Mauerreste, umgestürzte Balken, Asche. Der Kamin bleibt stehen. Die Ruine
     glüht und raucht noch eine Weile.
4. **Bäume brennen:** Ein Tropfen, der durch eine Krone fällt oder neben dem Stamm landet, entzündet den Baum.
   - Die Krone brennt lichterloh und zerfällt in Funken.
   - Stehen bleibt ein schwarzer Stamm.
   - Im Look 1 wird auch der Boden darunter schwarz.
5. **Das Feuer breitet sich aus:**
   - Brennende Häuser und Bäume heizen ihre Nachbarn auf.
   - Funkenflug trägt das Feuer mit dem Wind weiter, auch vom Dorf in den Wald.
   - Jedes Haus und jeder Baum brennt nur einmal. Das Feuer geht von allein aus, wenn nichts mehr in Reichweite steht.
6. **Bewohner und Tiere:** Sie fliehen vor Feuer und vor heißen Pfützen.
   - Feuer fängt, wer von einem Tropfen getroffen wird, in eine heiße Pfütze läuft oder zu nah am Feuer steht.
   - Er rennt ein paar Sekunden panisch, fällt um, wird schwarz und zerfällt zu Asche. Kein Blut, keine Nahaufnahme.
   - Bis zum Neuladen bleibt er weg.
7. **Die Eule:** Lava und Feuer schaden ihr nicht, auch nicht dem, was sie trägt, etwa einer Maus. Sitzt sie auf einem
   Dach, das einstürzt, flattert sie auf.
8. **Neuladen:** Alles steht wieder, Häuser, Bäume, Bewohner und Tiere. Pfützen und Asche sind weg. Die Lavablume
   selbst merkt sich das Spiel wie jedes Fundstück, zum Beispiel ob sie im Nest liegt.

## Deine Entscheidungen

| Frage | Entschieden |
|---|---|
| Bleiben Ruinen nach dem Neuladen? | **Nein**, nach dem Neuladen ist alles wieder aufgebaut. Von Feuer und Zerstörung wird nichts gespeichert. Der Spielstand `wickwood.living.v1` bleibt, wie er ist. Bewohner und Tiere kennt er ohnehin nicht: Er speichert nur die Fundstücke, wie oft der Fuchs vertrieben wurde und ob der Schlüssel zurückgebracht ist. |
| Können Dorfbewohner verbrennen? | **Ja**, wie die Tiere. |
| Was brennt? | **Häuser und Bäume:** alle 12 Häuser, auch die Mühle, und alle 840 Bäume. Ausnahmen stehen bei den Vorschlägen. |
| Schadet Lava der Eule? | **Nein.** Feuer auch nicht. Es gibt keine Lebenspunkte; das passt zur Grenze „Kampf und Lebenspunkte noch nicht“ in der Roadmap. |

## Meine Vorschläge (du kannst sie ändern)

| Frage | Vorschlag |
|---|---|
| Name | „Lavablume“ |
| Ort | Vergessene Ruinen, etwa 50 m vom Dorf. Man muss sie also erst hinübertragen. |
| Der alte Baum mit dem Nest | **Brennt nicht.** Sonst wären Nest und alle Fundstücke weg. Tropfen kühlen dort einfach ab. |
| Löschen | Nicht in diesem Plan. Später denkbar: Seifenblasen der Schimmerblume oder Wasser löschen. |
| Mühlrad | dreht sich weiter, es steht ja im Wasser |
| Büsche, Gras, Pilze, Schilf | brennen nicht; nur der Boden wird schwarz (Look 1) |
| Fundstücke | brennen nicht. Liegt eins auf einem Dach, das einstürzt, fällt es hinunter. |
| Fuchs verbrennt | zählt nicht als „vertrieben“; die Hühner beruhigen sich |
| Der Nachtwächter verbrennt | Ihm gehört der Schlüssel. In dieser Sitzung kann man ihn nicht mehr zurückbringen, nach dem Neuladen wieder. |
| Sitzplatz auf der Ruine | Der stehengebliebene Kamin wird ein Sitzplatz für die Eule. |

## Was ich im Code nachgesehen habe

- **Häuser und Bäume sind eingebacken.** Beim Laden kommen sie mit Wiese und Felsen in große Weltstücke von 36 × 36 m.
  Einzeln gibt es sie im Grafikspeicher nicht.
- **Größen:** 12 Häuser mit je etwa 1.100 Dreiecken. 840 Bäume, davon 228 im inneren Tal. Die ganze Welt hat rund
  203.000 Dreiecke.
- **Abstände:** Um das Dorf steht kein Wald, der nächste Baum ist 12,7 m vom nächsten Haus entfernt. Ohne Funkenflug
  käme das Feuer also nicht in den Wald. Im Wald stehen die Bäume im Mittel 5,5 m auseinander; ein Feuer dort würde
  sich weit ausbreiten.
- **Schatten:** Die Mondschatten (Look 1) werden nur einmal beim Laden gezeichnet. Nach einem Einsturz müssen sie neu
  gezeichnet werden.
- **Spielstand:** Er speichert keine Bewohner und keine Tiere (siehe oben).
- **Landen:** Das Partikelsystem der Schimmerblume weiß schon, worauf ein Teilchen landet: Boden, Dach, Fels, Ast oder
  Wasser.
- **Licht:** Die Laterne der Bewohner ist im Look 1 schon ein wanderndes Licht. Feuerlicht geht genauso.

## Wie es gebaut wird

**Die Welt bleibt beim Laden Byte für Byte gleich.**

- Beim Bauen merkt sich die Welt zusätzlich, welche Dreiecke zu welchem Haus und welchem Baum gehören. So macht sie es
  heute schon bei den Felsen für deren Oberseite.
- Dabei wird keine Zufallszahl gezogen. Der Welt-Fingerabdruck (t12) und alle Vergleiche mit V0.3.4 bleiben gültig.
- Von jedem Haus bleibt eine Kopie seiner Dreiecke im Speicher, zusammen etwa 1,7 MB. Von den Bäumen nicht, das wäre
  zu viel.
- **Neues Modul `world/damage.js` (Schicht 2):**
  - blendet die Dreiecke eines Hauses oder einer Baumkrone im Grafikspeicher aus. Dazu überschreibt es sie mit
    Dreiecken ohne Fläche: ein paar KB, einmal pro Ereignis.
  - macht aus dem Haus-Hindernis eine Ruine
  - nimmt den Sitzplatz „Dachfirst“ weg und setzt den Kamin als neuen

**Ein brennendes Haus.**

- Beim Anzünden wird das Haus in den Weltstücken ausgeblendet und an derselben Stelle durch seine Kopie ersetzt, die
  einzeln gezeichnet wird. Man sieht keinen Sprung.
- **Look 1:** Die Wände verkohlen von der Brandstelle aus, und Ritzen glühen. Der Welt-Shader bekommt dafür eine neue
  Art „Glut“.
- **Einsturz:** Die Kopie wird in Teile zerlegt: zwei Dachhälften, vier Wände, der Kamin. Diese Teile kippen und
  sinken. Am Shader des alten Looks muss dafür nichts geändert werden.
- **Danach:** Ein Ruinenmodell ersetzt die Kopie. Es wird beim Einsturz aus den Maßen des Hauses gebaut, mit einer
  eigenen Zufallsfolge.
- **Hindernis:**
  - Das Dach ist keine Landefläche mehr.
  - Die niedrigen Mauern bleiben ein Hindernis.
  - Der Kaminrauch hört auf.
- **Schatten:** Nach jedem Einsturz werden die Mondschatten neu gezeichnet, höchstens einmal alle 2 Sekunden.
- **Was auf dem Dach lag, fällt hinunter:** Glitzer, Blasen, Pfützen und Fundstücke.

**Ein brennender Baum.**

- Die Krone steht in Flammen und wird danach ausgeblendet. Der Stamm bleibt stehen und bleibt ein Hindernis.
- **Look 1:** Eine **Brandkarte** färbt an verbrannten Stellen Stämme, Boden und Mauern schwarz. Solange es dort heiß
  ist, glüht es. Die Brandkarte ist eine kleine Textur über die ganze Welt, etwa 0,8 m pro Punkt.

**Die Feuer-Simulation, neues Modul `living/fire.js` (Schicht 4).**

- **Zustände:** Jedes Haus und jeder Baum hat eine Hitze und einen Zustand:
  1. heil
  2. fängt Feuer
  3. Vollbrand
  4. Einsturz beim Haus, beim Baum fällt die Krone
  5. glüht
  6. kalt
- **Ausbreitung:**
  - Brennende Nachbarn heizen auf, ein Haus bis 10 m weit, ein Baum bis 7 m.
  - Funkenflug trägt das Feuer mit dem Wind bis 20 m weit.
- **Eigene Zufallsfolge**, nicht die der Welt und nicht die der Tiere. Solange nichts brennt, laufen Füchse, Mäuse und
  Bewohner genau wie vorher.
- **Grenzen:**
  - höchstens 24 Feuer gleichzeitig; weitere warten, bis eines ausgeht
  - Flammen und Funken nur für Feuer in Sichtweite
  - Feuerlicht nur für die 4 nächsten Feuer
- **Dauer:**
  - Ein Haus braucht etwa eine Minute vom ersten Funken bis zur Ruine.
  - Ein Brand durch den ganzen Wald dauert so etwa eine halbe Stunde.

**Lava, Flammen, Funken, Rauch und Asche.** Das sind neue Arten im Partikelsystem der Schimmerblume, jede mit einem
einzigen Zeichenaufruf:

| Art | Verhalten | Obergrenze |
|---|---|---|
| Lavatropfen und Pfützen | fallen, glühen, kühlen ab; die ältesten verblassen | 400 |
| Flammen | steigen, wachsen, verlöschen | 2.000 |
| Funken | steigen auf und treiben mit dem Wind | 600 |
| Rauch | weiche Wolken wie der Kaminrauch im Look 1 | 300 |
| Asche | fällt und bleibt liegen wie der Glitzer | 3.000 |

Qualität „Niedrig“: halb so viele neue Teilchen und kein Feuerlicht. Auch die Laterne leuchtet bei „Niedrig“ heute
nicht.

**Bewohner und Tiere** (`living/index.js`).

- Neue Zustände:
  - „flieht vor Feuer“, so wie die Hühner heute vor dem Fuchs fliehen
  - „brennt“, dann „verkohlt“, dann „Asche“
- Verbrannte Figuren bleiben im Speicher und sind als „weg“ markiert. So greift keine Stelle im Spiel ins Leere:
  Hinweise, Hühner, Schlüssel, Laterne.
- Eine Maus, die die Eule gerade trägt, bleibt heil.

**Alter Look:**

- Auch dort gibt es Brennen, Flammen, Rauch, Einsturz und Ruinen.
- Verkohlen, Glut und Feuerlicht gibt es nur im Look 1.
- Der Shader des alten Looks bleibt Zeichen für Zeichen der von V0.3.4.

**Klang.** Er wird wie alle Klänge im Browser erzeugt:
- leises Blubbern, solange man die Blume trägt
- Zischen, wenn Lava ins Wasser fällt
- Knistern und Prasseln, lauter je näher das Feuer
- Krachen beim Einsturz, Knacken, wenn eine Krone fällt

**Speichern:**
- Gespeichert wird nur die Lavablume als Fundstück. Sie wird der siebte Eintrag in `content/items.js` und bekommt einen
  eigenen Nestplatz; die sechs anderen behalten ihren.
- Alte Spielstände ohne Lavablume laden wie bisher.

## Versionen

Jede Version endet wie bisher mit:
- grünem Gate
- Bildern
- Leistungsmessung
- Testbericht, ZIP und Link
- deinem Urteil auf dem Handy

| Version | Inhalt | Größe |
|---|---|---|
| **V0.3.8 „Lavablume“** | Blume, Tropfen, Pfützen, Dampf, Klang. Noch brennt nichts. | etwa wie die Schimmerblume |
| **V0.3.9 „Lavaschweif“** | eingeschoben am 12.12.2026 nach deinem Urteil „gar nicht spektakulär“: Feuerschweif aus Flammen und Glutfunken hinter der Blüte, viel mehr Tropfen, größere Lachen, die etwa eine Minute glühen | klein |
| **V0.3.10 „Feuer 1: Häuser“** | Häuser fangen Feuer, das Feuer springt von Haus zu Haus, Einsturz, Ruinen, Schatten, Feuerlicht, Verkohlen | der größte Schritt |
| **V0.3.11 „Feuer 2: Bäume“** | Bäume, Brandkarte, Funkenflug vom Dorf in den Wald, Grenzen; der alte Baum bleibt verschont | mittel |
| **V0.3.12 „Feuer 3: Bewohner und Tiere“** | Flucht, Verbrennen, Asche und die Folgen im Spiel | mittel |

Wenn dir so viele Zwischenstände zu viele sind, kann ich V0.3.11 und V0.3.12 zu einer Version zusammenlegen.

Nachtrag zum Lavaschweif: Mit 10 bis 24 Tropfen je Sekunde trifft ein Flug übers Dorf viele Dächer. Ob jeder Tropfen auf
einem Dach zündet oder nur manche, entscheiden wir vor V0.3.10. Flammen und Glutfunken des Schweifs landen nie und
zünden nichts an.

## Prüfungen

**Gate:** Die Vergleiche mit V0.3.4 laufen ohne Lavablume. Dafür schaltet `tests/lib.js` sie in allen bisherigen Tests
ab (`__WW_LAVA__`), wie heute den Ton und die Schimmerblume. Ein Spieler bekommt die Lavablume immer. t20
(Schimmerblume) läuft unverändert weiter.

**Neue Tests:**

- **t21 Lavablume:**
  - Die Blume steht frei und lässt sich greifen.
  - Tropfen gibt es nur im Flug mit Blume.
  - Jeder Tropfen landet höchstens 1 cm neben der Oberfläche darunter, und die Pfütze kühlt ab.
  - Im Wasser gibt es Dampf, und der Tropfen ist weg.
  - Die Obergrenze hält.
  - Solange nichts brennt, ergibt dieselbe Runde mit und ohne Blume dasselbe Spiel.
  - Nach dem Neuladen sind die Pfützen weg, und die Blume ist noch da, wo sie war.
- **t22 Häuser:**
  - Ein Tropfen auf Dach X entzündet genau Haus X.
  - Das Feuer breitet sich nach festen Regeln aus: dieselbe Runde ergibt dasselbe Ergebnis.
  - Einsturz pünktlich. Danach ist die Landefläche die Ruine, und den Dachfirst gibt es nicht mehr.
  - Eine Eule auf dem Dach flattert auf. Fundstücke und Glitzer auf dem Dach fallen hinunter.
  - Vor dem ersten Feuer ist der Welt-Fingerabdruck unverändert.
  - Die Schatten werden neu gezeichnet.
  - Nach dem Neuladen sind alle 12 Häuser heil, und der Fingerabdruck stimmt wieder.
- **t23 Bäume:**
  - Ein Tropfen durch die Krone entzündet den Baum.
  - Es brennen nie mehr als 24 Feuer gleichzeitig.
  - Der alte Baum brennt nie, und Nest und Fundstücke bleiben.
  - Funkenflug trägt das Feuer vom Dorf in den Wald.
  - Jedes Feuer geht aus: Nach einer festen Zeit ist alles kalt.
- **t24 Bewohner und Tiere:**
  - Sie fliehen vor Feuer und Pfützen.
  - Wen ein Tropfen trifft, der verbrennt, wird zu Asche und ist weg.
  - Eine getragene Maus bleibt heil. Die Eule ist nie betroffen.
  - Die Folgen stimmen: Fuchs, Hühner, Schlüssel, Laterne.
  - Nach dem Neuladen sind alle zurück.
- In jedem Test 0 Konsolenfehler und Bilder zum Ansehen.

**Leistung:** `perf.js` bekommt zwei neue Läufe, gemessen im Wechsel gegen die Vorversion:
- `--lava`: die bekannte Route mit der Lavablume in den Krallen
- `--brand`: Das Dorf und 24 Bäume brennen zu festen Zeitpunkten.

**Abnahme:**

- ohne Feuer wie bisher: 60 FPS bei 4-fach gedrosselter CPU, JavaScript pro Bild (p95) höchstens 1 ms mehr, Laden
  höchstens 10 % länger
- bei großem Brand: 60 FPS bei 4-fach gedrosselter CPU, JavaScript pro Bild (p95) höchstens 2 ms mehr
- ein Einsturz kostet höchstens ein verlorenes Bild
- alle Bewegungs- und Interaktionstests grün
- dein Urteil auf dem Handy

## Risiken

- **Handy-Grafik:** Flammen und Rauch sind groß und durchsichtig, das kostet die meiste Grafikzeit. Dagegen helfen
  Obergrenzen, „Niedrig“ und kleinere Flammen. Ruckelt es bei dir, senke ich die Grenzen.
- **Schatten neu zeichnen** kann auf dem Handy ein spürbares Stocken geben. Dann verteile ich es auf mehrere Bilder.
  Bei „Niedrig“ gibt es keine Mondschatten, dort fällt es ganz weg.
- **Waldbrand:** Ein Feuer kann den ganzen Wald erfassen. Das ist gewollt; das Neuladen stellt alles wieder her.
- **Bewohner und Tiere** hängen an vielen Stellen im Spiel: Hinweise, Hühner, Schlüssel, Laterne. t24 prüft jede
  davon.
- **V0.4 „Nachtbote“** baut auf Bewohnern und Häusern auf, zum Beispiel Gegenstände auf Fensterbänken. Weil nichts
  gespeichert wird, beginnt jede Nacht heil. Ob die Lavablume während einer Nacht zur Verfügung steht, entscheiden wir
  bei V0.4.
