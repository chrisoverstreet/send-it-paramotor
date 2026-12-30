// Red rock canyon: run off a mesa at the end of the day, fall over the rim to a green river, squeeze through a slot canyon,
// come out under a giant arch as a storm passes, then climb back out and land on top of a mesa.
// Rock, river, weather and scenery are here; what you dodge is in obstacles/canyon.js.
{
  const BEND = [[-330, 0], [-480, 30], [-640, -32], [-800, 26], [-960, -20], [-1110, 14], [-1185, 0], [-1250, 9], [-1315, -8], [-1380, 6], [-1440, -5], [-1510, 0], [-1630, 26], [-1770, -26], [-1910, 14], [-2050, 0]];
  // Height of the line at each z
  const LINE = [[60, 61], [-35, 62], [-100, 71], [-215, 77], [-310, 77], [-575, 13], [-665, 13], [-705, 1.3], [-775, 1.3], [-820, 12.5], [-1120, 12.5], [-1180, 15], [-1450, 15], [-1510, 13], [-1625, 13], [-1665, 1.3], [-1735, 1.3], [-1785, 12.5], [-1870, 12.5], [-2110, 49], [-2700, 49]];
  // The ground under it: two steps down off the mesa, river banks, the dry floor of the slot, and the mesa at the end
  const FLOOR = [[-236, 60], [-250, 33], [-284, 29], [-300, 2.6], [-1140, 2.6], [-1175, 4], [-1470, 4], [-1500, 2.6], [-2062, 2.6], [-2078, 40]];
  // How high the walls go, how far out they stand, and how open the canyon is (0: a slot with sheer sides)
  const RIM = [[-236, 60], [-420, 72], [-900, 80], [-1500, 86], [-1880, 76], [-2070, 40]];
  const WIDE = [[-240, 62], [-430, 46], [-900, 42], [-1090, 42], [-1165, 17], [-1465, 17], [-1530, 62], [-1650, 58], [-1760, 42], [-1900, 44], [-2060, 60]];
  const OPEN = [[-1090, 1], [-1160, 0], [-1470, 0], [-1525, 1]];
  const RIVER = [[-290, 0], [-350, 1], [-1100, 1], [-1150, 0], [-1490, 0], [-1525, 1], [-2066, 1], [-2070, 0]];
  const SLOT = [-1150, -1190, -1440, -1500], RAIN = [-1510, -1600, -1850, -1990];
  // Layers of rock, from the river up: [top, color]
  const LAYERS = [[13, 0xa04c46], [16, 0xe3a07c], [36, 0xc95f45], [39.5, 0xf2cba0], [55, 0xd97650], [58, 0x9a4a4c], [69, 0xe59168], [999, 0xf4d3a6]];
  const C = {
    ink: 0x3a2145, haze: [0xf2b8a2, 0xffdc9a], sky: [0xf3a792, 0xb07aa6, 0x5b5596], cloud: [0xffe3c8, 0xc98fa8], sun: 0xfff2c8, mist: 1350, shade: [0.5, 0.4, 0.68],
    ridges: [0xd99aa6, 0xb27c9c, 0x8a6592], land: [0xe39a6c, 0xdf9468, 0xeeb384, 0xf0bd8c, 0xa8624f, 0xc95f45], patch: [0.95, 0.93, 0.95],
    water: [0x9fcfa0, 0x3f8f7c, 0xfdf6e2], bark: 0x74504a, trees: [[0xb7bf57, 0x9db457, 0xd3bd52, 0x86a758, 0xe2a848], [0x5b7f62], [0x9dbb58], [0x9aa98a, 0x8b9c7f, 0xb3b592]],
    grass: [0xb99a62, 0xa9a77c], reeds: [0x9cae62, 0xc4b765], flowers: [0xfff4e2, 0xf2b632, 0xe85d5a], props: [0xd2483c, 0xfff1dc, 0x8b6b74, 0xf5b83a], gem: [0xffe03a, 0xf0328a]
  };

  addLevel('canyon', {
    name: 'Red rock canyon', order: 7, blurb: 'Tall walls, tight turns, somebody\'s 4x4.', ending: 'Out of the canyon', fly: 'Fly the canyon', colors: C, plants: false, pose: p => p.z < -1580,
    picture: '<rect width="160" height="90" fill="#b98ab0"/><path d="M0 40h160v50H0z" fill="#f3b094"/><circle cx="80" cy="50" r="13" fill="#fff0c0"/><path d="M0 90V16h30l4 20 9 4 5 30 10 20zM160 90V10h-26l-6 24-10 5-4 32-12 19z" fill="#c95f45" stroke="#3a2145" stroke-width="2.5"/><path d="M0 34h33l2 5H0zM160 30h-31l-2 6h33z" fill="#f2cba0"/><path d="M40 78q4-52 40-52t40 52h-13q-3-38-27-38T53 78z" fill="#d97650" stroke="#3a2145" stroke-width="2.5"/><path d="M58 90q10-14 22-16 14 2 22 16z" fill="#4f9f86" stroke="#3a2145" stroke-width="2"/>',
    // A lonesome whistle over a slow gallop
    music: { bpm: 104, pluck: 'guitar', voice: 'sine', bass: 'triangle', chords: 'Am Am F G Am Am Dm E F G Am Am F G E E', roll: [0, 2, 3, 2, 1, 2, 3, 2],
      lead: 'a4 - - - e5 - - d5 e5 - - - - - - - | c5 - d5 - c5 - a4 - - - - - - - - - | a4 - c5 - f5 - - e5 c5 - - - - - - - | d5 - - c5 b4 - g4 - - - - - - - - - | a4 - - - e5 - - g5 a5 - - - - - - - | g5 - e5 - d5 - c5 - a4 - - - - - - - | f5 - - e5 d5 - - f5 a5 - - - - - - - | ab5 - - - e5 - - - b4 - - - - - - - | c5 - - a4 c5 - f5 - a5 - - - g5 - - - | b4 - - g4 b4 - d5 - g5 - - - f5 - - - | e5 - - - c5 - a4 - e5 - - - - - - - | a5 - g5 - e5 - d5 - c5 - a4 - - - - - | f5 - - - e5 - c5 - a4 - - - - - - - | g5 - - - d5 - b4 - g4 - - - - - - - | ab4 - b4 - e5 - - - d5 - - - b4 - - - | e4 - - - e5 - - - - - - - - - - -' },
    course: ({ smooth }) => {
      const bend = z => at(BEND, z), lean = z => 1 / Math.hypot(1, (bend(z + 2) - bend(z - 2)) / 4), lineY = z => at(LINE, z);
      // Where the foot of the wall is on each side. Corners stick out and hollows cut in, less so in the slot.
      const foot = (z, side) => at(WIDE, z) + (0.25 + 0.75 * at(OPEN, z)) * (3.6 * Math.sin(z * 0.047 + side * 2) + 2.4 * Math.sin(z * 0.113 + side * 4 + 1)) + (z > -430 ? 6 * Math.sin(z * 0.03 + side) * smooth(-430, -300, z) : 0);
      const height = (x, z) => {
        const off = x - bend(z), d = Math.abs(off) * lean(z), side = off < 0 ? -1 : 1, open = at(OPEN, z), low = at(FLOOR, z), H = Math.max(0, at(RIM, z) - low), W = foot(z, side), ledge = 2 + 7 * open;
        const bed = at(RIVER, z), wall = 0.16 * open * smooth(W - 15 * open - 0.01, W, d) + (0.56 - 0.16 * open) * ramp(W, W + 2.5, d) + 0.05 * ramp(W + 2.5, W + 2.5 + ledge, d) + 0.39 * ramp(W + 2.5 + ledge, W + 5 + ledge, d);
        const top = smooth(W + 20, W + 130, d) * (2.5 * Math.sin(x * 0.021 + z * 0.013) + 2 * Math.sin(z * 0.031 - x * 0.008)) - 14 * smooth(260, 700, d);
        return low - bed * (low + 3.4) * (1 - smooth(13.5, 20, d)) + H * wall + top;
      };
      const fine = []; for (let z = 40; z > -2480; z -= 1) fine.push([bend(z), lineY(z), z]);
      return {
        loop: false, bend, fine, height, foot, lean, open: z => at(OPEN, z), rim: z => at(RIM, z), water: true, waterFrom: -300, start: { x: 0, z: 0, ground: true }, finish: -2235, finishBase: 40, landing: { from: 60, to: 240, top: 40 }, firstGem: -82, par: 285,
        gates: [{ type: 'hopCloud', name: 'cloud1', z: -290 }, { type: 'diveCloud', name: 'cloud2', z: -620 }, { type: 'highline', name: 'highline', z: -950 }, { type: 'winchCable', name: 'winch', z: -1075 },
          { type: 'boulders', name: 'boulders', z: -1405 }, { type: 'ramBridge', name: 'rams', z: -1850 }, { type: 'rimFin', name: 'rim', z: -2140 }],
        rings: [{ z: -200 }, { z: -400 }, { z: -495 }, { z: -665 }, { z: -740, up: 1 }, { z: -1020 }, { z: -1195 }, { z: -1545 }, { z: -1700, up: 1 }, { z: -1915 }, { z: -2050 }, { z: -2195, up: 1 }],
        wingRows: [{ z: -170, side: 0 }, { z: -355, side: 6.5 }, { z: -550, side: -7.5 }, { z: -665, side: -6 }, { z: -905, side: 6 }, { z: -1150, side: 0 }, { z: -1560, side: 0 }, { z: -1605, side: 7 }, { z: -1755, side: 6 }, { z: -1955, side: -6.5 }, { z: -2020, side: 6 }],
        obstacles: [
          ...(OBSTACLES.neighbor ? [{ type: 'neighbor', z: -1480, who: 'camp' }, { type: 'neighbor', z: -1635, who: 'nap' }] : []),   // someone's quiet afternoon: hop over it
          { type: 'canyonWall', z: -1000 }, { type: 'pilot', z: -462, side: -9, look: 1, says: 'Your car is still running!' },
          { type: 'raft', z: -712, side: 7 }, { type: 'raft', z: -770, side: -7, look: 1 },
          { type: 'balancedRock', z: -832, side: 7 }, { type: 'balancedRock', z: -880, side: -7, h: 19 },
          { type: 'highliner', z: -950 }, { type: 'ropeSwing', z: -1012 }, { type: 'stuckTruck', z: -1075 },
          { type: 'tumbleweed', z: -1232, side: 4.5 }, { type: 'tumbleweed', z: -1282, side: -4.5, beat: 1 }, { type: 'tumbleweed', z: -1334, side: 4.5, beat: 2 },
          { type: 'boulderRoll', z: -1405 }, { type: 'archPicnic', z: -1545 },
          { type: 'raft', z: -1672, side: -7.5, look: 2 }, { type: 'roadrunner', z: -1730, side: 21 }, { type: 'pilot', z: -1995, side: 9, look: 0, says: 'Is this the way out?' },
          { type: 'duel', z: -1850 }, { type: 'wingtip', z: -375, side: 1 }, { type: 'wingtip', z: -1925, side: -1 }, { type: 'canyonCue', does: 'thunder', z: -1590 }, { type: 'canyonCue', does: 'echo', z: -1215 }, { type: 'canyonCue', does: 'thunder', z: -1770 },
          // Red rock, fat tires (obstacles/rides.js)
          { type: 'ride', on: 'bike', z: -70, side: 12, go: 6, look: 1, says: 'ride bike' }, { type: 'ride', on: 'board', z: -150, side: -13, round: 6, look: 4, says: 'ride board' }
        ]
      };
    },

    dress: kit => {
      const { T, art, toon, join, lump, rnd, smooth, course, group, height, show, INK, MAIN, WHITE, TRIM } = kit, { bend, foot, lean, open, rim } = course, N = v => v.toFixed(4);
      const tone = h => { const c = new T.Color(h); return `vec3(${N(c.r)},${N(c.g)},${N(c.b)})`; };
      course.show = show;

      // One material for all the rock. Anything steep shows its layers and long dark streaks; anything flat is sand.
      const strata = LAYERS.slice(1).map(([, c], i) => `rock=mix(rock,${tone(c)},step(${N(LAYERS[i][0])},y));`).join('');
      const rockCode = drop => `vec3 face=normalize(cross(dFdx(spot),dFdy(spot)));float up=abs(face.y),wide=texture2D(noise,spot.xz*.006).r,fine=texture2D(noise,spot.xz*.05+spot.y*.02).g;
        float y=spot.y-${N(drop)}+(wide-.5)*7.+(fine-.5)*1.2;vec3 rock=${tone(LAYERS[0][1])};${strata}
        rock*=1.-.09*step(.5,fract(y*.21));
        float run=(spot.x+spot.z)*.055,streak=texture2D(noise,vec2(run,spot.y*.004+.2)).b*.6+texture2D(noise,vec2(run*.23,.7)).g*.4;
        rock=mix(rock,rock*vec3(.62,.5,.62),smoothstep(.56,.575,streak)*step(14.,spot.y));
        float steep=1.-smoothstep(.66,.7,up);diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(.93,.9,.93),vec3(1.),smoothstep(.495,.505,wide*.7+fine*.3)),rock,steep);
        float slot=smoothstep(${N(-SLOT[0])},${N(-SLOT[1])},-spot.z)*(1.-smoothstep(${N(-SLOT[2])},${N(-SLOT[3])},-spot.z))*step(spot.y,95.);
        diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.66,.47,.6),vec3(1.08,.92,.8),smoothstep(6.,46.,spot.y)),slot);`;
      const stone = art.redRock = toon({ vertexColors: true, flatShading: true, dots: 0.8, extra: rockCode(0) }), far = toon({ vertexColors: true, flatShading: true, dots: 0.8, extra: rockCode(62) });

      // Loose rock carries its layers with it, even while it rolls
      art.banded = toon({ color: 0xffffff, flatShading: true, extra: `float ly=spot.y*1.15+(texture2D(noise,spot.xz*.05+.1).r-.5)*1.6,k=sin(ly)+.5*sin(ly*2.4+1.);diffuseColor.rgb=k>.85?${tone(0xf2cba0)}:k>.1?${tone(0xd97650)}:k>-.8?${tone(0xc95f45)}:${tone(0x9a4a4c)};` });

      // The engine's land has its corners in the wrong places for cliffs, so lay our own with a corner on every edge
      const field = group.children[0], rows = [...kit.steps(620, 200, 30), ...kit.steps(192, -2504, 8), ...kit.steps(-2540, -4300, 60)], p = [], col = [], index = [], cc = new T.Color();
      const sand = new T.Color(C.land[0]), pale = new T.Color(C.land[3]), sage = new T.Color(0xc79f72), mud = new T.Color(C.land[4]), bank = new T.Color(0xf0c492); let n = 0;
      rows.forEach((z, r) => {
        const half = side => { const W = foot(z, side), o = open(z), l = 2 + 7 * o, near = [8, 13, 17, 20.5].map((v, i) => Math.min(v, W - 15 * o - 0.4 * (4 - i))); return [...near, W - 15 * o - 0.1 * (1 - o), W - 7 * o - 0.05 * (1 - o), W, W + 2.5, W + 2.5 + l, W + 5 + l, W + 11 + l, W + 34, W + 80, W + 150, 330, 560, 900, 1600]; };
        const line = [...half(-1).reverse().map(d => -d), 0, ...half(1)]; n = line.length;
        line.forEach((d, i) => {
          const x = bend(z) + d / lean(z), y = height(x, z), far = Math.abs(d); p.push(x, y, z);
          cc.copy(sand).lerp(pale, smooth(30, 62, y)).lerp(sage, 0.6 * smooth(0.1, 0.5, Math.sin(x * 0.03) * Math.sin(z * 0.023 + 1))); if (y < 5 && z < -300) cc.lerp(bank, 1 - smooth(1.6, 4, y)).lerp(mud, 1 - smooth(-1.2, 0.6, y)); col.push(cc.r, cc.g, cc.b);
          if (r && i) { const k = r * n + i; index.push(k - n - 1, k, k - 1, k - n - 1, k - n, k); }
        });
      });
      const land = new T.BufferGeometry(); land.setAttribute('position', new T.Float32BufferAttribute(p, 3)); land.setAttribute('color', new T.Float32BufferAttribute(col, 3)); land.setIndex(index); land.computeVertexNormals();
      field.geometry.dispose(); field.geometry = land; field.material = stone;

      // Buttes standing on the plains above, all one shape
      const butte = (x, z, r, tall, turn) => {
        const base = height(x, z) - 12, rings = [[1.75, 0], [1.25, 0.3], [1, 0.34], [0.94, 0.68], [0.8, 0.7], [0.76, 1], [0, 1.02]], m = 11, a = [], idx = [];
        rings.forEach(([k, y], j) => { for (let i = 0; i <= m; i++) { const t = i / m * 6.283, w = 1 + 0.16 * Math.sin(t * 2 + turn) + 0.1 * Math.sin(t * 5 + turn * 3); a.push(Math.cos(t) * r * k * w * 1.25, base + y * tall, Math.sin(t) * r * k * w); if (j && i) { const q = j * (m + 1) + i; idx.push(q - m - 2, q - 1, q, q - m - 2, q, q - m - 1); } } });
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return [f, C.land[3], x, 0, z];
      };
      const buttes = join([[-210, -330, 42, 75], [260, -470, 60, 105], [-330, -700, 75, 120], [300, -900, 60, 90], [-300, -1180, 60, 100], [330, -1380, 80, 125], [-340, -1640, 70, 105], [290, -1800, 50, 90], [-190, -2230, 34, 85], [210, -2330, 46, 105], [-330, -2560, 80, 120], [90, -2760, 60, 125], [-60, -3050, 70, 95], [420, -2720, 95, 140], [-560, -2100, 100, 130], [600, -2100, 90, 120], [330, -120, 60, 80], [-380, -60, 70, 95]].map(([x, z, r, h], i) => butte(x + bend(z), z, r, h, i * 1.7)));
      group.add(new T.Mesh(buttes, far), new T.Mesh(buttes, art.outline(0.003, { most: 1.8 })));

      // Rock jammed between the walls high over the slot, and light coming down in slabs
      const jam = [-1212, -1262, -1318, -1368, -1428].map((z, i) => [lump(19, 1, 0.18, 0.26 + i % 2 * 0.1), 0xb4544a, bend(z), 39 + (i * 7 % 11), z, 0, i * 1.3, i % 2 ? -0.16 : 0.2]);
      const wedge = join(jam), jammed = new T.Mesh(wedge, stone); jammed.castShadow = true; group.add(jammed, new T.Mesh(wedge, art.outline(0.0036, { most: 0.6 }))); show(jammed, -1e9, 700);
      const beams = []; [-1240, -1296, -1350, -1420].forEach((z, i) => beams.push([new T.PlaneGeometry(9 + i % 2 * 5, 74), WHITE, bend(z) + (i % 2 ? 4 : -5), 38, z, 0, i % 2 ? 0.4 : -0.3, 0.3]));
      const shafts = new T.Mesh(join(beams), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { clock: art.clock }, vertexShader: 'varying vec3 w;varying float far;void main(){w=position;vec4 p=modelViewMatrix*vec4(position,1.);far=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: `uniform float clock;varying vec3 w;varying float far;void main(){gl_FragColor=vec4(${tone(0xffe0a0)},(.13+.05*sin(w.x*1.7+clock*.4))*smoothstep(5.,34.,w.y)*smoothstep(4.,26.,far)*(1.-smoothstep(160.,260.,far)));}` }));
      shafts.renderOrder = 4; group.add(shafts); show(shafts, -1e9, 260);

      // Rock swept along a path, for arches and bridges: path(t) gives [x, y, z], thick(t) the half-thickness
      const sweep = art.sweepRock = (path, thick, steps = 18, sides = 8, tall = 1) => {
        const a = [], idx = [], A = new T.Vector3(), B = new T.Vector3(), U = new T.Vector3(), Z = new T.Vector3(0, 0, 1);
        for (let i = 0; i <= steps; i++) { const t = i / steps, c = path(t); A.set(...path(Math.min(1, t + 0.01))).sub(B.set(...path(Math.max(0, t - 0.01)))).normalize(); U.crossVectors(Z, A).normalize();
          for (let k = 0; k <= sides; k++) { const q = (k % sides) / sides * 6.283 + 0.39, r = thick(t) * (1 + 0.13 * Math.sin(i * 1.9 + (k % sides) * 2.6)), u = Math.cos(q) * r * tall, v = Math.sin(q) * r; a.push(c[0] + U.x * u, c[1] + U.y * u, c[2] + v + U.z * u); if (i && k) { const j = i * (sides + 1) + k; idx.push(j - sides - 2, j, j - 1, j - sides - 2, j - sides - 1, j); } } }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return f;
      };
      const rockAt = (shapes, x, z, turn, far = 1100) => { const g = join(shapes.map(s => [s, C.land[3]])), o = new T.Group(), body = new T.Mesh(g, stone); body.castShadow = true; o.add(body, new T.Mesh(g, art.outline(0.0036, { most: 0.6 }))); o.position.set(x, 0, z); o.rotation.y = turn; group.add(o); o.updateMatrixWorld(true); return show(o, -1e9, far); };
      // The giant arch, and a little one behind it that is doing its best
      { const z = -1545, p0 = course.near(bend(z), z), arc = (w, h, thin) => t => { const a = t * Math.PI; return [-Math.cos(a) * w + 3 * Math.sin(a * 3), Math.max(0, Math.sin(a)) ** 0.62 * h - 4, 2 * Math.sin(a * 2)]; };
        rockAt([sweep(arc(35, 56), t => 5.6 + 6 * Math.abs(t - 0.45) ** 1.3 * 2, 26, 9)], bend(z), z, -p0.heading, 1300);
        rockAt([sweep(arc(13, 27), t => 3 + 3 * Math.abs(t - 0.5), 14, 7)], bend(-1590) - 40, -1590, 0.7); }

      // Trees: cottonwoods by the river, junipers and sage up top
      const woods = [[], [], [], []], tufts = [[], [], []];
      for (let i = 0; i < 1500; i++) { const z = -330 - rnd() * 1700; if (open(z) < 0.9 || (z < -920 && z > -975) || (z < -1035 && z > -1100)) continue; const s = rnd() < 0.5 ? -1 : 1, W = foot(z, s), d = 21.5 + rnd() ** 1.6 * (W - 26), x = bend(z) + s * d / lean(z), y = height(x, z); if (y < 1.9 || y > 9 || Math.sin(z * 0.043 + s * 2) + rnd() < 0.7) continue; if (woods[0].length < 115) woods[0].push({ x, y: y - 0.3, z, size: 0.75 + rnd() * 0.75, tall: 1 + rnd() * 0.3, turn: rnd() * 6.28, color: C.trees[0][Math.floor(rnd() * 5)] }); }
      for (let i = 0; i < 1500; i++) {
        const z = 120 - rnd() * 2560, s = rnd() < 0.5 ? -1 : 1, W = foot(z, s) + 12, high = z > -225 || z < -2085, d = high ? 24 + rnd() ** 1.5 * 170 : W + 4 + rnd() ** 2 * 90, x = bend(z) + s * d, y = height(x, z); if ((z < -2280 && z > -2500 && d < 34) || Math.abs(height(x + 3, z) - y) > 2 || Math.abs(height(x, z + 3) - y) > 2 || y < 20) continue;
        if (Math.sin(x * 0.05) + Math.sin(z * 0.041) + rnd() * 1.4 < 0.5) continue; if (rnd() < 0.3) woods[1].push({ x, y: y - 0.3, z, size: 0.4 + rnd() * 0.35, turn: rnd() * 6.28, color: C.trees[1][0] }); else woods[3].push({ x, y: y - 0.15, z, size: 0.7 + rnd() * 0.8, turn: rnd() * 6.28, color: C.trees[3][Math.floor(rnd() * 3)] });
      }
      woods.forEach((list, k) => { if (list.length) for (const o of art.scatter(group, art.trees[k][0], art.leafy, list, 170, true)) { show(o, -1e9, 38); show(art.twin(o, art.trees[k][1], art.leafy), 38, 700); show(art.twin(o, art.trees[k][0], art.leafInk), -1e9, 38); } });
      for (let i = 0; i < 3400; i++) { const z = 50 - rnd() * 2480, s = rnd() < 0.5 ? -1 : 1, slot = open(z) < 0.5, d = slot ? 5 + rnd() * 10 : 3 + rnd() ** 1.4 * 50, x = bend(z) + s * d / lean(z), y = height(x, z); if (y < 1.1 || Math.abs(height(x + 2, z) - y) > 1.4 || Math.abs(height(x, z + 2) - y) > 1.4 || (slot && rnd() < 0.7) || (z < -2350 && d < 12)) continue; const k = y < 3.4 && !slot ? 1 : rnd() < 0.18 ? 2 : 0; tufts[k].push({ x, y: y - 0.05, z, size: 0.8 + rnd() * 0.9, turn: rnd() * 6.28, color: [C.grass, C.reeds, C.flowers][k][Math.floor(rnd() * [2, 2, 3][k])] }); }
      tufts.forEach((list, k) => { for (const o of art.scatter(group, art.tufts[k], art.grassy, list, 130, false)) show(o, -1e9, 150); });
      const blocks = []; for (let i = 0; i < 260; i++) { const z = 20 - rnd() * 2380, s = rnd() < 0.5 ? -1 : 1, o = open(z), W = foot(z, s), up = z > -225 || z < -2085, d = up ? 15 + rnd() * 60 : o > 0.5 ? W - 12 + rnd() * 9 : W - 2.4, x = bend(z) + s * d / lean(z); if (z < -2280 && d < 34) continue; blocks.push({ x, y: height(x, z) - 0.2, z, size: 0.4 + rnd() ** 2 * (o > 0.5 && !up ? 2.6 : 0.9), turn: rnd() * 6, color: [0xc95f45, 0xd97650, 0xb4544a, 0xeab088][i % 4] }); }
      for (const o of art.scatter(group, join([[lump(1.5, 0, 0.3, 0.8), 0xffffff, 0, 0.4, 0], [lump(0.8, 0, 0.3, 0.8), 0xffffff, 1.5, 0.1, 0.6]]), toon({ vertexColors: true, flatShading: true }), blocks, 170, false)) show(o, -1e9, 340);

      // After the storm the rims pour. Ribbons of water follow the wall down, and the river itself begins under the biggest one.
      const fall = (list, wide) => { const a = [], uv = [], idx = [], f = []; list.forEach(([x, y, z, nx, nz], i) => { for (const s of [-1, 1]) { a.push(x - nz * s * wide * (0.8 + i * 0.06), y, z + nx * s * wide * (0.8 + i * 0.06)); uv.push(s * wide, y); } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; };
      const pour = new T.ShaderMaterial({ side: T.DoubleSide, fog: true, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), clock: art.clock, noise: { value: null } },
        vertexShader: 'varying vec2 at;\n#include <fog_pars_vertex>\nvoid main(){at=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
        fragmentShader: `uniform float clock;varying vec2 at;\n#include <fog_pars_fragment>\nvoid main(){float y=at.y+clock*24.,lane=floor(at.x*2.2),s=sin(y*.28+lane*2.4)+sin(y*.11+lane*4.1);gl_FragColor=vec4(s>.75?${tone(0xffffff)}:s>-.5?${tone(0xe6efe2)}:${tone(0x9fcdb8)},1.);\n#include <fog_fragment>\n}` });
      const foam = []; const spill = (z, s, wide) => { const W = foot(z, s), l = 9, k = lean(z), R = rim(z), base = Math.max(0, height(bend(z) + s * (W - 4) / k, z)), path = [[W + 7.5 + l, R + 0.5], [W + 4 + l, R - 1], [W + 1.5 + l, R * 0.66], [W + 1 + l, R * 0.61], [W + 1, R * 0.585], [W - 1.6, R * 0.5], [W - 2.4, base + 0.5]].map(([d, y]) => [bend(z) + s * d / k, y, z, s, 0]); for (let i = 0; i < 5; i++) foam.push([new T.IcosahedronGeometry(1 + (i % 3) * 0.5, 1), WHITE, bend(z) + s * (W - 3.5 - i % 2 * 1.4) / k, base + 0.3, z + (i - 2) * wide * 0.6]); return fall(path, wide); };
      const falls = [[-1600, -1, 1.8], [-1618, 1, 1.2], [-1662, -1, 1.1], [-1702, 1, 2.2], [-1735, -1, 1.4], [-1788, 1, 1.2], [-1812, -1, 2], [-1902, 1, 1.6], [-1935, -1, 1.2]].map(a => spill(...a));
      falls.push(fall([[bend(-2084), 40.6, -2084, 0, 1], [bend(-2076), 40.4, -2075, 0, 1], [bend(-2072), 34, -2069, 0, 1], [bend(-2066), 16, -2062, 0, 1], [bend(-2063), 0, -2059.5, 0, 1]], 7)); for (let i = 0; i < 12; i++) foam.push([new T.IcosahedronGeometry(1.8 + (i % 3) * 0.7, 1), WHITE, bend(-2057) + (i - 5.5) * 1.7, 0.2, -2057 + (i % 2) * 2]);
      falls.forEach(g => show(group.add(new T.Mesh(g, pour)) && group.children.at(-1), -1e9, 750));
      const froth = new T.Mesh(join(foam), toon({ vertexColors: true, shade: 0.3 })); froth.position.y = 0; group.add(froth); show(froth, -1e9, 900);

      // One storm cloud with somewhere to be: dark, off to the side, with a flicker of lightning, and rain around you while you're under it
      { const puffs = []; for (let i = 0; i < 26; i++) puffs.push([new T.IcosahedronGeometry(70 + rnd() * 60, 1), i % 3 ? 0x8d7199 : 0x7a628e, 650 + (rnd() - 0.5) * 760, 420 + rnd() * 70, -2350 + (rnd() - 0.5) * 420]);
        const storm = new T.Mesh(join(puffs), toon({ vertexColors: true, shade: 0.6 })); group.add(storm);
        const veil = new T.Mesh(new T.PlaneGeometry(640, 400), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { clock: art.clock }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float clock;varying vec2 u;void main(){float s=sin((u.x+u.y*.12)*90.)*.5+sin((u.x+u.y*.12)*37.)*.5;gl_FragColor=vec4(${tone(0x9a7ba2)},(.38+.2*step(.1,s))*smoothstep(0.,.5,u.y)*smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x));}` })); veil.position.set(640, 240, -2300); veil.rotation.y = -0.3; group.add(veil);
        const pts = [[0, 0], [-18, -70], [12, -95], [-14, -190], [16, -215], [-6, -330]], bolt = join(pts.slice(1).map(([x, y], i) => { const [a, b] = pts[i]; return [new T.PlaneGeometry(9 - i, Math.hypot(x - a, y - b) + 4), 0xffffff, (a + x) / 2, (b + y) / 2, 0, 0, 0, Math.atan2(y - b, x - a) + Math.PI / 2]; }));
        const flash = new T.Mesh(bolt, new T.MeshBasicMaterial({ color: 0xfff6c8, side: T.DoubleSide, fog: false })), blink = `float t=mod(clock,7.3);float on=step(t,.09)+step(.17,t)*step(t,.3);`; flash.material.onBeforeCompile = f => { Object.assign(f.uniforms, art.mood); f.uniforms.clock = art.clock; f.vertexShader = 'uniform float clock;\n' + f.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${blink}transformed*=on;`); }; flash.position.set(590, 400, -2240); flash.rotation.y = -0.3; group.add(flash);
        // Rain that travels with the camera
        const drops = 420, g = new T.InstancedBufferGeometry(), much = `smoothstep(${-RAIN[0]}.,${-RAIN[1]}.,-cameraPosition.z)*(1.-smoothstep(${-RAIN[2]}.,${-RAIN[3]}.,-cameraPosition.z))`; g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 1, 0], 3)); g.setAttribute('seed', new T.InstancedBufferAttribute(Float32Array.from({ length: drops * 4 }, rnd), 4)); g.instanceCount = drops;
        const rain = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { clock: art.clock },
          vertexShader: `attribute vec4 seed;uniform float clock;varying float a;void main(){float much=${much};vec3 box=vec3(60.,40.,60.),p=seed.xyz*box+vec3(clock*5.,-clock*(34.+seed.w*10.),0.);p=mod(p-cameraPosition,box)-box*.5;a=step(seed.w,much)*smoothstep(5.,11.,length(p))*(1.-smoothstep(22.,30.,length(p)))*.6;
            vec4 q=viewMatrix*vec4(p+cameraPosition+vec3(-.13,.95,0.)*position.y*1.7,1.);q.x+=position.x*.022;gl_Position=a<.01?vec4(2.,2.,2.,1.):projectionMatrix*q;}`, fragmentShader: `varying float a;void main(){gl_FragColor=vec4(${tone(0xf4f3e6)},a);}` })); rain.frustumCulled = false; rain.renderOrder = 8; group.add(rain); }
      // The first stars, and a thin moon
      { const many = 130, spots = []; for (let i = 0; i < many; i++) { const a = rnd() * 6.283, y = 0.42 + rnd() * 0.55, r = Math.sqrt(1 - y * y); spots.push(Math.cos(a) * r * 2600, y * 2600, Math.sin(a) * r * 2600); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(spots, 3));
        const follow = 'gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);'; const stars = new T.Points(g, new T.ShaderMaterial({ depthWrite: false, transparent: true, uniforms: { dotSize: art.dot, clock: art.clock }, vertexShader: `uniform float dotSize,clock;varying float a;void main(){${follow}a=.55+.45*sin(clock*2.+position.x);gl_PointSize=dotSize*(.6+.5*fract(position.z*.37));}`, fragmentShader: `varying float a;void main(){vec2 p=abs(gl_PointCoord-.5);if(p.x+p.y>.5)discard;gl_FragColor=vec4(${tone(0xfff3d8)},a);}` })); stars.frustumCulled = false; stars.renderOrder = -1.5; group.add(stars);
        const curve = new T.Shape(); curve.absarc(0, 0, 100, -1.9, 1.9, false); curve.absarc(-52, 0, 104, 1.13, -1.13, true); const moon = new T.Mesh(new T.ShapeGeometry(curve, 14), new T.ShaderMaterial({ depthWrite: false, side: T.DoubleSide, vertexShader: `void main(){gl_Position=projectionMatrix*viewMatrix*vec4((modelMatrix*vec4(position,0.)).xyz+vec3(-760.,1260.,-2150.)+cameraPosition,1.);}`, fragmentShader: `void main(){gl_FragColor=vec4(${tone(0xfff3d0)},1.);}` })); moon.material.glows = true; moon.rotation.z = 0.5; moon.frustumCulled = false; moon.renderOrder = -1.5; group.add(moon); }

      // Set dressing
      const paint = toon({ vertexColors: true, flatShading: true }), pen = art.outline(0.0042, { most: 0.3 });
      const put = (parts, x, z, turn = 0, y = height(x, z), far = 520) => { const g = join(parts), o = new T.Group(), body = new T.Mesh(g, paint); body.castShadow = true; o.add(body, new T.Mesh(g, pen)); o.position.set(x, y, z); o.rotation.y = turn; group.add(o); o.updateMatrixWorld(true); show(o, -1e9, far); return o; };
      const box = (w, h, d, c, x, y, z, rx, ry, rz) => [new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz], rod = (r, h, c, x, y, z, rx, ry, rz) => [new T.CylinderGeometry(r, r, h, 7), c, x, y, z, rx, ry, rz], ball = (r, c, x, y, z) => [new T.IcosahedronGeometry(r, 1), c, x, y, z];
      const sign = (lines, x, z, turn, w = 7, h = 3.6, up = 2.4, bg = '#fff1dc') => {
        const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, c.height); g.strokeStyle = g.fillStyle = kit.INK_CSS; g.lineWidth = 14; g.strokeRect(10, 10, 492, c.height - 20); g.textAlign = 'center'; g.textBaseline = 'middle'; const size = Math.min(c.height * 0.72 / lines.length, 88); g.font = `${size}px "Bowlby One", Impact, sans-serif`; lines.forEach((t, i) => g.fillText(t, 256, c.height / 2 + (i - (lines.length - 1) / 2) * size * 1.12, 450));
        const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const o = put([box(w + 0.3, h + 0.3, 0.2, C.bark, 0, up + h / 2, 0), rod(0.17, up + h + 1, C.bark, -w * 0.36, (up + h - 1) / 2, -0.15), rod(0.17, up + h + 1, C.bark, w * 0.36, (up + h - 1) / 2, -0.15)], x, z, turn, undefined, 340), face = new T.Mesh(new T.PlaneGeometry(w, h), toon({ map, dots: 0, shade: 0.4 })); face.position.set(0, up + h / 2, 0.13); o.add(face);
      };
      sign(['RUNWAY ENDS', 'YOU DON\'T'], -11, -128, 0.25, 8, 3.6, 2, '#f5b83a'); sign(['STAY OFF', 'THE CRUST'], 10, -48, -0.3, 6, 3.4); sign(['MAX WIDTH:', 'BREATHE IN'], bend(-1146) - 15, -1146, 0.35, 8, 4, 5, '#f5b83a');
      sign(['CELL SERVICE', '(1 BAR, 1920)'], bend(-560) + 26, -560, -0.35, 8, 3.8); sign(['GIFT SHOP', '400 MILES'], 13, -2175, -0.3, 7, 3.6);
      // Van life, going fine
      const van = [box(3, 3, 7.4, 0x3f8f92, 0, 2.3, 0), box(3.06, 0.9, 7.5, WHITE, 0, 3.1, 0), box(2.8, 1.1, 0.2, 0x9ad6d0, 0, 3.1, 3.75), box(0.2, 1.5, 2, INK, 1.5, 2.6, -0.6), box(2.4, 0.3, 5, C.bark, 0, 4, -0.4), ...[-1.4, 1.4].flatMap(x => [-2.3, 2.3].map(z => [new T.CylinderGeometry(0.75, 0.75, 0.5, 10), INK, x, 0.75, z, 0, 0, Math.PI / 2])), box(3.4, 0.12, 3.6, MAIN, 3.1, 3.9, -0.4, 0, 0, -0.14), rod(0.06, 3.6, WHITE, 4.7, 1.8, 1.2), rod(0.06, 3.6, WHITE, 4.7, 1.8, -2), ball(0.35, TRIM, -0.9, 2, 3.8), ball(0.35, TRIM, 0.9, 2, 3.8), box(1.2, 0.1, 1, TRIM, 3.6, 0.6, -0.2), box(1.2, 1, 0.1, TRIM, 3.6, 1.1, -0.7), [new T.TorusGeometry(0.75, 0.09, 6, 12), INK, -0.7, 2, -3.95], [new T.TorusGeometry(0.75, 0.09, 6, 12), INK, 0.8, 2, -3.95], rod(0.06, 1.6, MAIN, 0, 2.4, -3.95, 0, 0, 1.3)];
      put(van, -16, -30, 0.7); put([[new T.ConeGeometry(2.7, 3.4, 4), TRIM, 0, 1.7, 0, 0, 0.78, 0], box(1.1, 1.7, 0.2, INK, 0, 0.8, 1.35, -0.42)], 17, -36, -0.5); put([[new T.ConeGeometry(2.4, 3, 4), 0x3f8f92, 0, 1.5, 0, 0, 0.78, 0], box(1, 1.5, 0.2, INK, 0, 0.7, 1.2, -0.42)], 24, -50, -0.9);
      put([rod(0.09, 6.4, WHITE, 0, 3.2, 0), ...[0, 1, 2, 3].map(i => [new T.CylinderGeometry(0.46 - i * 0.07, 0.52 - i * 0.07, 0.78, 8), i % 2 ? WHITE : MAIN, 0.6 + i * 0.77, 6.1 - i * 0.05, 0, 0, 0, Math.PI / 2])], 9, -16);
    }
  });

  function ramp(a, b, x) { return Math.max(0, Math.min(1, (x - a) / (b - a))); }
  // A value read off a list of [z, value], easing from one to the next
  function at(list, z) { if (z >= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) { const [z1, b] = list[i], [z0, a] = list[i - 1]; if (z > z1) { const t = (z0 - z) / (z0 - z1); return a + (b - a) * t * t * (3 - 2 * t); } } return list.at(-1)[1]; }
}
