// What lives on the farm: wind pumps, giant scarecrows, silos, a baler with an arm on it, nervous chickens, a crop duster,
// a pig with ambitions, a tornado full of furniture, and a duck hunter who has made up his mind. See README.md.
{
  const between = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const mix = (a, b, k) => a + (b - a) * k;
  // A spot `side` meters right of an obstacle's place and `along` meters further down the route
  const spot = (o, side, along = 0) => ({ x: o.home.x + Math.cos(o.heading) * side + Math.sin(o.heading) * along, z: o.home.z + Math.sin(o.heading) * side - Math.cos(o.heading) * along });
  const shove = (s, dir, much, lift = 0) => { s.bankRate += dir * much; s.boost += lift; if (lift) s.loose = 1; };
  const awayFrom = (o, me, s) => Math.sign((me.x - o.x) * Math.cos(s.heading) + (me.z - o.z) * Math.sin(s.heading)) || 1;
  const play = (name, o) => globalThis.Sound?.play(name, o), above = (o, up) => () => ({ x: o.x, y: o.base + up, z: o.z });
  const close = (o, far = 80) => { const d = Cast.ahead(o); return d > -10 && d < far; };
  // For parts that live outside their obstacle's own group: hidden until they're near enough to matter
  const nearby = (kit, at, far, wide) => { at.boundingSphere = new kit.T.Sphere(at.position.clone(), wide); kit.art.show?.(at, -1e9, far); return at; };
  const STRAW = 0xe9c766, STRAW2 = 0xd3a94c, RED = 0xb8453a, SKIN = 0xe8b48c, ORANGE = 0xf0782e, STEEL = 0xb9c3c8, WOOD = 0x9a6f4e;
  // A white barrel of a cow with crisp dark spots. r: how fat, long: how much longer than wide
  const cowhide = (kit, C, r, long, y = 0, z = 0) => [[C.ball(r, 0.86, 0.85, long, 2), kit.WHITE, 0, y, z], ...[[0.62, 0.25, 0.5, 0.5], [-0.62, 0.3, -0.35, 0.6], [0.3, 0.6, -0.6, 0.5], [-0.35, 0.55, 0.7, 0.45], [0.66, -0.1, -0.55, 0.35]].map(([a, b, c, k]) => [C.ball(r * k, 0.8, 0.8, 1.1), kit.INK, a * r * 0.86 * 0.82, y + b * r * 0.85, z + c * r * long * 0.8])];

  // The old steel windmill every farm has. The fan sits right at your height, of course.
  OBSTACLES.windpump = {
    size: { h: 14, r: 2.3 }, far: 400, bake: false, bang: 'CLANG!',
    build: (kit, o, at) => {
      const { box, tube, ball, model } = Cast(kit), parts = [], H = 10.5; at.rotation.y = -o.heading;
      for (const x of [-1, 1]) for (const z of [-1, 1]) parts.push([tube(0.13, 0.17, H + 0.4, 5), kit.POST, x * 0.95, H / 2, z * 0.95, -z * 0.115, 0, x * 0.115]);
      for (let i = 0; i < 4; i++) { const y = 1 + i * 2.5, w = 1.85 * (1 - i * 0.2) + 0.5; for (const s of [-1, 1]) parts.push([box(w * 1.5, 0.13, 0.13), kit.POST, 0, y, s * w * 0.55, 0, 0, i % 2 ? 0.6 : -0.6], [box(0.13, 0.13, w * 1.5), kit.POST, s * w * 0.55, y, 0, i % 2 ? 0.6 : -0.6, 0, 0]); }
      parts.push([box(0.8, 0.8, 1.6), RED, 0, H + 0.2, -0.2], [box(0.12, 0.12, 3), kit.POST, 0, H + 0.3, -2], [box(0.1, 1.9, 1.7), kit.TRIM, 0, H + 0.4, -3.8], [tube(1.7, 1.7, 1.3, 12), STEEL, 2.6, 0.6, 1], [tube(1.55, 1.55, 0.1, 12), 0x5ba3b5, 2.6, 1.24, 1]);
      model(at, parts);
      o.fan = model(at, [[ball(0.42), RED], ...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return [box(0.95, 2.3, 0.1), i % 3 ? kit.WHITE : RED, Math.sin(a) * 1.95, Math.cos(a) * 1.95, 0, 0, 0.45, -a]; }), [new kit.T.TorusGeometry(2, 0.06, 4, 20), kit.INK]], 0, H + 0.2, 0.95);
    },
    move: (o, t) => { if (o.fan) o.fan.rotation.z = -t * 2.6 - o.home.z; if (close(o, 45) && Cast.once(o, t, 'creak', true)) play('creak'); }
  };

  // Taller than a house, and it follows you with its eyes. The crows moved in years ago.
  OBSTACLES.scarecrow = {
    size: { h: 14, r: 2.2 }, far: 400, bake: false, bang: 'STUFFED!',
    build: (kit, o, at) => {
      const { box, tube, ball, cone, model } = Cast(kit); at.rotation.y = -o.heading; o.all = new kit.T.Group(); at.add(o.all);
      const shirt = (x, y, z, c) => c.set(Math.sin(y * 3.3) > 0.55 || Math.sin(x * 3.3) > 0.7 ? 0x7c2f3a : RED), straw = (x, y, z, n) => [0, 1, 2, 3, 4].map(i => [cone(0.14, 1.1, 4), i % 2 ? STRAW : STRAW2, x + (i - 2) * 0.12 * (n ? 0 : 1), y + (n ? (i - 2) * 0.13 : 0), z, 0, 0, n ? -n * (1.57 + (i - 2) * 0.25) : Math.PI + (i - 2) * 0.22]);
      model(o.all, [[tube(0.24, 0.3, 11, 6), WOOD, 0, 5, 0], [box(8.4, 0.32, 0.32), WOOD, 0, 9.4, -0.1], [ball(1.35, 0.95, 1.2, 0.72, 2), shirt, 0, 8.3, 0.1], [box(1.9, 2.6, 1.1), 0x4a5f8a, 0, 6.1, 0], [box(0.75, 2.4, 0.85), 0x4a5f8a, -0.6, 4, 0], [box(0.75, 2.4, 0.85), 0x4a5f8a, 0.6, 4, 0], [box(0.6, 0.6, 0.1), kit.TRIM, 0.5, 6, 0.6, 0, 0, 0.2],
        ...[-1, 1].flatMap(d => [[tube(0.5, 0.62, 2.6, 8), shirt, d * 2.1, 9.35, 0, 0, 0, d * 1.62], ...straw(d * 3.8, 9.3, 0, d), ...straw(d * 0.6, 2.4, 0)])]);
      o.head = model(o.all, [[ball(1.05, 1, 1.05, 0.95, 2), 0xe3c48f, 0, 0.75, 0], [box(0.42, 0.42, 0.1), kit.INK, -0.4, 0.95, 0.93, 0, 0, 0.785], [box(0.42, 0.42, 0.1), kit.INK, 0.4, 0.95, 0.93, 0, 0, 0.785], [cone(0.16, 0.8, 5), ORANGE, 0, 0.65, 1.3, Math.PI / 2], ...[-2, -1, 0, 1, 2].map(i => [box(0.1, 0.26, 0.1), kit.INK, i * 0.2, 0.22 + Math.abs(i) * 0.07, 0.93]), [tube(1.7, 1.75, 0.14, 14), 0x7a5a3c, 0, 1.45, 0, 0.06], [cone(1.05, 1.9, 9), 0x7a5a3c, 0.1, 2.35, -0.1, -0.12, 0, -0.14], [tube(0.98, 1.04, 0.3, 9), kit.TRIM, 0.02, 1.68, 0]], 0, 9.7, 0);
      const crow = (x, y, z) => [[ball(0.34, 0.8, 0.85, 1.4), kit.INK, x, y + 0.3, z], [ball(0.24), kit.INK, x, y + 0.68, z + 0.3], [cone(0.09, 0.36, 4), kit.TRIM, x, y + 0.66, z + 0.62, Math.PI / 2], [ball(0.06), kit.WHITE, x - 0.12, y + 0.76, z + 0.48], [ball(0.06), kit.WHITE, x + 0.12, y + 0.76, z + 0.48]];
      o.crows = model(o.all, [...crow(-3.2, 9.6, 0), ...crow(2.4, 9.6, 0), ...crow(3.4, 9.6, 0)]);
    },
    move: (o, t) => {
      if (!o.head) return; o.head.rotation.y = close(o, 110) ? Cast.look(o) : Math.sin(t * 0.5) * 0.3; o.head.rotation.z = Math.sin(t * 1.4 + o.home.z) * 0.07; o.all.rotation.z = Math.sin(t * 1.1 + o.home.z) * 0.03;
      const k = Cast.cue(o, t, 3.2), up = Math.max(0, k - 1.2); if (Cast.once(o, t, 'say', k >= 0)) { Comic.bubble(Jokes.line('scarecrow'), above(o, 14)); play('caw'); }
      o.crows.position.set(up * 4, up * up * 4 + (k < 0 ? Math.max(0, Math.sin(t * 6)) * 0.1 : 0), -up * 3); o.crows.visible = up < 3.5;
    }
  };

  OBSTACLES.silo = {
    size: { h: 22, r: 3.7 }, far: 560, bang: 'BONNNG!',
    build: (kit, o, at) => {
      const { tube, box, ball } = Cast(kit), h = o.h - 3; at.rotation.y = -o.heading;
      at.add(new kit.T.Mesh(kit.join([[new kit.T.CylinderGeometry(3.6, 3.6, h, 14, 9), (x, y, z, c) => c.set(Math.round(y / h * 9 + 40) % 3 ? STEEL : 0xa5b0b8), 0, h / 2, 0], [new kit.T.SphereGeometry(3.7, 14, 6, 0, 6.3, 0, 1.57), o.look ? 0x5b8f7b : RED, 0, h, 0], [ball(0.5), kit.TRIM, 0, h + 3.8, 0], [tube(3.75, 3.75, 0.9, 14), o.look ? 0x5b8f7b : RED, 0, h * 0.72, 0], [box(0.9, h, 0.12), kit.INK, 0, h / 2, 3.6], ...Array.from({ length: 11 }, (_, i) => [box(1.3, 0.14, 0.16), kit.WHITE, 0, 1 + i * h / 11.5, 3.72])]), kit.mat(0xffffff, { vertexColors: true })));
    }
  };

  // A tractor whose baler throws every bale at the wagon. The wagon left. Soft.
  OBSTACLES.baler = {
    size: { h: 3, r: 2 }, dodge: false, far: 240, bake: false,
    build: (kit, o, at) => {
      const { box, tube, ball, model, person } = Cast(kit), G = 0x4f8f5c, wheel = (r, w, x, y, z) => [[tube(r, r, w, 14), kit.INK, x, y, z, 0, 0, Math.PI / 2], [tube(r * 0.5, r * 0.5, w + 0.08, 9), kit.TRIM, x, y, z, 0, 0, Math.PI / 2]]; at.scale.setScalar(1.5); at.rotation.y = -o.heading;
      o.rig = model(at, [[box(1.4, 1.2, 3), G, 0, 1.6, 1.4], [box(1.7, 0.2, 1.8), G, 0, 3.7, -0.7], ...[-0.75, 0.75].flatMap(x => [-1.4, 0].map(z => [box(0.1, 1.7, 0.1), kit.INK, x, 2.9, z])), [tube(0.09, 0.09, 1.3), kit.INK, 0.4, 2.7, 2.2], ...wheel(1.15, 0.5, -1.05, 1.15, -0.8), ...wheel(1.15, 0.5, 1.05, 1.15, -0.8), ...wheel(0.65, 0.4, -0.9, 0.65, 2.2), ...wheel(0.65, 0.4, 0.9, 0.65, 2.2), ...person({ shirt: kit.TRIM, hat: RED, legs: 0x4a5f8a, y: 1.9, z: -0.7 }), [box(2, 1.5, 2.6), RED, 0, 1.3, -4], [box(0.2, 0.2, 1.4), kit.INK, 0, 1, -2.2], [box(2.2, 0.4, 0.5), kit.TRIM, 0, 0.5, -2.8], ...wheel(0.6, 0.35, -1.2, 0.6, -4), ...wheel(0.6, 0.35, 1.2, 0.6, -4)]);
      o.arm = model(at, [[box(1.3, 0.2, 3), kit.TRIM, 0, 0, -1.3], [box(1.3, 0.9, 0.15), kit.TRIM, 0, 0.4, -2.7]], 0, 2.2, -4.4);
      o.bale = model(at.parent, [[box(3, 1.9, 1.9), (x, y, z, c) => c.set(Math.sin(y * 9 + x * 2) > 0 ? STRAW : STRAW2)], [box(0.14, 2, 2), RED, -0.8, 0, 0], [box(0.14, 2, 2), RED, 0.8, 0, 0]]); o.floor = kit.course.near(o.x, o.z).y;
    },
    move: (o, t) => {
      if (!o.bale) return; const EVERY = 3.1, k = (t + (o.beat || 0)) % EVERY, u = (k - 0.6) / 1.7, d = -Math.sign(o.side), span = Math.abs(o.side) * 2 + 6, turn = Math.floor((t + (o.beat || 0)) / EVERY);
      o.arm.rotation.x = -1.5 * between(0.45, 0.62, k) * (1 - between(0.9, 2, k)); o.live = u > 0 && u < 1; o.bale.visible = o.live && !o.gone && close(o, 260);
      const p = spot(o, d * u * span, -7), from = o.home.base + 4, y = from + (o.floor + 1.5 - from) * (1 - (u * 2 - 1) ** 2); o.toss = [p.x, y, p.z]; o.bale.position.set(...o.toss); o.bale.rotation.set(t * 4, t * 2.5, 0);
      if (o.live && o.heard !== turn && close(o, 70)) { o.heard = turn; play('whump'); } if (Cast.once(o, t, 'say', Cast.cue(o, t, 3.6) >= 0)) Comic.bubble(Jokes.line('baler'), above(o, 7.5));
    },
    touches: (o, me) => o.live && Math.hypot(me.x - o.toss[0], me.y - o.toss[1], me.z - o.toss[2]) < 2.3,
    bump: (o, { s, me, say, sparkle, tell }) => { o.gone = true; o.bale.visible = false; for (let i = 0; i < 4; i++) sparkle(me.x, me.y + i * 0.4, me.z, STRAW); shove(s, -Math.sign(o.side), 1.2); say('Hay! Watch it!', 1.8); Comic.burst('HAY!', { x: me.x, y: me.y + 2, z: me.z }); play('whump'); tell('bump', { type: 'baler' }); }
  };

  // They panic upward. It's the only direction they never practice.
  OBSTACLES.chickens = {
    size: { h: 4, r: 4 }, dodge: false, far: 130, bake: false,
    build: (kit, o, at) => {
      const { ball, box, cone, model } = Cast(kit), list = [[-3.4, 0, 0], [0.4, 1.7, -2], [3.6, 0.3, 1], [-1.4, -1.5, 2.4], [2.2, -1.9, -2.6], [-3.8, 2.4, -3]]; at.rotation.y = -o.heading; at.scale.setScalar(1.35); o.rise = kit.course.near(o.x, o.z).y - o.base;
      o.birds = list.map(([x, y, z], i) => { const c = i % 3 === 1 ? 0xb5653e : kit.WHITE, g = model(at, [[ball(0.5, 0.85, 0.85, 1.1), c], [cone(0.3, 0.7, 5), c, 0, 0.3, -0.55, -0.9], [ball(0.27), c, 0, 0.55, 0.42], [cone(0.1, 0.28, 4), kit.TRIM, 0, 0.52, 0.76, Math.PI / 2], [box(0.08, 0.26, 0.34), RED, 0, 0.86, 0.4], [ball(0.08), kit.INK, -0.17, 0.63, 0.6], [ball(0.08), kit.INK, 0.17, 0.63, 0.6], ...[-1, 1].map(d => [box(0.7, 0.09, 0.5), c, d * 0.7, 0.2, 0, 0, 0, d * 0.55]), ...[-0.15, 0.15].map(d => [box(0.06, 0.4, 0.06), kit.TRIM, d, -0.55, 0])]); g.spot = [x, y, z]; return g; });
    },
    move: (o, t) => {
      if (!o.birds) return; const k = Cast.cue(o, t, 2.6), up = k < 0 ? 0 : between(0, 1.7, k); o.up = up; if (Cast.once(o, t, 'go', k >= 0)) { play('cluck'); Comic.burst('BAWK!', () => ({ x: o.x, y: o.base + o.rise * o.up + 2, z: o.z }), { size: 1.1 }); }
      o.birds.forEach((b, i) => { const [x, y, z] = b.spot, w = o.gone ? 1 + (t - o.gone) * 2.5 : 1; b.position.set(x * w * (0.7 + 0.3 * up), (o.rise * up) / 1.35 + y * up * w + (up ? 0.35 * Math.sin(t * 15 + i * 2) : 0.5 + 0.2 * Math.max(0, Math.sin(t * 5 + i * 2))), z * w); b.rotation.set(up * Math.sin(t * 9 + i) * 0.4, up ? t * (i % 2 ? 5 : -4) : i * 1.7 + Math.sin(t + i), up * Math.sin(t * 17 + i) * 0.7); });
    },
    touches: (o, me) => o.up > 0.7 && !o.gone && Math.hypot(me.x - o.x, me.z - o.z) < 5 && Math.abs(me.y - o.base - o.rise) < 4,
    bump: (o, { s, me, say, add, sparkle, tell }) => { o.gone = s.time; add(25); for (let i = 0; i < 6; i++) sparkle(me.x + (i % 3 - 1), me.y + i * 0.4, me.z, i % 2 ? 0xffffff : 0xf6e3c0); say('Poultry in motion! +25', 1.8); play('cluck'); tell('bump', { type: 'chickens' }); }
  };

  // Spraying the crops, and anyone else. Comes straight at you, well off to one side.
  OBSTACLES.cropDuster = {
    size: { h: 3.4, r: 3.9 }, line: 0, far: 330, bake: false, bang: 'ACHOO!',
    build: (kit, o, at) => {
      const { ball, box, tube, ring, model, person } = Cast(kit), Y = kit.TRIM, B = 0x3d6f8f; at.rotation.y = -o.heading; o.all = new kit.T.Group(); o.all.scale.setScalar(1.15); at.add(o.all);
      model(o.all, [[tube(0.85, 0.35, 6, 9), Y, 0, 0, -1.4, Math.PI / 2], [tube(0.95, 0.9, 1.2, 9), B, 0, 0, 2, Math.PI / 2], [box(9.4, 0.18, 1.6), Y, 0, 1.5, 0.7], [box(8.8, 0.18, 1.5), Y, 0, -0.65, 0.6], ...[-1, 1].flatMap(d => [[box(1.5, 0.2, 1.62), B, d * 4, 1.5, 0.7], [box(1.4, 0.2, 1.52), B, d * 3.75, -0.65, 0.6], [box(0.09, 2.1, 0.09), kit.INK, d * 3, 0.4, 1.1], [box(0.09, 2.1, 0.09), kit.INK, d * 3, 0.4, 0.1], [tube(0.4, 0.4, 0.25, 10), kit.INK, d * 0.8, -1.3, 1.5, 0, 0, Math.PI / 2]]), [box(3.2, 0.12, 1), Y, 0, 0.1, -4.2], [box(0.12, 1.5, 1.1), B, 0, 0.8, -4.2], [box(7, 0.1, 0.1), kit.INK, 0, -0.95, -0.1], ...person({ shirt: WOOD, hat: WOOD, y: 0.35, z: -0.9, hands: [[-0.2, 0.7, 0.4], [0.75, 1.5, 0.2]] })]);
      o.prop = model(o.all, [[box(0.24, 3.2, 0.1), WOOD], [ball(0.28), kit.INK]], 0, 0, 2.75);
      o.dust = model(o.all, Array.from({ length: 9 }, (_, i) => [ball(0.7 + i * 0.22, 1.5, 0.6, 1.2), i % 2 ? 0xf0ead2 : 0xe0dcc2, Math.sin(i * 2) * (1 + i * 0.15), -1.3 - i * 0.18, -2.5 - i * 2.2]));
    },
    // It reaches its place at the same moment you do, whatever your wing
    move: (o, t) => {
      if (!o.all) return; const k = Cast.cue(o, t, 5.5), left = 5.5 - Math.max(0, k), p = spot(o, Math.sin(left * 0.9) * 0.9, left * 21); o.x = p.x; o.z = p.z; o.base = o.home.base + between(1, 5.5, left) * 9 + between(0, -3, left) * 14; o.all.rotation.x = left > 1 ? 0.12 : -0.18 * between(1, -1, left); o.all.rotation.z = Math.sin(t * 1.7) * 0.1; o.prop.rotation.z = t * 31; o.dust.scale.z = 1 + 0.15 * Math.sin(t * 8); o.all.visible = k >= 0 && k < 9;
      if (Cast.once(o, t, 'come', k >= 0)) play('plane'); if (Cast.once(o, t, 'say', k > 2.2)) Comic.bubble(Jokes.line('cropDuster'), above(o, 3.6), 2.6);
    }
  };

  // It was only a matter of time
  OBSTACLES.pig = {
    size: { h: 3, r: 2.2 }, line: 0, dodge: false, far: 420, bake: false,
    build: (kit, o, at) => {
      const { ball, box, tube, cone, ring, model } = Cast(kit), PINK = 0xf2a7ab, DEEP = 0xe08890; at.rotation.y = -o.heading; o.all = new kit.T.Group(); o.all.scale.setScalar(1.5); at.add(o.all);
      const sail = new kit.T.BoxGeometry(2, 0.3, 1.7, 14, 1, 2), p = sail.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), r = 3.4 + p.getY(i), k = Math.sqrt(1 - 0.75 * u * u); p.setXYZ(i, Math.sin(u) * r, 1 + Math.cos(u) * r, p.getZ(i) * k); } sail.computeVertexNormals();
      model(o.all, [[ball(0.8, 1, 0.95, 1.25, 2), PINK], [ball(0.52), PINK, 0, 0.45, 0.95], [tube(0.25, 0.27, 0.3, 9), DEEP, 0, 0.36, 1.45, Math.PI / 2], [ball(0.06), kit.INK, -0.1, 0.38, 1.62], [ball(0.06), kit.INK, 0.1, 0.38, 1.62], ...[-1, 1].flatMap(d => [[cone(0.2, 0.4, 4), DEEP, d * 0.34, 0.98, 0.85, 0.3, 0, -d * 0.4], [tube(0.17, 0.17, 0.12, 9), 0x9adbe0, d * 0.2, 0.62, 1.38, Math.PI / 2], [ring(0.18, 0.05, 10), kit.INK, d * 0.2, 0.62, 1.42], ...[0.45, -0.5].map(z => [tube(0.16, 0.13, 0.55, 6), DEEP, d * 0.45, -0.8, z, -0.3])]), [box(1.7, 0.16, 1), kit.MAIN, 0, -0.2, 0], [ring(0.16, 0.05, 8), DEEP, 0, 0.2, -1.05], [ring(0.8, 0.05, 18), kit.WHITE, 0, 0.1, -1.3], [box(1.5, 0.05, 0.05), kit.WHITE, 0, 0.1, -1.3], [box(0.05, 1.5, 0.05), kit.WHITE, 0, 0.1, -1.3], [sail, (x, y, z, c) => c.set(Math.abs(x) > 2.2 ? kit.WHITE : Math.abs(x) > 1 ? PINK : 0xf0508a)], ...[-1, 1].flatMap(d => [0.35, 0.9].map(u => { const X = Math.sin(u) * 3.3 * d, Y = 1 + Math.cos(u) * 3.3; return [box(0.035, Math.hypot(X - d * 0.4, Y - 0.4), 0.035), kit.INK, (X + d * 0.4) / 2, (Y + 0.4) / 2, 0, 0, 0, -Math.atan2(X - d * 0.4, Y - 0.4)]; }))]);
    },
    move: (o, t) => {
      if (!o.all) return; if (t < o.hit || t < 0.05) o.hit = 0; const k = Cast.cue(o, t, 4), drift = Math.max(0, k) * 5, p = spot(o, Math.sin(t * 0.8) * 1.2, drift - 20), h = o.hit ? t - o.hit : 0; o.x = p.x; o.z = p.z; o.base = o.home.base + Math.sin(t * 1.3) * 0.6 + h * 3; o.all.rotation.set(0, h * 7 * Math.max(0, 1 - h / 2), Math.sin(t * 1.1) * 0.15);
      if (Cast.once(o, t, 'say', k > 0.6)) { Comic.bubble(Jokes.line('pig'), above(o, 7), 2.8); play('oink'); }
    },
    touches: (o, me) => !o.hit && Math.hypot(me.x - o.x, me.y - o.base - 0.5, me.z - o.z) < 3.6,
    bump: (o, { s, say, add, tell }) => { o.hit = s.time; add(75); say('Pigs fly! +75', 1.8); Comic.burst('OINK!', above(o, 3), { color: '#f0508a' }); play('oink'); shove(s, 0, 0, 2); tell('bump', { type: 'pig' }); }
  };

  // Off to one side, minding everyone's business. It has collected a few things on the way.
  OBSTACLES.twister = {
    cowhide,
    size: { h: 0, r: 0 }, dodge: false, far: 900, bake: false, touches: () => false,
    build: (kit, o, at) => {
      const { T, art } = kit, { box, tube, ball, model } = Cast(kit), c = h => { const k = new T.Color(h); return `vec3(${k.r.toFixed(3)},${k.g.toFixed(3)},${k.b.toFixed(3)})`; };
      const shape = new T.LatheGeometry([[2.5, 0], [3.5, 6], [5, 16], [8, 32], [13, 52], [22, 76], [38, 98], [66, 116], [110, 124]].map(p => new T.Vector2(...p)), 22);
      const funnel = new T.Mesh(shape, new T.ShaderMaterial({ fog: true, side: T.DoubleSide, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), clock: art.clock },
        vertexShader: `uniform float clock;varying vec2 q;\n#include <fog_pars_vertex>\nvoid main(){vec3 p=position;q=vec2(uv.x,p.y);float k=p.y/124.;p.x+=sin(clock*1.1+p.y*.06)*(3.+9.*k)*(1.-k);p.z+=cos(clock*.9+p.y*.05)*(3.+7.*k)*(1.-k);vec4 mvPosition=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
        fragmentShader: `uniform float clock;varying vec2 q;\n#include <fog_pars_fragment>\nvoid main(){float b=sin(q.x*12.566+q.y*.22-clock*7.+sin(q.y*.13)*2.);vec3 col=b>.55?${c(0xb9c0c0)}:b>-.35?${c(0x8d99a4)}:${c(0x687789)};gl_FragColor=vec4(pow(col,vec3(1./2.2)),1.);\n#include <fog_fragment>\n}` })); funnel.frustumCulled = false; at.add(funnel);
      o.dust = model(at, Array.from({ length: 11 }, (_, i) => [ball(2.4 + i % 3, 1.2, 0.7, 1.2), i % 2 ? 0xd2b478 : 0xb89a68, Math.cos(i * 0.57) * 6, 0.8, Math.sin(i * 0.57) * 6]));
      const cow = [...cowhide(kit, { ball }, 1.5, 1.4), [ball(0.75), kit.WHITE, 0, 0.7, 2.1], [ball(0.5), 0xf0a0a0, 0, 0.45, 2.7], ...[-1, 1].flatMap(d => [[ball(0.12), kit.INK, d * 0.3, 1, 2.7], ...[1, -1].map(z => [tube(0.2, 0.17, 1.5, 6), kit.WHITE, d * 0.75, -1.4, z, z * 0.5, 0, d * 0.4])])];
      const outhouse = [[box(2.4, 4, 2.4), WOOD], [box(3, 0.3, 3.2), RED, 0, 2.2, 0, 0.2], [box(1.3, 2.9, 0.1), 0xc99b6a, 0, -0.3, 1.22], [tube(0.3, 0.3, 0.14, 12), kit.INK, 0, 0.7, 1.25, Math.PI / 2]], bath = [[box(1.8, 1.1, 3.4), kit.WHITE], [box(1.4, 0.2, 3), 0x7cc3d0, 0, 0.52, 0], [ball(0.5), kit.TRIM, 0, 0.9, 0.4], [ball(0.3), kit.TRIM, 0, 1.5, 0.7]], mail = [[box(0.25, 3, 0.25), WOOD], [box(1, 0.9, 1.6), 0x3d6f8f, 0, 1.8, 0], [box(0.1, 0.8, 0.5), RED, 0.6, 2.4, 0]], chair = [[box(2, 0.3, 1.8), RED], [box(2, 2, 0.3), RED, 0, 1, -0.9], ...[-1, 1].map(d => [box(0.3, 1, 1.8), WOOD, d, 0.2, 0])];
      o.junk = [[cow, 17, 24], [outhouse, 15, 33], [bath, 20, 45], [mail, 12, 17], [chair, 24, 56]].map(([parts, r, y], i) => { const g = model(at, parts); g.scale.setScalar(1.8); g.orbit = [r, y, i * 1.9]; return g; });
    },
    move: (o, t) => {
      if (!o.junk) return; const k = Cast.cue(o, t, 14), p = spot(o, Math.sin(t * 0.17) * 12, Math.sin(t * 0.11) * 20); o.x = p.x; o.z = p.z; o.dust.rotation.y = -t * 4; o.dust.scale.y = 1.2 + 0.3 * Math.sin(t * 7);
      for (const g of o.junk) { const [r, y, a] = g.orbit, b = a + t * 1.15; g.position.set(Math.cos(b) * r, y + Math.sin(t * 0.9 + a) * 4, Math.sin(b) * r); g.rotation.set(t * 0.7 + a, -b, Math.sin(t + a) * 0.6); }
      if (Cast.once(o, t, 'roar', k >= 0)) play('thunder', { long: true }); if (Cast.once(o, t, 'say', k > 7)) { const g = o.junk[0]; Comic.bubble(Jokes.line('twister'), () => ({ x: o.x + g.position.x, y: o.base + g.position.y + 4, z: o.z + g.position.z }), 3.4); play('moo'); }
    }
  };

  // Feet in the corn tops. Counts like dragging your feet in the water. Runs from `z` to `to`.
  OBSTACLES.cornTops = {
    size: { h: 0, r: 0 }, dodge: false, bake: false, build: (kit, o) => { o.wide = kit.course.corn.wide; },
    touches: (o, me, s) => { const c = o.course ||= COURSES.farm(); return me.z < c.corn.from && me.z > c.corn.to && Math.abs(me.x - c.bend(me.z)) < c.corn.wide && me.y - 1 < c.corn.top + 0.9 && Math.abs(s.bank) < 0.7; },
    bump: (o, { s, me, say, add, sparkle }) => { const n = o.n = (o.n || 0) + 1; o.last = s.time; if (n === 1) { say('Corn surfing!', 1.2); play('rustle'); } if (n % 30 === 0) { add(5); o.won = (o.won || 0) + 5; } if (n % 26 === 0) sparkle(me.x, me.y - 1.2, me.z, n % 52 ? 0xe9c766 : 0x9cb65a); if (n % 90 === 0) play('rustle'); },
    move: (o, t) => { if (t < 0.05) o.n = o.won = 0; if (o.n && t - o.last > 0.7) { if (o.won >= 15) globalThis.sendIt?.quip?.(`Corn surf +${o.won}`, 1.6); o.n = o.won = 0; } }
  };

  // The sides of the barn, for anyone who misses the door. The barn itself is a gate, below.
  const BARN = { half: 13, deep: 6 };
  OBSTACLES.barnSide = {
    size: { h: 0, r: 0 }, dodge: false, bake: false, bang: 'KNOCK KNOCK!', build: () => {},
    touches: (o, me) => { const dx = me.x - o.x, dz = me.z - o.z, a = Math.abs(dx * Math.cos(o.heading) + dz * Math.sin(o.heading)), b = Math.abs(dx * Math.sin(o.heading) - dz * Math.cos(o.heading)); return b < BARN.deep + 0.5 && a > BARN.half - 1.2 && a < BARN.half + 9 && me.y < o.base + 19; }
  };

  // Things to hop over and dive under --------------------------------------------------------------------------------

  // Water that falls in slanted drops, for the sprinklers, or grain, for the conveyor
  const falling = (kit, wide, tall, color, thick) => {
    const { T, art } = kit, k = new T.Color(color), o = new T.Mesh(new T.PlaneGeometry(wide, tall), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { clock: art.clock }, vertexShader: 'varying vec2 q;void main(){q=(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float clock;varying vec2 q;void main(){float y=(${(tall / 2).toFixed(2)}-q.y),fan=${thick ? '1.' : 'abs(fract(q.x/6.)-.5)*2.'};float c=floor(q.x*${thick ? '3.' : '5.'}+(fract(q.x/6.)-.5)*y*${thick ? '0.' : '-.35'}),d=fract(y*.42-clock*2.6+fract(sin(c*12.98)*437.5));float on=step(d,${thick ? '.72' : '.3'})*step(${thick ? '.0' : '1.-y*.16'},fan+.05)*step(.1,fract(c*.37+.05));if(on<.5)discard;gl_FragColor=vec4(pow(vec3(${k.r.toFixed(3)},${k.g.toFixed(3)},${k.b.toFixed(3)}),vec3(1./2.2)),${thick ? '1.' : '.8'});}` })); return o;
  };

  GATES.pivot = {
    kind: 'hop', edge: -0.6, far: 420, bake: false, ahead: 'Giant sprinkler ahead. Hop over it', crash: ['Rinsed', 'Pull both toggles about a second before the sprinkler to hop over it.'],
    build: (kit, g, at) => {
      const { box, tube, model } = Cast(kit), y = g.edge, parts = [], ground = x => kit.height(g.x + Math.cos(g.heading) * x, g.z + Math.sin(g.heading) * x);
      for (let i = -3; i < 3; i++) { const x = i * 20 + 10, bow = u => y - 0.35 - 0 * u; parts.push([tube(0.24, 0.24, 20.4, 8), STEEL, x, bow(0), 0, 0, 0, Math.PI / 2]); for (const z of [-0.9, 0.9]) parts.push([tube(0.07, 0.07, 20, 4), kit.INK, x, y - 2, z, 0, 0, Math.PI / 2]); for (let k = -2; k <= 2; k++) for (const z of [-1, 1]) parts.push([box(0.1, 2.2, 0.1), STEEL, x + k * 4, y - 1.2, z * 0.45, z * -0.5, 0, k % 2 ? 0.55 : -0.55]); for (let k = -3; k < 4; k++) parts.push([tube(0.05, 0.05, 2.6, 4), kit.INK, x + k * 2.8, y - 1.8, 0], [tube(0.16, 0.1, 0.4, 6), kit.MAIN, x + k * 2.8, y - 3.1, 0]); }
      for (let i = -3; i <= 3; i++) { const x = i * 20, low = ground(x), tall = y - low; for (const z of [-1, 1]) { parts.push([box(0.28, Math.hypot(tall, 2.6), 0.28), STEEL, x, low + tall / 2, z * 1.5, z * -0.3], [tube(1.25, 1.25, 0.6, 12), kit.INK, x, low + 1.2, z * 3, 0, 0, Math.PI / 2], [tube(0.6, 0.6, 0.7, 8), kit.TRIM, x, low + 1.2, z * 3, 0, 0, Math.PI / 2]); } parts.push([box(0.3, 0.3, 6), STEEL, x, low + 1.7, 0], [box(0.7, 0.6, 0.6), kit.MAIN, x, y + 0.1, 0]); }
      model(at, parts); const low = ground(0), w = falling(kit, 112, y - 3 - low, 0xe8fbff); w.position.set(0, (y - 3.2 + low) / 2, 0.2); at.add(w);
    }
  };

  // Barnstorming, the original kind
  GATES.barn = {
    kind: 'dive', deep: true, edge: 5.6, far: 560, bake: false, ahead: 'Barn doors are open. Dive through', crash: ['Barn: closed', 'Pull both toggles early, then let go fast to dive through the doors.'],
    build: (kit, g, at) => {
      const { T, WHITE, INK, TRIM } = kit, { box, tube, ball, model, eyes } = Cast(kit), low = kit.height(g.x, g.z), y = g.edge, W = BARN.half + 3.4, D = BARN.deep, wall = y + 1.5, parts = [], board = (x, yy, z, c) => c.set(Math.sin(x * 3.4) > 0.86 ? 0x96362f : RED);
      // The front and back are one flat shape with the doorway left open
      const face = new T.Shape(); [[-W, low - 1], [-W, wall], [-W * 0.72, wall + 6], [0, wall + 9.5], [W * 0.72, wall + 6], [W, wall], [W, low - 1], [BARN.half, low - 1], [BARN.half, y], [-BARN.half, y], [-BARN.half, low - 1]].forEach((p, i) => i ? face.lineTo(...p) : face.moveTo(...p));
      const slab = new T.ExtrudeGeometry(face, { depth: 0.5, bevelEnabled: false }); for (const z of [D - 0.5, -D]) parts.push([slab, board, 0, 0, z]);
      for (const d of [-1, 1]) {
        parts.push([box(0.6, wall - low + 1, D * 2), board, d * (W - 0.3), (wall + low - 1) / 2, 0], [box(0.6, y - low, D * 2 - 1), 0x7d4a38, d * (BARN.half + 0.2), (y + low) / 2, 0]);
        const roof = (x0, y0, x1, y1) => { const l = Math.hypot(x1 - x0, y1 - y0); parts.push([box(l + 0.7, 0.5, D * 2 + 2.4), 0x6d7a86, d * (x0 + x1) / 2, (y0 + y1) / 2 + 0.25, 0, 0, 0, d * Math.atan2(y1 - y0, x1 - x0)]); }; roof(W + 1, wall - 1.2, W * 0.72, wall + 6); roof(W * 0.72, wall + 6, 0, wall + 9.5);
        for (const z of [D + 0.1, -D - 0.1]) parts.push([box(0.7, y - low, 0.3), WHITE, d * BARN.half, (y + low) / 2, z]);
        const tall = y - low, open = BARN.half + 4.6; parts.push([box(7.2, tall, 0.4), board, d * open, low + tall / 2, D + 0.9], [box(7.3, 0.5, 0.5), WHITE, d * open, y - 0.4, D + 1], [box(7.3, 0.5, 0.5), WHITE, d * open, low + 0.6, D + 1], ...[-1, 1].map(k => [box(0.5, Math.hypot(tall, 6.6) - 1, 0.45), WHITE, d * open, low + tall / 2, D + 1, 0, 0, k * Math.atan2(6.6, tall)]));
        for (let i = 0; i < 3; i++) for (let k = 0; k < 3 - i; k++) parts.push([box(2.8, 1.7, 1.8), i + k & 1 ? STRAW : STRAW2, d * (BARN.half - 1.7), low + 0.85 + i * 1.7, -3.6 + k * 3 + i * 1.5]);
      }
      for (const z of [D + 0.2, -D - 0.2]) parts.push([box(BARN.half * 2 + 1.4, 0.8, 0.35), WHITE, 0, y + 0.4, z], [box(6, 4.4, 0.3), INK, 0, y + 5.6, z - Math.sign(z) * 0.12], [box(6.6, 0.4, 0.4), WHITE, 0, y + 7.9, z], [box(6.6, 0.4, 0.4), WHITE, 0, y + 3.4, z], ...[-1, 1].map(d => [box(0.4, 4.6, 0.4), WHITE, d * 3.2, y + 5.6, z]));
      // Hay in the loft, an owl who was asleep, and a rooster on the roof
      parts.push([box(5, 1.8, 1.6), STRAW, 0, y + 4.4, D - 0.6], [ball(0.85, 0.9, 1.2, 0.8), 0x8a6a4c, 0.6, y + 6.2, D + 0.1], ...eyes(0.34, y + 6.6, D + 0.7, 0.3, 0x8a6a4c, 0.7).map(([s, c, x, ...r]) => [s, c, x + 0.6, ...r]), [tube(0.12, 0.12, 3, 5), INK, 0, y + 12, 0], [box(3.4, 0.14, 0.14), INK, 0, y + 12.4, 0], [ball(0.8, 1.4, 0.9, 0.3), TRIM, 0, y + 14, 0], [ball(0.45, 1, 1, 0.5), TRIM, 0.95, y + 14.7, 0], [box(0.2, 0.5, 0.6), RED, 0.95, y + 15.2, 0, 0, Math.PI / 2], [box(1.2, 1.3, 0.16), TRIM, -1.3, y + 14.5, 0, 0, 0, 0.5]);
      model(at, parts);
    }
  };

  GATES.conveyor = {
    kind: 'dive', deep: true, edge: 5.6, far: 560, bake: false, ahead: 'Grain conveyor ahead. Dive under it', crash: ['Processed', 'Pull both toggles early, then let go fast to dive under the conveyor.'],
    build: (kit, g, at) => {
      const { WHITE, INK, TRIM, MAIN } = kit, { box, tube, ball, model } = Cast(kit), y = g.edge, low = kit.height(g.x, g.z), parts = [[box(62, 2.1, 3), STEEL, 0, y + 1.05, 0], [box(62, 0.5, 3.4), RED, 0, y + 2.2, 0], [box(62, 0.4, 3.2), INK, 0, y + 0.15, 0]];
      for (let i = -7; i <= 7; i++) parts.push([box(0.3, 2.3, 3.3), WHITE, i * 4, y + 1.1, 0]); for (let i = -8; i < 8; i++) parts.push([box(1.9, 0.5, 0.1), i % 2 ? INK : TRIM, i * 1.9 + 0.95, y + 0.3, 1.66]);
      // Left: the elevator. Right: three bins it feeds.
      parts.push([box(11, y + 16 - low, 10), WHITE, -34, (y + 16 + low) / 2, 0], [box(8, 7, 7), WHITE, -34, y + 19, 0], [box(9, 0.6, 8), RED, -34, y + 22.7, 0], [box(11.4, 1.2, 10.4), RED, -34, y + 7, 0], ...[0, 1, 2].map(i => [box(1.6, 2, 0.2), INK, -37 + i * 3, y + 12, 5.05])); 
      for (const [x, z] of [[32, 0], [42, -5], [38, -13]]) parts.push([new kit.T.CylinderGeometry(4.6, 4.6, y + 1 - low, 14, 1), STEEL, x, (y + 1 + low) / 2, z], [new kit.T.ConeGeometry(5, 3.6, 14), 0x5b8f7b, x, y + 2.8, z], [tube(4.75, 4.75, 0.7, 14), 0x5b8f7b, x, y - 4, z]);
      for (const d of [-1, 1]) for (const z of [-1.2, 1.2]) parts.push([box(0.5, y - low, 0.5), STEEL, d * 23, (y + low) / 2, z * 1.4, z * 0.05]);
      parts.push([new kit.T.ConeGeometry(3.4, 3, 10), TRIM, 16, low + 1.3, 0], [ball(0.5), MAIN, 16, y - 0.2, 0]); model(at, parts);
      const leak = falling(kit, 1.6, y - low - 2, 0xf6c640, true); leak.position.set(16, (y + low) / 2 + 1, 0); at.add(leak);
    }
  };

  // The whole county turned out to beat the storm. Side by side, coming your way, not stopping.
  GATES.combines = {
    kind: 'hop', edge: -0.8, far: 420, bake: false, ahead: 'Combines ahead. Hop over them', crash: ['Harvested', 'Pull both toggles about a second before the combines to hop over them.'],
    build: (kit, g, at) => {
      const { WHITE, INK, TRIM, MAIN, T } = kit, { box, tube, ball, model, person } = Cast(kit), low = kit.height(g.x, g.z), H = g.edge - low, k = H / 8.6, parts = [], reels = [];
      for (let i = -3; i <= 3; i++) {
        const x = i * 13.4, c = i % 2 ? 0x4f8f5c : MAIN, p = (s, col, a, b, z, ...r) => parts.push([s, col, x + a * k, low + b * k, z * k, ...r]), B = (a, b, c) => box(a * k, b * k, c * k), wheel = (r, w, a, z) => { p(tube(r * k, r * k, w * k, 13), INK, a, r, z, 0, 0, Math.PI / 2); p(tube(r * k * 0.5, r * k * 0.5, (w + 0.1) * k, 8), TRIM, a, r, z, 0, 0, Math.PI / 2); };
        p(B(5.4, 3.6, 8), c, 0, 4.2, -3.4); p(B(4.8, 1.6, 5), c, 0, 6.6, -4.6); p(B(3.4, 2.5, 2.4), 0x9fd3dc, 0, 6.7, 0.2); p(B(3.9, 0.4, 3), WHITE, 0, 8.2, 0.2); p(B(5.6, 0.5, 8.1), WHITE, 0, 3.4, -3.4); p(tube(0.2, 0.2, 2, 6), INK, 1.8, 7.4, -5); wheel(1.9, 1.2, -3, -1); wheel(1.9, 1.2, 3, -1); wheel(1.1, 0.8, -2.4, -6); wheel(1.1, 0.8, 2.4, -6);
        p(B(2.2, 1.4, 3), INK, 0, 2.6, 2); p(B(13, 1.6, 0.5), c, 0, 1.6, 3.6); p(B(13, 0.3, 2.4), INK, 0, 0.6, 4.6); for (const d of [-1, 1]) { p(B(0.4, 2, 3.2), TRIM, d * 6.5, 1.5, 4.6); p(ball(0.42 * k), 0xfff6c8, d * 2, 5.3, 0.7); }
        parts.push(...person({ shirt: i % 2 ? MAIN : 0x3d6f8f, hat: TRIM, x, y: low + 5.7 * k, z: 0.9 * k }));
        for (let b = 0; b < 5; b++) { const a = b / 5 * Math.PI * 2; reels.push([box(12.4 * k, 0.24, 0.5), b % 2 ? TRIM : WHITE, x, Math.sin(a) * 1.5 * k, Math.cos(a) * 1.5 * k, -a]); } for (const d of [-5.8, 0, 5.8]) for (const a of [0, 1.26, 2.51]) reels.push([box(0.2, 3 * k, 0.2), INK, x + d * k, 0, 0, a]);
      }
      model(at, parts); const reel = model(at, reels, 0, low + 2.2 * k, 5 * k); reel.children[0].onBeforeRender = () => { reel.rotation.x = kit.art.clock.value * 3.4; };
      // Dust and chaff rolling along behind
      model(at, Array.from({ length: 26 }, (_, i) => [ball(2.2 + i % 4 * 0.6, 1.3, 0.8, 1), i % 2 ? 0xe6cf94 : 0xd6ba7c, (i - 12.5) * 3.8, low + 1 + (i % 3) * 0.8, -10 - i % 5]));
    }
  };

  // The gates are big, so they stay hidden until they're near enough to matter
  for (const [id, wide] of Object.entries({ pivot: 62, barn: 26, conveyor: 48, combines: 52 })) { const { build, far } = GATES[id]; GATES[id].build = (kit, g, at) => { build(kit, g, at); nearby(kit, at, far, wide); }; }

  // The duck hunter ---------------------------------------------------------------------------------------------------
  // `side` is where his shot goes, near your line; the yellows lead away from it. He's on that same side, `stand` meters out.
  // A red target follows you, settles on one spot, and turns solid. Then he fires. hide: blind, bale, cow, outhouse. He has his own lines for each hide and each thing he fires.
  const hunter = (kit, parent, bare) => {
    const { ball, box, tube, cone, model } = Cast(kit), { INK, WHITE } = kit, plaid = (x, y, z, c) => c.set(Math.sin(y * 13) > 0.4 || Math.sin(x * 13 + z * 13) > 0.5 ? 0x5c2a34 : RED), all = new kit.T.Group(); parent.add(all);
    const body = model(all, [...(bare ? [] : [[box(0.26, 0.8, 0.3), 0x6b6a4a, -0.2, 0.55, 0], [box(0.26, 0.8, 0.3), 0x6b6a4a, 0.2, 0.55, 0], [box(0.32, 0.26, 0.56), INK, -0.2, 0.13, 0.1], [box(0.32, 0.26, 0.56), INK, 0.2, 0.13, 0.1]]),
      [ball(0.48, 1, 1.15, 0.9, 2), ORANGE, 0, 1.3, 0], [box(0.1, 0.8, 0.12), WHITE, -0.25, 1.35, 0.4], [box(0.1, 0.8, 0.12), WHITE, 0.25, 1.35, 0.4], [tube(0.14, 0.15, 0.75, 6), plaid, -0.42, 1.35, 0.35, 1.2, 0, 0.35], [tube(0.14, 0.15, 0.6, 6), plaid, 0.45, 1.4, 0.2, 0.9, 0, -0.3],
      [ball(0.36, 0.95, 1.05, 0.95, 2), SKIN, 0, 2.05, 0.05], [ball(0.13), 0xe08d6c, 0, 2, 0.42], [ball(0.3, 1.25, 0.5, 0.6), 0x8a4a2c, 0, 1.84, 0.3], ...Cast(kit).eyes(0.14, 2.18, 0.3, 0.1, SKIN, 0.35), [new kit.T.SphereGeometry(0.42, 9, 5, 0, 6.3, 0, 1.57), plaid, 0, 2.2, 0], [box(0.6, 0.08, 0.36), plaid, 0, 2.24, 0.42, 0.15], [box(0.12, 0.5, 0.3), 0xd9c39a, -0.42, 2, 0, 0, 0, -0.2], [box(0.12, 0.5, 0.3), 0xd9c39a, 0.42, 2, 0, 0, 0, 0.2],
      // A rubber duck on his hat, for camouflage
      [ball(0.2, 0.9, 0.8, 1.2), kit.TRIM, 0, 2.75, 0], [ball(0.14), kit.TRIM, 0, 2.97, 0.13], [cone(0.07, 0.16, 4), ORANGE, 0, 2.95, 0.3, Math.PI / 2]]);
    // A blunderbuss with a mouth like a tuba
    const gun = model(all, [[tube(0.09, 0.11, 1.5, 8), 0x6f7a84, 0, 0, 0.75, Math.PI / 2], [new kit.T.CylinderGeometry(0.42, 0.1, 0.65, 12, 1, true), kit.TRIM, 0, 0, 1.75, Math.PI / 2], [new kit.T.CylinderGeometry(0.4, 0.09, 0.6, 12), INK, 0, 0, 1.74, Math.PI / 2], [box(0.13, 0.3, 0.8), WOOD, 0, -0.1, -0.2, -0.2], [ball(0.12), SKIN, 0.05, -0.05, 0.75], [ball(0.12), SKIN, 0.05, -0.1, 0.05]], 0.12, 1.6, 0.3);
    return { all, body, gun };
  };
  const HIDES = {
    blind: (kit, C) => [[C.box(3.4, 1.5, 0.3), STRAW2, 0, 0.6, 0.9], [C.box(0.3, 1.5, 2), STRAW2, -1.6, 0.6, 0], [C.box(0.3, 1.5, 2), STRAW2, 1.6, 0.6, 0], ...Array.from({ length: 17 }, (_, i) => [C.cone(0.13, 1.6 + i % 3 * 0.5, 4), i % 2 ? 0x9a9a52 : 0xb9ad5e, -1.7 + i * 0.21, 1.2, 1 + i % 2 * 0.15, 0, 0, (i % 5 - 2) * 0.09]), [C.box(1.7, 0.55, 0.08), kit.WHITE, 0, 0.75, 1.2, 0, 0, -0.06], [C.box(1.3, 0.1, 0.05), kit.INK, 0, 0.85, 1.26, 0, 0, -0.06], [C.box(0.9, 0.1, 0.05), kit.INK, -0.1, 0.65, 1.26, 0, 0, -0.06]],
    bale: (kit, C) => [[C.tube(1.25, 1.25, 1.7, 14), (x, y, z, c) => c.set(Math.sin(Math.hypot(x, z) * 11) > 0 ? STRAW : STRAW2), 0, 1.25, -0.15, Math.PI / 2], ...Array.from({ length: 9 }, (_, i) => [C.cone(0.06, 0.6, 3), STRAW, Math.cos(i) * 1.2, 1.3 + Math.sin(i) * 1.1, 0.7, 0.9, 0, i])],
    cow: (kit, C) => [...cowhide(kit, C, 0.95, 1.6, 1.25, -0.9), ...[-1, 1].flatMap(d => [[C.tube(0.16, 0.2, 0.9, 6), kit.WHITE, d * 0.5, 0.5, -1.7], [C.box(0.36, 0.25, 0.5), kit.INK, d * 0.5, 0.13, -1.6]]), [C.ball(0.28), 0xf0a0a0, 0, 0.55, -1.2], [C.tube(0.04, 0.04, 1.1, 4), kit.WHITE, 0, 1.3, -2.5, 0.4], [C.ball(0.14), kit.INK, 0, 0.8, -2.7], ...[-1, 1].map(d => [C.cone(0.09, 0.4, 5), 0xe4cf9f, d * 0.32, 2.72, 0, 0, 0, -d * 0.5])],
    outhouse: (kit, C) => [[C.box(2.4, 3.8, 0.2), WOOD, 0, 1.9, -1.1], [C.box(0.2, 3.8, 2.2), WOOD, -1.1, 1.9, 0], [C.box(0.2, 3.8, 2.2), WOOD, 1.1, 1.9, 0], [C.box(2.9, 0.25, 2.9), RED, 0, 3.95, 0, 0.14], [C.box(1.9, 0.8, 0.9), 0xc99b6a, 0, 0.4, -0.6], [C.box(0.14, 3.3, 1.7), 0xc99b6a, 1.75, 1.75, 1.5, 0, 0.7], [C.box(2.2, 0.5, 0.12), kit.WHITE, 0, 3.5, 1.15]]
  };
  const AMMO = {
    turnip: (kit, C) => [[C.ball(0.9, 1, 0.95, 1, 2), (x, y, z, c) => c.set(y > 0.1 ? 0xb060a0 : kit.WHITE)], [C.cone(0.2, 0.9, 5), kit.WHITE, 0, -1.1, 0, Math.PI], ...[-1, 0, 1].map(i => [C.cone(0.22, 1.3, 4), 0x5e9a5f, i * 0.3, 1.3, 0, 0, 0, -i * 0.4])],
    pumpkin: (kit, C) => [...Array.from({ length: 6 }, (_, i) => [C.ball(0.85, 0.75, 1, 0.75), i % 2 ? 0xe8752a : ORANGE, Math.cos(i * 1.047) * 0.5, 0, Math.sin(i * 1.047) * 0.5]), [C.tube(0.12, 0.2, 0.6, 5), 0x5e7a3f, 0, 1, 0, 0, 0, 0.3]],
    boot: (kit, C) => [[C.box(0.9, 1.9, 0.95), 0x7a4a2c, 0, 0.5, -0.4], [C.box(0.95, 0.8, 1.9), 0x7a4a2c, 0, -0.6, 0.2], [C.box(1.05, 0.25, 2), kit.INK, 0, -1.05, 0.2], [C.box(1, 0.25, 1.05), kit.WHITE, 0, 1.4, -0.4], ...[0, 1, 2].map(i => [C.box(0.6, 0.12, 0.1), kit.TRIM, 0, 0.2 + i * 0.4, 0.12])],
    sink: (kit, C) => [[C.box(2.3, 0.3, 1.7), kit.WHITE, 0, 0.5, 0], [C.box(1.9, 0.8, 1.3), 0xd9dee0, 0, 0, 0], [C.box(1.7, 0.1, 1.1), 0x7f97a5, 0, 0.67, 0], [C.tube(0.12, 0.12, 1.1, 6), STEEL, 0, 1.1, -0.65], [C.tube(0.12, 0.12, 0.8, 6), STEEL, 0, 1.6, -0.35, 1.3], [C.tube(0.13, 0.13, 1.4, 6), STEEL, 0.2, -0.9, 0], [C.ball(0.2), RED, -0.5, 0.95, -0.6], [C.ball(0.2), 0x3d6f8f, 0.5, 0.95, -0.6]]
  };
  const LOCK = 1.55;   // seconds before you arrive that he fires
  OBSTACLES.hunter = {
    size: { h: 3, r: 1.9 }, line: 0, far: 210, bake: false, bang: 'QUACK!',
    build: (kit, o, at) => {
      const { T } = kit, C = Cast(kit), way = Math.sign(o.side), p = { x: o.x + Math.cos(o.heading) * way * (o.stand || 17) + Math.sin(o.heading) * 13, z: o.z + Math.sin(o.heading) * way * (o.stand || 17) - Math.cos(o.heading) * 13 }, g = new T.Group(), floor = kit.surface(p.x, p.z);
      g.position.set(p.x, floor, p.z); g.rotation.y = Math.atan2(o.x - p.x, o.z - p.z); g.scale.setScalar(2.1); at.parent.add(g); nearby(kit, g, 210, 9); o.den = C.model(g, HIDES[o.hide || 'blind'](kit, C)); o.man = hunter(kit, g, o.hide === 'bale'); o.yard = g; o.top = { x: p.x, y: floor + 7.4, z: p.z };
      if (o.hide === 'blind') for (const [x, z] of [[-3.4, 1.6], [3, 2.4], [-2.2, 3.6]]) C.model(g, [[C.ball(0.36, 0.8, 0.7, 1.4), 0x8a7258, x, 0.2, z], [C.ball(0.2), 0x3f7a5a, x, 0.62, z + 0.36], [C.cone(0.09, 0.3, 4), kit.TRIM, x, 0.58, z + 0.64, Math.PI / 2]]);
      at.rotation.y = -o.heading; o.shot = C.model(at.parent, AMMO[o.ammo || 'turnip'](kit, C)); o.shot.scale.setScalar(o.ammo === 'sink' ? 1.25 : 1.35);
      // The target: a red ring with a cross in it, drawn over everything so it can't be missed
      const red = new T.MeshBasicMaterial({ color: 0xe23a2e, fog: false, depthTest: false, transparent: true, side: T.DoubleSide }), bars = [[new T.RingGeometry(2.05, 2.5, 30)], [new T.RingGeometry(0.28, 0.6, 14)], ...[0, 1, 2, 3].map(i => [new T.PlaneGeometry(1.5, 0.34), Math.cos(i * 1.571) * 2.1, Math.sin(i * 1.571) * 2.1, i * 1.571])];
      o.mark = new T.Mesh(kit.join(bars.map(([s, x = 0, y = 0, r = 0]) => [s, 0xffffff, x, y, 0, 0, 0, r])), red); o.mark.renderOrder = 8; o.mark.frustumCulled = false; at.add(o.mark); o.mark.visible = false; o.shot.visible = false; o.from = { x: p.x, y: floor + 4, z: p.z };
    },
    move: (o, t) => {
      if (!o.man) return; const s = Cast.player(); if (!s) return; if (t < 0.05 || t < o.fired) o.fired = 0; if (t < 0.05) { o.fly = 0; o.mark.visible = o.shot.visible = o.live = false; }
      const far = Cast.ahead(o), left = far / Math.max(8, s.speed), { all, gun } = o.man, k = Cast.cue(o, t, 4.4); if (far < -60 || far > 200) { o.mark.visible = o.shot.visible = o.live = false; if (!o.fired) all.position.set(0, -1, 0); return; }
      if (Cast.once(o, t, 'say', k >= 0)) { Comic.bubble(Jokes.line('hunter ' + o.hide), () => o.top, 2.6); play('quack'); }
      const up = between(0, 0.5, k), sway = Math.sin(t * 3) * 0.06;
      if (!o.fired) {
        all.position.set(0, (up - 1) * (o.hide === 'blind' ? 1.4 : o.hide === 'outhouse' ? 0 : 0.5), o.hide === 'outhouse' ? up * 1.6 - 0.6 : 0); all.rotation.set(0, sway, 0); gun.rotation.x = -0.5 * up + 0.5 * (1 - up); o.den.rotation.z = 0; o.yard.rotation.z = 0;
        // The target trails after the player, then settles on its spot
        const near = left < 3.7 && left > 0; o.mark.visible = near && !s.crashed; if (near) { const lock = between(3, 1.9, left), dx = s.x - o.x, dz = s.z - o.z, x = dx * Math.cos(o.heading) + dz * Math.sin(o.heading); o.mark.position.set(mix(x, 0, lock), mix(s.y - o.base, 0, lock), 0); o.mark.rotation.z = (1 - lock) * t * 2; o.mark.scale.setScalar(mix(1.7, 1, lock) * (1 + 0.08 * Math.sin(t * (lock > 0.95 ? 30 : 12)))); o.mark.material.opacity = 0.55 + 0.45 * lock; if (Cast.once(o, t, 'beep', lock > 0.95)) play('lock'); }
        if (left < LOCK && left > 0) { o.fired = t; o.fly = Math.max(0.5, left); play('blam'); Comic.burst(['BLAM!', 'KABOOF!', 'FWOOMP!'][Math.abs(Math.round(o.home.z)) % 3], { x: o.from.x, y: o.from.y + 5, z: o.from.z }, { size: 1.05, color: '#e8604a' }); for (let i = 0; i < 3; i++) globalThis.sendIt?.world?.sparkle(o.from.x, o.from.y + i * 0.5, o.from.z, 0xf6efe0); }
        o.shot.visible = o.live = false; return;
      }
      // Fired: up through the target just as the player gets there, then off into the distance. He goes the other way.
      const u = (t - o.fired) / o.fly, back = t - o.fired, K = between(0, 0.7, back), hop = Math.sin(Math.min(1, back / 0.7) * Math.PI);
      o.live = u > 0.9 && u < 1.16; o.shot.visible = u < 2.6; o.shot.position.set(mix(o.from.x, o.home.x, u), mix(o.from.y, o.home.base, u) + 2.2 * Math.sin(Math.min(1, u) * Math.PI) - Math.max(0, u - 1) ** 2 * 7, mix(o.from.z, o.home.z, u)); o.shot.rotation.set(t * 6, t * 4, t * 3);
      o.mark.visible = u < 1.05 && !s.crashed; o.mark.position.set(0, 0, 0); o.mark.scale.setScalar(1.05); o.mark.material.opacity = 1;
      const slide = o.hide === 'outhouse' ? 5 : 3; all.position.set(0, hop * 1.6, (o.hide === 'outhouse' ? 1 : 0) - K * slide); all.rotation.set(-K * 6.28 - K * 0.0, 0, 0); if (o.hide !== 'blind') { o.den.position.z = -K * slide; o.den.position.y = hop * 0.8; o.den.rotation.x = -K * (o.hide === 'outhouse' ? 1.45 : 0.5) * (o.hide === 'cow' ? Math.max(0, 1 - back) : 1); }
      if (back > 0.75) { all.rotation.x = -0.9 * Math.exp(-(back - 0.75) * 3); gun.rotation.x = 0.7; }
      if (Cast.once(o, t, 'miss', back > o.fly + 0.35 && !s.crashed)) { Comic.bubble(Jokes.line('missed ' + o.ammo) , () => o.top, 2.4); }
    },
    touches: (o, me) => { if (!o.live) return false; const dx = me.x - o.home.x, dz = me.z - o.home.z, c = Math.cos(o.heading), n = Math.sin(o.heading); return Math.abs(dx * c + dz * n) < 2.7 && Math.abs(dx * n - dz * c) < 4.5 && Math.abs(me.y - o.home.base) < 3.2; }
  };

  // After the finish: justice, in a very small hat
  OBSTACLES.duckWarden = {
    size: { h: 0, r: 0 }, dodge: false, far: 330, bake: false, touches: () => false,
    build: (kit, o, at) => {
      const { ball, box, tube, cone, model, eyes } = Cast(kit), OLIVE = 0x6f7a4a, HEAD = 0x3f7a5a; at.rotation.y = -o.heading; at.scale.setScalar(2);
      const h = hunter(kit, at); h.all.position.set(-1.5, 0, 0); h.all.rotation.y = 0.9; h.gun.visible = false;
      o.duck = model(at, [[ball(0.75, 0.9, 1.05, 1.1, 2), OLIVE, 0, 0.95, 0], [tube(0.17, 0.25, 0.7, 7), HEAD, 0, 1.85, 0.15], [ball(0.38, 0.95, 1, 1), HEAD, 0, 2.3, 0.2], [box(0.42, 0.12, 0.5), kit.TRIM, 0, 2.2, 0.68], ...eyes(0.16, 2.42, 0.48, 0.12, HEAD, 0.6), [tube(0.75, 0.75, 0.08, 14), 0x9a7a4c, 0, 2.62, 0.15], [cone(0.4, 0.55, 8), 0x9a7a4c, 0, 2.9, 0.15], [ball(0.12), kit.TRIM, 0, 2.8, 0.5], [ball(0.13, 1, 1, 0.4), kit.TRIM, -0.35, 1.25, 0.68], ...[-1, 1].flatMap(d => [[box(0.4, 0.1, 0.55), ORANGE, d * 0.3, 0.06, 0.2], [tube(0.06, 0.06, 0.4, 5), ORANGE, d * 0.3, 0.25, 0]]), [box(0.7, 0.9, 0.06), kit.WHITE, -0.6, 1.2, 0.95, -0.2, -0.4]], 1.1, 0, 0); o.duck.rotation.y = -0.7;
    },
    move: (o, t) => { if (!o.duck) return; o.duck.rotation.z = Math.sin(t * 5) * 0.05; const k = Cast.cue(o, t, 4.2); if (Cast.once(o, t, 'say', k >= 0)) { Comic.bubble(Jokes.line('duckWarden'), () => ({ x: o.x + 1, y: o.base + 6.8, z: o.z }), 3.4); play('quack'); } }
  };
  OBSTACLES.hunter.model = hunter;

  // Weather and other moments that need a sound. Not a thing you can hit.
  const CUES = { thunder: [3, () => play('thunder')], rooster: [4, () => play('rooster')], rain: [2, () => play('downpour')], combines: [4, () => play('engine')] };
  OBSTACLES.farmCue = { size: { h: 0, r: 0 }, dodge: false, bake: false, build: () => {}, touches: () => false, move: (o, t) => { const c = CUES[o.does]; if (Cast.once(o, t, 'did', Cast.cue(o, t, c[0]) >= 0)) c[1](o); if (o.says && Cast.once(o, t, 'say', Cast.cue(o, t, c[0]) >= 0)) globalThis.sendIt?.quip?.(o.says, 2.4); } };

  // Sounds of the farm, made the first time a flight starts
  let ready = false;
  News.on('start', () => {
    if (ready || !globalThis.Sound) return; ready = true;
    Sound.add('blam', (n, t) => { n.hiss(t, 0.5, 2600, 350, { vol: 0.9, q: 0.5, attack: 0.001 }); n.hiss(t, 0.7, 700, 240, { vol: 0.8, q: 0.6, attack: 0.002 }); n.tone(t, [[0, 260], [0.16, 60]], { vol: 0.5 }); n.hiss(t + 0.28, 0.9, 800, 320, { vol: 0.22, q: 0.6, attack: 0.05 }); [0.95, 1.12].forEach((d, i) => n.hiss(t + d, 0.05, 2300 - i * 700, 1500 - i * 400, { vol: 0.4, q: 2, attack: 0.002 })); });
    Sound.add('lock', (n, t) => [0, 0.11].forEach(d => n.tone(t + d, [[0, 1180], [0.07, 1180]], { type: 'square', vol: 0.06, low: 2400 })));
    Sound.add('quack', (n, t) => [0, 0.21, 0.38].forEach((d, i) => n.voice(t + d, [[0, 235 - i * 12], [0.03, 270 - i * 15], [0.14, 190]], [[[1100, 1450, 1200], 1, 4], [2500, 0.8], [3600, 0.4]], { vol: 1, breath: 0.25, rough: [52, 0.4], attack: 0.008 })));
    Sound.add('cluck', (n, t) => { for (let i = 0; i < 5; i++) n.voice(t + i * 0.14 + Math.random() * 0.04, [[0, 380], [0.02, 470], [0.065, 300]], [[850, 1, 4], [2100, 0.6]], { vol: 0.6, breath: 0.15, attack: 0.005 }); n.voice(t + 0.78, [[0, 460], [0.1, 900], [0.36, 560]], [[[900, 1500, 1100], 1, 4], [2800, 0.6]], { vol: 0.45, breath: 0.2, rough: [45, 0.3] }); });
    Sound.add('rooster', (n, t) => [[0, 0.14, 480, 620], [0.17, 0.12, 620, 760], [0.31, 0.2, 700, 900], [0.54, 0.95, 980, 560]].forEach(([d, l, a, b]) => n.voice(t + d, [[0, a * 0.85], [0.04, a], [l * 0.7, d > 0.5 ? a * 0.95 : b], [l, b]], [[[950, 1300, 1050], 1, 3], [2600, 0.8], [3700, 0.4]], { vol: 0.27, breath: 0.12, rough: [36, 0.25], attack: 0.015 })));
    Sound.add('oink', (n, t) => [0, 0.24].forEach(d => n.voice(t + d, [[0, 130], [0.07, 210], [0.18, 120]], [[[480, 750, 500], 1, 4], [1500, 0.7], [2700, 0.35]], { vol: 1, breath: 1.2, rough: [47, 0.95], attack: 0.015 })));
    Sound.add('caw', (n, t) => [0, 0.32, 0.64].forEach(d => n.voice(t + d, [[0, 330], [0.05, 390], [0.24, 290]], [[[1200, 1600, 1250], 1, 4], [2500, 0.6], [3500, 0.3]], { vol: 0.72, breath: 0.6, rough: [66, 0.7], attack: 0.015 })));
    Sound.add('whump', (n, t) => { n.knock(t, 260, 0.55); n.hiss(t, 0.24, 1600, 600, { vol: 0.35 }); });
    Sound.add('rustle', (n, t) => { for (let i = 0; i < 7; i++) n.hiss(t + i * 0.09 + Math.random() * 0.03, 0.12, 3200 + Math.random() * 1500, 2200, { vol: 0.1, q: 1.4 }); });
    Sound.add('creak', (n, t) => [0, 0.7].forEach(d => n.tone(t + d, [[0, 620], [0.12, 780], [0.3, 590]], { type: 'triangle', vol: 0.05, wobble: [34, 40] })));
    Sound.add('plane', (n, t) => n.tone(t, [[0, 118], [4.6, 158], [6, 109], [8, 92]], { type: 'sawtooth', vol: 0.12, low: 1500, attack: 3.6, wobble: [27, 9] }));
    Sound.add('downpour', (n, t) => { n.hiss(t, 13, 2600, 2300, { vol: 0.07, q: 0.5, attack: 2 }); n.hiss(t + 9, 14, 2300, 2700, { vol: 0.07, q: 0.5, attack: 3 }); });
  });
  News.on('crash', ({ why }) => { const s = { hunter: 'quack', pivot: 'sploosh', barn: 'cluck', combines: 'engine' }[why]; if (s) play(s); });
}

// Every way to go out, and what everyone says about it. Each crash line ends with a real tip.
{
  const ROUND = 'Follow the diamonds around it.', HOP = 'Pull both toggles about a second before it to hop over.', DIVE = 'Pull both early, then let go fast to dive under it.', RED = 'When the red target settles, be somewhere else. The diamonds know where.';
  Jokes.crashes('hunter', [['Duck season', `You didn't. ${RED}`], ['Bagged', `He's having you stuffed. ${RED}`], ['Not a duck', `The paperwork will take months. ${RED}`], ['Everything and the kitchen sink', `Check behind you. ${RED}`], ['World record duck', `Ninety kilos, two-stroke. ${RED}`], ['He finally got one', `He's calling his brother right now. ${RED}`]]);
  Jokes.crashes('windpump', [['Fan mail', `It was addressed to you. ${ROUND}`], ['Wrong prop', `Yours is the one behind you. ${ROUND}`], ['Renewable energy', `You were neither. ${ROUND}`], ['A hundred years old', `And undefeated. ${ROUND}`]]);
  Jokes.crashes('scarecrow', [['Outstanding in his field', `You, less so. ${ROUND}`], ['It works on pilots too', `The crows are taking notes. ${ROUND}`], ['A hug, at last', `He's waited since spring. ${ROUND}`], ['The last straw', `There was a lot of it. ${ROUND}`]]);
  Jokes.crashes('silo', [['Silo mentality', `You went right into it. ${ROUND}`], ['Rang the dinner bell', `Nine cows are now walking home. ${ROUND}`], ['Against the grain', `And the steel around it. ${ROUND}`], ['Missile, meet silo', `Wrong kind. ${ROUND}`]]);
  Jokes.crashes('cropDuster', [['Dusted', 'He waved first. Follow the diamonds around the plane.'], ['Now 40% fewer weeds', 'And you smell of lemon. Follow the diamonds around the plane.'], ['Right of way, wrong day', 'He has two wings. You have one. Follow the diamonds around him.']]);
  Jokes.crashes('pivot', [['Rinsed', `And repeated. ${HOP}`], ['You\'ll grow', `Two inches by Thursday. ${HOP}`], ['Laundry and shower', `Both done by six. ${HOP}`], ['Watered down', `${HOP} The timing is the whole trick.`]]);
  Jokes.crashes('barn', [['Couldn\'t hit it, they said', `The broad side of a barn. ${DIVE}`], ['The door was right there', `It's a big door. ${DIVE}`], ['Raised in a barn', `Lowered in one too. ${DIVE}`], ['The owl saw everything', `It was not impressed. ${DIVE}`]]);
  Jokes.crashes('barnSide', [['Knock knock', 'Nobody expected you there. Aim for the middle of the doors.'], ['Side entrance', 'There isn\'t one. Well, there is now. Aim for the middle of the doors.'], ['Broad side: found', 'Aim for the middle, and keep your hands even as you dive.']]);
  Jokes.crashes('conveyor', [['Processed', `Best before Friday. ${DIVE}`], ['Now in cereal', `Collect all four. ${DIVE}`], ['Quality control', `You were rejected. ${DIVE}`], ['Grain of truth', `You were too high. ${DIVE}`]]);
  Jokes.crashes('combines', [['Harvested', `Early, but he'll take it. ${HOP}`], ['Baled', `Tied with real twine. ${HOP}`], ['Cut in one pass', `Four hundred horsepower, no regrets. ${HOP}`], ['Reaped', `You know what you sowed. ${HOP}`]]);
  Jokes.lines('clear pivot', ['Dry socks!', 'Didn\'t need a shower anyway', 'Sprinkler: skipped']); Jokes.lines('clear barn', ['Barnstormed!', 'You WERE raised in a barn', 'The owl gives it a six']); Jokes.lines('clear conveyor', ['Not today, cereal', 'Under the corn belt', 'Limbo, farm rules']); Jokes.lines('clear combines', ['Missed the harvest!', 'You reap what you hop', 'They didn\'t even look up']);
  Jokes.lines('hunter blind', ['Biggest duck I ever saw!', 'Hold still, ducky', 'That duck has a motor!', 'It\'s wearing SHOES?', 'Shhh. It doesn\'t suspect a thing.', 'Dinner for forty!']);
  Jokes.lines('hunter bale', ['Just a hay bale. With a hat.', 'Nobody here but us hay', 'Hay there', 'Bales can\'t blink. Don\'t blink.', 'This is the itchiest plan yet']);
  Jokes.lines('hunter cow', ['Moo. I mean, quack.', 'Moo? Moo.', 'I rented this by the hour', 'The other cows suspect nothing', 'Do NOT ask about the back half']);
  Jokes.lines('hunter outhouse', ['It\'s all I had left!', 'Occupied! By JUSTICE!', 'You interrupted me, duck', 'I came prepared. For something else.', 'This ends here. In the outhouse.']);
  Jokes.lines('missed turnip', ['That was my good turnip!', 'It dodged! Ducks dodge now?', 'Turnip for what', 'I grew that one from a baby', 'Wind. Definitely wind.']);
  Jokes.lines('missed pumpkin', ['There goes the pie', 'That won a ribbon!', 'Dang duck!', 'Halloween\'s cancelled', 'I should have led it more']);
  Jokes.lines('missed boot', ['I was wearing that!', 'My sock is wet now', 'If you find a boot, it\'s mine', 'Come back here! Slowly! I\'ve got one shoe!', 'My wife said buy glasses']);
  Jokes.lines('missed sink', ['I needed that sink', 'The dishes will have to wait', 'That\'s it. I\'m going fishing.', 'How do I explain the kitchen?', 'Fine! You win, duck!']);
  Jokes.lines('duckWarden', ['Sir. Does THAT look like a duck to you?', 'One sink, one boot, no permit.', 'We\'ve talked about this, sir.', 'That is a grown adult on a leafblower.', 'Ducks are smaller. I would know.', 'I\'ll need the outhouse as evidence.']);
  Jokes.lines('scarecrow', ['Take me with you', 'I have one job', 'Is that thing straw-powered?', 'They pay me in crows', 'Nice cage. Mine\'s a stick.', 'I\'d wave, but']);
  Jokes.lines('baler', ['Where\'d the wagon go?', 'Heads up!', 'Catch!', 'It\'s supposed to do that']);
  Jokes.lines('cropDuster', ['Close your mouth!', 'It\'s organic! Mostly!', 'New bug. Big one.', 'You missed a spot!']);
  Jokes.lines('pig', ['Told them', 'So many people owe favors now', 'I identified as cargo', 'Don\'t mention breakfast', 'Lessons were expensive']);
  Jokes.lines('twister', ['I can see my barn from here!', 'Best thermal of my life', 'Tell the herd I made it']);
  // Passing thoughts, on this level only
  Jokes.lines('quiet farm', ['It smells like money. It\'s manure.', 'You waved at a scarecrow. Again.', 'The neighbor\'s field looks softer. It always does.', 'Every cow is pointing the same way. They know something.', 'You can see four counties and one tractor', 'Someone down there is explaining you to a horse', 'The farmer waved! With most of his fingers.', 'You know nothing about soil, but you\'re nodding', 'Knee-high by the Fourth. You\'re about even.', 'That\'s not a runway, that\'s soybeans', 'You\'ve been out-climbed by a buzzard', 'Best launch field in the county. Don\'t tell anyone.', 'You promised the farmer you\'d stay high. Define high.', 'A rooster is judging your takeoff', 'If the engine quits, aim for the pie stand']);
}
