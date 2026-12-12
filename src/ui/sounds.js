// Sound recipes and ambient layers, synthesized with Web Audio (no sound files): createKit, SOUNDS, AMBIENT.
// Layer 5 (ui). Knows nothing of the game: works on a live AudioContext and on an OfflineAudioContext (tests, samples).
// World RNG: no (own noise generator with a fixed seed, so every rendering is the same).

// ---- kit: shared buffers, master chain and reverb ----------------------------------------------------------------

// xorshift32 with a fixed seed: the noise is the same on every start and in every offline rendering.
function makeRandom(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

// Overall volume before the compressor. 1.5 lifts the quiet mix (loudest sounds about -14 dB) by about 4 dB for phone
// speakers; the compressor (threshold -14 dB) catches the peaks.
const VOLUME = 1.5;

// createKit(ac): noise buffers, reverb, master (gain -> compressor -> speakers). kit.dry and kit.wet are the inputs.
export function createKit(ac) {
  const sr = ac.sampleRate,
    rnd = makeRandom(0x2f6b3c1d);
  const white = ac.createBuffer(1, sr * 2, sr);
  const w = white.getChannelData(0);
  for (let i = 0; i < w.length; i++) w[i] = rnd() * 2 - 1;
  // Brown-ish noise for the wind, as in V0.3.4 (leaky integrator).
  const brown = ac.createBuffer(1, sr * 3, sr);
  const b = brown.getChannelData(0);
  let v = 0;
  for (let i = 0; i < b.length; i++) {
    v = (v + rnd() * 0.04 - 0.02) * 0.985;
    b[i] = v * 3;
  }
  // Reverb: 1.6 s of decaying noise that gets darker over time; a valley at night.
  const irLength = 1.6,
    ir = ac.createBuffer(2, Math.floor(sr * irLength), sr);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let y = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr,
        k = 0.85 - 0.75 * (t / irLength);
      y += (rnd() * 2 - 1 - y) * k;
      d[i] = y * Math.pow(1 - t / irLength, 2.4) * (i < sr * 0.012 ? i / (sr * 0.012) : 1);
    }
  }
  const master = ac.createGain(),
    comp = ac.createDynamicsCompressor();
  master.gain.value = VOLUME;
  comp.threshold.value = -14;
  comp.knee.value = 10;
  comp.ratio.value = 3.5;
  comp.attack.value = 0.004;
  comp.release.value = 0.25;
  master.connect(comp).connect(ac.destination);
  const wet = ac.createGain(),
    verb = ac.createConvolver(),
    verbOut = ac.createGain();
  verb.buffer = ir;
  verbOut.gain.value = 0.55;
  wet.connect(verb).connect(verbOut).connect(master);
  return { ac, rnd, white, brown, master, comp, dry: master, wet, volume: VOLUME };
}

// ---- small building blocks ----------------------------------------------------------------------------------------

const Q = 0.0001; // silence for exponential ramps (they cannot reach 0)

// Gain envelope: rises linearly from silence to peak in attack seconds, then decays exponentially over decay seconds.
// The start value 0 matters: a gain node passes everything (1) until its first automation event, which would let the
// first sample of a source through at full level as a click.
function envelope(param, t, attack, peak, decay) {
  param.value = 0;
  param.setValueAtTime(0, t);
  param.linearRampToValueAtTime(Math.max(Q * 2, peak), t + attack);
  param.exponentialRampToValueAtTime(Q, t + attack + decay);
}

// A voice: gain node with envelope, routed to the voice output. Returns the gain node to connect sources to.
function voice(kit, out, t, attack, peak, decay, wet = 0) {
  const g = kit.ac.createGain();
  envelope(g.gain, t, attack, peak, decay);
  g.connect(out.dry);
  if (wet > 0) {
    const s = kit.ac.createGain();
    s.gain.value = wet;
    g.connect(s).connect(out.wet);
  }
  return g;
}

// Noise source from a random place in the buffer, playing for dur seconds.
function noise(kit, t, dur, buffer = kit.white) {
  const src = kit.ac.createBufferSource();
  src.buffer = buffer;
  const start = kit.rnd() * Math.max(0, buffer.duration - dur - 0.01);
  src.start(t, start, dur + 0.01);
  return src;
}

