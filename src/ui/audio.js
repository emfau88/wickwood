// Sound: ambient layers (wind, crickets, water, mill, hens, frogs) and the sounds of the game; on/off with memory.
// Layer 5 (ui). Owns the AudioContext; hears game events (core/events.js) and reads the state, changes no game state.
// World RNG: no (the sounds use their own noise generator, see ui/sounds.js).

import { on } from '../core/events.js';
import { $ } from '../core/dom.js';
import { clamp } from '../core/math.js';
import { Living } from '../living/index.js';
import { lava } from '../living/lava.js';
import { terrainHeight } from '../sim/collision.js';
import { toast } from '../sim/notify.js';
import { anim, camera, flight, input, key, runtime, ui } from '../sim/state.js';
import { lake, river, wy2 } from '../world/index.js';
import { HEN_YARD } from '../content/residents.js';
import { TEXT } from '../content/texts.de.js';
import { AMBIENT, SOUNDS, createKit } from './sounds.js';

export let AudioSystem, enableAudio, startAudio;

const PREF = 'wickwood.sound.v1'; // 'off': the player switched the sound off; it then stays off at the next start
const MILL = [26, -28]; // mill wheel, as drawn in view/scene.js; turns at 0.7 rad/s with 12 paddles
const MAX_VOICES = 28;
const AHEAD = 0.6; // seconds of crickets scheduled in advance

// Landing and walking surfaces to the material of the contact sound. Names in world/ and sim/: Nest, Nestkammer,
// Dach, Dachfirst, Ast, Alter Ast, Heimatast, Baumhöhle, Eingang zur Baumhöhle, Fels, Ruinenpfeiler, Mondinsel, Boden.
function material(name = '') {
  if (/Nest/.test(name)) return 'nest';
  if (/Dach/.test(name)) return 'roof';
  if (/Ast|ast$|Baum/.test(name)) return 'wood';
  if (/Fels|Pfeiler|Mondinsel/.test(name)) return 'stone';
  return 'ground';
}

