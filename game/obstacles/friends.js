// Two things any level can use: a pilot who drops by for a wingtip touch, and a fire hose to fly through.

// { type: 'wingtip', z: -430, side: -1 }   side: which side they come up on. Give them 80 m with nothing solid within 16 m
// of the route on that side. A level can list several spots: each flight picks one at most, and some flights nobody comes.
OBSTACLES.wingtip = {
  size: { h: 0, r: 0 }, line: 0, far: 420, bake: false, dodge: false, CHANCE: 0.65, SIZE: 1.05,
  build: (kit, o, at) => { o.toward = Math.sign(o.side || 1); o.look ??= Math.abs(Math.round(o.z)) % 4; OBSTACLES.pilot.build(kit, o, at); o.all.scale.setScalar(OBSTACLES.wingtip.SIZE); o.all.visible = false; },
  touches: o => !!o.tap,
  bump: (o, { s, me, say, add, sparkle, tell }) => { o.tap = false; add(50); say('Wingtip touch! +50', 1.6); Comic.burst(Jokes.line('tap') || 'TAP!', { ...o.tip }, { color: '#f0508a', size: 1.1 }); sparkle(o.tip.x, o.tip.y, o.tip.z, 0xf2b632); tell('hello'); tell('wingtip'); s.bankRate -= o.toward * 0.3; },
  move: (o, t, at) => {
    const s = Cast.player(), show = v => { if (o.all.visible !== v) o.all.visible = v; }; if (!o.all || !s) return; if (OBSTACLES.wingtip.pick === o) OBSTACLES.wingtip.here = o.act === 'join' || o.act === 'touch' || o.act === 'leave' && t - o.since < 1.4 ? o.toward : 0;   // the camera makes room
    if (t < 0.05 || t < o.began) { o.act = ''; o.tap = false; }
    if (!o.act) { show(false); if (OBSTACLES.wingtip.pick !== o || s.ground || s.fire || s.crashed || s.done) return; const d = Cast.ahead(o); if (d < 0 || d > 12) return; o.act = 'join'; o.began = o.since = t; o.out = 30; o.back = 13; o.last = t; o.said = false; }
    if (o.act === 'gone') return show(false);
    const dt = Math.min(0.1, Math.max(0, t - o.last)), k = t - o.since, lean = Math.abs(s.bank), me = Flight.pilot(s), d = o.toward, rad = Flight.wingRadius(s.wing), size = OBSTACLES.wingtip.SIZE; o.last = t;
    // Where your own wingtip is, and where that puts the other pilot when the tips meet
    const x = d * Math.sin(1.08) * rad, y = Flight.LIFT - rad + Math.cos(1.08) * rad, cb = Math.cos(s.bank), sb = Math.sin(s.bank), side = x * cb + y * sb, up = y * cb - x * sb, c = Math.cos(s.heading), n = Math.sin(s.heading);
    const say = (key, secs = 2.6) => Comic.bubble(Jokes.line(key), () => ({ x: o.x, y: o.base + 1.9, z: o.z }), secs), leave = key => { o.act = 'leave'; o.since = t; say(key); News.tell('hello'); };
    let roll = Math.sin(t * 1.3) * 0.04;
    if (o.act === 'join') {
      const e = Math.exp(-1.5 * dt); o.out *= e; o.back *= Math.exp(-1.9 * dt); if (o.out > 0.15) o.out = Math.max(0, o.out - 0.5 * dt); roll += d * Math.min(0.35, o.out * 0.05);
      if (!o.said && k > 0.7) { o.said = true; say('wingtip'); }
      if (lean > 0.6 && k > 0.8 || k > 7 || s.crashed || s.fire) leave(lean > 0.6 ? 'wingtip nope' : 'wingtip bye');
      else if (o.out < 0.12 && lean < 0.45) { o.act = 'touch'; o.since = t; o.tap = true; }
    } else if (o.act === 'touch') { o.out = 0.1 + k * 0.5; if (lean > 0.5 || k > 2.4 || s.crashed || s.fire) leave(lean > 0.5 ? 'wingtip nope' : 'wingtip bye'); }
    else { o.out += (4 + k * 13) * dt; o.back -= 3 * dt; roll = d * -Math.min(0.95, k * 1.6); if (k > 3.6) o.act = 'gone'; }
    const reach = side + d * (Math.sin(1.02) * 5 * size + o.out), high = up - (2.2 + Math.cos(1.02) * 5) * size * Math.exp(-o.out * 0.12) + (o.act === 'leave' ? Math.min(6, k * k * 1.2) : 0);
    // Smoothly over to the new spot, so quick corrections of yours don't jerk the other pilot around
    const wx = me.x + reach * c - o.back * n, wz = me.z + reach * n + o.back * c, wy = me.y + high; o.x = wx; o.z = wz; o.base = o.wy === undefined || o.act === 'join' && k < 0.05 ? wy : o.base + (wy - o.base) * Math.min(1, dt * 9); o.wy = wy;
    o.tip = { x: me.x + side * c, y: me.y + up, z: me.z + side * n };
    at.rotation.y = Math.PI - s.heading; o.all.rotation.z = roll; o.arm.rotation.z = -0.4 + Math.sin(t * 8) * 0.45; show(true);
  }
};
// Who comes by, if anyone, is decided when a flight starts. `always` is for trying it out.
News.on('start', () => { const W = OBSTACLES.wingtip, spots = globalThis.sendIt?.course?.obstacles.filter(o => o.type === 'wingtip') || []; W.here = 0; W.pick = spots.length && (W.always || Math.random() < W.CHANCE) ? spots[Math.floor(Math.random() * spots.length)] : null; });
Jokes.lines('wingtip', ['Wingtip touch? Hold still!', 'Hold it steady. Steeeady.', 'Boop?', 'Tip to tip! Nobody sneeze.', 'Permission to boop?', 'Fancy seeing you up here', 'Smile! My helmet cam is on', 'I saw this in a video once', 'High five, but with wings', 'Hands off the brakes. Trust me.']);
Jokes.lines('wingtip nope', ['Nope nope nope!', 'Whoa! That\'s my good wing!', 'And that\'s my cue', 'Too spicy for me!', 'You turn like my uncle parks', 'I have a family! And a dog!', 'We\'ll try again when you\'re calm', 'Okay! Bye!']);
Jokes.lines('wingtip bye', ['See you at the pancakes', 'Same time tomorrow?', 'Best one all year', 'Last one down buys breakfast', 'My fuel light says goodbye', 'Tell everyone I was cool', 'Off to annoy somebody else', 'Don\'t tell my instructor']);
Jokes.lines('tap', ['TAP!', 'BOOP!', 'TIP!', 'PAT PAT!']);

