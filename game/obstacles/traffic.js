// Other people out enjoying the day: paramotor pilots and boats. Any level can use the pilots.

// Another paramotor pilot, coming the other way. Hit the pilot or tangle the wings and you both go down.
// look: 0 to 3 for their colors. line: height against the route.
OBSTACLES.pilot = {
  size: { h: 2.5, r: 1.8 }, line: 0, meet: 18, far: 420, bake: false, bang: 'SORRY!',
  LOOKS: [[0x7b57a8, 0xf2b632, 0xfbf0d9], [0x3a9bb0, 0xfbf0d9, 0xd9573f], [0x5e9a5f, 0x22304a, 0xf2b632], [0xf0508a, 0xfbf0d9, 0x3a9bb0]],
  build: (kit, o, at) => {
    const { T } = kit, { ball, box, tube, ring, model, person } = Cast(kit), [main, second, third] = OBSTACLES.pilot.LOOKS[(o.look || 0) % 4]; at.rotation.y = -o.heading; const all = o.all = new T.Group(); at.add(all);
    model(all, [...person({ shirt: main, hat: second, hands: [[-0.55, 1.35, 0.1], [0.55, 0.7, 0.45]], legs: 0x4a4f5c }), [ring(0.85, 0.045, 24), kit.WHITE, 0, 0.55, -0.42], [ring(0.5, 0.03, 18), kit.WHITE, 0, 0.55, -0.42], [box(1.6, 0.05, 0.04), kit.WHITE, 0, 0.55, -0.42], [box(0.05, 1.6, 0.04), kit.WHITE, 0, 0.55, -0.42], [box(0.4, 0.4, 0.3), kit.INK, 0, 0.5, -0.32]]);
    o.arm = model(all, [[tube(0.08, 0.09, 0.7, 6).translate(0, 0.35, 0), main], [ball(0.14), 0xe0a878, 0, 0.75, 0]], 0.3, 0.75, 0);
    // The wing: a flat box bent into an arc, striped like the real thing
    const sail = new T.BoxGeometry(2, 0.34, 2.3, 22, 1, 3), p = sail.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), a = u * 1.02, chord = Math.sqrt(1 - 0.8 * u * u), r = 5 + p.getY(i) * chord; p.setXYZ(i, Math.sin(a) * r, 2.2 + Math.cos(a) * r, p.getZ(i) * chord + 0.2); } sail.computeVertexNormals();
    const line = (x, y, z, X, Y, Z) => { const d = new T.Vector3(X - x, Y - y, Z - z), g = new T.BoxGeometry(0.03, d.length(), 0.03); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); return [g, kit.INK, (x + X) / 2, (y + Y) / 2, (z + Z) / 2]; };
    o.sail = model(all, [[sail, (x, y, z, c) => { const u = Math.abs(x) / 4.3; return c.set(u > 0.86 ? second : u > 0.5 ? main : u > 0.36 ? second : third); }]]);
    all.add(new T.Mesh(kit.join([-1, 1].flatMap(d => [0.15, 0.4, 0.65, 0.92].flatMap(u => [-0.5, 0.6].map(z => line(d * 0.35, 1.1, 0, Math.sin(d * u * 1.02) * 4.9, 2.2 + Math.cos(u * 1.02) * 4.9, z))))), kit.mat(kit.INK)));
  },
  touches: (o, me, s) => {
    const dx = me.x - o.x, dz = me.z - o.z, dy = me.y - o.base, side = Math.abs(dx * Math.cos(o.heading) + dz * Math.sin(o.heading)), along = Math.abs(dx * Math.sin(o.heading) - dz * Math.cos(o.heading));
    return along < 2 && ((side < 1.9 && Math.abs(dy) < 2.6) || (side < 4.6 && dy > 3.6 && dy < 8.4) || (side < 4.6 && dy < -3.6 && dy > -8.4) || (side < 8.4 && Math.abs(dy) < 1.6 && Math.abs(s.bank) < 1.2));
  },
  move: (o, t) => {
    if (!o.all) return; const near = Cast.cue(o, t, 7), come = near < 0 ? 0 : Math.min(26, near * 3.4), sway = Math.sin(t * 0.8 + o.home.z);
    o.x = o.home.x - Math.sin(o.heading) * come + Math.cos(o.heading) * sway * 0.7; o.z = o.home.z + Math.cos(o.heading) * come + Math.sin(o.heading) * sway * 0.7; o.base = o.home.base + Math.sin(t * 0.9 + o.home.z) * 0.5; o.all.rotation.z = Math.cos(t * 0.8 + o.home.z) * 0.12; o.arm.rotation.z = -0.4 + Math.sin(t * 8) * 0.45;
    if (Cast.once(o, t, 'say', near > 2.6)) { Comic.bubble(Jokes.line(o.topic || 'pilot', o.says), () => ({ x: o.x, y: o.base + 1.9, z: o.z }), 3); News.tell('hello'); }
  }
};
Jokes.crashes('pilot', [
  ['Midair meeting', 'You both blamed the wind. Follow the diamonds around other pilots.'],
  ['Exchanged insurance, falling', 'Follow the diamonds around other pilots.'],
  ['So many strings', 'It took all afternoon to untangle. Give other wings plenty of room.']
]);
Jokes.lines('pilot', ['Which one\'s the brake?', 'Have you seen my car?', 'Is yours making this noise?', 'I\'ve been up here since Tuesday', 'My wife thinks I\'m at the store', 'Wind\'s perfect! (It isn\'t)', 'Got any fuel?', 'You\'re going the wrong way!']);

