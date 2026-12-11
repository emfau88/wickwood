// HUD: place, state, speed, flap and land buttons, hints.
// Layer 5 (ui). Owns no state.
// World RNG: no.

import { $ } from '../core/dom.js';
import { ground } from '../sim/collision.js';
import { getPerch } from '../sim/flight.js';
import { toast } from '../sim/notify.js';
import { flight, input, key, runtime, ui } from '../sim/state.js';
import { locations } from '../world/index.js';
import { TEXT } from '../content/texts.de.js';
import { fill } from '../core/text.js';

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
        ? TEXT.hud.state.walk
        : TEXT.hud.state.sit
      : flight.landTarget || flight.autoLand
        ? TEXT.hud.state.landing
        : boost
          ? TEXT.hud.state.flap
          : flight.pitch < -0.24
            ? TEXT.hud.state.dive
            : flight.pos[1] - ground(flight.pos[0], flight.pos[2]) < 0.7
              ? TEXT.hud.state.low
              : TEXT.hud.state.glide;
    $('speed').textContent = Math.round(flight.speed * 3.6);
    let label = flight.perched ? TEXT.hud.flapButton.perched : TEXT.hud.flapButton.flying;
    if ($('flap').dataset.mode !== label) {
      $('flap').dataset.mode = label;
      $('flap').innerHTML = '<span>↑</span>' + label;
    }
    $('land').style.visibility = flight.perched ? 'hidden' : 'visible';
    if (runtime.frame % 12 === 0) {
      ui.nearPerch = getPerch();
      $('hint').innerHTML = flight.perched
        ? TEXT.hud.hint.perched
        : flight.landTarget || flight.autoLand
          ? TEXT.hud.hint.landing
          : ui.nearPerch
            ? fill(TEXT.hud.hint.nearPerch, { name: ui.nearPerch.name })
            : TEXT.hud.hint.explore;
    }
  }
}