// { type: 'hose', z: -700 }   A firefighter's pump beside the route throws an arc of water across it, at your height.
// from: 1 or -1 is the side the pump stands on. side: moves the whole thing off the route. On water it floats by itself.
// Flying through is worth points, and puts out a burning wing: about 30 m after a fire is the place for that.
// There is one in the whole game, in the dunes. That's how Chris wants it, so don't add more.
OBSTACLES.hose = {
  size: { h: 0, r: 0 }, line: 0, far: 300, bake: false, dodge: false, oneWay: true, DROPS: 60,
  build: (kit, o, at) => {
    const { T, course, height } = kit, { ball, box, tube, ring, cone, model, person } = Cast(kit), d = o.from || 1, c = Math.cos(o.heading), n = Math.sin(o.heading); at.rotation.y = -o.heading;
    let far = 8.5, low = 0; for (let i = 0; i < 3; i++) { low = Math.max(0, height(o.x + d * far * c, o.z + d * far * n)) - o.base; far = Math.max(8.5, -low * 0.75); }
    const wet = course.wet(o.x + d * far * c, o.z + d * far * n), RED = 0xd9482f, spot = new T.Group(); spot.position.set(d * far, low, 0); spot.scale.setScalar(1.5); at.add(spot);
    model(spot, [...(wet ? [[ring(1.7, 0.5, 18), (x, y, z, k) => k.set(Math.sin(Math.atan2(y, x) * 4) > 0 ? RED : kit.WHITE), 0, 0.15, 0, Math.PI / 2], [tube(1.6, 1.6, 0.2, 14), 0xb98a5c, 0, 0.3, 0]] : [-0.9, 0.9].flatMap(z => [-0.8, 0.8].map(x => [tube(0.45, 0.45, 0.25, 12), kit.INK, x, 0.45, z, 0, 0, Math.PI / 2]))),
      [box(1.5, 0.9, 2.2), RED, 0, 0.95, 0], [box(1.56, 0.16, 2.26), kit.WHITE, 0, 1, 0], [tube(0.5, 0.5, 0.5, 12), 0xf2b632, 0, 1.2, -1.2, Math.PI / 2], [ring(0.45, 0.13, 14), kit.INK, 0, 1.2, 1.2],
      [tube(0.13, 0.2, 1.5, 8), 0xf2b632, -d * 0.75, 2.25, 0.1, 0, 0, d * 0.62], [tube(0.22, 0.16, 0.3, 8), kit.INK, -d * 1.2, 2.87, 0.1, 0, 0, d * 0.62],
      ...person({ shirt: 0x2f4260, hat: RED, legs: 0x2f4260, y: 1.5, hands: [[-0.55, 0.9, 0.25], [0.55, 0.9, 0.25]] }), [cone(0.12, 0.3, 4), 0xf2b632, 0, 2.95, 0.25]]);
    // The jet: fat drops running along an arc from the nozzle, over the route, and down the other side
    const from = { x: d * (far - 1.95), y: low + 4.4 }, shapes = o.jet = new T.InstancedMesh(new T.IcosahedronGeometry(0.5, 1), new T.MeshBasicMaterial(), OBSTACLES.hose.DROPS), tint = new T.Color(); shapes.frustumCulled = false; shapes.position.set(0, 0, 0.15); at.add(shapes);
    for (let i = 0; i < shapes.count; i++) shapes.setColorAt(i, tint.set(i % 4 ? i % 2 ? 0x8fd8ea : 0x6cc3dd : 0xf4fdff)); o.arc = { from, top: Math.max(1.4, from.y + 2), low }; o.m = new T.Matrix4(); o.v = new T.Vector3(); o.q = new T.Quaternion(); o.sc = new T.Vector3();
  },
  touches: (o, me) => { const c = Math.cos(o.heading), n = Math.sin(o.heading), x = me.x - o.x, z = me.z - o.z; return Math.abs(x * n - z * c) < 1.6 && Math.abs(x * c + z * n) < 5.5 && Math.abs(me.y - o.base) < 5; },
  bump: (o, { s, me, say, add, splash, sparkle, tell }) => {
    o.gone = true; const saved = !!s.fire; for (let i = 0; i < 4; i++) sparkle(me.x, me.y + 0.5 + i * 1.5, me.z, 0x8fd8ea); tell('hose', { saved });
    if (saved) { s.fire = null; add(100); say('Fire\'s out! +100', 2); Comic.burst('FSSSSH!', { x: me.x, y: me.y + 5, z: me.z }, { color: '#8fd8ea', size: 1.2 }); globalThis.sendIt?.world?.effects?.cloud(me.x, me.y + 5, me.z, 16, new THREE.Color(0xf4f4f0)); }
    else { add(25); say(`${Jokes.line('shower') || 'Free shower!'} +25`, 1.7); Comic.burst('SPLASH!', { x: me.x, y: me.y + 2.4, z: me.z }, { color: '#8fd8ea' }); }
  },
  move: (o, t, at) => {
    if (!o.jet || !at.visible) return; const { from, top, low } = o.arc, N = o.jet.count, X = from.x, drop = top - from.y;
    for (let i = 0; i < N; i++) { const k = (i / N + t * 0.42) % 1, x = X * (1 - k * 2.05), y = top - drop * (x / X) ** 2 + Math.sin(i * 7.3 + t * 9) * 0.12, size = (0.55 + k * 0.75) * (1 + 0.25 * Math.sin(i * 5.1)) * (y < low ? 0 : 1); o.jet.setMatrixAt(i, o.m.compose(o.v.set(x, y, Math.sin(i * 3.7) * 0.22 * (0.4 + k)), o.q, o.sc.set(size, size, size))); }
    o.jet.instanceMatrix.needsUpdate = true;
    const near = Cast.ahead(o); if (Cast.once(o, t, 'say', near > 0 && near < 34)) { const s = Cast.player(), d = Math.sign(from.x), c = Math.cos(o.heading), n = Math.sin(o.heading); Comic.bubble(Jokes.line(s?.fire ? 'hose fire' : 'hose'), { x: o.x + from.x * 0.6 * c, y: o.base + Math.max(2.4, low + 7), z: o.z + from.x * 0.6 * n }, 2.8); }
  }
};
Jokes.lines('hose', ['You looked thirsty', 'Hold still, this is refreshing', 'Free wash! No wax.', 'Nobody told me to stop', 'It\'s this or paperwork', 'Practice! Probably!', 'Say hi to the wet dog club', 'Is that thing electric?', 'I was aiming for the tree']);
Jokes.lines('hose fire', ['I\'ve trained for this!', 'Over here, hot stuff!', 'Finally, a real one!', 'Stop, drop, and fly this way!']);
Jokes.lines('shower', ['Free shower!', 'Behind the ears, too!', 'Your phone was in that pocket', 'Rinse and repeat', 'Now you\'re heavier', 'Motor: moist', 'Refreshing. Rude, but refreshing', 'That\'s laundry day sorted']);