// kind: 'sail' has a mast as tall as your line. 'fishing' sits low, right where you drag your feet.
OBSTACLES.boat = {
  size: { h: 14, r: 2.6 }, far: 330, bake: false, bang: 'AHOY!',
  build: (kit, o, at) => {
    const { ball, box, tube, ring, model, person } = Cast(kit), { T, MAIN, WHITE, INK } = kit, low = o.kind === 'fishing'; at.rotation.y = -o.heading + (low ? 0.9 : 0.15); at.scale.setScalar(low ? 1.45 : 1.1); o.all = new T.Group(); at.add(o.all);
    const hull = new T.BoxGeometry(2.3, 1.1, low ? 5 : 7, 2, 1, 6), p = hull.attributes.position, long = low ? 2.5 : 3.5; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / long, bow = z > 0 ? 1 - z ** 2.4 * 0.95 : 1; p.setX(i, p.getX(i) * bow * (p.getY(i) < 0 ? 0.7 : 1)); if (p.getY(i) > 0 && z > 0) p.setY(i, p.getY(i) + z * z * 0.45); } hull.computeVertexNormals();
    if (low) {
      model(o.all, [[hull, (x, y, z, c) => c.set(y > 0.3 ? WHITE : 0x4f8a6a), 0, 0.35, 0], [box(1.7, 0.12, 3.4), 0xb98a5c, 0, 0.75, -0.4], [box(0.5, 0.9, 0.4), INK, 0, 0.9, -2.7], [box(0.7, 0.5, 0.5), 0x3a9bb0, 0.5, 1, 1.1], ...person({ shirt: 0xd9573f, hat: 0xe8d9a8, face: 0xd79a72, hands: [[-0.35, 0.75, 0.5], [0.35, 0.8, 0.5]], y: 0.95, z: -0.6 }), [tube(0.025, 0.05, 4.4, 5), 0x8a5a3c, 0.6, 2.9, 1.4, 0.75, 0, -0.1], [ball(0.12), MAIN, 0.75, 4.4, 2.95]]);
    } else {
      const cloth = (pts, color) => { const g = new T.BufferGeometry(), [a, b, c] = pts, back = q => [q[0] - 0.12, q[1], q[2]]; g.setAttribute('position', new T.Float32BufferAttribute([a, b, c, back(a), back(c), back(b)].flat(), 3)); g.computeVertexNormals(); return [g, color]; };
      model(o.all, [[hull, (x, y, z, c) => c.set(y > 0.3 ? WHITE : MAIN), 0, 0.4, 0], [box(1.5, 0.6, 2.2), WHITE, 0, 1.2, 0.4], [tube(0.1, 0.14, 13, 7), 0x8a5a3c, 0, 7.3, 0.6], [tube(0.08, 0.08, 4, 6), 0x8a5a3c, 0, 2.5, -1.4, Math.PI / 2],
        cloth([[0.06, 13.2, 0.4], [0.06, 2.8, 0.4], [0.5, 2.8, -3.4]], kit.WHITE), cloth([[0.06, 12, 0.8], [0.4, 2, 3.4], [0.06, 2.4, 0.9]], kit.TRIM), [box(0.05, 0.6, 1), MAIN, 0, 13.9, 0.1], ...person({ shirt: 0xfbf0d9, hat: 0x3a6f9b, y: 1, z: -2.2 }), [ring(0.42, 0.12, 12), MAIN, 1.2, 0.75, -1, 0, Math.PI / 2]]);
    }
  },
  move: (o, t) => { if (!o.all) return; o.base = o.home.base - 0.1 + Math.sin(t * 1.2 + o.home.z) * 0.12; o.all.rotation.set(Math.sin(t * 1.1) * 0.04, 0, Math.sin(t * 0.9 + 1) * 0.06); if (Cast.once(o, t, 'say', Cast.cue(o, t, 3.2) >= 0)) { const low = o.kind === 'fishing'; Comic.bubble(Jokes.line(low ? 'fishing' : 'sailing'), () => ({ x: o.x, y: low ? 4.4 : 4.4, z: o.z })); if (!low) News.tell('horn'); } }
};
Jokes.crashes('boat', [
  ['Man overboard', 'You, specifically. Follow the diamonds around the boats.'],
  ['Boarded without permission', 'Follow the diamonds around the boats.'],
  ['Sail meets sail', 'Theirs was attached to something. Follow the diamonds around the boats.']
]);
Jokes.lines('fishing', ['You\'re scaring the fish!', 'Nine hours. Nothing. Now this.', 'Shhhhh!', 'Mind the line!']);
Jokes.lines('sailing', ['Some of us use the FREE wind!', 'Sail gives way to leafblower?', 'Permission to come around!', 'Quiet hours, sir!']);
