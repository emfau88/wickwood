// HUD-Texte (Fundament Schritt 7b): spielt bei angehaltener Uhr eine feste Folge von Aktionen und schreibt nach jeder
// den Inhalt aller HUD-Felder mit (Meldung, Hinweis, Ort, Zustand, Tempo, Krallen, Nest, Knoepfe). Build und Referenz
// muessen Byte fuer Byte dasselbe ergeben; so ist belegt, dass die Texte aus content/texts.de.js wortgleich ankommen.
// Die Aktionen laufen ueber echte Frames (page.clock.runFor), die Eule wird per Test-Zugang versetzt.
// Ausgabe: res_texts.json
const { launch, open, freezeTime } = require('../lib');
freezeTime();
const fs = require('fs');
const IDS = ['toast', 'hint', 'place', 'state', 'speed', 'cargo', 'nestcount', 'grab', 'flap', 'quality', 'sound'];
const PRE = () => {
  const w = window.__ww, F = w.flight, L = w.Living, OFF = w.CONFIG.walking.offset;
  const base = { pitch: 0, bank: 0, landTarget: null, collisionCool: 0, contactTime: 0, autoLand: false, takeoffGrace: 0, manualTakeoff: false, waitForDownRelease: false };
  const yawTo = (from, to) => Math.atan2(to[0] - from[0], -(to[2] - from[2]));
  const perch = (x, z, yaw = 0) => {
    const s = w.walkSupport(x, z, 999);
    Object.assign(F, base, { pos: [x, s.y + OFF, z], perched: true, speed: 0, walkVelocity: 0, walkSurface: s.name, yaw });
  };
  const fly = (pos, yaw, speed) => Object.assign(F, base, { pos: pos.slice(), yaw, speed, perched: false, walkVelocity: 0 });
  const item = id => L.state.items.find(a => a.id === id);
  const agent = id => L.state.agents.find(a => a.id === id);
  window.__t = { w, F, L, perch, fly, yawTo, item, agent };
};
(async () => {
  const browser = await launch();
  const { page, errors } = await open(browser, {});
  const log = [];
  // Genau n Frames: die Frames liegen 16 ms auseinander, jedes 16-ms-Fenster enthaelt also genau einen.
  const frameNo = () => page.evaluate(() => window.__ww.runtime.frame);
  const frames = async n => {
    const target = (await frameNo()) + n;
    for (let i = 0; i < n; i++) await page.clock.runFor(16);
    const got = await frameNo();
    if (got !== target) throw new Error('Frames: erwartet ' + target + ', gelaufen ' + got);
  };
  // Klick direkt im Seitenskript: page.click() wartet auf Animationsframes und kann dabei die angehaltene Uhr weiterlaufen
  // lassen; dann haengt das Ergebnis davon ab, wie viele Frames zwischen zwei Aktionen liefen.
  const click = id => page.evaluate(id => document.getElementById(id).click(), id);
  const snap = async step => {
    const t = await page.evaluate(ids => Object.fromEntries(ids.map(id => [id, document.getElementById(id).innerHTML])), IDS);
    log.push({ step, ...t });
  };
  const act = async (step, fn, arg, n = 13) => {
    if (fn) await page.evaluate(fn, arg);
    await frames(n);
    await snap(step);
  };
  // Der erste Frame nach dem Laden ist je nach Lauf 1 ms laenger oder kuerzer (Lage der angehaltenen Uhr zum
  // Frame-Raster). Danach liegen alle Frames 16 ms auseinander. Deshalb zwei Frames abwarten und die Spielzeit auf 0
  // setzen: ab hier ist jeder Lauf gleich, fuer Referenz und Build.
  await frames(2);
  await page.evaluate(() => { window.__ww.runtime.simTime = 0; });
  await snap('geladen');
  await click('start');
  await act('start');
  await page.evaluate(PRE);
  for (let i = 0; i < 3; i++) { await click('view'); await act('ansicht ' + i, null, null, 1); }
  for (let i = 0; i < 3; i++) { await click('quality'); await act('qualitaet ' + i, null, null, 1); }
  await click('sound'); await act('ton', null, null, 1);
  // Gegenstaende: daneben sitzen, greifen, Hinweis mit Gegenstand, loslassen
  for (const id of ['key', 'gem', 'feather', 'coin', 'gem2']) {
    await act('neben ' + id, id => { const { item, perch } = window.__t, p = item(id).pos; perch(p[0] + 0.6, p[2]); }, id);
    await act('greift ' + id, () => window.__t.L.interact());
    await act('loslassen ' + id, () => window.__t.L.interact());
  }
  // zu weit weg greifen
  await act('zu weit', () => { const { perch, L } = window.__t; perch(10, 30); L.interact(); }, null, 1);
  // Hinweise ohne Ziel in Reichweite: verlorener Schluessel, Fuchs auf dem Weg zu den Huehnern
  await act('hinweis schluessel', () => { const { item, perch } = window.__t, p = item('key').pos; perch(p[0] + 7, p[2] + 7); }, null, 24);
  await act('hinweis fuchs', () => { const { agent, perch } = window.__t, p = agent('fox').pos; perch(p[0] + 9, p[2] + 9); }, null, 24);
  // Ruf bei den Huehnern: Knopf (Ruf und Reaktion der Tiere)
  await act('bei den huehnern', () => { const { agent, perch } = window.__t, p = agent('hen0').pos; perch(p[0] + 3, p[2] + 3); }, null, 4);
  await click('call'); await act('ruf', null, null, 2);
  await act('ruf nochmal', () => window.__t.L.onCall(), null, 100);
  // Maus greifen und im Nest ablegen
  await act('neben maus', () => { const { agent, perch } = window.__t, p = agent('mouse0').pos; perch(p[0] + 0.5, p[2]); });
  await act('greift maus', () => window.__t.L.interact());
  await act('maus im nest', () => { const { w, perch } = window.__t; perch(w.home[0], w.home[2]); window.__t.L.interact(); });
  // Mondstein ins Nest tragen
  await act('neben gem', () => { const { item, perch } = window.__t, p = item('gem').pos; perch(p[0] + 0.6, p[2]); });
  await act('greift gem', () => window.__t.L.interact());
  await act('gem im nest', () => { const { w, perch } = window.__t; perch(w.home[0], w.home[2]); window.__t.L.interact(); });
  // Schluessel zum Nachtwaechter bringen
  await act('neben key', () => { const { item, perch } = window.__t, p = item('key').pos; perch(p[0] + 0.6, p[2]); });
  await act('greift key', () => window.__t.L.interact());
  await act('beim waechter', () => { const { agent, perch } = window.__t, p = agent('warden').pos; perch(p[0] + 1.5, p[2]); });
  await act('key abgegeben', () => window.__t.L.interact());
  // Fuchs: im Flug dicht dran (Angriff), dann Krallenstoss
  await act('fuchs nah', () => { const { agent, fly, yawTo } = window.__t, p = agent('fox').pos; fly([p[0] + 1, p[1] + 0.9, p[2] + 1], yawTo([p[0] + 1, 0, p[2] + 1], p), 4); }, null, 4);
  await act('krallenstoss', () => window.__t.L.interact(), null, 4);
  // Hinweis: Gegenstand in der Naehe
  await act('hinweis gegenstand', () => { const { item, perch } = window.__t, p = item('feather').pos; perch(p[0] + 7, p[2] + 7); }, null, 24);
  await act('gegenstand voraus', () => { const { item, perch, yawTo } = window.__t, p = item('feather').pos, at = [p[0] + 7, 0, p[2] + 7]; perch(at[0], at[2], yawTo(at, p)); }, null, 24);
  // gegen eine Hauswand fliegen
  await act('auf haus zu', () => { const { w, fly, yawTo } = window.__t, h = w.houses[0], from = [h.x, h.y + h.H * 0.5, h.z + 9]; fly(from, yawTo(from, [h.x, 0, h.z]), 9.5); }, null, 60);
  // Flug: Landen ohne und mit Landeplatz, Heimkehr
  await act('fliegt hoch', () => { const { fly } = window.__t; fly([60, 40, 60], 0, 9.5); }, null, 13);
  await click('call'); await act('ruf allein', null, null, 1);
  await act('fluegelschlag', () => { window.__t.w.input.touch.flap = true; }, null, 2);
  await act('sturzflug', () => { const { w, F } = window.__t; w.input.touch.flap = false; F.pitch = -0.5; }, null, 1);
  await act('nah am dach', () => { const { w, fly, yawTo } = window.__t, r = w.perches.find(q => q.name === 'Dachfirst').p, from = [r[0] + 3, r[1] + 1, r[2] + 3]; fly(from, yawTo(from, r), 4); }, null, 13);
  await act('fliegt hoch 2', () => { const { fly } = window.__t; fly([60, 40, 60], 0, 9.5); }, null, 13);
  await click('land'); await act('landen ohne platz', null, null, 1);
  await act('fliegt nah nest', () => { const { w, fly, yawTo } = window.__t, h = w.home; fly([h[0], h[1] + 4, h[2] - 8], yawTo([h[0], 0, h[2] - 8], h), 6); }, null, 1);
  await click('land'); await act('landen nest', null, null, 1);
  await act('landeanflug', null, null, 12);
  await act('anflug', null, null, 60);
  await click('reset'); await act('heimkehr', null, null, 13);
  await browser.close();
  const res = { log, errors };
  fs.writeFileSync('res_texts.json', JSON.stringify(res, null, 1) + '\n');
  const seen = new Set(log.flatMap(r => IDS.map(id => r[id])));
  console.log(log.length + ' Schritte, ' + seen.size + ' verschiedene Feldinhalte, ' + errors.length + ' Fehler');
  process.exit(errors.length ? 1 : 0);
})();
