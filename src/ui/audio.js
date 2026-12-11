import { $ } from '../core/dom.js';
import { Living } from '../living/index.js';
import { toast } from '../sim/notify.js';
import { flight, runtime, ui } from '../sim/state.js';

export let AudioSystem, enableAudio;

export function initAudio() {
  // -----------------------------------------------------------------------------
  // 11 / AUDIO — synthesis & user-gesture activation
  // -----------------------------------------------------------------------------
  /* eslint-disable no-shadow -- module-pattern functions are re-exported under the same names */
  AudioSystem = (() => {
    let ac = null,
      ambient = null,
      filter = null,
      sound = false;
    function enableAudio() {
      try {
        if (!ac) {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          let b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate),
            d = b.getChannelData(0),
            v = 0;
          for (let i = 0; i < d.length; i++) {
            v = (v + Math.random() * 0.04 - 0.02) * 0.985;
            d[i] = v * 3;
          }
          let src = ac.createBufferSource(),
            g = ac.createGain(),
            f = ac.createBiquadFilter();
          src.buffer = b;
          src.loop = true;
          f.type = 'lowpass';
          f.frequency.value = 460;
          g.gain.value = 0;
          src.connect(f).connect(g).connect(ac.destination);
          src.start();
          ambient = g;
          filter = f;
        }
        ac.resume();
        sound = !sound;
        ambient.gain.setTargetAtTime(sound ? 0.26 : 0, ac.currentTime, 0.25);
        $('sound').textContent = sound ? 'Ton aus' : 'Ton an';
      } catch (e) {
        toast('Audio nicht verfügbar');
      }
    }
    function hoot() {
      ui.callUntil = runtime.simTime + 1.7;
      toast('Dein Ruf trägt durch das Tal');
      if (!sound || !ac) return;
      for (let i = 0; i < 3; i++) {
        let t = ac.currentTime + i * 0.27,
          o = ac.createOscillator(),
          g = ac.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(340 - i * 28, t);
        o.frequency.exponentialRampToValueAtTime(220 - i * 18, t + 0.25);
        g.gain.setValueAtTime(0.001, t);
        g.gain.exponentialRampToValueAtTime(0.15, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        o.connect(g).connect(ac.destination);
        o.start(t);
        o.stop(t + 0.26);
      }
    }
    return {
      enableAudio,
      hoot,
      update() {
        if (ac && sound) {
          ambient.gain.setTargetAtTime(
            flight.perched ? 0.12 : 0.16 + flight.speed * 0.008,
            ac.currentTime,
            0.25,
          );
          filter.frequency.setTargetAtTime(
            flight.perched ? 350 : 420 + flight.speed * 43,
            ac.currentTime,
            0.25,
          );
        }
      },
    };
  })();

  /* eslint-enable no-shadow */
  ({ enableAudio } = AudioSystem);
}

export function hoot() {
  AudioSystem.hoot();
  Living.onCall();
}
