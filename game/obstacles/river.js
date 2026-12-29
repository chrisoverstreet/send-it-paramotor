// Only on the river: a tree that refuses to die, a cow on her day off, and something nobody will believe.

OBSTACLES.snag = {
  size: { h: 14, r: 3 }, bang: 'TIMBER!',
  build: (kit, o, at) => {
    const { box, tube, ring, ball, model } = Cast(kit), { L, lump } = kit, BARK = L.bark, green = L.trees[0]; at.rotation.y = -o.heading;
    model(at, [[lump(3.2, 1, 0.2, 0.4), L.land[4], 0, -0.2, 0], [tube(0.65, 1.15, 9, 8), BARK, 0, 4.6, 0, 0, 0, 0.06], [tube(0.25, 0.5, 5.5, 7), BARK, 1.7, 8, 0, 0, 0, -0.95], [tube(0.25, 0.5, 4.5, 7), BARK, -1.5, 9.4, 0, 0, 0, 0.7], [lump(2.5, 1, 0.16, 0.85), green[0], -0.6, 11.6, 0], [lump(1.9, 1, 0.16, 0.8), green[1], 3.4, 9.9, 0.4], [lump(1.7, 1, 0.16, 0.8), green[3], -2.8, 10.4, -0.4],
      [box(2.6, 1.3, 0.16), kit.WHITE, 0, 5.4, 1.05, 0, 0, -0.08], [box(2.1, 0.16, 0.1), kit.MAIN, 0, 5.7, 1.16, 0, 0, -0.08], [box(1.4, 0.16, 0.1), kit.MAIN, -0.1, 5.3, 1.16, 0, 0, -0.08], [box(1.8, 0.16, 0.1), kit.MAIN, 0, 4.95, 1.16, 0, 0, -0.08], [tube(0.04, 0.04, 4.6, 4), kit.INK, 3.2, 6.6, 0], [ring(0.62, 0.22, 12), kit.INK, 3.2, 3.9, 0]]);
  }
};
Jokes.crashes('snag', [
  ['Tree landing', 'Technically a landing. Follow the diamonds around the trees.'],
  ['Nested', 'Three eggs and you. Follow the diamonds around the trees.'],
  ['The sign said no low flying', 'You\'d know if you\'d been higher. Follow the diamonds around it.']
]);

// Soft. She bounces you off and gives you points for the visit.
OBSTACLES.cow = {
  size: { h: 2.7, r: 3.2 }, far: 330, bake: false, dodge: false,
  build: (kit, o, at) => {
    const { ball, box, ring, cone, model } = Cast(kit), INK = kit.INK, WHITE = kit.WHITE, PINK = 0xf0a0a0; at.rotation.y = -o.heading; at.scale.setScalar(1.4); o.all = new kit.T.Group(); at.add(o.all); const patch = (x, y, z, c) => c.set(Math.sin(x * 4.4 + 1) * Math.sin(z * 3.7 + y * 3) > 0.22 ? INK : WHITE);
    model(o.all, [[ring(1.75, 0.55, 20), (x, y, z, c) => c.set(Math.sin(Math.atan2(y, x) * 5) > 0 ? kit.MAIN : WHITE), 0, 0.2, 0, Math.PI / 2], [ball(0.95, 1, 0.85, 1.3, 2), patch, 0, 0.55, -0.2, -0.5], ...[-1, 1].flatMap(d => [[box(0.3, 0.3, 1), WHITE, d * 0.6, 0.85, 1.3, -0.35], [box(0.34, 0.32, 0.24), INK, d * 0.6, 1.05, 1.85, -0.35]]), [new kit.T.CylinderGeometry(0.16, 0.12, 0.6, 8), 0x9ad6c8, 1.15, 1.55, 0.7], [box(0.03, 0.5, 0.03), kit.MAIN, 1.2, 1.95, 0.7, 0, 0, -0.2]]);
    o.head = model(o.all, [[ball(0.5, 0.9, 1, 0.95), patch, 0, 0.2, 0], [ball(0.36, 1.1, 0.75, 0.9), PINK, 0, -0.08, 0.4], [ball(0.05), INK, -0.13, -0.02, 0.73], [ball(0.05), INK, 0.13, -0.02, 0.73], ...[-1, 1].flatMap(d => [[ball(0.2, 1.6, 0.6, 0.5), WHITE, d * 0.62, 0.38, -0.05, 0, 0, d * 0.2], [cone(0.09, 0.32, 5), 0xe4cf9f, d * 0.27, 0.78, 0, 0, 0, -d * 0.3]]), [box(0.42, 0.24, 0.08), INK, -0.23, 0.32, 0.42], [box(0.42, 0.24, 0.08), INK, 0.23, 0.32, 0.42], [box(0.9, 0.07, 0.08), INK, 0, 0.42, 0.42]], 0, 1.45, -0.35);
  },
  bump: (o, { s, add, say, splash }) => { o.gone = true; add(75); say('Moo? +75', 1.4); Comic.burst('BOING!', { x: o.x, y: 3.5, z: o.z }, { color: '#f0508a' }); News.tell('moo'); splash(o.x, o.z, 30, 5); s.pop = 1; o.spin = s.time; },
  move: (o, t) => { if (!o.all) return; if (t < o.spin || t < 0.05) o.spin = 0; const k = o.spin ? Math.max(0, 1 - (t - o.spin) / 3) : 0; o.all.rotation.y = Math.sin(t * 0.4) * 0.4 + (o.spin ? (t - o.spin) * 9 * k : 0); o.base = o.home.base + Math.sin(t * 1.5) * 0.1 + k * Math.abs(Math.sin(t * 7)) * 0.8; o.head.rotation.x = Math.sin(t * 0.7) * 0.12; if (Cast.once(o, t, 'say', Cast.cue(o, t, 2.4) >= 0)) { Comic.bubble(Jokes.line('cow'), Cast.top(o, 0.9)); News.tell('moo'); } }
};
Jokes.lines('cow', ['Day off', 'The herd can never know', 'You\'re in my sun', 'Moo-ve along', 'Pool\'s taken']);

