// Everything the player reads that the game writes at run time, in German. {key} is filled in by fill() (core/text.js).
// Content: data only, imports nothing (tools/check-layers.js).
// Not here: the start screen and button captions (src/index.html), place names (content/locations.js), item names
// (content/items.js), and the names of landing spots and surfaces (Nest, Ast, Dach, Fels, ...): those are also keys for
// the landing rules (ARCHITEKTUR_PLAN.md 1.7 no. 4) and stay in world/ and sim/ until id and label are separated.
export const TEXT = {
  start: { welcome: 'Willkommen in Wickwood' },
  errors: {
    frameFailed: 'Kurzer Fehler – das Spiel läuft weiter',
    noWebGL:
      'WebGL 2 ist in diesem Browser nicht verfügbar. Öffne die Datei in einem aktuellen Chrome oder Firefox.',
    contextLost: 'Grafikkontext verloren. Bitte lade die Seite neu.',
  },
  hud: {
    state: {
      walk: 'Watscheln',
      sit: 'Sitzen',
      landing: 'Landeanflug',
      flap: 'Flügelschlag',
      dive: 'Sturzflug',
      low: 'Tiefflug',
      glide: 'Gleiten',
    },
    flapButton: { perched: 'ABHEBEN', flying: 'FLÜGEL' },
    hint: {
      perched:
        '<strong>Von hier gehört dir die Nacht</strong>Joystick: Watscheln · Flügel: Abheben · Wischen: Umsehen',
      landing: '<strong>Landeanflug</strong>Flügel: abbrechen',
      nearPerch: '<strong>{name} in Reichweite</strong>Landen / E · oder Stick nach unten halten',
      explore: '<strong>Erkunde das Tal</strong>Joystick · Wischen: Umsehen · Q: Rufen',
    },
    views: ['Flugkamera', 'Seitenansicht', 'Eulenporträt'], // order = camera.viewMode
    quality: 'Qualität: {level}',
    qualityLevels: ['Auto', 'Niedrig', 'Hoch'], // order = graphics.quality
    soundOn: 'Ton an',
    soundOff: 'Ton aus',
  },
  flight: {
    home: 'Zurück am alten Baum',
    approach: 'Anflug: {name}',
    blocked: 'Landeweg versperrt',
    obstacle: 'Hindernis – ausweichen',
    noPerch: 'Kein Landeplatz in Reichweite',
  },
  audio: { unavailable: 'Audio nicht verfügbar', call: 'Dein Ruf trägt durch das Tal' },
  living: {
    mouse: 'Maus',
    fox: 'Fuchs',
    keyReturned: 'Der Nachtwächter hat seinen Schlüssel zurück!',
    released: '{name} losgelassen',
    tooFar: 'Nähere dich dem Gegenstand oder lande in seiner Nähe',
    clawStrike: 'Krallenstoß – der Fuchs flieht',
    pickedUp: '{name} aufgenommen',
    foxFlees: 'Der Fuchs flieht vor deinem Ruf',
    oneReacts: 'Ein Bewohner reagiert auf deinen Ruf',
    manyReact: '{count} Lebewesen reagieren auf deinen Ruf',
    stored: '{name} im Nest abgelegt',
    direction: { ahead: 'voraus', behind: 'hinter dir', right: 'rechts', left: 'links' },
    itemNearby: '{name} · {dist} m {dir}',
    button: { drop: 'ABLEGEN', attack: 'ANGRIFF', grab: 'GREIFEN' },
    cargo: {
      carrying: 'Trägt: {name}',
      attack: 'Angriff: {name}',
      grab: 'Greifen: {name}',
      free: 'Krallen frei',
    },
    nestCount: '{count} im Nest',
    saveOff: ' · Speicher aus', // appended to nestCount when the browser does not allow saving
    hint: {
      held: '<strong>{name} in den Krallen</strong>',
      returnKey: 'Nachtwächter {dist} m {dir} · in der Nähe ablegen',
      heldHelp: 'Greifen / F: fallenlassen · Heimkehr: zum Nest',
      inReach: '<strong>{name} in Reichweite</strong>✦ {action} / F',
      actionAttack: 'Angriff',
      actionGrab: 'Greifen',
      fox: '<strong>Ein Fuchs schleicht zu den Hühnern</strong>Rufen oder beobachten',
      lostKey: '<strong>Ein verlorener Schlüssel</strong>{dist} m {dir} · zurückbringen oder behalten',
      item: '<strong>{hint}</strong>Langsam landen oder tief anfliegen',
    },
  },
};
