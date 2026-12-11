// Hörproben-Seite: jeder Klang aus src/ui/sounds.js einzeln zum Antippen, dazu vier Stimmungen als Schleife.
// Gebaut von make_klangproben.js (esbuild bündelt diese Datei mit sounds.js zu einer einzigen HTML-Datei).
import { AMBIENT, SOUNDS, createKit } from '../../src/ui/sounds.js';

let ac = null,
  kit = null,
  scene = null;

function ready() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    kit = createKit(ac);
    setInterval(tick, 100);
  }
  ac.resume();
}

function play(name, options = {}, level = 1, pan = 0) {
  ready();
  const dry = ac.createGain(),
    wet = ac.createGain();
  dry.gain.value = wet.gain.value = level;
  if (pan && ac.createStereoPanner) {
    const p = ac.createStereoPanner();
    p.pan.value = pan;
    dry.connect(p).connect(kit.dry);
  } else dry.connect(kit.dry);
  wet.connect(kit.wet);
  SOUNDS[name](kit, { dry, wet }, ac.currentTime + 0.02, options);
}

// Stimmungen: Pegel wie im Spiel (ui/audio.js) an typischen Orten, dazu die wiederkehrenden Klänge.
const SCENES = {
  nest: { wind: [0.05, 350, 0], crickets: 0.85 },
  dorf: {
    wind: [0.112, 936, 12],
    crickets: 0.55,
    every: [
      [0.57, t => (t % 7 < 3 ? play('wing', { strength: 1 }) : null)],
      [4.5, () => play('cluck', {}, 0.5, -0.5)],
    ],
  },
  muehle: {
    wind: [0.05, 350, 0],
    crickets: 0.9,
    water: 0.15,
    mill: 0.12,
    every: [[0.75, (t, n) => play('paddle', { creak: n % 6 === 0 }, 0.6, 0.35)]],
  },
  mondsee: { wind: [0.05, 350, 0], crickets: 1, water: 0.2, every: [[2.6, () => play('frog', {}, 0.6, Math.random() - 0.5)]] },
};

function startScene(name) {
  ready();
  stopScene();
  const s = SCENES[name],
    out = { dry: kit.dry, wet: kit.wet },
    now = ac.currentTime;
  const layers = [AMBIENT.wind(kit, out), AMBIENT.crickets(kit, out)];
  layers[0].set({ level: s.wind[0], cutoff: s.wind[1], speed: s.wind[2] }, now);
  layers[1].set({ level: s.crickets }, now);
  if (s.water) {
    const w = AMBIENT.water(kit, out);
    w.set({ level: s.water, pan: -0.4 }, now);
    layers.push(w);
  }
  if (s.mill) {
    const m = AMBIENT.water(kit, out);
    m.set({ level: s.mill, pan: 0.35 }, now);
    layers.push(m);
  }
  scene = { name, layers, start: now, timers: (s.every || []).map(([gap, fn]) => ({ gap, fn, next: now + 0.3, n: 0 })) };
  mark();
}

function stopScene() {
  if (!scene) return;
  const now = ac.currentTime;
  for (const l of scene.layers) {
    l.set({ level: 0, cutoff: 300, speed: 0, pan: 0 }, now);
    setTimeout(() => l.stop(), 1500);
  }
  scene = null;
  mark();
}

function tick() {
  if (!scene) return;
  const now = ac.currentTime;
  scene.layers[1].tick(now, 0.6);
  for (const t of scene.timers)
    if (now >= t.next) {
      t.fn(now - scene.start, t.n++);
      t.next += t.gap * (0.85 + Math.random() * 0.3);
    }
}

function mark() {
  for (const b of document.querySelectorAll('[data-scene]'))
    b.classList.toggle('on', !!scene && b.dataset.scene === scene.name);
}

for (const b of document.querySelectorAll('[data-sound]'))
  b.onclick = () => play(b.dataset.sound, JSON.parse(b.dataset.options || '{}'));
for (const b of document.querySelectorAll('[data-scene]'))
  b.onclick = () => (scene && scene.name === b.dataset.scene ? stopScene() : startScene(b.dataset.scene));
