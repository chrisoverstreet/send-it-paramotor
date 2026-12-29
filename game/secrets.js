// Things hidden in the levels: a rubber duck in each one, and one bigger surprise. None of them pay points or touch the
// score. They tell News 'secret' { id, level }, and the logbook (logbook.js) gives the patches. They need a real swing off the
// route to reach. This file loads before the levels, because it adds them to each course as it's built.
// To hide something on a new level, add a line to PLACES. Leave 45 m free after it, and 70 m before a hop or a dive.
globalThis.Secrets = (() => {
  // z and side (meters right of the route) for the duck and the surprise, and what the duck wears
  const PLACES = {
    river: { duck: [-497, -15], hat: 'rain', find: ['ufo', -1508, 17] }, mountains: { duck: [-512, -12], hat: 'wool', find: ['yetling', -1490, -20] }, dunes: { duck: [-1283, 15], hat: 'shades', find: ['lamp', -498, 20] },
    beach: { duck: [-850, -15], hat: 'snorkel', find: ['bottle', -1634, 20] }, iceland: { duck: [-534, 15], hat: 'viking', find: ['puffling', -1545, 20] }, farm: { duck: [-1306, -15], hat: 'straw', find: ['needle', -716, -20] },
    canyon: { duck: [-506, 15], hat: 'cowboy', find: ['fossil', -1896, 20] }, flyin: { duck: [-440, 15], hat: 'party', find: ['ladder', -1010, -20] }, towers: { duck: [-1300, 15], hat: 'leaf', find: ['hermit', -1534, -20] }
  };
  const on = globalThis.addLevel;
  globalThis.addLevel = (id, level) => on(id, PLACES[id] ? { ...level, course: kit => { const def = level.course(kit), { duck, hat, find } = PLACES[id]; return { ...def, obstacles: [...(def.obstacles || []), { type: 'duck', z: duck[0], side: duck[1], hat, level: id }, { type: 'secret', what: find[0], z: find[1], side: find[2], level: id }] }; } } : level);
  return { PLACES };
})();