export function initAudio() {
  let ac = null,
    kit = null,
    layers = null,
    sound = false,
    suspendTimer = 0;
  const stats = { played: {}, dropped: 0, peakVoices: 0 },
    levels = { wind: 0, crickets: 0, water: 0, mill: 0 },
    ends = [],
    until = {};
  let beat = null,
    stepIndex = null,
    paddle = null,
    quietWings = 0,
    nextHen = 0,
    nextFrog = 0,
    nextBlub = 0,
    henPos = null;

  const readPref = () => {
    try {
      return localStorage.getItem(PREF);
    } catch (e) {
      return null;
    }
  };
  const writePref = v => {
    try {
      localStorage.setItem(PREF, v);
    } catch (e) {
      // no storage: the setting lasts for this visit
    }
  };

  function ensure() {
    if (ac) return;
    const Context = window.AudioContext || window.webkitAudioContext;
    ac = new Context();
    kit = createKit(ac);
    kit.master.gain.value = 0;
    const out = { dry: kit.dry, wet: kit.wet };
    layers = {
      wind: AMBIENT.wind(kit, out),
      crickets: AMBIENT.crickets(kit, out),
      water: AMBIENT.water(kit, out),
      mill: AMBIENT.water(kit, out),
    };
    henPos = [HEN_YARD[0], terrainHeight(HEN_YARD[0], HEN_YARD[1]), HEN_YARD[1]];
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ac.suspend();
      else if (sound) ac.resume();
    });
  }

  function setSound(value) {
    sound = value;
    clearTimeout(suspendTimer);
    if (sound) ac.resume();
    kit.master.gain.setTargetAtTime(sound ? kit.volume : 0, ac.currentTime, 0.2);
    // after the fade-out the context sleeps and costs no processor time
    if (!sound) suspendTimer = setTimeout(() => !sound && ac.suspend(), 900);
    $('sound').textContent = sound ? TEXT.hud.soundOff : TEXT.hud.soundOn;
  }

  // Where a sound at p is heard from the owl: level by distance (0 beyond range), left/right from the camera's view.
  function spatial(p, range) {
    const dx = p[0] - flight.pos[0],
      dy = p[1] - flight.pos[1],
      dz = p[2] - flight.pos[2],
      d = Math.hypot(dx, dy, dz),
      level = Math.pow(clamp(1 - d / range, 0, 1), 1.6);
    let fx = Math.sin(flight.yaw),
      fz = -Math.cos(flight.yaw);
    if (camera.cam && camera.target) {
      fx = camera.target[0] - camera.cam[0];
      fz = camera.target[2] - camera.cam[2];
      const l = Math.hypot(fx, fz) || 1;
      fx /= l;
      fz /= l;
    }
    const flat = Math.hypot(dx, dz);
    const pan = flat > 0.5 ? clamp((dx * -fz + dz * fx) / flat, -1, 1) * 0.75 : 0;
    return { level, pan };
  }

  // Plays SOUNDS[name]; with a position p it is placed in space and silent beyond range metres.
  function play(name, options = {}, p = null, range = 40) {
    if (!sound || !ac) return;
    const now = ac.currentTime;
    for (let i = ends.length - 1; i >= 0; i--) if (ends[i] < now) ends.splice(i, 1);
    if (ends.length >= MAX_VOICES) {
      stats.dropped++;
      return;
    }
    let level = 1,
      pan = 0;
    if (p) {
      ({ level, pan } = spatial(p, range));
      if (level < 0.02) return;
    }
    const dry = ac.createGain(),
      wet = ac.createGain();
    dry.gain.value = wet.gain.value = level;
    if (pan && ac.createStereoPanner) {
      const panner = ac.createStereoPanner();
      panner.pan.value = pan;
      dry.connect(panner).connect(kit.dry);
    } else dry.connect(kit.dry);
    wet.connect(kit.wet);
    ends.push(now + SOUNDS[name](kit, { dry, wet }, now + 0.01, options));
    stats.peakVoices = Math.max(stats.peakVoices, ends.length);
    stats.played[name] = (stats.played[name] || 0) + 1;
  }

  // At most one sound of this kind every gap seconds of game time (hens and mice can raise many alarms at once).
  // Timers in this module run on game time (runtime.simTime), so they stand still with the game.
  const free = (kind, gap) => {
    const now = runtime.simTime;
    if ((until[kind] || 0) > now) return false;
    until[kind] = now + gap;
    return true;
  };

  // Distance to the nearest water (lake or river) and the direction towards it, for the water layer.
  function water() {
    const [x, , z] = flight.pos,
      k = Math.hypot((x - lake.x) / lake.rx, (z - lake.z) / lake.rz),
      toLake = Math.max(0, k - 1) * Math.min(lake.rx, lake.rz),
      toRiver = Math.max(0, Math.abs(x - river(z)) - 4);
    return toLake < toRiver
      ? { d: toLake, p: [lake.x, lake.y, lake.z] }
      : { d: toRiver, p: [river(z), flight.pos[1], z] };
  }

  function ambient(now) {
    const perched = flight.perched,
      speed = flight.speed;
    // Wind about a third quieter than in V0.3.4 (with kit.volume 1.5), so that wings, landings and the call stand out.
    levels.wind = perched ? 0.05 : 0.07 + speed * 0.0035;
    layers.wind.set(
      { level: levels.wind, cutoff: perched ? 350 : 420 + speed * 43, speed: perched ? 0 : speed },
      now,
    );
    const height = flight.pos[1] - terrainHeight(flight.pos[0], flight.pos[2]);
    levels.crickets = clamp(1 - (height - 3) / 40, 0.12, 1);
    layers.crickets.set({ level: levels.crickets }, now);
    const w = water(),
      ws = spatial(w.p, 1e9);
    levels.water = 0.25 * Math.pow(clamp(1 - w.d / 45, 0, 1), 1.5);
    layers.water.set({ level: levels.water, pan: w.d > 2 ? ws.pan : 0 }, now);
    const mill = spatial([MILL[0], flight.pos[1], MILL[1]], 40);
    levels.mill = 0.18 * mill.level;
    layers.mill.set({ level: levels.mill, pan: mill.pan }, now);
  }

  function update() {
    if (!sound || !ac) return;
    const now = ac.currentTime;
    // wingbeats in time with the picture: one at the start of each downstroke (view/owl.js: sin(anim.phase))
    const flapping =
      !flight.perched && (input.touch.flap || key(' ') || flight.pitch > 0.19 || flight.landTarget);
    const b = Math.floor((anim.phase - Math.PI / 2) / (Math.PI * 2));
    if (beat !== null && b !== beat && flapping && anim.flap > 0.2 && runtime.simTime > quietWings)
      play('wing', { strength: clamp(anim.flap / 0.64, 0, 1) * (input.touch.flap || key(' ') ? 1 : 0.7) });
    beat = b;
    // steps while walking: one per half cycle of the legs
    const s = Math.floor(flight.walkPhase / Math.PI);
    if (stepIndex !== null && s !== stepIndex && flight.perched && flight.speed > 0.05)
      play('step', { material: material(flight.walkSurface) });
    stepIndex = s;
    // mill wheel: a paddle hits the water 12 times per turn; the axle creaks twice per turn
    const pi = Math.floor((runtime.simTime * 0.7) / (Math.PI / 6));
    if (paddle !== null && pi !== paddle)
      play('paddle', { creak: pi % 6 === 0 }, [MILL[0], wy2 - 1.5, MILL[1]], 45);
    paddle = pi;
    // lava flower in the talons: now and then a thick bubble bursts (V0.3.8)
    if (lava.held && runtime.simTime > nextBlub) {
      nextBlub = runtime.simTime + 0.45 + kit.rnd() * 0.9;
      play('lavaBlub');
    }
    if (runtime.frame % 8 === 0) {
      ambient(now);
      layers.crickets.tick(now, AHEAD);
      const game = runtime.simTime;
      if (game > nextHen) {
        nextHen = game + 2.5 + kit.rnd() * 5;
        play('cluck', {}, henPos, 35);
      }
      if (game > nextFrog) {
        nextFrog = game + 1.2 + kit.rnd() * 3.5;
        const a = kit.rnd() * Math.PI * 2;
        play('frog', {}, [lake.x + Math.cos(a) * lake.rx, lake.y, lake.z + Math.sin(a) * lake.rz], 60);
      }
    }
  }

  on('takeoff', () => {
    play('takeoff');
    quietWings = runtime.simTime + 0.4;
  });
  on('land', name => play('land', { material: material(name) }));
  on('home', () => play('home'));
  on('bump', () => play('bump'));
  on('pickup', kind => play('pickup', { kind }));
  on('release', () => play('release'));
  on('itemLanded', a => play('itemLand', { stored: a.stored }, a.p, 40));
  on('keyReturned', () => play('keyReturned'));
  on('strike', () => play('strike'));
  on('foxFlee', a => play('fox', {}, a.p, 70));
  // a lava drop lands (V0.3.8): in water it hisses, at most about three times a second; elsewhere it sizzles, at most
  // about four times a second
  on('lavaLanded', l => {
    if (l.water) {
      if (free('hiss', 0.3)) play('lavaHiss', {}, l.p, 45);
    } else if (free('lava', 0.22)) play('lavaDrop', {}, l.p, 30);
  });
  on('alarm', a => {
    if (a.type === 'hen' && free('hen', 1.2)) play('cluck', { alarm: true }, a.p, 40);
    else if (a.type === 'mouse' && free('mouse', 0.5)) play('squeak', {}, a.p, 15);
  });

  function call() {
    ui.callUntil = runtime.simTime + 1.7;
    toast(TEXT.audio.call);
    play('hoot');
  }

  // Sound button: switches on and off and remembers the choice.
  enableAudio = () => {
    try {
      ensure();
      setSound(!sound);
      writePref(sound ? 'on' : 'off');
    } catch (e) {
      toast(TEXT.audio.unavailable);
    }
  };

  // Start button (a tap, so the browser allows sound): on, unless the player switched it off last time.
  startAudio = () => {
    if (readPref() === 'off') return;
    try {
      ensure();
      setSound(true);
    } catch (e) {
      // no Web Audio: the game starts without sound; the button reports it when pressed
    }
  };

  AudioSystem = {
    enableAudio,
    startAudio,
    hoot: call,
    update,
    // For the console (window.__wickwood.audio) and the tests: what is playing, changes nothing.
    get stats() {
      return {
        context: ac ? ac.state : 'none',
        on: sound,
        played: { ...stats.played },
        voices: ends.filter(e => ac && e >= ac.currentTime).length,
        peakVoices: stats.peakVoices,
        dropped: stats.dropped,
        levels: { ...levels },
      };
    },
  };
}

export function hoot() {
  AudioSystem.hoot();
  Living.onCall();
}
