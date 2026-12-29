// Who and what is in the red rock canyon: rafters, rocks that shouldn't be standing, a highliner, a rope swinger, somebody's 4x4,
// tumbleweeds, a family of boulders, two rams with a disagreement, and a roadrunner. See README.md for what each part does.
{
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const RED = 0xc95f45, HORN = 0xe0c39a, SKINS = [0xe0a878, 0x8a5a3c, 0xf0c8a0, 0xb87b50];
  const never = () => false, play = (name, o) => globalThis.Sound?.play(name, o), line = o => o.y ?? (o.y = COURSES.canyon().near(o.home?.x ?? o.x, o.home?.z ?? o.z).y);
  // Meters right of where it was placed (a), and ahead of it (b), turned into world directions
  const across = (o, a, b = 0) => [Math.cos(o.heading) * a + Math.sin(o.heading) * b, Math.sin(o.heading) * a - Math.cos(o.heading) * b];
  const far = (kit, o, at, dist, wide = 40) => { at.boundingSphere = new kit.T.Sphere(new kit.T.Vector3(o.x, 10, o.z), wide); kit.course.show?.(at, -1e9, dist); };
  const talk = (o, t, name, when, key, up, secs = 2.6, x = 0, z = 0) => { if (!Cast.once(o, t, name, when)) return false; Comic.bubble(Jokes.line(key), () => ({ x: o.x + x, y: o.base + up, z: o.z + z }), secs); return true; };
  // Loose rock in layers, from the level's own material
  const rock = (kit, parent, parts, x = 0, y = 0, z = 0) => { const { T, art } = kit, g = kit.join(parts.map(([s, ...at]) => [s, RED, ...at])), o = new T.Group(), body = new T.Mesh(g, art.banded); body.castShadow = true; o.add(body, new T.Mesh(g, art.outline(0.0042, { most: 0.3 }))); o.position.set(x, y, z); parent.add(o); return o; };
  const cord = (T, r, from, to) => { const a = new T.Vector3(...from), b = new T.Vector3(...to), d = b.clone().sub(a), g = new T.CylinderGeometry(r, r, d.length(), 5); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g; };

  // The walls themselves. Checked just before you'd touch them, so the pilot stops at the rock instead of on top of it.
  OBSTACLES.canyonWall = {
    size: { h: 0, r: 0 }, dodge: false, bake: false, bang: 'CRUNCH!', build: (kit, o) => { o.ground = kit.height; },
    touches: (o, me, s) => { if (!o.ground || s.ground || me.z > -240) return false; const [c, n] = [Math.cos(s.heading), Math.sin(s.heading)]; return [[1.3, 0], [-1.3, 0], [0, 1.6]].some(([a, b]) => o.ground(me.x + c * a + n * b, me.z + n * a - c * b) > me.y + 0.6); }
  };

  // A raft full of people who paid for a quiet trip
  OBSTACLES.raft = {
    size: { h: 3.6, r: 3 }, far: 420, bake: false, bang: 'SPLASH!',
    build: (kit, o, at) => {
      const { T, MAIN, WHITE, TRIM, INK } = kit, { ball, box, tube, model, person } = Cast(kit), hull = [0x3f8f92, MAIN, TRIM][(o.look || 0) % 3]; at.rotation.y = -o.heading + 0.25 * Math.sign(o.side); at.scale.setScalar(1.45); o.all = new T.Group(); at.add(o.all);
      const roll = (l, x, z, ry) => [new T.CapsuleGeometry(0.42, l, 3, 9).rotateX(Math.PI / 2), hull, x, 0.35, z, 0, ry, 0], seat = (x, z, i) => person({ shirt: [MAIN, TRIM, 0x7b57a8, 0x5e9a5f][(i + (o.look || 0)) % 4], hat: [WHITE, 0x3f8f92, MAIN][i % 3], face: SKINS[i % 4], hands: [[-0.35, 0.8, 0.45], [0.35, 0.95, 0.35]], x, y: 0.55, z });
      model(o.all, [roll(4, -1.15, 0, 0), roll(4, 1.15, 0, 0), [new T.CapsuleGeometry(0.42, 1.5, 3, 9).rotateZ(Math.PI / 2), hull, 0, 0.5, 2.3], [new T.CapsuleGeometry(0.42, 1.5, 3, 9).rotateZ(Math.PI / 2), hull, 0, 0.5, -2.3], [box(1.8, 0.12, 4), INK, 0, 0.3, 0], ...[-0.7, 0.8].map(z => [tube(0.28, 0.28, 2, 8), WHITE, 0, 0.5, z, 0, 0, Math.PI / 2]), ...seat(-0.75, 0.9, 0), ...seat(0.75, 0.9, 1), ...seat(-0.75, -0.6, 2), ...seat(0, -2, 3)]);
      o.oars = [[-1.2, 1.2], [1.2, 1.2], [-1.2, -0.3]].map(([x, z]) => model(o.all, [[tube(0.05, 0.05, 2.4, 5), INK, 0, 0, 0], [box(0.4, 0.8, 0.08), TRIM, 0, -1.4, 0]], x, 1.2, z));
    },
    move: (o, t) => { if (!o.all) return; o.base = o.home.base + Math.sin(t * 1.3 + o.home.z) * 0.13; o.all.rotation.set(Math.sin(t * 1.2) * 0.05, Math.sin(t * 0.5 + o.home.z) * 0.2, Math.sin(t * 0.9) * 0.06); o.oars.forEach((a, i) => { a.rotation.x = Math.sin(t * 2.2 + (i === 1 ? 1.4 : 0)) * 0.7; a.rotation.z = (i % 2 ? 1 : -1) * 0.35; }); talk(o, t, 'say', Cast.cue(o, t, 3.6) >= 0, 'raft', 4.4); }
  };

  // It has stood like that for a million years. It was waiting for you.
  OBSTACLES.balancedRock = {
    size: { h: 23, r: 3 }, bake: false, bang: 'CLUNK!',
    build: (kit, o, at) => {
      const { T, lump } = kit, { ball } = Cast(kit), neck = o.h - 6.5, spin = o.home ? 0 : o.z, col = new T.CylinderGeometry(1.15, 3.1, neck + 3, 9, 7), a = col.attributes.position;
      for (let i = 0; i < a.count; i++) { const k = 1 + 0.14 * Math.sin(a.getY(i) * 1.7 + spin) + 0.08 * Math.sin(Math.atan2(a.getZ(i), a.getX(i)) * 3 + a.getY(i)); a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); }
      rock(kit, at, [[col, 0, neck / 2 - 1.5, 0]]); at.rotation.y = -o.heading; o.neck = neck;
      o.top = rock(kit, at, [[lump(3.6, 2, 0.14, 0.86), 0, 2.9, 0], [ball(0.5, 1, 0.8, 1), -0.6, 6, 0.4], [ball(0.28), -0.6, 6.6, 0.3]], 0, neck, 0); far(kit, o, at, 650, 26);
    },
    // Teeters as you come, and goes over sideways, away from the route, once you're by
    move: (o, t) => {
      if (!o.top) return; const d = Cast.ahead(o), near = t > 0.1 ? ease(75, 10, d) : 0, way = Math.sign(o.side); if (Cast.once(o, t, 'go', d < 3 && t > 0.1)) { o.fell = t; play('crumble'); } if (t < 0.1 || t < o.fell) o.fell = undefined;
      const f = o.fell === undefined ? 0 : t - o.fell; o.top.rotation.z = Math.sin(t * 3.1 + o.home.z) * 0.085 * near * (f ? 0 : 1) - way * Math.min(2.6, f * f * 1.5); const drop = Math.max(0, f - 0.7); o.top.position.set(way * Math.min(16, f * f * 2.2), Math.max(-6, o.neck + Math.min(0, 1.2 - 9 * drop * drop) * (drop > 0)), 0);
      if (Cast.once(o, t, 'land', f > 1.6)) { Cast.splash(o.x + across(o, way * 6)[0], o.z + across(o, way * 6)[1], 70, 9); globalThis.sendIt?.quip?.(Jokes.line('toppled'), 2.2); }
      talk(o, t, 'say', d < 48 && d > 10 && t > 0.1, 'balanced', o.h + 2);
    }
  };

  // Someone walking a strap between the walls. Go under the strap.
  GATES.highline = {
    kind: 'dive', edge: 5.6, bake: false, ahead: 'Somebody\'s walking a highline. Dive under it',
    build: (kit, g, at) => {
      const { T, MAIN, TRIM, WHITE, INK, course } = kit, { model, box, tube, ball } = Cast(kit), y = g.edge + 0.25, [L, R] = [-1, 1].map(s => s * (course.foot(g.z, s) + 3)), parts = [[box(R - L, 0.2, 0.34), TRIM, (L + R) / 2, y, 0]];
      for (let x = -40; x <= 40; x += 8) if (Math.abs(x) > 3) parts.push([box(0.9, 1.1, 0.06), (x / 8) % 2 ? MAIN : WHITE, x, y - 0.55, 0]); for (const x of [L, R]) parts.push([ball(0.9), INK, x, y, 0]); model(at, parts); far(kit, g, at, 620, 50);
    }
  };
  OBSTACLES.highliner = {
    size: { h: 0, r: 0 }, dodge: false, bake: false, touches: never,
    build: (kit, o, at) => {
      const { MAIN, WHITE, TRIM, INK } = kit, { model, box, tube, ball, eyes } = Cast(kit), skin = 0xe0a878; at.rotation.y = -o.heading; o.all = new kit.T.Group(); at.add(o.all); o.all.position.y = line(o) + 5.95 - o.base; o.all.scale.setScalar(1.5); o.up = line(o) + 6 - o.base;
      model(o.all, [[ball(0.33, 1, 1.35, 0.75), MAIN, 0, 1.75, 0], [ball(0.27), skin, 0, 2.5, 0], [ball(0.3, 1.1, 0.8, 1.1), 0x6b4a3a, 0, 2.66, -0.06], [ball(0.17), 0x6b4a3a, 0, 3, -0.1], [box(0.5, 0.09, 0.5), TRIM, 0, 2.62, 0.03], ...eyes(0.1, 2.5, 0.21, 0.07, skin, 0), [tube(0.13, 0.15, 0.95, 6), 0x3f5f8f, -0.12, 0.9, 0.12, 0.12], [tube(0.13, 0.15, 0.95, 6), 0x3f5f8f, 0.12, 0.9, -0.12, -0.12], [box(0.2, 0.12, 0.42), skin, -0.12, 0.38, 0.25], [box(0.2, 0.12, 0.42), skin, 0.12, 0.38, -0.12]]);
      o.arms = [-1, 1].map(s => model(o.all, [[tube(0.08, 0.1, 1, 6).translate(0, 0.5, 0), MAIN], [ball(0.12), skin, 0, 1.05, 0]], s * 0.28, 2.05, 0));
    },
    move: (o, t) => { if (!o.all) return; const d = Cast.ahead(o), scare = t > 0.1 ? ease(40, 8, d) : 0; o.all.rotation.z = Math.sin(t * 1.4) * 0.07 + Math.sin(t * 6.5) * 0.24 * scare; o.arms.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * (1.35 + Math.sin(t * (2 + scare * 9) + i * 2) * (0.2 + 0.7 * scare)); }); talk(o, t, 'say', Cast.cue(o, t, 4.4) >= 0, 'highliner', o.up + 5.2, 3); }
  };

  // Swings right across the canyon. Meet in the middle for a high five.
  OBSTACLES.ropeSwing = {
    size: { h: 2, r: 1.5 }, dodge: false, bake: false,
    build: (kit, o, at) => {
      const { T, WHITE, INK, TRIM, course, MAIN } = kit, { model, person, tube } = Cast(kit), y = o.pivot = line(o) + 33, [L, R] = [-1, 1].map(s => s * (course.foot(o.z, s) + 5)); at.rotation.y = -o.heading;
      o.still = new T.Group(); at.parent.add(o.still); o.still.position.set(o.x, 0, o.z); o.still.rotation.y = -o.heading; model(o.still, [[cord(T, 0.11, [L, y + 3, 0], [0, y, 0]), INK], [cord(T, 0.11, [0, y, 0], [R, y + 3, 0]), INK]]); far(kit, o, o.still, 420, 45);
      o.all = new T.Group(); at.add(o.all); model(o.all, [[tube(0.07, 0.07, 32, 4), WHITE, 0, 17, 0], ...person({ shirt: 0x5e9a5f, hat: MAIN, face: 0xb87b50, hands: [[-0.15, 1.7, 0.1], [0.75, 1.2, 0.2]] })]); o.all.scale.setScalar(1); far(kit, o, at, 420, 45);
    },
    move: (o, t, at) => { if (!o.all) return; const a = 0.62 * Math.sin(t * 1.15), [x, z] = across(o, Math.sin(a) * 33); o.x = o.home.x + x; o.z = o.home.z + z; o.base = o.pivot - Math.cos(a) * 33; at.rotation.z = a; talk(o, t, 'say', Cast.cue(o, t, 3.4) >= 0, 'swinger', 2.4, 2.4); },
    touches: (o, me) => Math.hypot(me.x - o.x, me.y - o.base - 0.6, me.z - o.z) < 2.6,
    bump: (o, { s, me, say, add, sparkle, tell }) => { o.gone = true; add(40); say('High five! +40', 1.8); Comic.burst('SMACK!', { x: me.x, y: me.y + 2, z: me.z }, { color: '#f0328a' }); sparkle(me.x, me.y + 1, me.z, 0xffe03a); s.bankRate += 0.5; play('bonk'); tell('bump', { type: 'ropeSwing' }); }
  };

  // The trail was rated "moderate". The winch line goes all the way across. Hop over it.
  GATES.winchCable = {
    kind: 'hop', edge: -0.5, bake: false, ahead: 'That\'s a winch cable. Hop over it',
    build: (kit, g, at) => {
      const { T, INK, MAIN, WHITE, TRIM, L, course } = kit, { model, box, ball, tube } = Cast(kit), y = g.edge, R = course.foot(g.z, 1) + 4, parts = [[box(R + 26, 0.16, 0.16), INK, (R - 26) / 2, y, 0], [ball(2.4, 1, 1.2, 1), RED, R - 3, y - 0.6, 0]];
      for (let i = -3; i <= 4; i++) parts.push(i % 2 ? [box(1.5, 1.5, 0.1), MAIN, i * 7, y - 0.8, 0] : [ball(0.5), WHITE, i * 7, y, 0]); model(at, parts); far(kit, g, at, 620, 50);
    }
  };
  OBSTACLES.stuckTruck = {
    size: { h: 0, r: 0 }, dodge: false, bake: false, touches: never,
    build: (kit, o, at) => {
      const { T, MAIN, WHITE, TRIM, INK, lump } = kit, { model, box, tube, ring, person, ball } = Cast(kit); at.rotation.y = -o.heading; const y = line(o) - 1 - o.base, X = o.X = -29; o.up = y;
      rock(kit, at, [[lump(9, 2, 0.16, 0.5), X - 6.5, y - 4.6, 0], [lump(6, 1, 0.2, 1.6), X - 7, y - 11, 1]]);
      o.all = new T.Group(); o.all.position.set(X, y, 0); at.add(o.all); const wheel = (x, z) => [[tube(0.95, 0.95, 0.7, 12), INK, x, -0.1, z, Math.PI / 2], [tube(0.4, 0.4, 0.76, 7), WHITE, x, -0.1, z, Math.PI / 2]];
      model(o.all, [[box(6.2, 1.2, 2.6), TRIM, 0, 1, 0], [box(3, 1.3, 2.4), TRIM, -1.4, 2.2, 0], [box(0.12, 1, 2.1), 0x9ad6d0, 0.2, 2.2, 0, 0, 0, -0.15], [box(1.8, 0.9, 2.5), 0x9ad6d0, -1.3, 2.3, 0], [box(0.4, 0.6, 2.9), INK, 3.2, 0.6, 0], [ball(0.32), WHITE, 3.15, 1.2, 0.8], [ball(0.32), WHITE, 3.15, 1.2, -0.8], [box(3.2, 0.14, 2.6), INK, -1.4, 3, 0], [box(1.4, 0.6, 1.5), MAIN, -1.6, 3.4, 0], [tube(0.9, 0.9, 0.5, 12), INK, -3.4, 1.5, 0, 0, 0, Math.PI / 2], ...[-2, 2].flatMap(x => [...wheel(x, 1.35), ...wheel(x, -1.35)])]);
      model(at, person({ shirt: 0x3a9bb0, hat: MAIN, hands: [[-0.55, 1.6, 0.1], [0.55, 1.6, 0.1]] }).map(([g, c, a, b, d, ...r]) => [g, c, a + X - 6.5, b + y + 0.4, d + 2.4, ...r])); far(kit, o, at, 620, 50);
    },
    move: (o, t) => { if (!o.all) return; o.all.rotation.z = -0.3 + Math.sin(t * 1.5) * 0.13; const [x, z] = across(o, o.X + 8); talk(o, t, 'say', Cast.cue(o, t, 4.6) >= 0, 'stuckTruck', o.up + 6, 3, x, z); }
  };

  // Tumbleweeds. They come bouncing up the slot at you, light as anything, and they stick to everything.
  OBSTACLES.tumbleweed = {
    size: { h: 3, r: 1.5 }, far: 330, bake: false,
    build: (kit, o, at) => { const { T } = kit, { model, ring } = Cast(kit), parts = []; for (let i = 0; i < 11; i++) parts.push([ring(1.35 - (i % 3) * 0.18, 0.09, 9), [0xb99a62, 0xd0b478, 0x8f7748][i % 3], Math.sin(i * 2) * 0.15, Math.cos(i * 3) * 0.15, 0, i * 1.3, i * 0.9, i]); o.ball = model(at, parts); o.ball.scale.setScalar(1.35); o.floor = kit.height; },
    move: (o, t) => {
      if (!o.ball) return; const d = Cast.ahead(o), b = t > 0.1 ? clamp(d, -20, 90) * 0.45 : 40, [, z] = across(o, 0, b); o.z = o.home.z + z; o.x = COURSES.canyon().bend(o.z) + o.side * (Math.cos(o.heading) < 0 ? -1 : 1);
      const low = 4 + 1.6, hop = Math.abs(Math.cos(b * 0.115 * Math.PI)); o.base = low + (line(o) - low + 0.6) * hop ** 0.8 * (b < 34 ? 1 : 0.6); o.ball.rotation.set(-t * 5, 0.4, 0); if (Cast.once(o, t, 'go', d < 60 && t > 0.1)) play('tumble');
    },
    touches: (o, me) => Math.hypot(me.x - o.x, me.y - o.base, me.z - o.z) < 2.6,
    bump: (o, { s, me, say, sparkle, tell }) => { o.gone = true; for (let i = 0; i < 3; i++) sparkle(me.x, me.y + i * 0.5, me.z, 0xd0b478); s.bankRate -= Math.sign(o.side) * 1.1; say(Jokes.line('tumbled'), 2); Comic.burst('POOF!', { x: me.x, y: me.y + 2, z: me.z }, { color: '#d0a050' }); play('tumble'); tell('bump', { type: 'tumbleweed' }); }
  };

  // A family of boulders comes rolling up the slot. They meet you right at the gate, however fast you fly.
  GATES.boulders = { kind: 'hop', edge: -0.7, bake: false, ahead: 'Is that rumbling? Boulders! Hop over them', build: () => {} };
  OBSTACLES.boulderRoll = {
    size: { h: 0, r: 0 }, dodge: false, bake: false, touches: never,
    build: (kit, o, at) => {
      const { T, lump, WHITE, INK, TRIM } = kit, { model, ball, box, cone, tube } = Cast(kit), top = line(o) - 0.7, low = o.base, R = (top - low) / 2; o.R = R;
      o.rocks = [[0, 0, R], [-9.2, 3, R * 0.86], [9.4, 2, R * 0.9]].map(([x, b, r], i) => { const g = new T.Group(); at.add(g); const m = rock(kit, g, [[lump(r, 2, 0.09, 1)]]); return { g, m, x, b, r }; });
      const skin = 0x7fa05a; o.lizard = new T.Group(); at.add(o.lizard); o.lizard.scale.setScalar(1.7); model(o.lizard, [[ball(0.36, 1, 0.8, 1.7), skin, 0, 0.8, 0], [ball(0.3, 1, 0.8, 1.3), skin, 0, 1.25, 0.6], [ball(0.12), WHITE, -0.18, 1.45, 0.75], [ball(0.12), WHITE, 0.18, 1.45, 0.75], [ball(0.06), INK, -0.2, 1.46, 0.85], [ball(0.06), INK, 0.2, 1.46, 0.85], [box(0.62, 0.1, 0.12), TRIM, 0, 1.55, 0.6], [cone(0.2, 1.7, 6), skin, 0, 0.75, -1.2, -1.4]]);
      o.legs = [[-0.28, 0.4], [0.28, 0.4], [-0.28, -0.35], [0.28, -0.35]].map(([x, z]) => model(o.lizard, [[tube(0.08, 0.08, 0.7, 5).translate(0, -0.35, 0), skin]], x, 0.7, z)); far(kit, o, at, 420, 60);
      // The flight's clock stops at a crash, so this runs on the picture's: they bounce back off you, out of the camera's way
      let since = null; o.rocks[0].m.children[0].onBeforeRender = (_, __, cam) => { if (!cam.isPerspectiveCamera) return; const now = kit.art.clock.value; if (!Cast.player()?.crashed) { since = null; if (o.kick) { o.kick = 0; at.position.z = o.z; at.position.x = o.x; } return; } since ??= now; o.kick = Math.min(45, (now - since) * 16); const [x, z] = across(o, 0, o.kick); at.position.set(o.x + x, at.position.y, o.z + z); };
    },
    move: (o, t) => {
      if (!o.rocks) return; const C = COURSES.canyon(), d = t > 0.1 ? Cast.ahead(o) : 200, b = clamp(d, -40, 130) * 0.85;
      for (const k of o.rocks) { const z = o.home.z - (b + k.b) * (Math.cos(o.heading) < 0 ? -1 : 1), x = C.bend(z) + k.x * (Math.abs(k.x) > 1 ? 1 : 0), y = k.r - 0.15 + Math.abs(Math.sin(b * 0.21 + k.x)) * 0.5 * (d > 8 || d < -8 ? 1 : 0); k.g.position.set(x - o.x, y, z - o.z); k.m.rotation.x = -(b + k.b) / k.r; }
      const p = o.rocks[0].g.position; o.lizard.position.set(p.x, p.y + o.R - 0.3, p.z); o.legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 22 + i * Math.PI / 2 * 3) * 0.8; }); o.lizard.rotation.y = Math.sin(t * 3) * 0.2;
      if (Cast.once(o, t, 'roll', d < 85 && t > 0.1)) play('boulders'); if (Cast.once(o, t, 'say', d < 62 && t > 0.1)) Comic.bubble(Jokes.line('lizard'), () => ({ x: o.x + o.lizard.position.x, y: o.base + o.lizard.position.y + 4, z: o.z + o.lizard.position.z }), 2.6);
    }
  };

  // Lunch on top of the giant arch
  OBSTACLES.archPicnic = {
    size: { h: 0, r: 0 }, dodge: false, bake: false, touches: never,
    build: (kit, o, at) => { const { MAIN, WHITE, TRIM } = kit, { model, person, box, ball } = Cast(kit); at.rotation.y = -o.heading; o.up = 56.5 - o.base; at.scale.setScalar(1); o.all = new kit.T.Group(); o.all.position.set(0, o.up, 4.5); o.all.scale.setScalar(2.1); at.add(o.all); model(o.all, [...person({ shirt: MAIN, hat: TRIM, hands: [[-0.5, 1.6, 0.2], [0.45, 0.7, 0.4]], x: -0.9 }), ...person({ shirt: 0x3f8f92, hat: WHITE, face: 0x8a5a3c, x: 0.8, hands: [[-0.4, 0.8, 0.4], [0.5, 1.6, 0.2]] }), [box(0.6, 0.45, 0.45), MAIN, 1.9, 0.25, 0], [ball(0.16), TRIM, 0, 0.2, 0.3]]); far(kit, o, at, 420, 70); },
    move: (o, t) => { const d = Cast.ahead(o); if (t > 0.1 && talk(o, t, 'say', d < 95 && d > 0, 'arch', 50, 2.8)) play('fanfare'); if (Cast.once(o, t, 'thru', t > 0.1 && d < -6)) globalThis.sendIt?.quip?.(Jokes.line('clear arch'), 2.4); }
  };

  // A stone bridge with two rams on it, still settling something
  GATES.ramBridge = {
    kind: 'dive', deep: true, edge: 5.6, bake: false, ahead: 'Stone bridge ahead. Dive under the argument',
    build: (kit, g, at) => {
      const { T, art, L } = kit, y = g.edge + 3.1, path = t => { const u = t * 2 - 1; return [u * 54, y - 9 * u ** 4, 0]; }, shape = kit.join([[art.sweepRock(path, t => 2.75 + 5 * Math.abs(t * 2 - 1) ** 2.5, 20, 8), L.land[3], 0, 0, 0]]), body = new T.Mesh(shape, art.redRock); body.castShadow = true; at.add(body, new T.Mesh(shape, art.outline(0.0036, { most: 0.6 }))); far(kit, g, at, 900, 60);
    }
  };
  OBSTACLES.duel = {
    size: { h: 0, r: 0 }, dodge: false, bake: false, touches: never,
    build: (kit, o, at) => {
      const { T, INK, WHITE, MAIN, TRIM } = kit, { model, ball, tube, ring, eyes } = Cast(kit), FUR = 0xa9775a; at.rotation.y = -o.heading; o.up = line(o) + 11.2 - o.base;
      o.rams = [-1, 1].map(s => { const g = new T.Group(), b = new T.Group(); at.add(g); g.add(b); g.rotation.y = -s * Math.PI / 2; g.scale.setScalar(1.75); model(b, [[ball(0.62, 0.85, 0.9, 1.5, 2), FUR, 0, 1.35, 0], [ball(0.4, 0.9, 0.9, 0.6), WHITE, 0, 1.4, -0.75], [ball(0.36, 0.85, 1.2, 0.9), FUR, 0, 1.85, 0.8, 0.5], [ball(0.32, 0.85, 0.9, 1.25), FUR, 0, 2.15, 1.15], [ball(0.2, 1, 0.9, 1), WHITE, 0, 2.02, 1.5], ...eyes(0.17, 2.25, 1.35, 0.09, FUR, 0.6), ...[-1, 1].map(d => [ring(0.36, 0.13, 12), HORN, d * 0.36, 2.25, 0.92, 0, Math.PI / 2 + d * 0.3, 0]), [tube(0.31, 0.31, 0.1, 10), s > 0 ? MAIN : TRIM, 0, 1.75, 0.62, 1.1]]);
        const legs = [[-0.28, 0.5], [0.28, 0.5], [-0.28, -0.5], [0.28, -0.5]].map(([x, z]) => model(b, [[tube(0.1, 0.08, 1, 6).translate(0, -0.5, 0), FUR], [ball(0.12, 1, 0.8, 1.2), INK, 0, -1, 0.02]], x, 1.05, z)); return { g, b, legs, s }; }); far(kit, o, at, 620, 40);
    },
    move: (o, t) => {
      if (!o.rams) return; const EVERY = 3.4, u = t % EVERY, run = ease(1.1, 1.75, u) ** 2 * (1 - ease(1.8, 3.1, u)), hit = u > 1.76 && u < 1.95, d = Cast.ahead(o);
      for (const { g, b, legs, s } of o.rams) { g.position.set(s * (9.5 - 6.4 * run), o.up, 0); const go = u > 1.1 && u < 1.76, back = u > 1.85 && u < 3; b.position.y = go ? Math.abs(Math.sin(u * 20)) * 0.3 : 0; b.rotation.x = u > 1.55 && u < 1.95 ? 0.35 : u < 1 ? Math.sin(u * 9) * 0.05 : 0; legs.forEach((l, i) => { l.rotation.x = go ? Math.sin(u * 26 + i * 2) * 0.8 : back ? Math.sin(u * 12 + i * 2) * 0.35 : i === 1 && u < 1 ? Math.max(0, Math.sin(u * 12)) * 0.7 : 0; }); }
      const turn = Math.floor(t / EVERY); if (hit && o.last !== turn && t > 0.5 && d < 130 && d > -12) { o.last = turn; const [x, z] = across(o, 0, 0); Comic.burst('BONK!', { x: o.home.x + x, y: o.base + o.up + 6, z: o.home.z + z }, { color: '#f2923a' }); play('bonk'); }
      talk(o, t, 'say', t > 0.1 && d < 62 && d > 20, 'duel', o.up + 6.4, 2.6);
    }
  };

  // He races everyone. He has never lost. Nobody told the others it was a race.
  OBSTACLES.roadrunner = {
    size: { h: 0, r: 0 }, dodge: false, bake: false, touches: never,
    build: (kit, o, at) => {
      const { T, MAIN, WHITE, INK, TRIM } = kit, { model, ball, cone, tube, box, eyes } = Cast(kit), F = 0xb3907a; o.all = new T.Group(); at.add(o.all); o.all.scale.setScalar(3.4); model(o.all, [[ball(0.42, 0.8, 0.8, 1.35), F, 0, 1.1, 0], [ball(0.34, 0.8, 0.8, 1), 0xe9d5b8, 0, 1, 0.22], [tube(0.13, 0.18, 0.75, 7), F, 0, 1.55, 0.5, 0.5], [ball(0.24, 0.9, 0.95, 1.1), F, 0, 1.95, 0.7], [cone(0.09, 0.62, 6), INK, 0, 1.92, 1.15, Math.PI / 2], ...eyes(0.13, 2.02, 0.84, 0.09, F, 0.5), [cone(0.13, 0.6, 5), 0x3f5f8f, 0, 2.3, 0.5, -0.9], [box(0.26, 0.06, 1.7), INK, 0, 1.4, -1.2, 0.35], [box(0.12, 0.05, 1.5), WHITE, 0, 1.45, -1.1, 0.35], [box(0.6, 0.5, 0.08), WHITE, 0.35, 1.15, 0, 0, Math.PI / 2], [box(0.12, 0.36, 0.1), MAIN, 0.4, 1.15, 0, 0, Math.PI / 2], [tube(0.25, 0.25, 0.09, 10), MAIN, 0, 2.05, 0.66, 0.15]]);
      o.legs = [-0.16, 0.16].map(x => model(o.all, [[tube(0.045, 0.045, 1, 5).translate(0, -0.45, 0), 0xc98a5a], [box(0.2, 0.05, 0.4), 0xc98a5a, 0, -0.95, 0.1]], x, 0.95, 0)); o.floor = kit.height;
    },
    move: (o, t) => {
      if (!o.all) return; const C = COURSES.canyon(), s = Cast.player(), k = Cast.cue(o, t, 7); const here = s && k >= 0 ? s.z : o.home.z + 46, sprint = Math.max(0, k - 8.5), z = o.z = Math.max(-2035, (k < 0 ? o.home.z + 40 : here - (24 - 5 * Math.sin(Math.min(k, 8.5) * 0.7)) - sprint * sprint * 5));
      const bend = C.bend(z); o.x = bend + o.side; o.base = o.floor(o.x, z); o.all.rotation.y = Math.PI - Math.atan2(C.bend(z - 3) - bend, 3); const go = k >= 0; o.legs.forEach((l, i) => { l.rotation.x = go ? Math.sin(t * 27 + i * Math.PI) * 1.1 : 0; }); o.all.position.y = go ? Math.abs(Math.sin(t * 27)) * 0.25 : 0;
      talk(o, t, 'say', k > 1.6, 'roadrunner', 9.4, 2.8); if (talk(o, t, 'bye', k > 8.6, 'roadrunner bye', 9.4, 2.2)) play('zip');
    }
  };

  // Rocks someone stacked along the rim, to keep people from falling in. Or out.
  GATES.rimFin = {
    kind: 'hop', edge: -0.7, bake: false, ahead: 'Rock fence on the mesa. Hop over it',
    build: (kit, g, at) => {
      const { T, art, L, lump, MAIN, WHITE } = kit, low = g.y - 10, parts = []; for (let i = -9; i <= 9; i++) { const h = g.edge - low + (i % 3 ? -0.2 : 0), slab = new T.BoxGeometry(4.9, h, 2.6 + (i & 1), 2, 4, 1), a = slab.attributes.position; for (let k = 0; k < a.count; k++) { const y = a.getY(k) / h; a.setX(k, a.getX(k) * (1 - 0.18 * Math.abs(Math.sin(y * 7 + i))) + (y > 0.45 ? 0.35 * Math.sin(i * 5) : 0)); a.setZ(k, a.getZ(k) * (1.25 - 0.4 * (y + 0.5) + 0.15 * Math.sin(y * 9 + i * 2))); } parts.push([slab, L.land[3], i * 4.6, low + h / 2 - 0.2, Math.sin(i * 3) * 0.5, 0, Math.sin(i * 2) * 0.12, 0]); }
      const shape = kit.join(parts), body = new T.Mesh(shape, art.redRock); body.castShadow = true; at.add(body, new T.Mesh(shape, art.outline(0.0036, { most: 0.5 }))); far(kit, g, at, 700, 46);
    }
  };

  // Nothing to see here: it sets off sounds and remarks as you go by
  const CUES = { thunder: [2.5, () => play('thunder')], echo: [1, () => { play('echo'); globalThis.sendIt?.quip?.(Jokes.line('echo'), 2.4); }] };
  OBSTACLES.canyonCue = { size: { h: 0, r: 0 }, dodge: false, bake: false, touches: never, build: () => {}, move: (o, t) => { const c = CUES[o.does]; if (Cast.once(o, t, 'did', Cast.cue(o, t, c[0]) >= 0)) c[1](); } };

  for (const [why, list] of Object.entries({
    canyonWall: [['Wall-to-wall action', 'You found the second wall. Stay on the diamonds in the narrow parts.'], ['Two hundred million years', 'That\'s how long the wall has been there. Give it some room.'], ['Rock solid', 'It was. You weren\'t. Small pulls in tight places.'], ['Now part of layer four', 'Scientists will be confused. Follow the diamonds, away from the walls.']],
    raft: [['Man on board', 'They only had seats for five. Follow the diamonds around the rafts.'], ['Class five passenger', 'Follow the diamonds around the rafts.'], ['The brochure didn\'t mention you', 'Follow the diamonds. They go around the rafts.'], ['Swiped someone\'s sandwich', 'With your face. Follow the diamonds around the rafts.']],
    balancedRock: [['Perfectly balanced', 'It was, anyway. Follow the diamonds around it.'], ['A million years of patience', 'Gone. Follow the diamonds around the rocks.'], ['It was load-bearing', 'Follow the diamonds around the rocks.'], ['Took it for granite', 'It was sandstone. Follow the diamonds around it.']],
    highline: [['Clotheslined', 'By an actual line. Pull both toggles early, then let go fast to dive under it.'], ['Slack: none', 'Pull both early, then let go fast. The dive comes from letting go.'], ['Personal space', 'It was the only other person for miles. Pull both early, let go fast, and dive under.']],
    winchCable: [['Now you\'re both stuck', 'Pull both toggles about a second before the cable to hop over it.'], ['Winch way was up?', 'That way. Pull both about a second before the cable.'], ['Recovery point', 'You. Pull both toggles about a second before the cable to hop over it.']],
    boulders: [['Rolled up', 'Family outings are chaos. Pull both toggles about a second before the boulders.'], ['Flat pack', 'Pull both toggles about a second before the boulders to hop over them.'], ['Between a rock and three rocks', 'Pull both about a second before they reach you.']],
    ramBridge: [['Rammed it', 'They were. You did. Pull both early, then let go fast to dive under the bridge.'], ['Third in a two-ram fight', 'Pull both early, then let go fast. The dive comes from letting go.'], ['Natural bridge, natural causes', 'Pull both toggles early, then let go fast to dive under it.']],
    rimFin: [['So close', 'The mesa was right there. Pull both toggles about a second before the rocks.'], ['Good fences', 'Make flat pilots. Pull both about a second before the rocks to hop over.'], ['You read it with your shins', 'Pull both toggles about a second before the rocks.']]
  })) Jokes.crashes(why, list);
  for (const [who, list] of Object.entries({
    raft: ['Is that included in the tour?', 'Paddle left! No, HIS left!', 'We were told "peaceful"', 'Can we get a tow?', 'Hey, we have ONE motor-free zone', 'Sir, this is a river', 'Is lunch before or after the rapids?', 'I said bring the small cooler'],
    balanced: ['Don\'t. Breathe.', 'I\'m fine. I\'m FINE.', 'Keep it down, please', 'Nobody sneeze', 'A million years. No breaks.', 'Core strength, mostly'],
    toppled: ['That was like that when you got here', 'You saw nothing', 'It was going to fall eventually', 'Quick, look natural'],
    highliner: ['This was my QUIET place', 'Please no prop wash please no prop wash', 'I came here to find balance', 'Don\'t make me look down', 'Breathe in... what is THAT?', 'You have a chair? In the SKY?'],
    swinger: ['HIGH FIVE!', 'WOOOOOO!', 'I regret everythiiiing!', 'Which way is dooown?', 'Mom! Look!'],
    stuckTruck: ['It\'s only stuck on one side!', 'My buddy said "send it"', 'The trail app said EASY', 'I\'ve got it. I\'ve got it.', 'Got a strap? A long one?', 'Technically it\'s parked'],
    tumbled: ['Now you have a pet', 'It lives with you now', 'Free insulation', 'You\'ll find bits of that for years', 'Desert confetti'],
    lizard: ['CAN\'T STOP!', 'Best gym in town!', 'Leg day!', 'Which one of you is DRIVING?', 'It started as a pebble!'],
    arch: ['Again! I had my thumb on it!', 'Do it again, I wasn\'t filming', 'Was that ALLOWED?', 'We hiked four hours for this', 'Want a grape?'],
    'clear arch': ['Threaded it', 'Nobody will believe the photo', 'Wing: still the same size', 'That one goes on the fridge'],
    duel: ['You said ONE lap, Gary', 'Take it back!', 'Say it to my horns!', 'It\'s MY bridge, Doug', 'Best of ninety-nine?'],
    roadrunner: ['On your left', 'Is that all it does?', 'I do this before breakfast', 'You\'re sweating. How?', 'Zero fuel. Just saying.', 'Nice fan. Does it help?'],
    'roadrunner bye': ['Anyway. Bye.', 'Good warm-up', 'Call me when it\'s fixed', 'Places to be'],
    echo: ['Echo! (echo, echo...)', 'Hello? (hello, hello...)', 'It said no', 'The walls are closer than they look', 'Your motor has never sounded this good'],
    'clear highline': ['Balance restored', 'Not even a wobble', 'They\'ll need a minute', 'Under and out!'], 'clear winchCable': ['Not your problem', 'Someone should call someone', 'Nice hop!'],
    'clear boulders': ['Rock and roll', 'Tell the lizard thanks', 'That was the whole family', 'Nice hop!'], 'clear ramBridge': ['Let them work it out', 'Under and out!', 'Not your circus, not your rams'], 'clear rimFin': ['Mesa-merizing', 'Top floor. Everybody out.', 'Nice hop!']
  })) Jokes.lines(who, list);

  // Thoughts that only come up down here
  Jokes.lines('quiet canyon', ['It took the river six million years. You have five minutes.', 'Sand in the harness. Forever.', 'You are now 40% dust', 'The guidebook says "bring water." It\'s in the car.', 'The car is up there', 'That rock looks like your uncle', 'So does that one', 'No bars. No signal. No meetings.', 'Somewhere a geologist is crying happy tears', 'Red dust. White wing. Bold choice.', 'Best emergency landing spot: none of these', 'It\'s a dry heat. So is a toaster.', 'You said "just a quick flight"', 'Every wall is the good side']);

  // Canyon sounds, made the first time a flight starts
  let ready = false;
  News.on('start', () => {
    if (ready || !globalThis.Sound) return; ready = true;
    Sound.add('boulders', (n, t) => { n.hiss(t, 5, 260, 520, { vol: 0.3, q: 0.7, attack: 2.4 }); for (let i = 0; i < 15; i++) n.knock(t + 0.3 + i * 0.3 + Math.random() * 0.1, 230 + Math.random() * 170, 0.1 + i * 0.022); });
    Sound.add('crumble', (n, t) => { for (let i = 0; i < 9; i++) n.knock(t + i * 0.1 + Math.random() * 0.06, 620 - i * 35 + Math.random() * 120, 0.2); n.knock(t + 1.5, 240, 0.7); n.hiss(t + 1.52, 0.8, 1200, 500, { vol: 0.4 }); });
    Sound.add('tumble', (n, t) => { for (let i = 0; i < 5; i++) n.hiss(t + i * 0.16, 0.13, 2600, 1500, { vol: 0.13, q: 2, attack: 0.03 }); });
    Sound.add('zip', (n, t) => { n.tone(t, [[0, 320], [0.35, 1900]], { type: 'triangle', vol: 0.13 }); n.hiss(t, 0.5, 700, 3600, { vol: 0.18 }); });
    Sound.add('echo', (n, t) => [0.3, 0.17, 0.09, 0.045].forEach((v, i) => { n.tone(t + i * 0.42, [[0, 440], [0.12, 587], [0.3, 494]], { type: 'triangle', vol: v }); }));
  });
}