// Comes up out of the deep for a look, in a snorkel
OBSTACLES.monster = {
  size: { h: 12, r: 2.5 }, far: 330, bake: false, bang: 'BLORP!',
  build: (kit, o, at) => {
    const { ball, box, tube, ring, model, eyes, cone } = Cast(kit), SKIN = 0x5a8fa8, PALE = 0xbfe0d0, neck = []; at.rotation.y = -o.heading; o.all = new kit.T.Group(); at.add(o.all);
    for (let i = 0; i < 11; i++) { const k = i / 10; neck.push([ball(1.25 - k * 0.5, 1, 1.15, 1), (x, y, z, c) => c.set(z > 0.45 ? PALE : i % 3 ? SKIN : 0x4c7d99), 0, k * 9.4 - 0.5, Math.sin(k * 3) * 1.3 - 0.8]); if (i % 2) neck.push([cone(0.3, 0.7, 4), kit.TRIM, 0, k * 9.4, Math.sin(k * 3) * 1.3 - 2 + k * 0.4, -1.3]); }
    model(o.all, neck); o.humps = model(at, [[ball(1.9, 1, 0.9, 1.5), SKIN, 0.5, -0.4, -5], [ball(1.5, 1, 0.85, 1.4), SKIN, 0.2, -0.5, -10], [cone(0.8, 2.6, 4), SKIN, 0, 0.6, -14, -0.5]]);
    o.head = model(o.all, [[ball(1.05, 0.95, 0.8, 1.35), SKIN, 0, 0, 0.3], [ball(0.75, 1.05, 0.6, 1.1), PALE, 0, -0.28, 1.05], [ball(0.09), kit.INK, -0.25, 0, 1.85], [ball(0.09), kit.INK, 0.25, 0, 1.85], ...eyes(0.42, 0.42, 0.85, 0.36, SKIN, 0.3), [box(1.75, 0.95, 0.16), kit.TRIM, 0, 0.42, 1.02], [box(1.5, 0.72, 0.2), 0xbfeef0, 0, 0.42, 1.04], [ball(0.17), kit.INK, -0.36, 0.38, 1.12], [ball(0.17), kit.INK, 0.36, 0.38, 1.12], [tube(0.12, 0.12, 2, 7), kit.MAIN, 1.15, 0.9, 0.3], [ring(0.3, 0.12, 9), kit.MAIN, 0.9, -0.1, 0.5]], 0, 9.7, -0.2);
  },
  move: (o, t) => {
    if (!o.all) return; const k = Cast.cue(o, t, 4.6), rise = k < 0 ? 0 : Math.min(1, k / 1.5), ease = 1 - (1 - rise) ** 3; o.base = o.home.base - 13.5 * (1 - ease) + Math.sin(t * 1.3) * 0.25; o.all.rotation.z = Math.sin(t * 0.9) * 0.05; o.head.rotation.y = Cast.look(o) * 0.8; o.head.rotation.z = Math.sin(t * 2) * 0.08;
    if (Cast.once(o, t, 'up', k >= 0)) { Cast.splash(o.x, o.z, 80, 9); News.tell('monster'); } if (Cast.once(o, t, 'say', k > 1.5)) Comic.bubble(Jokes.line('monster'), Cast.top(o, 0.8), 3);
  }
};
Jokes.crashes('monster', [
  ['Nobody will believe you', 'Your camera was off, too. Follow the diamonds around it.'],
  ['Hit a legend', 'It has filed a complaint. Follow the diamonds around it.']
]);
Jokes.lines('monster', ['You saw nothing', 'Tell no one', 'Is that a leafblower?', 'Got any snacks?', 'I\'m a log. Keep moving.']);

