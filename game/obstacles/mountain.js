// What's in the way on the mountain pass. Everything that moves is timed by how far off the pilot is, not by a clock, so
// it's fair at any speed: whatever crosses the line has always settled on its own side by the time you get there, and
// the yellow diamonds go around the other way.
{
  const FAR = 999, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const inside = (o, me) => me.y - 1 < o.base + o.h && me.y > o.base - 1 && Math.hypot(me.x - o.x, me.z - o.z) < o.r + 0.7;
  // Remembers how many meters ahead of the pilot this thing's spot is, then checks for a hit
  const watch = (hit = inside) => (o, me, s) => { o.d = (me.z - o.home.z) * (Math.cos(o.heading) < 0 ? -1 : 1); o.low = me.y; return Math.abs(o.d) < 200 && hit(o, me, s); };
  const left = (o, time) => { const s = Cast.player(); return o.d = time && s ? (s.z - o.home.z) * (Math.cos(o.heading) < 0 ? -1 : 1) : FAR; };
  // Meters across the course (+ is right) and along it (+ is ahead) turned into world directions
  const across = (o, a, b = 0) => [Math.cos(o.heading) * a + Math.sin(o.heading) * b, Math.sin(o.heading) * a - Math.cos(o.heading) * b];
  const shake = (s, way, hard) => { s.bankRate += way * hard; s.swingRate -= way * hard * 0.6; };
  // Gives every face one flat color, so patterns have crisp edges
  const crisp = parts => parts.map(([shape, color, ...rest]) => {
    if (typeof color !== 'function') return [shape, color, ...rest];
    const g = shape.index ? shape.toNonIndexed() : shape, a = g.attributes.position, mid = (i, k) => { const j = Math.floor(i / 3) * 3; return (a.array[j * 3 + k] + a.array[j * 3 + 3 + k] + a.array[j * 3 + 6 + k]) / 3; }; let i = 0;
    const spots = Array.from({ length: a.count }, (_, n) => [mid(n, 0), mid(n, 1), mid(n, 2)]); return [g, (x, y, z, c) => color(...spots[i++], c), ...rest];
  });
  // A painted shape with an ink line around it. pen: thinner for ropes and wires
  const model = ({ T, toon, art, join }, parts, to, pen = 0.0042) => { const g = join(crisp(parts)), a = new T.Mesh(g, toon({ vertexColors: true, flatShading: true })), b = new T.Mesh(g, art.outline(pen, { most: pen * 70 })); a.castShadow = true; const both = new T.Group(); both.add(a, b); to.add(both); return both; };
  // Leaves out things too far off to matter. The level lends us its own way of hiding scenery.
  const fade = (kit, o, at, far = 700) => { at.boundingSphere = new kit.T.Sphere(new kit.T.Vector3(o.x, 0, o.z), 35); kit.course.show?.(at, -1e9, far); };
  const bits = T => ({
    box: (w, h, d, c, x, y, z, rx, ry, rz) => [new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz], ball: (r, c, x, y, z, n = 1) => [new T.IcosahedronGeometry(r, n), c, x, y, z],
    rod: (r, h, c, x, y, z, rx, ry, rz) => [new T.CylinderGeometry(r, r, h, 7), c, x, y, z, rx, ry, rz], pill: (r, h, c, x, y, z, rx, ry, rz) => [new T.CapsuleGeometry(r, h, 3, 8), c, x, y, z, rx, ry, rz], cone: (r, h, c, x, y, z, rx, ry, rz) => [new T.ConeGeometry(r, h, 8), c, x, y, z, rx, ry, rz]
  });
  // Says something once per flight, from wherever the speaker is
  const talk = (o, time, name, when, text, up, secs = 2.4, sound) => { if (!Cast.once(o, time, name, when)) return; Comic.bubble(text, () => ({ x: o.x, y: o.base + up, z: o.z }), secs); if (sound) Sound.play(sound); };
  const SNOW = 0xf9f7fb, STONE = 0x9a93ab, STONE2 = 0x7f7a98, SKIN = 0xf0b48e;

  OBSTACLES.snowPine = {
    bang: 'TIMBER!', far: 600, size: { h: 17, r: 1.9 }, crash: ['Early ornament', 'You make a lovely tree topper. Christmas isn\'t for a while, though.'],
    build: (kit, o, at) => { const { T, L } = kit, { cone, rod } = bits(T); model(kit, [rod(0.7, 4, L.bark, 0, 1.5, 0), ...[[4.6, 6.4, 5.2, 0x37696b], [3.7, 5.8, 8.8, 0x41787a], [2.7, 5.4, 12.2, 0x4d8983]].flatMap(([r, h, y, c]) => [cone(r, h, c, 0, y, 0), cone(r * 0.68, h * 0.64, SNOW, 0, y + h * 0.24, 0)])], at); }
  };

  OBSTACLES.crag = {
    bang: 'CRUNCH!', far: 700, size: { h: 17, r: 4.2 }, crash: ['Geology lesson', 'That was granite. Very hard, very old, very much where it has always been.'],
    build: (kit, o, at) => { const { lump } = kit, c0 = (x, y, z, c) => c.set(y > 7.5 ? SNOW : y > 2 ? STONE : STONE2), c1 = (x, y, z, c) => c.set(y > 4 ? SNOW : STONE2); model(kit, [[lump(o.r, 2, 0.22, o.h / o.r), c0, 0, 0, 0], [lump(2.6, 1, 0.2, 3.4), c1, 3.2, 0, 1.6], [lump(2.1, 1, 0.2, 2.8), c1, -3, 0, 1]], at); }
  };

  // Rolls down the valley at you, with somebody's skiing holiday inside
  OBSTACLES.snowball = {
    bang: 'STRIKE!', far: 600, size: { h: 10, r: 4.6 }, bake: false, crash: ['Strike!', 'The mountain bowls a perfect game. You were the pins.'], touches: watch(),
    build: (kit, o, at) => {
      const { T, lump, MAIN, INK, TRIM } = kit, { box, pill, ball } = bits(T), leg = (x, c) => [pill(0.4, 1.8, 0x3f5f8f, x, 5.4, 0), box(0.6, 0.6, 1.2, INK, x, 6.8, 0.2), box(0.5, 0.16, 5, c, x, 7.2, 0.4)];
      o.ball = model(kit, [[lump(5, 2, 0.07), (x, y, z, c) => c.set(Math.sin(x * 1.7) + Math.sin(y * 1.9 + z) > 1.1 ? 0xdfe2f2 : SNOW), 0, 0, 0], ...leg(-0.8, MAIN), ...leg(0.9, TRIM), pill(0.4, 1.6, MAIN, 4.9, -1, 1, 0, 0, -1.3), ball(0.5, INK, 6.2, -0.7, 1), ball(0.9, 0x37696b, -4.6, -1.5, 1)], at); o.ball.position.y = 4.8;
      const { bend } = kit.course, home = o.z, off = o.x - bend(home); o.at = far => { const z = home - far, x = bend(z) + off; return [x, z, kit.height(x, z)]; };
    },
    move: (o, time) => { const off = clamp(left(o, time), -40, 150) * 0.62; [o.x, o.z, o.base] = o.at(off); o.ball.rotation.x = 1.2 - off / 9; o.ball.rotation.y = 0.2; const d = left(o, time); talk(o, time, 'help', d < 85 && d > 20, o.says, 11, 2.2, 'rumble'); }
  };

  // Deer: jumps the whole valley in front of you and lands on a rock, looking back to see if you noticed
  const deer = kit => { const { T, INK, WHITE } = kit, { box, rod, pill, ball } = bits(T), FUR = 0xb87b50, antler = s => [rod(0.09, 1.3, 0xf1e2c6, s * 0.45, 4.5, 1.7, 0.2, 0, -s * 0.55), rod(0.07, 0.8, 0xf1e2c6, s * 0.85, 5, 1.8, 0.7, 0, s * 0.1), rod(0.07, 0.7, 0xf1e2c6, s * 0.7, 4.75, 1.5, -0.6, 0, -s * 0.9)];
    return [pill(0.72, 1.7, FUR, 0, 2.2, 0, Math.PI / 2), pill(0.4, 1.1, FUR, 0, 3.1, 1.4, 0.55), box(0.62, 0.6, 1, FUR, 0, 3.8, 1.9), box(0.5, 0.36, 0.4, 0xf6e6d0, 0, 3.7, 2.5), ball(0.17, INK, 0, 3.82, 2.74), ball(0.16, WHITE, -0.33, 4, 2.1), ball(0.16, WHITE, 0.33, 4, 2.1), ball(0.09, INK, -0.36, 4, 2.24), ball(0.09, INK, 0.36, 4, 2.24), box(0.5, 0.2, 0.14, FUR, -0.6, 4.2, 1.6, 0, 0, 0.4), box(0.5, 0.2, 0.14, FUR, 0.6, 4.2, 1.6, 0, 0, -0.4), ball(0.35, WHITE, 0, 2.6, -1.6), ...antler(-1), ...antler(1)]; };
  OBSTACLES.leapingDeer = {
    bang: 'OH, DEER!', far: 600, size: { h: 12, r: 3 }, bake: false, crash: ['Oh, deer', 'It had the right of way. It also has a very good lawyer.'],
    touches: watch((o, me) => inside(o, me) || Math.hypot(me.x - o.x - o.jump.position.x, me.y - o.base - o.jump.position.y - 2, me.z - o.z - o.jump.position.z) < 2.1),
    build: (kit, o, at) => {
      const { T, lump } = kit, { pill } = bits(T), rock = (r, h) => [lump(r, 2, 0.15, h / r), (x, y, z, c) => c.set(y > h * 0.8 ? SNOW : y > h * 0.3 ? STONE : STONE2)], way = Math.sign(o.side), [fx, fz] = across(o, -way * 27);
      model(kit, [[...rock(3.2, 7), 0, 0, 0], [...rock(3.6, 9), fx, kit.height(o.x + fx, o.z + fz) - o.base, fz]], at);
      o.jump = new T.Group(); at.add(o.jump); model(kit, deer(kit), o.jump); o.from = [fx, kit.height(o.x + fx, o.z + fz) - o.base + 8.6, fz]; o.hoofs = [[-0.4, 0.8], [0.4, 0.8], [-0.4, -0.9], [0.4, -0.9]].map(([x, z]) => { const l = new T.Group(); l.position.set(x, 2, z); model(kit, [pill(0.17, 1.7, 0x9a6442, 0, -1, 0)], l); o.jump.add(l); return l; });
      o.turn = Math.PI / 2 * way - o.heading; o.back = -o.heading;
    },
    move: (o, time) => { const d = left(o, time), t = clamp((62 - d) / 44, 0, 1), u = 1 - t, [x, y, z] = o.from, air = Math.sin(t * Math.PI), look = ease(18, 6, d); if (Cast.once(o, time, 'leap', d < 60 && d > 0)) Sound.play('deer'); o.jump.position.set(x * u, y * u + 6.7 * t + air * 6, z * u); o.jump.rotation.set(-Math.cos(t * Math.PI) * 0.6 * (t > 0 && t < 1), o.turn + (o.back - o.turn) * look, 0, 'YXZ'); o.hoofs.forEach((l, i) => { l.rotation.x = (i < 2 ? -1 : 1) * air * 1.2; }); }
  };

  // Alpine choughs, on their way to steal lunch from a ski lodge
  OBSTACLES.choughs = {
    bang: 'SQUAWK!', size: { h: 6, r: 2.6 }, bake: false, crash: ['Bird strike', ''], touches: watch(),
    bump: (o, { s, say, add, sparkle, me }) => { o.gone = true; shake(s, -Math.sign(o.side), 1.5); sparkle(me.x, me.y + 1, me.z, 0x2b2c50); Sound.play('tweet'); say(['Squawk! They\'re fine. Are you?', 'You\'ve been pecked'][o.side > 0 ? 0 : 1], 1.8); },
    build: (kit, o, at) => { const { T, INK, TRIM } = kit, { cone, pill } = bits(T), flap = s => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.4, 0, 0, 0.5, s * 1.1, 0.5, 0.1, 0, 0, -0.4, s * 1.1, 0.5, 0.1, s * 1, 0.5, -0.4, s * 1.1, 0.5, 0.1, s * 2, 0.35, -0.5, s * 1, 0.5, -0.4], 3)); g.computeVertexNormals(); return [g, 0x3d3f63]; };
      const g = kit.join([pill(0.28, 0.8, INK, 0, 0, 0, Math.PI / 2), cone(0.13, 0.5, TRIM, 0, 0, 0.85, Math.PI / 2), cone(0.3, 0.7, INK, 0, 0, -0.85, -Math.PI / 2), flap(1), flap(-1)]), m = kit.toon({ vertexColors: true, side: T.DoubleSide, shade: 0.5 });
      o.flock = [0, 1, 2, 3, 4, 5].map(i => { const b = new T.Mesh(g, m); at.add(b); return b; }); o.up0 = kit.course.near(o.x, o.z).y - o.base - 2.5; },
    move: (o, time, at) => { const d = left(o, time), way = Math.sign(o.side), t = clamp((95 - d) / 85, 0, 1), out = -way * 40 * (1 - t), [x, z] = across(o, out, Math.max(-60, d) * 0.12), up = o.gone ? ease(0, -40, d) * 30 : 0; for (const b of o.flock) b.visible = d < 260 && d > -60; o.x = o.home.x + x; o.z = o.home.z + z; o.base = o.home.base + o.up0 + (1 - t) * 6;
      o.flock.forEach((b, i) => { const a = i * 1.05 + time * 0.8, r = (o.gone ? 1 + up * 0.5 : 1) * (1 + i % 3 * 0.7); b.position.set(Math.cos(a) * r, 2.6 + Math.sin(a * 1.7) * 1.1 + up, Math.sin(a) * r); b.scale.y = Math.sin(time * 15 + i * 2); b.rotation.y = Math.PI - o.heading - way * 1.1 * (1 - t); }); }
  };

  // Crosswind over the pass. It leans on you one way, then the other.
  OBSTACLES.crosswind = {
    size: { h: 1, r: 1 }, dodge: false, bake: false, crash: ['Gust', ''],
    touches: watch((o, me, s) => { const deep = 1 - Math.abs(o.d) / 34; if (deep <= 0 || s.ground) return false; s.bankRate += (o.d > 0 ? 1 : -1) * Math.sin(Math.min(1, Math.abs(o.d) / 17) * Math.PI / 2) * deep * 0.34 * s.wing.quick ** 2 / 120; return !o.said && deep > 0.05; }),
    bump: (o, { say }) => { o.said = true; Sound.play('wind'); say('Windy! Lean into it', 1.8); },
    build: (kit, o, at) => { const { T } = kit, one = (x, y, z, w) => { const g = new T.PlaneGeometry(w, 0.22, 12, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) / w; a.setY(i, a.getY(i) * (1 - 4 * u * u) + Math.sin(u * 9) * 0.5); } return [g, 0xffffff, x, y, z]; };
      o.streaks = [1, -1].map((s, k) => { const m = new T.Mesh(kit.join(Array.from({ length: 13 }, (_, i) => one((i * 37 % 13 - 6) * 9, 3 + i * 23 % 13 * 1.3, -i * 2.3, 9 + i % 4 * 3))), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false })); m.position.z = k ? 0 : 32; at.add(m); return m; }); },
    move: (o, time, at) => { if (!time) o.said = false; const d = left(o, time); o.streaks.forEach((m, k) => { m.visible = d < 170 && d > -45; m.position.x = (k ? -1 : 1) * ((time * 26) % 60 - 30); m.material.opacity = 0.85 * Math.sin((time * 26) % 60 / 60 * Math.PI); }); }
  };

  // Hot air balloon. The burner roars, the passengers do not care.
  OBSTACLES.partyBalloon = {
    bang: 'POP!', far: 900, size: { h: 22, r: 7.6 }, bake: false, crash: ['Party\'s over', 'Balloons get the right of way. So do weddings, and that was one.'],
    touches: watch((o, me) => Math.hypot(me.x - o.x, (me.y - o.base - 14) * 0.9, me.z - o.z) < 8.3 || (me.y < o.base + 6 && Math.hypot(me.x - o.x, me.z - o.z) < 2.4)),
    build: (kit, o, at) => {
      const { T, INK, MAIN, WHITE, TRIM } = kit, { box, rod, ball, pill } = bits(T), colors = o.look ? [0x3f7f9f, WHITE, TRIM] : [MAIN, WHITE, 0xf29a2e], skin = new T.SphereGeometry(7.6, 16, 14), a = skin.attributes.position;
      for (let i = 0; i < a.count; i++) { const y = a.getY(i) / 7.6; if (y < 0) { const k = 1 - y * y * 0.42; a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); a.setY(i, a.getY(i) * 1.22); } } skin.computeVertexNormals();
      
      o.body = new T.Group(); at.add(o.body);
      model(kit, [[skin, (x, y, z, c) => { const g = Math.floor((Math.atan2(z, x) / Math.PI + 1) * 8 + 0.01); return c.set(y > 4.5 || (y < 1.2 && y > -1.2) ? colors[g % 2 ? 2 : 1] : colors[g % 2]); }, 0, 14.5, 0],
        box(2.6, 1.8, 2.6, 0xb07a4a, 0, 1, 0), box(2.8, 0.3, 2.8, 0x7c5236, 0, 1.9, 0), ...[-1, 1].flatMap(x => [-1, 1].map(z => rod(0.06, 4.4, INK, x * 1.25, 3.8, z * 1.25))),
        pill(0.35, 0.6, INK, -0.6, 2.4, 0.4), ball(0.4, SKIN, -0.6, 3.4, 0.4), rod(0.3, 0.6, INK, -0.6, 3.95, 0.4), pill(0.4, 0.6, WHITE, 0.6, 2.4, 0.4), ball(0.4, SKIN, 0.6, 3.4, 0.4), ball(0.46, WHITE, 0.6, 3.6, 0.15), rod(0.08, 1.2, SKIN, 1.05, 3.2, 0.7, 0.4, 0, -0.7)], o.body);
      o.fire = new T.Mesh(kit.join([[new T.ConeGeometry(0.75, 3.4, 8), 0xff8a2a, 0, 1.7, 0], [new T.ConeGeometry(0.45, 2.2, 8), 0xffe27a, 0, 1.2, 0.35]]), new T.MeshBasicMaterial({ vertexColors: true })); o.fire.position.y = 4.4; o.body.add(o.fire);
    },
    move: (o, time) => { o.base = o.home.base - 4 + Math.sin(time * 0.6 + o.home.z) * 0.7; const d = left(o, time); talk(o, time, 'say', d < 60 && d > 5, o.look ? 'She said yes!' : 'More cheese?', 7, 2.4, 'fire'); o.body.rotation.set(0, time * 0.12, Math.sin(time * 0.5) * 0.03); const on = Math.sin(time * 1.3 + o.home.z) > 0.1; o.fire.visible = on; o.fire.scale.set(1, 0.8 + Math.sin(time * 31) * 0.25, 1); }
  };

  // One yeti, any size. Feet at y = 0, about 55 tall. Returns the parts that move.
  const makeYeti = (kit, to) => {
    const { T, lump, INK, WHITE, MAIN } = kit, { ball, cone, pill } = bits(T), FUR = 0xd6def4, PALE = 0xf0f1fb, FACE = 0x5d5f94, HORN = 0xe9d5ae, all = new T.Group(); to.add(all);
    // Fur is a lump with tufts pulled out and down
    const shag = (rx, ry, rz, n, tint = FUR) => { const g = new T.IcosahedronGeometry(1, n), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = 1 + 0.13 * Math.abs(Math.sin(x * 9 + y * 5) * Math.sin(z * 8 - y * 4 + 1)), low = k - 1; a.setXYZ(i, x * k * rx, (y * k - low * 1.1) * ry, z * k * rz); } g.computeVertexNormals(); return [g, (x, y, z, c) => c.set(typeof tint === 'function' ? tint(x, y, z) : tint)]; };
    const limb = (x0, y0, x1, y1, r) => { const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), [g, c] = shag(r, len / 2 + r * 0.6, r, 3); return [g, c, (x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, -Math.atan2(dx, dy)]; };
    model(kit, [[...shag(15, 12.5, 10, 4, (x, y, z) => z > 6.4 && Math.hypot(x / 9.5, (y + 1) / 8.5) < 1 ? PALE : FUR), 0, 28.5, 0], limb(-11, 18, -17.5, 2, 4.3), limb(11, 18, 17.5, 2, 4.3),
      ...[-1, 1].flatMap(s => [[...shag(5.4, 3, 7, 3), s * 18, 1.2, 2.5], ...[-3, 0, 3].map(t => ball(1.25, FACE, s * 18 + t, 0.9, 8.9))]),
      // a scarf, because it's cold up there
      [new T.TorusGeometry(9.2, 2, 7, 18), MAIN, 0, 37.5, 1, Math.PI / 2], [new T.BoxGeometry(3.4, 11, 1.4), MAIN, 5, 31.5, 10.4, -0.12, 0, 0.12]], all);
    const head = new T.Group(); head.position.set(0, 39.5, 1); all.add(head);
    model(kit, [[...shag(9.5, 10, 8.5, 4), 0, 5, 0], [new T.SphereGeometry(6.8, 14, 10), FACE, 0, 4, 3.4], pill(2.2, 5, INK, 0, -0.1, 8.6, 0, 0, Math.PI / 2), ball(1.6, 0xf08a90, 0, -0.9, 9.6), cone(0.7, 1.9, WHITE, -2.6, 1, 10.6, Math.PI), cone(0.7, 1.9, WHITE, 2.6, 1, 10.6, Math.PI), ball(1.5, 0x44467a, 0, 3.6, 10.2),
      cone(1.7, 7, HORN, -9.6, 11, 0, 0, 0, 0.7), cone(1.7, 7, HORN, 9.6, 11, 0, 0, 0, -0.7),
      // bobble hat
      [new T.SphereGeometry(8.6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAIN, 0, 11, 0], [new T.TorusGeometry(8.5, 1.5, 7, 20), WHITE, 0, 11, 0, Math.PI / 2], ball(3, WHITE, 0, 20.6, 0, 2)], head);
    const eyes = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * 3.1, 7, 8.6); head.add(e); model(kit, [ball(2.7, WHITE, 0, 0, 0, 2), ball(1.2, INK, -s * 0.3, -0.2, 2, 1)], e); return e; });
    const brow = model(kit, [[...shag(3.4, 1, 1.4, 1, PALE), -3.2, 0, 0, 0, 0, -0.18], [...shag(3.4, 1, 1.4, 1, PALE), 3.2, 0, 0, 0, 0, 0.18]], head); brow.position.set(0, 10.7, 9);
    const arms = [-1, 1].map(s => { const a = new T.Group(); a.position.set(s * 13, 34, 0); all.add(a); model(kit, [limb(0, 0, s * 4, 21, 3.9), [...shag(4.6, 4.6, 4.2, 3), s * 4.6, 24, 0], [new T.SphereGeometry(3, 8, 6), FACE, s * 4.4, 24, 2.6], ...[-2.6, 0, 2.6].map(x => ball(1.3, FACE, s * 4.6 + x, 28.6, 0.8))], a); return a; });
    return { all, head, eyes, brow, arms };
  };

  // The big one, standing across the whole pass. The way through is a gate (yetiLegs); this is the rest of it.
  OBSTACLES.yeti = {
    bang: 'OOF!', far: 1300, size: { h: 60, r: 1 }, dodge: false, bake: false, crash: ['Kicked by a yeti', 'You flew into a leg. It has filed a complaint about the tickling.'],
    touches: watch((o, me) => { const side = Math.abs((me.x - o.x) * Math.cos(o.heading) + (me.z - o.z) * Math.sin(o.heading)), up = me.y - o.base; return Math.abs(o.d) < 4.5 && up < 18 && Math.abs(side - (17.5 - (up - 2) * 0.4)) < 4.6; }),
    build: (kit, o, at) => { o.y = makeYeti(kit, at); at.rotation.y = -o.heading; },
    // Waves hello from far off, then notices where you're headed
    move: (o, time) => { const d = left(o, time); talk(o, time, 'hi', d < 165 && d > 60, 'Oh! Hello!', 62, 2.4, 'yeti'); talk(o, time, 'hey', d < 46 && d > 0, 'Hey! Eyes up here!', 34, 2, 'yetiGasp'); const shock = ease(75, 42, d), { head, eyes, brow, arms, all } = o.y; all.rotation.z = Math.sin(time * 1.1) * 0.012; head.rotation.set(0.12 + shock * 0.62, Math.sin(time * 0.5) * 0.25 * (1 - shock), Math.sin(time * 2.2) * 0.06 * (1 - shock)); for (const e of eyes) e.scale.setScalar(1 + shock * 0.42); brow.position.y = 10.7 + shock * 2.4;
      arms.forEach((a, i) => { const s = i ? 1 : -1, wave = i ? Math.sin(time * 4.5) * 0.28 : 0; a.rotation.set(shock * 0.25, 0, -s * (i ? 0.25 : 2.5) * (1 - shock) + s * shock * 0.42 + wave * (1 - shock)); }); }
  };
  GATES.yetiLegs = { kind: 'dive', deep: true, bake: false, edge: 5.5, ahead: 'That\'s a yeti. Dive between its legs', crash: ['Yeti wedgie', 'Pull both toggles early, then let go fast. Lower than you think. Much lower.'], build: () => {} };

  // Small yetis with good aim. A snowball to the face shoves you sideways but doesn't end the flight.
  OBSTACLES.thrower = {
    bang: 'SPLAT!', far: 500, size: { h: 5, r: 1.3 }, bake: false, crash: ['Snowball', ''],
    touches: watch((o, me) => o.t > 0.3 && o.t < 1 && Math.hypot(me.x - o.ballAt[0], me.y - o.ballAt[1], me.z - o.ballAt[2]) < 2.3),
    bump: (o, { s, say, me, sparkle }) => { o.gone = true; shake(s, -Math.sign(o.side), 1.6); for (let i = 0; i < 3; i++) sparkle(me.x, me.y + 0.5, me.z, SNOW); Sound.play('splat'); say(o.side > 0 ? 'Snowball to the face!' : 'Direct hit. The yeti is dancing', 1.8); },
    build: (kit, o, at) => { const { T, lump } = kit; o.y = makeYeti(kit, at); o.y.all.scale.setScalar(0.1); const p = kit.course.near(o.x, o.z); o.aim = [...across(o, 1.5 * Math.sign(o.side) - o.side), p.y - o.base]; o.toss = model(kit, [[lump(0.95, 1, 0.1), SNOW]], at); o.y.all.rotation.y = -o.heading - Math.sign(o.side) * 0.7; },
    move: (o, time) => { const d = left(o, time), t = o.t = clamp((52 - d) / 46, 0, 1.25), [ax, az, ay] = o.aim, u = 1 - t, y = 6 * u + ay * t + Math.sin(Math.min(1, t) * Math.PI) * 5, { arms, all, head } = o.y; o.toss.position.set(ax * t, y - Math.max(0, t - 1) * 30, az * t); o.toss.visible = !o.gone && t < 1.24; o.ballAt = [o.x + ax * t, o.base + y, o.z + az * t];
      if (Cast.once(o, time, 'throw', d < 52 && d > 0)) Sound.play('dive'); const throwing = ease(66, 54, d) - ease(54, 46, d), party = o.gone || t > 1.1; arms[0].rotation.set(-throwing * 1.4 + ease(54, 46, d) * 1.2 * !party, 0, party ? Math.sin(time * 9) * 0.6 : 0.2); arms[1].rotation.z = party ? Math.sin(time * 9 + 1) * 0.6 : -2.4; all.position.y = party ? Math.abs(Math.sin(time * 8)) * 0.9 : 0; head.rotation.z = Math.sin(time * 3) * 0.12; }
  };

  // Skis down the glacier ahead of you, in full control until suddenly not
  OBSTACLES.skier = {
    size: { h: 1, r: 1 }, dodge: false, bake: false, crash: ['Skier', ''], touches: watch(() => false),
    build: (kit, o, at) => {
      const { T, MAIN, INK, TRIM } = kit, { box, pill, ball, rod } = bits(T); o.man = new T.Group(); at.add(o.man);
      model(kit, [pill(0.42, 0.8, 0xe8506a, 0, 1.9, 0, 0.35), ball(0.42, TRIM, 0, 2.95, -0.3), box(0.6, 0.22, 0.2, INK, 0, 2.98, -0.66), pill(0.2, 0.7, INK, -0.25, 0.8, 0, -0.3), pill(0.2, 0.7, INK, 0.25, 0.8, 0, -0.3), box(0.24, 0.1, 3.4, MAIN, -0.3, 0.1, -0.2), box(0.24, 0.1, 3.4, MAIN, 0.3, 0.1, -0.2), rod(0.05, 2, INK, -0.9, 1.3, 0.3, 0.5), rod(0.05, 2, INK, 0.9, 1.3, 0.3, 0.5)], o.man);
      o.pile = new T.Group(); at.add(o.pile); model(kit, [[kit.lump(2, 1, 0.12, 0.7), SNOW, 0, 0, 0], box(0.24, 3.4, 0.1, MAIN, -0.6, 2.2, 0, 0.1, 0, 0.35), box(0.24, 3.4, 0.1, MAIN, 0.7, 2.1, 0, -0.2, 0, -0.3), rod(0.05, 2, INK, 1.5, 1.4, 0.4, 0.3, 0, -0.7), ball(0.4, TRIM, -1.7, 0.9, 1)], o.pile);
      o.spot = zz => { const x = kit.course.bend(zz) + Math.sin(zz * 0.05) * 9; return [x, zz, kit.height(x, zz)]; };
    },
    move: (o, time, at) => { const gone = -left(o, time), stop = 285, run = clamp(gone + 38, 30, stop), z = o.home.z - run, down = run >= stop; const seen = gone > -230 && gone < stop + 40; [o.x, o.z, o.base] = o.spot(z); const [bx] = o.spot(z - 2); talk(o, time, 'brag', gone > 60, 'I have a SYSTEM!', 5, 2.4); talk(o, time, 'oops', down && seen, 'I meant to do that', 5, 3, 'bonk'); o.man.visible = seen && !down; o.pile.visible = seen && down; o.man.rotation.set(0.2, -Math.atan2(bx - o.x, 2), -(bx - o.x) * 0.35); if (run > stop - 45) o.man.rotation.x = (run - stop + 45) * 0.42; o.man.position.y = run > stop - 45 ? Math.sin((run - stop + 45) / 45 * Math.PI) * 4 : 0; }
  };

  OBSTACLES.sauna = {
    bang: 'STEAMY!', far: 700, size: { h: 9, r: 4 }, bake: false, touches: watch(), crash: ['Sauna crasher', 'You let all the heat out. In Finland, that\'s a felony.'],
    build: (kit, o, at) => {
      const { T, L, WHITE, MAIN, puff } = kit, { box, pill, ball, rod } = bits(T), WOOD = 0xb07a4a, DARK = 0x7c5236; o.boat = new T.Group(); at.add(o.boat);
      model(kit, [box(9, 0.8, 8, DARK, 0, 0.3, 0), ...[-3, -1, 1, 3].map(x => box(1.7, 0.2, 8, WOOD, x, 0.8, 0)), box(5.4, 4, 5, WOOD, -0.8, 2.9, -0.8), ...[1.6, 2.6, 3.6].map(y => box(5.5, 0.16, 5.1, DARK, -0.8, y, -0.8)), box(4, 0.4, 6.4, SNOW, -2.5, 5.7, -0.8, 0, 0, 0.5), box(4, 0.4, 6.4, SNOW, 0.9, 5.7, -0.8, 0, 0, -0.5), box(1.4, 2.8, 0.2, DARK, -1.6, 2.3, 1.8), box(1.2, 1, 0.2, 0xffd977, 0.6, 3.2, 1.8), rod(0.4, 2.6, 0x5a5872, 0.8, 7, -1.6),
        // a man in a towel
        pill(0.55, 0.8, SKIN, 3, 3, 2.4), pill(0.6, 0.5, WHITE, 3, 2.1, 2.4), ball(0.5, 0xe8705a, 3, 4.4, 2.4), rod(0.16, 1.2, SKIN, 2.8, 1.3, 2.4), rod(0.16, 1.2, SKIN, 3.3, 1.3, 2.4), rod(0.14, 1.5, SKIN, 3.8, 4.1, 2.4, 0, 0, -0.5), rod(0.14, 1.2, SKIN, 2.3, 3.2, 2.6, 0, 0, 0.6), box(0.7, 0.3, 0.6, MAIN, 3, 4.85, 2.4)], o.boat);
      o.steam = [0, 1, 2, 3].map(() => { const p = new T.Mesh(puff, kit.mat(L.cloud[0], { shade: 0.4, flatShading: false })); at.add(p); return p; });
    },
    move: (o, time) => { const d = left(o, time); talk(o, time, 'door', d < 62 && d > 5, 'Were you born in a barn?!', 7.5, 2.6); o.boat.rotation.set(Math.sin(time * 0.9) * 0.03, 0, Math.sin(time * 1.2) * 0.03); o.steam.forEach((p, i) => { const t = (time * 0.3 + i / 4) % 1; p.position.set(0.8 + t * 2.5, 8.6 + t * 7, -1.6); p.scale.setScalar((0.5 + t * 1.3) * Math.min(1, (1 - t) * 4)); }); }
  };

  OBSTACLES.floe = {
    bang: 'CLONK!', far: 700, size: { h: 11, r: 4 }, crash: ['Iceberg, right ahead', 'There was room on the door.'],
    build: (kit, o, at) => { const { lump } = kit, c = (x, y, z, k) => k.set(y > 4.5 ? SNOW : y > 1.2 ? 0xbfe4ee : 0x7fc3da); model(kit, [[lump(4.2, 1, 0.24, 2.5), c, 0, 0, 0], [lump(2.6, 1, 0.24, 2), c, 3, 0, 1.6], [lump(2.2, 1, 0.2, 1.4), c, -3.4, 0, 0.6]], at); }
  };

  // Rope bridge, with a goat that got halfway and had second thoughts
  GATES.ropeBridge = {
    kind: 'dive', deep: true, edge: 5.5, bake: false, ahead: 'Rope bridge ahead. Dive under it', crash: ['Bridge goat 1, you 0', 'Pull both toggles early, then let go fast to dive under it.'],
    build: (kit, g, at) => { fade(kit, g, at, 600);
      const { box } = bits(kit.T), W = 62, parts = [], y0 = g.edge + 0.5;
      const deck = x => y0 + 4 * (x / W) ** 2;
      for (let x = -W; x <= W; x += 2) parts.push(box(1.6, 0.4, 4.6, Math.round(x / 2) % 3 ? 0xb07a4a : 0x93603e, x, deck(x), 0));
      for (let x = -W + 4; x < W; x += 8) { const tilt = Math.atan2(deck(x + 4) - deck(x - 4), 8); for (const z of [-2.2, 2.2]) parts.push(box(0.14, 2.2, 0.14, 0xe6d3a8, x, deck(x) + 1.1, z), box(8.2, 0.16, 0.16, 0xe6d3a8, x, deck(x) + 2.2, z, 0, 0, tilt)); }
      
      model(kit, parts, at, 0.0016);
    }
  };

  OBSTACLES.bridgeGoat = {
    far: 500, size: { h: 1, r: 1 }, dodge: false, bake: false, touches: watch(() => false),
    build: (kit, o, at) => { const { T, INK, WHITE } = kit, { box, rod, pill, ball } = bits(T), gy = 0; at.rotation.y = -o.heading; model(kit, [pill(0.8, 1.5, WHITE, 0, gy + 1.9, 0, 0, 0, Math.PI / 2), ...[-0.8, 0.8].flatMap(x => [-0.4, 0.4].map(z => rod(0.15, 1.2, WHITE, x, gy + 0.6, z))), box(0.9, 0.8, 0.8, WHITE, -1.6, gy + 3, 0.5, 0, 0.9, 0), box(0.5, 0.5, 0.5, 0xf2b0a4, -2, gy + 2.8, 1.1, 0, 0.9, 0), rod(0.12, 1.1, 0xc9a86a, -1.3, gy + 3.8, 0.2, -0.5, 0, 0.2), rod(0.12, 1.1, 0xc9a86a, -1.1, gy + 3.8, 0.7, -0.5, 0, -0.2), ball(0.13, INK, -2, gy + 3.15, 0.75), ball(0.13, INK, -1.5, gy + 3.15, 1.05), box(0.24, 0.8, 0.24, WHITE, -1.9, gy + 2.2, 1, 0.2)], at); },
    move: (o, time) => { const d = left(o, time); talk(o, time, 'stuck', d < 88 && d > 15, 'I have made a mistake', 5, 2.6, 'bleat'); }
  };

  // Cable car. The cars hang under the cable and run as an obstacle (cableCars), so they can move.
  GATES.cableway = {
    kind: 'hop', edge: -0.5, bake: false, ahead: 'Cable car ahead. Hop over the cable', crash: ['Lift ticket, please', 'Pull both toggles about a second before the cable to hop over it.'],
    build: (kit, g, at) => { fade(kit, g, at, 600); const { T, INK, MAIN, WHITE, height } = kit, { box, rod, ball } = bits(T), parts = []; for (const s of [-1, 1]) { const x = s * 46, y = height(g.x + x, g.z), top = Math.max(g.edge + 2, y + 6); parts.push(rod(0.9, top - y + 6, MAIN, x, (top + y) / 2 - 3, 0), box(1.4, 0.8, 5.4, 0x5a5872, x, g.edge + 0.2, 0)); } for (const z of [-1.6, 1.6]) parts.push(box(150, 0.16, 0.16, INK, 0, g.edge, z)); for (let i = -5; i <= 5; i++) parts.push(ball(0.55, i % 2 ? MAIN : WHITE, i * 8, g.edge, i % 2 ? 1.6 : -1.6)); model(kit, parts, at); }
  };
  OBSTACLES.cableCars = {
    far: 600, size: { h: 1, r: 1 }, dodge: false, bake: false, crash: ['Cable car', ''], touches: watch(() => false),
    build: (kit, o, at) => { const { T, INK, MAIN, WHITE, TRIM } = kit, { box, rod, ball } = bits(T), y = kit.course.near(o.x, o.z).y - 0.5 - o.base;
      o.cars = [0, 1, 2, 3].map(i => { const c = new T.Group(); c.position.set(0, y, i % 2 ? 1.6 : -1.6); at.add(c); model(kit, [rod(0.1, 1.6, INK, 0, -0.7, 0), box(3.4, 0.4, 2.4, INK, 0, -1.6, 0), box(3.2, 1.2, 2.2, i % 2 ? TRIM : MAIN, 0, -3.8, 0), box(3, 1.4, 2, 0xbfe4ee, 0, -2.5, 0), ...[-1.55, 0, 1.55].map(x => box(0.14, 1.5, 2.24, i % 2 ? TRIM : MAIN, x, -2.5, 0)), ball(0.42, SKIN, -0.8, -2.6, 0.95), ball(0.42, 0xb87b50, 0.8, -2.6, 0.95), ball(0.08, INK, -0.9, -2.5, 1.36), ball(0.08, INK, -0.7, -2.5, 1.36), ball(0.08, INK, 0.7, -2.5, 1.36), ball(0.08, INK, 0.9, -2.5, 1.36), box(3.2, 0.16, 0.2, WHITE, 0, -3.3, 1.12)], c); return c; }); },
    move: (o, time) => { const d = left(o, time); talk(o, time, 'cable', d < 95 && d > 30, 'Is that extra?', 14, 2.4); o.cars.forEach((c, i) => { const way = i % 2 ? 1 : -1, x = ((time * 3.2 + i * 22) % 88) - 44; c.position.x = way * x; c.rotation.z = Math.sin(time * 1.4 + i) * 0.07; }); }
  };

  GATES.iceArch = {
    kind: 'dive', deep: true, edge: 5.5, bake: false, ahead: 'Ice arch ahead. Dive through it', crash: ['Brain freeze', 'Pull both toggles early, then let go fast to dive under it.'],
    build: (kit, g, at) => { fade(kit, g, at, 900);
      const { T, lump } = kit, { cone } = bits(T), BLUES = [0xa9dcec, 0xcdebf3, 0x8ccbe4], parts = [], R = 32, high = g.edge + 2.7;
      // wedges of old blue ice leaning on each other, with snow along the top
      for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI, c = Math.cos(a), n = Math.sin(a), x = c * R, y = n ** 0.7 * high, tilt = Math.atan2(c * high, n * R), thick = 5 + Math.abs(c) * 3.5; parts.push([lump(4.4, 0, 0.12, thick / 8), BLUES[i % 3], x, y + 0.6, 0.4 - i % 2, i * 1.1, 0, -tilt], [new T.BoxGeometry(6.6, thick, 5.6), BLUES[(i + 1) % 3], x, y + (n > 0.5 ? 0.2 : -1), 0, 0, (i * 5 % 4 - 1.5) * 0.1, -tilt]); if (n > 0.35) parts.push([lump(3.9, 1, 0.12, 0.34), SNOW, x, y + thick / 2 + 0.3, 0, 0, i, -tilt]); }
      for (let i = -5; i <= 5; i++) if (i) parts.push(cone(0.45, 1.6 + Math.abs(i * 37 % 3) * 0.5, 0xc9ecf3, i * 3.4, g.edge - 0.1, i % 2 ? 1.6 : -1, Math.PI));
      model(kit, parts, at);
    }
  };

  // Laundry day on the lake
  GATES.laundry = {
    kind: 'hop', edge: -0.5, bake: false, ahead: 'That\'s the village washing line. Hop over it', crash: ['Dirty laundry', 'You are now wearing someone\'s long johns. Pull both toggles about a second before the line.'],
    build: (kit, g, at) => { fade(kit, g, at, 700);
      const { T, INK, MAIN, WHITE, TRIM } = kit, { box, rod, ball } = bits(T), y = g.edge, parts = [], wood = 0x93603e, BLUE = 0x4f7fb0, PINK = 0xf08aa0;
      for (const s of [-1, 1]) parts.push(rod(0.5, y + 6, wood, s * 40, y / 2 - 2, 0), box(0.5, 0.5, 5, wood, s * 40, y + 0.2, 0), rod(2.4, 0.8, TRIM, s * 40, 0.2, 0)); parts.push(box(80, 0.14, 0.14, INK, 0, y, 0));
      const johns = (x, c) => [box(2.4, 1.9, 0.24, c, x, y - 1, 0), box(0.9, 3, 0.24, c, x - 0.7, y - 3.2, 0.1, 0.06), box(0.9, 3, 0.24, c, x + 0.7, y - 3.2, 0.1, -0.05), box(3.8, 0.7, 0.24, c, x, y - 0.6, 0), ...[0.5, 1.1, 1.7].map(d => ball(0.12, INK, x, y - d, 0.16))], sock = (x, c) => [box(0.6, 1.7, 0.2, c, x, y - 0.9, 0), box(1.1, 0.6, 0.2, c, x + 0.25, y - 1.8, 0), box(0.62, 0.3, 0.22, WHITE, x, y - 0.3, 0)];
      // underpants: a yeti's
      const pants = (x, c) => [box(7, 1.2, 0.26, WHITE, x, y - 0.7, 0), box(6.8, 1.7, 0.26, c, x, y - 2, 0), box(2.6, 1.6, 0.26, c, x, y - 3.4, 0), ...[-2.2, 0, 2.2].map(d => ball(0.42, WHITE, x + d, y - 1.9, 0.06))];
      const shirt = (x, c) => [box(2.4, 3, 0.22, c, x, y - 1.6, 0), box(4.4, 0.9, 0.22, c, x, y - 0.6, 0)];
      parts.push(...johns(-6, MAIN), ...pants(3, PINK), ...sock(-11, TRIM), ...sock(-13, BLUE), ...johns(12, WHITE), ...shirt(18, BLUE), ...shirt(-18, WHITE), ...sock(22, MAIN), ...sock(24, TRIM), ...johns(-25, BLUE), ...shirt(30, PINK), ...pants(-33, TRIM)); for (let x = -34; x <= 34; x += 3) parts.push(box(0.16, 0.6, 0.3, wood, x, y + 0.1, 0));
      model(kit, parts, at);
    }
  };


  // More ways to say it, and the noises that go with it. Every crash line ends with a tip.
  const lines = {
    snowPine: [['Early ornament', 'A lovely tree topper. Follow the diamonds around the pines.'], ['You found the tree line', 'With your face. Follow the diamonds around the pines.'], ['Sap happens', 'Smells great, though. Follow the diamonds around the pines.']],
    crag: [['Geology lesson', 'That was granite. Follow the diamonds around it.'], ['Rock climbing, the fast way', 'You skipped the climbing. Follow the diamonds around it.']],
    snowball: [['Strike!', 'The mountain bowls a perfect game. Go around on the diamond side.'], ['Now boarding', 'There was room for one more in there. Go around on the diamond side.']],
    leapingDeer: [['Oh, deer', 'It had the right of way, and a good lawyer. The diamonds go the other way around.'], ['Midair moose? No. Deer.', 'Stay on the diamonds. The deer always lands on the other side.']],
    partyBalloon: [['Party\'s over', 'Balloons get the right of way. Follow the diamonds around them.'], ['The fondue is ruined', 'Follow the diamonds around the balloons.']],
    yeti: [['Kicked by a yeti', 'It says you tickled first. Aim for the middle.'], ['Shin splints', 'His, somehow. Stay right between the legs.']],
    yetiLegs: [['Yeti wedgie', 'Pull both toggles early, then let go fast. Lower than you think.'], ['Below the belt', 'Not far enough below. Pull both early, then let go fast.'], ['We don\'t talk about this', 'Neither will the yeti. Pull both early, then let go fast to dive.']],
    sauna: [['Sauna crasher', 'You let all the heat out. Follow the diamonds around the raft.'], ['Towel required', 'House rules. Follow the diamonds around the raft.']],
    floe: [['Iceberg, right ahead', 'There was room on the door. Follow the diamonds around the ice.'], ['Brrr-utal', 'Ninety percent of it was below the water. You found the rest. Follow the diamonds.']],
    ropeBridge: [['Goat 1, you 0', 'Pull both toggles early, then let go fast to dive under it.'], ['Bridge closed for repairs', 'Starting now. Pull both early, then let go fast to dive under it.']],
    cableway: [['Lift ticket, please', 'Pull both toggles about a second before the cable to hop over it.'], ['Everyone in the cable car clapped', 'Pull both toggles about a second before the cable to hop over it.']],
    iceArch: [['Brain freeze', 'Pull both toggles early, then let go fast to dive under it.'], ['It took ten thousand years to make', 'And you one second. Pull both early, then let go fast to dive under it.']],
    laundry: [['Dirty laundry', 'Those are a yeti\'s. Pull both toggles about a second before the line.'], ['Tumble dry', 'Pull both toggles about a second before the line to hop over it.']]
  };
  for (const [id, list] of Object.entries(lines)) Jokes.crashes(id, list);
  let ready = false; News.on('menu', () => {
    if (ready || typeof Sound === 'undefined') return; ready = true;
    Sound.add('rumble', (n, t) => { n.hiss(t, 2.2, 260, 520, { vol: 0.5, q: 0.7, attack: 0.9 }); n.hiss(t, 2.2, 90, 160, { vol: 0.4, type: 'lowpass', attack: 0.9 }); for (let i = 0; i < 8; i++) n.knock(t + 0.5 + i * 0.19 + Math.random() * 0.08, 210 + Math.random() * 120, 0.16); });
    Sound.add('yeti', (n, t) => { n.voice(t, [[0, 100], [0.18, 165], [0.5, 135], [0.8, 88]], [[[420, 760, 480], 1, 3], [[950, 1250, 950], 0.8, 4], [2500, 0.4]], { vol: 0.8, breath: 0.4, rough: [24, 0.6], attack: 0.05 }); n.voice(t + 0.9, [[0, 115], [0.2, 205], [0.65, 98]], [[[420, 820, 450], 1, 3], [[950, 1300, 950], 0.8, 4], [2500, 0.4]], { vol: 0.8, breath: 0.4, rough: [22, 0.6], attack: 0.05 }); });
    Sound.add('yetiGasp', (n, t) => { n.hiss(t, 0.35, 900, 2400, { vol: 0.35, attack: 0.2 }); n.voice(t + 0.37, [[0, 170], [0.16, 340], [0.55, 220]], [[[380, 480, 420], 1, 4], [[800, 1000, 850], 0.7], [2500, 0.3]], { vol: 0.8, breath: 0.12, attack: 0.03 }); });
    Sound.add('bleat', (n, t) => n.voice(t, [[0, 290], [0.1, 365], [0.6, 345], [0.85, 270]], [[[650, 850, 800], 1, 4], [1750, 0.8], [2900, 0.45]], { vol: 0.54, breath: 0.1, rough: [9.5, 0.65], attack: 0.04, shaky: 0.025 }));
    Sound.add('wind', (n, t) => { n.hiss(t, 3, 350, 900, { vol: 0.3, q: 4, attack: 1.2 }); n.hiss(t + 1.4, 3, 800, 420, { vol: 0.25, q: 5, attack: 1 }); });
    Sound.add('splat', (n, t) => { n.hiss(t, 0.2, 2600, 700, { vol: 0.55 }); n.tone(t, [[0, 480], [0.12, 180]], { type: 'triangle', vol: 0.25 }); });
  });
}
