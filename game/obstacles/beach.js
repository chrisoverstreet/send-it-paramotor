// The beach: jet skis, kites, sharks, dolphins, parasails, pool floats, a fries thief, and things to hop and dive.
// Everything that moves runs off the flight's clock (or the pilot's own steps), so it stops when the game is paused.
{
  // Small shape helpers, shared with levels/beach.js
  let lawn;
  const cyl = (r, h, n = 8) => new THREE.CylinderGeometry(r, r, h, n), ball = (r, n = 1) => new THREE.IcosahedronGeometry(r, n), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n), slab = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  // Someone about 1.8 m tall, facing -z
  const person = (T, skin, color, cheer) => [[slab(0.17, 0.8, 0.2), skin, -0.13, 0.4, 0], [slab(0.17, 0.8, 0.2), skin, 0.13, 0.4, 0], [slab(0.5, 0.34, 0.3), color, 0, 0.88, 0], [slab(0.46, 0.5, 0.26), skin, 0, 1.24, 0], [new THREE.SphereGeometry(0.22, 6, 4), skin, 0, 1.7, 0], [slab(0.36, 0.1, 0.12), 0x24405c, 0, 1.74, -0.17],
    [slab(0.12, 0.62, 0.12), skin, -0.32, cheer ? 1.75 : 1.15, 0], [slab(0.12, 0.62, 0.12), skin, 0.32, cheer ? 1.75 : 1.15, 0]];
  globalThis.BEACH = { cyl, ball, cone, slab, person, get lawn() { return lawn ||= new THREE.Color(0xb9c474); } };

  const TEAL = 0x2fa9a4, PINK = 0xf58fae, SKIN = [0xf0c39b, 0xb97a50, 0x7a4c33], WETSUIT = 0x2b3f55, { sin, cos, abs, hypot, PI, min, max } = Math;
  // One painted model with ink lines around it, dropped in the distance where they'd be a blur. Materials are shared by everything in the same world.
  const solid = ({ T, art, toon, join }, parts, to) => {
    const m = art.beach ||= { paint: toon({ vertexColors: true, flatShading: true, side: T.DoubleSide }), pen: art.outline(0.0042, { most: 0.3 }), foam: new T.MeshBasicMaterial({ color: 0xfffdf4, transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide }) };
    const o = new T.Mesh(join(parts), m.paint); o.castShadow = true; const lines = new T.Mesh(o.geometry, m.pen); o.add(lines); to?.add(o);
    o.ticks = [(_, cam) => { const e = o.matrixWorld.elements; lines.visible = hypot(e[12] - cam.position.x, e[14] - cam.position.z) < 260; }]; o.onBeforeRender = (_, __, cam) => { for (const f of o.ticks) f(art.clock.value, cam); }; return o;
  };
  const foam = (kit, inner, outer, to, y = 0.12) => { const o = new kit.T.Mesh(new kit.T.RingGeometry(inner, outer, 22).rotateX(-PI / 2), kit.art.beach.foam); o.position.y = y; to.add(o); return o; };
  // Runs f just before something is drawn. The art clock stands still while the game is paused.
  const each = (o, kit, f) => { if (o.ticks) o.ticks.push(f); else o.onBeforeRender = () => f(kit.art.clock.value); };
  // Gates register here so the level can skip drawing what's far ahead or well behind. Obstacles have `far` for that.
  const HIDDEN = -60;   // how deep things wait underground until they're wanted
  BEACH.cull = (art, z) => { for (const c of art.gates || []) c.at.visible = c.back ? z - c.z < 60 && c.z - z < 1000 : c.z - z < 60 && z - c.z < 1000; };
  const upright = (o, me) => me.y - 1 < o.base + o.h && me.y > o.base - 1 && hypot(me.x - o.x, me.z - o.z) < o.r + 0.7;
  const add = (name, type) => { OBSTACLES[name] = { bake: false, far: 620, touches: upright, ...type }; };
  const gate = (name, type) => { GATES[name] = { bake: false, ...type, build: (kit, g, at) => { (kit.art.gates ||= []).push({ at, z: g.z, back: Math.cos(g.heading) < 0 }); type.build(kit, g, at); } }; };
  const chat = (o, t, who, up, secs = 2.6) => { if (Cast.once(o, t, 'say', Cast.cue(o, t, 3) >= 0)) { const text = Jokes.line(who, o.says); if (text) Comic.bubble(text, () => ({ x: o.x, y: o.base + up, z: o.z }), secs); } };
  const scenery = (name, type) => add(name, { size: { h: 0, r: 0 }, dodge: false, crash: ['', ''], touches: () => false, ...type });

  // ---- Things to steer around ----
  add('kite', {
    size: { h: 18, r: 2 }, bang: 'TWANG!', crash: ['Go fly a kite', 'You did. With your face. Follow the diamonds around the strings.'],
    build: (kit, o, at) => {
      const { T, MAIN, WHITE, TRIM, INK } = kit, [a, b] = [[MAIN, TRIM], [TEAL, WHITE], [PINK, TEAL]][o.look], y = 14.2, up = o.up3 = new T.Group(); at.add(up);
      const tri = (x1, y1, x2, y2, x3, y3) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([x1, y1, 0, x2, y2, 0, x3, y3, 0], 3)); g.computeVertexNormals(); return g; };
      solid(kit, [[tri(0, 0, 0, 2.6, -2.3, 0), a, 0, y, 0], [tri(0, 0, 2.3, 0, 0, 2.6), b, 0, y, 0], [tri(0, 0, -2.3, 0, 0, -3.8), b, 0, y, 0], [tri(0, 0, 0, -3.8, 2.3, 0), a, 0, y, 0], [slab(0.12, 6.4, 0.12), INK, 0, y - 0.6, -0.1], [slab(4.6, 0.12, 0.12), INK, 0, y, -0.1],
        [slab(0.5, 0.5, 0.1), INK, -0.75, y + 0.55, 0.1], [slab(0.5, 0.5, 0.1), INK, 0.75, y + 0.55, 0.1], [slab(1.5, 0.2, 0.1), INK, 0, y - 0.9, 0.1],   // it has a face, and it has seen you
        [slab(0.09, y - 2, 0.09), INK, 0, (y - 2) / 2 + 1.6, 0]], up);
      const tail = solid(kit, [0, 1, 2, 3].map(i => [slab(1.1, 0.4, 0.08), i % 2 ? a : b, (i % 2 - 0.5) * 0.5, -0.4 - i * 1.1, 0.4 * i, 0, 0, i % 2 ? 0.4 : -0.4]), up); tail.position.y = y - 3.8; each(tail, kit, t => { tail.rotation.set(0.1 * sin(t * 2.3), 0, 0.3 * sin(t * 3)); });
      solid(kit, person(T, SKIN[o.look], a, true), at);
    },
    move: (o, t) => { o.up3.rotation.z = sin(t * 1.3 + o.look * 2) * 0.05; o.up3.rotation.x = -0.04 + sin(t * 0.9 + o.look) * 0.03; chat(o, t, 'kite', 2.4); }
  });

  // Jet skis swing about in their own lane, always clear of the diamonds
  const jetski = (kit, look, at) => {
    const { T, MAIN, WHITE, TRIM, INK } = kit, a = [MAIN, TEAL, TRIM][look], nose = cone(0.75, 1.7, 6); nose.rotateX(-PI / 2); nose.scale(1, 0.6, 1);
    solid(kit, [[slab(1.45, 0.6, 2.7), WHITE, 0, 0.45, 0.3], [nose, WHITE, 0, 0.47, -1.7], [slab(1.55, 0.22, 2.8), a, 0, 0.6, 0.3], [slab(0.7, 0.5, 1.7), INK, 0, 0.98, 0.7], [slab(0.8, 0.7, 0.9), a, 0, 1.05, -0.75, -0.35], [slab(1.3, 0.1, 0.1), INK, 0, 1.55, -0.6],
      [slab(0.24, 0.24, 0.8), WETSUIT, -0.42, 1.2, 0.3], [slab(0.24, 0.24, 0.8), WETSUIT, 0.42, 1.2, 0.3], [slab(0.62, 0.85, 0.42), look ? TRIM : TEAL, 0, 1.75, 0.5, -0.25], [ball(0.27), SKIN[look], 0, 2.42, 0.3], [slab(0.46, 0.14, 0.16), INK, 0, 2.46, 0.07], [slab(0.6, 0.12, 0.6), a, 0, 2.66, 0.34],   // backwards cap, obviously
      [slab(0.14, 0.14, 0.9), SKIN[look], -0.45, 1.8, 0], [slab(0.14, 0.14, 0.9), SKIN[look], 0.45, 1.8, 0]], at);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 1.2, -3.4, 0, 11, -1.7, 0, 10, 0.5, 0, 1.2, 1.7, 0, 10, 3.4, 0, 11, -0.3, 0, 1.4, 0, 0, 7, 0.3, 0, 1.4], 3)); const wake = new T.Mesh(g, kit.art.beach.foam); wake.position.y = 0.14; at.add(wake);
    const tail = solid(kit, [[cone(0.5, 2.2, 6), WHITE, 0, 1, 2.6, 0.7]], at); each(tail, kit, t => { tail.scale.y = 0.8 + 0.3 * sin(t * 17); });
  };
  add('jetski', {
    size: { h: 3, r: 1.7 }, bang: 'VROOM!', crash: ['Right of way', 'The jet ski had it. It also had a lawyer. Follow the diamonds around them.'], build: (kit, o, at) => jetski(kit, o.look, at),
    move: (o, t, at) => { const a = t * 1.1 + o.look * 2, out = Math.sign(o.side), c = cos(o.heading), n = sin(o.heading), across = out * (1.8 + 1.8 * sin(a)), on = 5 * sin(a * 0.5); o.x = o.home.x + c * across + n * on; o.z = o.home.z + n * across - c * on; o.base = 0.12 * sin(t * 5 + o.look); chat(o, t, 'jetski', 3.2); at.rotation.set(0.05 * sin(t * 5), -o.heading - out * cos(a) * 0.5, -out * cos(a) * 0.3, 'YXZ'); }
  });
  // One of them would like to race. It's always 20 meters left of you and always slightly ahead.
  scenery('racer', {
    build: (kit, o, at) => { o.course = kit.course; jetski(kit, 2, at); },
    touches: (o, me) => { if (me.z < -640) o.z = min(o.z, me.z - 16 - 7 * sin(me.z * 0.02)); return false; },
    move: (o, t, at) => { const on = o.z < -700 && o.z > -2050; if (t < o.wave * 6) o.wave = 0; if (t > ((o.wave ||= 0) + 1) * 6) { o.wave = Math.floor(t / 6); News.tell('surf'); } if (!on) { o.base = HIDDEN; return; } const c = o.course, side = z => c.coast(z) + min(-22, c.bend(z) - c.coast(z) - 22), a = Math.atan2(side(o.z - 2) - side(o.z + 2), 4); o.x = side(o.z); const hopT = (-o.z % 170) / 26; o.base = hopT < 1 ? 7 * hopT * (1 - hopT) : 0; at.rotation.set(hopT < 1 ? 0.5 * (0.5 - hopT) : 0, -a, 0, 'YXZ'); }
  });

  add('shark', {
    size: { h: 5, r: 2.6 }, bang: 'CHOMP!', crash: ['Toe inspection', 'He was only going to count them. Follow the diamonds around the fins.'],
    build: (kit, o, at) => {
      const { T, WHITE, INK } = kit, GREY = 0x7d93a6, body = ball(1, 2); body.scale(0.95, 2.9, 1.05); const fin = cone(0.8, 1.7, 4); fin.scale(0.25, 1, 1); art(kit);
      const jump = o.jump = solid(kit, [[body, (x, y, z, c) => c.set(z < -0.25 ? WHITE : GREY), 0, 0, 0], [fin, GREY, 0, 0.1, 1.4, 0.9], [slab(0.2, 1.7, 0.7), GREY, -1.2, -0.3, -0.1, 0, 0, -0.9], [slab(0.2, 1.7, 0.7), GREY, 1.2, -0.3, -0.1, 0, 0, 0.9], [slab(1, 0.9, 0.3), 0xc9485b, 0, 1.75, -0.72, 0.35], ...[-0.36, -0.12, 0.12, 0.36].flatMap(x => [[cone(0.12, 0.34, 4), WHITE, x, 2.1, -0.82, PI], [cone(0.12, 0.34, 4), WHITE, x, 1.42, -0.98]]), [ball(0.17), INK, -0.72, 1.7, -0.25], [ball(0.17), INK, 0.72, 1.7, -0.25], [slab(1.7, 0.7, 0.2), GREY, 0, -2.9, 0.1]], at); jump.visible = false;
      const f = cone(0.6, 1.5, 4); f.scale(0.22, 1, 1); o.fins = new T.Group(); at.add(o.fins); solid(kit, [0, 1, 2].map(i => { const a = i * 2.1; return [f, GREY, cos(a) * 2.4, 0.5, sin(a) * 2.4, 0, -a, 0]; }), o.fins); foam(kit, 2.1, 2.7, o.fins);
    },
    touches: (o, me, s) => { const d = -Cast.ahead(o); if (d > -26 && o.at0 == null && !s.crashed) o.at0 = s.time; return o.at0 != null && upright(o, me); },
    move: (o, t) => {
      if (t === 0) o.at0 = null; const k = o.at0 == null ? -1 : (t - o.at0) / 1.9;
o.fins.rotation.y = -t * 0.9; o.fins.visible = k < 0 || k > 1;
      o.jump.visible = k >= 0 && k <= 1; if (o.jump.visible) { o.jump.position.y = -3 + 24 * k * (1 - k); o.jump.rotation.set(0.3 - k * 1.9, 0, 0); }
    }
  });
  function art(kit) { if (!kit.art.beach) solid(kit, [[slab(0.1, 0.1, 0.1), 0xffffff]]); }   // makes sure the shared materials exist

  add('floatie', {
    size: { h: 12, r: 4 }, bang: 'SQUEAK!', crash: ['Bird strike, sort of', 'Escaped pool floats answer to no one. Follow the diamonds around them.'],
    build: (kit, o, at) => {
      const { T, WHITE, INK, TRIM, MAIN } = kit, c = o.look ? TRIM : PINK, ring = new T.TorusGeometry(3, 1.35, 9, 20).rotateX(PI / 2), parts = [[ring, c, 0, 1, 0]];
      if (o.look) parts.push([ball(1.9, 2), c, 0, 4.4, -2.6], [slab(1.5, 0.45, 1.5), MAIN, 0, 4.1, -4.5], [cone(0.9, 1.6, 6), c, 0, 2.4, 3.6, 0.7]);   // a duck
      else { const neck = [[0, 2.4, -3, 0.85], [0, 3.9, -3.8, 0.8], [0, 5.5, -4, 0.75], [0, 7.1, -3.5, 0.72], [0, 8.5, -2.7, 0.75]]; for (const [x, y, z, r] of neck) parts.push([ball(r, 2), c, x, y, z]); for (let i = 0; i < 4; i++) { const [, y, z] = neck[i], [, y2, z2] = neck[i + 1]; parts.push([cyl(0.68, hypot(y2 - y, z2 - z), 9), c, 0, (y + y2) / 2, (z + z2) / 2, Math.atan2(z2 - z, y2 - y)]); } parts.push([ball(1.2, 2), c, 0, 9.3, -3], [cone(0.6, 1.5, 7), WHITE, 0, 9, -4.6, -PI / 2 - 0.3], [cone(0.36, 1, 7), INK, 0, 8.6, -5.4, -PI / 2 - 0.9], [cone(1, 2, 6), c, 0, 2.7, 3.7, 0.7]); }
      const y = o.look ? 5 : 9.6, z = o.look ? -3.6 : -3.5, w = o.look ? 1.25 : 0.95; for (const s of [-1, 1]) parts.push([ball(0.42), WHITE, s * w, y, z], [ball(0.24), INK, s * (w + 0.2), y, z - 0.2]);
      const f = o.f = new T.Group(); at.add(f); solid(kit, parts, f); f.rotation.y = -o.heading + (o.look ? 2.4 : -2.4); foam(kit, 4.2, 4.9, at); f.scale.setScalar(o.look ? 1.35 : 1.15);
    },
    move: (o, t) => { o.f.position.y = 0.25 * sin(t * 1.4 + o.look); o.f.rotation.z = 0.06 * sin(t * 1.1 + o.look * 2); }
  });

  // A tourist under a parachute, on a rope, behind a boat that has forgotten about them
  add('parasail', {
    size: { h: 20, r: 2.6 }, bang: 'TWANG!', crash: ['Tangled tourists', 'You two are close now. Follow the diamonds around the parasails.'],
    build: (kit, o, at) => {
      const { T, WHITE, TRIM, MAIN, INK } = kit, [a, b] = o.look ? [PINK, TEAL] : [MAIN, TRIM], out = Math.sign(o.side) || 1; at.rotation.y = -o.heading;
      const up = o.f = new T.Group(); at.add(up); const dome = new T.SphereGeometry(4.6, 16, 6, 0, 2 * PI, 0, PI * 0.42).scale(1, 0.72, 1);
      const cord = (x, z) => { const d = new T.Vector3(x, 6.6, z), g = new T.CylinderGeometry(0.04, 0.04, d.length(), 3); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); return [g, INK, x / 2, 11.6, z / 2]; };
      solid(kit, [[dome, (x, y, z, c) => c.set([a, WHITE, b, WHITE][Math.floor((Math.atan2(z, x) / PI + 1) * 6) % 4]), 0, 14.2, 0], ...[0, 1, 2, 3, 4, 5].map(i => cord(cos(i * PI / 3) * 4.4, sin(i * PI / 3) * 4.4)),
        ...[-1, 1].flatMap(d => [[ball(0.62), WHITE, d * 1.2, 16, 3.3], [ball(0.32), INK, d * 1.2, 15.95, 3.85]]), [slab(1.8, 0.24, 0.3), INK, 0, 14.9, 4.05]], up);   // the parachute isn't enjoying it either
      const guest = o.guest = new T.Group(); guest.position.y = 6.2; guest.rotation.y = PI; guest.scale.setScalar(1.4); up.add(guest); solid(kit, [...person(T, SKIN[o.look], b, true), [slab(0.62, 0.5, 0.42), 0xf28a3c, 0, 1.25, 0]], guest);
      const boat = o.boat = new T.Group(); boat.position.set(out * 5, 0, -26); at.add(boat); const bow = cone(1.15, 2.6, 6); bow.rotateX(-PI / 2); bow.scale(1, 0.55, 1);
      solid(kit, [[slab(2.2, 0.9, 4.6), WHITE, 0, 0.6, 0], [bow, WHITE, 0, 0.6, -3.5], [slab(2.3, 0.25, 4.7), a, 0, 0.95, 0], [slab(1.7, 0.7, 0.15), 0x8fd0de, 0, 1.6, -1], [ball(0.3), SKIN[2], 0, 2.3, 0], [slab(0.6, 0.9, 0.4), b, 0, 1.55, 0], [slab(0.14, 2.4, 0.14), INK, 0, 2.1, 1.6]], boat); const wake = foam(kit, 1.4, 2.4, boat); wake.scale.set(0.9, 1, 2.6);
      const from = new T.Vector3(0, 7.4, 0), to = new T.Vector3(out * 5, 3.2, -24.4), way = to.clone().sub(from), rope = new T.CylinderGeometry(0.05, 0.05, way.length(), 3); rope.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.clone().normalize())); solid(kit, [[rope, INK, (from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2]], at);
    },
    move: (o, t) => { const d = sin(t * 0.8 + o.home.z) * 1.2 + 1.2, out = Math.sign(o.side); o.x = o.home.x + cos(o.heading) * d * out; o.z = o.home.z + sin(o.heading) * d * out; o.f.rotation.z = 0.05 * sin(t * 1.1 + o.look); o.guest.rotation.z = 0.22 * sin(t * 2.6 + o.look * 2); o.boat.rotation.x = 0.05 * sin(t * 3); chat(o, t, 'parasail', 9.5); }
  });

  // ---- Things you want to meet ----
  add('dolphin', {
    size: { h: 0, r: 0 }, dodge: false, crash: ['', ''],
    build: (kit, o, at) => {
      const { WHITE, INK } = kit, BLUE = 0x6fa3c7, body = ball(1, 2); body.scale(0.62, 0.7, 2.1); const beak = cone(0.26, 0.9, 6), fin = cone(0.42, 0.95, 4); fin.scale(0.25, 1, 1);
      o.d = solid(kit, [[body, (x, y, z, c) => c.set(y < -0.22 ? WHITE : BLUE), 0, 0, 0], [beak, BLUE, 0, -0.08, -2.3, -PI / 2], [fin, BLUE, 0, 0.85, 0.2, 0.5], [slab(1.7, 0.1, 0.6), BLUE, 0, 0.1, 2.2], [slab(0.9, 0.1, 0.4), BLUE, 0.6, -0.3, -0.5, 0, 0, -0.5], [slab(0.9, 0.1, 0.4), BLUE, -0.6, -0.3, -0.5, 0, 0, 0.5], [ball(0.1), INK, -0.45, 0.14, -1.35], [ball(0.1), INK, 0.45, 0.14, -1.35]], at); o.d.rotation.order = 'YXZ'; o.ring = foam(kit, 1.2, 1.7, at);
    },
    move: (o, t) => { const k = (t * 0.55 + (-o.home.z % 1.7)) % 1, up = 14 * k * (1 - k); o.on = (k - 0.5) * 11; o.high = up - 0.6; o.d.position.set(sin(o.heading) * o.on, o.high, -cos(o.heading) * o.on); o.d.rotation.set((0.5 - k) * 1.7, -o.heading, 0); o.ring.position.set(sin(o.heading) * (k < 0.5 ? -5.5 : 5.5), 0.12, -cos(o.heading) * (k < 0.5 ? -5.5 : 5.5)); o.ring.scale.setScalar(0.6 + abs(k - 0.5) * 1.6); },
    touches: (o, me) => hypot(me.x - o.x - sin(o.heading) * o.on, me.y - 0.4 - o.high, me.z - o.z + cos(o.heading) * o.on) < 2.6,
    bump: (o, { say, add, sparkle, tell }) => { o.gone = true; add(30); say('Dolphin high five! +30'); sparkle(o.x, 2.5, o.z, 0x6fa3c7); tell('dolphin'); }
  });

  // The fries. Pick them up and they ride along on your lap, until a gull smells them. Get them to the finish for a bonus.
  let snack = null;   // { s, o, add, say } while you're carrying them
  add('fries', {
    size: { h: 0, r: 0 }, dodge: false, crash: ['', ''],
    build: (kit, o, at) => {
      const { T, MAIN, WHITE, TRIM } = kit, box = new T.CylinderGeometry(0.62, 0.42, 1, 4).rotateY(PI / 4), parts = [[box, MAIN, 0, 0, 0], [slab(0.5, 0.4, 0.05), WHITE, 0, 0.02, 0.4], [slab(0.5, 0.4, 0.05), WHITE, 0, 0.02, -0.4]]; o.y = kit.course.near(o.x, o.z).y; o.at = at;
      for (let i = 0; i < 12; i++) parts.push([slab(0.13, 0.95, 0.13), i % 3 ? TRIM : 0xffd873, (i % 4 - 1.5) * 0.2, 0.65 + (i * 7 % 5) * 0.09, ((i >> 2) - 1) * 0.22, (i % 3 - 1) * 0.12, 0, (i % 4 - 1.5) * -0.12]);
      o.pack = solid(kit, parts, at); o.lift = new T.Group(); at.add(o.lift); solid(kit, [[ball(1.1, 2), PINK, -0.7, 4.3, 0], [ball(1.1, 2), TEAL, 0.8, 4.6, 0.2], [ball(1, 2), WHITE, 0.1, 5.6, -0.3], [slab(0.05, 2.6, 0.05), WHITE, -0.35, 2.1, 0, 0, 0, 0.25], [slab(0.05, 2.8, 0.05), WHITE, 0.4, 2.2, 0, 0, 0, -0.27]], o.lift);
    },
    move: (o, t, at) => { if (t === 0) { snack = null; o.held = o.lost = false; } o.lift.visible = !o.held; o.pack.visible = !o.lost; if (o.lost) o.base = HIDDEN; if (o.held) return; o.base = o.y + 0.4 + 0.3 * sin(t * 2); at.rotation.y = t; o.pack.scale.setScalar(1.7); },
    touches: (o, me, s) => {
      if (!o.held) return hypot(me.x - o.x, me.y + 0.5 - o.base, me.z - o.z) < 3.4;
      if (!snack) { o.lost = true; return false; }
      o.x = me.x + sin(s.heading) * 0.75; o.z = me.z - cos(s.heading) * 0.75; o.base = me.y + 0.3; o.at.position.set(o.x, o.base, o.z); o.at.rotation.set(0, -s.heading, 0); o.pack.scale.setScalar(0.42); return false;
    },
    bump: (o, { s, add, say, sparkle, tell }) => { o.held = true; snack = { s, add, say }; add(20); say('Fries! Get them to the finish. Trust no gull', 2.8); sparkle(o.x, o.base, o.z, 0xffbf3a); tell('fries'); }
  });
  News.on('finish', () => { if (snack) { snack.add(100); snack.say('YOU SENT IT! Fries delivered: +100', 2.6); snack = null; } });

  const gull = (kit, to, size = 1) => {
    const { T, WHITE, INK, TRIM } = kit, body = ball(0.5, 2), g = new T.Group(); body.scale(0.85, 0.8, 1.75); to.add(g); g.scale.setScalar(size);
    solid(kit, [[body, WHITE, 0, 0, 0], [ball(0.34, 2), WHITE, 0, 0.38, -0.85], [cone(0.13, 0.5, 5), TRIM, 0, 0.33, -1.3, -PI / 2], [ball(0.07), INK, -0.2, 0.48, -1.08], [ball(0.07), INK, 0.2, 0.48, -1.08], [slab(0.24, 0.06, 0.1), INK, -0.2, 0.6, -1.08, 0, 0, -0.4], [slab(0.24, 0.06, 0.1), INK, 0.2, 0.6, -1.08, 0, 0, 0.4], [slab(0.6, 0.08, 0.6), 0x9fb0bd, 0, 0.05, 0.95]], g);
    g.wings = [-1, 1].map(s => { const w = new T.Group(); w.position.set(s * 0.3, 0.15, -0.1); solid(kit, [[slab(1.3, 0.07, 0.7), 0xb4c3ce, s * 0.65, 0, 0], [slab(0.9, 0.06, 0.45), 0xb4c3ce, s * 1.6, 0, 0.1], [slab(0.4, 0.06, 0.34), INK, s * 2.15, 0, 0.14]], w); g.add(w); return w; });
    g.flap = (t, fast = 9) => g.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.1 + 0.55 * sin(t * fast)); }); return g;
  };
  // Closes in from behind while you have fries. A hard turn or a hop shakes it off.
  add('thief', {
    size: { h: 0, r: 0 }, dodge: false, crash: ['', ''],
    build: (kit, o, at) => { o.at = at; o.g = gull(kit, at, 0.95); o.loot = solid(kit, [[slab(0.5, 0.5, 0.4), kit.MAIN, 0, -0.5, -0.9], [slab(0.4, 0.4, 0.3), kit.TRIM, 0, -0.1, -0.9]], o.g); },
    move: (o, t, at) => { if (t === 0) { o.mood = 'wait'; o.t = 0; } if (o.mood === 'wait' || o.t >= 9) o.base = HIDDEN; o.g.flap(t, o.mood === 'chase' ? 13 : 8); o.loot.visible = o.mood === 'full'; },
    touches: (o, me, s) => {
      if (o.mood === 'wait') { if (me.z < o.home.z && snack && !s.crashed) { o.mood = 'chase'; o.t = 0; o.say = true; return true; } return false; }
      o.t += 1 / 120; const n = sin(s.heading), c = cos(s.heading), set = (right, up, back) => { o.x = me.x + c * right - n * back; o.z = me.z + n * right + c * back; o.base = me.y + up; o.at.position.set(o.x, o.base, o.z); o.at.rotation.set(0, -s.heading, 0); };
      if (o.mood === 'chase') {
        const k = min(1, o.t / 4), away = (1 - k) ** 1.3; set(-7 * away - 0.4 + sin(o.t * 5) * 0.4 * away, 1 + 4 * away, 6 * away - 0.9);
        if (o.t > 0.9 && (abs(s.bank) > 0.6 || s.pop > 0.12)) { o.mood = 'shook'; o.t = 0; return true; }
        if (k === 1) { o.mood = 'full'; o.t = 0; return true; } return false;
      }
      const run = o.t; if (run < 9) set(-0.4 - run * 3 - 4 * (o.mood === 'shook' ? min(1, run) : 0), 1 + run * 2.4, -0.9 - run * (o.mood === 'full' ? 5 : -4)); return false;
    },
    bump: (o, { say, add, tell }) => {
      if (o.mood === 'chase') { say('GULL! Turn hard to save your fries!', 2.6); tell('gull', { what: 'chase' }); }
      else if (o.mood === 'shook') { add(40); say('Shook it off! Fries saved +40'); tell('gull', { what: 'shook' }); }
      else { snack = null; say('"Mine." The gull has your fries', 2.4); tell('gull', { what: 'stole' }); }
    }
  });

  // ---- Only for looks ----
  scenery('shout', { build: () => {}, move: (o, t) => chat(o, t, 'shout', 0, 3) });   // words for something that can't talk for itself
  scenery('flock', {
    build: (kit, o, at) => {
      const body = ball(0.65, 1), parts = []; body.scale(0.85, 0.8, 1.9); for (let i = 0; i < 5; i++) { const x = (i - 2) * 3.6, y = abs(i - 2) * 0.8, z = abs(i - 2) * 3; parts.push([body, kit.WHITE, x, y, z]); for (const d of [-1, 1]) parts.push([slab(1.9, 0.09, 0.8), 0xb4c3ce, x + d * 1.2, y + 0.4, z, 0, 0, d * 0.35], [slab(1.3, 0.09, 0.5), kit.INK, x + d * 2.6, y + 0.6, z + 0.1, 0, 0, d * -0.15]); }
      solid(kit, parts, at);
    },
    move: (o, t, at) => { o.x = o.home.x + sin(t * 0.12) * 40; o.z = o.home.z + cos(t * 0.12) * 40; at.rotation.set(0, -t * 0.12 - PI / 2, 0.12 * sin(t), 'YXZ'); }
  });
  // Rides the breakers toward the beach, then paddles back out and pretends that went well
  scenery('surfer', {
    build: (kit, o, at) => { const board = ball(1, 2); board.scale(0.42, 0.09, 1.7); solid(kit, [[board, [kit.MAIN, kit.TRIM, PINK][o.look], 0, 0.1, 0], ...person(kit.T, SKIN[o.look], WETSUIT, false).map(([g, c, x, y, z]) => [g, c, x, y + 0.15, z])], at); o.coast = kit.course.coast(o.z); },
    move: (o, t, at) => { const k = (t * 0.075 + o.look * 0.31) % 1; o.x = o.coast - 48 + 34 * k; o.base = 0.25 + 0.7 * sin(PI * k); o.z = o.home.z - 14 * k; at.rotation.set(0, -PI / 2 + 0.7, 0.2 * sin(t * 2), 'YXZ'); if (k > 0.94) { at.rotation.z = (k - 0.94) * 26; o.base = 0; } }
  });

  // ---- Hops and dives ----
  const words = (kit, text, w, h, ink, paper) => {
    const { T, toon } = kit, c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d'); g.fillStyle = paper; g.fillRect(0, 0, c.width, c.height); g.fillStyle = ink; g.fillRect(0, 0, c.width, 5); g.fillRect(0, c.height - 5, c.width, 5);
    g.textAlign = 'center'; g.textBaseline = 'middle'; let size = c.height * 0.74; do g.font = `900 ${size -= 2}px "Bowlby One", "Arial Black", Impact, sans-serif`; while (g.measureText(text).width > 960); g.fillText(text, 512, c.height * 0.54);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return toon({ map: t, side: T.DoubleSide, shade: 0.25, dots: 0 });
  };

  // Soft ones first. Missing them only pops something.
  gate('bubbles', {
    kind: 'hop', easy: true, edge: -0.9, ahead: 'Bubbles ahead. Pull both toggles together to hop over them',
    build: ({ T, art, toon, rnd }, g, at) => {
      const n = 60, o = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), toon({ transparent: true, opacity: 0.62, flatShading: false, shade: 0.35 }), n), m = new T.Matrix4(), c = new T.Color(), spots = Array.from({ length: n }, () => [(rnd() - 0.5) * 46, -rnd() * 2, (rnd() - 0.5) * 5, 0.5 + rnd() * 0.8, rnd() * 6]);
      const put = t => { spots.forEach(([x, y, z, r, a], i) => o.setMatrixAt(i, m.makeScale(r, r, r).setPosition(x + sin(t * 0.7 + a) * 0.6, g.edge - 0.9 + y + sin(t * 1.3 + a * 2) * 0.35, z))); o.instanceMatrix.needsUpdate = true; };
      spots.forEach((_, i) => o.setColorAt(i, c.set([0xbfeaf5, 0xf9cfe0, 0xd9f3cf, 0xfff2c4][i % 4]))); put(0); o.frustumCulled = false; at.add(o); o.onBeforeRender = () => put(art.clock.value);
    }
  });
  gate('pennants', {
    kind: 'dive', easy: true, edge: 5.7, ahead: 'Party flags ahead. Pull both toggles, then let go fast to dive under',
    build: (kit, g, at) => {
      const { T, INK, MAIN, WHITE, TRIM } = kit, parts = [], sag = x => 1.8 * (x / 24) ** 2; for (let i = -16; i <= 16; i++) { const x = i * 1.5, flag = cone(0.62, 1.7, 3); flag.scale(1, 1, 0.12); parts.push([flag, [MAIN, TRIM, TEAL, PINK, WHITE][(i + 20) % 5], x, g.edge + 0.95 + sag(x), 0, PI, 0, 0], [slab(1.55, 0.1, 0.1), INK, x, g.edge + 1.8 + sag(x), 0]); }
      for (const s of [-1, 1]) { [MAIN, TEAL, TRIM].forEach((c, i) => parts.push([ball(1.5, 2), c, s * (25 + i * 0.9), g.edge + 6.2 + (i % 2) * 2, (i - 1) * 1.2], [slab(0.06, 3.4, 0.06), INK, s * (24.6 + i * 0.4), g.edge + 4.1, 0, 0, 0, -s * 0.2])); }
      solid(kit, parts, at); 
    }
  });

  gate('pier', {
    kind: 'hop', edge: -0.5, ahead: 'Pier ahead. Hop over it', crash: ['Caught at the pier', 'Too big to keep. Pull both toggles about a second before the pier to hop over it.'],
    build: (kit, g, at) => {
      const { T, INK, MAIN, WHITE, TRIM, height } = kit, WOOD = 0xc69a6b, DARK = 0x9c7650, deck = g.edge - 1.3, parts = [], left = -78, right = 118, ground = x => min(0, height(g.x + cos(g.heading) * x, g.z + sin(g.heading) * x));
      for (let x = left; x < right; x += 3) parts.push([slab(2.9, 0.45, 6.4), (x - left) % 2 ? WOOD : 0xd4ab7a, x + 1.5, deck, 0]);
      for (let x = left + 2; x < right; x += 14) { const y = ground(x) - 1; for (const z of [-2.4, 2.4]) parts.push([cyl(0.36, deck - y, 6), DARK, x, (deck + y) / 2, z]); parts.push([slab(0.3, 0.3, 6), DARK, x, deck - 1.6, 0]); if (x + 14 < right) for (const s of [-1, 1]) parts.push([slab(0.22, hypot(14, deck - 1), 0.22), DARK, x + 7, deck / 2 + 0.2, 2.4, 0, 0, s * Math.atan2(14, deck - 1)]); }
      for (const z of [-3.1, 3.1]) { parts.push([slab(right - left, 0.18, 0.22), WHITE, (left + right) / 2, g.edge, z], [slab(right - left, 0.1, 0.14), WHITE, (left + right) / 2, g.edge - 0.55, z]); for (let x = left; x <= right; x += 3.5) parts.push([slab(0.16, 1.2, 0.16), WHITE, x, g.edge - 0.55, z]); }
      // Fishing, badly, plus a snack hut
      [-26, -17, -8, 9, 19, 33].forEach((x, i) => { for (const [s, c, a, b, d] of person(T, SKIN[i % 3], [MAIN, TRIM, TEAL][i % 3], i % 2)) parts.push([s, c, x + a, deck + 0.2 + b * 0.62, 2.2 + d]); parts.push([slab(0.07, 0.07, 3), INK, x + 0.4, deck + 1.2, 4, 0.25], [slab(0.03, deck - 0.6, 0.03), WHITE, x + 0.4, deck / 2 + 0.6, 5.4]); });
      parts.push([slab(9, 4, 5), TEAL, 52, deck + 2.2, 0], [slab(10, 0.5, 6.4), WHITE, 52, deck + 4.4, 0], ...Array.from({ length: 7 }, (_, i) => [slab(1.3, 0.14, 1.8), i % 2 ? WHITE : MAIN, 48.1 + i * 1.3, deck + 3.1, 3.2, 0.4]));
      solid(kit, parts, at); const sign = new T.Mesh(new T.PlaneGeometry(13, 1.7), words(kit, 'NO DIVING. NO FLYING. NO REFUNDS', 13, 1.7, '#24405c', '#fffaf0')); sign.position.set(0, deck - 1.1, 3.5); at.add(sign);
      // Ferris wheel on the end
      const wheel = new T.Group(), spokes = [], R = 15, hub = deck + R + 2.5; wheel.position.set(left + 4, hub, 0); at.add(wheel); solid(kit, [[slab(24, 0.6, 12), WOOD, left + 4, deck, 0], ...[-1, 1].flatMap(s => [-1, 1].map(b => [slab(0.6, R + 3.6, 0.6), WHITE, left + 4 + s * 4, deck + (R + 2.5) / 2, b * 2.3, 0, 0, s * 0.44])), ...[-8, 0, 8].flatMap(x => [-4, 4].map(z => [cyl(0.4, deck + 4, 6), DARK, left + 4 + x, deck / 2 - 2, z]))], at);
      for (const z of [-1.6, 1.6]) spokes.push([new T.TorusGeometry(R, 0.24, 5, 32), MAIN, 0, 0, z], [new T.TorusGeometry(R * 0.55, 0.14, 4, 24), WHITE, 0, 0, z]); for (let i = 0; i < 10; i++) spokes.push([slab(0.2, R * 2, 0.2), WHITE, 0, 0, i % 2 ? 1.6 : -1.6, 0, 0, i * PI / 10]); spokes.push([cyl(1.1, 4, 10), TRIM, 0, 0, 0, PI / 2]);
      const turn = solid(kit, spokes, wheel), cabins = new T.InstancedMesh(kit.join([[slab(2.6, 1.3, 2), 0xffffff, 0, -1.6, 0], [slab(2.8, 0.25, 2.2), 0xfffaf0, 0, 0.2, 0], [slab(0.12, 1.7, 0.12), INK, -1.1, -0.7, 0], [slab(0.12, 1.7, 0.12), INK, 1.1, -0.7, 0]]), kit.toon({ vertexColors: true, flatShading: true }), 10), m = new T.Matrix4(), c = new T.Color(); cabins.frustumCulled = false; wheel.add(cabins);
      for (let i = 0; i < 10; i++) cabins.setColorAt(i, c.set([MAIN, TRIM, TEAL, PINK, 0x7fb7e6][i % 5])); const put = t => { for (let i = 0; i < 10; i++) { const a = t * 0.22 + i * PI / 5; cabins.setMatrixAt(i, m.makeTranslation(cos(a) * R, sin(a) * R, 0)); } cabins.instanceMatrix.needsUpdate = true; }; put(0); each(cabins, kit, t => { put(t); turn.rotation.z = t * 0.22; });
    }
  });

  // An airplane pulling a very personal message. The words come from the level.
  gate('planeBanner', {
    kind: 'dive', edge: 5.5, ahead: 'Low-flying romance ahead. Dive under the banner', crash: ['You ruined the proposal', 'Pull both toggles early, then let go fast to dive under the banner.'],
    build: (kit, g, at) => {
      const { T, INK, MAIN, WHITE, TRIM } = kit, W = 52, H = 6, y = g.edge + H / 2, geo = new T.PlaneGeometry(W, H, 26, 1), p = geo.attributes.position, flat = p.array.slice(), sheet = new T.Mesh(geo, words(kit, g.words, W, H, '#f0604d', '#fffaf0')); sheet.position.y = y; sheet.castShadow = true; at.add(sheet);
      const plane = new T.Group(); at.add(plane); plane.position.set(-W / 2 - 13, y + 1, 0); plane.rotation.y = PI / 2; const body = cyl(1, 6.5, 8).rotateX(PI / 2); body.scale(1, 1.05, 1);
      solid(kit, [[body, MAIN, 0, 0, 0.6], [cone(0.85, 2.6, 8), MAIN, 0, 0.1, 5, PI / 2], [cyl(1.1, 1, 10), WHITE, 0, 0, -3, PI / 2], [slab(11, 0.2, 1.7), TRIM, 0, 1.9, -1.2], [slab(10, 0.2, 1.6), TRIM, 0, -0.7, -1], ...[-3.6, 3.6].map(x => [slab(0.14, 2.6, 0.14), WHITE, x, 0.6, -1.1]), [slab(4, 0.16, 1.1), TRIM, 0, 0.3, 5.6], [slab(0.16, 1.7, 1.2), WHITE, 0, 1.1, 5.7], [ball(0.5), SKIN[1], 0, 1.3, 0.7], [slab(0.7, 0.2, 0.2), INK, 0, 1.4, 0.3], [slab(0.24, 0.2, 1.8), WHITE, 0.3, 1.2, 1.8]], plane);   // his scarf is doing its best
      const prop = solid(kit, [[slab(3, 0.26, 0.1), INK, 0, 0, -3.8]], plane); solid(kit, [[slab(8.5, 0.09, 0.09), INK, -W / 2 - 4, y + 0.3, 0], [slab(0.2, H + 0.6, 0.2), INK, -W / 2, y, 0]], at);
      each(sheet, kit, t => { for (let i = 0; i < p.count; i++) p.setZ(i, sin(flat[i * 3] * 0.32 - t * 5) * 0.55 * min(1, (flat[i * 3] + W / 2) / 14)); p.needsUpdate = true; prop.rotation.z = t * 31; plane.rotation.z = sin(t * 1.3) * 0.07; });
    }
  });

  gate('coaster', {
    kind: 'dive', deep: true, edge: 5.5, ahead: 'Roller coaster ahead. Dive under it', crash: ['Please keep arms inside', 'You must be this tall to miss the coaster. Pull both toggles early, then let go fast.'],
    build: (kit, g, at) => {
      const { T, INK, MAIN, WHITE, TRIM, height } = kit, parts = [], from = -64, to = 62, rail = g.edge + 0.7, ground = x => min(0, height(g.x + cos(g.heading) * x, g.z + sin(g.heading) * x));
      // The track runs level over the route, with a loop on the right and a hump on the left
      const track = u => { if (u < 0.36) { const k = u / 0.36, x = from + k * (-22 - from); return [x, rail + 15 * sin(PI * (1 - k)) ** 2, 0]; } if (u < 0.62) return [-22 + (u - 0.36) / 0.26 * 50, rail, 0]; if (u < 0.86) { const a = (u - 0.62) / 0.24 * 2 * PI; return [28 + sin(a) * 10, rail + 10 * (1 - cos(a)), (a / PI - 1) * 1.8]; } return [28 + (u - 0.86) / 0.14 * (to - 28), rail, 1.8 * (1 - (u - 0.86) / 0.14)]; };
      const N = 110; for (let i = 0; i < N; i++) { const a = track(i / N), b = track((i + 1) / N), len = hypot(b[0] - a[0], b[1] - a[1]), tilt = Math.atan2(b[1] - a[1], b[0] - a[0]), at3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; for (const s of [-0.9, 0.9]) parts.push([slab(len + 0.15, 0.24, 0.24), MAIN, at3[0], at3[1], at3[2] + s, 0, 0, tilt]); if (i % 2) parts.push([slab(0.3, 0.2, 2.6), WHITE, at3[0], at3[1] - 0.1, at3[2], 0, 0, tilt]); }
      for (let i = -3; i < 7; i++) parts.push([slab(5, 1, 0.14), i % 2 ? INK : TRIM, i * 5 - 7, g.edge + 0.5, 1.4]);
      for (let x = from; x <= to; x += 7) { if (abs(x) < 21) continue; const k = (x - from) / (-22 - from), top = x < -22 ? rail + 15 * sin(PI * (1 - k)) ** 2 : rail, low = ground(x); for (const z of [-1.7, 1.7]) parts.push([slab(0.4, top - low, 0.4), WHITE, x, (top + low) / 2, z]); parts.push([slab(0.24, 0.24, 3.6), WHITE, x, low + (top - low) * 0.55, 0]); if (x + 7 <= to && abs(x + 7) >= 21) parts.push([slab(0.2, hypot(7, rail - 4), 0.2), WHITE, x + 3.5, 2 + rail / 2, 1.7, 0, 0, Math.atan2(7, rail - 4)]); }
      solid(kit, parts, at);
      const cars = [0, 1, 2, 3].map(i => { const c = solid(kit, [[slab(3, 1, 1.9), [TEAL, TRIM, PINK, WHITE][i], 0, 0.8, 0], [slab(3.1, 0.2, 2), INK, 0, 0.35, 0], ...[-0.7, 0.7].flatMap(x => [-0.45, 0.45].flatMap(z => [[ball(0.32), SKIN[(i + (x > 0)) % 3], x, 1.8, z], [slab(0.1, 0.8, 0.1), SKIN[(i + (x > 0)) % 3], x - 0.1, 2.3, z + 0.3], [slab(0.1, 0.8, 0.1), SKIN[(i + (x > 0)) % 3], x - 0.1, 2.3, z - 0.3]]))], at); return c; });
      cars.forEach((c, i) => each(c, kit, t => { const u = (t * 0.16 - i * 0.027 + 10) % 1, a = track(u), b = track(min(1, u + 0.004)); c.position.set(...a); c.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); }));
    }
  });

  gate('whale', {
    kind: 'hop', edge: -0.5, ahead: 'Whale ahead. A whole whale. Hop over it', crash: ['Moby Oops', 'The whale barely noticed. Pull both toggles about a second before it to hop over.'],
    build: (kit, g, at) => {
      const { T, WHITE, INK } = kit, BLUE = 0x4f7fa3, PALE = 0xdfeaf0, body = new T.SphereGeometry(1, 26, 16); { const p = body.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), slim = x > 0 ? 1 - 0.72 * x ** 1.5 : 1; p.setXYZ(i, x * 19, p.getY(i) * g.edge * slim, p.getZ(i) * 6 * slim); } body.computeVertexNormals(); }
      const fluke = s => { const f = ball(1, 2); f.scale(1.5, 0.35, 3.2); return [f, BLUE, 22.5, 6.2, s * 2.6, s * 0.35, s * 0.5, 0.5]; }, parts = [[body, (x, y, z, c) => c.set(y < g.edge * 0.32 && x < 6 ? PALE : BLUE), 0, 0, 0], [new T.CylinderGeometry(0.9, 1.9, 8, 9), BLUE, 19.5, 2.8, 0, 0, 0, -0.75], fluke(-1), fluke(1), [slab(11, 0.22, 0.3), INK, -11.5, g.edge * 0.34, 4.85, 0, -0.42, 0.06], [slab(0.24, 0.2, 5), INK, -18, g.edge * 0.32, 0]];
      for (const s of [-1, 1]) parts.push([ball(0.75, 2), WHITE, -8.5, g.edge * 0.52, s * 4.65], [ball(0.42, 2), INK, -8.6, g.edge * 0.53, s * 5.2], [slab(1.9, 0.3, 0.6), BLUE, -8.4, g.edge * 0.52 + 0.75, s * 4.7, 0, 0, 0.12]);   // unimpressed
      for (const [x, z] of [[-3, 2.4], [-2, 3], [1, 2.2], [4, 2.6], [-6, 2], [-5, -2]]) parts.push([ball(0.4), 0xe8ddc6, x, g.edge * 0.84, z]);
      solid(kit, parts, at); foam(kit, 1, 1.07, at).scale.set(20, 1, 6.6);
      // It breathes out off to the side, where it only gets the diamonds wet
      const spout = solid(kit, [[new T.CylinderGeometry(0.75, 0.3, 5, 7), WHITE, 0, 2.5, 0], ...Array.from({ length: 7 }, (_, i) => [ball(0.95), i % 2 ? WHITE : 0xc7e8f0, cos(i * 0.9) * 1.5, 5.2 - (i % 3) * 0.7, sin(i * 0.9) * 1.5])], at); spout.position.set(-14.5, g.edge * 0.6, 0); each(spout, kit, t => { const k = t * 0.45 % 1, h = k < 0.55 ? sin(k / 0.55 * PI) : 0; spout.scale.set(0.3 + h * 0.8, max(0.01, h), 0.3 + h * 0.8); });
    }
  });

  Jokes.crashes('jetski', [['Personal watercraft', 'It got very personal. Follow the diamonds around the jet skis.'], ['Two motors enter', 'One floats. It is not yours. Follow the diamonds around the jet skis.']]);
  Jokes.crashes('kite', [['No strings attached', 'Until now. Follow the diamonds around the kites.'], ['Bigger kite wins', 'You had the bigger kite and lost anyway. Follow the diamonds around the strings.']]);
  Jokes.crashes('shark', [['Free sample', 'He says needs salt. Follow the diamonds around the fins.'], ['Sock delivery', 'Never foot drag near a fin. Follow the diamonds instead.']]);
  Jokes.crashes('floatie', [['Lost to a balloon', 'It is filled with air and so is your wing. Follow the diamonds around the floats.'], ['Pool party crasher', 'You were not on the list. Follow the diamonds around the floats.']]);
  Jokes.crashes('parasail', [['Two for one', 'The tour was half price. Now it\'s a group booking. Follow the diamonds around the parasails.'], ['Holiday photos', 'You\'re in all of them. Follow the diamonds around the parasails.']]);
  Jokes.lines('parasail', ['Is this included?', 'He won\'t let me DOWN!', 'It was half price!', 'I said NO dips!', 'Where\'s your boat?', 'I paid for ten minutes! It\'s been a day!', 'Can you call my hotel?', 'You have a motor?! Take me with you!']);
  Jokes.crashes('pier', [['Catch of the day', 'Eighty kilos, mostly motor. Pull both toggles about a second before the pier to hop over it.']]);
  Jokes.crashes('planeBanner', [['Wrapped up in the moment', 'Pull both toggles early, then let go fast to dive under the banner.'], ['Not your announcement', 'Pull both toggles early, then let go fast to dive under it.']]);
  Jokes.crashes('coaster', [['No fast pass', 'Pull both toggles early, then let go fast to dive under the track.'], ['Souvenir photo: $24', 'You look surprised in it. Pull both early, then let go fast to dive under.']]);
  Jokes.crashes('whale', [['Call me an ambulance', 'Pull both toggles about a second before the whale to hop over it.'], ['Save the whale', 'From you. Pull both toggles about a second before it to hop over.']]);
  Jokes.lines('kite', ['Mom! His is bigger!', 'Higher! Higher!', 'That\'s cheating!', 'Is that allowed?']);
  Jokes.lines('jetski', ['WOOOOOO!', 'Race you!', 'Nice lawnmower!', 'My other jet ski is a boat!', 'Is that a leaf blower?']);

  // Sounds only the beach needs
  News.on('start', () => {
    if (!globalThis.Sound || Sound.library.gull) return;
    Sound.add('gull', (n, t, { what } = {}) => { const mad = what === 'stole'; for (let i = 0; i < (mad ? 6 : 3); i++) n.voice(t + i * (mad ? 0.17 : 0.3), [[0, 760], [0.05, 1180], [mad ? 0.14 : 0.26, 720]], [[[1500, 2100, 1600], 1, 4], [3200, 0.6]], { vol: 0.39, breath: 0.15, rough: [40, 0.2] }); });
    Sound.add('dolphin', (n, t) => { for (let i = 0; i < 7; i++) n.tone(t + i * 0.05, [[0, 2300 + i * 130], [0.035, 3300 + i * 90]], { vol: 0.09 }); n.hiss(t + 0.35, 0.4, 1800, 500, { vol: 0.2 }); });
    Sound.add('fries', (n, t) => { for (let i = 0; i < 5; i++) n.hiss(t + i * 0.09, 0.05, 3800, 2400, { vol: 0.3, q: 2 }); n.tone(t + 0.45, [[0, 390], [0.12, 520], [0.3, 500]], { type: 'triangle', vol: 0.18 }); });
    Sound.add('surf', (n, t) => n.hiss(t, 5.4, 380, 900, { vol: 0.13, q: 0.5, attack: 2.2 }));
    for (const name of ['gull', 'dolphin', 'fries', 'surf']) News.on(name, o => Sound.play(name, o));
  });
}