// Scenery with opinions. Three judges on a raft just past the finish, and a cow with other plans for the evening.
globalThis.riverJudges = kit => {
  const { T, group, course, mat, show, WHITE, INK, INK_CSS } = kit, { box, tube, model, person } = Cast(kit), p = course.points.find(o => o.s > course.finishS + 46), at = new T.Group(); at.position.set(p.x + Math.cos(p.heading) * 6, 0.3, p.z + Math.sin(p.heading) * 6); at.rotation.y = -p.heading; at.scale.setScalar(1.7); group.add(at);
  const looks = [[0xd9573f, 0x22304a, 0xe0a878], [0x3a9bb0, 0xf2b632, 0x8a5a3c], [0x7b57a8, 0xfbf0d9, 0xf0c8a0]];
  model(at, [[box(7, 0.4, 2.8), 0xb98a5c, 0, 0, 0], ...[-2.8, -1.4, 0, 1.4, 2.8].map(x => [tube(0.35, 0.35, 3, 8), kit.TRIM, x, -0.25, 0, Math.PI / 2]), [box(6, 0.9, 0.3), kit.MAIN, 0, 0.7, 0.75], ...looks.flatMap(([shirt, hat, face], i) => person({ shirt, hat, face, hands: [[-0.35, 1.5, 0.3], [0.35, 1.5, 0.3]], x: (i - 1) * 2, y: 0.8, z: -0.3 }))]);
  ['9', '10', '2'].forEach((text, i) => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = INK_CSS; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fffaec'; g.fillRect(8, 8, 112, 112); g.fillStyle = INK_CSS; g.font = '400 74px "Bowlby One",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 70);
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; const card = new T.Mesh(new T.PlaneGeometry(1.35, 1.35), new T.MeshBasicMaterial({ map, side: T.DoubleSide })); card.position.set((i - 1) * 2, 3, 0.1); at.add(card);
  });
  show(at, -1e9, 420);
};
globalThis.riverUfo = kit => {
  const { T, group, height, course, show, WHITE, INK } = kit, { ball, box, model } = Cast(kit), z = -1010, x = (course.bend ? course.bend(z) : 0) + 95, y = height(x, z), at = new T.Group(); at.position.set(x, y, z); at.scale.setScalar(1.6); group.add(at);
  model(at, [[ball(5, 1, 0.24, 1, 2), 0x9aa8b8, 0, 19, 0], [ball(2.3, 1, 0.9, 1, 2), 0x9ad6c8, 0, 20, 0], ...Array.from({ length: 8 }, (_, i) => [ball(0.4), kit.TRIM, Math.cos(i * 0.785) * 4.2, 18.6, Math.sin(i * 0.785) * 4.2]), [ball(1, 1, 0.8, 1.5, 2), (a, b, c, k) => k.set(Math.sin(a * 5) * Math.sin(c * 4) > 0.2 ? INK : WHITE), 0, 9, 0, 0.5, 0.8, 0.5], [ball(0.5, 0.9, 1, 1), WHITE, 1.1, 9.9, 1.1], ...[[-0.5, 0.5], [0.5, 0.5], [-0.5, -0.7], [0.5, -0.7]].map(([a, b]) => [box(0.2, 1, 0.2), WHITE, a, 8, b, b, 0, -a])]);
  const beam = new T.Mesh(new T.CylinderGeometry(1.6, 4.6, 18, 20, 1, true), new T.MeshBasicMaterial({ color: 0xfff3a8, transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false })); beam.position.y = 9.5; at.add(beam); show(at, -1e9, 700);
};
