// The eight pilots. To add one, add an entry to CAST.
// name, line (menu), skin, crash and win (what they say afterwards), burst (colors that fly off in a crash), pops ('hat' or
// 'head': what leaves in a crash), and how they look twice: face(mood) is flat, on a 120 x 120 card with the face centered at
// 60, 68. outfit: colors they always wear, whatever the player picks. cap: their own headgear in place of the helmet, flat; shell(h)
// the same in 3D. head(h) is solid, as parts for join(), with the head a ball of radius 0.3 facing -z.
globalThis.Avatar = (() => {
  const INK = '#22304a', WHITE = '#fffaec', mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  const P = (d, fill = 'none', w = 3, more = '') => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${more}/>`;
  const O = (x, y, r, fill, w = 3, ry = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry}" fill="${fill}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}/>`;
  // Eyes and mouths everyone can share. Moods: calm, crash, win.
  const eyes = (mood, r = 7.5) => [47, 73].map((x, i) => mood === 'win' ? P(`M${x - 7} 67q7 -11 14 0`, 'none', 4) : mood === 'crash' ? (i ? P(`M${x - 6} 59l12 11m0 -11l-12 11`, 'none', 4.5) : O(x, 64, 10, WHITE) + O(x + 2, 66, 2.6, INK, 0)) : O(x, 64, r, WHITE, 2.6, r * 1.15) + O(x + (i ? -1.5 : 1.5), 65, 3.6, INK, 0) + O(x + (i ? -2.7 : 0.3), 63, 1.2, '#fff', 0)).join('');
  const mouth = (mood, y = 84) => mood === 'win' ? P(`M46 ${y - 3}h28q-2 15 -14 15t-14 -15z`, '#8c2f35') + P(`M49 ${y - 2}h22v4h-22z`, '#fff', 0) : mood === 'crash' ? P(`M47 ${y + 5}q4 -8 8 -1t9 -2t9 1`, 'none', 4) : P(`M50 ${y}q10 8 20 -1`, 'none', 3.5);
  const round = mood => [46, 74].map(x => O(x, 64, 13, mood === 'crash' && x > 60 ? '#fffaec' : '#fffaecaa')).join('') + P('M59 62h2', 'none', 4) + (mood === 'crash' ? P('M66 56l7 8l-4 3l9 9', 'none', 2) : '');

  const CAST = {
    gus: {
      name: 'Gus', line: 'Thirty years of flying. Has never once checked the weather.', skin: '#f0bd98', burst: ['#f3f0e6', '#cfd3d6'], pops: 'hat',
      crash: ['I meant to do that.', 'That\'s how we landed in \'94.', 'Any landing you can grumble about is a good one.', 'The ground moved.'], win: ['Textbook. I wrote the textbook.', 'And I didn\'t even spill my coffee.'],
      face: m => eyes(m, 6.5) + P(m === 'crash' ? 'M36 50l16 4M84 47l-16 7' : 'M36 54q8 -7 17 -1M84 54q-8 -7 -17 -1', 'none', 6) + mouth(m, 89) + O(60, 74, 6.5, '#e59f7c') + P(m === 'crash' ? 'M60 79q-14 -5 -27 -6q5 15 27 14q22 1 27 -14q-13 1 -27 6z' : 'M60 78q-12 -5 -20 2q-6 6 -11 3q4 12 18 10q9 -1 13 -6q4 5 13 6q14 2 18 -10q-5 3 -11 -3q-8 -7 -20 -2z', '#f3f0e6'),
      head: h => [h.ball(0.055, '#e59f7c', 0, -0.1, 0.02), ...h.pair(d => [h.pill(0.045, 0.1, '#f3f0e6', d * 0.22, -0.3, 0.02, d * 1.25), h.pill(0.03, 0.06, '#f3f0e6', d * 0.5, -0.38, 0.0, d * 0.75), h.pill(0.022, 0.08, '#f3f0e6', d * 0.36, 0.3, 0.015, d * 1.4)])]
    },
    dot: {
      name: 'Dot', line: 'Told her bridge club she\'d be right back. That was March.', skin: '#c98f68', burst: ['#f4eef4', '#ee7fa4'], pops: 'hat',
      crash: ['Oh, I\'ve had worse on the bus.', 'Don\'t tell my grandkids.', 'My hip did what? Lovely.', 'Somebody fetch my handbag.'], win: ['Now that was worth missing lunch for.', 'Top that, Margaret.'],
      back: () => [[24, 76], [22, 88], [30, 97], [96, 76], [98, 88], [90, 97]].map(([x, y]) => O(x, y, 10, '#f4eef4')).join(''),
      face: m => [[37, 52], [48, 48], [60, 47], [72, 48], [83, 52]].map(([x, y]) => O(x, y, 7, '#f4eef4', 2.5)).join('') + eyes(m, 6) + round(m) + O(60, 77, 4, '#b57a55', 2.5) + (m === 'calm' ? P('M50 86q5 -4 10 -1q5 -3 10 1q-10 9 -20 0z', '#d9486e', 2.5) : mouth(m, 86)) + O(37, 80, 5, '#ee7fa466', 0) + O(83, 80, 5, '#ee7fa466', 0),
      head: h => [...[-0.75, -0.38, 0, 0.38, 0.75].map(a => h.ball(0.06, '#f4eef4', a, 0.42, 0.02)), ...h.pair(d => [[-0.05, 1.25], [-0.4, 1.2], [-0.65, 1.0], [-0.55, 1.6], [-0.7, 2.1], [-0.7, 2.7]].map(([p, a]) => h.ball(0.085, '#f4eef4', d * a, p, 0.03))), h.ball(0.04, '#b57a55', 0, -0.12, 0.01), h.pill(0.022, 0.07, '#d9486e', 0, -0.42, 0.005, Math.PI / 2), ...h.pair(d => [h.ring(0.1, 0.014, d * 0.36, 0.05, 0.07)])]
    },
    kyle: {
      name: 'Kyle', line: '212 followers. Films everything. Lands about half of it.', skin: '#e8b48c', burst: ['#22304a', '#d9573f', '#fffaec'], pops: 'hat',
      crash: ['Tell me someone got that.', 'Okay, that\'s the thumbnail.', 'Smash that like button. I smashed everything else.', 'Was I recording? Was I RECORDING?'], win: ['Link in bio, legends.', 'One take. Don\'t check.'],
      top: () => P('M50 7h20v15h-20z', '#2b3350') + O(57, 14, 5, '#8fc3d6', 2.5) + O(66, 11, 2, '#ff5a45', 0),
      face: m => P('M33 56q3 -11 14 -12q8 -1 11 5q4 -8 14 -5q12 2 15 12q-7 -5 -13 -5q-6 -1 -10 4q-3 -5 -9 -5q-13 0 -22 6z', '#f0c25a', 2.6) + eyes(m) + P('M57 76q3 3 6 0', 'none', 3) + (m === 'calm' ? P('M50 86q12 5 20 -4', 'none', 3.5) : mouth(m, 86)) + [[44, 91], [50, 95], [58, 97], [66, 96], [73, 92]].map(([x, y]) => O(x, y, 1.1, '#9a6b4c', 0)).join(''),
      hat: h => [h.block(0.15, 0.11, 0.17, '#2b3350', 0, 0.39, -0.03), h.stick(0.042, 0.05, '#8fc3d6', -0.03, 0.39, -0.135), h.dab(0.016, '#ff5a45', 0.045, 0.42, -0.12)],
      head: h => [...[-0.6, -0.32, 0.05, 0.36, 0.64].map((a, i) => h.pill(0.045, 0.07, '#f0c25a', a, 0.38, 0.015, i % 2 ? 1.1 : -1.1)), h.ball(0.04, '#dc9f78', 0, -0.1, 0.01), h.smile(0.09, 0.06, -0.42)]
    },
    tex: {
      name: 'Tex', line: 'Lost the horse in a card game. Won this.', skin: '#8a5a3f', burst: ['#cdbb9d', '#d9573f'], pops: 'hat',
      crash: ['Bucked me clean off.', 'She\'s spirited, that wing.', 'Well, that dog won\'t fly.', 'I\'ve been thrown by better.'], win: ['Eight seconds, my foot.', 'Hat stayed on. That\'s all that counts.'],
      top: () => P('M6 46q8 7 54 7t54 -7q-4 13 -22 14q-32 -6 -64 0q-18 -1 -22 -14z', 'HAT') + P('M32 48q0 -34 14 -36q8 0 14 7q6 -7 14 -7q14 2 14 36q-28 7 -56 0z', 'HAT') + P('M32 42q28 6 56 0v6q-28 7 -56 0z', '#22304a', 2),
      face: m => eyes(m, 6.8) + P(m === 'crash' ? 'M37 54l14 -3M83 50l-14 4' : 'M38 56q7 -4 14 -1M82 56q-7 -4 -14 -1', 'none', 4) + O(60, 76, 5, '#74482f', 2.5) + mouth(m, 86) + (m === 'crash' ? '' : P('M69 86l15 5', 'none', 2.4, 'style="stroke:#e2c45c"')) + P('M36 100q24 10 48 0l-8 15l-8 -5l-8 9l-8 -9l-8 5z', '#d9573f'),
      hat: h => [h.disc(0.54, 0.035, h.helmet, 0, 0.17, 0), h.stick(0.27, 0.26, h.helmet, 0, 0.32, 0, 0), h.disc(0.285, 0.06, INK, 0, 0.215, 0), h.block(0.06, 0.05, 0.4, mix(h.helmet, INK, 0.25), 0, 0.44, 0)],
      head: h => [h.ball(0.05, '#74482f', 0, -0.1, 0.01), h.smile(0.08, 0.05, -0.42), ...h.pair(d => [h.pill(0.018, 0.08, INK, d * 0.36, 0.3, 0.01, d * 1.5)]), h.disc(0.24, 0.1, '#d9573f', 0, -0.29, 0)]
    },
    doc: {
      name: 'Doc', line: 'Did the math. The math said no. Flew anyway.', skin: '#f3cfae', burst: ['#e2703a', '#fffaec', '#8fc3d6'], pops: 'hat',
      crash: ['As I predicted. Loudly. In the air.', 'Gravity: confirmed.', 'My notes say "do not do that again."', 'Within the margin of error. I am the error.'], win: ['Statistically, that was a miracle.', 'Peer reviewed by that duck.'],
      back: () => P('M30 58l-22 -8l12 14l-17 3l15 9l-12 12l20 -2l-3 12l16 -9zM90 58l22 -8l-12 14l17 3l-15 9l12 12l-20 -2l3 12l-16 -9z', '#e2703a'),
      face: m => eyes(m, 6.5) + [33, 64].map(x => `<rect x="${x}" y="53" width="24" height="21" rx="4" fill="#8fc3d644" stroke="${INK}" stroke-width="3.4"/>`).join('') + P('M57 61h7', 'none', 3.4) + P('M59 74l-3 5h7', 'none', 3) + mouth(m, 86) + P('M54 96h12l-6 11z', '#e2703a', 2.6),
      head: h => [...h.pair(d => [0.35, 0.08, -0.2, -0.45].map((p, i) => h.spike(0.075, 0.26, '#e2703a', d * (1.35 + i * 0.12), p))), ...h.pair(d => [h.frame(0.2, 0.17, 0.02, d * 0.36, 0.05, 0.085)]), h.ball(0.042, '#e3b48f', 0, -0.12, 0.01), h.smile(0.07, 0, -0.42), h.spike(0.05, 0.13, '#e2703a', 0, -0.72)]
    },
    nova: {
      name: 'Nova', line: 'Got the motor for her birthday. Asked for a car.', skin: '#b97a52', burst: ['#ee7fa4', '#f2b632', '#8fc3d6'], pops: 'hat',
      crash: ['AGAIN! AGAIN!', 'I felt my braces move.', 'Ten out of ten. No notes.', 'Mom\'s gonna be so mad at the river.'], win: ['Did you SEE that? Did you?', 'Okay, now blindfolded.'],
      back: () => P('M84 40q34 -6 30 34q-2 22 -16 34q6 -22 -6 -34z', '#ee7fa4') + P('M30 66q-10 14 -4 34q8 -2 12 -10z', '#ee7fa4'),
      face: m => P('M32 58q2 -14 18 -14q12 0 20 8q8 4 18 4q-1 -12 -14 -14h-28q-13 2 -14 16z', '#ee7fa4', 2.6) + eyes(m, 8.5) + P('M57 77q3 3 6 0', 'none', 3) + [[38, 77], [43, 80], [77, 80], [82, 77]].map(([x, y]) => O(x, y, 1.4, '#8d5535', 0)).join('') + (m === 'crash' ? mouth(m, 86) : P('M45 83q15 4 30 0q-2 14 -15 14t-15 -14z', '#fff') + P('M49 89q11 3 22 0M53 86v7M60 87v8M67 86v7', 'none', 1.8, 'style="stroke:#7d8aa0"')),
      head: h => [...[-0.7, -0.4, -0.1, 0.2, 0.5].map(a => h.pill(0.045, 0.09, '#ee7fa4', a, 0.4, 0.012, 1.2)), h.loose(0.1, 0.26, '#ee7fa4', 0.05, -0.05, 0.42, 0.9), h.loose(0.08, 0.2, '#ee7fa4', 0.05, -0.28, 0.55, 0.4), h.ball(0.036, '#a5683f', 0, -0.1, 0.01), h.pill(0.03, 0.1, '#ffffff', 0, -0.4, -0.008, Math.PI / 2), h.pill(0.009, 0.12, '#7d8aa0', 0, -0.4, 0.024, Math.PI / 2)]
    },
    gerald: {
      name: 'Gerald', line: 'A goose. Does not need the motor. Likes the noise.', skin: '#f7f3e8', burst: ['#fffdf5', '#fffdf5', '#e6e2d6'], pops: 'hat', plain: true,
      crash: ['HONK.', 'Honk? Honk honk.', '...honk.', 'HONK HONK HONK (legal action).'], win: ['HONK!', 'Honk. (He knew he could.)'],
      face: m => [45, 75].map((x, i) => m === 'win' ? P(`M${x - 6} 62q6 -9 12 0`, 'none', 4) : m === 'crash' ? P(`M${x - 6} 56l12 10m0 -10l-12 10`, 'none', 4.5) : O(x, 61, 5.5, INK, 0) + O(x - 1.6, 59, 1.7, '#fff', 0) + P(i ? 'M82 51l-13 4' : 'M38 51l13 4', 'none', 4)).join('') + (m === 'calm' ? P('M40 77q20 -17 40 0q-6 11 -20 11t-20 -11z', '#f29a2e') + P('M42 78q18 5 36 0', 'none', 2.6) + O(55, 73, 1.4, INK, 0) + O(65, 73, 1.4, INK, 0) : P('M41 84q19 26 38 0z', '#c26a22') + P('M50 88q10 14 20 0z', '#e8705a', 2) + P('M38 80q22 -24 44 0q-22 8 -44 0z', '#f29a2e') + O(55, 74, 1.4, INK, 0) + O(65, 74, 1.4, INK, 0)),
      eye: { r: 0.045, dark: true, yaw: 0.5, pitch: 0.12 },
      head: h => [h.beak(0.13, 0.24, '#f29a2e', 0, -0.2), h.beak(0.1, 0.17, '#c26a22', 0, -0.42), ...h.pair(d => [h.pill(0.018, 0.07, INK, d * 0.46, 0.34, 0.012, d * -1.2)])]
    },
    mort: {
      name: 'Mort', line: 'Came with the harness. Previous owner, probably.', skin: '#f3ecd6', burst: ['#f3ecd6', '#f3ecd6', '#d8cfb4'], pops: 'head', plain: true,
      crash: ['Can\'t kill me twice.', 'Has anyone seen my arm?', 'And THAT is how it happened last time.', 'I\'m fine. Technically.'], win: ['Felt that in my bones.', 'Best day of my afterlife.'],
      face: m => [46, 74].map((x, i) => O(x, 65, 11, INK, 0, m === 'win' ? 8 : 12) + (m === 'crash' ? P(`M${x - 5} 60l10 10m0 -10l-10 10`, 'none', 3.4, `style="stroke:#8fd6c8"`) : O(x + (i ? -1 : 1), 66, m === 'win' ? 4 : 3.4, '#8fd6c8', 0))).join('') + P('M60 74l-4 7h8z', INK, 2) + (m === 'calm' ? P('M42 88q18 6 36 0v9q-18 7 -36 0z', '#fffdf3') : P('M42 87q18 6 36 0v5q-18 6 -36 0z', '#fffdf3') + P('M44 100q16 6 32 0v5q-16 6 -32 0z', '#fffdf3')) + P(m === 'calm' ? 'M48 90v9M54 91v9M60 91v10M66 91v9M72 90v9' : 'M48 89v5M54 90v5M60 90v5M66 90v5M72 89v5M50 102v4M60 103v4M70 102v4', 'none', 2) + P('M78 50l5 6l-4 2l4 6', 'none', 2.2),
      eye: { r: 0.03, glow: '#8fd6c8', yaw: 0.36, pitch: 0.04 },
      head: h => [...h.pair(d => [h.ball(0.088, INK, d * 0.36, 0.04, -0.02)]), h.spike(0.03, 0.04, INK, 0, -0.18), h.pill(0.05, 0.13, '#fffdf3', 0, -0.5, -0.004, Math.PI / 2), h.pill(0.007, 0.2, INK, 0, -0.5, 0.047, Math.PI / 2), ...[-0.22, -0.11, 0, 0.11, 0.22].map(a => h.pill(0.007, 0.05, INK, a, -0.5, 0.046, 0))]
    },
    // The sponsor's own pilot (Darkside Para/motorworks). His logo is the eye in the triangle.
    cammac: {
      name: 'CamMac', line: 'Owns forty shirts. All of them are this shirt.', skin: '#eeb596', burst: ['#1c1d22', '#d9dcdd', '#1c1d22'], pops: 'hat',
      outfit: { helmet: '#1c1d22', suit: '#1c1d22', trousers: '#17181c', trim: '#3a3d46', boot: '#1c1d22', toggle: '#f4f3ee', strap: '#3a3d46', harness: '#30323b', shirt: 'eye' }, eye: { r: 0.01, dark: true },
      crash: ['The motor\'s fine. That\'s what matters.', 'I can fix that. I can fix all of that.', 'That\'ll buff right out.', 'Black hides the grass stains.', 'Good news: it was running perfectly when it hit.'], win: ['Hear that? That\'s a good tune.', 'Welcome to the Darkside.', 'Another satisfied motor.'],
      cap: () => P('M29 60q-5 -44 31 -45q36 1 31 45q-5 -9 -13 -12q-18 -6 -36 0q-8 3 -13 12z', '#1c1d22') + P('M60 15v7M44 19q-7 10 -6 24M76 19q7 10 6 24', 'none', 1.6, 'style="stroke:#4a4d57"') + P('M40 48q0 -22 20 -22t20 22q-20 -7 -40 0z', '#eeb596', 2.6)
        + P('M43 45l0 -9l5 3l2 -10l6 7l5 -9l4 8l6 -6l1 9l5 -2l0 9q-17 -5 -34 0z', '#d9dcdd', 2.2) + P('M40 50q20 -8 40 0v-6q-20 -8 -40 0z', '#1c1d22', 2.4) + [50, 56, 62, 68].map(x => O(x, 44, 1, '#6b6f7a', 0)).join(''),
      face: m => O(41, 81, 5, '#e0705a44', 0) + O(79, 81, 5, '#e0705a44', 0) + P('M32 58l6 -1l0 14l-3 8l-3 -4zM88 58l-6 -1l0 14l3 8l3 -4z', '#d9dcdd', 2) + (m === 'crash' ? O(47, 66, 8, WHITE, 2.6) + O(48, 67, 3.4, '#6f93a8', 0) + O(48, 67, 1.7, INK, 0) + P('M39 53q7 -5 14 -1', 'none', 3.4, 'style="stroke:#9ea3a6"') : '')
        + `<g transform="${m === 'crash' ? 'translate(3 13) rotate(17 60 64)' : m === 'win' ? 'translate(0 -1)' : ''}">` + P('M31 57q14 -3 27 0h4q13 -3 27 0l-1 5q-1 13 -13 13q-11 0 -13 -11q-2 -2 -4 0q-2 11 -13 11q-12 0 -13 -13z', '#17181c', 3) + P('M37 61l7 -1l-6 9zM68 61l7 -1l-6 9z', '#7d8aa0', 0) + '</g>'
        + P('M57 77q3 3 6 0', 'none', 3) + (m === 'crash' ? P('M48 93q4 -7 8 -1t9 -2t8 1', 'none', 4) : m === 'win' ? P('M44 83h32q-2 15 -16 15t-16 -15z', '#8c2f35') + P('M47 84h26v5h-26z', '#fff', 0) : P('M46 84q14 5 28 -2q-3 12 -14 12q-10 0 -14 -10z', '#fff', 3)),
      head: h => [...[-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].map((a, i) => h.spike(0.07, 0.085, '#d9dcdd', a, 0.75 + (i % 2) * 0.1)), ...[-0.9, -0.3, 0.3, 0.9].map((a, i) => h.spike(0.08, 0.085, i % 2 ? '#c9cdcf' : '#d9dcdd', a * 1.4, 1.15)), ...h.pair(d => [[1.25, 0.32], [1.7, 0.3], [2.2, 0.25], [2.75, 0.2], [1.7, 0], [2.2, -0.05], [2.75, -0.1]].map(([a, p]) => h.ball(0.1, '#c9cdcf', d * a, p, -0.05))),
        h.ball(0.045, '#e3a184', 0, -0.13, 0.012), ...h.pair(d => [h.ball(0.05, '#eeb596', d * Math.PI / 2, -0.05, 0.02), h.lens(0.19, 0.135, '#17181c', d * 0.36, 0.05, 0.05), h.pill(0.018, 0.2, '#17181c', d * 1.0, 0.1, 0.035, Math.PI / 2)]), h.pill(0.016, 0.05, '#17181c', 0, 0.1, 0.05, Math.PI / 2), h.pill(0.026, 0.11, '#ffffff', 0.05, -0.42, -0.006, Math.PI / 2 + 0.12), h.smile(0.1, 0.04, -0.47)],
      shell: h => [h.dome(0.368, 0.4, '#1c1d22'), h.dome(0.373, 0.045, '#3a3d46'), h.bill('#1c1d22'), ...[-0.3, -0.18, -0.06, 0.06, 0.18, 0.3].map((a, i) => h.pill(0.032, [0.03, 0.08, 0.06, 0.1, 0.07, 0.03][i], i % 2 ? '#d9dcdd' : '#eef0f0', a, [0.42, 0.46, 0.45, 0.48, 0.46, 0.42][i], 0.055, -a)), h.pill(0.02, 0.24, '#3a3d46', 0, 0.31, 0.04, Math.PI / 2), ...h.sign(0.115, '#f4f3ee', Math.PI, 0.62, 0.075),
        ...h.pair(d => h.cup(d, '#1c1d22', '#3a3d46'))]
    }
  };

  const cache = {};
  // A pilot's face as an image address. player: { avatar, helmet, suit }. mood: calm, crash or win.
  const picture = (player = {}, size = 96, mood = 'calm') => {
    const who = CAST[player?.avatar] ? player.avatar : 'gus', ok = (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c : d, helmet = CAST[who].outfit?.helmet || ok(player?.helmet, '#f2b632'), suit = CAST[who].outfit?.suit || ok(player?.suit, '#2f8f94'), px = Math.round(Number(size)) || 96;
    return cache[[who, helmet, suit, px, mood]] ||= (() => {
      const a = CAST[who], dark = mix(helmet, INK, 0.3), id = 'c', stripe = parseInt(helmet.slice(1, 3), 16) + parseInt(helmet.slice(3, 5), 16) + parseInt(helmet.slice(5, 7), 16) > 640 ? '#d9573f' : WHITE;
      const shell = 'M25 74q-3 -55 35 -55t35 55q-1 6 -7 6l-4 -22q-24 -13 -48 0l-4 22q-6 0 -7 -6z';
      return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 120 120"><defs><clipPath id="${id}"><rect width="120" height="120" rx="14"/></clipPath><clipPath id="h"><path d="${shell}"/></clipPath><clipPath id="f"><ellipse cx="60" cy="70" rx="30" ry="33"/></clipPath><pattern id="d" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="3.5" cy="3.5" r="1.7" fill="#fff" opacity=".45"/></pattern></defs>
<g clip-path="url(#${id})"><rect width="120" height="120" fill="${mood === 'crash' ? '#e98a6d' : mood === 'win' ? '#f7cf68' : '#8fcbd6'}"/><rect width="120" height="120" fill="url(#d)"/>
${P('M8 124q2 -26 34 -28h36q32 2 34 28z', suit)}${P('M34 98l-6 26M86 98l6 26', 'none', 6, a.outfit ? `style="stroke:${a.outfit.trim}"` : '')}${a.back?.() || ''}${P('M48 90h24v16q-12 6 -24 0z', mix(a.skin, INK, 0.18))}
${O(60, 70, 30, a.skin, 3, 33)}<g clip-path="url(#f)"><path d="M78 36q14 40 -14 70h40v-70z" fill="${INK}" opacity=".12"/></g>
${a.cap ? a.cap() : `${P(shell, helmet)}<g clip-path="url(#h)"><path d="M72 16q14 16 14 66h20v-70z" fill="${dark}" opacity=".6"/><path d="M53 14h14v42h-14z" fill="${stripe}"/></g>${P(shell, 'none')}`}
${[25, 95].map(x => O(x, 74, 8.5, a.outfit?.suit || INK, 3, 12) + O(x, 74, 4, a.outfit?.trim || stripe, 0, 7)).join('')}${a.top && who !== 'tex' ? a.top() : ''}${a.face(mood)}${who === 'tex' ? a.top().replaceAll('HAT', helmet) : ''}
${mood === 'crash' ? P('M88 22l5 -9l3 9l9 -3l-4 9l9 4l-10 3l2 9l-9 -5z', '#f2b632', 2.4) : ''}</g></svg>`);
    })();
  };
  const pick = list => list[Math.floor(Math.random() * list.length)];
  return { CAST, picture, kit: { INK, WHITE, mix, P, O, eyes, mouth, round }, get: id => CAST[id] || CAST.gus, says: (id, mood) => pick((CAST[id] || CAST.gus)[mood]) };
})();
