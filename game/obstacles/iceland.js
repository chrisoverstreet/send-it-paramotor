// What's in the way in Iceland: geysers, terns, an elf house, bathers, lava, flying car doors, a sea arch and some trolls
// who lost track of time. Anything that moves goes by how far off the pilot is, so it's fair at any speed. ICE holds the
// building blocks that levels/iceland.js uses too.
globalThis.ICE = (() => {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const luck = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); };
  const GREYS = [0x57566b, 0x656479, 0x4b4a5e, 0x716f84], MOSS = 0x9cbf3c, MOSS2 = 0x7ea436, SNOW = 0xf6f7f6, SKIN = 0xf0b48e;
  const bits = T => ({
    box: (w, h, d, c, x, y, z, rx, ry, rz) => [new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz], ball: (r, c, x, y, z, n = 1) => [new T.IcosahedronGeometry(r, n), c, x, y, z],
    rod: (r, h, c, x, y, z, rx, ry, rz) => [new T.CylinderGeometry(r, r, h, 7), c, x, y, z, rx, ry, rz], pill: (r, h, c, x, y, z, rx, ry, rz) => [new T.CapsuleGeometry(r, h, 3, 8), c, x, y, z, rx, ry, rz], cone: (r, h, c, x, y, z, rx, ry, rz) => [new T.ConeGeometry(r, h, 8), c, x, y, z, rx, ry, rz],
    // A six-sided basalt column from one height to another
    column: (r, from, to, x, z, i, cap) => { const h = to - from - (cap ? 0.7 : 0), c = GREYS[Math.floor(luck(i) * 4)], turn = luck(i + 0.5), side = [new T.CylinderGeometry(r, r, h, 6, 1, !!cap), c, x, from + h / 2, z, 0, turn, 0]; return cap ? [side, [new T.CylinderGeometry(r * 0.92, r * 1.06, 0.9, 6), i % 3 ? MOSS : MOSS2, x, to - 0.35, z, 0, turn, 0]] : [side]; }
  });
  // A painted shape with an ink line around it
  const model = ({ T, toon, art, join }, parts, to, pen = 0.0042) => { const g = join(parts), a = new T.Mesh(g, toon({ vertexColors: true, flatShading: true })), b = new T.Mesh(g, art.outline(pen, { most: pen * 70 })); a.castShadow = true; const both = new T.Group(); both.add(a, b); to?.add(both); return both; };
  const HAZE = 'uniform vec3 far0;varying float away;';
  // Falling water and flowing lava: flat streaks that slide along v. Give the shape uv, v from top to bottom.
  const flow = (kit, lava, thin) => Object.assign(new kit.T.ShaderMaterial({
    side: kit.T.DoubleSide, uniforms: { clock: kit.art.clock, noise: kit.art.water.uniforms.noise, far0: { value: new kit.T.Color(kit.L.haze[0]) } },
    vertexShader: 'varying vec2 at;varying float away;void main(){at=uv;vec4 p=modelViewMatrix*vec4(position,1.);away=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec2 at;${HAZE}uniform sampler2D noise;uniform float clock;void main(){${lava ? `
      float a=texture2D(noise,at*vec2(.05,.022)-vec2(0.,clock*.012)).r,b=texture2D(noise,at*vec2(.13,.05)-vec2(.02,clock*.03)).g,k=a*.6+b*.4;
      vec3 c=k>.56?vec3(1.,.86,.36):k>.47?vec3(1.,.5,.1):k>.4?vec3(.86,.19,.06):vec3(.17,.12,.17);` : `
      float a=texture2D(noise,vec2(at.x*.09,at.y*.012-clock*.34)).g,b=texture2D(noise,vec2(at.x*.23+.4,at.y*.02-clock*.55)).r;
      ${thin ? 'if(a*.5+b*.5<.49)discard;' : ''}vec3 c=a*.55+b*.45>.5?vec3(.98,.995,.99):a*.55+b*.45>.43?vec3(.78,.92,.95):vec3(.57,.8,.88);`}
      gl_FragColor=vec4(mix(c,far0,${lava ? '.6' : '.9'}*(1.-exp(-pow(away/1100.,1.45)))),1.);}`
  }), { glows: !!lava });   // lava lights itself, also at night
  // Puffs of steam and gobs of lava, thrown up over and over in one draw. list: { x, y, z, n, up, wide, size, secs }
  const jets = (kit, list, lava) => {
    const { T } = kit, all = list.flatMap((j, k) => Array.from({ length: j.n }, (_, i) => ({ j, i: k * 97 + i, part: i / j.n }))), g = new T.InstancedBufferGeometry(), ball = new T.IcosahedronGeometry(1, lava ? 0 : 1); g.setAttribute('position', ball.attributes.position); g.setAttribute('normal', ball.attributes.normal);
    g.setAttribute('from', new T.InstancedBufferAttribute(new Float32Array(all.flatMap(({ j }) => [j.x, j.y, j.z, j.up])), 4)); g.setAttribute('how', new T.InstancedBufferAttribute(new Float32Array(all.flatMap(({ j, i, part }) => [part + luck(i) * 0.1, j.wide, j.size * (0.6 + luck(i + 7) * 0.7), 1 / j.secs])), 4)); g.instanceCount = all.length;
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { clock: kit.art.clock, far0: { value: new T.Color(kit.L.haze[0]) } },
      vertexShader: `attribute vec4 from,how;uniform float clock;varying float away,old;varying vec3 n;void main(){float t=fract(how.x+clock*how.w),a=how.x*171.,secs=1./how.w;old=t;n=normal;
        vec3 way=vec3(cos(a),0.,sin(a))*how.y*fract(how.x*37.);${lava ? 'vec3 p=from.xyz+way*t+vec3(0.,from.w*4.*t*(1.-t)*(.7+.3*fract(how.x*53.)),0.);float s=how.z*(1.-t*.55);' : 'vec3 p=from.xyz+way*(.15+t)+vec3(t*t*secs*1.1,from.w*t,0.);float s=how.z*(.35+t)*(1.-smoothstep(.72,1.,t));'}
        vec4 q=viewMatrix*vec4(p+position*s,1.);away=-q.z;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `varying float old;varying vec3 n;${HAZE}void main(){vec3 c=${lava ? 'old<.3?vec3(1.,.9,.45):old<.62?vec3(1.,.55,.12):vec3(.82,.2,.07)' : 'dot(n,vec3(-.66,.62,-.32))>.05?vec3(.97,.965,.94):vec3(.74,.81,.86)'};gl_FragColor=vec4(mix(c,far0,.75*(1.-exp(-pow(away/1100.,1.45)))),1.);}` }));
    m.frustumCulled = false; m.material.glows = !!lava; return m;
  };
  return { clamp, ease, luck, GREYS, MOSS, MOSS2, SNOW, SKIN, bits, model, flow, jets };
})();

{
  const { clamp, ease, luck, GREYS, MOSS, MOSS2, SNOW, SKIN, bits, model, flow, jets } = ICE, FAR = 999, PI = Math.PI;
  const inside = (o, me) => me.y - 1 < o.base + o.h && me.y > o.base - 1 && Math.hypot(me.x - o.x, me.z - o.z) < o.r + 0.7;
  const left = (o, time) => { const s = Cast.player(); return o.d = time && s ? (s.z - o.home.z) * (Math.cos(o.heading) < 0 ? -1 : 1) : FAR; };   // meters still to go
  // Meters across the course (+ is right) and along it (+ is ahead) turned into world directions
  const across = (o, a, b = 0) => [Math.cos(o.heading) * a + Math.sin(o.heading) * b, Math.sin(o.heading) * a - Math.cos(o.heading) * b];
  const talk = (o, time, name, when, text, up, secs = 2.4, sound) => { if (!Cast.once(o, time, name, when)) return; Comic.bubble(text, () => ({ x: o.x, y: o.base + up, z: o.z }), secs); if (sound) Sound.play(sound); };
  const fade = (kit, o, at, far = 700) => { at.boundingSphere = new kit.T.Sphere(new kit.T.Vector3(o.x, 0, o.z), 45); kit.course.show?.(at, -1e9, far); };
  const add = (name, type) => { OBSTACLES[name] = { bake: false, far: 600, crash: [name, ''], ...type }; };

  // Two easy ones to learn on
  GATES.steamVents = {
    kind: 'hop', easy: true, edge: -0.9, bake: false, ahead: 'Steam ahead. You\'ll hop it: pull both toggles down together',
    build: (kit, g, at) => { fade(kit, g, at, 600); const { T, L, puff, mat, rnd } = kit, n = 26, o = new T.InstancedMesh(puff, mat(L.cloud[0], { shade: 0.45, flatShading: false }), n), m = new T.Matrix4(), q = new T.Quaternion(); for (let i = 0; i < n; i++) { const r = 1.5 + rnd() * 0.6; o.setMatrixAt(i, m.compose(new T.Vector3((i / (n - 1) - 0.5) * 46, g.edge - r * 0.8 - (i % 2) * 0.5, (i % 3 - 1) * 0.8), q, new T.Vector3(r * 1.3, r * 0.8, r * 1.2))); } o.frustumCulled = false; at.add(o); }
  };
  GATES.mistBank = {
    kind: 'dive', easy: true, edge: 5.7, bake: false, ahead: 'Waterfall mist ahead. Pull both toggles down, then let go fast to dive under',
    build: (kit, g, at) => { fade(kit, g, at, 700); const { T, L, puff, mat, rnd } = kit, n = 24, o = new T.InstancedMesh(puff, mat(L.cloud[0], { shade: 0.45, flatShading: false }), n), m = new T.Matrix4(), q = new T.Quaternion(); for (let i = 0; i < n; i++) { const r = 1.5 + rnd() * 0.8; o.setMatrixAt(i, m.compose(new T.Vector3((i / (n - 1) - 0.5) * 48, g.edge + r * 0.8 + (i % 2) * 0.4, (i % 3 - 1) * 0.9), q, new T.Vector3(r * 1.5, r * 0.75, r * 1.2))); } o.frustumCulled = false; at.add(o); }
  };

  // Geysers. A blue dome swells, then it goes. Flying through one is a free ride up.
  add('geyser', {
    size: { h: 26, r: 2.6 }, touches: (o, me) => o.on && inside(o, me),
    bump: (o, { s, me, add, say, splash }) => { o.gone = true; s.loose = 1; s.boost = Math.max(s.boost, 13); s.bankRate -= Math.sign(o.side) * 0.5; add(25); say(Jokes.line('geyser') + ' +25', 1.8); Sound.play('geyser'); splash(me.x, me.z, 20, 5); },
    build: (kit, o, at) => {
      const { T, lump } = kit, { ball } = bits(T), spray = [[new T.CylinderGeometry(1.9, 1.1, 15, 9), 0xd9f0f2, 0, 7.5, 0]]; for (let i = 0; i < 17; i++) { const a = i * 2.4, k = i / 17; spray.push([lump(1.1 + k * 1.1, 1, 0.15), i % 3 ? 0xfafcfa : 0xbfe3ea, Math.cos(a) * (0.7 + k * 1.7), 4 + k * 17, Math.sin(a) * (0.7 + k * 1.7)]); }
      model(kit, [[new T.CylinderGeometry(4.2, 5.4, 0.9, 13), 0xd9cbb2, 0, 0.1, 0], [new T.CylinderGeometry(3.4, 3.4, 0.2, 13), 0xe58d3c, 0, 0.56, 0], [new T.CylinderGeometry(2.7, 2.7, 0.2, 13), 0x57bccb, 0, 0.64, 0]], at);
      o.dome = model(kit, [[new T.SphereGeometry(2.6, 12, 6, 0, PI * 2, 0, PI / 2), 0x4fb9d6, 0, 0, 0], ball(0.5, 0xd9f4f4, -1, 1.7, 0.9)], at); o.dome.position.y = 0.6; o.spray = model(kit, spray, at); o.spray.position.y = 0.6; fade(kit, o, at);
    },
    move: (o, t) => { const d = left(o, t), swell = ease(95, 48, d), go = clamp((48 - d) / 14, 0, 1), end = ease(-14, -40, d), k = Math.sin(go * PI / 2) * (1 - end); if (Cast.once(o, t, 'go', d < 47 && d > 0)) Sound.play('geyser'); o.dome.visible = swell > 0.02 && !go; o.dome.scale.set(1, Math.max(0.02, swell * (1 + 0.12 * Math.sin(t * 14))), 1); o.spray.visible = k > 0.02; o.spray.scale.set(0.8 + 0.2 * k, Math.max(0.02, k * (1 + 0.05 * Math.sin(t * 23))), 0.8 + 0.2 * k); o.spray.rotation.y = t * 2; o.on = k > 0.6; }
  });
  Jokes.lines('geyser', ['Free elevator!', 'Express wash!', 'Up, please!', 'Nature\'s bidet!']);

  // Arctic terns go for the highest point of anyone who comes near. Up here, that's you.
  add('terns', {
    bang: 'KRÍA!', size: { h: 6, r: 2.8 }, touches: (o, me) => Math.abs(o.d) < 60 && inside(o, me),
    bump: (o, { s, me, say, sparkle }) => { o.gone = true; s.bankRate -= Math.sign(o.side) * -1.5; s.swingRate += Math.sign(o.side) * 0.8; sparkle(me.x, me.y + 1, me.z, 0xffffff); Sound.play('tern'); say(Jokes.line('terns'), 1.9); },
    build: (kit, o, at) => {
      const { T, INK } = kit, { cone, pill, ball } = bits(T), RED = 0xd9402f, flap = s => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.35, 0, 0, 0.4, s * 1.2, 0.45, 0.2, 0, 0, -0.35, s * 1.2, 0.45, 0.2, s * 1.1, 0.45, -0.2, s * 1.2, 0.45, 0.2, s * 2.5, 0.2, -0.6, s * 1.1, 0.45, -0.2], 3)); g.computeVertexNormals(); return [g, 0xdfe6ea]; };
      const g = kit.join([pill(0.28, 0.8, 0xfbfbf8, 0, 0, 0, PI / 2), ball(0.27, INK, 0, 0.12, 0.56), cone(0.09, 0.6, RED, 0, 0, 1.05, PI / 2), cone(0.09, 1.1, 0xfbfbf8, 0.14, 0, -1.1, -PI / 2, 0.1), cone(0.09, 1.1, 0xfbfbf8, -0.14, 0, -1.1, -PI / 2, -0.1), flap(1), flap(-1)]), m = kit.toon({ vertexColors: true, side: T.DoubleSide, shade: 0.5 });
      o.flock = [0, 1, 2, 3, 4].map(() => { const b = new T.Mesh(g, m); b.scale.setScalar(1.25); at.add(b); return b; }); o.up0 = kit.course.near(o.x, o.z).y - o.base - 2.5;
    },
    // They hover high, then stoop one after another onto their side of the line
    move: (o, t) => { const d = left(o, t), k = clamp((80 - d) / 66, 0, 1), up = o.gone ? ease(0, -40, d) * 24 : ease(-4, -45, d) * 18, [ax, az] = across(o, 0, Math.max(-50, d) * 0.1); o.x = o.home.x + ax; o.z = o.home.z + az; o.base = o.home.base + o.up0 + 13 * (1 - k * k); if (Cast.once(o, t, 'cry', d < 75 && d > 0)) { Sound.play('tern'); Comic.bubble(Jokes.line('tern talk'), () => ({ x: o.x, y: o.base + 6, z: o.z }), 2.2); }
      o.flock.forEach((b, i) => { b.visible = d < 260 && d > -60; const a = i * 1.26 + t * 1.3, r = 1.2 + i % 3 * 0.8; b.position.set(Math.cos(a) * r, 2.6 + Math.sin(t * 2.2 + i * 1.9) * 1.5 + up, Math.sin(a) * r); b.scale.y = 1.25 * Math.sin(t * 13 + i * 2); b.rotation.set(k * 0.5 * (d > 0), -o.heading + Math.sin(a) * 0.5, 0); }); }
  });
  Jokes.lines('terns', ['Pecked! Tallest thing around, sorry', 'That was a warning peck', 'They wintered in Antarctica for this']);
  Jokes.lines('tern talk', ['HAT! GET THE HAT!', 'NO FLY ZONE!', 'MINE! ALL MINE!']);

  // Somebody lives here. The road was moved for them.
  add('elfRock', {
    bang: 'DING DONG!', size: { h: 17, r: 3.8 },
    build: (kit, o, at) => {
      const { T, lump, INK, TRIM, MAIN, WHITE } = kit, { box, rod, ball } = bits(T), all = new T.Group(); at.add(all); at.rotation.y = -o.heading;
      model(kit, [[lump(4, 2, 0.2, o.h / 4), (x, y, z, c) => c.set(y > 9 ? MOSS : y > 6.5 + Math.sin(x * 2) ? MOSS2 : y > 3 ? GREYS[3] : GREYS[1]), 0, 0, 0], [lump(2.4, 1, 0.2, 2.4), (x, y, z, c) => c.set(y > 3.6 ? MOSS : GREYS[0]), 2.9, 0, -1], [lump(2, 1, 0.2, 2), GREYS[1], -3, 0, 0.6],
        box(1.9, 2.9, 0.5, MAIN, 0, 9, 3.4), box(2.3, 0.4, 0.8, WHITE, 0, 10.6, 3.5), box(2.6, 0.5, 1.2, 0x8a6a52, 0, 7.3, 3.8), ball(0.16, TRIM, 0.6, 9, 3.75), box(1.1, 1.1, 0.4, 0xffdf7a, -1.9, 11.4, 2.7, 0, -0.4), box(1.1, 1.1, 0.4, 0xffdf7a, 1.9, 12.2, 2.3, 0, 0.4), box(1.2, 0.12, 0.5, INK, -1.9, 11.4, 2.75, 0, -0.4), box(0.12, 1.2, 0.5, INK, -1.9, 11.4, 2.75, 0, -0.4), rod(0.5, 3, 0x8a6a52, 1.2, 17.2, 0), rod(0.7, 0.4, INK, 1.2, 18.7, 0)], all);
      const elf = o.elf = new T.Group(); elf.position.set(0, 8, 4); all.add(elf); model(kit, [box(0.8, 1, 0.5, 0x4f8f86, 0, 0.8, 0), ball(0.5, SKIN, 0, 1.7, 0), bits(T).cone(0.55, 1.5, MAIN, 0, 2.7, 0), ball(0.12, SKIN, 0, 1.65, 0.52), box(0.7, 0.5, 0.3, WHITE, 0, 1.25, 0.35), ball(0.08, INK, -0.18, 1.85, 0.44), ball(0.08, INK, 0.18, 1.85, 0.44), bits(T).cone(0.12, 0.6, SKIN, -0.6, 1.8, 0, 0, 0, 1.2), bits(T).cone(0.12, 0.6, SKIN, 0.6, 1.8, 0, 0, 0, -1.2)], elf);
    },
    move: (o, t) => { const d = left(o, t), out = ease(75, 55, d); o.elf.scale.setScalar(Math.max(0.01, out)); o.elf.rotation.y = Cast.look(o); o.elf.position.y = 8 + Math.abs(Math.sin(t * 6)) * 0.3; talk(o, t, 'say', d < 62 && d > 10, Jokes.line('elf'), 15, 2.4); }
  });
  Jokes.lines('elf', ['They moved a ROAD for me', 'We\'re not home!', 'Tourists. In the AIR now.']);

  add('basalt', {
    bang: 'CLONK!', size: { h: 21, r: 3.6 },
    build: (kit, o, at) => { const { column } = bits(kit.T), parts = []; let i = Math.round(-o.z); for (const [x, z, k] of [[0, 0, 1], [1.7, 1, 0.86], [-1.7, 1, 0.92], [1.7, -1, 0.95], [-1.7, -1, 0.78], [0, 2, 0.7], [0, -2, 0.84], [3.4, 0, 0.55], [-3.4, 0, 0.46], [3.3, 2, 0.3], [-3.3, 2, 0.24]]) parts.push(...column(1.12, -1, o.h * (k + 0.05 * luck(i)), x, z, i++, k > 0.75)); model(kit, parts, at); }
  });

  // A ledge of basalt with a river going over it, parted in the middle like stage curtains
  GATES.waterfall = {
    kind: 'dive', deep: true, edge: 5.5, bake: false, ahead: 'Waterfall ahead. Dive under the ledge, through the water',
    build: (kit, g, at) => {
      fade(kit, g, at, 900); const { T, lump } = kit, { column } = bits(T), parts = []; let i = 3;
      for (let x = -40; x <= 40; x += 2.7) for (const z of [-2.2, 0, 2.2]) { const low = g.edge + (Math.abs(x) < 24 ? 0.1 + luck(i) * 0.9 : -26); parts.push(...column(1.62, low, g.edge + 7.4 + luck(i + 9) * 1.6 + Math.abs(x) * 0.12, x + (z ? 1.35 : 0), z, i++, true)); } model(kit, parts, at);
      const pos = [], uv = [], index = []; const curtain = (a, b, z, top) => { const n = pos.length / 3; for (const [y, v] of [[top, 0], [g.edge - 0.5, top - g.edge], [g.edge - 17, top - g.edge + 17]]) for (const x of [a, b]) { pos.push(x, y, z + (v ? 0.9 : 0)); uv.push(x, v); } index.push(n, n + 2, n + 1, n + 1, n + 2, n + 3, n + 2, n + 4, n + 3, n + 3, n + 4, n + 5); };
      curtain(-25, -9, 4.3, g.edge + 9); curtain(10, 26, 4.3, g.edge + 9); const c = new T.BufferGeometry(); c.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); c.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); c.setIndex(index); at.add(new T.Mesh(c, flow(kit)));
      const veil = new T.PlaneGeometry(20, 26, 1, 1), va = veil.attributes; for (let k = 0; k < 4; k++) va.uv.setXY(k, va.position.getX(k) + 10, 13 - va.position.getY(k)); const v = new T.Mesh(veil, flow(kit, false, true)); v.position.set(0.5, g.edge - 4.4, 4.5); at.add(v);   // a thin veil in the middle, to fly through
      model(kit, [-23, -19, -15, -11, 12, 16, 20, 24].map((x, k) => [lump(2.4 + k % 2, 1, 0.16, 0.8), k % 2 ? 0xffffff : 0xdcebee, x, g.edge - 14.4, 5.4]), at);
    }
  };

  // In the hot lagoon. There are rules here.
  add('bather', {
    bang: 'SPLOOSH!', size: { h: 5, r: 2.3 },
    build: (kit, o, at) => {
      const { T, WHITE, INK, MAIN, TRIM } = kit, { box, ball, rod, pill } = bits(T), hue = o.look ? 0xb97a50 : SKIN, all = o.all = new T.Group(); at.add(all); all.rotation.y = -o.heading; all.scale.setScalar(1.5);
      model(kit, [pill(0.62, 0.7, hue, 0, 0.4, 0), ball(0.55, hue, 0, 1.75, 0), [new T.SphereGeometry(0.58, 9, 7), SNOW, 0, 1.72, 0.07], ball(0.13, hue, 0, 1.65, 0.66), box(0.4, 0.09, 0.1, MAIN, 0, 1.42, 0.62), o.look ? rod(0.4, 0.5, WHITE, 0, 2.4, 0) : [new T.SphereGeometry(0.62, 9, 5, 0, PI * 2, 0, PI / 2), TRIM, 0, 1.85, 0], ball(0.13, 0xffffff, -0.2, 1.88, 0.56), ball(0.13, 0xffffff, 0.2, 1.88, 0.56), ball(0.07, INK, -0.2, 1.88, 0.68), ball(0.07, INK, 0.2, 1.88, 0.68),
        [new T.TorusGeometry(1.15, 0.34, 7, 16), o.look ? 0x5aa9c0 : 0xf08aa0, 0, 0.25, 0, PI / 2], rod(0.8, 0.12, 0x8a6a52, 1.9, 0.3, 0.7), rod(0.13, 0.7, TRIM, 1.8, 0.7, 0.7), rod(0.16, 0.5, WHITE, 2.2, 0.6, 0.9)], all);
      o.arm = model(kit, [rod(0.16, 1.4, hue, 0, 0.7, 0), ball(0.24, hue, 0, 1.45, 0)], all); o.arm.position.set(-0.6, 0.8, 0);
    },
    move: (o, t) => { const d = left(o, t); o.base = o.home.base + Math.sin(t * 1.3 + o.home.z) * 0.18; o.all.rotation.z = Math.sin(t * 0.9) * 0.05; o.arm.rotation.z = 0.5 + Math.sin(t * 9) * 0.4 * (d < 80 && d > 0); talk(o, t, 'say', d < 66 && d > 8, o.says, 5.4, 2.6); }
  });

  // Out of the crater, over your head and onto its own side of the line
  add('lavaBomb', {
    bang: 'TOASTY!', burns: true, far: 700, size: { h: 4, r: 2.4 }, touches: (o, me) => o.b && Math.abs(o.d) < 30 && Math.hypot(me.x - o.x, me.y - o.base - o.b.position.y, me.z - o.z) < 3.4,
    build: (kit, o, at) => {
      const { T, lump } = kit, glow = new T.MeshBasicMaterial({ vertexColors: true }); o.b = new T.Group(); at.add(o.b); model(kit, [[lump(2.1, 1, 0.22), (x, y, z, c) => c.set(Math.sin(x * 2.4 + y * 3) + Math.sin(z * 2.7) > 0.2 ? 0xff8a24 : 0x3b303f), 0, 0, 0]], o.b); o.b.children[0].children[0].material = glow;
      const tail = new T.Mesh(kit.join([[new T.ConeGeometry(1.7, 9, 8, 1, true), 0xf0591c, 0, 5.2, 0], [new T.ConeGeometry(1.1, 6, 8, 1, true), 0xffd257, 0, 3.8, 0.3]]), glow); tail.rotation.z = -0.75; o.b.add(tail);
      o.pool = new T.Mesh(kit.join([[new T.CylinderGeometry(4, 4.6, 0.3, 11), 0xf0591c, 0, 0.2, 0], [new T.CylinderGeometry(2.5, 2.5, 0.3, 11), 0xffd257, 0, 0.35, 0]]), glow); at.add(o.pool); o.high = kit.course.near(o.x, o.z).y - o.base; fade(kit, o, at);
    },
    move: (o, t) => { const d = left(o, t), up = o.high + (d - 1) * 0.95, down = up < 1; o.b.visible = d < 125 && !down; o.b.position.set(Math.max(0, up - o.high) * 0.93, Math.max(0, up), 0); o.b.children[0].rotation.set(t * 5, t * 3, 0); o.pool.visible = down && d > -120; o.pool.scale.setScalar(down ? ease(1, -4, up) * 0.9 + 0.1 : 1); if (Cast.once(o, t, 'whistle', d < 80 && d > 0)) Sound.play('lavaBomb'); }
  });

  GATES.fissure = {
    kind: 'hop', edge: -0.5, bake: false, burns: true, ahead: 'The ground is on fire. Hop over the lava',
    build: (kit, g, at) => {
      fade(kit, g, at, 900); const { T, lump, height, course } = kit, c = Math.cos(g.heading), n = Math.sin(g.heading), rim = [], hot = [], jet = [];
      for (let x = -44; x <= 44; x += 4) { const wx = g.x + c * x, wz = g.z + n * x, y = height(wx, wz), tall = g.edge - y; for (const z of [-3, 3]) rim.push([lump(2.7 + luck(x + z), 1, 0.25, 0.75), GREYS[(x + 48 + z) % 3 === 0 ? 0 : 2], x + luck(x) * 2, y, z]);
        for (const [dx, k, c, dz] of [[2, 0.62, 0xd8401a, -0.8], [0.6, 0.5, 0xff8a24, 0.5], [3, 0.42, 0xffb52e, 1.1]]) hot.push([new T.ConeGeometry(2.2, tall * (k + luck(x + dx) * 0.3), 5, 1, true), c, x + dx, y + tall * k * 0.55, dz]);
        hot.push([new T.ConeGeometry(2.6, tall * (0.72 + luck(x) * 0.2), 5, 1, true), 0xf0591c, x, y + tall * 0.4, 0], [new T.ConeGeometry(1.7, tall * (0.55 + luck(x + 3) * 0.2), 5, 1, true), 0xffb52e, x + 1, y + tall * 0.3, 0.9], [new T.ConeGeometry(1, tall * 0.4, 5, 1, true), 0xffec9a, x + 0.5, y + tall * 0.2, 1.7]); jet.push({ x: wx, y, z: wz, n: 7, up: tall * 1.02, wide: 5, size: 0.75, secs: 1.3 + luck(x) * 0.5 }); }
      model(kit, rim, at); hot.push([new T.BoxGeometry(90, 1, 4.4), 0xd8401a, 0, height(g.x, g.z), 0]); const o = new T.Mesh(kit.join(hot), new T.MeshBasicMaterial({ vertexColors: true })); at.add(o); o.onBeforeRender = () => { o.scale.y = 1 + 0.05 * Math.sin(kit.art.clock.value * 11); };
      const j = jets({ ...kit }, jet, true); const spot = new T.Group(); spot.add(j); at.parent.add(spot); fade(kit, g, spot, 700);
    }
  };

  // Things the wind took. They blow in from the far side and always end up on their own side of the line.
  const blown = (o, t) => { const d = left(o, t), way = Math.sign(o.side), k = clamp((100 - d) / 88, 0, 1), out = -way * 34 * (1 - k) + way * Math.max(0, -d) * 0.9, [x, z] = across(o, out, Math.max(-60, d) * 0.1); o.x = o.home.x + x; o.z = o.home.z + z; o.base = o.home.base + o.up0 + Math.sin(t * 2.1 + o.home.z) * 0.7 + (1 - k) * 4; return d; };
  const lift = (kit, o, h) => { o.up0 = kit.course.near(o.x, o.z).y - o.base - h; };
  add('carDoor', {
    bang: 'CLANG!', size: { h: 4.4, r: 2.1 }, touches: (o, me) => Math.abs(o.d) < 40 && inside(o, me),
    build: (kit, o, at) => { const { T, INK, WHITE } = kit, { box, rod } = bits(T), c = o.look ? 0x4aa3c8 : 0xe8e4da; o.m = new T.Group(); o.m.position.y = 2.2; at.add(o.m); model(kit, [box(3.6, 2, 0.45, c, 0, -0.7, 0), box(3.6, 0.25, 0.5, INK, 0, -1.5, 0), box(0.3, 1.8, 0.4, c, -1.6, 1.1, 0), box(0.3, 1.9, 0.4, c, 1.35, 1.1, 0, 0, 0, 0.35), box(2.6, 0.3, 0.4, c, -0.4, 2, 0), box(2.7, 1.5, 0.16, 0xa9d4de, -0.2, 1.05, 0), box(0.8, 0.22, 0.6, INK, -1.1, -0.1, 0.05), box(0.5, 0.5, 0.7, c, 1.7, 0.4, 0.5), box(1.5, 0.8, 0.5, 0xf2c94c, 0.3, -0.85, 0.02), rod(0.2, 0.5, WHITE, 0.3, -0.85, 0.1, PI / 2)], o.m); lift(kit, o, 2.2); },
    move: (o, t) => { const d = blown(o, t); o.m.rotation.set(t * 2.3, t * 3.1, t * 1.4); if (Cast.once(o, t, 'whoosh', d < 70 && d > 0)) Sound.play('wind'); }
  });
  const sheep = ({ T, INK, WHITE, MAIN }, wool = 0xfbf6ea) => { const { ball, rod, box, pill } = bits(T), knit = (x, y, z, c) => { const k = Math.floor((z + 1.6) * 3.2), n = Math.floor(Math.atan2(y, x) * 4.5 + 20); return c.set(k === 7 ? 0x3f6f8a : k === 8 && n % 2 ? WHITE : k === 8 ? 0x3f6f8a : k === 6 && n % 2 ? MAIN : 0xcdbb9d); };
    return [pill(0.98, 1.25, knit, 0, 1.7, 0, PI / 2), ball(0.8, wool, 0, 1.9, -1.4), ball(0.6, wool, 0, 2.45, 1.35), [new T.CapsuleGeometry(0.34, 0.5, 3, 7), 0x4a4450, 0, 2.3, 1.95, 1.1], ball(0.13, WHITE, -0.25, 2.55, 2.05), ball(0.13, WHITE, 0.25, 2.55, 2.05), ball(0.07, INK, -0.26, 2.55, 2.17), ball(0.07, INK, 0.26, 2.55, 2.17), box(0.6, 0.16, 0.25, 0x4a4450, -0.6, 2.5, 1.6, 0, 0, 0.3), box(0.6, 0.16, 0.25, 0x4a4450, 0.6, 2.5, 1.6, 0, 0, -0.3), ...[-0.5, 0.5].flatMap(x => [-0.8, 0.8].map(z => rod(0.15, 1.1, 0x4a4450, x, 0.5, z)))]; };
  ICE.sheep = sheep;
  add('flyingSheep', {
    bang: 'BAA!', size: { h: 4, r: 2.3 }, touches: (o, me) => Math.abs(o.d) < 40 && inside(o, me),
    bump: (o, { add, say, me, sparkle, s }) => { o.gone = true; s.bankRate -= Math.sign(o.side) * 0.7; sparkle(me.x, me.y + 1, me.z, 0xffffff); add(30); Sound.play('bleat'); say(Jokes.line('sheep bump') + ' +30', 1.8); },
    build: (kit, o, at) => { o.m = new kit.T.Group(); at.add(o.m); model(kit, sheep(kit).map(([g, c, x, y, z, ...r]) => [g, c, x, y - 1.7, z, ...r]), o.m); o.m.scale.setScalar(1.35); lift(kit, o, 0); },
    move: (o, t) => { const d = blown(o, t); o.m.rotation.set(Math.sin(t * 1.7) * 0.5, -o.heading + Math.sin(t) * 0.7, Math.sin(t * 2.3) * 0.6); talk(o, t, 'say', d < 62 && d > 8, Jokes.line('sheep talk'), 4.6, 2.4, 'bleat'); }
  });
  Jokes.lines('sheep talk', ['This is normal here', 'Is that nylon? I\'m wool.', 'Light breeze today', 'I\'ll be in Norway by lunch']);
  Jokes.lines('sheep bump', ['Soft landing!', 'You petted it. At 25 mph.', 'Wool-to-air contact']);

  // A volcano, seen from the wrong side: the hop is a gate, this is what people say about it
  add('iceVoice', { size: { h: 1, r: 1 }, dodge: false, touches: () => false, build: () => {}, move: (o, t) => { const d = left(o, t); talk(o, t, 'say', d < (o.from || 80) && d > 0, o.says, o.high || 4, 2.8, o.sound); } });

  // Flies along with you after you pick it up, sitting on the motor, until its stop
  const puffin = ({ T, INK }) => { const { ball, cone, box } = bits(T); return [[new T.IcosahedronGeometry(0.62, 1).scale(1, 1.35, 0.95), (x, y, z, c) => c.set(z > 0.22 ? 0xfbf6ea : INK), 0, 0.9, 0], ball(0.46, INK, 0, 1.9, 0), [new T.SphereGeometry(0.4, 8, 6), 0xfbf6ea, 0, 1.88, 0.13], cone(0.3, 0.75, 0xf0702c, 0, 1.82, 0.72, PI / 2), cone(0.31, 0.3, 0xf7cf52, 0, 1.82, 0.5, PI / 2), ball(0.09, INK, -0.26, 2.02, 0.42), ball(0.09, INK, 0.26, 2.02, 0.42), box(0.3, 0.1, 0.5, 0xf0702c, -0.25, 0.05, 0.2), box(0.3, 0.1, 0.5, 0xf0702c, 0.25, 0.05, 0.2)]; };
  ICE.puffin = puffin;
  add('puffin', {
    bang: 'POP!', far: 5000, size: { h: 4, r: 4 }, dodge: false, touches: (o, me) => !o.ride && Math.hypot(me.x - o.x, me.y - o.base - 1, me.z - o.z) < 5,
    bump: (o, { s, add, say }) => { if (o.ride) return; o.ride = s.time; add(50); say('Hitchhiker! +50', 1.8); Sound.play('puffin'); },
    build: (kit, o, at) => { const { T, INK } = kit, { box } = bits(T); o.m = new T.Group(); at.add(o.m); model(kit, puffin(kit), o.m); o.m.scale.setScalar(1.5); o.wings = [-1, 1].map(s => { const w = model(kit, [[new T.BoxGeometry(1.1, 0.12, 0.55), INK, s * 0.6, 0, 0]], o.m); w.position.set(s * 0.45, 1.25, 0); return w; }); o.up0 = kit.course.near(o.x, o.z).y - o.base; o.sign = model(kit, [box(0.1, 1.6, 0.1, 0x8a6a52, 0.9, 1.2, 0.4), box(1.9, 0.9, 0.1, 0xfbf6ea, 0.9, 2.3, 0.45), box(0.3, 0.5, 0.12, INK, 0.45, 2.3, 0.47), box(0.7, 0.14, 0.12, INK, 1.1, 2.4, 0.47), box(0.7, 0.14, 0.12, INK, 1.1, 2.15, 0.47)], o.m); },
    move: (o, t) => {
      const s = Cast.player(); if (!s || !o.m) return; if (!t || t < o.ride) o.ride = 0; const d = left(o, t); o.sign.visible = !o.ride;
      if (!o.ride) { o.base = o.home.base + o.up0 + 0.4 + Math.sin(t * 2) * 0.5; o.m.rotation.set(0, -o.heading, 0); o.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 30) * 0.9; }); talk(o, t, 'hi', d < 70 && d > 8, 'Going south?', 5, 2.4, 'puffin'); return; }
      const k = t - o.ride, off = ease(24, 28, k), me = Flight.pilot(s), join = ease(0, 0.6, k), x = me.x - Math.sin(s.heading) * 0.1, z = me.z + Math.cos(s.heading) * 0.1; o.x += (x + off * 30 - o.x) * join; o.z += (z - o.z) * join; o.base += (me.y + 1.55 + off * 12 - o.base) * join; o.m.scale.setScalar(1.5 - join * 0.8);
      o.m.rotation.set(0, PI - s.heading + (k > 3 && k < 6.5 ? PI : 0) + off, -s.bank * 0.7); const flap = k < 0.6 || off > 0 ? Math.sin(t * 30) * 0.9 : -1.2; o.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * flap; });
      ['Nice chair', 'My other ride is a cod boat', 'This is my stop. Takk!'].forEach((text, i) => { if (Cast.once(o, t, 'chat' + i, k > [2.5, 13, 23][i])) { Comic.bubble(text, () => ({ x: o.x, y: o.base + 2.6, z: o.z }), 2.6); Sound.play('puffin'); } }); o.m.visible = k < 30;
    }
  });

  // Sea arch: basalt columns, open in the middle, grass and puffins on top
  GATES.seaArch = {
    kind: 'dive', deep: true, edge: 5.5, bake: false, ahead: 'Sea arch ahead. Dive through it',
    build: (kit, g, at) => {
      fade(kit, g, at, 1100); const { T, join, toon, art } = kit, { column } = bits(T), parts = [], tops = []; let i = 40;
      for (let x = -46; x <= 62; x += 3.3) for (const z of [-2.8, 0, 2.8]) { const a = Math.abs(x), low = a < 21 ? g.edge + 0.2 + luck(i) * 0.7 - 9 * ease(13, 21, a) : -4, top = g.edge + 17 + 4 * Math.sin(x * 0.11 + 1) - 0.0045 * x * x * (x < 0 ? 1.5 : 0.25) + luck(i + 5) * 1.8; parts.push(...column(1.95, low, top, x + (z ? 1.65 : 0), z, i++, true)); if (z === 2.8 && i % 5 < 2) tops.push([x + 1.65, top, 3]); } model(kit, parts, at);
      model(kit, tops.flatMap(([x, y, z], k) => puffin(kit).map(([s, c, a, b, d, ...r]) => [s.clone().scale(1.3, 1.3, 1.3), typeof c === 'function' ? (px, py, pz, cc) => c(px / 1.3, py / 1.3, pz / 1.3, cc) : c, x + a * 1.3, y + b * 1.3, z + d * 1.3 - 1.5, ...r])), at);
    }
  };

  // Trolls. Sunlight turns them to stone, which in an Icelandic June is a scheduling problem.
  const trollParts = ({ T, lump, INK, WHITE }, stone) => {
    const { box, ball, cone, pill } = bits(T), hue = stone ? 0x73718a : 0x7fa38a, dark = stone ? 0x5b596f : 0x5f8272, hair = stone ? 0x86a052 : 0x3f5a4a, cloth = stone ? 0x67657c : 0x9a5a48, tooth = stone ? 0xa9a7b8 : 0xf4ecd2, two = (x, y, z, c) => c.set(Math.sin(x * 1.1 + z) + Math.sin(y * 1.4) > 0.9 ? dark : hue);
    return [[lump(6.6, 2, 0.14, 1.05), two, 0, 10.5, 0], [lump(5.4, 2, 0.12, 0.7), cloth, 0, 5.4, 0.2], [lump(4.4, 2, 0.13, 0.95), two, 0, 18.5, 2.4], pill(2.1, 5, dark, -3.2, 1.2, 0), pill(2.1, 5, dark, 3.2, 1.2, 0),
      [lump(1.7, 1, 0.15, 1), hue, 0, 17.8, 7.4], box(5.2, 0.9, 1.6, dark, 0, 20.4, 5.4), pill(0.6, 3.4, INK, 0, 15.7, 5.6, 0, 0, PI / 2), cone(0.5, 1.5, tooth, -1.4, 16.5, 6.1), cone(0.5, 1.7, tooth, 1.5, 16.6, 6.1), cone(1.4, 4.4, hue, -5, 19.4, 2, 0, 0, 1.25), cone(1.4, 4.4, hue, 5, 19.4, 2, 0, 0, -1.25), ...[-3, -1.5, 0, 1.5, 3].map((x, i) => cone(1.3, 4 + i % 2, hair, x, 23, 1.4 - Math.abs(x) * 0.3, -0.3, 0, -x * 0.12))];
  };
  const trollEyes = (kit, to, y = 19.1, z = 6, wide = 1.9) => [-1, 1].map(s => { const { ball } = bits(kit.T), e = new kit.T.Group(); e.position.set(s * wide, y, z); to.add(e); model(kit, [ball(0.95, 0xfbf6da, 0, 0, 0), ball(0.45, kit.INK, 0, 0, 0.72)], e); return e; });
  add('trollStack', {
    bang: 'CRUNCH!', far: 700, size: { h: 20, r: 4.2 },
    build: (kit, o, at) => { const { T, lump, L, mat } = kit, { column } = bits(T), parts = trollParts(kit, true).map(([g, c, x, y, z, ...r]) => [g.clone().scale(0.72, 0.8, 0.72), typeof c === 'function' ? (a, b, d, k) => c(a / 0.72, b / 0.8, d / 0.72, k) : c, x * 0.72, y * 0.8, z * 0.72, ...r]); at.rotation.y = -o.heading; let i = Math.round(-o.z); for (let k = 0; k < 9; k++) { const a = k * 0.7 + 0.3; parts.push(...column(1.2, -4, 2 + luck(i) * 4, Math.cos(a) * 4.1, Math.sin(a) * 3.8 - 0.6, i++, k % 2)); } model(kit, parts, at); o.eyes = trollEyes(kit, at, 15.3, 4.4, 1.35);
      const foam = new T.Mesh(new T.CylinderGeometry(5.8, 6.3, 0.16, 16), mat(L.water[2], { shade: 0.2 })); foam.position.y = 0.05; at.add(foam); },
    // Only the eyes still work
    move: (o, t) => { const d = left(o, t), a = d < 150 ? Cast.look(o) : 0, blink = Math.sin(t * 0.9 + o.home.z) > 0.985 ? 0.1 : 1; for (const e of o.eyes) { e.rotation.y = a; e.scale.y = blink; } talk(o, t, 'say', d < 58 && d > 8, o.says, 21, 2.6, 'troll'); }
  });
  add('trolls', {
    far: 1000, size: { h: 30, r: 1 }, dodge: false, touches: (o, me) => { const [x, z] = across(o, 37); return Math.abs(o.d) < 40 && me.y < 26 && Math.hypot(me.x - o.x - x, me.z - o.z - z) < 7; }, bang: 'CRUNCH!',
    build: (kit, o, at) => {
      const { T, lump, WHITE, INK, MAIN, TRIM } = kit, { box, rod, pill, ball } = bits(T); at.rotation.y = -o.heading;
      o.team = [[37, 0, -0.9], [-86, -3, 0.9]].map(([x, z, turn]) => { const g = new T.Group(); g.position.set(x, -2.5, z); g.rotation.y = turn; at.add(g); const arms = (hue, d) => [[lump(1.7, 1, 0.1, 2.4), hue, -4.6 * d, 12, 4, -1.1, 0, 0], [lump(1.7, 1, 0.1, 2.4), hue, 4.6 * d, 12, 4, -1.1, 0, 0], ball(1.7, hue, -3.2, 11, 8), ball(1.7, hue, 3.2, 11, 8)]; g.scale.setScalar(1.12); return { g, live: model(kit, [...trollParts(kit), ...arms(0x7fa38a, 1)], g), rock: model(kit, [...trollParts(kit, true), ...arms(0x73718a, 1)], g), eyes: trollEyes(kit, g), turn }; });
      // The ship they were stealing
      const hull = new T.CylinderGeometry(5, 3, 26, 9, 1); hull.rotateZ(PI / 2); hull.scale(1, 1.05, 1); const wood = 0x8a6a52, sail = (x, y, w, h) => [0, 1, 2, 3].flatMap(i => [0, PI].map(turn => { const g = new T.PlaneGeometry(w, h / 4, 4, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, (turn ? -1 : 1) * 1.6 * (1 - (p.getX(k) / w * 2) ** 2)); g.computeVertexNormals(); return [g, i % 2 ? WHITE : MAIN, x, y + (i - 1.5) * h / 4, 0.4, 0, turn, 0]; }));
      o.ship = model(kit, [[hull, (x, y, z, c) => c.set(y > 2.4 ? TRIM : y > 1.4 ? WHITE : wood), 0, 3, 0], box(27, 0.8, 7, 0xb99a76, 0, 7.4, 0), box(5, 3.4, 7, wood, -10.5, 9, 0), [new T.ConeGeometry(4.6, 9, 9).rotateZ(-PI / 2), wood, 17, 3.6, 0], rod(0.3, 9, wood, 20, 8.6, 0, 0, 0, -1.1), ...[-8, 0.5, 9].flatMap((x, i) => [rod(0.4, 24 + (i === 1) * 4, wood, x, 18, 0), rod(0.22, 9.5, wood, x, 24, 0.4, 0, 0, PI / 2), ...sail(x, 20.4, 9, 6.6), ...(i === 1 ? sail(x, 28, 6.4, 4.6) : [])]), box(2.6, 1.3, 0.1, INK, 2, 32.6, 0)], at); o.ship.position.set(-54, -1, -2); fade(kit, o, at, 1100);
    },
    move: (o, t) => {
      const d = left(o, t), [a, b] = o.team, stone = d < 74, tug = stone ? 0 : Math.sin(t * 2.4) * 0.07; for (const k of o.team) { k.live.visible = !stone; k.rock.visible = stone; k.g.rotation.set(stone ? 0.05 : 0.05 + tug, k.turn, 0); for (const e of k.eyes) { e.scale.setScalar(stone ? 1.25 : 1); e.rotation.y = stone ? Cast.look(o) - k.turn : 0; } } o.ship.rotation.z = Math.sin(t * 0.8) * 0.02; o.ship.position.x = -54 + tug * 6;
      const say = (k, text, secs = 2.7) => { const [x, z] = across(o, k.g.position.x * (k === b ? 0.55 : 0.8)); Comic.bubble(text, () => ({ x: o.x + x, y: 31, z: o.z + z }), secs); Sound.play('troll'); };
      if (Cast.once(o, t, 'one', d < 205 && d > 90)) say(b, 'Pull! Before the sun comes up!'); if (Cast.once(o, t, 'two', d < 160 && d > 80)) say(a, 'It\'s June. It never went DOWN.');
      if (Cast.once(o, t, 'crack', stone && d > -5)) { Sound.play('crack'); const [x, z] = across(o, 30); Comic.burst('CRACK!', { x: o.x + x, y: 24, z: o.z + z }); } if (Cast.once(o, t, 'oh', d < 60 && d > -10)) say(a, '...oh.', 2);
    }
  });
  GATES.trollRope = {
    kind: 'hop', edge: -0.5, bake: false, ahead: 'Two trolls, one rope. Hop over it',
    build: (kit, g, at) => { fade(kit, g, at, 1000); const { T, MAIN, WHITE, TRIM } = kit, { rod, box } = bits(T), parts = [rod(0.42, 66, 0xd9b679, -3, g.edge - 0.3, 0, 0, 0, PI / 2)]; for (let i = -9; i <= 8; i++) parts.push([new T.TorusGeometry(0.5, 0.16, 5, 9), 0xa9814f, i * 3.6, g.edge - 0.3, 0, 0, PI / 2 - 0.4, 0]); for (let i = -4; i <= 4; i++) parts.push(box(1.5, 1.3, 0.14, [MAIN, WHITE, TRIM][(i + 6) % 3], i * 5.6, g.edge - 1.3, 0)); model(kit, parts, at); }
  };

  for (const [id, list] of Object.entries({
    elfRock: [['Nobody was home', 'They\'re elves. They\'re never home. Follow the diamonds around the rock.'], ['Trespassing', 'The road went around this rock. So do the diamonds.'], ['The elves have a lawyer', 'He is four inches tall and very good. Follow the diamonds around the rock.']],
    basalt: [['Column inches', 'Nature\'s Lego, stepped on. Follow the diamonds around the pillar.'], ['Hexagons: undefeated', 'Follow the diamonds around the pillar.']],
    waterfall: [['Cold shower', 'Pull both toggles early, then let go fast to dive under the ledge.'], ['Rinse, don\'t repeat', 'Pull both early, then let go fast. The dive comes from letting go.'], ['You found the ledge', 'It was behind the wet part. Pull both early, then let go fast.']],
    bather: [['You did not shower first', 'That was the only rule. Follow the diamonds around the swimmers.'], ['Pool closed', 'By you. Follow the diamonds around the swimmers.']],
    lavaBomb: [['Well done', 'As in, cooked. Follow the diamonds. The rocks land on the other side.'], ['Volcano: 1, nylon: 0', 'Watch where the rocks fall and stay on the diamonds.'], ['Hot rock, cold feet', 'Follow the diamonds. The rocks always land on the other side.']],
    fissure: [['The floor was lava', 'You knew this game as a child. Pull both toggles about a second before it.'], ['Hot dog', 'Mustard? Pull both toggles about a second before the lava to hop over it.'], ['Lightly smoked', 'Pull both toggles about a second before the lava to hop over it.']],
    carDoor: [['Not covered by insurance', 'It never is. Follow the diamonds. The doors blow to the other side.'], ['Door dash', 'Follow the diamonds around anything the wind has borrowed.'], ['Someone left a door open', 'Follow the diamonds. The doors blow to the other side.']],
    seaArch: [['Arch enemy', 'Pull both toggles early, then let go fast to dive through it.'], ['The puffins saw everything', 'Pull both early, then let go fast to dive through the arch.'], ['A plane fit through this once', 'So can you. Pull both early, then let go fast.']],
    trollStack: [['Between a rock and a hard face', 'Follow the diamonds around the trolls.'], ['He couldn\'t move', 'You could. Follow the diamonds around the trolls.'], ['Took one on the nose', 'It was a big nose. Follow the diamonds around the trolls.']],
    trolls: [['Hugged a troll', 'Stony reception. Stay near the middle of the rope.'], ['Stone cold', 'Stay near the middle of the rope, then hop.']],
    trollRope: [['Clotheslined', 'Pull both toggles about a second before the rope to hop over it.'], ['Tug of war: you lost', 'Pull both toggles about a second before the rope to hop over it.']]
  })) Jokes.crashes(id, list);
  for (const [gate, list] of Object.entries({ waterfall: ['Rinsed!', 'Behind the ears, too', 'Nice dive!'], fissure: ['Shoes: warm', 'The floor was lava!', 'Nice hop!'], seaArch: ['Threaded it!', 'The puffins clapped', 'Nice dive!'], trollRope: ['They didn\'t even blink', 'Rock solid hop!'], steamVents: ['Steamed, not fried', 'Boing!'], mistBank: ['Glasses: fogged', 'Free facial', 'Nice dive!'] })) Jokes.lines('clear ' + gate, list);

  Jokes.lines('quiet iceland', ['It\'s midnight. Your sunglasses are on.', 'Three trees in this country. You\'ll find one.', 'The rain is horizontal. So is the sheep.', 'You waited nine days for this wind', 'The hot dog budget is gone', 'That waterfall has no name. There are too many.', 'Sunset is in August. Take your time.', 'Your tent left this morning. Heading east.', 'The horses have better hair than you', 'Even the moss is judging your line', 'No trees to land in. No trees to blame.', 'The wind here has a loyalty program']);
  Jokes.lines('geyser', ['Hot water\'s included!', 'You ordered lift?', 'Now with minerals!']); Jokes.lines('terns', ['Your helmet has been reviewed', 'Bird: 1. Hat: 0.', 'They do this to everyone']); Jokes.lines('tern talk', ['WHO INVITED THE LAWNMOWER?', 'GET THE SHINY ONE!', 'THIS IS A NEST!']);
  Jokes.lines('elf', ['Do you have a permit?', 'My roof! My moss!', 'Not the chimney again']); Jokes.lines('sheep talk', ['I left the gate open', 'Don\'t tell the farmer', 'You should see the cows']); Jokes.lines('sheep bump', ['It says you smell of fuel', 'Baa-rely a bump!']);

  // Through the falls: water everywhere
  News.on('clear', ({ gate }) => { const s = Cast.player(), w = globalThis.sendIt?.world; if (gate?.type !== 'waterfall' || !s || !w) return; for (let i = 0; i < 6; i++) w.sparkle(s.x + (i - 2.5) * 0.8, s.y + 1 + i % 3, s.z, 0xe9fbff); Sound.play('sploosh'); });
  let ready = false; News.on('menu', () => {
    if (ready || typeof Sound === 'undefined') return; ready = true;
    Sound.add('geyser', (n, t) => { [0, 0.09, 0.17].forEach((d, i) => n.tone(t + d, [[0, 240 + i * 60], [0.09, 520 + i * 90]], { vol: 0.2 })); n.hiss(t + 0.2, 1.7, 1000, 3200, { vol: 0.45, q: 0.7, attack: 0.08 }); });
    Sound.add('tern', (n, t) => [0, 0.2, 0.4].forEach((d, i) => n.voice(t + d, [[0, 1500], [0.04, 2100], [i === 2 ? 0.28 : 0.12, 1450]], [[2300, 0.8, 4], [3400, 1, 4], [5000, 0.4]], { vol: 0.28, breath: 0.5, rough: [55, 0.7], attack: 0.01 })));
    Sound.add('lavaBomb', (n, t) => { n.tone(t, [[0, 1250], [1.5, 320]], { vol: 0.11 }); n.knock(t + 1.5, 250, 0.7); n.hiss(t + 1.5, 0.9, 1100, 380, { vol: 0.55, q: 0.7 }); });
    Sound.add('puffin', (n, t) => [[0, 0.42], [0.46, 0.2], [0.7, 0.2]].forEach(([d, l]) => n.voice(t + d, [[0, 125], [l * 0.4, 175], [l, 118]], [[[430, 680, 480], 1, 4], [[1000, 1250, 1000], 0.7], [2400, 0.35]], { vol: 0.9, breath: 0.15, rough: [29, 0.5], attack: 0.04 })));
    Sound.add('troll', (n, t) => n.voice(t, [[0, 78], [0.25, 128], [0.8, 68]], [[[360, 640, 380], 1, 3], [[850, 1150, 850], 0.8, 4], [2300, 0.4]], { vol: 1, breath: 0.35, rough: [18, 0.6], attack: 0.06 }));
    Sound.add('crack', (n, t) => { [0, 0.07, 0.16].forEach((d, i) => n.knock(t + d, 700 - i * 160, 0.55)); n.hiss(t + 0.16, 0.6, 1400, 420, { vol: 0.35 }); });
  });
}
