import { $ } from '../core/dom.js';
import { ground } from '../sim/collision.js';
import { getPerch } from '../sim/flight.js';
import { toast } from '../sim/notify.js';
import { flight, input, key, runtime, ui } from '../sim/state.js';
import { locations } from '../world/index.js';

// -----------------------------------------------------------------------------
// 16 / HUD — place, speed, flight state & hints
// -----------------------------------------------------------------------------
export function updateHUD() {
  const boost = input.touch.flap || key(' ');
  if (runtime.active) {
    if (ui.toastUntil < runtime.simTime) $('toast').style.opacity = 0;
    let name = locations.reduce((a, b) =>
      Math.hypot(b[1] - flight.pos[0], b[2] - flight.pos[2]) <
      Math.hypot(a[1] - flight.pos[0], a[2] - flight.pos[2])
        ? b
        : a,
    );
    $('place').textContent = name[0];
    if (!runtime.visited.has(name[0]) && Math.hypot(name[1] - flight.pos[0], name[2] - flight.pos[2]) < 13) {
      runtime.visited.add(name[0]);
      if (runtime.visited.size > 1) toast(name[0]);
    }
    $('state').textContent = flight.perched
      ? flight.speed > 0.05
        ? 'Watscheln'
        : 'Sitzen'
      : flight.landTarget || flight.autoLand
        ? 'Landeanflug'
        : boost
          ? 'Flügelschlag'
          : flight.pitch < -0.24
            ? 'Sturzflug'
            : flight.pos[1] - ground(flight.pos[0], flight.pos[2]) < 0.7
              ? 'Tiefflug'
              : 'Gleiten';
    $('speed').textContent = Math.round(flight.speed * 3.6);
    let label = flight.perched ? 'ABHEBEN' : 'FLÜGEL';
    if ($('flap').dataset.mode !== label) {
      $('flap').dataset.mode = label;
      $('flap').innerHTML = '<span>↑</span>' + label;
    }
    $('land').style.visibility = flight.perched ? 'hidden' : 'visible';
    if (runtime.frame % 12 === 0) {
      ui.nearPerch = getPerch();
      $('hint').innerHTML = flight.perched
        ? '<strong>Von hier gehört dir die Nacht</strong>Joystick: Watscheln · Flügel: Abheben · Wischen: Umsehen'
        : flight.landTarget || flight.autoLand
          ? '<strong>Landeanflug</strong>Flügel: abbrechen'
          : ui.nearPerch
            ? '<strong>' +
              ui.nearPerch.name +
              ' in Reichweite</strong>Landen / E · oder Stick nach unten halten'
            : '<strong>Erkunde das Tal</strong>Joystick · Wischen: Umsehen · Q: Rufen';
    }
  }
}
