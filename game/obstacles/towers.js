// Limestone towers: the rock itself (KARST: tower shapes, the cave and its lagoon, and what's solid), and everyone you meet on the
// way: balloons, tubers, bats, a cliff jumper, boats, a dragon boat, and a monkey who rides along. See README.md for the parts.
globalThis.KARST = (() => {
  const { smooth } = Course, abs = Math.abs, sin = Math.sin, PI = Math.PI, dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647, N = v => v.toFixed(4);
  const tone = (T, h) => { const c = new T.Color(h); return `vec3(${N(c.r)},${N(c.g)},${N(c.b)})`; };
  // One material for all the rock. Corner colors aren't colors here: red says how overgrown, green how far into the light, blue a tint.
  let made = null;
  const stone = kit => made?.art === kit.art ? made.material : (made = { art: kit.art, material: kit.toon({ vertexColors: true, flatShading: true, side: kit.T.DoubleSide, extra: (() => { const t = h => tone(kit.T, h); return `vec3 code=diffuseColor.rgb;float run=(spot.x*.8+spot.z)*.03,wide=texture2D(noise,vec2(run,spot.y*.0035)).b*.6+texture2D(noise,vec2(run*.31+.4,spot.y*.002)).g*.4,fine=texture2D(noise,vec2(spot.x+spot.z,spot.y)*.03).r;
    vec3 rock=mix(${t(0xe6e0c8)},${t(0xcfcfb8)},step(.5,fine+code.b*.3-.15));rock=mix(rock,${t(0xdcae74)},step(.575,texture2D(noise,vec2(run*1.7+.2,spot.y*.004)).r));rock=mix(rock,${t(0x8d9a94)},step(.55,wide));rock=mix(rock,${t(0x5d6f70)},step(.63,wide));rock*=1.-.13*step(.9,fract(spot.y*.13+fine*1.4));
    float bush=texture2D(noise,vec2(spot.x-spot.z*.6,spot.y+spot.z*.5)*.035).g;vec3 green=mix(${t(0x3c8a4a)},${t(0x63ab48)},step(.5,bush));green=mix(green,${t(0x93c552)},step(.68,bush));
    vec3 cave=mix(${t(0x2c4a63)},${t(0x3f6f7c)},step(.5,fine));cave=mix(cave,${t(0x223a52)},step(.56,wide));rock=mix(cave,rock,smoothstep(.12,.95,code.g+(fine-.5)*.25));diffuseColor.rgb=mix(rock,green,step(.5,code.r+(bush-.5)*.9));`; })() }) }).material;

  // Undercut at the waterline, fat in the middle, round on top. nail: the other way up, which can't be right, but there it is.
  const PROFILE = [[-0.05, 0.8], [0.03, 0.78], [0.075, 1], [0.26, 1.03], [0.45, 0.95], [0.63, 0.84], [0.79, 0.67], [0.91, 0.42], [1, 0]], PLAIN = [0, 2, 4, 6, 7, 8], NAIL = [[-0.05, 0.62], [0.05, 0.5], [0.2, 0.55], [0.4, 0.78], [0.6, 0.98], [0.78, 1.02], [0.9, 0.8], [0.97, 0.45], [1, 0]];
  // One tower as parts for join(). r and h in meters; lumps: how many clumps of jungle sit on it.
  const parts = (kit, { r, h, x = 0, z = 0, sides = 13, seed = 1, nail, lumps = 8, simple }) => {
    const { T, lump } = kit, rnd = dice(seed * 7919 + 13), list = nail ? NAIL : simple ? PLAIN.map(i => PROFILE[i]) : PROFILE, p = [], col = [], index = [], lean = (rnd() - 0.5) * r * 0.3, spot = (k, a) => { const [u, w] = list[k], q = r * w * (1 + 0.11 * sin(a * 3 + seed) + 0.09 * sin(a * 5 + seed * 2 + u * 2.5) + 0.05 * sin(u * 19 + a * 2)); return [Math.cos(a) * q + lean * u, u * h, sin(a) * q]; };
    list.forEach(([u], k) => { for (let i = 0; i <= sides; i++) { const a = (i % sides) / sides * 2 * PI; p.push(...spot(k, a)); const top = smooth(0.7, 0.95, u), ledge = sin(a * 2 + seed * 3 + u * 7) > 0.55 && u > 0.2 ? 0.75 : 0; col.push(Math.max(top, ledge, u > 0.08 && u < 0.14 ? 0.3 : 0.1), 1, abs(sin(seed + a))); if (k && i) { const q = k * (sides + 1) + i; index.push(q - sides - 2, q - 1, q, q - sides - 2, q, q - sides - 1); } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(index); const flat = g.toNonIndexed(); flat.computeVertexNormals(); let n = 0; const c0 = flat.attributes.color, out = [[flat, (_, __, ___, c) => { c.setRGB(c0.getX(n), c0.getY(n), c0.getZ(n)); n++; return c; }, x, 0, z]];
    for (let i = 0; i < lumps; i++) { const k = i < lumps * 0.6 ? list.length - 2 - (i % 2) : 3 + Math.floor(rnd() * 3), [a, y, b] = spot(Math.min(k, list.length - 2), i * 2.4 + seed), size = r * (0.26 + rnd() * 0.16) * (simple ? 1.35 : 1); out.push([lump(size, simple || i % 5 ? 0 : 1, 0.16, 0.8), (_, yy, __, c) => c.setRGB(1.4, 1, 0), x + a * 0.93, y + size * 0.15, z + b * 0.93]); }
    return out;
  };
  // Three kinds to scatter, all about 10 m around and 50 m tall before they're stretched
  const shape = (kit, kind, full) => { const o = full ? { sides: 11 } : { simple: true, sides: 7 }; return kit.join([() => parts(kit, { r: 10, h: 50, seed: 1, lumps: full ? 6 : 3, ...o }), () => [...parts(kit, { r: 8.4, h: 50, seed: 2, lumps: full ? 5 : 3, ...o }), ...parts(kit, { r: 5.4, h: 27, x: 7, z: 3, seed: 5, lumps: full ? 2 : 1, ...o })], () => [...parts(kit, { r: 7.4, h: 50, x: -4, seed: 3, lumps: full ? 4 : 2, ...o }), ...parts(kit, { r: 7, h: 38, x: 5, z: -2, seed: 4, lumps: full ? 4 : 2, ...o })]][kind]()); };

  // Where they all stand: the same every time, clear of the route, the village and the sandbar
  let places = null;
  const towers = course => places ||= (() => {
    const rnd = dice(4242), list = [], { bend, lean, height } = course, route = []; for (let z = 40; z > -2560; z -= 9) route.push([bend(z), z]);
    for (let i = 0; i < 2600 && list.length < 235; i++) {
      const z = 60 - rnd() * 3150, r = 10 + rnd() ** 1.6 * 16, bay = z < -1365, s = rnd() < 0.5 ? -1 : 1, from = r + (z > -330 ? 165 : z > -1035 ? 47 : !bay ? 118 : z < -1650 && z > -1800 ? 47 : z < -2170 ? 52 : 21), x = bend(z) + s * (from + rnd() ** 1.7 * (bay ? 420 : 380));
      if (route.some(([a, b]) => Math.hypot(a - x, b - z) < (bay ? r + 18 : from * 0.85)) || list.some(t => Math.hypot(t.x - x, t.z - z) < (t.r + r) * 1.05)) continue; const y = height(x, z); if (y > -3 && z < -1300) continue;
      list.push({ x, z, r, h: Math.min(125, r * (2.7 + rnd() * 2)), y: bay ? -0.6 : y - 2, kind: Math.floor(rnd() * 3) });
    } return list;
  })();

  // The cave: in at -1060, open to the sky around the lagoon, then a short second tunnel out to the bay
  const IN = -1060, LAGOON = [-1150, -1288], OUT = -1335, inside = z => z < IN && z > OUT, open = z => z < LAGOON[0] && z > LAGOON[1];
  const wall = z => 21 + 1.4 * sin(z * 0.13) + (open(z) ? 27 * sin((LAGOON[0] - z) / (LAGOON[0] - LAGOON[1]) * PI) ** 0.8 : 0), roof = z => 28 + 2.5 * sin(z * 0.09);
  const cave = kit => {
    const { T, art, group, course, show, lump, cone } = kit, { bend } = course, rock = stone(kit), rnd = dice(77), M = 30, pow = (v, k) => Math.sign(v) * abs(v) ** k, green = [], teeth = [], worms = [];
    const loft = (rows, inked) => { const p = [], col = [], index = [], m = rows[0].length; rows.forEach((row, j) => row.forEach(([x, y, z, r, g, b = 0.5], i) => { p.push(x, y, z); col.push(r, g, b); if (j && i) { const q = j * m + i; index.push(q - m - 1, q - 1, q, q - m - 1, q, q - m); } })); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(index); const f = g.toNonIndexed(); f.computeVertexNormals(); const o = new T.Mesh(f, rock); o.castShadow = !!inked; group.add(o); show(o, -1e9, 1500); return o; };
    const massif = (z0, z1, mouths) => {
      const light = z => Math.max(...mouths.map(m => 0.85 * Math.exp(-abs(z - m) / 20)));
      const inner = z => Array.from({ length: M + 1 }, (_, i) => { const a = i / M * PI, k = 1 + 0.05 * sin(a * 7 + z * 0.2) + 0.03 * sin(a * 13 - z * 0.31); return [bend(z) + pow(Math.cos(a), 0.6) * wall(z) * k, sin(a) ** 0.72 * roof(z) * k - 0.8, z, 0, light(z)]; });
      const mid = (z0 + z1) / 2, half = (z0 - z1) / 2, outer = z => { const e = 0.8 + 0.2 * Math.sqrt(Math.max(0, 1 - ((z - mid) / half) ** 2)); return Array.from({ length: M + 1 }, (_, i) => { const a = i / M * PI, tall = 76 + 20 * sin(a * 5 + z * 0.045) + 9 * sin(a * 9 - z * 0.06), w = 96 + 7 * sin(z * 0.1 + a * 6); return [bend(z) + pow(Math.cos(a), 0.62) * w * e, sin(a) ** 0.5 * tall * e - 3, z, sin(a) > 0.62 ? 1.1 : sin(a * 11 + z * 0.13) > 0.35 ? 0.8 : 0.1, 1]; }); };
      const zs = kit.steps(z0, z1, 11), last = zs.length - 1; zs[last] = z1; loft(zs.map(inner));
      const face = (z, way) => [0, 0.1, 0.3, 0.55, 0.8, 1].map((t, j) => { const a = inner(z), b = outer(z); return a.map((q, i) => { const s = b[i], out = way * (7 * sin(t * PI) ** 0.7 + 2.5 * sin(i * 1.7 + j * 2) * (t > 0 && t < 1)); return [q[0] + (s[0] - q[0]) * t, q[1] + (s[1] - q[1]) * t, z + out, t > 0.25 && sin(i * 0.9 + j * 1.3) + t * 0.8 > 1 ? 1 : t > 0.9 ? 0.9 : 0.05, t ? 1 : 0.8]; }); });
      loft([...face(z0, 1), ...zs.map(outer), ...face(z1, -1).reverse()], true);
      for (let i = 0; i < 34; i++) { const z = z0 + (z1 - z0) * rnd(), row = outer(z), q = row[Math.floor(3 + rnd() * (M - 5))], size = 4.5 + rnd() * 5; green.push([lump(size * 1.15, 0, 0.18, 0.75), (_, __, ___, c) => c.setRGB(1.4, 1, 0), q[0], q[1] + 0.5, q[2]]); }
      for (let z = z0 - 9; z > z1 + 6; z -= 5.2) for (let j = 0; j < 2; j++) { const a = PI * (0.16 + 0.68 * rnd()), up = sin(a) ** 0.72 * roof(z), x = bend(z) + pow(Math.cos(a), 0.6) * wall(z) * 0.97, len = 3 + rnd() * 5.5, r = 0.7 + rnd(); teeth.push([new T.ConeGeometry(r, len, 6), (_, __, ___, c) => c.setRGB(0, light(z) + 0.12, 0), x, up - len / 2 - 0.4, z, PI]); for (let k = 0; k < 5; k++) { const b = PI * (0.1 + 0.8 * rnd()), w = z - rnd() * 5; worms.push(bend(w) + pow(Math.cos(b), 0.6) * wall(w) * 0.93, sin(b) ** 0.72 * roof(w) * 0.93, w); } }
      for (let z = z0 - 14; z > z1 + 8; z -= 13) { const s = rnd() < 0.5 ? -1 : 1, h = 3 + rnd() * 4; teeth.push([new T.ConeGeometry(1.5, h, 6), (_, __, ___, c) => c.setRGB(0, light(z) + 0.1, 0), bend(z) + s * (wall(z) - 2), h / 2 - 0.5, z]); }
    };
    massif(IN, LAGOON[0], [IN, LAGOON[0]]); massif(LAGOON[1], OUT, [LAGOON[1], OUT]);
    // The lagoon's walls, one each side, high enough that you wouldn't know it was there
    for (const s of [-1, 1]) loft(kit.steps(LAGOON[0] + 8, LAGOON[1] - 8, 11.2).map((z, j) => [[0, -2, 0.1], [-1.6, 2.5, 0.1], [1.5, 6, 0.35], [2, 21, 0.1], [4.5, 26, 0.95], [6, 44, 0.15], [10, 58, 0.9], [21, 72, 1.1], [44, 70, 1.1], [62, 40, 0.4], [66, -3, 0.1]].map(([d, y, leaf], i) => { const w = wall(Math.max(LAGOON[1] + 0.1, Math.min(LAGOON[0] - 0.1, z))) - 0.4; return [bend(z) + s * (w + d + (i > 2 ? 2.2 * sin(z * 0.21 + i * 1.3 + s) : 0)), y * (i > 4 ? 1 + 0.13 * sin(z * 0.07 + s * 2) : 1), z, leaf + 0.35 * sin(j * 2.1 + i * 1.7), 1]; })), true);
    for (let i = 0; i < 40; i++) { const z = LAGOON[0] - rnd() * 138, s = i % 2 ? -1 : 1, ledge = i % 3 === 0; green.push([lump(ledge ? 2.2 + rnd() * 1.4 : 6 + rnd() * 4, ledge ? 1 : 0, 0.18, 0.8), (_, __, ___, c) => c.setRGB(1.4, 1, 0), bend(z) + s * (wall(z) + (ledge ? 4 : 13 + rnd() * 26)), ledge ? 26 : 68, z]); }
    const jungle = new T.Mesh(kit.join(green), rock); jungle.castShadow = true; group.add(jungle); show(jungle, -1e9, 1200); const line = new T.Mesh(jungle.geometry, art.outline(0.0034, { most: 0.9 })); group.add(line); show(line, -1e9, 160);
    const drip = new T.Mesh(kit.join(teeth), rock); group.add(drip); show(drip, -1e9, 260);
    // Eyes over the way in. It isn't a face. It just looks like one.
    const eyes = new T.Group(); eyes.position.set(bend(IN), 41, IN + 8); group.add(eyes); const look = kit.join([-1, 1].flatMap(s => [[new T.CylinderGeometry(6.2, 6.2, 1, 14).rotateX(PI / 2).scale(1, 0.8, 1), 0x223a52, s * 13, 0, 0, 0, 0, -s * 0.18], [new T.CylinderGeometry(2.5, 2.5, 1, 12).rotateX(PI / 2), 0xffd76a, s * 12, -0.6, 0.6], [new T.CylinderGeometry(1, 1, 1, 9).rotateX(PI / 2), 0x223a52, s * 11.7, -0.8, 1.1], [lump(4.6, 1, 0.2, 0.34).scale(1.7, 1, 0.6), 0x3c8a4a, s * 13.5, 4.8, 1.2, 0, 0, s * -0.22]])); eyes.add(new T.Mesh(look, new T.MeshBasicMaterial({ vertexColors: true }))); eyes.updateMatrixWorld(true); show(eyes, -1e9, 520);
    // Glowworms
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(worms, 3)); const glow = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { dotSize: art.dot, clock: art.clock }, vertexShader: 'uniform float dotSize,clock;varying float a;void main(){vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;a=.55+.45*sin(clock*1.6+position.x*3.+position.z);gl_PointSize=clamp(dotSize*46./max(1.,-p.z),dotSize*.5,dotSize*3.2)*(.7+.6*fract(position.x*7.));}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(.55,1.,.86,a*smoothstep(.5,.15,d));}' })); group.add(glow); show(glow, -1e9, 230);
  };
  // Would someone here be touching rock?
  const hits = (me, course) => {
    if (inside(me.z)) { const d = abs(me.x - course.bend(me.z)) * course.lean(me.z), w = wall(me.z); if (d > w - 1.3) return true; return !open(me.z) && me.y > roof(me.z) * (1 - (d / w) ** 3) ** 0.5 - 1.6; }
    return towers(course).some(t => abs(t.z - me.z) < t.r + 1 && me.y < t.y + t.h * 0.93 && Math.hypot(t.x - me.x, t.z - me.z) < t.r * 0.93 + 0.7);
  };
  return { tone, stone, parts, shape, towers, cave, wall, roof, hits };
})();

