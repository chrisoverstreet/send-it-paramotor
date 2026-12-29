// What lives in the sand dunes: flamethrowers, a freight train, spitting camels, vultures, runaway carpets, a jumping buggy,
// ruins and a very large worm. See README.md for what each part does.
{
  const right = o => [Math.cos(o.heading), Math.sin(o.heading)];
  // Moves something across the route: side is meters right of where it was placed
  const slide = (o, side, along = 0) => { const [c, n] = right(o); o.x = o.home.x + c * side + n * along; o.z = o.home.z + n * side - c * along; };
  const between = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // A soft hit: rocks the pilot to one side. dir: 1 is right
  const shove = (s, dir, much, lift = 0) => { s.bankRate += dir * much; s.boost += lift; if (lift) s.loose = 1; };
  const awayFrom = (o, me, s) => Math.sign((me.x - o.x) * Math.cos(s.heading) + (me.z - o.z) * Math.sin(s.heading)) || 1;
  const pipe = (T, r, l, n = 8, r2 = r) => new T.CylinderGeometry(r2, r, l, n), slab = (T, x, y, z) => new T.BoxGeometry(x, y, z), ball = (T, r, a = 10, b = 7) => new T.SphereGeometry(r, a, b);
  // A group of its own, painted and inked as one model, for parts that move apart from the rest
  const piece = (kit, at, parts, x = 0, y = 0, z = 0) => { const g = new kit.T.Group(); g.position.set(x, y, z); at.add(g); g.add(new kit.T.Mesh(kit.join(parts), kit.toon({ vertexColors: true, flatShading: true }))); kit.bake(g); return g; };

  // Sounds, bubbles and timing, for when those parts of the game are loaded
  const play = (name, o) => globalThis.Sound?.play(name, o), cue = (o, time, secs, name) => globalThis.Cast ? Cast.cue(o, time, secs, name) : -1, once = (o, time, name, when) => !!globalThis.Cast && Cast.once(o, time, name, when);
  const bubble = (key, at, secs) => { const text = globalThis.Jokes?.line(key); if (text) globalThis.Comic?.bubble(text, at, secs); }, burst = (text, at, o) => globalThis.Comic?.burst(text, at, o), close = (o, far = 80) => { const d = globalThis.Cast ? Cast.ahead(o) : 1e9; return d > -10 && d < far; };
  const above = (o, up) => () => ({ x: o.x, y: o.base + up, z: o.z });

  // Hidden until it's near enough to matter. wide: how far it reaches or roams, in meters
  const nearby = (kit, at, far, wide) => { at.boundingSphere = new kit.T.Sphere(at.position.clone(), wide); kit.art.show?.(at, -1e9, far); };

  // Fire: one shape, 1 meter tall, whose bands of color follow the way it faces, so it reads as drawn flames from any side
  const fires = new WeakMap();
  const fire = kit => {
    if (fires.has(kit.art)) return fires.get(kit.art);
    const { T, art, INK } = kit, dark = new T.Color(); dark.setRGB((INK >> 16 & 255) / 255, (INK >> 8 & 255) / 255, (INK & 255) / 255);
    const shape = new T.LatheGeometry([[0.05, 0], [0.13, 0.08], [0.2, 0.25], [0.22, 0.42], [0.17, 0.62], [0.09, 0.82], [0, 1]].map(p => new T.Vector2(...p)), 12);
    const material = new T.ShaderMaterial({
      fog: true, side: T.DoubleSide, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), clock: art.clock },
      vertexShader: `uniform float clock;varying vec3 n;varying vec3 e;varying float up;
        #include <fog_pars_vertex>
        void main(){vec3 p=position;up=p.y;float id=modelMatrix[3].x*.7+modelMatrix[3].z*.3,a=atan(p.x,p.z);
        p.xz*=1.+.22*sin(clock*17.+p.y*9.+id)*p.y;p.x+=sin(clock*13.-p.y*6.+id)*.11*p.y;p.z+=cos(clock*11.-p.y*5.+id)*.11*p.y;
        p.y*=1.+.16*sin(a*3.+clock*9.+id)*p.y;p.xz*=smoothstep(4.,11.,-(modelViewMatrix*vec4(0.,.5,0.,1.)).z);   // thins out in front of the camera, which follows a burning pilot straight through
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;e=-mvPosition.xyz;gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
        }`,
      fragmentShader: `varying vec3 n;varying vec3 e;varying float up;
        #include <fog_pars_fragment>
        void main(){float f=abs(dot(normalize(n),normalize(e)))+.18-up*.42;
        vec3 c=f<.16?vec3(${dark.toArray().map(x => (x * 0.6 + 0.2).toFixed(3))}):f<.42?vec3(.91,.27,.16):f<.68?vec3(1.,.56,.14):f<.86?vec3(1.,.82,.25):vec3(1.,.97,.78);gl_FragColor=vec4(c,1.);
        #include <fog_fragment>
        }`
    });
    const made = { shape, material }; fires.set(kit.art, made); return made;
  };
  const flame = (kit, at, x, y, z, long, wide) => { const { shape, material } = fire(kit), o = new kit.T.Mesh(shape, material); o.position.set(x, y, z); o.scale.set(wide, long, wide); at.add(o); return o; };

  // A drum that throws a pillar of fire, then takes a breath. A little pilot flame grows just before each burst.
  OBSTACLES.flamethrower = {
    burns: true,
    size: { h: 16, r: 1.6 }, bake: false, bang: 'SIZZLE!', crash: ['Medium rare', 'The flamethrower was on for a reason. Nobody remembers the reason.'],
    build: (kit, o, at) => {
      const { T, INK, MAIN, WHITE, TRIM, POST } = kit;
      piece(kit, at, [[pipe(T, 1.3, 2.2, 12), MAIN, 0, 1, 0], [pipe(T, 1.36, 0.25, 12), INK, 0, 0.4, 0], [pipe(T, 1.36, 0.25, 12), INK, 0, 1.6, 0], [pipe(T, 0.75, 1, 10, 0.5), POST, 0, 2.6, 0], [pipe(T, 0.62, 0.3, 10), INK, 0, 3.1, 0],
        [pipe(T, 0.55, 1.7, 10), WHITE, 2, 0.8, 0.3], [ball(T, 0.55), WHITE, 2, 1.65, 0.3], [pipe(T, 0.12, 1.6, 6), INK, 1.4, 2.2, 0.15, 0, 0, 1.2],
        ...[0, 1, 2, 3].map(i => [slab(T, 0.5, 0.5, 0.1), i % 2 ? TRIM : INK, Math.sin(i * 1.571) * 1.3, 1, Math.cos(i * 1.571) * 1.3, 0, i * 1.571, 0.785])]);
      o.jets = [flame(kit, at, 0, 3, 0, 1, 1), flame(kit, at, 0.5, 3, 0.35, 1, 1), flame(kit, at, -0.5, 3, -0.3, 1, 1)];
    },
    move: (o, time) => {
      const EVERY = 3.4, t = (time + (o.beat || 0)) % EVERY, on = between(0.75, 1, t) * (1 - between(2.9, 3.25, t)), ready = between(0, 0.7, t) * (1 - between(3, 3.3, t));
      const turn = Math.floor((time + (o.beat || 0)) / EVERY); if (o.jets && t > 0.75 && t < 1 && o.heard !== turn && close(o)) { o.heard = turn; play('jet'); }
      o.h = 3 + 14 * on; if (o.jets) o.jets.forEach((j, i) => { const k = i ? 0.62 : 1; j.scale.set((1.6 + 7 * on) * k, Math.max(0.01, (0.6 * ready + 1 + 14 * on) * k), (1.6 + 7 * on) * k); });
    }
  };

  // Flames across the way at wing height, from a pair of scrap metal dragons
  GATES.fireArch = {
    burns: true,
    kind: 'dive', edge: 5.6, bake: false, ahead: 'Flamethrowers ahead. Dive under the fire', crash: ['Well done', 'As in the steak. Pull both toggles early, then let go fast to dive under the flames.'],
    build: (kit, g, at) => {
      const { T, INK, MAIN, TRIM, POST, WHITE, height } = kit, y = g.edge + 1.6, parts = [];
      for (const d of [-1, 1]) {
        const x = d * 17, low = Math.min(g.y - 9, height(g.x + Math.cos(g.heading) * x, g.z + Math.sin(g.heading) * x)) - 1, tall = y - low;
        parts.push([pipe(T, 1.5, tall, 8, 0.9), POST, x, low + tall / 2, 0], [pipe(T, 1.7, 0.5, 8, 1.6), INK, x, low + tall * 0.35, 0], [pipe(T, 1.4, 0.5, 8, 1.3), INK, x, low + tall * 0.7, 0],
          [slab(T, 5, 2.6, 2.6), MAIN, x - d * 0.4, y + 0.6, 0], [slab(T, 3.4, 1, 2), MAIN, x - d * 4, y + 1.1, 0], [slab(T, 3, 0.7, 1.8), INK, x - d * 3.6, y - 0.6, 0, 0, 0, d * 0.2], [pipe(T, 0.5, 1.4, 8), POST, x - d * 5, y + 0.1, 0, 0, 0, Math.PI / 2]);
        for (const z of [-1, 1]) parts.push([ball(T, 0.62), WHITE, x - d * 1.8, y + 1.9, z * 1], [ball(T, 0.3), INK, x - d * 2.2, y + 1.95, z * 1.35], [new T.ConeGeometry(0.5, 2.6, 6), TRIM, x + d * 1.4, y + 2.8, z * 0.9, 0, 0, -d * 0.6]);
        for (let i = 0; i < 4; i++) parts.push([new T.ConeGeometry(0.24, 0.7, 5), WHITE, x - d * (3 + i * 0.8), y + 0.3, 1.05, Math.PI, 0, 0], [new T.ConeGeometry(0.6, 1.4, 4), TRIM, x + d * 1.6, low + tall * (0.3 + i * 0.17), 0, 0, 0, -d * 1.4]);
      }
      piece(kit, at, parts);
      for (const d of [-1, 1]) for (const [z, long, wide, up] of [[0, 17, 8, 0.5], [0.9, 13, 6, 1.4], [-0.8, 12, 6, 1.8]]) flame(kit, at, d * 11.6, y + up, z, long, wide).rotation.z = d * Math.PI / 2;
    }
  };

  // A row of burners to jump
  GATES.fireLine = {
    burns: true,
    kind: 'hop', edge: -0.6, bake: false, ahead: 'Wall of fire ahead. Hop over it', crash: ['Extra crispy', 'Pull both toggles about a second before the flames to hop over them.'],
    build: (kit, g, at) => {
      const { T, INK, MAIN, WHITE, POST, height } = kit, parts = [];
      for (let i = -9; i <= 9; i++) {
        const x = i * 3.2, low = height(g.x + Math.cos(g.heading) * x, g.z + Math.sin(g.heading) * x), y = Math.max(low + 1, g.y - 8.2);
        parts.push([pipe(T, 0.5, 1.5, 8, 0.75), i % 2 ? MAIN : WHITE, x, y - 0.4, 0], [pipe(T, 0.85, 0.3, 8), INK, x, y + 0.4, 0]); if (i % 3 === 0) parts.push([pipe(T, 0.3, y - low + 2, 6), POST, x, (y + low) / 2 - 1, 0]);
        if (y < g.edge) flame(kit, at, x, y + 0.3, 0, g.edge - y + 0.5 - (i & 1) * 0.8, 8);
      }
      parts.push([pipe(T, 0.3, 60, 8), POST, 0, g.y - 9, 0, 0, 0, Math.PI / 2]); piece(kit, at, parts);
    }
  };

  // The freight train. It never ends. It comes out of one dune and goes into another.
  GATES.train = {
    kind: 'hop', edge: -0.8, bake: false, ahead: 'Train ahead. Hop over it', crash: ['Express delivery', 'You are now in Tulsa. Pull both toggles a second before the train to hop over it.'],
    build: (kit, g, at) => {
      const { T, INK, MAIN, WHITE, TRIM, POST, L, art, height } = kit, deck = g.edge - 5.4, PITCH = 13, REACH = 9, still = [[slab(T, 230, 0.7, 4), L.bark, 0, deck - 0.4, 0], [slab(T, 230, 0.25, 0.25), POST, 0, deck + 0.05, 1.2]];
      for (let x = -108; x <= 108; x += 9) { const low = height(g.x + Math.cos(g.heading) * x, g.z + Math.sin(g.heading) * x) - 1, tall = deck - low; if (tall > 1) for (const z of [-1, 1]) still.push([slab(T, 0.6, tall, 0.6), L.bark, x, low + tall / 2, z * 2.2, -z * 0.12, 0, 0]); if (tall > 1) still.push([slab(T, 11, 0.4, 0.35), L.bark, x + 4.5, deck - 3, 2.3, 0, 0, 0.5]); }
      piece(kit, at, still);
      const run = new T.Group(), parts = [], sides = [MAIN, WHITE, L.props[4] ?? 0x3f8f92]; at.add(run); run.position.y = deck;
      for (let i = -REACH; i <= REACH; i++) {
        const x = i * PITCH, k = ((i % 3) + 3) % 3, c = sides[k];
        parts.push([slab(T, 12, 0.6, 3.2), INK, x, 1, 0], [slab(T, 11.4, 4.1, 3), c, x, 3.3, 0], [slab(T, 1.6, 0.5, 0.6), INK, x + PITCH / 2, 1, 0]);
        for (const w of [-4.4, -3, 3, 4.4]) parts.push([pipe(T, 0.62, 0.3, 10), POST, x + w, 0.6, 1.5, Math.PI / 2, 0, 0]);
        for (const r of [-5.4, 5.4]) parts.push([slab(T, 0.3, 4.1, 0.15), INK, x + r, 3.3, 1.55]);
      }
      piece(kit, run, parts);
      // Shipping labels, one picture for all three
      const c = document.createElement('canvas'); c.width = 512; c.height = 384; const p = c.getContext('2d'); p.textAlign = 'center'; p.textBaseline = 'middle';
      ['SPARE PROPS', '2-STROKE OIL', 'EXTRA SAND'].forEach((text, i) => { p.fillStyle = '#' + (sides[i]).toString(16).padStart(6, '0'); p.fillRect(0, i * 128, 512, 128); p.fillStyle = i === 1 ? kit.INK_CSS : '#fff6e2'; p.font = '64px "Bowlby One", Impact, sans-serif'; p.fillText(text, 256, i * 128 + 68, 480); });
      const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; const labels = kit.toon({ map, dots: 0 });
      for (let k = 0; k < 3; k++) {
        const plane = new T.PlaneGeometry(9.6, 2.4), uv = plane.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, 1 - (k + 1 - uv.getY(i)) / 3); const list = []; for (let i = -REACH; i <= REACH; i++) if (((i % 3) + 3) % 3 === k) list.push(i);
        const o = new T.InstancedMesh(plane, labels, list.length), m = new T.Matrix4(); list.forEach((i, n) => o.setMatrixAt(n, m.makeTranslation(i * PITCH, 3.3, 1.56))); o.frustumCulled = false; run.add(o);
        if (!k) o.onBeforeRender = () => { run.position.x = art.clock.value * 7 % (PITCH * 3) - PITCH * 1.5; };
      }
    }
  };

  // Camel. It has seen you, and it has an opinion.
  const camel = (kit, at, cool) => {
    const { T, INK, WHITE, MAIN, TRIM } = kit, FUR = 0xc98f58, DARK = 0x9a6540, cap = (r, l) => new T.CapsuleGeometry(r, l, 3, 8), parts = [
      [cap(0.85, 1.7), FUR, 0, 2.5, 0, 0, 0, Math.PI / 2], [ball(T, 0.72), FUR, 0.55, 3.35, 0], [ball(T, 0.66), FUR, -0.7, 3.3, 0], [slab(T, 0.6, 0.3, 1.75), MAIN, -0.08, 3.12, 0], [slab(T, 0.7, 1, 1.86), TRIM, -0.08, 2.5, 0], [pipe(T, 0.07, 1.1, 5), DARK, -1.75, 2.3, 0, 0, 0, -0.25]];
    for (const x of [-1.05, 1.05]) for (const z of [-0.42, 0.42]) parts.push([pipe(T, 0.17, 1.9, 6, 0.24), FUR, x, 1, z], [ball(T, 0.24, 7, 5), DARK, x, 0.35, z], [pipe(T, 0.28, 0.2, 7), DARK, x + 0.06, 0.05, z]);
    piece(kit, at, parts);
    return piece(kit, at, [[cap(0.33, 1.3), FUR, 0.55, 0.55, 0, 0, 0, -0.75], [cap(0.36, 0.7), FUR, 1.35, 1.55, 0, 0, 0, Math.PI / 2 - 0.12], [ball(T, 0.34, 8, 6), DARK, 1.92, 1.44, 0], [slab(T, 0.3, 0.09, 0.5), INK, 2.1, 1.36, 0], [ball(T, 0.32, 8, 5), DARK, 0.95, 1.95, 0],
      ...[-1, 1].flatMap(z => [[new T.ConeGeometry(0.13, 0.4, 5), FUR, 0.85, 2.05, z * 0.3, z * 0.5, 0, 0], cool ? [slab(T, 0.36, 0.26, 0.12), INK, 1.45, 1.78, z * 0.34] : [ball(T, 0.15, 7, 5), WHITE, 1.45, 1.8, z * 0.3]]), ...(cool ? [[slab(T, 0.12, 0.1, 0.75), INK, 1.55, 1.85, 0]] : [])], 1.2, 2.7, 0);
  };
  OBSTACLES.camel = {
    size: { h: 4.5, r: 1.8 }, dodge: false, bake: false,
    build: (kit, o, at) => {
      at.rotation.y = -o.heading + (o.side > 0 ? Math.PI : 0) + (o.side > 0 ? -0.35 : 0.35); at.scale.setScalar(1.5); o.head = camel(kit, at, true); o.root = at;
      const { T } = kit; o.gob = piece(kit, at.parent, [[ball(T, 0.42, 8, 6), 0xa6d24a], [ball(T, 0.26, 7, 5), 0xc9e87a, 0.5, 0.15, 0], [ball(T, 0.18, 6, 5), 0xa6d24a, 0.9, 0.25, 0.1]]); o.gob.scale.setScalar(2); o.floor = kit.course.near(o.x, o.z).y;
    },
    move: (o, time) => {
      const EVERY = 2.7, t = (time + (o.beat || 0)) % EVERY, wind = between(0, 0.55, t) * (1 - between(0.55, 0.68, t)); if (!o.head) return;
      o.head.rotation.z = wind * 0.7 - between(0.55, 0.68, t) * (1 - between(0.9, 1.4, t)) * 0.35;
      const u = (t - 0.62) / 1.35, d = -Math.sign(o.side), across = Math.abs(o.side) + 9, [c, n] = right(o), go = 4 + u * across; o.live = u > 0 && u < 1; o.gob.visible = o.live;
      if (once(o, time, 'say', cue(o, time, 4.2) >= 0)) bubble('camel', above(o, 8.5)); const turn = Math.floor((time + (o.beat || 0)) / EVERY); if (o.live && o.heard !== turn && close(o, 60)) { o.heard = turn; play('ptooey'); }
      const from = o.home.base + 6, peak = Math.max(2, o.floor + 1.2 - from), y = from + peak * (1 - (u * 2.1 - 1) ** 2) + 0.4; o.spit = [o.home.x + c * d * go, y, o.home.z + n * d * go]; o.gob.position.set(...o.spit); o.gob.rotation.y = -o.heading + (d > 0 ? Math.PI : 0);
    },
    touches: (o, me) => o.live && Math.hypot(me.x - o.spit[0], me.y - o.spit[1], me.z - o.spit[2]) < 1.7,
    bump: (o, { s, say, splash, sparkle, tell, me }) => { o.gone = true; o.gob.visible = false; sparkle(me.x, me.y + 0.5, me.z, 0xdff0b8); shove(s, -Math.sign(o.side), 1); say('Spat on by a camel', 2); burst('SPLAT!', { x: me.x, y: me.y + 1.5, z: me.z }, { color: '#a6d24a' }); play('ptooey', { hit: true }); tell('bump', { type: 'camel' }); }
  };
  OBSTACLES.camel.model = camel;

  // Vultures, waiting for you to run out of fuel
  OBSTACLES.vulture = {
    size: { h: 1.6, r: 1.3 }, dodge: false, bake: false,
    build: (kit, o, at) => {
      const { T, INK, WHITE } = kit, FEATHER = 0x5a3f56, PINK = 0xe8907c, v = new T.Group(); at.add(v); v.scale.setScalar(1.35);
      piece(kit, v, [[ball(T, 0.62, 10, 7), FEATHER, 0, 0, 0], [ball(T, 0.42, 8, 6), FEATHER, 0, -0.05, 0.6], [slab(T, 0.8, 0.1, 0.9), INK, 0, 0, 1.15, 0.15, 0, 0], [new T.TorusGeometry(0.3, 0.15, 6, 10), WHITE, 0, 0.18, -0.5, 0.5, 0, 0], [pipe(T, 0.12, 0.7, 6), PINK, 0, 0.35, -0.75, -0.9, 0, 0], [ball(T, 0.25, 8, 6), PINK, 0, 0.6, -1.02], [new T.ConeGeometry(0.12, 0.45, 6), 0xf2b632, 0, 0.5, -1.35, -1.9, 0, 0],
        ...[-1, 1].flatMap(d => [[ball(T, 0.09, 6, 4), WHITE, d * 0.15, 0.7, -1.18], [ball(T, 0.045, 5, 4), INK, d * 0.16, 0.7, -1.27]])]);
      o.wings = [-1, 1].map(d => piece(kit, v, [[slab(T, 1.5, 0.1, 0.95), FEATHER, d * 0.75, 0, 0], [slab(T, 1.3, 0.09, 0.75), INK, d * 1.95, 0.06, 0.08, 0, d * -0.12, 0], ...[0, 1, 2].map(i => [slab(T, 0.7, 0.07, 0.16), INK, d * 2.8, 0.1, -0.14 + i * 0.25, 0, d * (0.3 - i * 0.3), 0])], d * 0.4, 0.15, 0)); o.body = v;
    },
    move: (o, time) => {
      const wide = o.wide || 9, a = time * (o.pace || 0.9) + (o.beat || 0), way = Math.sign(o.pace || 1); slide(o, Math.cos(a) * wide, Math.sin(a) * wide); o.base = o.home.base + Math.sin(a * 1.7) * 0.8;
      if (o.wings && o.talks !== false && once(o, time, 'say', cue(o, time, 3.4) >= 0)) bubble('vulture', above(o, 2.6));
      if (o.wings) { const flap = Math.sin(time * 6 + (o.beat || 0)) * 0.4 * (0.4 + 0.6 * Math.max(0, Math.sin(time * 0.8))) + 0.15; o.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * flap; }); o.body.rotation.set(0, -o.heading + (way > 0 ? a : a + Math.PI), 0); o.body.rotation.z = way * 0.3; }
    },
    bump: (o, { s, me, say, sparkle, tell }) => { o.gone = true; for (let i = 0; i < 3; i++) sparkle(me.x, me.y + i * 0.4, me.z, 0x5a3f56); shove(s, awayFrom(o, me, s), 1.3); say('Vulture strike! He was early', 2); burst('SQUAWK!', above(o, 2)); play('squawk'); tell('bump', { type: 'vulture' }); }
  };

  // A carpet that got away from the market, with a cat on it. Fly into it for a free ride.
  OBSTACLES.carpet = {
    size: { h: 2.4, r: 3 }, line: -1.4, dodge: false, bake: false,
    build: (kit, o, at) => {
      const { T, INK, WHITE, MAIN, TRIM } = kit, base = o.look ? 0x3f8f92 : 0xb8456a, wavy = (w, h, d) => { const g = new T.BoxGeometry(w, h, d, 12, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sin(p.getX(i) * 1.25) * 0.24); return g; };
      at.rotation.y = -o.heading; o.rug = piece(kit, at, [[wavy(6, 0.16, 3.4), TRIM, 0, 0, 0], [wavy(5.4, 0.2, 2.8), base, 0, 0.02, 0], [wavy(4.4, 0.24, 1.7), WHITE, 0, 0.03, 0], [wavy(3.9, 0.28, 1.2), MAIN, 0, 0.04, 0],
        ...[-1, 1].flatMap(d => [-1.4, -0.7, 0, 0.7, 1.4].map(z => [slab(T, 0.6, 0.08, 0.16), WHITE, d * 3.25, -d * 0.14, z])), [slab(T, 0.05, 0.7, 0.05), INK, 2.3, -0.5, 1.75], [slab(T, 0.9, 0.6, 0.06), WHITE, 2.3, -1, 1.78],
        // The cat, asleep in sunglasses
        [ball(T, 0.62), 0xf0a04a, 0, 0.75, 0], [ball(T, 0.44), 0xf0a04a, 0.75, 1, 0.25], ...[-0.17, 0.2].map(x => [new T.ConeGeometry(0.15, 0.32, 4), 0xf0a04a, 0.78 + x, 1.47, 0.2]), [slab(T, 0.74, 0.2, 0.12), INK, 0.77, 1.08, 0.66], [pipe(T, 0.1, 1.1, 5), 0xd98434, -0.85, 0.7, 0.2, 0, 0, 0.9]], 0, 0, 0); o.rug.scale.setScalar(1.15);
    },
    move: (o, time) => { const a = time * 0.75 + (o.beat || 0); slide(o, Math.sin(a) * (o.wide || 10), Math.sin(a * 1.7) * 3); if (!o.rug) return; o.rug.rotation.set(Math.sin(time * 2.1) * 0.12, Math.cos(a) * 0.35, Math.cos(a) * -0.22 + Math.sin(time * 3.2) * 0.05); o.rug.position.y = Math.sin(time * 1.9) * 0.3; const c = cue(o, time, 2.6); if (once(o, time, 'whirl', c >= 0)) play('whirl'); if (once(o, time, 'say', c >= 0)) bubble('carpet', above(o, 3.2), 2.6); },
    bump: (o, { s, me, say, sparkle, tell, add }) => { o.gone = true; for (let i = 0; i < 4; i++) sparkle(me.x, me.y + i * 0.5, me.z, 0xf3cf9a); shove(s, awayFrom(o, me, s), 1.4, 7); add(15); say('Carpet ride! +15', 2); burst('WHEEE!', { x: me.x, y: me.y + 2, z: me.z }); play('hop'); tell('bump', { type: 'carpet' }); }
  };

  // A dune buggy that uses the route as a landing strip. Or a launch strip. It isn't clear
  const buggy = (kit, at) => {
    const { T, INK, WHITE, MAIN, TRIM, POST } = kit, bar = (l, x, y, z, rx, ry, rz) => [pipe(T, 0.08, l, 5), WHITE, x, y, z, rx, ry, rz], parts = [[slab(T, 3.4, 0.5, 1.5), MAIN, 0, 0.8, 0], [slab(T, 1.2, 0.4, 1.3), MAIN, 1.5, 1.1, 0, 0, 0, -0.2], [slab(T, 1, 0.8, 1.2), POST, -1.4, 1.35, 0], [slab(T, 0.4, 0.9, 1), INK, -0.6, 1.4, 0], [new T.CapsuleGeometry(0.27, 0.4, 3, 8), 0x2f8f94, -0.25, 1.5, 0], [ball(T, 0.32), TRIM, -0.2, 2.1, 0], [slab(T, 0.2, 0.18, 0.5), INK, 0.06, 2.12, 0], [slab(T, 0.05, 1.2, 0.05), INK, -1.8, 2.4, 0.5], [slab(T, 0.7, 0.4, 0.04), TRIM, -2.15, 2.9, 0.5]];
    for (const z of [-0.65, 0.65]) parts.push(bar(1.6, 0.55, 1.75, z, 0, 0, 0.45), bar(1.5, -0.95, 1.8, z, 0, 0, -0.1), bar(1.3, -0.35, 2.52, z, 0, 0, Math.PI / 2)); parts.push(bar(1.3, 0.25, 2.5, 0, Math.PI / 2, 0, 0), bar(1.3, -1e9, 2.5, 0, Math.PI / 2, 0, 0));
    piece(kit, at, parts); return [-1.25, 1.35].map(x => piece(kit, at, [-1, 1].flatMap(z => [[pipe(T, 0.62, 0.5, 10), INK, 0, 0, z * 1.05, Math.PI / 2, 0, 0], [pipe(T, 0.28, 0.54, 6), TRIM, 0, 0, z * 1.05, Math.PI / 2, 0, 0]]), x, 0.6, 0));
  };
  OBSTACLES.buggy = {
    size: { h: 3.4, r: 2.6 }, dodge: false, bang: 'HONK!', bake: false, crash: ['Right of way', 'The buggy had it. The buggy always has it.'],
    build: (kit, o, at) => { at.scale.setScalar(1.35); o.wheels = buggy(kit, at); const way = o.way || 1, ground = d => kit.surface(o.x + Math.cos(o.heading) * d * way, o.z + Math.sin(o.heading) * d * way); at.rotation.order = 'YXZ'; at.rotation.y = -o.heading + (way > 0 ? 0 : Math.PI); o.path = d => ground(d); o.ramp = [ground(-22), ground(24)]; o.apex = kit.course.near(o.x, o.z).y + 10; },   // sails over a wing that is flying level, just
    move: (o, time, at) => {
      if (!o.path) return; const EVERY = 5.2, t = (time + (o.beat || 0)) % EVERY, d = -62 + t / EVERY * 130, way = o.way || 1; slide(o, d * way); let y, tip;
      if (d < -22 || d > 24) { y = o.path(d); tip = Math.atan2(o.path(d + 2) - o.path(d - 2), 4); }
      else { const u = (d + 22) / 46, [a, b] = o.ramp, h = Math.max(2, o.apex - (a + b) / 2); y = a + (b - a) * u + h * 4 * u * (1 - u); tip = (0.5 - u) * 1.1; }
      if (once(o, time, 'rev', cue(o, time, 4) >= 0)) play('engine'); if (once(o, time, 'yell', d > -10 && d < 15 && close(o, 75))) burst('YEEHAW!', above(o, 5), { size: 1.2 });
      o.base = y; at.rotation.z = tip; const k = between(0, 6, d + 62) * (1 - between(62, 68, d)); at.scale.setScalar(1.35 * Math.max(0.01, k)); for (const w of o.wheels) w.rotation.z = -time * 14;
    }
  };
  OBSTACLES.buggy.model = buggy;

  // Ruins. Something great stood here. It also hit a dune.
  const stone = (kit, dark = 0) => (x, y, z, c) => c.set(kit.L.land[5]).multiplyScalar(1 - dark + 0.1 * Math.sin(y * 2.1 + x));
  OBSTACLES.column = {
    size: { h: 17, r: 1.9 }, crash: ['Ancient history', 'That column stood for three thousand years. Then you came along.'],
    build: (kit, o, at) => {
      const { T, join, toon, rnd } = kit, parts = [[slab(T, 4.6, 1.4, 4.6), stone(kit, 0.1), 0, 0.2, 0, 0, 0.1, 0]], n = 5, tall = (o.h - 1.5) / n;
      for (let i = 0; i < n; i++) parts.push([pipe(T, 1.75 - i * 0.07, tall - 0.12, 10, 1.7 - i * 0.07), i % 2 ? stone(kit) : stone(kit, 0.08), (rnd() - 0.5) * 0.4, 0.9 + tall * (i + 0.5), (rnd() - 0.5) * 0.4, 0, rnd() * 3, 0]);
      parts.push(o.broken ? [pipe(T, 1.4, 2, 7, 0.7), stone(kit), 0.3, o.h - 0.4, 0, 0, 0, 0.35] : [slab(T, 4.4, 1.2, 4.4), kit.MAIN, 0, o.h - 0.2, 0], [slab(T, 3.6, 1.6, 2), stone(kit, 0.15), 4, 0.2, 2, 0.3, 0.6, 0.2]);
      at.add(new T.Mesh(join(parts), toon({ vertexColors: true, flatShading: true })));
    }
  };
  OBSTACLES.colossus = {
    size: { h: 21, r: 5.6 }, crash: ['Look on my works', 'Ye mighty, and steer.'],
    build: (kit, o, at) => {
      const { T, join, toon, INK, MAIN, TRIM, WHITE, POST } = kit, s = stone(kit), d = stone(kit, 0.14), box = (x, y, z) => slab(T, x, y, z); at.rotation.set(0.06, -o.heading + (o.side > 0 ? 0.35 : -0.35), o.side > 0 ? 0.1 : -0.1);
      at.add(new T.Mesh(join([[box(8, 11, 7.4), s, 0, 6.5, 0], [box(6, 3, 6.4), d, 0, 1.4, 0.4], [new T.SphereGeometry(5.3, 14, 8, 0, 6.3, 0, 1.6), MAIN, 0, 11.6, 0], [box(1.3, 2.4, 11), TRIM, 0, 15.4, 0], [box(10.9, 1, 10.5), INK, 0, 11.6, 0],   // a helmet, because safety
        [box(1.7, 3.4, 1.9), s, 0, 7.6, 4.4], [box(3.8, 0.8, 0.8), d, 0, 4.3, 3.8, 0, 0, 0.09], [box(3.4, 0.6, 0.7), s, 0, 3.4, 3.9], [box(8.4, 2.4, 1), INK, 0, 9.6, 3.6], ...[-1, 1].flatMap(k => [[box(3.2, 1.8, 0.6), 0x8fd0cc, k * 2, 9.6, 4.1], [box(0.6, 1.2, 0.2), WHITE, k * 2 - 0.8, 9.8, 4.45, 0, 0, -0.4], [pipe(T, 2.1, 1.6, 12), POST, k * 4.8, 8.6, 0, 0, 0, Math.PI / 2], [pipe(T, 1.4, 1.8, 12), TRIM, k * 5, 8.6, 0, 0, 0, Math.PI / 2]]),
        [pipe(T, 0.22, 5, 6), INK, 3.2, 5.6, 3.6, 0.6, 0, 0.9], [ball(T, 0.6), INK, 1.4, 4.4, 5]]), toon({ vertexColors: true, flatShading: true })));
    }
  };
  OBSTACLES.colossus.move = (o, time) => { if (once(o, time, 'say', cue(o, time, 3.4) >= 0)) bubble('colossus', above(o, 20)); };
  // Nothing to see. It waits beside the route and gives something big its sound: does is one of the keys in CUES
  const CUES = {
    train: [6, () => play('train')], flames: [2.6, () => play('jet', { big: true })], storm: [3, () => play('storm')], mirage: [0.4, () => globalThis.sendIt?.quip?.('So much for free fuel', 2.4)],
    worm: [8.5, o => { play('worm'); burst('RUMBLE!', { x: o.x, y: o.base + 12, z: o.z }, { size: 1.3, secs: 1.4, color: '#b5637a' }); }]
  };
  OBSTACLES.duneCue = { size: { h: 0, r: 0 }, dodge: false, bake: false, build: () => {}, touches: () => false, move: (o, time) => { const c = CUES[o.does]; if (once(o, time, 'did', cue(o, time, c[0]) >= 0)) c[1](o); } };

  // Layered desert rock
  OBSTACLES.spire = {
    size: { h: 24, r: 3.6 }, crash: ['Between a rock', 'And a slightly harder rock. Follow the diamonds around it.'],
    build: (kit, o, at) => {
      const { T, join, toon, L, rnd } = kit, parts = []; let y = -1, i = 0;
      while (y < o.h) { const h = 1.6 + rnd() * 2.4, k = y / o.h, r = o.r * (1.05 - 0.55 * k + (i % 3 === 1 ? 0.12 : 0) + (k > 0.8 ? 0.35 : 0)); parts.push([pipe(T, r, h, 8, r * (0.9 + rnd() * 0.12)), [L.land[5], L.land[2], L.bark][i % 3], (rnd() - 0.5) * 0.7, y + h / 2, (rnd() - 0.5) * 0.7, 0, rnd() * 3, 0]); y += h - 0.05; i++; }
      at.add(new T.Mesh(join(parts), toon({ vertexColors: true, flatShading: true })));
    }
  };

  // The great arch. One fat leg, one thin one, and a hole in the middle with your name on it. Only the rock itself counts as a
  // hit, for the pilot or the wing. The hole, a separate thing in the same place, pays for flying through.
  const rib = t => { const a = t * Math.PI, thick = 3.1 + 3.4 * between(0.55, 1, t) + 1.2 * between(0.3, 0, t); return [Math.cos(a) * 20 + 1.6 * Math.sin(t * 9), Math.sin(a) ** 0.85 * 30 + 0.7 * Math.sin(t * 13) * Math.sin(a), thick]; };
  const RIBS = Array.from({ length: 33 }, (_, i) => rib(i / 32));
  const inside = (o, me, s, near) => {   // how far each part of the pilot and wing is from the rock, measured flat against the arch
    const [c, n] = right(o), dx = me.x - o.x, dz = me.z - o.z, along = dx * n - dz * c; if (Math.abs(along) > near) return null;
    const out = [[0, 0, 0.6]], w = Flight.wingRadius(s.wing), b = Math.cos(s.bank), k = Math.sin(s.bank); for (const a of [-0.85, -0.45, 0, 0.45, 0.85]) { const x = Math.sin(a) * w, y = Math.cos(a) * w - w + Flight.LIFT; out.push([x * b + y * k, y * b - x * k, 0.1]); }
    const side = dx * c + dz * n, up = me.y - o.base; return { side, up, gap: Math.min(...out.flatMap(([x, y, r]) => RIBS.map(([X, Y, thick]) => Math.hypot(side + x - X, up + y - Y) - thick * 0.86 - r))) };
  };
  OBSTACLES.arch = {
    size: { h: 33, r: 25 }, dodge: false, bang: 'CRUNCH!',
    touches: (o, me, s) => (inside(o, me, s, 2.6)?.gap ?? 1) < 0,
    build: (kit, o, at) => {
      const { T, L, INK, height } = kit, AROUND = 9, shades = [0xf0d3a8, 0xe2b48c, 0xf6e2bd, 0xd9a27e, 0xecc79c, 0xcf9478].map(c => new T.Color(c)), p = [], index = [], n = 26; at.rotation.y = -o.heading;
      for (let i = 0; i <= n; i++) {
        const t = i / n, [x, y, thick] = rib(t), [ax, ay] = rib(Math.max(0, t - 0.01)), [bx, by] = rib(Math.min(1, t + 0.01)), l = Math.hypot(bx - ax, by - ay), ux = -(by - ay) / l, uy = (bx - ax) / l, foot = i === 0 || i === n ? -7 : 0;
        for (let j = 0; j < AROUND; j++) { const a = j / AROUND * Math.PI * 2, k = thick * (1 + 0.1 * Math.sin(i * 2.3 + j * 4.1) + 0.07 * Math.sin(i * 5.1 - j * 2.7)) * (foot ? 1.35 : 1); p.push(x + ux * Math.cos(a) * k, y + uy * Math.cos(a) * k + foot, Math.sin(a) * k * 1.15); if (i) { const q = (i - 1) * AROUND + j, e = (i - 1) * AROUND + (j + 1) % AROUND; index.push(q, e, q + AROUND, e, e + AROUND, q + AROUND); } }
      }
      const rock = new T.BufferGeometry(); rock.setAttribute('position', new T.Float32BufferAttribute(p, 3)); rock.setIndex(index); const flat = rock.toNonIndexed(); flat.computeVertexNormals();
      // Layers of old desert floor, a little tilted. Six corners make one face, and share a color.
      let i = 0, tone; const at3 = flat.attributes.position, layers = (x, y, z, c) => { if (i % 6 === 0) { const k = (at3.getY(i) + at3.getY(i + 1) + at3.getY(i + 2) + at3.getY(i + 4)) / 4 + at3.getX(i) * 0.07; tone = shades[((Math.floor(k / 2.2) % 6) + 6) % 6]; } i++; return c.copy(tone); };
      const parts = [[flat, layers]]; for (const [x, z, size] of [[-25, 6, 3.2], [-19, -7, 2.2], [27, -4, 2.6], [22, 7, 1.7], [-31, -2, 1.8]]) { const [c, m] = right(o); parts.push([kit.lump(size, 1, 0.22, 0.8), 0xe2b48c, x, height(o.x + c * x - m * z, o.z + m * x + c * z) - o.base + size * 0.3, z]); }
      // A picnic on top. Nobody knows how they got up there
      parts.push([slab(T, 3, 0.12, 2.2), kit.MAIN, 0.6, 33.6, 0], [slab(T, 0.8, 0.6, 0.6), kit.TRIM, 1.4, 33.9, 0.3], [pipe(T, 0.07, 3.4, 5), kit.WHITE, -0.6, 35.2, 0], [new T.ConeGeometry(2, 0.9, 8), kit.TRIM, -0.6, 37, 0]);
      at.add(new T.Mesh(kit.join(parts), kit.toon({ vertexColors: true, flatShading: true })));
    }
  };
  OBSTACLES.archHole = {
    size: { h: 0, r: 0 }, dodge: false, bake: false, build: () => {},
    move: (o, time) => { if (once(o, time, 'say', cue(o, time, 4) >= 0)) bubble('arch', { x: o.x, y: o.base + 39, z: o.z }, 3); },
    touches: (o, me, s) => { const i = inside(o, me, s, 0.8); return !!i && i.gap > 0 && Math.abs(i.side) < 17 && i.up < 28; },
    bump: (o, { me, s, say, add, sparkle, tell }) => { o.gone = true; const thread = Math.abs(s.bank) > 0.6; add(thread ? 100 : 50); say(thread ? 'Sideways through the arch! +100' : 'Through the arch! +50', 1.8); for (let i = 0; i < 4; i++) sparkle(me.x, me.y + 2 + i, me.z, 0xffe03a); play('ring'); tell('bump', { type: 'arch' }); }
  };

  // The worm. It leaps out of the sand as you come near and arches over the route, and there's a lot of it.
  GATES.worm = {
    kind: 'dive', deep: true, edge: 5.6, bake: false, ahead: 'That is a very big worm. Dive under it', crash: ['Worm food', 'He says you taste like two-stroke. Dive under him: pull both toggles early, then let go fast.'],
    build: (kit, g, at) => {
      const { T, INK, WHITE, L, art, join, toon, height } = kit, N = 30, WIDE = 29, FAT = 2.7, floor = Math.min(g.y - 9, height(g.x, g.z)), H = g.edge + FAT + 0.4 - floor, HIDE = 0xb5637a, BELLY = 0xe7a58f;
      const seg = join([[new T.SphereGeometry(FAT, 14, 8).scale(0.62, 1, 1), (x, y, z, c) => c.set(y < -FAT * 0.35 ? BELLY : HIDE), 0, 0, 0], [new T.TorusGeometry(FAT * 0.93, 0.26, 5, 14).rotateY(Math.PI / 2), 0x8c4763, 0.9, 0, 0]]);
      const body = new T.InstancedMesh(seg, toon({ vertexColors: true }), N), inked = art.twin(at.add(body) && body, seg, art.outline(0.0042, { most: 0.3 })); body.frustumCulled = inked.frustumCulled = false; body.castShadow = true;
      const teeth = []; for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + r * 0.26, q = FAT * (0.86 - r * 0.28); teeth.push([new T.ConeGeometry(0.26, 1.2, 5).rotateZ(-1.35), WHITE, 1.9 - r * 0.7, Math.cos(a) * q, Math.sin(a) * q, a, 0, 0]); }
      const head = piece(kit, at, [[pipe(T, FAT * 1.12, 3, 14, FAT * 0.95).rotateZ(Math.PI / 2), HIDE, 0.3, 0, 0], [new T.CircleGeometry(FAT, 14).rotateY(Math.PI / 2), 0x4a1f3c, 1.84, 0, 0], ...teeth, ...[-1, 1].flatMap(k => [[ball(T, 0.75), WHITE, 0.2, FAT * 0.95, k * 1.1], [ball(T, 0.34), INK, 0.75, FAT * 1.05, k * 1.2]])]);
      // Sand thrown up where it comes out and goes back in
      const dust = [-1, 1].map(d => { const low = height(g.x + Math.cos(g.heading) * d * WIDE, g.z + Math.sin(g.heading) * d * WIDE), parts = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = 3.6 + (i % 3) * 0.8; parts.push([new T.IcosahedronGeometry(1.3 + (i % 4) * 0.45, 1), L.land[i % 2 ? 3 : 0], Math.cos(a) * r, 0.3, Math.sin(a) * r]); } return piece(kit, at, parts, d * WIDE, low, 0); });
      const m = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), one = new T.Vector3(), Z = new T.Vector3(0, 0, 1), spot = a => [WIDE * Math.cos(a), floor - 3 + (H + 3) * Math.sin(a) ** 0.8, Math.atan2((H + 3) * Math.cos(a), -WIDE * Math.sin(a))];
      body.onBeforeRender = (_, __, cam) => {
        if (!cam.isPerspectiveCamera) return;
        const far = Math.hypot(cam.position.x - g.x, cam.position.z - g.z), out = between(205, 130, far) * 3.5, t = art.clock.value, flow = t * 0.22 % (Math.PI / (N - 1));
        for (let i = 0; i < N; i++) { const a = i / (N - 1) * Math.PI + flow, k = a < out - 0.05 && a < Math.PI ? 1 + 0.06 * Math.sin(t * 5 + i) : 0, [x, y, turn] = spot(Math.min(a, Math.PI)); body.setMatrixAt(i, m.compose(v.set(x, y, Math.sin(t * 1.6 + i * 0.35) * 0.5), q.setFromAxisAngle(Z, turn), one.set(k, k, k))); }
        body.instanceMatrix.needsUpdate = true; const a = Math.min(out, Math.PI), [x, y, turn] = spot(a); head.position.set(x, y - Math.max(0, out - Math.PI) * 20, 0); head.rotation.z = turn; head.scale.setScalar(out > 0.02 && out < 3.45 ? 1 : 0.001);
        dust.forEach((o, i) => { const k = between(0, 0.3, out - (i ? 0 : 2.9)) * (1 + 0.12 * Math.sin(t * 9 + i * 2)); o.scale.set(k || 0.001, (k || 0.001) * (1.2 + 0.4 * Math.sin(t * 7 + i)), k || 0.001); });
      };
    }
  };

  const reach = { flamethrower: [650, 6], camel: [450, 25], vulture: [450, 12], carpet: [450, 30], buggy: [500, 70], arch: [900, 40], column: [650, 20], colossus: [700, 20], spire: [700, 28] }, across = { fireArch: [600, 25], fireLine: [600, 32], train: [750, 110], worm: [450, 32] };
  for (const [list, all] of [[OBSTACLES, reach], [GATES, across]]) for (const id in all) { const { build } = list[id]; list[id].far = all[id][0]; list[id].build = (kit, o, at) => { build(kit, o, at); nearby(kit, at, ...all[id]); }; }

  globalThis.Jokes?.lines('carpet', ['This seat is taken', 'No refunds', 'Have you seen a market?', 'It said "hand wash only"', 'I don\'t drive. It drives.', 'Do you mind? Napping.', 'Two stops, then home']);

  // Sounds of the desert, made the first time a flight starts
  let ready = false;
  News.on('start', () => {
    if (ready || !globalThis.Sound) return; ready = true;
    Sound.add('jet', (n, t, { big } = {}) => { const v = big ? 0.42 : 0.22; n.hiss(t, big ? 1.9 : 1.4, 380, 850, { vol: v, q: 0.6, attack: 0.06 }); n.hiss(t, big ? 1.7 : 1.2, 110, 190, { vol: v, attack: 0.04 }); });
    Sound.add('ptooey', (n, t, { hit } = {}) => { if (hit) { n.hiss(t, 0.16, 2400, 700, { vol: 0.45 }); n.tone(t, [[0, 620], [0.14, 260]], { type: 'triangle', vol: 0.2 }); return; } n.voice(t, [[0, 120], [0.14, 175], [0.42, 105]], [[[420, 620, 450], 1, 4], [[1000, 1300, 1000], 0.7], [2400, 0.35]], { vol: 0.9, breath: 0.4, rough: [24, 0.8], attack: 0.04 }); n.hiss(t + 0.44, 0.09, 3600, 1500, { vol: 0.45, attack: 0.002 }); });
    Sound.add('squawk', (n, t) => [0, 0.2, 0.36].forEach((d, i) => n.voice(t + d, [[0, 520 - i * 40], [0.05, 700 - i * 60], [0.17, 420]], [[1300, 1, 4], [2300, 0.8], [3600, 0.4]], { vol: 0.49, breath: 0.5, rough: [58, 0.7], attack: 0.01 })));
    Sound.add('whirl', (n, t) => { n.hiss(t, 2.2, 350, 1300, { vol: 0.24, q: 3, attack: 0.8 }); n.tone(t, [[0, 260], [1, 520], [2.1, 300]], { vol: 0.05, wobble: [6, 40], attack: 0.6 }); });
    Sound.add('train', (n, t) => { [0, 0.55].forEach((d, i) => [311, 370, 466].forEach(f => n.tone(t + d, [[0, f * 0.97], [0.06, f], [i ? 1.3 : 0.4, f * 0.985]], { type: 'sawtooth', vol: 0.065, low: 1500, attack: 0.04 }))); for (let i = 0; i < 9; i++) for (const d of [0, 0.11]) n.hiss(t + 1.7 + i * 0.42 + d, 0.07, 480, 240, { vol: 0.32, q: 2 }); });
    Sound.add('worm', (n, t) => { n.hiss(t, 2.8, 260, 620, { vol: 0.6, q: 0.7, attack: 1.2 }); n.hiss(t + 0.8, 1.8, 900, 1800, { vol: 0.2, q: 0.6, attack: 0.8 }); });
    Sound.add('storm', (n, t) => { n.hiss(t, 7, 260, 520, { vol: 0.26, q: 1.5, attack: 2.5 }); n.hiss(t + 5, 9, 480, 330, { vol: 0.24, q: 2, attack: 3 }); n.hiss(t + 12, 9, 330, 600, { vol: 0.22, q: 2, attack: 3 }); });
  });
  News.on('crash', ({ why }) => { const s = { flamethrower: 'jet', fireArch: 'jet', fireLine: 'jet', train: 'horn', worm: 'worm', buggy: 'engine' }[why]; if (s) play(s, { big: true }); });
}
// More ways to go out, and what the locals say. Each line ends with a real tip.
if (globalThis.Jokes) {
  Jokes.crashes('flamethrower', [['Medium rare', 'Flamethrowers take a breath between bursts. Follow the diamonds around them.'], ['Eyebrows: gone', 'They were nice ones. Follow the diamonds around the fire.'], ['Pre-heated', 'The sign did say fire area. Follow the diamonds around it.']]);
  Jokes.crashes('fireArch', [['Well done', 'As in the steak. Pull both toggles early, then let go fast to dive under the flames.'], ['Dragon breath', 'Theirs, not yours. Pull both early, then let go fast to dive under it.'], ['Your wing is now a candle', 'Pull both early, then let go fast. The dive comes from letting go.']]);
  Jokes.crashes('fireLine', [['Extra crispy', 'Pull both toggles about a second before the flames to hop over them.'], ['Hot feet', 'You were so close to the finish. Pull both about a second before the fire.'], ['Marshmallow technique', 'Too low, too long. Pull both about a second before the flames.']]);
  Jokes.crashes('train', [['Express delivery', 'You are now in Tulsa. Pull both toggles a second before the train to hop over it.'], ['Ironic', 'That was the car full of spare props. Pull both a second before the train.'], ['Mind the gap', 'There wasn\'t one. Pull both about a second before the train to hop over it.']]);
  Jokes.crashes('worm', [['Worm food', 'He says you taste like two-stroke. Pull both early, then let go fast to dive under him.'], ['You fed the worm', 'There was a sign. Pull both early, then let go fast to dive under him.'], ['He just wanted a hug', 'A big one. Pull both early, then let go fast to dive under him.']]);
  Jokes.crashes('spire', [['Between a rock', 'And a slightly harder rock. Follow the diamonds around it.'], ['Geology lesson', 'Layer four is where you hit it. Follow the diamonds around it.']]);
  Jokes.crashes('arch', [['The hole was the good part', 'Aim for the middle and stay level through the arch.'], ['Took ten million years to make', 'You added a dent. Aim for the middle of the arch.'], ['Rock formation, meet pilot formation', 'Give your wing tips room. Aim for the middle of the arch.']]);
  Jokes.lines('arch', ['Pass the mustard', 'Duck!', 'Is that a leaf blower?', 'We came up here for the quiet']);
  Jokes.crashes('column', [['Ancient history', 'It stood for three thousand years. Then you came along. Follow the diamonds around it.'], ['You break it, you bought it', 'Follow the diamonds. They\'re easier to see than the ruins.']]);
  Jokes.crashes('colossus', [['Look on my works', 'Ye mighty, and steer. Follow the diamonds around him.'], ['He was wearing a helmet', 'So were you. Good. Follow the diamonds around him.'], ['Head to head', 'His is bigger. Follow the diamonds around him.']]);
  Jokes.crashes('buggy', [['Right of way', 'The buggy had it. Stay level and it sails right over you.'], ['Hood ornament', 'Don\'t hop near the buggy. Stay level and it clears you.']]);
  Jokes.lines('camel', ['You call that flying?', 'I can smell the two-stroke', 'Hold still.', 'My aim is excellent', 'No outside drinks']);
  Jokes.lines('vulture', ['Fuel low? No rush.', 'You look tired', 'I\'ve got all day', 'Don\'t mind me', 'Is that a two-stroke? Good, good.']);
  Jokes.lines('colossus', ['Nice helmet.', 'I hit a dune in 1200 BC', 'Tell no one', 'Is it still windy?']);
}