function filter(kit, type, freq, q = 0.7) {
  const f = kit.ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  return f;
}

function osc(kit, type, t, dur, f0, f1 = f0) {
  const o = kit.ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  o.start(t);
  o.stop(t + dur + 0.02);
  return o;
}

// Filtered noise burst: type/freq/q of a filter, optional sweep to freq1, envelope.
function burst(
  kit,
  out,
  t,
  { dur, freq, freq1 = freq, q = 0.8, type = 'bandpass', attack = 0.005, peak, wet = 0 },
) {
  const f = filter(kit, type, freq, q);
  if (freq1 !== freq) {
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(freq1, t + dur);
  }
  noise(kit, t, attack + dur, kit.white)
    .connect(f)
    .connect(voice(kit, out, t, attack, peak, dur, wet));
}

// A bell-like tone (soft marimba or glass): fundamental plus two quiet, slightly inharmonic partials.
// Each partial fades out on its own before its oscillator stops; stopping a sounding oscillator would click.
function bell(kit, out, t, freq, peak, decay, wet) {
  const g = voice(kit, out, t, 0.006, peak, decay, wet);
  osc(kit, 'sine', t, decay + 0.01, freq).connect(g);
  for (const [ratio, level, share] of [
    [2.76, 0.22, 0.5],
    [5.4, 0.08, 0.3],
  ]) {
    const p = kit.ac.createGain();
    p.gain.value = 0;
    p.gain.setValueAtTime(level, t);
    p.gain.exponentialRampToValueAtTime(Q, t + decay * share);
    osc(kit, 'sine', t, decay * share + 0.01, freq * ratio)
      .connect(p)
      .connect(g);
  }
}

// Contact sounds by material; level 1 = landing, about 0.3 = a step.
function contact(kit, out, t, material, level) {
  const r = kit.rnd;
  if (material === 'nest') {
    // twigs and straw: a few tiny dry cracks and a soft thump
    for (let i = 0; i < 7; i++)
      burst(kit, out, t + r() * 0.11, {
        dur: 0.008 + r() * 0.012,
        freq: 2500 + r() * 3500,
        q: 1.2,
        peak: (0.08 + r() * 0.08) * level,
      });
    burst(kit, out, t, { dur: 0.07, freq: 320, type: 'lowpass', peak: 0.22 * level });
  } else if (material === 'wood') {
    // branch: a short hollow knock
    const g = voice(kit, out, t, 0.002, 0.11 * level, 0.09, 0.05);
    osc(kit, 'sine', t, 0.1, 230, 190).connect(g);
    burst(kit, out, t, { dur: 0.015, freq: 1600, q: 2, peak: 0.07 * level });
  } else if (material === 'roof') {
    // roof ridge: knock plus a small rattle of shingles
    const g = voice(kit, out, t, 0.002, 0.13 * level, 0.08, 0.05);
    osc(kit, 'triangle', t, 0.09, 170, 140).connect(g);
    for (let i = 0; i < 3; i++)
      burst(kit, out, t + 0.012 + i * (0.025 + r() * 0.02), {
        dur: 0.012,
        freq: 2000 + r() * 900,
        q: 3,
        peak: 0.05 * level,
      });
  } else if (material === 'stone') {
    // stone: a bright tap with a short ring
    burst(kit, out, t, { dur: 0.02, freq: 3000, q: 3, peak: 0.16 * level });
    const g = voice(kit, out, t, 0.002, 0.05 * level, 0.06, 0.08);
    osc(kit, 'sine', t, 0.07, 1350).connect(g);
    burst(kit, out, t, { dur: 0.05, freq: 180, type: 'lowpass', peak: 0.18 * level });
  } else {
    // ground: soft thump and a little grass
    burst(kit, out, t, { dur: 0.12, freq: 380, type: 'lowpass', peak: 0.32 * level });
    burst(kit, out, t + 0.01, { dur: 0.1, freq: 4200, type: 'highpass', peak: 0.04 * level });
  }
}

// ---- one-shot sounds: SOUNDS.name(kit, out, t, options) schedules nodes from time t and returns the length in s ----