{
  const { sin, cos, abs, PI, max, min } = Math, ease = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, never = () => false, BAMBOO = 0xd6b765, SKINS = [0xe0a878, 0x8a5a3c, 0xf0c8a0, 0xb87b50];
  const across = (o, a, b = 0) => [cos(o.heading) * a + sin(o.heading) * b, sin(o.heading) * a - cos(o.heading) * b];   // meters right, and ahead
  const play = (name, o) => globalThis.Sound?.play(name, o), far = (kit, o, at, dist, wide = 45) => { at.boundingSphere = new kit.T.Sphere(new kit.T.Vector3(o.x, 10, o.z), wide); kit.course.show?.(at, -1e9, dist); };
  const talk = (o, t, name, when, key, up, secs = 2.6, x = 0, z = 0) => { if (!Cast.once(o, t, name, when)) return false; Comic.bubble(Jokes.line(key), () => ({ x: o.x + x, y: o.base + up, z: o.z + z }), secs); return true; };
  const add = (name, type) => { OBSTACLES[name] = { bake: false, far: 420, ...type }; }, ghost = { size: { h: 0, r: 0 }, dodge: false, touches: never };
  const cord = (T, r, from, to) => { const a = new T.Vector3(...from), b = new T.Vector3(...to), d = b.clone().sub(a), g = new T.CylinderGeometry(r, r, d.length(), 5); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g; };
  const rockAt = (kit, at, parts) => { const g = kit.join(parts), body = new kit.T.Mesh(g, KARST.stone(kit)); body.castShadow = true; at.add(body, new kit.T.Mesh(g, kit.art.outline(0.0036, { most: 0.6 }))); };
  // A macaque-ish gentleman, sitting. Arms are separate so they can wave, pull and grab.
  const monkey = (kit, parent, scale = 1) => {
    const { T, INK, MAIN } = kit, { ball, tube, eyes, model, ring } = Cast(kit), FUR = 0x9a7350, FACE = 0xf0bd96, g = new T.Group(); g.scale.setScalar(scale); parent.add(g);
    g.body = model(g, [[ball(0.42, 1, 1.2, 0.9), FUR, 0, 0.45, 0], [ball(0.28, 1, 1.15, 0.6), 0xe6cfa4, 0, 0.42, 0.22], [ball(0.38), FUR, 0, 1.18, 0.05], [ball(0.29, 1, 0.9, 0.7), FACE, 0, 1.12, 0.24], [ball(0.13), FACE, -0.4, 1.22, 0.02], [ball(0.13), FACE, 0.4, 1.22, 0.02], ...eyes(0.12, 1.22, 0.38, 0.09, FACE, 0.35), [ball(0.045), INK, 0, 1.08, 0.46], [tube(0.02, 0.02, 0.26, 4), INK, 0, 0.98, 0.43, 0, 0, PI / 2], [ball(0.17, 1, 0.8, 1.5), FUR, -0.3, 0.12, 0.35], [ball(0.17, 1, 0.8, 1.5), FUR, 0.3, 0.12, 0.35], [ring(0.5, 0.06, 12), FUR, 0, 0.35, -0.75, 0, PI / 2]]);
    g.arms = [-1, 1].map(s => model(g, [[tube(0.09, 0.1, 0.75, 6).translate(0, 0.36, 0), FUR], [ball(0.12), FACE, 0, 0.78, 0]], s * 0.36, 0.75, 0.05)); return g;
  };

  // The rock itself, anywhere on the level
  add('towerRock', { ...ghost, bang: 'CRUNCH!', build: (kit, o) => { o.course = kit.course; }, touches: (o, me, s) => !s.ground && !!o.course && KARST.hits(me, o.course) });
  // A tower right beside the route
  add('karst', { closeCall: true, size: { h: 42, r: 5 }, bang: 'CRUNCH!', far: 1400, build: (kit, o, at) => { rockAt(kit, at, KARST.parts(kit, { r: o.r * 1.02, h: o.h, seed: abs(Math.round(o.z)) % 97 + 1, nail: o.look === 'nail', lumps: 9 })); if (kit.course.wet(o.x, o.z)) { const f = new kit.T.Mesh(new kit.T.RingGeometry(o.r * (o.look === 'nail' ? 0.5 : 0.78), o.r * 1.12, 18).rotateX(-PI / 2), new kit.T.MeshBasicMaterial({ color: kit.L.water[2], transparent: true, opacity: 0.8, depthWrite: false })); f.position.y = 0.07; at.add(f); } } });

  GATES.mistHop = { ...GATES.hopCloud, ahead: 'Morning mist ahead. You\'ll hop it: pull both toggles down together' };
  GATES.lanternDive = { closeCall: true,
    kind: 'dive', easy: true, edge: 5.7, bake: false, ahead: 'Paper lanterns ahead. Pull both toggles down, then let go fast to dive',
    build: (kit, g, at) => { const { T, MAIN, WHITE, TRIM, INK, L } = kit, { model, ball, tube } = Cast(kit), W = 25, y = x => g.edge + 2.6 + 3.4 * (x / W) ** 2, parts = []; for (let i = 0; i < 10; i++) { const a = -W + i * 5, b = a + 5; parts.push([cord(T, 0.07, [a, y(a), 0], [b, y(b), 0]), INK]); } for (let i = -5; i <= 5; i++) { const x = i * 4.4, c = [MAIN, TRIM, 0xf0508a][(i + 6) % 3]; parts.push([ball(1.05, 1, 0.95, 1, 2), c, x, y(x) - 1.3, 0], [tube(0.45, 0.45, 0.22, 8), INK, x, y(x) - 0.35, 0], [tube(0.4, 0.4, 0.2, 8), INK, x, y(x) - 2.25, 0]); }
      for (const s of [-1, 1]) { const low = min(kit.height(g.x + cos(g.heading) * s * W, g.z + sin(g.heading) * s * W), 3) - 2; parts.push([cord(T, 0.35, [s * W, low, 0], [s * W, y(W) + 1.2, 0]), BAMBOO]); } model(at, parts); far(kit, g, at, 620); }
  };

  // Balloons out for the sunrise. They drift about off to the sides, asking for it.
  add('dawnBalloon', { ...OBSTACLES.partyBalloon, crash: undefined, dodge: false, move: (o, t) => { if (!o.body) return; o.base = o.home.base + sin(t * 0.5 + o.home.z) * 1.4; const d = Cast.ahead(o); talk(o, t, 'say', t > 0.1 && d < 74 && d > 8, 'dawnBalloon', 7, 2.8); o.body.rotation.set(0, t * 0.1, sin(t * 0.5) * 0.03); const on = sin(t * 1.3 + o.home.z) > 0.1; o.fire.visible = on; o.fire.scale.set(1, 0.8 + sin(t * 31) * 0.25, 1); } });

  // Has seen worse launches
  add('buffalo', { ...ghost, far: 260,
    build: (kit, o, at) => { const { INK, WHITE, T } = kit, { ball, tube, cone, eyes, model } = Cast(kit), HIDE = 0x5d5f6b; at.rotation.y = -o.heading - 0.5; at.scale.setScalar(1.7); model(at, [[ball(0.95, 1, 0.9, 1.5, 2), HIDE, 0, 1.35, -0.3], ...[-0.5, 0.5].flatMap(x => [0.55, -1.1].map(z => [tube(0.2, 0.17, 1.1, 6), HIDE, x, 0.45, z])), [tube(0.05, 0.05, 1, 4), INK, 0, 1.3, -1.75, 0.3], [ball(0.2, 1, 1.2, 0.9), WHITE, 0.1, 2.45, -0.5], [ball(0.13), WHITE, 0.1, 2.78, -0.38], [cone(0.05, 0.3, 4), 0xffc233, 0.1, 2.76, -0.15, PI / 2]]);
      o.head = model(at, [[ball(0.5, 0.85, 0.9, 1.15), HIDE, 0, 0, 0], [ball(0.33, 1.1, 0.8, 0.8), 0x8a8790, 0, -0.17, 0.5], ...eyes(0.25, 0.14, 0.33, 0.1, HIDE, 0.75), ...[-1, 1].flatMap(s => [[ball(0.2, 1.5, 0.5, 0.6), HIDE, s * 0.6, 0.02, -0.1], [cord(T, 0.13, [s * 0.3, 0.32, -0.1], [s * 0.95, 0.5, -0.3]), 0xcfc3a4], [cord(T, 0.08, [s * 0.95, 0.5, -0.3], [s * 1.2, 0.95, -0.45]), 0xcfc3a4]]), [cord(T, 0.03, [-0.2, -0.32, 0.75], [0.45, -0.4, 0.95]), 0x86c750]], 0, 1.6, 1.35); },
    move: (o, t) => { if (!o.head) return; o.head.rotation.set(0.1 + sin(t * 0.7) * 0.06, sin(t * 0.5) * 0.3, sin(t * 4) * 0.04); const d = Cast.ahead(o); if (talk(o, t, 'say', t > 1.4 && d < 50 && d > 6, 'buffalo', 5.8, 3)) play('moo'); }
  });

  // A bamboo bridge, one scooter wide
  GATES.bambooBridge = { closeCall: true,
    kind: 'hop', edge: -0.5, bake: false, ahead: 'Bamboo bridge ahead. Hop over it',
    build: (kit, g, at) => { const { T, MAIN, WHITE } = kit, { model, box, tube } = Cast(kit), y = g.edge - 1.4, W = 34, parts = [[box(W * 2, 0.35, 2.6), 0xc79f58, 0, y, 0]]; for (const z of [-1.3, 1.3]) parts.push([box(W * 2, 0.2, 0.2), BAMBOO, 0, y + 1.3, z]); for (let x = -W; x <= W; x += 4.25) { for (const z of [-1.3, 1.3]) parts.push([tube(0.13, 0.13, 1.6, 5), BAMBOO, x, y + 0.6, z]); parts.push([cord(T, 0.2, [x, y, 0], [x - 2.1, -3, 2.4]), BAMBOO], [cord(T, 0.2, [x, y, 0], [x + 2.1, -3, -2.4]), 0xb9974c]); } for (let i = -5; i <= 5; i++) parts.push([box(0.9, 0.8, 0.06), i % 2 ? MAIN : WHITE, i * 4, y + 0.75, 1.5]); model(at, parts); far(kit, g, at, 620); }
  };
  add('scooter', { ...ghost,
    build: (kit, o, at) => { const { INK, MAIN, WHITE, TRIM } = kit, { model, box, tube, ball, cone, person } = Cast(kit); at.rotation.y = -o.heading; o.all = new kit.T.Group(); o.up = kit.course.near(o.x, o.z).y - 1.7 - o.base; o.all.rotation.y = PI / 2; at.add(o.all); const hens = []; for (let i = 0; i < 6; i++) { const x = (i % 2 - 0.5) * 0.9, y = 1.2 + Math.floor(i / 2) * 0.72; hens.push([box(0.85, 0.66, 1), i % 3 ? 0xc79a55 : 0xb58340, x, y, -1.15], [ball(0.17), WHITE, x, y + 0.12, -0.62], [cone(0.06, 0.16, 4), TRIM, x, y + 0.12, -0.44, PI / 2]); }
      model(o.all, [...[-0.95, 0.95].map(z => [tube(0.42, 0.42, 0.2, 10), INK, 0, 0.42, z, 0, 0, PI / 2]), [box(0.42, 0.45, 1.3), MAIN, 0, 0.75, -0.35], [box(0.5, 0.9, 0.16), MAIN, 0, 0.9, 0.68, -0.25], [box(1, 0.08, 0.08), INK, 0, 1.5, 0.72], [ball(0.14), TRIM, 0, 1.3, 0.82], ...person({ shirt: 0x3a86a8, hat: TRIM, y: 0.95, z: -0.2, hands: [[-0.4, 0.55, 0.85], [0.4, 0.55, 0.85]] }), ...hens]); far(kit, o, at, 420); },
    // Waits at the side for you to go over, then carries on
    move: (o, t) => { if (!o.all) return; const d = Cast.ahead(o), gone = t > 0.1 && d < -4 ? min(20, (-4 - d) * 0.5) : 0; o.all.position.set(-24 + ease(110, 40, t > 0.1 ? d : 200) * 8 + gone, o.up + abs(sin(t * 17)) * 0.04, 0); const [x, z] = across(o, -16); talk(o, t, 'say', Cast.cue(o, t, 4.4) >= 0, 'scooter', o.up + 4.6, 2.8, x, z); }
  });

  // Floating downstream on an inner tube with a cold drink and no plan
  add('tuber', {
    size: { h: 3.6, r: 2.4 }, bang: 'SPLOOSH!',
    build: (kit, o, at) => { const { WHITE, MAIN, TRIM } = kit, { ball, tube, ring, model, eyes } = Cast(kit), skin = SKINS[(o.look || 0) * 2 + 1], a = o.all = new kit.T.Group(); at.add(a); a.scale.setScalar(1.75); o.turn = -o.heading; model(a, [[ring(1.15, 0.42, 16), o.look ? TRIM : 0x35424c, 0, 0.3, 0, PI / 2], [ball(0.5, 1, 0.8, 1), skin, 0, 0.5, -0.3], [ball(0.36), skin, 0, 1.2, -0.65], ...eyes(0.13, 1.25, -0.36, 0.08, skin, 0.7), [tube(0.75, 0.75, 0.07, 12), o.look ? MAIN : 0xe2c878, 0, 1.45, -0.68, -0.2], [ball(0.34, 1, 0.8, 1), o.look ? MAIN : 0xe2c878, 0, 1.55, -0.7], ...[-0.28, 0.28].flatMap(x => [[tube(0.13, 0.15, 1.3, 6), skin, x, 0.62, 0.75, 1.35], [ball(0.17, 1, 1.4, 0.8), skin, x, 0.85, 1.45]]), [tube(0.1, 0.13, 1, 5), skin, 0.75, 0.85, -0.3, 0, 0, -0.7], [ball(0.24), 0x7aa84c, 1.15, 1.3, -0.3], [tube(0.03, 0.03, 0.5, 4), MAIN, 1.2, 1.65, -0.3, 0, 0, -0.3], [ball(0.14), WHITE, 1.15, 1.48, -0.3]]); },
    move: (o, t) => { if (!o.all) return; o.base = o.home.base + sin(t * 1.3 + o.home.z) * 0.12; o.all.rotation.y = o.turn + sin(t * 0.35 + o.home.z) * 0.6; talk(o, t, 'say', Cast.cue(o, t, 3.6) >= 0, 'tuber', 5, 2.6); }
  });

  // The cave has teeth. Go under them.
  GATES.caveTeeth = { closeCall: true,
    kind: 'dive', deep: true, edge: 5.6, bake: false, ahead: 'That cave has teeth. Dive under them',
    build: (kit, g, at) => { const { T } = kit, parts = [], roof = KARST.roof(g.z), W = KARST.wall(g.z); for (let i = -7; i <= 7; i++) { const x = i * 2.75, top = roof * max(0.25, 1 - abs(x / W) ** 3) ** 0.5 + 3, low = g.edge + (i % 2 ? 0.1 : 1.5) + (abs(i) > 5 ? -4 : 0), h = top - low; for (const z of [1.4, -1.6]) parts.push([new T.ConeGeometry(1.75, h, 7, 2).translate(0, -h / 2, 0).rotateX(PI).translate(0, 0, 0), (_, y, __, c) => c.setRGB(0, 3, 0.2), x + (z > 0 ? 0 : 1.3), low + (z > 0 ? 0 : 0.9), z]); } for (const p of parts) p[0].scale(1, 1, 1); rockAt(kit, at, parts); far(kit, g, at, 520); }
  };

  // Bats, on their way out as you're on your way in. They're better at this than you.
  add('bats', { ...ghost,
    build: (kit, o, at) => { const { T, INK } = kit, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.35, -0.16, 0, -0.3, 0.16, 0, -0.3, 0, 0, 0.3, 0.75, 0.4, 0.1, 0.12, 0, -0.25, 0.75, 0.4, 0.1, 1.5, 0.1, -0.35, 0.6, 0.2, -0.3, 0, 0, 0.3, -0.12, 0, -0.25, -0.75, 0.4, 0.1, -0.75, 0.4, 0.1, -0.6, 0.2, -0.3, -1.5, 0.1, -0.35], 3)); o.flock = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: INK, side: T.DoubleSide }), 44); o.flock.frustumCulled = false; o.flock.visible = false; at.add(o.flock); at.rotation.y = -o.heading; o.m = new T.Matrix4(); o.v = new T.Vector3(); o.s = new T.Vector3(); o.q = new T.Quaternion(); },
    move: (o, t) => { if (!o.flock) return; const k = Cast.cue(o, t, 3.4); o.flock.visible = k >= 0 && k < 4.6; if (Cast.once(o, t, 'go', k >= 0)) { play('bats'); } if (Cast.once(o, t, 'say', k > 1.1)) globalThis.sendIt?.quip?.(Jokes.line('bats'), 2.2); if (!o.flock.visible) return;
      for (let i = 0; i < 44; i++) { const a = i * 2.4, wait = (i % 11) * 0.12, z = -46 + (k - wait) * 30, r = 5 + (i * 7 % 9) * 1.1, on = k > wait; o.v.set(cos(a + k * 0.6) * r * 1.3, 11 + sin(a + k * 0.6) * r * 0.75 + sin(t * 9 + i) * 0.4, z); o.s.set(on ? 1 : 0, sin(t * 26 + i * 2) * 1.3, on ? 1 : 0); o.flock.setMatrixAt(i, o.m.compose(o.v, o.q, o.s)); } o.flock.instanceMatrix.needsUpdate = true; }
  });

  // Jumps off the lagoon wall because you're watching
  add('cliffJumper', { ...ghost,
    build: (kit, o, at) => { const { MAIN, TRIM } = kit, { ball, tube, model, eyes } = Cast(kit), skin = 0xb87b50; o.all = new kit.T.Group(); at.add(o.all); o.all.scale.setScalar(2.2); model(o.all, [[ball(0.42, 1, 1.1, 0.9), skin, 0, 0, 0], [ball(0.32), skin, 0, 0.65, 0.12], [ball(0.34, 1, 0.7, 1), 0x3b2a22, 0, 0.8, 0.05], ...eyes(0.11, 0.68, 0.38, 0.08, skin, 0), [ball(0.09, 1, 1.3, 0.6), 0x7a2f2a, 0, 0.5, 0.42], [ball(0.44, 1.05, 0.6, 1), MAIN, 0, -0.32, 0], ...[-0.2, 0.2].flatMap(x => [[tube(0.13, 0.15, 0.65, 6), skin, x, -0.35, 0.4, 1.2], [tube(0.11, 0.12, 0.6, 6), skin, x, -0.35, 0.68, 0.3]]), [tube(0.08, 0.08, 1.05, 5), TRIM, 0, -0.1, 0.72, 0, 0, PI / 2]]); at.rotation.y = -o.heading + 0.7 * Math.sign(-o.side || 1); },
    move: (o, t) => { if (!o.all) return; const k = Cast.cue(o, t, 4.2), fall = max(0, k - 0.9), up = 27 - 9.8 * fall * fall * 0.75 + (k > 0.9 ? fall * 5 : 0); o.base = o.home.base + (k < 0 ? 27 + abs(sin(t * 5)) * 0.4 : max(-3, up)); o.all.rotation.x = k > 0.9 ? -fall * 5 : 0; o.all.visible = up > -2.5 || k < 0 || k > 5.5; if (k > 5.5) o.base = o.home.base - 1.1 + sin(t * 3) * 0.1, o.all.rotation.x = 0;
      talk(o, t, 'say', k >= 0, 'cliffJumper', 4.4, 2.2); if (Cast.once(o, t, 'wet', k > 0.9 && up < 0)) { Cast.splash(o.x, o.z, 90, 11); play('sploosh'); Comic.burst('SPLASH!', { x: o.x, y: 6, z: o.z }, { color: '#5fd0b4' }); } talk(o, t, 'after', k > 5.9, 'jumper after', 3.6, 2.4); }
  });

  const hull = (T, long, wide, high, bow, stern) => { const g = new T.BoxGeometry(wide, high, long, 2, 1, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / long * 2, up = p.getY(i) > 0; p.setX(i, p.getX(i) * (1 - abs(z) ** 2.6 * 0.86) * (up ? 1 : 0.6)); p.setY(i, p.getY(i) + (z > 0 ? bow * z ** 3 : stern * -(z ** 3)) * (up ? 1 : 0.75)); } g.computeVertexNormals(); return g; };
  // Long, loud, and steered with an engine on a stick
  add('longtail', {
    size: { h: 5.4, r: 2.8 }, bang: 'CLONK!',
    build: (kit, o, at) => { const { T, INK, MAIN, WHITE, TRIM } = kit, { ball, box, tube, model, person, cone } = Cast(kit), c = o.look ? 0x3a86a8 : 0x7b5c43; o.all = new T.Group(); at.add(o.all); at.rotation.y = -o.heading + 0.22 * Math.sign(o.side); at.scale.setScalar(1.2);
      model(o.all, [[hull(T, 12, 2.3, 1, 2.9, 0.7), (x, y, z, k) => k.set(y > 0.42 + max(0, z / 6) ** 3 * 2.5 ? WHITE : c), 0, 0.45, 0], ...[[MAIN, 0], [TRIM, 0.32], [0xf0508a, 0.64]].map(([k, y]) => [tube(0.3, 0.3, 0.3, 8), k, 0, 3.4 - y, 5.75 - y * 0.35, 0.3]), [cone(0.16, 1.4, 5), MAIN, 0.25, 2.4, 5.6, PI - 0.2], [box(2.5, 0.12, 5), o.look ? TRIM : MAIN, 0, 2.9, -0.6], ...[-1.1, 1.1].flatMap(x => [1.8, -3].map(z => [tube(0.06, 0.06, 2.2, 5), INK, x, 1.8, z])), ...person({ shirt: 0x7b57a8, hat: 0xe2c878, face: SKINS[1], x: 0, y: 0.95, z: -4.2, hands: [[-0.4, 0.8, -0.3], [0.5, 1.2, 0.2]] }), ...person({ shirt: TRIM, hat: WHITE, x: 0, y: 0.8, z: 0.8 }), [box(0.7, 0.6, 0.9), INK, 0, 1.5, -5.6], [cord(T, 0.06, [0, 1.4, -5.9], [0.6, -0.1, -9.2]), INK]]);
      o.wake = [0, 1, 2].map(i => { const f = model(at, [[ball(0.55 + i * 0.12), 0xfafff0, 0, 0, 0]]); return f; }); },
    move: (o, t) => { if (!o.all) return; o.base = o.home.base + sin(t * 1.4 + o.home.z) * 0.12; o.all.rotation.set(sin(t * 1.1) * 0.03, 0, sin(t * 0.9) * 0.05); o.wake.forEach((f, i) => { const k = (t * 1.4 + i / 3) % 1; f.position.set(0.6 + sin(i * 5) * k, 0.3 + sin(k * PI) * 1.2, -9.2 - k * 3); f.scale.setScalar(0.3 + sin(k * PI)); }); if (talk(o, t, 'say', Cast.cue(o, t, 3.6) >= 0, 'longtail', 5.6, 2.6)) play('putter'); }
  });
  // Red sails, no hurry
  add('junk', {
    size: { h: 19, r: 3.6 }, bang: 'CRACK!', far: 1100,
    build: (kit, o, at) => { const { T, INK, WHITE, TRIM } = kit, { box, tube, model, person, ball } = Cast(kit), RED = 0xd8492f, DARK = 0xb23a2b; o.all = new T.Group(); at.add(o.all); at.rotation.y = -o.heading + 0.3; const sail = (w, h) => { const s = new T.Shape(); s.moveTo(-w * 0.35, 0); s.lineTo(w * 0.6, 0.6); for (let i = 1; i <= 5; i++) { s.lineTo(w * (0.72 - i * 0.035), h * (i / 6)); } s.quadraticCurveTo(w * 0.45, h * 0.95, w * 0.05, h * 1.05); s.lineTo(-w * 0.42, h * 0.72); const g = new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 4 }); return g.rotateY(-PI / 2 + 0.42); };
      const ribs = (w, h, x, y, z) => [1, 2, 3, 4, 5].map(i => [new T.BoxGeometry(w * 1.08, 0.12, 0.34).translate(w * 0.13, 0, 0.08).rotateY(-PI / 2 + 0.42), DARK, x, y + h * i / 6, z]);
      model(o.all, [[hull(T, 17, 5, 2.2, 1.6, 2.6), (x, y, z, k) => k.set(y > 0.9 ? 0xc99a5c : 0x7b5038), 0, 1, 0], [box(3.2, 2, 5), 0xc99a5c, 0, 3, -4], [box(3.8, 0.3, 5.8), 0x3a7f74, 0, 4.1, -4], ...[-4.8, -3.2].map(z => [box(3.3, 0.9, 0.8), 0xffe6a0, 0, 3.1, z]), [tube(0.17, 0.22, 17, 7), INK, 0, 9.5, 0.5], [tube(0.14, 0.18, 12, 7), INK, 0, 7.5, 6], [sail(8, 14), RED, 0, 4, 0.5], ...ribs(8, 14, 0, 4, 0.5), [sail(5, 9), RED, 0, 4, 6], ...ribs(5, 9, 0, 4, 6), ...person({ shirt: WHITE, hat: TRIM, y: 4.3, z: -5.4, hands: [[-0.5, 1.5, 0.2], [0.5, 0.8, 0.4]] }), ...[-2, 2].map(x => [ball(0.4), RED, x, 3.4, -1.2])]); },
    move: (o, t) => { if (!o.all) return; o.base = o.home.base + sin(t * 0.8) * 0.15; o.all.rotation.set(sin(t * 0.7) * 0.02, 0, sin(t * 0.6) * 0.035); if (talk(o, t, 'say', Cast.cue(o, t, 4) >= 0, 'junk', 8.4, 2.8)) play('horn'); }
  });

  // A rope bridge between two towers, and the management
  GATES.monkeyBridge = {
    kind: 'dive', deep: true, edge: 5.6, bake: false, ahead: 'Rope bridge ahead. Dive under it, and hold on to your snacks',
    build: (kit, g, at) => { const { T, INK } = kit, { model, box, tube } = Cast(kit), W = 31, y = x => g.edge + 0.5 + 3.2 * (x / W) ** 2, parts = []; for (let x = -W; x < W; x += 1.55) parts.push([box(1.3, 0.22, 2.4), Math.round(x) % 3 ? 0xb98a5c : 0x9a7048, x + 0.7, y(x + 0.7), 0, 0, 0, Math.atan(6.4 * (x + 0.7) / W / W)]); for (const z of [-1.2, 1.2]) for (let i = 0; i < 12; i++) { const a = -W + i * W / 6, b = a + W / 6; parts.push([cord(T, 0.09, [a, y(a) + 1.5, z], [b, y(b) + 1.5, z]), BAMBOO], [cord(T, 0.05, [a, y(a), z], [a, y(a) + 1.5, z]), BAMBOO]); } model(at, parts);
      rockAt(kit, at, [...KARST.parts(kit, { r: 13, h: 58, x: -W - 10, seed: 11, lumps: 9 }), ...KARST.parts(kit, { r: 12, h: 46, x: W + 9, seed: 12, lumps: 9 })]);
      const gang = [-7, 1.5, 9].map((x, i) => { const m = monkey(kit, at, 1.7); m.position.set(x, y(x) + 0.1, 0.3); return m; }), first = gang[0].body.children.find(o => o.isMesh) || gang[0].body; first.onBeforeRender = () => { const t = kit.art.clock.value; gang.forEach((m, i) => { m.position.y = y(m.position.x) + 0.1 + max(0, sin(t * 5 + i * 2)) * 0.5; m.arms.forEach((a, k) => { a.rotation.z = (k ? -1 : 1) * (0.7 + sin(t * 9 + i * 2 + k) * 0.6); }); }); }; far(kit, g, at, 1100, 70); }
  };
  // One of them drops in just after the bridge, sits on your motor and helps with the steering. A hard turn or a hop gets rid of him.
  // If you don't, he goes when he's ready, with your lunch.
  add('stowaway', {
    size: { h: 0, r: 0 }, dodge: false, far: 1e9,
    build: (kit, o, at) => { o.at = at; o.m = monkey(kit, at, 1.05); o.loot = Cast(kit).model(o.m, [[new kit.T.BoxGeometry(0.5, 0.24, 0.5), 0xf3dca2], [new kit.T.BoxGeometry(0.54, 0.08, 0.54), 0x7fb94e, 0, 0.02, 0]], 0.1, 1.75, 0.35); o.loot.visible = false; o.m.visible = false; o.act = 'wait'; },
    touches: (o, me, s) => {
      if (!o.m || s.time < (o.last ?? 0) || s.time < 0.05) { o.act = 'wait'; if (o.m) o.m.visible = false; } o.last = s.time; if (!o.m) return false; const d = Cast.ahead(o);
      if (o.act === 'wait') { if (d < 0 && d > -14 && !s.ground && !s.fire) { o.act = 'ride'; o.since = s.time; o.tugs = 0; o.m.visible = true; o.loot.visible = false; Comic.bubble(Jokes.line('monkey'), () => ({ x: o.x, y: o.base + 2.6, z: o.z }), 2.4); play('monkey'); o.tell = 'on'; return true; } return false; }
      const k = s.time - o.since, n = sin(s.heading), c = cos(s.heading), set = (right, up, back) => { o.x = me.x + c * right - n * back; o.z = me.z + n * right + c * back; o.base = me.y + up; o.at.position.set(o.x, o.base, o.z); };
      if (o.act === 'ride') {
        const drop = max(0, 1 - k / 0.7); set(sin(k * 1.4) * 0.12, 1.15 + drop * drop * 9, 0.35); o.at.rotation.set(0, PI - s.heading + (k > 2.2 && k < 3.6 || k > 8 ? PI : 0), -s.bank * 0.7);
        const beat = 2.1, turn = Math.floor((k - 1.4) / beat), side = turn % 2 ? 1 : -1, pull = turn >= 0 ? max(0, 1 - ((k - 1.4) % beat) / 0.7) : 0; o.m.arms.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * 0.35 + ((i ? 1 : -1) === side ? 0 : 0) + sin(s.time * 11 + i) * 0.1; a.rotation.x = -pull * ((i ? 1 : -1) === side ? 1.2 : 0.1); });
        if (turn >= o.tugs && k < 9.5) { o.tugs = turn + 1; s.bankRate += side * 0.95; }
        if (k > 1.3 && (abs(s.bank) > 0.72 || s.perch || s.pop > 0.12)) { o.act = 'flung'; o.way = -Math.sign(s.bank || 1); o.since = s.time; o.tell = 'off'; return true; }
        if (k > 10.5) { o.act = 'left'; o.way = 1; o.since = s.time; o.loot.visible = true; o.tell = 'left'; return true; } return false;
      }
      if (o.act !== 'done') { const f = o.act === 'flung' ? 1 : 0.55; set(o.way * k * 9 * f, 1.2 + k * 7 - k * k * 6, 0.3 - k * 3); o.m.rotation.z = k * 7 * f; if (k > 2.4) { o.act = 'done'; o.m.visible = false; o.m.rotation.z = 0; } } return false;
    },
    bump: (o, { add, say }) => { if (o.tell === 'on') say('Monkey! Turn hard to shake him off', 2.6); else if (o.tell === 'off') { add(40); say(Jokes.line('monkey off') + ' +40', 2); play('monkey'); } else { say(Jokes.line('monkey left'), 2.6); play('monkey'); } o.tell = ''; },
    move: (o, t) => { if (o.m && t < 0.05) { o.act = 'wait'; o.m.visible = false; o.m.rotation.z = 0; } }
  });

  // The market comes to you
  add('marketBoat', {
    size: { h: 4.4, r: 2.6 }, bang: 'SPLAT!',
    build: (kit, o, at) => { const { T, MAIN, WHITE, TRIM, INK } = kit, { ball, box, tube, model, person } = Cast(kit), fruit = []; for (let i = 0; i < 15; i++) fruit.push([ball(0.34), (o.look ? [0xf0508a, 0x86c750, TRIM] : [0xff9a3c, MAIN, 0xa8cf4e])[i % 3], (i % 3 - 1) * 0.55, 1.15 + (i % 2) * 0.22, 0.3 + Math.floor(i / 3) * 0.55]); o.all = new T.Group(); at.add(o.all); at.scale.setScalar(1.35); at.rotation.y = -o.heading + 0.5 * Math.sign(o.side);
      model(o.all, [[hull(T, 7, 2.1, 0.9, 0.9, 0.6), o.look ? 0x3a86a8 : 0x9a7048, 0, 0.4, 0], [box(1.8, 0.2, 3.2), 0xc79a55, 0, 0.85, 1.4], ...fruit, ...person({ shirt: o.look ? TRIM : 0x7b57a8, hat: 0xe2c878, face: SKINS[o.look ? 3 : 0], y: 0.85, z: -1.4, hands: [[-0.55, 1.4, 0.3], [0.45, 0.7, 0.5]] }), [tube(0.62, 0.62, 0.06, 12), 0xe2c878, 0, 2.02, -1.4], [tube(0.05, 0.05, 2.6, 5), INK, 0.6, 2.2, -2.4], [new T.ConeGeometry(1.7, 0.7, 8), MAIN, 0.6, 3.6, -2.4], [ball(0.12), WHITE, 0.6, 4, -2.4]]); },
    move: (o, t) => { if (!o.all) return; o.base = o.home.base + sin(t * 1.5 + o.home.z) * 0.1; o.all.rotation.z = sin(t * 1.1) * 0.05; talk(o, t, 'say', Cast.cue(o, t, 3.5) >= 0, 'marketBoat', 5.6, 2.6); }
  });

  // Twelve paddlers, one drummer, right of way
  GATES.dragonBoat = {
    kind: 'hop', edge: -0.7, bake: false, ahead: 'Dragon boat crossing! Hop over it',
    build: (kit, g, at) => {
      const { T, MAIN, WHITE, TRIM, INK } = kit, { ball, box, tube, cone, model, eyes, person } = Cast(kit), GREEN = 0x2f9e6e, top = g.edge, all = new T.Group(), side = q => q.map(([s, c, x = 0, y = 0, z = 0]) => [s, c, x, y, z]); at.add(all);
      const long = new T.BoxGeometry(46, 1.8, 3.4, 23, 1, 2), p = long.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 23; p.setZ(i, p.getZ(i) * (1 - abs(u) ** 5 * 0.7) * (p.getY(i) > 0 ? 1 : 0.6)); p.setY(i, p.getY(i) + abs(u) ** 6 * 1.8); } long.computeVertexNormals();
      const parts = [[long, (x, y, z, c) => c.set(y > 0.85 + abs(x / 23) ** 6 * 1.8 ? TRIM : Math.floor(x / 1.15 + (y > 0 ? 0.5 : 0) + 60) % 2 ? MAIN : 0xf07a3a), 0, 1, 0]]; for (let i = -9; i <= 9; i++) parts.push([cone(0.55, 1.2, 4), i % 2 ? TRIM : GREEN, i * 2.2, 2.3, -1.5]);
      for (let i = 0; i < 9; i++) parts.push(...person({ shirt: i % 2 ? MAIN : WHITE, hat: i % 2 ? TRIM : 0x3a86a8, face: SKINS[i % 4], hands: [[-0.35, 0.7, 0.75], [0.35, 0.45, 0.85]] }).map(([s, c, x = 0, y = 0, z = 0, a, b, d]) => [s.clone().scale(1.45, 1.45, 1.45), c, x * 1.45 - 16 + i * 3.7, y * 1.45 + 2, z * 1.45, a, b, d]));
      // Flags the whole way along, at just the height of your shoes
      for (let x = -20; x <= 20; x += 5) parts.push([tube(0.09, 0.09, top - 1.6, 5), INK, x, (top + 1.6) / 2, -0.9], [box(2.1, 1.3, 0.08), (x / 5) % 2 ? MAIN : TRIM, x + 1.05, top - 0.7, -0.9]);
      const head = (s, c, x, y, z, ...r) => [s, c, x + 23.6, y + 4.6, z, ...r]; parts.push([tube(0.95, 1.4, 4.4, 8), GREEN, 22.6, 3.2, 0, 0, 0, -0.35], head(ball(1.6, 1.25, 0.95, 1), GREEN, 0.6, 1, 0), head(ball(1.05, 1.5, 0.6, 1), GREEN, 2.3, 0.75, 0), head(box(2.4, 0.35, 1.5), MAIN, 2.2, 0, 0, 0, 0, -0.2), ...[-1, 1].flatMap(s => [head(ball(0.55), WHITE, 0.9, 2.1, s * 0.75), head(ball(0.27), INK, 1.25, 2.2, s * 0.95), head(cone(0.3, 2.4, 5), TRIM, -0.7, 2.9, s * 0.8, 0, 0, 0.5), head(cone(0.14, 0.7, 4), WHITE, 2.8, 0.25, s * 0.55, PI), head(ball(0.22), INK, 3.6, 1.15, s * 0.4)]), [cone(1, 5, 5), GREEN, -23.4, 4, 0, 0, 0, 0.6], [cone(0.8, 2.4, 4), TRIM, -25, 6.2, 0, 0, 0, 0.9], [tube(1, 1, 1.2, 10), MAIN, 19, 2.8, 0], [tube(1.04, 1.04, 0.16, 10), WHITE, 19, 3.4, 0]);
      model(all, parts); const oars = model(all, Array.from({ length: 9 }, (_, i) => [cord(T, 0.09, [-16 + i * 3.7, 1.8, 0], [-16 + i * 3.7, -2.6, 0.9]), INK]).concat(Array.from({ length: 9 }, (_, i) => [box(0.7, 1.5, 0.12), TRIM, -16 + i * 3.7, -2.6, 0.9, -0.2])), 0, 2, 2.1);
      const mesh = all.children[0].children.find(o => o.isMesh); mesh.onBeforeRender = () => { const t = kit.art.clock.value; all.position.y = abs(sin(t * 3)) * -0.16; all.position.x = sin(t * 0.4) * 1.5; oars.rotation.z = sin(t * 6) * 0.42; oars.position.y = 2 + cos(t * 6) * 0.3; }; far(kit, g, at, 800, 60);
    }
  };

  // Somebody's dinner plans, on poles
  GATES.liftNet = { closeCall: true,
    kind: 'dive', deep: true, edge: 5.6, bake: false, ahead: 'Big fishing net ahead. Dive under it',
    build: (kit, g, at) => { const { T, MAIN, WHITE, TRIM, INK } = kit, { model, box, ball, cone, tube, person } = Cast(kit), W = 21, D = 5, sag = (x, z) => g.edge + 0.35 + 2.6 * (x / W) ** 2 + 0.5 * (z / D) ** 2, rope = [], parts = []; for (let i = -7; i <= 7; i++) { const x = i * 3; rope.push([cord(T, 0.06, [x, sag(x, -D), -D], [x, sag(x, D), D]), WHITE]); } for (let z = -D; z <= D; z += 2.5) for (let i = -7; i < 7; i++) rope.push([cord(T, z % 5 ? 0.06 : 0.14, [i * 3, sag(i * 3, z), z], [i * 3 + 3, sag(i * 3 + 3, z), z]), z % 5 ? WHITE : TRIM]);
      const up = g.edge + 17; for (const a of [-1, 1]) for (const b of [-1, 1]) parts.push([cord(T, 0.2, [a * W, sag(W, D), b * D], [a * 1.5, up, 0]), BAMBOO]); parts.push([cord(T, 0.3, [0, up, 0], [W + 16, 3, 0]), BAMBOO], [cord(T, 0.3, [-1.5, up, 0], [1.5, up, 0]), INK], [cord(T, 0.45, [W + 16, -3, 3], [W + 16, 9, 0]), BAMBOO], [cord(T, 0.45, [W + 16, -3, -3], [W + 16, 9, 0]), BAMBOO], [box(9, 0.4, 7), 0xb98a5c, W + 20, 3, 0], ...[-3, 3].flatMap(x => [-2.6, 2.6].map(z => [tube(0.2, 0.2, 6, 5), 0x7b5c43, W + 20 + x, 0.2, z])), [new T.ConeGeometry(4.6, 2.4, 4), 0xc79a55, W + 21.5, 7.6, 0, 0, PI / 4], [box(4, 2.6, 4), 0x9fc9b4, W + 21.5, 4.6, 0], ...person({ shirt: MAIN, hat: 0xe2c878, hands: [[-0.5, 1.5, 0.2], [0.5, 1.5, 0.2]] }).map(([s, c, x = 0, y = 0, z = 0, ...r]) => [s.clone().scale(1.7, 1.7, 1.7), c, x * 1.7 + W + 16.8, y * 1.7 + 3.7, z * 1.7 + 2, ...r]));
      model(at, [...rope, ...parts]); const fish = [-6, -1, 4, 8].map((x, i) => model(at, [[ball(0.6, 1.7, 0.9, 0.5), [0xff9a3c, 0x5fb7c9, TRIM, 0xf0508a][i], 0, 0, 0], [cone(0.5, 0.9, 4), INK, -1.2, 0, 0, 0, 0, -PI / 2], [ball(0.16), WHITE, 0.6, 0.15, 0.26]], x, sag(x, 0) + 0.8, i % 2)); const mesh = fish[0].children.find(o => o.isMesh); mesh.onBeforeRender = () => { const t = kit.art.clock.value; fish.forEach((f, i) => { f.position.y = sag(f.position.x, 0) + 0.7 + abs(sin(t * 7 + i * 2)) * 0.8; f.rotation.z = sin(t * 14 + i * 2) * 0.7; }); }; far(kit, g, at, 800, 60); }
  };

  // Sets off remarks and sounds as you go by: { does: key for the words, sound, up, across, secs }
  add('towerCue', { ...ghost, build: () => {}, move: (o, t) => { const now = Cast.cue(o, t, o.secs || 3) >= 0; if (!Cast.once(o, t, 'did', now)) return; if (o.sound) play(o.sound); if (o.quip) return void globalThis.sendIt?.quip?.(Jokes.line(o.does), 2.4); const [x, z] = across(o, o.across || 0); Comic.bubble(Jokes.line(o.does), { x: o.x + x, y: o.base + (o.up || 5), z: o.z + z }, 2.8); } });

  for (const [why, list] of Object.entries({
    towerRock: [['Limestoned', 'The rock has been there 300 million years. Stay on the diamonds.'], ['Off the beaten path', 'And onto the unbeaten rock. Stay near the diamonds.'], ['New cave entrance', 'Pilot-shaped. Small pulls in tight places.'], ['Rock climbing, briefly', 'Small pulls near the walls, and follow the diamonds.']],
    karst: [['It didn\'t move', 'They never do. The diamonds go around the towers.'], ['Tower: 1, power: 0', 'Follow the diamonds around the towers.'], ['Hugged a landmark', 'Now it\'s on the postcard. Follow the diamonds around the towers.'], ['You were warned by the entire tower', 'Follow the diamonds. They go around it.']],
    dawnBalloon: [['Popped in to say hello', 'Balloons have the right of way. Stay on the diamonds.'], ['Sunrise tour, one extra guest', 'Stay on the diamonds, away from the balloons.']],
    bambooBridge: [['Toll: one paramotor', 'Pull both toggles about a second before the bridge to hop over it.'], ['The chickens saw everything', 'Pull both about a second before the bridge.'], ['Bamboozled', 'Pull both toggles about a second before the bridge to hop over it.']],
    tuber: [['Wet and wild', 'You were the wild part. Follow the diamonds around the tubes.'], ['Spilled his coconut', 'He\'ll never forget it. Follow the diamonds around the tubes.'], ['Shared a tube', 'It was a single. Follow the diamonds around it.']],
    caveTeeth: [['Flossed the cave', 'Pull both toggles early, then let go fast to dive under the teeth.'], ['Chewed', 'Pull both early, then let go fast. The dive comes from letting go.'], ['It took a million years to grow that', 'Pull both early, then let go fast to dive under.']],
    longtail: [['Shortened a longtail', 'Follow the diamonds around the boats.'], ['Two engines, no brakes', 'Follow the diamonds around the boats.'], ['Prow and prejudice', 'Follow the diamonds around the boats.']],
    junk: [['Junk male', 'Or female. Follow the diamonds around the sails.'], ['Sail on sail', 'Follow the diamonds around the big red ones.'], ['You\'re the figurehead now', 'Follow the diamonds around the ship.']],
    monkeyBridge: [['Dropped in on the committee', 'Pull both toggles early, then let go fast to dive under the bridge.'], ['The monkeys gave it a 4', 'Pull both early, then let go fast. The dive comes from letting go.'], ['Tangled, with witnesses', 'Pull both toggles early, then let go fast to dive under.']],
    marketBoat: [['Fruit salad', 'Follow the diamonds around the market boats.'], ['You break it, you buy it', 'That\'s forty mangoes. Follow the diamonds around the boats.'], ['Express checkout', 'Follow the diamonds around the market boats.']],
    dragonBoat: [['Slain by a dragon', 'Pull both toggles about a second before the boat to hop over it.'], ['They needed a tenth paddler', 'Pull both about a second before the boat.'], ['Lost by a nose', 'A big wooden one. Pull both about a second before it to hop over.']],
    liftNet: [['Catch of the day', 'Too small. They threw you back. Pull both early, then let go fast to dive under.'], ['Net loss', 'Pull both toggles early, then let go fast to dive under the net.'], ['Served with lemon', 'Pull both early, then let go fast. The dive comes from letting go.']]
  })) Jokes.crashes(why, list);
  for (const [who, list] of Object.entries({
    buffalo: ['You\'re standing in my lunch', 'I give it a six', 'Third one today', 'Wrong end of the leafblower, friend', 'My calf launches better'],
    dawnBalloon: ['We paid extra for quiet', 'Can you steer? We can\'t steer', 'Is he allowed to do that?', 'Champagne?', 'Which way are we going? Same!', 'Our seat is a basket and yours is worse'],
    scooter: ['After you!', 'Express poultry. No stopping.', 'Six chickens, one helmet', 'The bridge holds one idiot at a time', 'You first. I insist.'],
    tuber: ['Is this the lazy river?', 'I got in on Tuesday', 'You\'re harshing the float', 'Can you top this up?', 'Which way is the bus?', 'No motor. No worries.'],
    cliffJumper: ['WATCH THIS!', 'CANNONBALL!', 'My mom says no!', 'For science!'], 'jumper after': ['Did you SEE that?', 'You blinked, didn\'t you', 'I lost my shorts', 'Again!'],
    bats: ['Rush hour', 'They use sonar. You use hope.', 'They live upside down. You\'re close.', 'Good hair day: over', 'Nobody told them it\'s daytime'],
    cave: ['It smells like bats and decisions', 'Your motor sounds huge in here', 'Hello? (hello, hello...)', 'Do not sneeze', 'Night flying. Sort of.', 'Glowworms! Don\'t ask what that is.'],
    lagoon: ['Nobody knows about this place', 'And now the whole internet will', 'Shhh. It\'s a secret lagoon.', 'You found it. Tell everyone.'], bay: ['Okay. Wow.', 'That\'s the desktop wallpaper', 'Try not to hit any of it', 'You could just live here'],
    longtail: ['My engine is on a STICK', 'Mine\'s louder!', 'Tour? Good price!', 'Nice motor. Where\'s the boat?', 'We go same way! No? Okay!'],
    junk: ['Ahoy, laundry!', 'Sunset cruise. No splashing.', 'We have a buffet and you do not', 'Red sails, right of way', 'Is that a CHAIR?'],
    monkey: ['Mine now', 'I drive', 'What does this string do?', 'Ooh, buttons', 'Where\'s the snack drawer?', 'Take me to the bananas'], 'monkey off': ['Eject! Eject!', 'He\'s fine. He landed on his ego.', 'Passenger has disembarked', 'One star, he says'], 'monkey left': ['He took your sandwich', 'He\'s got your lunch and your dignity', 'Snack tax: paid', 'He says you turn like a bus'],
    gang: ['Boarding pass?', 'Snack inspection!', 'Pull over. Snack check.', 'He looks like he has a banana', 'Get him, Kevin'],
    village: ['Shoes off, please!', 'Speed limit is ONE', 'You\'re dripping on the porch', 'The street is wet. It\'s always wet.', 'Third door on the left!'],
    marketBoat: ['Mango? Mango! MANGO!', 'No free samples in midair', 'Two for one! Stop! Two for one!', 'You smell like gasoline. Have a lime.', 'Mind the pineapples!'],
    drummer: ['STROKE! STROKE! DUCK!', 'WE DO NOT STOP!', 'Row faster, it\'s got a propeller!', 'Is that thing in our race?'], netMan: ['Up or down? You said up!', 'I\'m not raising it for one', 'Don\'t you dare. I just got a fish.', 'Low bridge! I mean net!'],
    'clear bambooBridge': ['Cluck of approval', 'Toll dodged', 'Nice hop!', 'The chickens applauded'], 'clear caveTeeth': ['Not even a nibble', 'Down the hatch', 'It didn\'t chew', 'Open wide!'], 'clear monkeyBridge': ['Under the management', 'They\'re counting. One is missing.', 'Nice dive! Check your pockets'], 'clear dragonBoat': ['Not today, dragon', 'They never missed a beat', 'Nice hop!', 'How to clear your dragon'], 'clear liftNet': ['The one that got away', 'Off the menu', 'Nothing but not net']
  })) Jokes.lines(who, list);
  Jokes.lines('quiet towers', ['Every tower has a name. They\'re all "big rock".', 'Humidity: soup', 'The rice was here first', 'Something in the jungle just laughed at you', 'Nice of someone to put all these pointy things here', 'The brochure said "relaxing"', 'Sweat is just your body foot dragging', 'Somewhere a rooster is wrong about the time', 'You could land on that one. Once.', 'Prop wash: also good for laundry', 'The mist will burn off. So will your nose.', 'It took the rain ages to carve this. You have a time bonus.', 'Best parking in the bay: none']);

  let ready = false;
  News.on('start', () => {
    if (ready || !globalThis.Sound) return; ready = true;
    Sound.add('monkey', (n, t) => [[0, 'oo'], [0.2, 'oo'], [0.42, 'ah'], [0.58, 'ah'], [0.74, 'ah']].forEach(([d, say], i) => n.voice(t + d, [[0, 330 + i * 45], [0.05, 460 + i * 70], [0.13, 360 + i * 40]], say === 'oo' ? [[480, 1], [900, 0.5]] : [[1000, 1, 4], [1700, 0.7], [3000, 0.4]], { vol: 0.4, breath: 0.15, attack: 0.015 })));
    Sound.add('bats', (n, t) => { for (let i = 0; i < 26; i++) { n.hiss(t + i * 0.07 + Math.random() * 0.03, 0.05, 900 + Math.random() * 900, 500, { vol: 0.13 }); if (i % 3 === 0) n.tone(t + i * 0.07, [[0, 3600 + Math.random() * 900], [0.05, 3000]], { vol: 0.035 }); } });
    Sound.add('drum', (n, t) => [0, 0.42, 0.84, 1.05, 1.26, 1.68, 2.1].forEach((d, i) => { n.struck(t + d, i % 3 ? 235 : 195, [[1, 1, 0.3], [1.59, 0.6, 0.2], [2.3, 0.4, 0.13]], { vol: 0.4 }); n.hiss(t + d, 0.04, 1300, 700, { vol: 0.25, attack: 0.001 }); }));
    Sound.add('putter', (n, t) => { for (let i = 0; i < 20; i++) { const v = Math.sin((i + 1) / 21 * Math.PI); n.tone(t + i * 0.085, [[0, 175 + (i % 2) * 20], [0.06, 105]], { type: 'square', vol: 0.09 * v, low: 1500 }); n.hiss(t + i * 0.085, 0.04, 900, 600, { vol: 0.08 * v }); } });
    Sound.add('caveEcho', (n, t) => [0.26, 0.15, 0.08, 0.04].forEach((v, i) => { n.tone(t + i * 0.36, [[0, 300], [0.1, 450], [0.26, 360]], { vol: v }); n.tone(t + 0.9 + i * 0.3, [[0, 1500], [0.05, 900]], { vol: v * 0.4 }); }));
  });
}
