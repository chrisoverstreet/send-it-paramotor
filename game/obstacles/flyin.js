// The paramotor fly-in: party games you play from the air (bean bag drop, stick kicking, a T-shirt cannon), plus everything
// else that ends up at your height when a few hundred pilots share one field. See README.md for what each part does.
{
  const between = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const spot = (o, side, along = 0) => ({ x: o.home.x + Math.cos(o.heading) * side + Math.sin(o.heading) * along, z: o.home.z + Math.sin(o.heading) * side - Math.cos(o.heading) * along });
  const play = (name, o) => globalThis.Sound?.play(name, o), above = (o, up) => () => ({ x: o.x, y: o.base + up, z: o.z });
  const nearby = (kit, at, far, wide) => { at.boundingSphere = new kit.T.Sphere(at.position.clone(), wide); kit.art.show?.(at, -1e9, far); return at; };
  const shove = (s, dir, much) => { s.bankRate += dir * much; };
  const PARTY = [0xf0508a, 0xf2b632, 0x3fb0a8, 0x7b57a8, 0xe8705a, 0x5f9fd8], CREAM = 0xfbf0d9;

  // One flat color per face, picked at the face's middle, so stripes have clean edges
  const crisp = (shape, f) => { const g = shape.toNonIndexed(), p = g.attributes.position; let i = 0; return [g, (_, __, ___, c) => { const k = i - i % 3; i = (i + 1) % p.count; return f((p.getX(k) + p.getX(k + 1) + p.getX(k + 2)) / 3, (p.getY(k) + p.getY(k + 1) + p.getY(k + 2)) / 3, c); }]; };
  // A wing bent into an arc: radius r, half as wide as `reach` radians, `deep` front to back. Colors run from the middle out.
  const sail = (T, r, reach, deep, colors, y = 0, cuts = 18) => { const g = new T.BoxGeometry(2, r * 0.07, deep, cuts, 1, cuts > 9 ? 2 : 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i), a = u * reach, k = Math.sqrt(1 - 0.8 * u * u), q = r + p.getY(i) * k; p.setXYZ(i, Math.sin(a) * q, y + Math.cos(a) * q, p.getZ(i) * k); } g.computeVertexNormals(); const wide = Math.sin(reach) * r; return crisp(g, (x, _, c) => c.set(colors[Math.min(colors.length - 1, Math.floor(Math.abs(x) / wide * colors.length))])); };
  const line = (T, a, b, w = 0.04) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new T.BoxGeometry(w, d.length(), w); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())); return [g, 0x2b2d45, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; };

  // Painted words on a board. Returns a mesh facing +z
  const words = (kit, text, w, h, { back = '#fbf0d9', ink = kit.INK_CSS, size = 0.62 } = {}) => { const { T } = kit, c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const p = c.getContext('2d'), rows = [].concat(text); p.fillStyle = back; p.fillRect(0, 0, 512, c.height); p.fillStyle = ink; p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = `${Math.round(c.height / rows.length * size)}px "Bowlby One", Impact, sans-serif`; rows.forEach((r, i) => p.fillText(r, 256, c.height * (i + 0.54) / rows.length, 480)); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map })); };

  // Flames, any number in one draw. list: [x, y, z, tall, wide]
  const flames = (kit, parent, list) => {
    const { T, art } = kit, g = new T.LatheGeometry([[0.05, 0], [0.2, 0.08], [0.3, 0.25], [0.31, 0.42], [0.23, 0.62], [0.11, 0.82], [0, 1]].map(p => new T.Vector2(...p)), 9), o = new T.InstancedMesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { clock: art.clock },
      vertexShader: 'uniform float clock;varying vec3 n;varying vec3 e;varying float up;void main(){vec3 p=position;up=p.y;float id=instanceMatrix[3].x*.7+instanceMatrix[3].z*.31;p.xz*=1.+.25*sin(clock*15.+p.y*9.+id)*p.y;p.x+=sin(clock*11.-p.y*6.+id)*.13*p.y;p.y*=1.+.14*sin(clock*9.+id*3.);vec4 v=modelViewMatrix*instanceMatrix*vec4(p,1.);n=normalMatrix*mat3(instanceMatrix)*normal;e=-v.xyz;gl_Position=projectionMatrix*v;}',
      fragmentShader: 'varying vec3 n;varying vec3 e;varying float up;void main(){float f=abs(dot(normalize(n),normalize(e)))+.2-up*.42;gl_FragColor=vec4(f<.14?vec3(.5,.13,.16):f<.42?vec3(.93,.3,.16):f<.68?vec3(1.,.58,.16):f<.86?vec3(1.,.84,.3):vec3(1.,.97,.8),1.);}' }), list.length), m = new T.Matrix4();
    list.forEach(([x, y, z, tall, wide], i) => o.setMatrixAt(i, m.makeScale(wide, tall, wide).setPosition(x, y, z))); o.computeBoundingSphere(); parent.add(o); return o;
  };

  // Party games ------------------------------------------------------------------------------------------------------------

  // Bean bag drop. Your pilot lets go at the right moment by itself; aiming is flying over the target. what: ring, pool, toilet
  OBSTACLES.beanBag = {
    size: { h: 0, r: 0 }, dodge: false, far: 380, bake: false,
    build: (kit, o, at) => {
      const { T, WHITE, MAIN, TRIM, INK } = kit, { ball, box, tube, ring, cone, model, person } = Cast(kit), hit = [];
      at.rotation.y = -o.heading;
      [[5.4, WHITE], [3.9, 0xf0508a], [2.4, WHITE]].forEach(([r, color], i) => { const d = new T.Mesh(new T.CircleGeometry(r, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: -3 - i * 2, polygonOffsetUnits: -3 - i * 2 })); d.position.y = 0.12 + i * 0.03; at.add(d); });
      if (o.what === 'pool') hit.push([tube(2.3, 2.1, 0.9, 16), 0x5f9fd8, 0, 0.5, 0], [tube(2, 2, 0.1, 16), 0xaee6ea, 0, 0.93, 0], [ring(2.2, 0.28, 18), TRIM, 0, 0.95, 0, Math.PI / 2], [ring(0.85, 0.3, 14), MAIN, 0, 1.05, 0, Math.PI / 2], ...person({ shirt: 0xe8b48c, hat: TRIM, hands: [[-0.8, 1.1, 0.2], [0.8, 1.1, 0.2]], y: 0.95 }));
      else if (o.what === 'toilet') hit.push([box(2.2, 4, 2.2), 0x3f8fc0, 0, 2, 0], [box(2.5, 0.35, 2.5), WHITE, 0, 4.1, 0], [box(1.5, 3.1, 0.12), 0x5fb0dc, 0, 1.75, 1.13], [box(0.2, 0.4, 0.15), INK, 0.5, 1.8, 1.22], [box(0.7, 0.3, 0.14), WHITE, 0, 2.7, 1.2], [tube(0.12, 0.12, 0.9), INK, -0.8, 4.6, -0.7]);
      else hit.push([tube(0.95, 0.75, 1.5, 12), 0x7f97a5, 0, 0.8, 0], [tube(0.82, 0.82, 0.08, 12), INK, 0, 1.55, 0], [ring(0.95, 0.1, 14), WHITE, 0, 1.55, 0, Math.PI / 2]);
      o.toy = model(at, hit); o.toy.scale.setScalar(1.25);
      // The scorer, beside the ring, holding a clipboard that has never been written on
      model(at, [...person({ shirt: WHITE, hat: 0xf0508a, hands: [[-0.3, 0.9, 0.5], [0.4, 1.7, 0.2]], y: 0.55 }), [box(0.6, 0.75, 0.08), 0xb98a5c, -0.3, 1.5, 0.62, -0.4], [box(0.8, 0.12, 0.7), TRIM, 0, 0.45, 0], [box(0.12, 0.45, 0.6), INK, 0, 0.2, 0]], 6.6, 0, 0).scale.setScalar(1.7);
      o.bag = model(at.parent, [[ball(0.5, 1, 0.62, 1), 0xf0508a], [box(1.02, 0.12, 0.14), WHITE], [cone(0.16, 0.4, 4), WHITE, 0, 0.4, 0]]); o.bag.scale.setScalar(1.35); o.bag.visible = false;
    },
    move: (o, t) => {
      const s = Cast.player(); if (!o.bag || !s) return; if (t < 0.05 || t < o.from?.t) { o.from = null; o.score = o.done = 0; o.bag.visible = false; } const d = Cast.ahead(o);
      if (Cast.once(o, t, 'tip', d > 0 && d < s.speed * 4.5)) globalThis.sendIt?.quip?.('Bean bag drop! Fly over the target', 2);
      if (!o.from && !s.crashed && !s.ground && d > 0) { const me = Flight.pilot(s), fall = Math.sqrt(Math.max(1, me.y - 1 - o.base) / 4.9), side = Math.abs((me.x - o.x) * Math.cos(o.heading) + (me.z - o.z) * Math.sin(o.heading)); if (d < s.speed * fall && side < 24) { o.from = { t, fall, x: me.x, y: me.y - 1, z: me.z, vx: Math.sin(s.heading) * s.speed, vz: -Math.cos(s.heading) * s.speed }; o.done = 0; play('drop'); } }
      if (!o.from) return; const k = Math.min(o.from.fall, t - o.from.t), f = o.from; o.bag.visible = t - f.t < f.fall + 6; o.bag.position.set(f.x + f.vx * k, Math.max(o.base + 0.4, f.y - 4.9 * k * k), f.z + f.vz * k); o.bag.rotation.set(k * 7, k * 3, 0);
      if (k >= f.fall && !o.done) { o.done = 1; const miss = Math.hypot(o.bag.position.x - o.x, o.bag.position.z - o.z); o.score = miss < 2.7 ? 50 : miss < 5.7 ? 25 : 0; if (o.score) o.hitAt = t; else { Comic.bubble(Jokes.line('bag miss'), above(o, 7), 2.4); play('whumph'); } if (o.score === 50 && o.what === 'toilet') Comic.bubble(Jokes.line('toilet'), above(o, 8.5), 2.6); }
      const h = o.hitAt && t >= o.hitAt ? t - o.hitAt : 9; if (t < o.hitAt) o.hitAt = 0; o.toy.rotation.z = Math.sin(h * 16) * 0.22 * Math.exp(-h * 2.2); o.toy.scale.y = 1.25 * (1 - 0.3 * Math.exp(-h * 5) * Math.cos(h * 18));
    },
    touches: o => !!o.score,
    bump: (o, { say, add, sparkle, splash, tell }) => { o.gone = true; add(o.score); const top = o.score === 50; say(top ? `${Jokes.line('bag hit') || 'BULLSEYE!'} +50` : 'In the ring! +25', 1.8); Comic.burst(top ? 'BONK!' : 'PLOP!', { x: o.x, y: o.base + 5, z: o.z }, { color: '#f0508a', size: 1.3 }); for (let i = 0; i < 3; i++) sparkle(o.x, o.base + 2 + i, o.z, PARTY[i]); play(top ? 'bell' : 'whumph'); if (top && o.what === 'pool') play('sploosh'); tell('bump', { type: 'beanBag' }); }
  };
  Jokes.lines('bag hit', ['BULLSEYE!', 'Special delivery!', 'Nothing but bin!', 'The scorer woke up!']);
  Jokes.lines('bag miss', ['Close! To another target!', 'That was somebody\'s soup', 'I\'ll write down "tried"', 'Wind. We\'ll say wind.', 'New rule: aim', 'It landed. That counts for something.']);
  Jokes.lines('toilet', ['OCCUPIED!', 'I\'m in here!', 'Was that the wind?', 'Can a person have FIVE minutes?']);

  // Stick kicking: foam noodles standing on floats. Drag your feet through them. All of them earns a bonus.
  OBSTACLES.noodle = {
    size: { h: 3, r: 1.9 }, dodge: false, far: 260, bake: false, ALL: 5,
    build: (kit, o, at) => { const { ball, tube, ring, model } = Cast(kit), c = PARTY[Math.abs(Math.round(o.z / 14)) % 5]; model(at, [[ring(0.8, 0.3, 14), kit.WHITE, 0, 0.1, 0, Math.PI / 2]]); o.stick = model(at, [[tube(0.27, 0.27, 3, 8), (x, y, z, k) => k.set(Math.floor(y * 1.7 + 9) % 2 ? c : kit.WHITE), 0, 1.5, 0], [ball(0.4), c, 0, 3.1, 0]]); },
    move: (o, t) => { if (!o.stick) return; if (t < 0.05 || t < o.hit) o.hit = 0; if (t < 0.05) OBSTACLES.noodle.n = 0; const k = o.hit ? t - o.hit : 0; o.stick.rotation.set(o.hit ? -Math.min(1.5, k * 6) - Math.sin(k * 14) * 0.2 * Math.exp(-k * 2) : Math.sin(t * 1.7 + o.home.z) * 0.08, 0, Math.sin(t * 1.3 + o.home.z) * 0.08); at0(o, t); },
    bump: (o, { s, me, say, add, splash, tell }) => { o.gone = true; o.hit = s.time; const n = ++OBSTACLES.noodle.n, all = n === OBSTACLES.noodle.ALL; add(all ? 65 : 15); say(all ? 'CLEAN SWEEP! +65' : `${['One', 'Two', 'Three', 'Four'][n - 1] || 'Kick'}! +15`, all ? 1.8 : 0.8); Comic.burst(['THWACK!', 'BOINK!', 'FWIP!'][n % 3], { x: me.x, y: 3.4, z: me.z }, { size: 0.9 }); splash(o.x, o.z, 12, 4); play(all ? 'bell' : 'boink'); tell('bump', { type: 'noodle' }); }
  };
  const at0 = (o, t) => { if (o.first && Cast.once(o, t, 'tip', Cast.cue(o, t, 3.4) >= 0)) globalThis.sendIt?.quip?.('Kick over all five noodles!', 2.2); };

  // The raffle. Someone fires T-shirts at you, and catching one is worth points. side: where the shirt goes. stand: where they do
  OBSTACLES.shirtCannon = {
    size: { h: 0, r: 0 }, line: 0, dodge: false, far: 260, bake: false,
    build: (kit, o, at) => {
      const { T, TRIM, WHITE, MAIN, INK } = kit, { ball, box, tube, model, person } = Cast(kit), p = { x: o.x + Math.cos(o.heading) * (o.stand || 15) + Math.sin(o.heading) * 10, z: o.z + Math.sin(o.heading) * (o.stand || 15) - Math.cos(o.heading) * 10 }, y = kit.surface(p.x, p.z), g = new T.Group(); g.position.set(p.x, y, p.z); g.rotation.y = Math.atan2(o.x - p.x, o.z - p.z); g.scale.setScalar(2); at.parent.add(g); nearby(kit, g, 260, 8);
      model(g, [[box(2.6, 0.7, 2), 0x7b57a8, 0, 0.35, 0], [box(2.7, 0.14, 2.1), WHITE, 0, 0.7, 0], ...person({ shirt: 0xf0508a, hat: 0x2b2d45, hands: [[-0.4, 1.2, 0.6], [0.4, 1.2, 0.6]], y: 1.1 }), [box(0.9, 0.7, 0.7), 0xb98a5c, 1.7, 0.35, 0.3], [ball(0.32), TRIM, 1.6, 0.8, 0.3], [ball(0.32), MAIN, 1.9, 0.75, 0.4]]);
      o.gun = model(g, [[tube(0.32, 0.26, 1.9, 10), TRIM, 0, 0, 0.7, Math.PI / 2], [tube(0.36, 0.36, 0.22, 10), INK, 0, 0, 1.6, Math.PI / 2], [tube(0.22, 0.22, 1.1, 8), 0x7f97a5, 0, -0.4, 0.3, Math.PI / 2]], 0, 2.2, 0.5); o.gun.rotation.x = -0.6;
      const c = PARTY[Math.abs(Math.round(o.z)) % 5]; o.shirt = model(at.parent, [[box(1.1, 1.3, 0.25), c], [box(0.75, 0.45, 0.24), c, 0.8, 0.35, 0, 0, 0, -0.6], [box(0.75, 0.45, 0.24), c, -0.8, 0.35, 0, 0, 0, 0.6], [box(0.6, 0.5, 0.28), WHITE, 0, 0.05, 0]]); o.shirt.scale.setScalar(1.7); o.shirt.visible = false; o.from = { x: p.x, y: y + 5.5, z: p.z };
    },
    move: (o, t) => {
      const s = Cast.player(); if (!o.shirt || !s) return; if (t < 0.05 || t < o.fired) { o.fired = 0; o.shirt.visible = false; }
      const left = Cast.ahead(o) / Math.max(8, s.speed); if (Cast.once(o, t, 'say', left > 0 && left < 3.6)) Comic.bubble(Jokes.line('raffle'), { x: o.from.x, y: o.from.y + 2.5, z: o.from.z }, 2.4);
      if (!o.fired && left > 0 && left < 1.5) { o.fired = t; o.fly = Math.max(0.4, left); play('pop'); Comic.burst('FOOMP!', { x: o.from.x, y: o.from.y + 2, z: o.from.z }, { size: 0.9, color: '#f2b632' }); }
      if (!o.fired) return; const u = (t - o.fired) / o.fly; o.live = u > 0.75 && u < 1.25; o.shirt.visible = u < 3 && !o.gone; const m = (a, b) => a + (b - a) * u; o.shirt.position.set(m(o.from.x, o.home.x), m(o.from.y, o.home.base) + 5 * u * (1 - u), m(o.from.z, o.home.z)); o.shirt.rotation.set(t * 2, t * 3, Math.sin(t * 9) * 0.4); o.gun.position.z = 0.5 - 0.5 * Math.exp(-(t - o.fired) * 5);
    },
    touches: (o, me) => o.live && Math.hypot(me.x - o.shirt.position.x, me.y + 1 - o.shirt.position.y, me.z - o.shirt.position.z) < 4,
    bump: (o, { me, say, add, sparkle, tell }) => { o.gone = true; add(40); say(`${Jokes.line('shirt') || 'Caught it!'} +40`, 1.9); for (let i = 0; i < 3; i++) sparkle(me.x, me.y + i, me.z, PARTY[i]); play('bell'); tell('bump', { type: 'shirtCannon' }); }
  };
  Jokes.lines('raffle', ['Raffle winner! CATCH!', 'Heads up! Free shirt!', 'You won! Ticket or not!', 'Last size left!', 'Prize delivery!']);
  Jokes.lines('shirt', ['Free shirt! Size: medium.', 'It says "STAFF" now. So do you.', 'Your ninth fly-in shirt!', 'Smells like two-stroke!']);

  // In the way ---------------------------------------------------------------------------------------------------------------

  // The inflatable dancer outside every used wing tent. A slap, not a crash.
  OBSTACLES.tubeDancer = {
    size: { h: 13, r: 1.9 }, far: 330, bake: false,
    build: (kit, o, at) => {
      const { ball, box, tube, model } = Cast(kit), c = PARTY[o.look || 0], hem = 0xf2b632; at.rotation.y = -o.heading; model(at, [[box(2.4, 1.2, 2.4), kit.INK, 0, 0.6, 0], [tube(1, 1.2, 0.5, 10), 0x7f97a5, 0, 1.3, 0]]);
      o.low = model(at, [[tube(0.95, 1.05, 4.6, 10), c, 0, 2.3, 0]], 0, 1.4, 0); o.high = model(o.low, [[ball(0.98), c], [tube(0.9, 0.95, 4.2, 10), c, 0, 2.1, 0], [ball(1.05, 1, 1, 1), c, 0, 4.5, 0], [box(1.1, 0.2, 0.2), kit.INK, 0, 4.1, 0.92], [ball(0.26), kit.WHITE, -0.38, 4.7, 0.85], [ball(0.26), kit.WHITE, 0.38, 4.7, 0.85], [ball(0.13), kit.INK, -0.36, 4.7, 1.08], [ball(0.13), kit.INK, 0.4, 4.7, 1.08], ...[-2, -1, 0, 1, 2].map(i => [box(0.14, 1.2, 0.1), hem, i * 0.35, 5.9 - Math.abs(i) * 0.15, 0, 0, 0, -i * 0.25])], 0, 4.5, 0);
      o.arms = [-1, 1].map(d => model(o.high, [[tube(0.38, 0.45, 3.2, 8).translate(0, 1.6, 0), c], ...[-1, 0, 1].map(i => [box(0.12, 0.9, 0.1), hem, i * 0.22, 3.5, 0, 0, 0, -i * 0.3])], d * 0.8, 2.7, 0));
    },
    move: (o, t) => {
      if (!o.low) return; if (!o.hit || t < o.hit) o.hit = 0; const a = t * 3.1 + o.home.z, k = o.hit ? Math.exp(-(t - o.hit) * 1.2) : 0; o.low.rotation.set(Math.sin(a * 0.7) * 0.12, 0, Math.sin(a) * 0.17 + k * Math.sin((t - o.hit) * 11) * 0.6); o.high.rotation.set(Math.sin(a * 0.9 + 1) * 0.3, Math.sin(a * 0.4) * 0.6, Math.sin(a - 1.1) * 0.4);
      o.arms.forEach((m, i) => { m.rotation.z = (i ? -1 : 1) * (0.9 + Math.sin(a * 1.7 + i * 2) * 0.8); m.rotation.x = Math.sin(a * 1.3 + i) * 0.5; }); if (Cast.once(o, t, 'say', Cast.cue(o, t, 3) >= 0)) { Comic.bubble(Jokes.line('tubeDancer'), above(o, 14.5)); play('flap'); }
    },
    bump: (o, { s, me, say, tell }) => { o.gone = true; o.hit = s.time; shove(s, Math.sign((me.x - o.x) * Math.cos(s.heading) + (me.z - o.z) * Math.sin(s.heading)) || 1, 1.3); say('Slapped by a balloon!', 1.6); Comic.burst('FWAP!', { x: me.x, y: me.y + 2, z: me.z }, { color: '#f0508a' }); play('flap'); tell('bump', { type: 'tubeDancer' }); }
  };
  Jokes.lines('tubeDancer', ['WINGS! WINGS! WINGS!', 'I have no bones!', 'Everything must GO!', 'Lightly used! Barely crashed!', 'My back is killing me!', 'Hug?']);

  // Free breakfast, on a sign that turns. It's always pancakes.
  OBSTACLES.pancakes = {
    size: { h: 15, r: 2.7 }, far: 460, bake: false, bang: 'SPLAT!',
    build: (kit, o, at) => {
      const { ball, box, tube, model, person } = Cast(kit), { INK, WHITE, MAIN, TRIM } = kit, T = kit.T; at.rotation.y = -o.heading;
      const wheel = (x, z) => [tube(0.8, 0.8, 0.5, 12), INK, x, 0.8, z, 0, 0, Math.PI / 2];
      model(at, [[box(4.4, 4, 8.4), 0x3fb0a8, 0, 3, -1], [box(4.5, 0.5, 8.5), WHITE, 0, 5, -1], [box(4, 2.6, 2.6), 0x3fb0a8, 0, 2.2, 4.2], [box(3.7, 1.2, 0.1), 0xbfe3e2, 0, 2.8, 5.52], ...[-1.9, 1.9].flatMap(x => [wheel(x, 3.8), wheel(x, -3.6)]), ...[0, 1, 2, 3, 4, 5].map(i => [box(1.8, 0.16, 0.9), i % 2 ? WHITE : MAIN, -3, 4.4, -3.5 + i * 0.9, 0, 0, 0.3]), [box(0.1, 1.7, 5), 0xffdf8a, -2.22, 3.3, -1.2], ...person({ shirt: WHITE, hat: WHITE, x: -2.1, y: 2.4, z: -1 }), [tube(0.35, 0.4, 5.4, 8), INK, 0, 7.6, 0], [ball(0.24), 0xfff3b8, -1.4, 1.7, 5.5], [ball(0.24), 0xfff3b8, 1.4, 1.7, 5.5]]);
      const cake = (y, r, x = 0) => [[tube(r, r, 0.62, 18), 0xc98544, x, y, 0], [tube(r * 0.9, r * 0.98, 0.16, 18), 0xe9b468, x, y + 0.34, 0]];
      o.stack = model(at, [[tube(3, 2.6, 0.3, 20), WHITE, 0, 0, 0], ...cake(0.5, 2.4), ...cake(1.25, 2.3, 0.15), ...cake(2, 2.35, -0.1), ...cake(2.75, 2.2, 0.1), [tube(1.5, 1.7, 0.2, 12), 0x8a4a22, 0, 3.25, 0], ...[0, 1.3, 2.9, 4.4].map(a => [ball(0.4, 0.9, 2.4, 0.6), 0x8a4a22, Math.sin(a) * 2.2, 2.3, Math.cos(a) * 2.2]), [box(1, 0.55, 1), 0xffe27a, 0.1, 3.6, 0.1, 0, 0.4], [box(0.28, 3.8, 0.12), 0xb9c3c8, 1.2, 4.6, -0.4, 0.3, 0, -0.5]], 0, 10.3, 0);
      const text = words(kit, ['PANCAKES'], 7.4, 1.3); text.position.set(-2.4, 5.8, -1.2); text.rotation.y = -Math.PI / 2; at.add(text); const front = words(kit, ['PANCAKES'], 4, 0.9); front.position.set(0, 5.6, 3.35); at.add(front);
    },
    move: (o, t) => { if (!o.stack) return; o.stack.rotation.y = t * 1.3; if (Cast.once(o, t, 'say', Cast.cue(o, t, 3.4) >= 0)) Comic.bubble(Jokes.line('pancakes'), above(o, 7.5)); }
  };
  Jokes.crashes('pancakes', [['Short stack', 'You were the topping. Follow the diamonds around the sign.'], ['Butter side down', 'So was the wing. Follow the diamonds around the sign.'], ['Breakfast is served', 'At thirty miles an hour. Follow the diamonds around the sign.'], ['Syrup in the carburetor', 'It has never run better. Follow the diamonds around the sign.']]);
  Jokes.lines('pancakes', ['Order up! WAY up!', 'No parking on the pancakes!', 'You want butter with that?', 'Line starts back there!', 'We do fly-throughs now?']);

  // Two people, one sofa, one very large motor. The TV works.
  OBSTACLES.sofa = {
    size: { h: 3, r: 2.4 }, line: 0, meet: 14, far: 420, bake: false, bang: 'SPOILERS!',
    build: (kit, o, at) => {
      const { T, INK, WHITE, TRIM, MAIN } = kit, { ball, box, tube, ring, model, person } = Cast(kit), P = 0x7b57a8; at.rotation.y = -o.heading; o.all = new T.Group(); at.add(o.all);
      model(o.all, [[box(3.4, 0.6, 1.4), P, 0, 0, 0], [box(3.4, 1.4, 0.45), P, 0, 0.6, -0.65], [box(0.5, 1.1, 1.5), P, -1.8, 0.25, 0], [box(0.5, 1.1, 1.5), P, 1.8, 0.25, 0], [box(1.45, 0.22, 1.2), 0x9a78c4, -0.75, 0.4, 0.05], [box(1.45, 0.22, 1.2), 0x9a78c4, 0.75, 0.4, 0.05], ...person({ shirt: TRIM, hat: MAIN, x: -0.75, y: 0.5, hands: [[-0.4, 0.9, 0.5], [0.3, 1, 0.5]] }), ...person({ shirt: 0x3fb0a8, hat: WHITE, face: 0x8a5a3c, x: 0.75, y: 0.5, hands: [[-0.2, 0.9, 0.5], [0.8, 1.5, 0.3]] }), [tube(0.3, 0.22, 0.5, 8), WHITE, 0, 1.35, 0.6], [ball(0.28), 0xffe9a0, 0, 1.6, 0.6],
        [ring(1.7, 0.07, 26), WHITE, 0, 0.9, -1.2], [ring(1, 0.05, 20), WHITE, 0, 0.9, -1.2], [box(3.3, 0.07, 0.06), WHITE, 0, 0.9, -1.2], [box(0.07, 3.3, 0.06), WHITE, 0, 0.9, -1.2], [box(0.8, 0.7, 0.5), INK, 0, 0.8, -1], [box(0.1, 0.1, 2), INK, 0, -0.3, 1.3], [box(1.5, 1, 0.5), INK, 0, 0.1, 2.3], [box(1.2, 0.75, 0.1), 0x8fd8ea, 0, 0.1, 2.02], [tube(0.03, 0.03, 0.9, 4), INK, -0.25, 1, 2.3, 0, 0, 0.4], [tube(0.03, 0.03, 0.9, 4), INK, 0.25, 1, 2.3, 0, 0, -0.4]]);
      model(o.all, [sail(T, 6, 1.05, 3, [WHITE, 0xf0508a, TRIM, 0xf0508a, P], 2.2)]); o.all.add(new T.Mesh(kit.join([-1, 1].flatMap(d => [0.2, 0.55, 0.92].flatMap(u => [-0.6, 0.6].map(z => line(T, [d * 1.4, 1.2, 0], [Math.sin(d * u * 1.05) * 5.9, 2.2 + Math.cos(u * 1.05) * 5.9, z]))))), kit.mat(INK)));
    },
    touches: (o, me, s) => { const dx = me.x - o.x, dz = me.z - o.z, dy = me.y - o.base, side = Math.abs(dx * Math.cos(o.heading) + dz * Math.sin(o.heading)), along = Math.abs(dx * Math.sin(o.heading) - dz * Math.cos(o.heading)); return along < 2.2 && (side < 2.7 && Math.abs(dy) < 2.6 || side < 5.4 && Math.abs(Math.abs(dy) - 6) < 2.4 || side < 7.4 && Math.abs(dy) < 1.6 && Math.abs(s.bank) < 1.2); },
    move: (o, t) => { if (!o.all) return; const k = Cast.cue(o, t, 7), p = spot(o, Math.sin(t * 0.7) * 0.6, -(k < 0 ? 0 : Math.min(24, k * 3)) ); o.x = p.x; o.z = p.z; o.base = o.home.base + Math.sin(t * 0.9) * 0.4; o.all.rotation.z = Math.cos(t * 0.7) * 0.1; if (Cast.once(o, t, 'say', k > 2.6)) { Comic.bubble(Jokes.line('sofa'), above(o, 2.6), 3); News.tell('hello'); } }
  };
  Jokes.crashes('sofa', [['Down in front!', 'It was the good part. Follow the diamonds around the sofa.'], ['Reclined', 'So did the insurance. Follow the diamonds around the sofa.'], ['Couch surfing', 'Not what they meant. Follow the diamonds around the sofa.'], ['Found: one remote', 'Also forty cents and a carabiner. Follow the diamonds around the sofa.']]);
  Jokes.lines('sofa', ['Shhh, it\'s the good part!', 'You\'re blocking the TV!', 'It reclines, too!', 'The dog gets the other one', 'We never leave the house', 'Did you bring dip?']);

  // The tallest windsock in the county, still hanging straight down.
  OBSTACLES.bigSock = {
    size: { h: 16, r: 1.5 }, far: 480, bake: false, bang: 'TWANG!',
    build: (kit, o, at) => { const { box, tube, model, person } = Cast(kit), { WHITE, MAIN, INK, TRIM } = kit; at.rotation.y = -o.heading; model(at, [...Array.from({ length: 8 }, (_, i) => [tube(0.32, 0.36, 2, 8), i % 2 ? WHITE : MAIN, 0, 1 + i * 2, 0]), [box(1.4, 0.18, 0.18), INK, 0.6, 15.6, 0], [box(3, 0.5, 3), INK, 0, 0.2, 0], ...[-2.4, 0, 2.4].flatMap((x, i) => [[box(0.9, 0.12, 0.8), TRIM, x * 1.4, 0.6, 3.4], [box(0.9, 0.9, 0.1), TRIM, x * 1.4, 1, 3], ...person({ shirt: PARTY[i + 2], hat: PARTY[i], x: x * 1.4, y: 0.6, z: 3.4 })])]); o.sock = model(at, [0, 1, 2, 3].map(i => [tube(0.85 - i * 0.14, 0.72 - i * 0.14, 1.3, 10), i % 2 ? WHITE : MAIN, 0, -0.7 - i * 1.28, 0]), 1.2, 15.5, 0); },
    move: (o, t) => { if (!o.sock) return; o.sock.rotation.z = Math.sin(t * 1.3) * 0.12; o.sock.rotation.x = Math.sin(t * 0.9) * 0.1; if (Cast.once(o, t, 'say', Cast.cue(o, t, 3.4) >= 0)) Comic.bubble(Jokes.line('waiting'), above(o, 5)); }
  };
  Jokes.crashes('bigSock', [['Wind check', 'It was calm until you arrived. Follow the diamonds around the pole.'], ['Sock drawer', 'You\'re in it. Follow the diamonds around the pole.'], ['Pole position', 'Technically first. Follow the diamonds around the pole.'], ['It pointed right at you', 'Follow the diamonds around the pole.']]);
  Jokes.lines('waiting', ['Bit gusty. Give it ten minutes.', 'We\'re waiting for the wind', 'It moved! Nobody fly!', 'You\'re flying in THIS?', 'Perfect conditions. Tomorrow.', 'Been ready since Thursday', 'The app says no. The other app says maybe.']);

  // Learning to hold a wing up in the breeze. The wing is winning. Tangles you up a bit, that's all.
  OBSTACLES.kiter = {
    size: { h: 0, r: 0 }, dodge: true, far: 330, bake: false,
    build: (kit, o, at) => { const { T, INK } = kit, { model, person } = Cast(kit); at.rotation.y = -o.heading; o.r = 2.4; o.man = model(at, person({ shirt: 0xf2b632, hat: 0xf0508a, hands: [[-0.5, 1.6, -0.2], [0.5, 1.6, -0.2]], legs: 0x4a5f8a }), 0, 0.6, 0); o.man.scale.setScalar(1.7); o.wing = model(at, [sail(T, 5.4, 1, 2.4, [0x3fb0a8, 0xfbf0d9, 0x3fb0a8, 0x2b2d45], 0)], 0, 4.4, 0); o.wing.add(new T.Mesh(kit.join([-1, 1].flatMap(d => [0.3, 0.9].map(u => line(T, [d * 0.4, -2.2, 0], [Math.sin(d * u) * 5.2, Math.cos(u) * 5.2, 0], 0.05)))), kit.mat(INK))); },
    move: (o, t) => { if (!o.man) return; const a = t * 0.9 + o.home.z, x = Math.sin(a) * 3.4, p = spot(o, x); o.x = p.x; o.z = p.z; o.man.rotation.z = -Math.cos(a) * 0.7; o.man.position.y = 0.7 + Math.max(0, Math.sin(t * 5)) * 0.5; o.wing.rotation.z = -Math.cos(a + 0.5) * 0.42; if (Cast.once(o, t, 'say', Cast.cue(o, t, 3.4) >= 0)) Comic.bubble(Jokes.line('kiter'), above(o, 5)); },
    touches: (o, me) => Math.hypot(me.x - o.x, me.z - o.z) < 4.6 && me.y < o.base + 11 && me.y > o.base - 1,
    bump: (o, { s, me, say, tell }) => { o.gone = true; shove(s, Math.sign((me.x - o.x) * Math.cos(s.heading) + (me.z - o.z) * Math.sin(s.heading)) || 1, 1.3); say('Lines everywhere! Shake it off!', 1.8); Comic.burst('TWANG!', { x: me.x, y: me.y + 2, z: me.z }); play('boink'); tell('bump', { type: 'kiter' }); }
  };
  Jokes.lines('kiter', ['I meant to do that!', 'HOW DO I LET GO?', 'It pulls to the left! And up!', 'Is this ground handling?', 'The ground is handling ME!', 'Tell my wife I\'m parking!']);

  // Somebody's camera drone. It wants your good side.
  OBSTACLES.drone = {
    size: { h: 1, r: 1 }, line: 0, dodge: false, far: 240, bake: false,
    build: (kit, o, at) => { const { ball, box, tube, model } = Cast(kit), { INK, WHITE } = kit; at.rotation.y = -o.heading; o.all = model(at, [[box(1.1, 0.4, 1.3), WHITE], [ball(0.32), INK, 0, -0.3, 0.6], [ball(0.16), 0x8fd8ea, 0, -0.3, 0.86], [ball(0.1), 0xe23a2e, 0.35, 0.2, 0.66], ...[-1, 1].flatMap(x => [-1, 1].flatMap(z => [[box(1.2, 0.12, 0.16), INK, x * 0.75, 0.05, z * 0.6, 0, -x * z * 0.6], [tube(0.62, 0.62, 0.05, 12), 0xb9c3c8, x * 1.2, 0.3, z * 0.95]]))]); o.all.scale.setScalar(1.5); },
    // Backs away in front of the player for a few seconds, then slows down just when they'd rather it didn't
    move: (o, t) => {
      const s = Cast.player(); if (!o.all || !s) return; const k = Cast.cue(o, t, 2.4), sway = Math.sin(t * 1.9) * 1.2; if (k < 0) { const p = spot(o, 9); o.x = p.x; o.z = p.z; o.base = o.home.base + 1; return; } if (k > 7) { o.base = o.home.base + (k - 7) * 9; return; }
      const C = o.course ||= globalThis.sendIt?.course, g = C.follow(s.x, s.z, globalThis.sendIt.input.guide?.at), gap = 11 - 13 * between(3.4, 5.6, k), q = C.points.find(p => p.s > g.s + gap) || C.points.at(-1), side = 9 * (1 - between(0, 1.2, k)) + sway + (g.off || 0) * 0.6; o.x = q.x + Math.cos(q.heading) * side; o.z = q.z + Math.sin(q.heading) * side; o.base = q.y + 0.6 + Math.sin(t * 2.6) * 0.3; o.all.rotation.set(-0.2, 0, Math.sin(t * 1.9) * 0.2);
      if (Cast.once(o, t, 'say', k > 0.7)) { Comic.bubble(Jokes.line('drone'), above(o, 1.8), 2.4); play('buzz'); }
    },
    touches: (o, me) => Math.hypot(me.x - o.x, me.y - o.base, me.z - o.z) < 2,
    bump: (o, { me, say, add, sparkle, tell }) => { o.gone = true; add(20); say(`${Jokes.line('drone hit') || 'Cut!'} +20`, 1.8); Comic.burst('CRUNCH!', { x: me.x, y: me.y + 2, z: me.z }); for (let i = 0; i < 4; i++) sparkle(me.x, me.y + i * 0.4, me.z, i % 2 ? 0xffffff : 0x8fd8ea); o.x += 400; play('boink'); tell('bump', { type: 'drone' }); }
  };
  Jokes.lines('drone', ['Smile!', 'Chin up. Other chin.', 'Act natural', 'This is going in the slideshow', 'Low battery. Keep going.', 'Can you do that again, but cooler?']);
  Jokes.lines('drone hit', ['That\'s a wrap!', 'Cut! CUT!', 'Final footage: your knee']);

  // Hops and dives --------------------------------------------------------------------------------------------------------------

  GATES.puffyArch = {
    kind: 'dive', deep: true, edge: 5.6, far: 560, bake: false, ahead: 'Blow-up arch ahead. Dive through it', crash: ['Deflated', 'Pull both toggles early, then let go fast to dive under it.'],
    build: (kit, g, at) => { const { ball, tube, model, box } = Cast(kit), low = kit.height(g.x, g.z), y = g.edge + 1.7, W = 18, parts = []; const c = i => PARTY[((i % 4) + 4) % 4];
      for (let i = -4; i <= 4; i++) parts.push([tube(1.75, 1.75, W * 2 / 9 - 0.15, 12), c(i), i * W * 2 / 9, y, 0, 0, 0, Math.PI / 2]); for (const d of [-1, 1]) { const n = 4, h = (y - low) / n; parts.push([ball(2.1), c(d * 5), d * W, y, 0]); for (let i = 0; i < n; i++) parts.push([tube(1.8, 1.8, h - 0.15, 12), c(i + (d > 0 ? 1 : 3)), d * W, low + h * (i + 0.5), 0]); parts.push([box(1.6, 1.2, 1.6), kit.INK, d * (W + 3.2), low + 0.6, 0], [tube(0.35, 0.35, 2.4, 7), 0x7f97a5, d * (W + 1.8), low + 0.7, 0, 0, 0, Math.PI / 2]); } model(at, parts);
      const t = words(kit, ['WELCOME, PILOTS'], 21, 2.5, { back: '#2b2d45', ink: '#fbf0d9', size: 0.72 }); t.position.set(0, y, 1.8); at.add(t); }
  };
  Jokes.crashes('puffyArch', [['Deflated', 'You and the arch. Pull both early, then let go fast to dive under it.'], ['Bounce castle rules', 'No shoes, no motors. Pull both early, then let go fast to dive under it.'], ['Warm welcome', 'Bit too warm. Pull both early, then let go fast to dive under it.']]);
  Jokes.lines('clear puffyArch', ['You\'re officially here!', 'Checked in!', 'Parking is behind the goats']);

  GATES.campers = {
    kind: 'hop', edge: -0.6, far: 480, bake: false, ahead: 'Camper parade ahead. Hop over it', crash: ['Roadside assistance', 'Pull both toggles about a second before the campers to hop over them.'],
    build: (kit, g, at) => {
      const { INK, WHITE, TRIM } = kit, { ball, box, tube, ring, model, person } = Cast(kit), low = kit.height(g.x, g.z), H = g.edge - low, k = H / 8.4, parts = [];
      for (let i = -3; i <= 3; i++) { const x = i * 15, c = PARTY[(i + 3) % 6], p = (s, col, a, b, z, ...r) => parts.push([s, col, x + a * k, low + b * k, z * k, ...r]), B = (a, b, d) => box(a * k, b * k, d * k);
        p(B(13, 4.6, 4.6), WHITE, 0, 3.6, 0); p(B(13.1, 1, 4.7), c, 0, 2.8, 0); p(B(2.6, 2.7, 4.5), WHITE, 7.2, 2.6, 0); p(B(0.2, 1.6, 4), 0x9fd3dc, 8.5, 3.2, 0); for (const w of [-4.5, -0.8, 2.9]) p(B(2.2, 1.5, 0.12), 0xffdf8a, w, 4.6, 2.34); for (const w of [-4, 4.4]) p(tube(1.05 * k, 1.05 * k, 4.8 * k, 12), INK, w, 1, 0, Math.PI / 2); p(B(12.6, 0.3, 4.4), 0xcdbb9d, 0, 6, 0);
        // What didn't fit inside
        if (i % 2) { p(tube(1.5 * k, 1.4 * k, 1.4 * k, 14), 0xb98a5c, -2.5, 6.9, 0); p(tube(1.35 * k, 1.35 * k, 0.1, 14), 0xaee6ea, -2.5, 7.6, 0); p(ball(0.35 * k), 0xe0a878, -2.9, 7.9, 0.3); p(ball(0.35 * k), 0x8a5a3c, -2, 7.9, -0.2); p(B(3, 1.2, 1.6), c, 3, 6.7, 0); } else { p(ring(1 * k, 0.09, 18), TRIM, 3.6, 7.2, 0.5); p(ring(1 * k, 0.09, 18), INK, 2.9, 7.2, -0.5); p(tube(0.45 * k, 0.45 * k, 6 * k, 8), c, -2.6, 6.6, 0.9, 0, 0, Math.PI / 2); p(tube(0.45 * k, 0.45 * k, 6 * k, 8), TRIM, -2.6, 7.2, -0.4, 0, 0, Math.PI / 2); } }
      model(at, parts);
    }
  };
  Jokes.crashes('campers', [['Now camping', 'In the camper. All of it. Pull both about a second before the campers to hop over.'], ['Skylight installed', 'They\'d been wanting one. Pull both about a second before the campers to hop over.'], ['Hot tub: found', 'Room for one more. Pull both about a second before the campers to hop over.'], ['Roof rack', 'You\'re on it. Pull both about a second before the campers to hop over.']]);
  Jokes.lines('clear campers', ['The hot tub waved!', 'They still can\'t find parking', 'Left blinker on since Ohio']);

  // Everyone foot dragged. Everyone found out how deep it was.
  GATES.dryingLine = {
    kind: 'dive', edge: 5.6, far: 520, bake: false, ahead: 'Wings hung out to dry. Dive under them', crash: ['Hung out to dry', 'Pull both toggles early, then let go fast to dive under the line.'],
    build: (kit, g, at) => {
      const { T, INK, WHITE, TRIM } = kit, { box, tube, model } = Cast(kit), low = kit.height(g.x, g.z), y = g.edge, parts = [], top = y + 6.2, sheet = (w, h, colors) => { const s = new T.BoxGeometry(w, h, 0.25, 10, 1, 1), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w; if (p.getY(i) < 0) p.setY(i, -h / 2 + 1.5 * (1 - Math.cos(u * 3.14)) * 0 + Math.abs(u) * 2.2); p.setZ(i, p.getZ(i) + Math.sin(u * 19) * 0.3); } s.computeVertexNormals(); return crisp(s, (x, _, c) => c.set(colors[Math.floor((x / w + 0.5) * 4.99) % colors.length])); };
      parts.push([tube(0.09, 0.09, 62, 5), INK, 0, top, 0, 0, 0, Math.PI / 2]); for (const d of [-1, 1]) parts.push([box(0.9, top - low + 1, 0.9), TRIM, d * 31, (top + low) / 2, 0], [box(3.4, 2.4, 4.4), TRIM, d * 32, low + 1.2, 0], [box(6, 0.5, 0.5), TRIM, d * 30, top + 0.4, 0]);
      [[-22, PARTY[0]], [-11, PARTY[2]], [0, PARTY[4]], [11, PARTY[3]], [22, PARTY[5]]].forEach(([x, c], i) => { const [s, f] = sheet(9.4, 5.4, [c, WHITE, i % 2 ? TRIM : c]); parts.push([s, f, x, y + 3.4, 0, 0.04, 0, (i - 2) * 0.02]); for (const d of [-4.2, 0, 4.2]) parts.push([box(0.25, 0.7, 0.35), 0xb98a5c, x + d, top, 0]); });
      for (const [x, c] of [[-16.5, WHITE], [5.5, TRIM], [16.5, WHITE]]) parts.push([box(1.5, 0.9, 0.15), c, x, top - 0.6, 0], [box(0.6, 0.6, 0.15), c, x - 0.45, top - 1.2, 0], [box(0.6, 0.6, 0.15), c, x + 0.45, top - 1.2, 0], [box(0.3, 0.3, 0.17), 0xf0508a, x, top - 0.6, 0]); model(at, parts);
    }
  };
  Jokes.crashes('dryingLine', [['Hung out to dry', 'Two pegs held. Pull both early, then let go fast to dive under the line.'], ['Mixed your colors', 'Everything is pink now. Pull both early, then let go fast to dive under the line.'], ['Those weren\'t yours', 'The underpants, specifically. Pull both early, then let go fast to dive under the line.']]);
  Jokes.lines('clear dryingLine', ['Mostly missed the underpants', 'Everybody tried the lake', 'Air dry only']);

  // The bonfire got ambitious. It sets fire to wings, and the volunteer fire crew stands just past it.
  GATES.bonfire = {
    kind: 'hop', edge: -0.5, far: 620, bake: false, burns: true, ahead: 'Bonfire ahead. Hop over it', crash: ['Marshmallowed', 'Pull both toggles about a second before the fire to hop over it.'],
    build: (kit, g, at) => {
      const { INK } = kit, { ball, box, tube, model, person } = Cast(kit), parts = [], fires = [], ground = x => kit.height(g.x + Math.cos(g.heading) * x, g.z + Math.sin(g.heading) * x), WOOD = 0x8a5a3c;
      for (let i = -7; i <= 7; i++) { const x = i * 4.2, y = ground(x), tall = g.edge - y - (Math.abs(i) % 3) * 0.7; for (const [a, r] of [[0.4, 0.5], [-0.5, -0.4], [1.4, 0.2]]) parts.push([tube(0.42, 0.5, 4.6, 7), WOOD, x, y + 0.9, 0, 1.25, a * 2, r]); fires.push([x, y + 0.6, 0, tall, 9.5], [x + 1.6, y + 0.6, 1, tall * 0.62, 6.5]); }
      for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { const x = d * (36 + i * 4), y = ground(x), pole = tube(0.06, 0.06, 7, 4); parts.push(...person({ shirt: PARTY[i + (d > 0 ? 2 : 0)], hat: PARTY[4 - i], x, y: y + 0.6, z: 1.5 * i }), [pole, INK, x - d * 3.4, y + 2.4, 1.5 * i, 0, 0, d * 1.25], [ball(0.5), 0xfffaec, x - d * 6.6, y + 3.5, 1.5 * i]); }
      model(at, parts); const f = flames(kit, at, fires); f.frustumCulled = false; kit.art.show?.(nearbyGate(kit, at, g), -1e9, 620);
    }
  };
  const nearbyGate = (kit, at, g) => { at.boundingSphere = new kit.T.Sphere(new kit.T.Vector3(g.x, g.y, g.z), 34); return at; };
  Jokes.crashes('bonfire', [['Marshmallowed', 'Golden outside, sorry inside. Pull both about a second before the fire to hop over it.'], ['Smells like nylon', 'And regret. Pull both about a second before the fire to hop over it.'], ['Guest of honor', 'They put a stick in you. Pull both about a second before the fire to hop over it.'], ['Somebody get the hose', 'It\'s right past the fire, on the line. Better yet, pull both a second before it and hop.']]);
  Jokes.lines('clear bonfire', ['Toasty toes!', 'Marshmallow acquired', 'Eyebrows: present']);

  GATES.stage = {
    kind: 'dive', deep: true, edge: 5.6, far: 620, bake: false, ahead: 'Stage lights ahead. Dive under them', crash: ['Stage dive', 'Pull both toggles early, then let go fast to dive under the lights.'],
    build: (kit, g, at) => {
      const { T, INK, WHITE, TRIM, MAIN } = kit, { ball, box, tube, cone, ring, model, person } = Cast(kit), low = kit.height(g.x, g.z), y = g.edge, W = 19, parts = [], lamps = [];
      for (const z of [-1.1, 1.1]) for (const u of [0.3, 2.3]) parts.push([box(W * 2 + 2, 0.28, 0.28), 0xb9c3c8, 0, y + u, z]); for (let i = -9; i <= 9; i++) for (const z of [-1.1, 1.1]) parts.push([box(0.2, 2.6, 0.2), 0xb9c3c8, i * 2.1, y + 1.3, z, 0, 0, i % 2 ? 0.75 : -0.75]);
      for (let i = -4; i <= 4; i++) { parts.push([tube(0.5, 0.7, 1.1, 9), INK, i * 4, y + 0.5, 1.7, 0.7]); lamps.push([ball(0.6), PARTY[(i + 4) % 6], i * 4, y + 0.15, 2.1]); }
      for (const d of [-1, 1]) { parts.push([box(2, y + 3 - low, 2), 0x8a93a0, d * W, (y + 3 + low) / 2, 0]); for (let i = 0; i < 3; i++) { const yy = low + 1.7 + i * 3.1; parts.push([box(4.2, 3, 2.6), INK, d * (W + 3.6), yy, 1], [tube(1.1, 1.1, 0.2, 14), 0x7f97a5, d * (W + 3.6), yy, 2.35, Math.PI / 2], [tube(0.5, 0.5, 0.24, 10), INK, d * (W + 3.6), yy, 2.4, Math.PI / 2]); }
        parts.push([box(9, 1.4, 6), 0x7b57a8, d * 12.6, low + 0.7, -1], [box(9.2, 0.2, 6.2), WHITE, d * 12.6, low + 1.45, -1]); }
      // The band: guitar and bass on the left, drums on the right. The drummer plays a fuel can and two cylinders.
      const player = (x, shirt, hat) => person({ shirt, hat, hands: [[-0.5, 0.75, 0.5], [0.45, 0.6, 0.5]], x: 0, y: 0 }).map(([s, c, a = 0, b = 0, z = 0, ...r]) => [s.clone().scale(1.8, 1.8, 1.8), c, x + a * 1.8, low + 2.3 + b * 1.8, -1 + z * 1.8, ...r]);
      parts.push(...player(-14.5, MAIN, INK), ...player(-10.5, 0x3fb0a8, TRIM), ...player(12.8, TRIM, 0xf0508a)); for (const [x, c] of [[-14.5, TRIM], [-10.5, 0xf0508a]]) parts.push([ball(0.75, 1, 1.1, 0.3), c, x + 0.2, low + 3.1, 0.2], [box(2.6, 0.2, 0.16), 0x8a5a3c, x - 1.4, low + 3.7, 0.2, 0, 0, -0.4]);
      parts.push([tube(1.2, 1.2, 1, 14), WHITE, 12.8, low + 2.7, 1.2, Math.PI / 2], [ring(1.2, 0.13, 16), MAIN, 12.8, low + 2.7, 1.75], [box(1, 1.3, 0.7), MAIN, 10.9, low + 2.9, 0.4], [tube(0.9, 0.9, 0.06, 12), TRIM, 14.8, low + 4.6, 0.3, 0.3], [tube(0.05, 0.05, 3, 4), INK, 14.8, low + 3.1, 0.3]);
      model(at, parts); at.add(new T.Mesh(kit.join(lamps), new T.MeshBasicMaterial({ vertexColors: true })));
      const t = words(kit, ['THE TWO-STROKES'], 22, 2.4, { back: '#2b2d45', ink: '#ffd45a', size: 0.75 }); t.position.set(0, y + 4, 1.2); at.add(t);
      // Colored beams swinging over the crowd
      o3(kit, at, y);
    }
  };
  const o3 = (kit, at, y) => { const { T, art } = kit, g = new T.CylinderGeometry(0.4, 3.4, 26, 8, 1, true).translate(0, 13, 0).rotateX(0.3), list = [-14, -7, 0, 7, 14], m = new T.InstancedMesh(new T.CylinderGeometry(3, 0.4, 30, 8, 1, true).translate(0, 15, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { clock: art.clock }, vertexShader: 'uniform float clock;varying float u;varying vec3 c;void main(){u=position.y/30.;c=instanceColor;vec3 p=position;float a=sin(clock*1.1+instanceMatrix[3].x*.4)*.5;p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}', fragmentShader: 'varying float u;varying vec3 c;void main(){gl_FragColor=vec4(c,.34*(1.-u));}' }), list.length), M = new T.Matrix4(), c = new T.Color(); g.dispose(); list.forEach((x, i) => { m.setMatrixAt(i, M.makeTranslation(x, y + 3, -1)); m.setColorAt(i, c.setHex(PARTY[i], T.LinearSRGBColorSpace)); }); m.frustumCulled = false; m.renderOrder = 7; at.add(m); };
  Jokes.crashes('stage', [['Stage dive', 'Nobody caught you. Pull both early, then let go fast to dive under the lights.'], ['Drum solo', 'It was you, on the drums. Pull both early, then let go fast to dive under the lights.'], ['Encore!', 'They want to see it again. Pull both early, then let go fast to dive under the lights.'], ['In the spotlight', 'Wearing it, actually. Pull both early, then let go fast to dive under the lights.']]);
  Jokes.lines('clear stage', ['The crowd goes mild!', 'Thank you, you\'ve been great', 'They only know two songs']);
  for (const [id, wide] of Object.entries({ puffyArch: 26, campers: 54, dryingLine: 36, stage: 34 })) { const { build, far } = GATES[id]; GATES[id].build = (kit, g, at) => { build(kit, g, at); at.boundingSphere = new kit.T.Sphere(new kit.T.Vector3(g.x, g.y, g.z), wide); kit.art.show?.(at, -1e9, far); }; }

  // Moments: a bubble from someone in the crowd (who, side, up), a word over the loudspeaker (says), or a sound
  OBSTACLES.flyinCue = { size: { h: 0, r: 0 }, dodge: false, bake: false, build: () => {}, touches: () => false, move: (o, t) => { const k = Cast.cue(o, t, o.secs || 3); if (Cast.once(o, t, 'did', k >= 0)) { if (o.sound) play(o.sound); if (o.who) Comic.bubble(Jokes.line(o.who), above(o, o.high || 5), 2.8); if (o.says) globalThis.sendIt?.quip?.(o.says, 2.4); } } };
  Jokes.lines('van', ['It\'s only up to the windows', 'I put it in park!', 'The lake was further away yesterday', 'Does anyone have a rope? And a boat?']);
  Jokes.lines('camper', ['You\'re early! Or late!', 'Save me a landing spot!', 'We saved you a sausage!', 'Is that MY wing?', 'Who brought the kazoo?']);
  // Passing thoughts, on this level only
  Jokes.lines('quiet flyin', ['You recognize everyone here by their wing. Not one name.', 'Somebody is fixing a carburetor with a spoon', 'You came to fly. You\'ve mostly eaten.', 'Someone down there is selling your old wing', 'Every tent has an opinion about propellers', 'You packed four tools. You need the fifth.', 'You said one more flight. Four flights ago.', 'A stranger lent you a spark plug. Now you\'re family.', 'Quiet hours start at ten. Nobody told the motors.', 'There\'s always one person with a spare everything', 'You can smell coffee, two-stroke, and bacon', 'Three people told you the wind. Three winds.', 'Your tent is the blue one. They\'re all blue.', 'The raffle prize is a different raffle ticket', 'Someone is telling your landing story. It\'s gotten bigger.', 'The best chair here belongs to a dog']);

  let ready = false;
  News.on('start', () => {
    OBSTACLES.noodle.n = 0; if (ready || !globalThis.Sound) return; ready = true;
    Sound.add('drop', (n, t) => n.tone(t, [[0, 980], [1.2, 260]], { type: 'triangle', vol: 0.1 }));
    Sound.add('bell', (n, t) => [0, 0.12, 0.24].forEach((d, i) => n.tone(t + d, [[0, 1180 + i * 260], [0.4, 1180 + i * 260]], { type: 'triangle', vol: 0.15 })));
    Sound.add('boink', (n, t) => n.tone(t, [[0, 210], [0.05, 520], [0.24, 300]], { type: 'triangle', vol: 0.26, wobble: [24, 60] }));
    Sound.add('pop', (n, t) => { n.hiss(t, 0.03, 3000, 1500, { vol: 0.6, attack: 0.001 }); n.tone(t, [[0, 700], [0.09, 260]], { type: 'triangle', vol: 0.35 }); n.hiss(t, 0.18, 1500, 700, { vol: 0.3 }); });
    Sound.add('whumph', (n, t) => { n.knock(t, 240, 0.4); n.hiss(t, 0.22, 1300, 600, { vol: 0.3 }); });
    Sound.add('flap', (n, t) => { for (let i = 0; i < 6; i++) n.hiss(t + i * 0.08, 0.07, 900 + i % 2 * 500, 500, { vol: 0.2 }); });
    Sound.add('buzz', (n, t) => n.tone(t, [[0, 300], [0.4, 380], [1.6, 350], [2, 240]], { type: 'sawtooth', vol: 0.06, low: 1400, attack: 0.3, wobble: [31, 12] }));
    Sound.add('cheer', (n, t) => { n.hiss(t, 2.4, 900, 1500, { vol: 0.2, attack: 0.5, q: 0.6 }); for (let i = 0; i < 5; i++) { const f = 480 + Math.random() * 420, d = 0.15 + i * 0.22; n.tone(t + d, [[0, f], [0.18, f * 1.4], [0.5, f]], { type: 'triangle', vol: 0.05 }); } });
    Sound.add('fireworks', (n, t) => [0, 0.7, 1.15, 1.9, 2.5].forEach((d, i) => { n.tone(t + d, [[0, 500], [0.35, 1500]], { vol: 0.035 }); n.hiss(t + d + 0.4, 0.6, 500 + i * 80, 120, { vol: 0.34 }); n.hiss(t + d + 0.6, 0.6, 5200, 3600, { vol: 0.06 }); }));
  });
  News.on('finish', ({ level }) => { if (level === 'flyin') { play('fireworks'); play('cheer'); } });
  News.on('landing', ({ how }) => { if (globalThis.sendIt?.course?.id === 'flyin' && how !== 'crash') play('cheer'); });
  OBSTACLES.beanBag.kitParts = { sail, crisp, line, words, flames, PARTY, CREAM };   // the level builds its scenery with these too
}