export const SOUNDS = {
  // The owl's call: "hoo ... hoo-hoo ... hooo", soft, with a valley echo. Matches ui.callUntil (1.7 s).
  hoot(kit, out, t) {
    const ac = kit.ac,
      wave = ac.createPeriodicWave(new Float32Array([0, 0, 0, 0]), new Float32Array([0, 1, 0.16, 0.04]));
    const notes = [
      [0, 0.34, 330, 346, 318],
      [0.6, 0.16, 352, 356, 344],
      [0.84, 0.16, 352, 356, 342],
      [1.1, 0.58, 344, 350, 296],
    ];
    for (const [at, dur, f0, f1, f2] of notes) {
      const s = t + at,
        g = ac.createGain();
      g.gain.value = 0;
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.2, s + 0.08);
      g.gain.setValueAtTime(0.2, s + dur * 0.6);
      g.gain.exponentialRampToValueAtTime(Q, s + dur + 0.12);
      const o = ac.createOscillator();
      o.setPeriodicWave(wave);
      o.frequency.setValueAtTime(f0, s);
      o.frequency.linearRampToValueAtTime(f1, s + dur * 0.35);
      o.frequency.linearRampToValueAtTime(f2, s + dur + 0.1);
      const lfo = ac.createOscillator(),
        depth = ac.createGain();
      lfo.frequency.value = 5.5;
      depth.gain.value = f1 * 0.006;
      lfo.connect(depth).connect(o.frequency);
      const lp = filter(kit, 'lowpass', 1100);
      o.connect(lp).connect(g);
      // breath: narrow band noise around the second harmonic, very quiet, through the same lowpass
      const breath = ac.createGain();
      breath.gain.value = 0.07;
      noise(kit, s, dur + 0.15)
        .connect(filter(kit, 'bandpass', f1 * 2, 5))
        .connect(breath)
        .connect(lp);
      g.connect(out.dry);
      const send = ac.createGain();
      send.gain.value = 0.55;
      g.connect(send).connect(out.wet);
      o.start(s);
      o.stop(s + dur + 0.15);
      lfo.start(s);
      lfo.stop(s + dur + 0.15);
    }
    return 1.9;
  },

  // One wingbeat: a soft "whff" of moving air. strength 0..1.
  wing(kit, out, t, { strength = 1 } = {}) {
    burst(kit, out, t, {
      dur: 0.17,
      freq: 300 + 150 * strength,
      freq1: 650 + 300 * strength,
      q: 0.9,
      attack: 0.03,
      peak: 0.3 * strength,
      wet: 0.05,
    });
    return 0.25;
  },

  // Take-off: two strong wingbeats, a push and a rustle of feathers.
  takeoff(kit, out, t) {
    SOUNDS.wing(kit, out, t, { strength: 1 });
    SOUNDS.wing(kit, out, t + 0.21, { strength: 0.9 });
    const g = voice(kit, out, t, 0.004, 0.09, 0.09);
    osc(kit, 'sine', t, 0.1, 95, 60).connect(g);
    for (let i = 0; i < 5; i++)
      burst(kit, out, t + 0.02 + i * 0.03, { dur: 0.012, freq: 4500, type: 'highpass', peak: 0.025 });
    return 0.5;
  },

  // Landing: two braking wingbeats and the contact sound of the material (nest, wood, roof, stone, ground).
  land(kit, out, t, { material = 'ground' } = {}) {
    SOUNDS.wing(kit, out, t, { strength: 0.65 });
    SOUNDS.wing(kit, out, t + 0.12, { strength: 0.4 });
    contact(kit, out, t + 0.03, material, 1);
    return 0.4;
  },

  // A step while walking: the contact sound, quiet.
  step(kit, out, t, { material = 'ground' } = {}) {
    contact(kit, out, t, material, 0.3);
    return 0.15;
  },

  // Bumping into an obstacle: a dull thud and ruffled feathers.
  bump(kit, out, t) {
    const g = voice(kit, out, t, 0.003, 0.24, 0.17);
    osc(kit, 'sine', t, 0.2, 78, 44).connect(g);
    burst(kit, out, t, { dur: 0.14, freq: 260, type: 'lowpass', peak: 0.22 });
    for (let i = 0; i < 4; i++)
      burst(kit, out, t + 0.04 + i * 0.035, { dur: 0.02, freq: 3800, type: 'highpass', peak: 0.03 });
    return 0.35;
  },

  // Grabbing: a quick snatch of the claws, then a small sign of what was caught (kind: item, key, mouse).
  pickup(kit, out, t, { kind = 'item' } = {}) {
    burst(kit, out, t, { dur: 0.05, freq: 1800, freq1: 900, q: 1, peak: 0.09 });
    if (kind === 'mouse') {
      for (let i = 0; i < 2; i++) {
        const g = voice(kit, out, t + 0.06 + i * 0.11, 0.008, 0.045, 0.07);
        osc(kit, 'sine', t + 0.06 + i * 0.11, 0.08, 2700 + i * 300, 3500 + i * 200).connect(g);
      }
      return 0.35;
    }
    if (kind === 'key') {
      // metallic jingle
      for (let i = 0; i < 3; i++) bell(kit, out, t + 0.05 + i * 0.06, [2350, 3110, 2780][i], 0.04, 0.25, 0.2);
      return 0.5;
    }
    bell(kit, out, t + 0.05, 1568, 0.07, 0.55, 0.3);
    return 0.7;
  },

  // Letting go: a soft downward swish.
  release(kit, out, t) {
    burst(kit, out, t, { dur: 0.2, freq: 950, freq1: 380, q: 1, attack: 0.02, peak: 0.13 });
    return 0.25;
  },

  // A dropped thing lands. stored: it is in the nest, then a small rising chime follows.
  itemLand(kit, out, t, { stored = false, material = 'ground' } = {}) {
    contact(kit, out, t, stored ? 'nest' : material, 0.55);
    if (stored) {
      const notes = [784, 988, 1175, 1568]; // G5 B5 D6 G6
      notes.forEach((f, i) => bell(kit, out, t + 0.08 + i * 0.09, f, 0.06, 0.9, 0.45));
      return 1.4;
    }
    return 0.2;
  },

  // The night watchman has his key back: a warmer, longer chime.
  keyReturned(kit, out, t) {
    const notes = [523, 659, 784, 1047, 1319]; // C5 E5 G5 C6 E6
    notes.forEach((f, i) => bell(kit, out, t + i * 0.11, f, 0.06, 1.2, 0.5));
    [523, 659, 784].forEach(f => bell(kit, out, t + 0.66, f, 0.04, 1.6, 0.55));
    return 2.4;
  },

  // A fox yelps: two short nasal yips.
  fox(kit, out, t) {
    for (let i = 0; i < 2; i++) {
      const s = t + i * 0.2,
        g = voice(kit, out, s, 0.01, 0.2, 0.14, 0.35),
        o = kit.ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(700 + i * 60, s);
      o.frequency.exponentialRampToValueAtTime(1300 + i * 80, s + 0.04);
      o.frequency.exponentialRampToValueAtTime(760, s + 0.15);
      o.start(s);
      o.stop(s + 0.17);
      const f1 = filter(kit, 'bandpass', 1400, 4),
        f2 = filter(kit, 'bandpass', 2600, 5);
      o.connect(f1).connect(g);
      o.connect(f2).connect(g);
    }
    return 0.6;
  },

  // Claw strike at the fox: a sharp swipe, then the fox yelps.
  strike(kit, out, t) {
    burst(kit, out, t, {
      dur: 0.12,
      freq: 2000,
      freq1: 6000,
      type: 'bandpass',
      q: 0.8,
      attack: 0.01,
      peak: 0.12,
    });
    SOUNDS.fox(kit, out, t + 0.1);
    return 0.75;
  },

  // Heimkehr: a rising airy shimmer with a few sparkles.
  home(kit, out, t) {
    burst(kit, out, t, { dur: 0.65, freq: 400, freq1: 3200, q: 1.2, attack: 0.25, peak: 0.12, wet: 0.5 });
    const sparkles = [2093, 2637, 3136, 2349, 3520];
    sparkles.forEach((f, i) => bell(kit, out, t + 0.12 + i * 0.1, f, 0.045, 0.5, 0.6));
    return 1.3;
  },

  // Hens: a few "bok"s; alarm: fast, higher, ending in a long cackle.
  cluck(kit, out, t, { alarm = false } = {}) {
    const r = kit.rnd,
      n = alarm ? 5 : 2 + Math.floor(r() * 2);
    let s = t;
    for (let i = 0; i < n; i++) {
      const long = alarm && i === n - 1,
        dur = long ? 0.26 : 0.07,
        f0 = (alarm ? 640 : 520) + r() * 60,
        g = voice(kit, out, s, 0.006, 0.09, dur, 0.15),
        o = osc(kit, 'square', s, dur, f0, long ? f0 * 1.35 : f0 * 0.8);
      o.connect(filter(kit, 'bandpass', 950, 2))
        .connect(filter(kit, 'lowpass', 2600))
        .connect(g);
      s += long ? 0.3 : alarm ? 0.09 : 0.15 + r() * 0.05;
    }
    return s - t + 0.3;
  },

  // A mouse squeaks.
  squeak(kit, out, t) {
    const g = voice(kit, out, t, 0.006, 0.04, 0.06);
    osc(kit, 'sine', t, 0.07, 3000, 3800).connect(g);
    return 0.12;
  },

  // A frog at the lake: "rib-bit".
  frog(kit, out, t) {
    for (let i = 0; i < 2; i++) {
      const s = t + i * 0.16,
        g = voice(kit, out, s, 0.008, 0.35, 0.1, 0.2),
        o = osc(kit, 'square', s, 0.11, 105 + i * 15, 92 + i * 12),
        am = kit.ac.createGain(),
        lfo = osc(kit, 'square', s, 0.11, 28);
      am.gain.value = 0.5;
      const depth = kit.ac.createGain();
      depth.gain.value = 0.5;
      lfo.connect(depth).connect(am.gain);
      o.connect(filter(kit, 'bandpass', 520, 3))
        .connect(am)
        .connect(g);
    }
    return 0.4;
  },

  // The mill wheel: a paddle slaps the water; creak: the wooden axle creaks.
  paddle(kit, out, t, { creak = false } = {}) {
    burst(kit, out, t, { dur: 0.22, freq: 1300, freq1: 700, q: 0.8, attack: 0.01, peak: 0.25, wet: 0.15 });
    if (creak) {
      // stick-slip: a slowing train of clicks through a wooden resonance
      const g = voice(kit, out, t, 0.05, 0.2, 0.35, 0.15),
        o = osc(kit, 'sawtooth', t, 0.4, 38, 26);
      o.connect(filter(kit, 'bandpass', 760, 9)).connect(g);
    }
    return 0.5;
  },

  // Lava flower. A drop lands: a short sizzle and a soft, low plop.
  lavaDrop(kit, out, t) {
    burst(kit, out, t, {
      dur: 0.16,
      freq: 5200,
      freq1: 2600,
      q: 0.7,
      type: 'highpass',
      attack: 0.004,
      peak: 0.07,
    });
    const g = voice(kit, out, t, 0.004, 0.06, 0.07);
    osc(kit, 'sine', t, 0.08, 170, 90).connect(g);
    return 0.25;
  },

  // A drop goes out in water: a hiss that swells and fades, with a little crackle in it.
  lavaHiss(kit, out, t) {
    burst(kit, out, t, { dur: 0.75, freq: 3600, freq1: 1700, q: 0.6, attack: 0.05, peak: 0.12, wet: 0.2 });
    for (let i = 0; i < 4; i++)
      burst(kit, out, t + 0.04 + i * 0.07 + kit.rnd() * 0.04, {
        dur: 0.015,
        freq: 6000,
        type: 'highpass',
        peak: 0.03,
      });
    return 0.9;
  },

  // While the owl holds the lava flower: one thick bubble bursting, deep and quiet.
  lavaBlub(kit, out, t) {
    const f = 110 + kit.rnd() * 50,
      g = voice(kit, out, t, 0.01, 0.07, 0.12, 0.1);
    osc(kit, 'sine', t, 0.13, f, f * 2.2)
      .connect(filter(kit, 'lowpass', 600))
      .connect(g);
    burst(kit, out, t + 0.09, { dur: 0.04, freq: 900, q: 1.2, peak: 0.025 });
    return 0.25;
  },
};

