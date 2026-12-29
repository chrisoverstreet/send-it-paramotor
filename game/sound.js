// All the sound, made on the spot: no audio files. Listens to News and to how you're flying.
// Sound.play('honk') plays a named sound. Sound.add('camel', (n, t) => {...}) makes a new one out of the pieces in n.
// A level brings its own tune: music: { bpm, chords, lead, bass: 'sine', pluck: 'banjo' }, see levels/river.js.
globalThis.Sound = (() => {
  let ac, out, music, effects, noiseBuffer, on = true, song = null, live = null, run = 0, lastGem = 0, state = 'menu';
  try { on = JSON.parse(localStorage.getItem('sendit-sound')) ?? true; } catch {}
  const A = { c: 0, 'c#': 1, d: 2, 'd#': 3, eb: 3, e: 4, f: 5, 'f#': 6, g: 7, 'g#': 8, ab: 8, a: 9, 'a#': 10, bb: 10, b: 11 }, freq = midi => 440 * 2 ** ((midi - 69) / 12), midi = name => { const [, n, o] = name.toLowerCase().match(/^([a-g][#b]?)(\d)$/); return A[n] + (+o + 1) * 12; };
  const library = {};
  // The k-th note of the chord that's playing, counting up from the note `from`
  const chordNote = (t, from, k) => {
    const chord = song ? song.bars[Math.floor(Math.max(0, step - Math.ceil((when - t) / (15 / song.bpm))) / 16) % song.bars.length].map(x => x % 12) : [7, 11, 2];
    for (let m = from; ; m++) if (chord.includes(m % 12) && !k--) return m;
  };
  // The diamond sounds. Each has its lowest note and what one hit sounds like at pitch f. `big` is the last note of a pink.
  const GEMS = {
    wood: { from: 67, hit: (t, f, vol, big) => { n.struck(t, f, [[1, 1, big ? 0.55 : 0.38], [3.93, 0.22, 0.09], [9.2, 0.07, 0.03]], { vol: vol * 0.3 }); n.hiss(t, 0.02, 1500, 900, { vol: vol * 0.1, attack: 0.001 }); } },
    bubble: { from: 60, hit: (t, f, vol, big) => n.tone(t, [[0, f * 0.6], [0.05, f * 0.8], [0.1, f * (big ? 1.8 : 1.5)]], { vol: vol * 0.32, attack: 0.008, secs: big ? 0.15 : 0.11 }) },
    bell: { from: 72, hit: (t, f, vol, big) => n.struck(t, f, [[1, 1, big ? 1.5 : 1], [2, 0.35, 0.7], [2.76, 0.16, 0.35], [5.4, 0.06, 0.15]], { vol: vol * 0.15, attack: 0.006 }) },
    clip: { from: 67, hit: (t, f, vol, big) => { [0, 0.05].forEach((d, i) => { n.hiss(t + d, 0.018, 3600 + i * 900, 2600, { vol: vol * (i ? 0.8 : 0.5), q: 2, attack: 0.001 }); n.struck(t + d, 2350 + i * 420, [[1, 1, 0.07], [1.51, 0.6, 0.05]], { vol: vol * 0.08 }); }); n.struck(t + 0.05, f, [[1, 1, big ? 0.35 : 0.22]], { vol: vol * 0.24 }); } }
  };
  let gemKind = 'wood';
  // A streak climbs six notes, then rolls up and down near the top so it never gets shrill. At 10 a second note joins in, at 25 an echo, at 50 a shimmer.
  const gem = (t, { streak }, pink) => {
    run = streak ?? (t - lastGem < 2.5 ? run + 1 : 1); lastGem = t;
    const kind = GEMS[gemKind], at = run - 1, soft = run >= 25 ? 0.75 : run >= 10 ? 0.85 : 1, k = at < 6 ? at : 5 - [1, 2, 3, 2, 1, 0][at % 6], hit = (d, k, vol, big) => kind.hit(t + d, freq(chordNote(t, kind.from, k)) * (0.997 + Math.random() * 0.006), vol * soft * (0.92 + Math.random() * 0.08), big);
    if (pink) { hit(0, k, 0.8); hit(0.085, k + 2, 1.1, true); } else hit(0, k, 1);
    if (run >= 10) hit(0.012, Math.max(0, k - 2) + (k < 2 ? 2 : 0), 0.45);
    if (run >= 25) hit(pink ? 0.22 : 0.13, k + 1, 0.3);
    if (run >= 50) n.hiss(t + 0.03, 0.22, 6000, 8500, { vol: 0.035, attack: 0.04 });
  };
  const level = (node, v, t, slow = 0.05) => node.gain.setTargetAtTime(v, t, slow);

  // Pieces to build sounds from. Each takes a start time t and cleans up after itself.
  const n = {
    get ac() { return ac; },
    // A tone that slides through frequencies: slide: [[seconds, Hz], ...]
    tone: (t, slide, { type = 'sine', vol = 0.3, secs, attack = 0.005, low, wobble, to = effects } = {}) => {
      const o = ac.createOscillator(), g = ac.createGain(), len = secs || slide.at(-1)[0] || 0.2; o.type = type; o.frequency.setValueAtTime(slide[0][1], t); for (const [at, f] of slide.slice(1)) o.frequency.exponentialRampToValueAtTime(Math.max(1, f), t + at);
      if (wobble) { const w = ac.createOscillator(), d = ac.createGain(); w.frequency.value = wobble[0]; d.gain.value = wobble[1]; w.connect(d).connect(o.frequency); w.start(t); w.stop(t + len + 0.05); }
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setValueAtTime(vol, t + Math.max(attack, len * 0.5)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      let last = o; if (low) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; f.Q.value = 3; o.connect(f); last = f; } last.connect(g).connect(to); o.start(t); o.stop(t + len + 0.05);
    },
    // Hiss through a filter that sweeps from one frequency to another
    hiss: (t, secs, from, end = from, { vol = 0.3, type = 'bandpass', q = 1, attack = 0.005, to = effects } = {}) => {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuffer; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(end, t + secs);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + secs); s.connect(f).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + secs + 0.05);
    },
    // Something struck: loud at once, then ringing away. parts: [[times the pitch, how loud, how long], ...], like the overtones of a bell or a wooden bar
    struck: (t, f, parts, { vol = 0.2, attack = 0.003, to = effects } = {}) => {
      for (const [k, loud, secs] of parts) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * loud, t + attack); g.gain.setTargetAtTime(0, t + attack, secs / 5); o.connect(g).connect(to); o.start(t); o.stop(t + attack + secs * 1.4); }
    },
    // A throat: a buzz (or, with breath, a rasp) shaped by a mouth, which is what makes a cow a cow and not a synthesizer.
    // slide: [[seconds, Hz], ...] for the pitch. mouth: [[Hz or [Hz, Hz, ...] as it opens and shuts, how loud, how narrow], ...]. rough: [times a second, 0 to 1], a growl or a bleat
    voice: (t, slide, mouth, { vol = 0.3, attack = 0.02, breath = 0.1, rough, shaky = 0.007, to = effects } = {}) => {
      const len = slide.at(-1)[0], end = t + len + 0.06, o = ac.createOscillator(), air = ac.createBufferSource(), puff = ac.createGain(), throat = ac.createGain(), g = ac.createGain(), wander = ac.createBufferSource(), slow = ac.createBiquadFilter(), by = ac.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(slide[0][1], t); for (const [at, f] of slide.slice(1)) o.frequency.exponentialRampToValueAtTime(f, t + at); air.buffer = wander.buffer = noiseBuffer; air.loop = wander.loop = true; puff.gain.value = breath;
      slow.type = 'lowpass'; slow.frequency.value = 25; by.gain.value = slide[0][1] * shaky * 50; wander.connect(slow).connect(by).connect(o.frequency);   // no animal holds a note perfectly
      if (rough) { const w = ac.createOscillator(), d = ac.createGain(); w.frequency.value = rough[0]; d.gain.value = rough[1] / 2; throat.gain.value = 1 - rough[1] / 2; w.connect(d).connect(throat.gain); w.start(t); w.stop(end); }
      o.connect(throat); air.connect(puff).connect(throat); for (const [f, loud, q = 5] of mouth) { const b = ac.createBiquadFilter(), k = ac.createGain(), list = [].concat(f); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(list[0], t); list.slice(1).forEach((x, i) => b.frequency.linearRampToValueAtTime(x, t + len * (i + 1) / (list.length - 1))); k.gain.value = loud; throat.connect(b).connect(k).connect(g); }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setValueAtTime(vol, t + Math.max(attack, len * 0.65)); g.gain.linearRampToValueAtTime(0, t + len); g.connect(to); for (const x of [o, air, wander]) { x.start(t, ...(x === o ? [] : [Math.random()])); x.stop(end); }
    },
    // Water thrown up and falling back
    splash: (t, big = 1) => { n.hiss(t, 0.8 * big, 2200, 320, { vol: 0.42, attack: 0.015 }); n.hiss(t + 0.03, 0.5 * big, 800, 260, { vol: 0.4, attack: 0.02 }); n.hiss(t + 0.25 * big, 0.7 * big, 1500, 600, { vol: 0.2, attack: 0.12 }); [0.42, 0.6].forEach((d, i) => n.tone(t + d * big, [[0, 260 + i * 70], [0.09, 560 + i * 90]], { vol: 0.09 })); },
    // Two hard things meeting: jaws, rocks, a drum skin. The lower the pitch, the bigger they are.
    knock: (t, f, vol = 0.4) => { n.hiss(t, 0.03, f * 3, f * 1.5, { vol, attack: 0.001 }); n.struck(t, f, [[1, 1, 0.13], [1.72, 0.6, 0.09], [2.86, 0.35, 0.05]], { vol: vol * 0.7, attack: 0.002 }); },
    pluck: (t, note, vol = 0.3, to = effects, kind = 'banjo') => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = string(note, kind); g.gain.value = vol; s.connect(g).connect(to); s.start(t); }
  };
  // A plucked string, worked out once per note: a burst of noise going round a loop that gets duller each time
  const strings = {}, string = (note, kind) => strings[kind + note] ||= (() => {
    const rate = ac.sampleRate, f = freq(note), N = Math.max(2, Math.round(rate / f)), soft = { banjo: [0.992, 0.75, 0.9], guitar: [0.997, 0.5, 1.6], oud: [0.994, 0.42, 1.2] }[kind] || [0.994, 0.5, 1.2], len = Math.floor(rate * soft[2]), b = ac.createBuffer(1, len, rate), d = b.getChannelData(0), ring = new Float32Array(N); let k = 0;
    for (let i = 0; i < N; i++) ring[i] = Math.random() * 2 - 1; if (kind !== 'banjo') for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) ring[i] = (ring[i] + ring[(i + 1) % N]) / 2;
    for (let i = 0; i < len; i++) { const a = ring[k], c = ring[(k + 1) % N]; d[i] = a * Math.min(1, (len - i) / 2000); ring[k] = (a * soft[1] + c * (1 - soft[1])) * soft[0]; k = (k + 1) % N; }
    return b;
  })();

  Object.assign(library, {
    // Diamonds are played from the chord the music is on, so they always fit the tune. See GEMS.
    gem: (n, t, o = {}) => gem(t, o, false),
    wingGem: (n, t, o = {}) => gem(t, o, true),
    streak: (n, t, { streak = 10 } = {}) => [0, 1, 2, 3, ...(streak >= 50 ? [4, 5] : [])].forEach((k, i) => n.pluck(t + 0.1 + i * 0.055, chordNote(t, 60, k), 0.3, effects, 'guitar')),
    'streak lost': (n, t) => [2, 0].forEach((k, i) => n.struck(t + i * 0.13, freq(chordNote(t, 64, k)), [[1, 1, 0.3], [2, 0.3, 0.12]], { vol: 0.17, attack: 0.012 })),
    ring: (n, t) => { n.hiss(t, 0.45, 500, 3200, { vol: 0.22, attack: 0.15 }); n.tone(t, [[0, 520], [0.35, 1040]], { vol: 0.08 }); },
    hop: (n, t) => n.tone(t, [[0, 190], [0.1, 420], [0.18, 300], [0.42, 760]], { type: 'triangle', vol: 0.2, wobble: [26, 60] }),
    dive: (n, t) => n.tone(t, [[0, 900], [0.6, 240]], { vol: 0.13, wobble: [7, 14] }),
    clear: (n, t) => [67, 71, 74, 79].forEach((m, i) => n.pluck(t + i * 0.06, m, 0.3)),
    bonk: (n, t, { hard = 1 } = {}) => { n.tone(t, [[0, 420 * hard + 120], [0.09, 90], [0.22, 60]], { vol: 0.5 * hard + 0.1 }); n.hiss(t, 0.12, 1800, 300, { vol: 0.4 * hard }); n.tone(t + 0.02, [[0, 640], [0.3, 610]], { type: 'square', vol: 0.05 * hard, low: 1800 }); if (hard === 1) n.tone(t + 0.12, [[0, 1500], [0.75, 260]], { vol: 0.12, wobble: [8, 26] }); },
    sploosh: (n, t) => { n.hiss(t, 0.9, 2400, 260, { vol: 0.55 }); n.hiss(t + 0.05, 0.5, 700, 120, { vol: 0.5 }); [0.5, 0.68, 0.8, 1.02].forEach((d, i) => n.tone(t + d, [[0, 240 + i * 60], [0.09, 560 + i * 90]], { vol: 0.12 })); },
    sad: (n, t) => [[62, 0], [61, 0.32], [60, 0.64], [59, 0.96]].forEach(([m, d], i) => n.tone(t + d, [[0, freq(m)], [i < 3 ? 0.28 : 0.9, freq(m) * (i < 3 ? 0.985 : 0.93)]], { type: 'sawtooth', vol: 0.13, low: 900, attack: 0.03, wobble: i < 3 ? null : [6, 9] })),
    fanfare: (n, t) => { [[67, 0], [67, 0.12], [67, 0.24], [72, 0.38], [76, 0.38], [79, 0.38], [84, 0.75]].forEach(([m, d]) => n.tone(t + d, [[0, freq(m)], [d > 0.3 ? 0.7 : 0.11, freq(m)]], { type: 'sawtooth', vol: 0.085, low: 2600, attack: 0.012 })); for (let i = 0; i < 22; i++) n.hiss(t + 0.4 + Math.random() * 1.6, 0.05, 1500 + Math.random() * 900, 1200, { vol: 0.1 }); },
    unlock: (n, t) => [72, 76, 79, 84, 88].forEach((m, i) => n.tone(t + i * 0.07, [[0, freq(m)], [0.25, freq(m)]], { type: 'triangle', vol: 0.12 })),
    honk: (n, t, { many } = {}) => { for (let i = 0; i < (many ? 5 : 2); i++) { const d = i * 0.19 + Math.random() * 0.05, f = 1 + Math.random() * 0.25; n.voice(t + d, [[0, 330 * f], [0.05, 510 * f], [0.17, 430 * f]], [[1050, 1, 4], [1900, 0.6], [3200, 0.4, 6]], { vol: 0.4, breath: 0.15, attack: 0.012 }); } },
    gator: (n, t, { snap } = {}) => {   // the leap out of the water with a hiss, and the jaws on their own
      if (snap) { [0, 0.05, 0.09, 0.15].forEach((d, i) => n.hiss(t + d, 0.05, 1900 - i * 300, 900, { vol: 0.6, q: 1.5, attack: 0.002 })); n.tone(t + 0.02, [[0, 300], [0.12, 160]], { type: 'square', vol: 0.1, low: 1200 }); return; }
      n.splash(t); n.hiss(t + 0.15, 1.1, 1500, 2100, { vol: 0.32, q: 0.8, attack: 0.3 }); n.hiss(t + 0.15, 1.1, 700, 900, { vol: 0.2, q: 1, attack: 0.3 });
    },
    moo: (n, t) => n.voice(t, [[0, 145], [0.2, 182], [0.85, 168], [1.35, 118]], [[[280, 620, 680, 480], 1, 4], [[750, 1100, 1150, 900], 0.7], [2500, 0.35, 6]], { vol: 0.72, attack: 0.12, breath: 0.06 }),
    deer: (n, t) => { n.hiss(t, 0.2, 2600, 1200, { vol: 0.6, q: 1.2, attack: 0.012 }); n.hiss(t + 0.24, 0.13, 2200, 1300, { vol: 0.3, q: 1.2, attack: 0.02 }); },
    tweet: (n, t) => { for (let i = 0; i < 9; i++) { const f = 2600 + Math.random() * 1500; n.tone(t + i * 0.055 + Math.random() * 0.03, [[0, f], [0.05, f * 1.35]], { vol: 0.06 }); } },
    horn: (n, t) => [0, 0.55].forEach((d, i) => [146, 185].forEach(f => n.tone(t + d, [[0, f * 0.98], [0.06, f], [i ? 0.8 : 0.35, f]], { type: 'sawtooth', vol: 0.12, low: 1500, attack: 0.04 }))),
    hello: (n, t) => [0, 0.16].forEach((d, i) => n.tone(t + d, [[0, i ? 480 : 560], [0.12, i ? 470 : 550]], { type: 'square', vol: 0.06, low: 1700 })),
    monster: (n, t) => {   // breathing through a snorkel
      n.voice(t, [[0, 72], [0.7, 128], [1.6, 74]], [[[340, 640, 360], 1, 3], [[850, 1200, 850], 0.8, 4], [2400, 0.4]], { vol: 0.9, attack: 0.25, breath: 0.5, rough: [21, 0.6] });
      for (let i = 0; i < 9; i++) { const f = 300 + Math.random() * 300; n.tone(t + 0.9 + i * 0.09 + Math.random() * 0.04, [[0, f], [0.07, f * 1.9]], { vol: 0.09 }); }
    },
    whomp: (n, t) => { n.hiss(t, 0.3, 700, 160, { vol: 0.5 }); [0.12, 0.22, 0.31].forEach(d => n.hiss(t + d, 0.08, 1400, 600, { vol: 0.25 })); },
    // The wing about to stall: cloth flapping faster and harder over about a second, with the lines creaking
    shudder: (n, t) => { let d = 0; for (let i = 0; i < 11; i++) { n.hiss(t + d, 0.07, 1500 + i % 2 * 600, 700, { vol: 0.16 + i * 0.025 }); d += 0.13 - i * 0.007; } [0.1, 0.5].forEach((at, i) => n.voice(t + at, [[0, 210 + i * 40], [0.3, 290 + i * 60]], [[900, 1, 6], [1900, 0.6, 7]], { vol: 0.25, rough: [31, 0.8], breath: 0.05, attack: 0.05 })); },
    fire: (n, t) => { n.hiss(t, 1.1, 500, 1200, { vol: 0.5, q: 0.6, attack: 0.08 }); for (let i = 0; i < 14; i++) n.hiss(t + 0.1 + Math.random() * 0.95, 0.015, 2200 + Math.random() * 2500, 1800, { vol: 0.35, attack: 0.001 }); },
    reserve: (n, t) => { n.hiss(t, 0.16, 900, 3400, { vol: 0.4 }); n.hiss(t + 0.15, 0.32, 900, 420, { vol: 0.8, attack: 0.02 }); n.tone(t + 0.15, [[0, 420], [0.18, 150]], { type: 'triangle', vol: 0.4 }); for (let i = 0; i < 8; i++) n.hiss(t + 0.5 + i * 0.1, 0.08, 1300, 800, { vol: 0.22 - i * 0.022 }); },
    hose: (n, t, { saved } = {}) => { n.hiss(t, 0.7, 2600, 900, { vol: 0.4, attack: 0.03 }); if (saved) n.hiss(t + 0.15, 1.6, 6500, 2600, { vol: 0.32, attack: 0.1 }); },
    cough: (n, t) => [0, 0.24, 0.42, 0.75, 1.15].forEach((d, i) => { n.hiss(t + d, 0.1, 1100, 420, { vol: 0.45 }); n.tone(t + d, [[0, 190 - i * 14], [0.1, 85]], { type: 'square', vol: 0.12, low: 1500 }); }),
    'engine back': (n, t) => { [0, 0.12, 0.22].forEach(d => { n.hiss(t + d, 0.07, 1000, 450, { vol: 0.35 }); n.tone(t + d, [[0, 170], [0.07, 90]], { type: 'square', vol: 0.09, low: 1500 }); }); n.tone(t + 0.28, [[0, 85], [0.5, 230], [0.8, 190]], { type: 'sawtooth', vol: 0.17, low: 1500 }); },
    closecall: (n, t, { chain = 1 } = {}) => { n.hiss(t, 0.28, 700, 3200, { vol: 0.3, attack: 0.05 }); n.tone(t + 0.08, [[0, freq(74 + Math.min(chain, 7) * 2)], [0.16, freq(74 + Math.min(chain, 7) * 2)]], { type: 'triangle', vol: 0.13 }); },
    neighbor: (n, t, { nice } = {}) => { if (nice) [76, 79, 84].forEach((m, i) => n.struck(t + i * 0.08, freq(m), [[1, 1, 0.5], [2, 0.3, 0.3]], { vol: 0.16 })); else [[0, 230], [0.15, 190], [0.33, 270], [0.47, 210], [0.62, 300]].forEach(([d, f], i) => n.voice(t + d, [[0, f * 0.9], [0.05, f * 1.15], [i === 4 ? 0.34 : 0.13, f * 0.8]], i % 2 ? [[[480, 420], 1], [[1900, 1600], 0.6, 6], [2600, 0.35, 6]] : [[[500, 780], 1], [1250, 0.7, 6], [2500, 0.35, 6]], { vol: 0.7, breath: 0.12, rough: [44, 0.35] })); },
    wingtip: (n, t) => [81, 85, 88].forEach((m, i) => n.tone(t + i * 0.07, [[0, freq(m)], [0.22, freq(m)]], { type: 'triangle', vol: 0.14 })),
    engine: (n, t) => n.tone(t, [[0, 90], [0.4, 210], [0.9, 260], [1.4, 120]], { type: 'sawtooth', vol: 0.16, low: 1100, wobble: [38, 24], attack: 0.1 }),
    splash: (n, t) => { n.hiss(t, 1.8, 1100, 420, { vol: 0.45, q: 0.5, attack: 0.09 }); n.hiss(t + 0.15, 1.7, 2300, 1100, { vol: 0.16, q: 0.5, attack: 0.25 }); },
    thunder: (n, t, { long } = {}) => { const roll = long ? 9 : 6; if (!long) n.hiss(t, 0.3, 2600, 700, { vol: 0.45, q: 0.6 }); for (let i = 0; i < roll; i++) n.hiss(t + 0.1 + i * 0.27 + Math.random() * 0.15, 0.7, 620 - i * 30, 260, { vol: 0.5 * (1 - i / (roll + 2)), q: 0.7, attack: 0.05 }); n.hiss(t, long ? 3.6 : 2.6, 220, 80, { vol: 0.5, type: 'lowpass', attack: long ? 0.8 : 0.05 }); },
    tap: (n, t) => n.tone(t, [[0, 700], [0.05, 480]], { type: 'triangle', vol: 0.12 })
  });
  const play = (name, o) => { if (globalThis.Sound?.heard?.(name, o)) return; if (!ac || !on || ac.state !== 'running' || !library[name]) return; try { library[name](n, ac.currentTime + 0.005, o || {}); } catch (err) { console.error(err); } };

  // Music, scheduled a little ahead. chords: one per bar. lead: 16 steps a bar, "-" holds, bars split by "|".
  let step = 0, when = 0, mood = 0;
  const TRIAD = c => { const minor = /m$/.test(c), root = A[c.replace('m', '').toLowerCase()]; return [root, root + (minor ? 3 : 4), root + 7]; };
  const compose = m => { const lead = (m.lead || '').split('|').map(b => b.trim().split(/\s+/)); return { bpm: 120, bass: 'triangle', pluck: 'banjo', voice: 'square', roll: [0, 2, 3, 1, 2, 3, 0, 2], drums: true, ...m, bars: m.chords.trim().split(/\s+/).map(TRIAD), lead }; };
  const beat = upTo => {   // upTo: only when a clip's sound is made in one go
    if (!song || !ac || !upTo && ac.state !== 'running') return; const sixteenth = 60 / song.bpm / 4; if (when < ac.currentTime) when = ac.currentTime + 0.05;
    while (when < (upTo || ac.currentTime + 0.25)) {
      const bar = Math.floor(step / 16) % song.bars.length, k = step % 16, chord = song.bars[bar], swing = k % 2 ? sixteenth * 0.14 : 0, t = when + swing, pass = Math.floor(step / 16 / song.bars.length);
      if (k % 2 === 0) { const i = song.roll[(k / 2) % song.roll.length], note = 55 + ((chord[i % 3] - 7 + 12) % 12) + (i > 2 ? 12 : 0); n.pluck(t, note, k % 8 ? 0.13 : 0.2, music, song.pluck); }
      if (k === 0 || k === 8) n.tone(t, [[0, freq(36 + (k ? chord[2] % 12 : chord[0]))], [0.26, freq(36 + (k ? chord[2] % 12 : chord[0]))]], { type: song.bass, vol: 0.32, to: music });
      if (song.drums) { if (k === 4 || k === 12) n.hiss(t, 0.09, 2100, 1400, { vol: 0.13, to: music }); if (k % 4 === 2) n.hiss(t, 0.03, 7500, 7500, { vol: 0.05, to: music }); if (k === 0) n.tone(t, [[0, 120], [0.09, 45]], { vol: 0.35, to: music }); }
      // The tune rests every other time around, so it doesn't wear out
      const notes = song.lead[bar % (song.lead.length || 1)], name = notes?.[k]; if (name && name !== '-' && bar < 8 + (pass % 2 ? 8 : 0) && !(pass % 3 === 2)) { let len = 1; while (notes[k + len] === '-') len++; const f = freq(midi(name) + (song.up || 0)); n.tone(t, [[0, f * 0.97], [0.03, f], [Math.min(len, 6) * sixteenth, f]], { type: song.voice, vol: 0.05, low: 2400, attack: 0.02, wobble: len > 2 ? [5.5, f * 0.008] : null, to: music }); }
      step++; when += sixteenth;
    }
  };

  // The motor, the wind and dragging feet never stop, they only get louder and softer
  const engines = () => {
    const make = (node, f) => { const g = ac.createGain(); g.gain.value = 0; (f ? node.connect(f) : node).connect(g).connect(effects); node.start(); return g; }, osc = (type, f) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; return o; }, hiss = () => { const s = ac.createBufferSource(); s.buffer = noiseBuffer; s.loop = true; return s; }, filter = (type, f, q = 1) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const a = osc('sawtooth', 70), b = osc('square', 35), tone = filter('lowpass', 500, 2), windF = filter('bandpass', 500, 0.7), bus = ac.createGain(), putt = osc('sine', 18), depth = ac.createGain(); bus.gain.value = 0; a.connect(tone); b.connect(tone); tone.connect(bus).connect(effects); depth.gain.value = 0; putt.connect(depth).connect(bus.gain); a.start(); b.start(); putt.start();
    live = { a, b, tone, bus, putt, depth, windF, wind: make(hiss(), windF), feet: make(hiss(), filter('highpass', 1700)) };
  };
  // The sound for a clip, worked out all at once instead of played: cues are { t, name, o }, and flow says how the motor and the wind go.
  // It borrows everything above for a moment, with a different place to send it.
  const film = ({ secs, cues, flow, hz, music: until }) => {
    const Kind = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext, mine = [ac, out, music, effects, noiseBuffer, live, step, when, run, lastGem, song], C = new Kind(1, Math.ceil(secs * hz), hz);
    try {
      ac = C; out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.connect(ac.destination); effects = ac.createGain(); effects.gain.value = 0.8; effects.connect(out); music = ac.createGain(); music.gain.value = 0.34; music.connect(out); tune();
      noiseBuffer = ac.createBuffer(1, hz * 2, hz); const d = noiseBuffer.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; engines(); step = 0; when = 0.02;
      for (const { t, power, speed, bank, on, quiet, rate } of flow) {
        const hz = (46 + power * 62) * (globalThis.sendIt?.truth?.motor?.pitch || 1) * (0.5 + rate / 2); for (const [o, k] of [[live.a, 1], [live.b, 0.5]]) o.frequency.setTargetAtTime(hz * k, t, 0.08); live.putt.frequency.setTargetAtTime((14 + power * 22) * (0.4 + rate * 0.6), t, 0.08);
        live.tone.frequency.setTargetAtTime(260 + power * 1100, t, 0.1); level(live.bus, on && !quiet ? 0.035 + power * 0.085 : 0, t, 0.06); level(live.depth, on && !quiet ? 0.02 + power * 0.03 : 0, t, 0.06); live.windF.frequency.setTargetAtTime((280 + speed * 42) * (0.5 + rate / 2), t, 0.1); level(live.wind, on ? Math.min(0.2, Math.max(0, speed - 5) * 0.012 + Math.abs(bank) * 0.04) : 0, t, 0.1);
      }
      beat(until); music.gain.setValueAtTime(0.34, Math.max(0, until - 0.04)); music.gain.linearRampToValueAtTime(0, until); for (const { t, name, o } of cues) if (library[name]) try { library[name](n, t + 0.005, o || {}); } catch (err) { console.error(err); }
      return C.startRendering();
    } finally { [ac, out, music, effects, noiseBuffer, live, step, when, run, lastGem, song] = mine; }
  };
  let flapped = 0, pulled = 0, letGo = 0, hushed = false;
  const follow = () => {
    requestAnimationFrame(follow); if (!ac || ac.state !== 'running' || !live) return; const g = globalThis.sendIt, s = g?.state, t = ac.currentTime, flying = s && g.mode === 'fly' && !s.crashed;
    const quit = flying && s.out && (s.out.act === 'glide' || s.out.act === 'down'), power = flying ? s.throttle : 0, pitch = s?.motor?.pitch || 1, hz = (46 + power * 62) * pitch; for (const [o, k] of [[live.a, 1], [live.b, 0.5]]) o.frequency.setTargetAtTime(hz * k, t, 0.12); live.putt.frequency.setTargetAtTime(14 + power * 22, t, 0.1);
    live.tone.frequency.setTargetAtTime(260 + power * 1100, t, 0.1); level(live.bus, flying && !quit ? 0.035 + power * 0.085 : 0, t, 0.12); level(live.depth, flying ? 0.02 + power * 0.03 : 0, t, 0.12);
    const v = flying ? s.speed : 0; live.windF.frequency.setTargetAtTime(280 + v * 42, t, 0.2); level(live.wind, flying && !s.ground ? Math.min(0.2, Math.max(0, v - 5) * 0.012 + Math.abs(s.bank) * 0.04) : 0, t, 0.2);
    const me = flying && Flight.pilot(s), wet = me && !s.ground && g.course.wet(me.x, me.z) && me.y - Flight.FEET < 0.7; level(live.feet, wet ? 0.13 : 0, t, 0.05);
    // Boing on the way up, whistle on the way down
    const both = flying && !s.ground ? Math.min(s.left, s.right) : 0; if (both > 0.6 && !pulled) { pulled = t; if (t - letGo > 0.6) play('hop'); } else if (pulled && both < 0.3) { letGo = t; if (flying && t - pulled < 2.5) play('dive'); pulled = 0; }
    const fold = flying ? Math.max(s.foldL, s.foldR) : 0; if (fold > 0.2 && t > flapped) { flapped = t + 0.09; n.hiss(t, 0.06, 900, 500, { vol: 0.18 }); }
  };

  // An iPhone with its silent switch on mutes sound made in code, but not sound from an <audio> tag. While one plays, all of
  // it comes through, so this loops half a second of nothing. audioSession does the same, but not inside another page's frame.
  // It stops whenever the game is quiet, which also keeps it off the lock screen.
  const APPLE = typeof navigator !== 'undefined' && (/iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); let hush = null;
  const loud = go => {
    if (!APPLE) return; if (!go) return hush?.pause();
    if (!hush) {
      const rate = 44100, size = rate, v = new DataView(new ArrayBuffer(44 + size)), put = (at, text) => [...text].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
      put(0, 'RIFF'); v.setUint32(4, 36 + size, true); put(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); put(36, 'data'); v.setUint32(40, size, true);
      hush = new Audio(URL.createObjectURL(new Blob([v], { type: 'audio/wav' }))); hush.loop = true; hush.disableRemotePlayback = true; hush.setAttribute('playsinline', ''); hush.setAttribute('x-webkit-airplay', 'deny');
    }
    if (hush.paused) hush.play().catch(() => {});   // refused until a real tap; the next touch tries again
  };

  // Phones only allow sound after a touch, so everything wakes up on the first one
  const wake = () => {
    if (!on) return; if (!ac) {
      const Kind = globalThis.AudioContext || globalThis.webkitAudioContext; if (!Kind) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}   // see `hush` below
      ac = new Kind(); out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.connect(ac.destination); effects = ac.createGain(); effects.gain.value = 0.8; effects.connect(out); music = ac.createGain(); music.gain.value = 0; music.connect(out);
      noiseBuffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuffer.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      engines(); setInterval(beat, 80); tune(); mix();
    }
    if (state !== 'pause' && !document.hidden) { loud(true); if (ac.state !== 'running') ac.resume(); }
  };
  const tune = () => { const l = globalThis.LEVELS?.[globalThis.sendIt?.course?.id], m = l?.music || globalThis.LEVELS?.river?.music; if (m && song?.from !== m) { song = { ...compose(m), from: m }; step = 0; } };
  const mix = () => { if (ac) level(music, hushed ? 0 : { menu: 0.3, fly: 0.36, crash: 0.0001, result: 0.2, finish: 0.3 }[state] ?? 0.3, ac.currentTime, state === 'crash' ? 0.03 : 0.5); };
  const enter = s => { state = s; mix(); if (ac && on) { if (s === 'pause') { ac.suspend(); loud(false); } else if (!document.hidden) { loud(true); ac.resume(); } } };

  const label = () => { for (const b of document.querySelectorAll('[data-sound]')) { b.textContent = 'Sound: ' + (on ? 'on' : 'off'); b.setAttribute('aria-pressed', on); b.hidden = false; } };
  const set = v => { on = v; try { localStorage.setItem('sendit-sound', JSON.stringify(on)); } catch {} label(); if (on) wake(); else { ac?.suspend(); loud(false); } };
  if (typeof document !== 'undefined') {
    for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) document.addEventListener(e, wake, { capture: true, passive: true });
    document.addEventListener('click', e => { if (e.target.closest?.('[data-sound]')) { set(!on); if (on) ac?.resume().then(() => play('unlock')); } else if (e.target.closest?.('button')) play('tap'); });
    document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { ac.suspend(); loud(false); } else if (on && state !== 'pause') { loud(true); ac.resume(); } });
    // Until the menu has its own button, add one to it and to the pause panel
    for (const box of ['#paused .row', '#start .row:last-child']) { const row = document.querySelector(box); if (row && !row.closest('.sheet').querySelector('[data-sound]')) { const b = document.createElement('button'); b.dataset.sound = ''; row.append(b); } } label(); requestAnimationFrame(follow);
  }
  News.on('start', () => { tune(); enter('fly'); }); News.on('menu', () => { tune(); enter('menu'); }); News.on('pause', () => enter('pause')); News.on('resume', () => enter('fly'));
  News.on('crash', () => { enter('crash'); }); News.on('result', r => { enter('result'); if (!r.finished) play('sad'); }); News.on('landing', ({ how }) => { if (how === 'butter') play('unlock'); }); News.on('finish', () => { enter('finish'); play('fanfare'); });
  News.on('gem', o => play(o.wing ? 'wingGem' : 'gem', o)); News.on('start', () => { run = 0; }); News.on('clear', () => play('clear')); News.on('flight', ({ event }) => { const s = { takeoff: 'ring', stall: 'whomp', shudder: 'shudder', collapse: 'whomp', barrel: 'ring', reopened: 'ring', landed: 'clear', butter: 'clear', thump: 'bonk' }[event]; if (s) play(s, { hard: 0.4 }); });
  for (const name of ['streak', 'streak lost', 'ring', 'bonk', 'sploosh', 'honk', 'gator', 'moo', 'deer', 'tweet', 'horn', 'hello', 'splash', 'monster', 'fire', 'reserve', 'hose', 'wingtip', 'cough', 'engine back', 'closecall', 'neighbor', 'engine', 'unlock']) News.on(name, o => play(name, o));
  return { play, film, set quiet(v) { hushed = v; mix(); }, add: (name, f) => { library[name] = f; }, set, get on() { return on; }, get ac() { return ac; }, library, n, freq, gems: Object.keys(GEMS), get gem() { return gemKind; }, set gem(k) { if (GEMS[k]) gemKind = k; } };
})();