OBSTACLES.duck = {
  size: { h: 0, r: 0 }, line: 0.6, far: 260, bake: false, dodge: false,
  build: (kit, o, at) => {
    const { ball, box, tube, ring, cone, model } = Cast(kit), Y = 0xf9cf3f, INK = kit.INK, RED = 0xd9573f, PALE = 0xfbf0d9; at.rotation.y = -o.heading; o.all = new kit.T.Group(); o.all.scale.setScalar(1.25); at.add(o.all);
    const HATS = {
      rain: [[ball(0.5, 1, 0.75, 1), RED, 0, 1.35, 0.4], [tube(0.75, 0.82, 0.08, 14), RED, 0, 1.24, 0.34, 0.12]], wool: [[ball(0.52, 1, 0.8, 1), 0x4a6fa5, 0, 1.38, 0.4], [ring(0.47, 0.1, 16), PALE, 0, 1.24, 0.42, Math.PI / 2], [ball(0.17), PALE, 0, 1.85, 0.4]],
      shades: [[box(0.4, 0.26, 0.1), INK, -0.23, 1.12, 0.9], [box(0.4, 0.26, 0.1), INK, 0.23, 1.12, 0.9], [box(0.9, 0.07, 0.1), INK, 0, 1.22, 0.9]], snorkel: [[box(0.95, 0.4, 0.14), RED, 0, 1.12, 0.88], [box(0.78, 0.26, 0.16), 0xbfeef0, 0, 1.12, 0.9], [tube(0.08, 0.08, 1.2), RED, 0.62, 1.4, 0.4]],
      viking: [[ball(0.52, 1, 0.75, 1), 0x9aa4b2, 0, 1.38, 0.4], ...[-1, 1].map(d => [cone(0.15, 0.6), PALE, d * 0.6, 1.7, 0.4, 0, 0, -d * 0.5])], straw: [[tube(0.85, 0.9, 0.08, 16), 0xe4bf6a, 0, 1.4, 0.4], [tube(0.4, 0.48, 0.38, 12), 0xe4bf6a, 0, 1.6, 0.4], [tube(0.49, 0.5, 0.12, 12), RED, 0, 1.49, 0.4]],
      cowboy: [[ball(0.85, 1.05, 0.12, 0.8), 0x8d5a3c, 0, 1.42, 0.4], [ball(0.42, 0.9, 0.85, 1), 0x8d5a3c, 0, 1.62, 0.4]], party: [[cone(0.34, 0.9, 10), (x, y, z, c) => c.set(Math.sin(y * 14) > 0 ? 0xf0508a : PALE), 0, 1.8, 0.4], [ball(0.12), Y, 0, 2.28, 0.4]], leaf: [[cone(0.85, 0.42, 14), 0xd9b56a, 0, 1.55, 0.4]]
    };
    // Its own very small wing: seven cells in an arc, and two lines
    const cells = Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * 0.27; return [ball(0.42, 1, 0.3, 1.5), i % 2 ? PALE : RED, Math.sin(a) * 2.5, 2.1 + Math.cos(a) * 2.5, 0, 0, 0, -a]; }), lines = [-1, 1].map(d => [tube(0.025, 0.025, 3.3, 4), INK, d * 1.05, 2.35, 0, 0, 0, -d * 0.52]);
    model(o.all, [[ball(0.85, 1, 0.78, 1.25, 2), Y, 0, 0.1, 0], [cone(0.4, 0.7, 6), Y, 0, 0.45, -1, -0.7], [ball(0.52, 1, 1, 1, 2), Y, 0, 1, 0.4], [ball(0.24, 1.3, 0.45, 1.3), 0xf08a2e, 0, 0.92, 0.95], ...[-1, 1].flatMap(d => [[ball(0.42, 0.35, 0.7, 1.1), 0xf0b92e, d * 0.82, 0.18, -0.1], ...(o.hat === 'shades' || o.hat === 'snorkel' ? [] : [[ball(0.1), INK, d * 0.24, 1.14, 0.83]])]), ...(HATS[o.hat] || []), ...cells, ...lines]);
  },
  touches: (o, me, s) => Flight.touches(s, { x: o.x, y: o.base + 0.6, z: o.z }) || Flight.touches(s, { x: o.x, y: o.base + 2.6, z: o.z }) || Math.hypot(me.x - o.x, me.y - o.base - 0.5, me.z - o.z) < 2.9,
  bump: (o, { s, say, sparkle, tell }) => { o.gone = true; o.hit = s.time; for (const c of [0xf9cf3f, 0xf08a2e, 0xfbf0d9]) sparkle(o.x, o.base + 1, o.z, c); Comic.burst('QUACK!', { x: o.x, y: o.base + 3, z: o.z }, { color: '#f9cf3f', size: 1.3 }); tell('secret', { id: 'duck', level: o.level }); const n = globalThis.Logbook?.ducks; say(n >= 9 ? 'Every duck, found!' : n ? `Rubber duck! ${n} of 9` : 'Rubber duck!', 1.8); },
  move: (o, t) => { if (!o.all) return; if (t < o.hit) o.hit = undefined; const k = o.hit === undefined ? 0 : t - o.hit; o.base = o.home.base + Math.sin(t * 1.7) * 0.35 + k * k * 9; o.all.rotation.set(0, Math.sin(t * 0.8) * 0.35 + k * 11, Math.sin(t * 1.3) * 0.12); o.all.scale.setScalar(k > 1.1 ? 0.001 : 1.25); }
};