// ---- ambient layers: persistent nodes whose level the game sets; some schedule short sounds themselves ----------

// Each layer: { set(values, at), stop() } plus optional tick(now, ahead) that schedules its sounds up to now + ahead.
export const AMBIENT = {
  // Wind: brown noise through a lowpass (as in V0.3.4) plus a faint whistle at high speed.
  wind(kit, out) {
    const ac = kit.ac,
      src = ac.createBufferSource(),
      lp = filter(kit, 'lowpass', 420),
      gain = ac.createGain(),
      ws = ac.createBufferSource(),
      bp = filter(kit, 'bandpass', 800, 5),
      whistle = ac.createGain();
    src.buffer = kit.brown;
    src.loop = true;
    gain.gain.value = 0;
    src.connect(lp).connect(gain).connect(out.dry);
    ws.buffer = kit.white;
    ws.loop = true;
    whistle.gain.value = 0;
    ws.connect(bp).connect(whistle).connect(out.dry);
    src.start();
    ws.start();
    return {
      stop() {
        src.stop();
        ws.stop();
      },
      set({ level, cutoff, speed }, at) {
        gain.gain.setTargetAtTime(level, at, 0.25);
        lp.frequency.setTargetAtTime(cutoff, at, 0.25);
        bp.frequency.setTargetAtTime(650 + speed * 28, at, 0.4);
        whistle.gain.setTargetAtTime(Math.max(0, Math.min(0.03, (speed - 9) * 0.004)), at, 0.4);
      },
    };
  },

  // Crickets: three of them, each a sine around 4.5 kHz pulsed in chirps of three; level set by the game.
  crickets(kit, out) {
    const ac = kit.ac,
      r = kit.rnd,
      level = ac.createGain(),
      bugs = [4350, 4700, 5050].map((f, i) => {
        const o = ac.createOscillator(),
          g = ac.createGain(),
          p = ac.createStereoPanner ? ac.createStereoPanner() : null;
        o.frequency.value = f;
        g.gain.value = 0;
        o.connect(g);
        if (p) {
          p.pan.value = [-0.6, 0.15, 0.7][i];
          g.connect(p).connect(level);
        } else g.connect(level);
        o.start();
        return { o, g, next: 0.2 + i * 0.37, period: 0.55 + i * 0.17 };
      });
    level.gain.value = 0;
    level.connect(out.dry);
    return {
      stop() {
        for (const b of bugs) b.o.stop();
      },
      set({ level: v }, at) {
        level.gain.setTargetAtTime(v, at, 0.6);
      },
      tick(now, ahead) {
        for (const b of bugs) {
          if (b.next < now) b.next = now + 0.05;
          while (b.next < now + ahead) {
            for (let k = 0; k < 3; k++) {
              const s = b.next + k * 0.045;
              b.g.gain.setValueAtTime(0, s);
              b.g.gain.linearRampToValueAtTime(0.035, s + 0.005);
              b.g.gain.linearRampToValueAtTime(0, s + 0.02);
            }
            b.next += b.period * (0.85 + r() * 0.4) + (r() < 0.15 ? 0.8 : 0);
          }
        }
      },
    };
  },

  // Water: band-limited noise that swells slowly; for the lake and the river.
  water(kit, out) {
    const ac = kit.ac,
      src = ac.createBufferSource(),
      g = ac.createGain(),
      swell = ac.createGain(),
      lfo = ac.createOscillator(),
      depth = ac.createGain(),
      p = ac.createStereoPanner ? ac.createStereoPanner() : null;
    src.buffer = kit.white;
    src.loop = true;
    g.gain.value = 0;
    swell.gain.value = 0.7;
    lfo.frequency.value = 0.17;
    depth.gain.value = 0.3;
    lfo.connect(depth).connect(swell.gain);
    const chain = src
      .connect(filter(kit, 'bandpass', 750, 0.6))
      .connect(filter(kit, 'lowpass', 2200))
      .connect(swell);
    chain.connect(g);
    if (p) g.connect(p).connect(out.dry);
    else g.connect(out.dry);
    src.start();
    lfo.start();
    return {
      stop() {
        src.stop();
        lfo.stop();
      },
      set({ level, pan }, at) {
        g.gain.setTargetAtTime(level, at, 0.5);
        if (p) p.pan.setTargetAtTime(pan, at, 0.3);
      },
    };
  },
};
