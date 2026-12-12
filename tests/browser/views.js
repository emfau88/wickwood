// Feste Ansichten fuer die Bildtests t14 (alter Look, Build = V0.3.4) und t19 (Look 1).
'use strict';
// at: Ort der Eule [x, z]; alt: Flughoehe ueber dem Boden; home: sitzt im Nest; look: Blickziel [x, z] (bestimmt die
// Flugrichtung); orbit/elevation/viewMode wie die Kamera im Spiel (viewMode 2 = Eulenportraet); sim: Spielzeit
// (Wellen, Muehlrad, Rauch, Gluehwuermchen, Kopfbewegung); anim: Fluegel; walk: Schrittphase der Fuesse;
// living: so viele Sekunden lebendige Welt vorher rechnen (60 Hz wie t4; Fuchs am Huehnerplatz, Leute unterwegs).
// Die Reihenfolge zaehlt: 'figuren' rechnet die lebendige Welt weiter und steht deshalb am Schluss.
const VIEWS = [
  // Dorf bei Nacht: Haeuser mit Fensterlicht, Nachtwaechter mit Laterne (Living.light), Rauch, Laternenpfaehle
  { name: 'dorf_laterne', at: [-5, 9], alt: 3.2, look: [-4, -14], orbit: .35, elevation: .05, sim: 7.3 },
  // alter Baum von Norden: Stamm, offenes Portal, Treppe und Lampen im Inneren
  { name: 'alter_baum', at: [-22, 12], alt: 6, look: [-28, 35], sim: 11.9 },
  // Fluss mit Wassermuehle und drehendem Rad, Mueller mit Laterne
  { name: 'muehle_fluss', at: [37, -24], alt: 2.6, look: [24, -29], orbit: .2, sim: 4.6 },
  // Ruinenpfeiler im Kreis, Pfad, Mondstein
  { name: 'ruinen', at: [-36, -21], alt: 3.6, look: [-46, -37], orbit: -.2, elevation: .15, sim: 9.2 },
  // Mondsee mit Insel und Wellen, Himmel mit Mond und Sternen, Eule mit Fluegelschlag
  { name: 'mondsee_himmel', at: [-118, 104], alt: 9, look: [-140, 50], elevation: -.38, sim: 15.4, anim: { flap: .64, phase: 1.3 } },
  // Aussenwelt: altes Ackerland mit Hoefen, Waldrand, Mond am Bildrand
  { name: 'aussenwelt', at: [-100, -40], alt: 12, look: [-135, -72], sim: 21.7 },
  // Nahaufnahme im Nest von vorn: Augen, Schnabel, halb geoeffnete Fluegel, Fuesse im Schritt (Bodenkontakt)
  { name: 'eule_nah', home: true, look: [-28, 20], viewMode: 2, sim: 3.85, anim: { fold: .5, flap: .4, phase: 2 }, walk: { blend: .8, phase: 1.1 } },
  // lebendige Welt nach 26 s: Fuchs am Huehnerplatz, Huehner, Maeuse, Nachtwaechter, Schluessel mit Markierung
  { name: 'figuren', at: [-1, -13], alt: 2.4, look: [-9, -21], orbit: .3, elevation: .2, sim: 30.2, living: 26 },
];

// Nur t19: die Eule nah im Nest (V0.3.6, neue Eule), Fluegel angelegt und ausgebreitet. Spielzeit 4,2 s: kein Lidschlag.
const OWL_VIEWS = [
  { name: 'eule_vorn', home: true, look: [-28, 20], viewMode: 2, orbit: 0, sim: 4.2, anim: { fold: 1 } },
  { name: 'eule_ruecken', home: true, look: [-28, 20], viewMode: 2, orbit: 3.0, elevation: .3, sim: 4.2, anim: { fold: 1 } },
  { name: 'eule_fluegel', home: true, look: [-28, 20], viewMode: 2, orbit: 2.9, elevation: .45, sim: 4.2, anim: { fold: 0, flap: .5, phase: 1.3 } },
];

module.exports = { VIEWS, OWL_VIEWS };