// The bigger surprises. Each one is a scene beside the route that wakes up when the pilot swings out to within 12 m of it.
//   build(kit, C, o, at, high)   C is Cast(kit); high is how far the route is above the ground here. Return the parts that move.
//   wake(o, tools)               once, as the pilot comes near
//   move(o, t, k, p, s)          every frame. k is seconds since it woke, or -1. p is what build returned.
OBSTACLES.secret = {
  size: { h: 0, r: 0 }, far: 330, bake: false, dodge: false, KINDS: {},
  build: (kit, o, at) => { at.rotation.y = -o.heading; const p = kit.course.near(o.x, o.z), high = Math.max(2, p.y - o.base); o.high = high; o.parts = OBSTACLES.secret.KINDS[o.what].build(kit, Cast(kit), o, at, high); },
  // Most wake a little ahead of the pilot, so there's time to look. The saucer waits until you're under it.
  touches: (o, me) => { if (o.what === 'ufo') return Math.hypot(me.x - o.x, me.z - o.z) < 11; const dx = o.x - me.x, dz = o.z - me.z, ahead = dx * Math.sin(o.heading) - dz * Math.cos(o.heading); return ahead > -5 && ahead < 25 && Math.abs(dx * Math.cos(o.heading) + dz * Math.sin(o.heading)) < 12; },
  bump: (o, tools) => { o.gone = true; o.hit = tools.s.time; OBSTACLES.secret.KINDS[o.what].wake?.(o, tools); tools.tell('secret', { id: o.what, level: o.level }); },
  move: (o, t, at) => { if (!o.parts) return; if (t < o.hit || t < 0.05) o.hit = undefined; const s = Cast.player(); if (s) OBSTACLES.secret.KINDS[o.what].move?.(o, t, o.hit === undefined ? -1 : t - o.hit, o.parts, s, at); },
  // A painted board with words on it, facing the pilot
  board: (kit, parent, lines, w, h, x, y, z, turn = 0) => {
    const { T } = kit, c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'), size = Math.min(c.height * 0.76 / lines.length, 96); g.fillStyle = kit.INK_CSS; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#f7cf68'; g.fillRect(12, 12, c.width - 24, c.height - 24); g.fillStyle = kit.INK_CSS; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 ${size}px "Bowlby One",Impact,sans-serif`; lines.forEach((l, i) => g.fillText(l, 256, c.height / 2 + (i - (lines.length - 1) / 2) * size * 1.12 + 4, 450));
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.y = turn; parent.add(m);
  }
};
{
  const K = OBSTACLES.secret.KINDS, board = OBSTACLES.secret.board, PI = Math.PI, fun = (key, o, up, secs = 2.8) => Comic.bubble(Jokes.line(key), () => ({ x: o.x, y: o.base + up, z: o.z }), secs);

  // River: a small saucer with a beam. It borrows the pilot, and puts them back.
  K.ufo = {
    build: (kit, { ball, tube, ring, model }, o, at, high) => {
      const { T } = kit, all = new T.Group(); all.position.y = high + 9; at.add(all);
      const dish = model(all, [[ball(3.4, 1, 0.24, 1, 2), 0x9aa8b8, 0, 0, 0], [ball(1.6, 1, 0.9, 1, 2), 0x9ad6c8, 0, 0.6, 0], [ball(0.5, 1, 1.2, 1), 0x7fbf5a, 0, 1, 0], ...[-0.18, 0.18].map(x => [ball(0.13), kit.INK, x, 1.15, 0.42]), ...Array.from({ length: 8 }, (_, i) => [ball(0.3), i % 2 ? 0xf0508a : 0xf2b632, Math.cos(i * 0.785) * 2.9, -0.25, Math.sin(i * 0.785) * 2.9])]);
      const beam = new T.Mesh(new T.CylinderGeometry(1.1, 3.4, high + 9, 20, 1, true), new T.MeshBasicMaterial({ color: 0xfff3a8, transparent: true, opacity: 0.38, side: T.DoubleSide, depthWrite: false })); beam.position.y = -(high + 9) / 2; all.add(beam); return { all, dish, beam };
    },
    wake: (o, { say }) => { say('Uh oh.', 1.2); Comic.burst('BZZZT!', { x: o.x, y: o.high + o.base + 5, z: o.z }, { color: '#9ad6c8', size: 1.3 }); o.last = Cast.player().time; o.said = false; },
    move: (o, t, k, { all, dish, beam }, s) => {
      dish.rotation.y = t * (k >= 0 ? 7 : 1.6); if (k < 0) { o.x = o.home.x; o.z = o.home.z; all.position.y = o.high + 9 + Math.sin(t * 1.4) * 0.5; all.visible = beam.visible = true; return; }
      const dt = Math.min(0.1, Math.max(0, t - o.last)), me = Flight.pilot(s); o.last = t; if (k > 5) { all.visible = false; return; } if (s.crashed || s.ground) { all.position.y += 14 * dt; beam.visible = false; return; }
      if (k < 2.8) { const e = 1 - Math.exp(-7 * dt); o.x += (me.x - o.x) * e; o.z += (me.z - o.z) * e; all.position.y += (me.y - o.base + 10 - all.position.y) * e; if (k < 1.7) { s.loose = 1; s.y += 5.5 * Math.min(1, k * 2) * dt; s.boost = Math.max(0, s.boost); } }
      else { beam.visible = false; all.position.y += (4 + (k - 2.8) * 26) * dt; if (!o.said) { o.said = true; Comic.bubble(Jokes.line('ufo'), null, 3); } }
    }
  };
  Jokes.lines('ufo', ['They kept my sandwich', 'They asked what wing size', 'They wanted to see the motor', 'Did I miss anything?', 'Nice folks. Cold hands.']);

  // Mountains: a yeti's kid, and the snow pilot it built
  K.yetling = {
    build: (kit, { ball, box, cone, ring, tube, model, eyes }, o, at) => {
      at.scale.setScalar(1.75); const W = 0xf3f6fb, BLUE = 0x8fb4d8;
      const kid = model(at, [[ball(0.95, 1, 1.15, 0.9, 2), W, 0, 1, 0], [ball(0.62, 1, 0.85, 0.7), BLUE, 0, 1.5, 0.45], ...eyes(0.2, 1.62, 0.86, 0.13, BLUE, 0), [box(0.3, 0.07, 0.1), kit.INK, 0, 1.32, 0.9], ...[-1, 1].flatMap(d => [[cone(0.14, 0.45), 0xe4cf9f, d * 0.42, 2.15, 0, 0, 0, -d * 0.35], [ball(0.3, 1, 0.6, 1.4), W, d * 0.42, 0.1, 0.25]])], -1.7);
      const arms = [-1, 1].map(d => model(kid, [[ball(0.26, 0.9, 2, 0.9), W, 0, 0.35, 0]], d * 0.95, 1.35, 0));
      model(at, [[ball(0.95, 1, 0.9, 1), 0xffffff, 0, 0.7, 0], [ball(0.68), 0xffffff, 0, 1.85, 0], [ball(0.5), 0xffffff, 0, 2.75, 0], [new kit.T.SphereGeometry(0.56, 12, 6, 0, PI * 2, 0, PI / 2), kit.MAIN, 0, 2.8, 0], [cone(0.1, 0.5), 0xf08a2e, 0, 2.72, 0.65, PI / 2], ...[-0.17, 0.17].map(x => [ball(0.07), kit.INK, x, 2.9, 0.45]), [ring(1.25, 0.07, 24), kit.INK, 0, 1.75, -0.7], [ring(0.7, 0.05, 20), kit.INK, 0, 1.75, -0.7], [box(2, 0.16, 0.08), 0x8a5a3c, 0, 1.75, -0.66, 0, 0, 0.5], ...[-1, 1].map(d => [tube(0.05, 0.05, 1.3, 5), 0x6b4a34, d * 0.95, 2.3, 0, 0, 0, -d * 0.7])], 1.4);
      return { kid, arms };
    },
    wake: (o, { say }) => { fun('yetling', o, 6.4); say('Is that... you?', 1.8); globalThis.Sound?.play('hello'); },
    move: (o, t, k, { kid, arms }) => { const up = k >= 0 && k < 5; kid.position.y = up ? Math.abs(Math.sin(k * 7)) * 0.7 : 0; kid.rotation.y = up ? Cast.look(o) : 0.9; arms.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * (up ? 0.4 + Math.sin(t * 14 + i) * 0.4 : 2.2); }); }
  };
  Jokes.lines('yetling', ['Mine flies better!', 'MOM! It moved!', 'I built you! With snow!', 'Do the landing one!', 'Can I have your hat?']);

  // Dunes: a lamp on a pillar. One wish, and it's the genie who gets to choose
  K.lamp = {
    build: (kit, { ball, box, cone, ring, tube, model, eyes }, o, at, high) => {
      const top = high - 2.6, GOLD = 0xf2b632, SKY = 0x5aa9c9; model(at, [[tube(1, 1.5, top + 1, 8), kit.L.land[5] || 0xc98763, 0, top / 2 - 0.5, 0], [tube(1.7, 1.4, 0.5, 8), kit.L.land[2], 0, top, 0]]);
      model(at, [[ball(0.8, 1.3, 0.62, 0.9, 2), GOLD, 0, top + 0.95, 0], [cone(0.32, 1.5, 8), GOLD, 1.35, top + 1.2, 0, 0, 0, -1.1], [ring(0.42, 0.1, 14), GOLD, -1.15, top + 1.05, 0], [cone(0.42, 0.6, 10), GOLD, 0, top + 1.6, 0], [ball(0.14), 0xd9573f, 0, top + 1.95, 0], [tube(0.42, 0.62, 0.24, 12), GOLD, 0, top + 0.38, 0]]);
      const genie = model(at, [[cone(0.75, 3, 10), SKY, 0, 1.5, 0, PI], [ball(1.05, 1.05, 1, 0.75, 2), SKY, 0, 3.4, 0], [ball(0.62, 1, 1.05, 0.95, 2), SKY, 0, 4.85, 0.1], ...eyes(0.22, 4.95, 0.58, 0.14, SKY, 0.4), [cone(0.16, 0.5, 6), kit.INK, 0, 4.3, 0.55, PI], [box(0.5, 0.08, 0.1), kit.INK, 0, 4.67, 0.68], [ball(0.5, 1, 0.55, 1), 0xf0508a, 0, 5.45, 0], [ball(0.13), GOLD, 0, 5.42, 0.5], ...[-1, 1].map(d => [ball(0.3, 2.4, 0.9, 0.9), SKY, d * 0.45, 3.55, 0.75, 0, 0, d * 0.16])], 1.5, top + 1.2, 0); genie.scale.setScalar(0.001); return { genie };
    },
    wake: (o, { say, sparkle }) => { sparkle(o.x, o.base + o.high, o.z, 0xf2b632); Comic.burst('POOF!', { x: o.x, y: o.base + o.high + 2, z: o.z }, { color: '#5aa9c9', size: 1.4 }); say('A wish! Granted!', 1.8); fun('genie', o, o.high + 6, 3.2); o.next = 0; },
    move: (o, t, k, { genie }, s) => {
      const big = k < 0 ? 0.001 : Math.min(1.3, k * 3) * (k > 5 ? Math.max(0.001, 1 - (k - 5) * 2) : 1); genie.scale.setScalar(Math.max(0.001, big)); genie.rotation.y = Math.sin(t * 2) * 0.3;
      if (k >= 0 && k < 12 && t > o.next && !s.crashed) { o.next = t + 0.16; const me = Flight.pilot(s); globalThis.sendIt.world.sparkle?.(me.x - Math.sin(s.heading) * 2, me.y + 1, me.z + Math.cos(s.heading) * 2, k * 6 % 2 < 1 ? 0xf2b632 : 0xf0508a); }   // the wish: glitter
    }
  };
  Jokes.lines('genie', ['You wished for glitter', 'No, not a bigger motor', 'Three wishes? In this economy?', 'You get glitter. All done.', 'It never comes off. Bye!']);

  // Beach: somebody's message, from somewhere without a fuel station
  K.bottle = {
    build: (kit, { ball, tube, ring, model }, o, at) => { const g = 0x7fbf9a, all = model(at, [[tube(1.15, 1.2, 3.6, 12), g, 0, 0, 0], [ball(1.15, 1, 0.7, 1, 2), g, 0, 1.8, 0], [tube(0.42, 0.5, 1.5, 10), g, 0, 2.9, 0], [ring(0.44, 0.1, 12), g, 0, 3.5, 0, PI / 2], [tube(0.36, 0.42, 0.7, 8), 0xb98a5c, 0, 3.9, 0], [tube(1.19, 1.24, 1.7, 12), 0xfbf0d9, 0, -0.1, 0], ...[0.35, 0, -0.35].map((y, i) => [new kit.T.BoxGeometry(1.3 - i * 0.2, 0.1, 0.1), kit.INK, 0, y - 0.05, 1.23]), [tube(1.22, 1.26, 0.2, 12), 0xd9573f, 0, 0.78, 0]]); all.scale.setScalar(1.35); return { all }; },
    wake: (o, { say, splash }) => { splash(o.x, o.z, 40, 6); Comic.burst('PLOP!', { x: o.x, y: 5, z: o.z }, { color: '#7fbf9a', size: 1.2 }); say('A message! It says...', 1.4); fun('bottle', o, 6.5, 4); },
    move: (o, t, k, { all }) => { all.rotation.set(0.15 + Math.sin(t * 1.1) * 0.12, Math.sin(t * 0.5) * 0.4 + (k >= 0 && k < 1.5 ? k * 8 : 0), 0.42 + Math.sin(t * 1.6) * 0.14); all.position.y = 0.7 + Math.sin(t * 1.4) * 0.3 + (k >= 0 && k < 1.2 ? Math.sin(k / 1.2 * PI) * 4 : 0); }
  };
  Jokes.lines('bottle', ['Send fuel. And a sandwich.', 'Landed out. Island is nice. Do not hurry.', 'Forecast said light winds. It lied.', 'If found, my truck keys are on the tire.', 'Does this count as cross-country?']);

  // Iceland: a puffin who saved up for a motor. It flies along for a while
  K.puffling = {
    build: (kit, { ball, box, cone, ring, tube, model, eyes }, o, at, high) => {
      const B = 0x2b3350, W = 0xfbf0d9, all = new kit.T.Group(); at.add(all); all.scale.setScalar(1.35);
      model(all, [[ball(0.7, 0.9, 1.15, 0.85, 2), B, 0, 0, 0], [ball(0.6, 0.85, 1.05, 0.6), W, 0, -0.05, 0.3], [ball(0.5, 1, 0.95, 0.95, 2), B, 0, 1, 0.05], [ball(0.4, 1, 0.85, 0.6), W, 0, 1, 0.3], ...eyes(0.18, 1.12, 0.5, 0.09, W, 0.3), [cone(0.24, 0.6, 6), 0xf08a2e, 0, 0.92, 0.75, PI / 2], [ring(0.17, 0.05, 10), 0xd9573f, 0, 0.92, 0.66], ...[-1, 1].flatMap(d => [[ball(0.22, 1, 0.4, 1.5), 0xf08a2e, d * 0.25, -0.85, 0.35], [ball(0.24, 0.5, 2.2, 0.8), B, d * 0.72, 0.55, 0, 0, 0, -d * 0.35], [tube(0.025, 0.025, 3.2, 4), kit.INK, d * 1.05, 2.45, 0, 0, 0, -d * 0.42]]), [ring(1, 0.05, 24), kit.INK, 0, 0.15, -0.65], [ring(0.5, 0.04, 18), kit.INK, 0, 0.15, -0.65], [tube(0.2, 0.2, 0.4, 8), 0xf2b632, 0, 0.15, -0.6, PI / 2],
        [new kit.T.SphereGeometry(0.54, 12, 6, 0, PI * 2, 0, PI * 0.42), 0xd9573f, 0, 1.08, 0.02], ...Array.from({ length: 9 }, (_, i) => { const a = (i - 4) * 0.23; return [ball(0.5, 0.95, 0.28, 1.5), i % 3 ? 0x3a9bb0 : W, Math.sin(a) * 2.9, 1.5 + Math.cos(a) * 2.9, 0, 0, 0, -a]; })]);
      const prop = model(all, [[box(1.7, 0.16, 0.05), 0x8a5a3c, 0, 0, 0]], 0, 0.15, -0.8); o.up = high; return { all, prop };
    },
    wake: (o, { say }) => { o.last = Cast.player().time; o.out = 1; o.fx = o.x; o.fz = o.z; o.fy = o.base; say('You have a wingman', 1.8); fun('puffling', o, o.up + 7, 2.6); globalThis.Sound?.play('honk'); },
    move: (o, t, k, { all, prop }, s, at) => {
      prop.rotation.z = t * 26; if (k < 0) { o.x = o.home.x; o.z = o.home.z; all.visible = true; o.base = o.home.base; all.position.y = o.up + 0.5 + Math.sin(t * 1.3) * 0.6; all.rotation.set(0, Math.sin(t * 0.5) * 0.5, Math.sin(t * 0.9) * 0.12); at.rotation.y = -o.heading; return; }
      if (k > 11) { all.visible = false; return; } const dt = Math.min(0.1, Math.max(0, t - o.last)), me = Flight.pilot(s), d = Math.sign(o.side), c = Math.cos(s.heading), n = Math.sin(s.heading), leaving = k > 7 || s.crashed || s.ground, e = 1 - Math.exp(-(leaving ? 0.6 : 3.2) * dt); o.last = t;
      const out = d * (leaving ? 9 + (k - 5) * 3 : 7.5), x = me.x + out * c + n * 5, z = me.z + out * n - c * 5, y = me.y + (leaving ? 10 : 0.5) - o.up; if (!leaving || !s.crashed) { o.x += (x - o.x) * e; o.z += (z - o.z) * e; o.base += (y - o.base) * e; if (!leaving) { o.x += Math.sin(s.heading) * s.speed * dt * (1 - e); o.z -= Math.cos(s.heading) * s.speed * dt * (1 - e); } } else o.base += 5 * dt;
      at.rotation.y = -s.heading; all.position.y = o.up + Math.sin(t * 2.2) * 0.25; all.rotation.set(0, PI + Math.sin(t * 1.4) * 0.3, s.bank * 0.7);
    }
  };
  Jokes.lines('puffling', ['Nice wing. What size?', 'I sold my boat for this', 'Fish break in five', 'My wife thinks I\'m swimming', 'Flapping is for beginners']);

  // Farm: the needle, and the farmer who has been looking for it
  K.needle = {
    build: (kit, { ball, box, cone, ring, tube, model, person }, o, at) => {
      const HAY = 0xe4bf5a; at.scale.setScalar(1.5); model(at, [[ball(3.2, 1, 0.95, 1, 2), (x, y, z, c) => c.set(Math.sin(x * 9 + y * 5) + Math.sin(z * 8 - y * 7) > 0.4 ? 0xd2a848 : HAY), 0, 1, 0], [cone(2, 2.4, 10), HAY, 0, 4.4, 0], ...Array.from({ length: 7 }, (_, i) => [box(0.08, 0.9, 0.08), HAY, Math.cos(i * 0.9) * 3, 1.6 + i % 3 * 0.8, Math.sin(i * 0.9) * 3, 0.5, 0, Math.cos(i) * 0.8])]);
      const pin = model(at, [[tube(0.13, 0.02, 5, 8), 0xdfe6ee, 0, 1.2, 0], [ring(0.3, 0.09, 12), 0xdfe6ee, 0, 3.95, 0], [tube(0.05, 0.05, 2.2, 5), 0xd9573f, 0.75, 3.2, 0, 0, 0, 0.75]], 1.7, 3.2, 0.8); pin.rotation.z = -0.5;
      const man = model(at, [...person({ shirt: 0xd9573f, hat: 0xe4bf6a, legs: 0x4a6fa5, hands: [[-0.55, 1.45, 0.2], [0.55, 1.45, 0.2]] }), [tube(0.62, 0.66, 0.06, 14), 0xe4bf6a, 0, 1.2, 0]], -3.4, 0.7, 2.6); man.scale.setScalar(1.25); return { pin, man };
    },
    wake: (o, { say, sparkle }) => { sparkle(o.x, o.base + 9, o.z, 0xffffff); Comic.burst('TING!', { x: o.x, y: o.base + 10, z: o.z }, { color: '#dfe6ee', size: 1.2 }); say('The needle! In the haystack!', 2); fun('needle', o, 6.5, 3); },
    move: (o, t, k, { pin, man }) => { pin.scale.setScalar(1 + (k >= 0 ? Math.max(0, Math.sin(k * 12)) * Math.exp(-k * 1.5) * 0.3 : 0)); man.position.y = 0.7 + (k >= 0 && k < 6 ? Math.abs(Math.sin(k * 8)) * 0.9 : 0); man.rotation.y = k >= 0 ? Cast.look(o) : Math.sin(t * 0.7) * 1.2; }
  };
  Jokes.lines('needle', ['TWELVE YEARS I LOOKED!', 'It was in the hay! Of course!', 'You\'re hired!', 'Now find my other boot', 'Nobody sit down!']);

  // Canyon: the first pilot, pressed flat, helmet still on
  K.fossil = {
    build: (kit, { ball, box, cone, ring, tube, model }, o, at) => {
      const ROCK = 0xb9694a, BONE = 0xf6e8c8; at.rotation.y = -o.heading + Math.sign(o.side) * -0.35; at.scale.setScalar(1.35); model(at, [[box(13, 10, 2), (x, y, z, c) => c.set(Math.sin(y * 1.7 + x * 0.2) > 0.2 ? ROCK : 0xc97c56), 0, 5, -1], [box(14.5, 1.4, 3.4), 0xa85c42, 0, 0.5, -0.6]]);
      const bone = (x, y, len, turn, r = 0.16) => [tube(r, r, len, 6), BONE, x, y, 0.15, 0, 0, turn], bones = [[ball(0.3), BONE, -1.6, 6.3, 0.2]]; for (let i = 0; i < 12; i++) { const k = i / 11; bones.push([ball(0.32 - k * 0.14), BONE, -1.7 + k * 7, 6 - Math.sin(k * 3) * 1.6, 0.2]); if (i > 0 && i < 6) bones.push(bone(-1.7 + k * 7 - 0.2, 4.7 - i * 0.08, 1.7 - i * 0.16, 0.22, 0.1)); }
      model(at, [...bones, bone(1, 3.4, 2, 0.5), bone(1.1, 1.95, 1.7, -0.5), [box(1.1, 0.24, 0.2), BONE, 0.4, 1.15, 0.2], bone(1.9, 3.5, 2, -0.3), bone(1.8, 2, 1.7, 0.4), [box(1.1, 0.24, 0.2), BONE, 1.2, 1.2, 0.2], bone(-1.7, 5, 0.9, -0.7, 0.09), bone(-2.1, 4.6, 0.6, 0.8, 0.09), [ring(1.7, 0.09, 26), 0x5f6d80, 1, 5.4, 0.25], [ring(0.9, 0.06, 20), 0x5f6d80, 1, 5.4, 0.25], [box(2.9, 0.2, 0.1), 0x8a5a3c, 1, 5.4, 0.32, 0, 0, 0.6]]);
      const head = model(at, [[ball(0.95, 1.35, 0.8, 0.35), BONE, -0.6, 0.2, 0], [box(1.6, 0.5, 0.35), BONE, -1.7, 0.1, 0], [ball(0.24), kit.INK, -0.6, 0.35, 0.3], [new kit.T.SphereGeometry(1.12, 12, 6, 0, PI * 2, 0, PI * 0.5).scale(1.2, 0.85, 0.5), kit.MAIN, -0.3, 0.42, 0], ...[0, 1, 2, 3].map(i => [cone(0.09, 0.3, 4), 0xffffff, -1.2 - i * 0.35, -0.25, 0.1, PI])], -2.3, 7, 0.2), jaw = model(head, [[box(1.7, 0.24, 0.3), BONE, -0.85, -0.12, 0], ...[0, 1, 2].map(i => [cone(0.08, 0.26, 4), 0xffffff, -0.8 - i * 0.35, 0.1, 0.05])], -0.6, -0.45, 0);
      board(kit, at, ['FIRST PILOT', '66 MILLION BC'], 6, 2, 0, 1.4, 1.3); return { head, jaw };
    },
    wake: (o, { say }) => { say('A legend of the sport', 1.8); fun('fossil', o, 13.4, 3.4); globalThis.Sound?.play('bonk'); },
    move: (o, t, k, { head, jaw }) => { const talk = k >= 0 && k < 3.4; jaw.rotation.z = talk ? Math.abs(Math.sin(k * 11)) * 0.4 : 0.05; head.rotation.z = talk ? Math.sin(k * 5) * 0.08 : 0; }
  };
  Jokes.lines('fossil', ['Held both brakes. Classic mistake.', 'Should have checked the forecast', 'Everything was two-stroke then', 'Short arms. Long flares.', 'Is my reserve still in date?']);

  // Fly-in: whoever took the big ladder
  K.ladder = {
    build: (kit, { box, tube, model, person }, o, at, high) => {
      const top = high + 4, all = new kit.T.Group(), n = Math.floor(top / 0.9); at.add(all); model(all, [...[-1, 1].flatMap(d => [[box(0.18, top, 0.2), 0xd9a441, d * 0.75, top / 2, 0], [box(0.14, top * 1.03, 0.16), 0xb98235, d * 0.75, top / 2, -top * 0.12, 0.24]]), ...Array.from({ length: n }, (_, i) => [box(1.5, 0.13, 0.16), 0xf2b632, 0, 0.7 + i * 0.9, 0]), [box(1.9, 0.14, 1.4), 0xd9573f, 0, top, -0.4]]);
      const who = model(all, person({ shirt: 0x7b57a8, hat: 0xd9573f, hands: [[-0.55, 0.3, 0.2], [0.6, 1.5, 0.2]] }), 0, top + 0.2, 0); who.scale.setScalar(1.6); o.top = top; return { all, who };
    },
    wake: (o, { say }) => { say('Found the ladder!', 1.8); fun('ladder', o, o.top + 3.4, 3); globalThis.Sound?.play('hello'); },
    move: (o, t, k, { all, who }) => { all.rotation.z = Math.sin(t * 1.1) * (k >= 0 ? 0.07 : 0.025); who.rotation.y = Cast.look(o) * (k >= 0 ? 1 : 0.4); }
  };
  Jokes.lines('ladder', ['You saw nothing', 'I can\'t get down', 'I can see my campsite from here!', 'Tell them it was like this', 'Did you bring my dinner?']);

  // Towers: some pilots wait for perfect wind
  K.hermit = {
    build: (kit, { ball, box, cone, tube, model, person }, o, at, high) => {
      const top = Math.max(2, high - 3), all = new kit.T.Group(); model(at, [[tube(2.4, 3.4, top + 3, 9), 0x8d9a94, 0, top / 2 - 1.5, 0], [tube(2.8, 2.5, 0.7, 9), 0x7fa653, 0, top - 0.1, 0]]); all.position.y = top + 0.2; all.scale.setScalar(1.6); at.add(all);
      const old = model(all, [...person({ shirt: 0x8a6fae, hat: 0xd9573f, legs: 0x4b5674, y: 0.45, hands: [[-0.45, 0.45, 0.4], [0.45, 0.45, 0.4]] }), [cone(0.26, 2, 8), 0xf3f0e6, 0, 0.75, 0.42, PI - 0.25], [box(0.8, 0.08, 0.7), 0x3a9bb0, 0, 0.42, 0], [box(0.8, 0.9, 0.08), 0x3a9bb0, 0, 0.9, -0.36], ...[-0.35, 0.35].map(x => [box(0.07, 0.5, 0.6), kit.INK, x, 0.2, 0])]);
      const sock = new kit.T.Group(); sock.position.set(1.35, 2.7, -0.3); all.add(sock); model(all, [[tube(0.05, 0.06, 2.8, 6), kit.INK, 1.35, 1.4, -0.3]]); const rag = model(sock, [0, 1, 2].map(i => [tube(0.2 - i * 0.03, 0.17 - i * 0.03, 0.42, 7), i % 2 ? 0xfbf0d9 : 0xd9573f, 0, -0.25 - i * 0.42, 0])); board(kit, all, ['WAITING FOR WIND', 'SINCE 1998'], 2.5, 0.85, -1.05, 1.9, -0.5); return { old, rag };
    },
    wake: (o, { say }) => { say('He\'s been here a while', 1.8); fun('hermit', o, o.high + 2.6, 3); },
    move: (o, t, k, { old, rag }) => { old.rotation.y = k >= 0 ? Cast.look(o) * 0.8 : Math.sin(t * 0.3) * 0.2; rag.rotation.z = Math.sin(t * 0.8) * 0.05 + (k >= 0 && k < 1.5 ? Math.sin(k / 1.5 * PI) * 1.3 : 0); }   // one puff, as you go by
  };
  Jokes.lines('hermit', ['Is it on yet?', 'Looks a bit gusty', 'Give it ten more minutes', 'You flew? In THIS?', 'You go first. I\'ll watch.']);
}
