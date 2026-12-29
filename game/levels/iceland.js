// Iceland at midnight, in June, so the sun is still up: off a mossy farm with turf houses, over the geysers, down a canyon
// of waterfalls to a hot lagoon, past an erupting volcano, across black sand in a gale, and out through a sea arch to some
// trolls. Land, weather and scenery are here; what you dodge is in obstacles/iceland.js.
{
  // A value read off a list of [z, value], easing from one to the next
  const at = (list, z) => { if (z >= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) { const [z1, b] = list[i], [z0, a] = list[i - 1]; if (z > z1) { const t = (z0 - z) / (z0 - z1); return a + (b - a) * t * t * (3 - 2 * t); } } return list.at(-1)[1]; };
  const BEND = [[-480, 0], [-600, -26], [-740, 16], [-840, 10], [-960, -14], [-1080, -28], [-1230, 16], [-1370, 0], [-1500, -20], [-1700, 0], [-1850, -10], [-2000, 12], [-2120, 0]], bend = z => at(BEND, z);
  const LINE = [[60, 47], [-35, 48], [-100, 57], [-215, 59], [-300, 56], [-495, 56], [-720, 14], [-815, 14], [-875, 1.3], [-965, 1.3], [-1015, 13], [-1090, 14], [-1250, 18], [-1400, 17], [-1560, 11], [-1760, 10], [-1800, 1.3], [-1862, 1.3], [-1900, 9], [-2700, 9]];
  const TOP = [[-440, 50], [-560, 50], [-830, 54], [-935, 11], [-1100, 11], [-1480, 12], [-1700, 5]];   // how high the land is off to the sides
  const RAMP = [[-440, 90], [-560, 40], [-620, 40], [-820, 40], [-900, 70], [-980, 150]], WIDE = [[-440, 60], [-580, 28], [-820, 28], [-890, 40], [-980, 46], [-1080, 70]];   // where the sides start and stop rising
  const SHORE = [[-1000, 1500], [-1300, 420], [-1560, 130], [-1650, 44], [-1712, -45], [-2110, -58], [-2225, 26], [-2700, 26]];   // the line's distance inland of the sea, on the left
  const VOLCANO = { x: 285, z: -1250, r: 200, top: 172 }, GREEN = { x: -330, z: -1660 };
  const C = {
    // land[3] and land[4] are zero on purpose: the ground shader below reads black as black sand
    ink: 0x23263d, haze: [0xd3e0dc, 0xffd48a], sky: [0xb9d3d2, 0x74a3b1, 0x3f6e8a], cloud: [0xf6efe2, 0xa7bbc6], sun: 0xffe9a6, mist: 1250, shade: [0.42, 0.5, 0.7],
    ridges: [0xb7cbca, 0x8dadb3, 0x688b9b], land: [0x9cbf3c, 0x7ea436, 0x57566b, 0x000000, 0x000000, 0x57566b], patch: [0.95, 0.96, 1],
    water: [0x79c3c4, 0x2d6f8a, 0xf6fbf8], bark: 0x7a6152, trees: [[0x6aa35a], [0x46957a], [0x9dbb58], [0x75a85a]],
    grass: [0x9dbb42, 0xc3cc62], reeds: [0xb5b465, 0xd0c67c], flowers: [0x7f6fd0, 0x9a84e0, 0xfbf6ea], props: [0xd8503f, 0xfbf5e6, 0xa9a7b8, 0xf2b632], gem: [0xffc81f, 0xf43f93]
  };

  addLevel('iceland', {
    name: 'Iceland', order: 5, blurb: 'Fire, ice, sideways sheep. Midnight, still sunny.', colors: C, ending: 'Across Iceland', fly: 'Fly Iceland', plants: false, pose: p => p.z < -1660 && p.z > -1700,
    picture: '<rect width="160" height="90" fill="#74a3b1"/><circle cx="30" cy="30" r="10" fill="#ffe9a6"/><path d="M78 62L112 16q6-5 12 0l40 46z" fill="#57566b" stroke="#23263d" stroke-width="2.5"/><path d="M110 18q8 5 15 0l5 7-6 15-5-9-4 21-6-22z" fill="#f0591c"/><path d="M118 16q-10-6-4-12 6 4 6-3 8 6 3 15z" fill="#ffb52e" stroke="#23263d" stroke-width="1.5"/><path d="M0 60q40-12 80 0t80-4v34H0z" fill="#9cbf3c" stroke="#23263d" stroke-width="2.5"/><path d="M0 76h160v14H0z" fill="#2d6f8a"/><path d="M22 84V50l5-4 5 3 5-5 6 5 5-3 5 4v34h-9V66q-6-8-13 0v18z" fill="#57566b" stroke="#23263d" stroke-width="2"/><path d="M27 47l5 2 5-5 6 5 5-3" fill="none" stroke="#9cbf3c" stroke-width="3"/><path d="M0 80q10-4 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0" fill="none" stroke="#f6fbf8" stroke-width="2"/>',
    // An old row-your-longship tune in D minor, with the melody doubled by the strings
    music: { bpm: 126, pluck: 'guitar', voice: 'triangle', chords: 'Dm Dm C C Dm Am C Dm F C Dm Am F C Am Dm', roll: [0, 2, 0, 1, 2, 0, 3, 2], lead: 'd5 - - d5 e5 - f5 - e5 - d5 - a4 - - - | d5 - - d5 e5 - f5 - a5 - g5 - f5 - e5 - | e5 - - e5 g5 - e5 - c5 - - - g4 - - - | c5 - d5 - e5 - g5 - e5 - - - - - - - | d5 - - d5 e5 - f5 - e5 - d5 - a4 - - - | c5 - - c5 b4 - a4 - e5 - - - c5 - - - | g4 - c5 - e5 - d5 - c5 - b4 - c5 - - - | d5 - - - - - - - - - - - - - - - | a5 - - g5 f5 - a5 - c6 - - - a5 - - - | g5 - - f5 e5 - g5 - e5 - - - c5 - - - | f5 - - e5 d5 - f5 - a5 - - - f5 - - - | e5 - - d5 c5 - e5 - a4 - - - - - - - | f5 - - f5 a5 - f5 - c5 - - - f5 - - - | e5 - - e5 g5 - e5 - c5 - - - e5 - - - | e5 - d5 - c5 - b4 - a4 - c5 - e5 - - - | d5 - - - - - - - - - - - - - - -' },
    // Three numbers for the ground shader: how mossy, how rocky, how rusty
    paint: (c, x, h, z, steep) => { const k = i => Math.max(0, Math.min(1, i)), off = Math.abs(x - bend(z)), hot = k((-990 - z) / 60), plain = k((-1400 - z) / 90), cliff = k((h - 9) / 10); c.setRGB(k(0.95 * (1 - hot) + hot * (0.42 * (1 - plain) + 0.1 * plain) + cliff * plain * 0.9), k(steep * 1.3), k((0.5 + 0.5 * Math.sin(x * 0.011 + z * 0.009)) * k((off - 130) / 120))); },
    course: ({ smooth }) => {
      const lineY = z => at(LINE, z), coast = z => bend(z) - at(SHORE, z);
      const lagoon = z => smooth(-852, -884, z) * (1 - smooth(-975, -1005, z));
      const floor = z => { const dry = z > -495 ? 46 : lineY(z) - 9; const base = z > -495 ? 46 : Math.max(z < -1500 ? 2.4 : 4.6, Math.min(46, dry)); return base + (-2.4 - base) * lagoon(z); };
      const rough = (x, z) => 1 - Math.abs(Math.sin(x * 0.016 + Math.sin(z * 0.01) * 1.5)) * 0.5 - Math.abs(Math.sin(z * 0.018 + x * 0.007 + 1)) * 0.4;
      const height = (x, z) => {
        const off = x - bend(z), d = Math.abs(off), f = floor(z), side = smooth(at(WIDE, z), at(RAMP, z), d), lava = smooth(-1040, -1100, z) * (1 - smooth(-1400, -1480, z));
        let h = f + (Math.max(f, at(TOP, z)) - f) * side + 95 * smooth(210, 900, d) * (0.35 + rough(x, z)) + lava * (Math.sin(x * 0.31 + z * 0.12) * Math.sin(z * 0.27 - x * 0.1)) * 1.5 * smooth(6, 18, d);
        if (z > -470 && z < 260) h += 1.4 * Math.sin(x * 0.06 + z * 0.03) * smooth(14, 40, d);
        // A cliff across the left side of the farm, facing you, for the biggest waterfall
        if (z < -500 && z > -780) h += 40 * smooth(-500, -510, z) * (1 - smooth(-690, -775, z)) * smooth(-38, -56, off);
        if (z < -1000) {
          const s = x - coast(z), sea = z < -1000 ? Math.max(-4, s * 0.075) : 99, cliff = z < -1660 ? 44 * smooth(-1660, -1720, z) * (1 - smooth(-2080, -2190, z)) * smooth(62, 78, s) * (0.8 + 0.2 * Math.sin(z * 0.05)) : 0;
          h = s < 40 ? Math.min(h, sea) : h + cliff; if (s >= 40 && s < 70) h = Math.min(h, 3 + (s - 40) * 0.4 + cliff);
        }
        return h;
      };
      const fine = []; for (let z = 40; z > -2650; z -= 1) fine.push([bend(z), lineY(z), z]);
      return {
        loop: false, bend, fine, height, coast, water: true, waterFrom: -830, start: { x: 0, z: 0, ground: true }, finish: -2250, landing: { from: 75, to: 310, top: 2.6 }, firstGem: -82, par: 285,
        gates: [{ type: 'steamVents', name: 'steam', z: -262 }, { type: 'mistBank', name: 'mist', z: -500 }, { type: 'waterfall', name: 'falls', z: -795 }, { type: 'fissure', name: 'fissure', z: -1292 }, { type: 'seaArch', name: 'arch', z: -1725 }, { type: 'trollRope', name: 'rope', z: -2095 }],
        rings: [{ z: -205 }, { z: -300 }, { z: -455 }, { z: -735 }, { z: -870, up: 2 }, { z: -1015 }, { z: -1240 }, { z: -1660 }, { z: -1778, up: 2 }, { z: -2045 }, { z: -2215 }],
        wingRows: [{ z: -165, side: 0 }, { z: -560, side: -6 }, { z: -845, side: 6 }, { z: -1035, side: -6 }, { z: -1350, side: 6 }, { z: -1565, side: 0 }, { z: -1808, side: -6 }, { z: -2150, side: -6 }],
        obstacles: [
          ...(OBSTACLES.neighbor ? [{ type: 'neighbor', z: -1000, who: 'horses' }, { type: 'neighbor', z: -1600, who: 'house', wall: 0xf2c94c }] : []),   // someone's quiet afternoon: hop over it
          { type: 'geyser', z: -340, side: 6.5 }, { type: 'geyser', z: -386, side: -6.5 }, { type: 'geyser', z: -432, side: 6.5 },
          { type: 'terns', z: -608, side: 6 }, { type: 'elfRock', z: -658, side: 7 }, { type: 'basalt', z: -706, side: -7 },
          { type: 'bather', z: -912, side: -7, says: 'Did you SHOWER first?!' }, { type: 'bather', z: -962, side: 7, look: 1, says: 'You\'re splashing my drink!' },
          { type: 'lavaBomb', z: -1098, side: 6.5 }, { type: 'lavaBomb', z: -1148, side: -6.5 }, { type: 'lavaBomb', z: -1198, side: 6.5 },
          { type: 'iceVoice', z: -1268, side: 17, dodge: false, from: 78, high: 7, says: 'Mustard or ketchup?' },
          { type: 'carDoor', z: -1410, side: -7 }, { type: 'flyingSheep', z: -1460, side: 7 }, { type: 'carDoor', z: -1510, side: -7, look: 1 }, { type: 'iceVoice', z: -1440, side: 24, dodge: false, from: 95, high: 6, says: 'Did we tick "wind"?' }, { type: 'crosswind', z: -1484, side: 1 },
          { type: 'pilot', z: -1640, side: -9, look: 1, says: 'Bedtime! It\'s so sunny!' }, { type: 'puffin', z: -1838, side: 0 },
          { type: 'trollStack', z: -1893, side: 7.5, says: 'Stuck since 1386' }, { type: 'trollStack', z: -1944, side: -7.5, says: 'Scratch my nose?' }, { type: 'trollStack', z: -1995, side: 7.5, says: 'Psst. What year is it?' }, { type: 'trolls', z: -2095, side: 0 },
          // Shared extras: someone who may drop by for a wingtip touch
          ...(OBSTACLES.wingtip ? [{ type: 'wingtip', z: -990, side: 1 }, { type: 'wingtip', z: -1570, side: 1 }] : [])
        ]
      };
    },

    dress: kit => {
      const { T, art, toon, join, lump, mat, rnd, smooth, course, group, height, show, steps, INK, MAIN, WHITE, TRIM, L } = kit, { coast } = course, { luck, GREYS, MOSS, SNOW, SKIN, model, flow, jets } = ICE, { box, ball, rod, pill, cone, column } = ICE.bits(T); course.show = show;
      const tone = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
      // Moss, basalt, rust-colored hills and black sand, with crisp torn edges. Steep rock breaks into columns.
      group.children[0].material = toon({ vertexColors: true, dots: 0.8, drift: true, extra: `vec3 is=diffuseColor.rgb;float wide=texture2D(noise,spot.xz*.0068).r,fine=texture2D(noise,spot.xz*.034+spot.y*.02).g;
        float tear=(wide-.5)*1.1+(fine-.5)*.45,col=(spot.x*.55+spot.z)*.62,seam=abs(fract(col)-.5),tall=fract(sin(floor(col)*12.9898)*43758.5);
        vec3 moss=mix(${tone(0xaccb45)},${tone(0x86aa3a)},smoothstep(.49,.51,wide*.6+fine*.4));
        vec3 rust=mix(${tone(0xd59a63)},${tone(0xb9785a)},smoothstep(.48,.5,fine*.5+wide*.5));
        vec3 stone=mix(${tone(0x4b4a5e)},${tone(0x74728a)},step(.42,tall));stone=mix(${tone(0x34334a)},stone,smoothstep(.05,.09,.5-seam));
        vec3 sand=mix(${tone(0x3a3a4a)},${tone(0x4b4b5c)},smoothstep(.49,.51,wide*.5+fine*.5));
        float green=smoothstep(.49,.51,is.r+tear*.75),bare=smoothstep(.47,.5,is.g+tear*.3),red=smoothstep(.55,.57,is.b+tear*.6);
        diffuseColor.rgb=mix(mix(sand,mix(moss,rust,red),green),stone,bare);
        float pool=smoothstep(-845.,-855.,spot.z)*smoothstep(-1012.,-1002.,spot.z);
        diffuseColor.rgb=mix(diffuseColor.rgb,${tone(0xdfe9df)},pool*(1.-smoothstep(2.3,2.5,spot.y+(fine-.5)*1.6)));` });

      // The river the engine lays becomes a milky blue hot lagoon; the sea gets its own sheet, wide enough for a horizon
      const river = group.children[1], rgb = h => `vec3(${[h >> 16 & 255, h >> 8 & 255, h & 255].map(x => (x / 255).toFixed(4)).join(',')})`; let milk = art.water.fragmentShader; [[0, 0xc3eeea], [1, 0x7fd0dc]].forEach(([i, h]) => { milk = milk.split(rgb(L.water[i])).join(rgb(h)); });
      const grid = (zs, xs, x0, material) => { const p = [], deep = [], index = [], n = xs.length; zs.forEach((z, r) => xs.forEach((o, i) => { const x = x0(z) + o, k = r * n + i; p.push(x, 0, z); deep.push(-height(x, z)); if (r && i) index.push(k - n - 1, k, k - 1, k - n - 1, k - n, k); })); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('deep', new T.Float32BufferAttribute(deep, 1)); g.setIndex(index); const m = new T.Mesh(g, material); m.frustumCulled = false; group.add(m); return m; };
      group.remove(river); river.geometry.dispose();
      const pool = grid(steps(-845, -1015, 8), [-80, -60, -50, -44, -40, -36, -30, -20, -8, 8, 20, 30, 36, 40, 44, 50, 60, 80], bend, new T.ShaderMaterial({ uniforms: art.water.uniforms, vertexShader: art.water.vertexShader, fragmentShader: milk })); pool.geometry.computeBoundingSphere(); pool.frustumCulled = true;
      grid([...steps(-1060, -2600, 14), ...steps(-2680, -4300, 90)], [-3400, -1400, -700, -380, -220, -140, -95, -70, -52, -40, -30, -22, -15, -9, -4, 0, 5, 14, 30], coast, art.water);
      // Open sea to the left: the hills on the horizon drop away there
      { const p = art.ridges.children; for (const o of p) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i); if (y < 0) continue; const w = Math.atan2(a.getX(i), -a.getZ(i)), keep = Math.max(smooth(-0.25, 0.1, w), smooth(-2, -2.4, w)); a.setY(i, keep < 0.02 ? -60 : y * keep); } a.needsUpdate = true; } }

      // The glacier: one enormous white dome on the skyline, with a dark skirt
      { const cap = (x, z, r, h) => { const g = new T.SphereGeometry(r, 26, 6, 0, 6.2832, 0, 1.2); g.scale(1, h / r, 0.55); return [g, (a, y, c, k) => k.set(y > h * (0.62 + 0.06 * Math.sin(a * 0.02) + 0.04 * Math.sin(a * 0.047 + c * 0.03)) ? SNOW : y > h * 0.55 ? 0xbfdbe2 : 0x6d7f92), x, 0, z]; }; const o = new T.Mesh(join([cap(1500, -3350, 900, 330), cap(1650, -1700, 620, 250)]), toon({ vertexColors: true, flatShading: false })); o.position.y = -20; group.add(o); }

      // The volcano, erupting politely, off to the right. Lava runs down it and along beside the route.
      const V = VOLCANO, cone0 = (a, k) => { const r = V.r * (0.12 + 0.88 * k ** 1.35) * (1 + 0.07 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7 + k * 5)); return [V.x + Math.cos(a) * r, (1 - k) * V.top + 4, V.z + Math.sin(a) * r]; };
      { const p = [], col = [], c = new T.Color(), N = 34, R = 9; for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) for (const [u, v] of [[0, 0], [1, 1], [0, 1], [0, 0], [1, 0], [1, 1]]) { p.push(...cone0((i + u) / N * 6.2832, (j + v) / R)); c.set(j < 1 ? 0x3a3346 : luck(i * 9 + j) < 0.35 ? GREYS[2] : j > 7 || (j > 6 && i % 5 < 2) ? 0x86aa3a : GREYS[0]); col.push(c.r, c.g, c.b); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const o = new T.Mesh(g, toon({ vertexColors: true, flatShading: true })); group.add(o); show(o, -1e9, 1700); }
      const hot = flow(kit, true), ribbon = (points, wide) => { const p = [], uv = [], index = []; let run = 0; points.forEach(([x, y, z, w = 1], i) => { const [ax, , az] = points[Math.max(0, i - 1)], [bx, , bz] = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * wide * w, nz = (bx - ax) / l * wide * w; if (i) run += Math.hypot(x - points[i - 1][0], y - points[i - 1][1], z - points[i - 1][2]); p.push(x - nx, y, z - nz, x + nx, y, z + nz); uv.push(-wide * w, run, wide * w, run); if (i) { const k = i * 2; index.push(k - 2, k - 1, k, k, k - 1, k + 1); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(index); const o = new T.Mesh(g, hot); group.add(o); show(o, -1e9, 1300); return o; };
      for (const [a0, w] of [[2.75, 9], [3.5, 7], [2.1, 6], [4.4, 7]]) ribbon(Array.from({ length: 15 }, (_, i) => { const k = 0.02 + i / 14 * 0.96, a = a0 + 0.16 * Math.sin(k * 9 + a0), [x, y, z] = cone0(a, k); return [x + Math.cos(a) * 2.5, y + 2, z + Math.sin(a) * 2.5, 0.45 + k * 0.8]; }), w);
      const flowX = z => bend(z) + 27 + 7 * Math.sin(z * 0.021), flowY = z => { let y = 0; for (const o of [-8, -4, 0, 4, 8]) y = Math.max(y, height(flowX(z) + o, z)); return y + 0.4; };
      ribbon(steps(-1070, -1392, 6).map(z => [flowX(z), flowY(z), z, 0.55 + 0.45 * smooth(-1070, -1110, z) * smooth(-1392, -1350, z)]), 7.5);
      group.add(jets(kit, [{ x: V.x, y: V.top - 2, z: V.z, n: 60, up: 74, wide: 62, size: 5.4, secs: 3.6 }, { x: V.x, y: V.top, z: V.z, n: 24, up: 42, wide: 30, size: 7, secs: 2.6 }], true));

      // Steam from the geyser field and the lagoon, the volcano's plume, and spray under the falls
      const steam = []; for (const [x, z, s] of [[-26, -190, 1], [31, -232, 1.2], [-34, -300, 1], [40, -350, 1.3], [-44, -410, 1.2], [24, -468, 0.9]]) steam.push({ x, y: height(x, z), z, n: 9, up: 17, wide: 3, size: 3.4 * s, secs: 5 });
      for (const [o, z] of [[-36, -890], [38, -930], [-40, -975], [30, -870]]) steam.push({ x: bend(z) + o, y: 0.3, z, n: 7, up: 11, wide: 10, size: 3, secs: 6 });
      steam.push({ x: V.x, y: V.top + 12, z: V.z, n: 26, up: 190, wide: 34, size: 34, secs: 15 }); 

      // Waterfalls down both walls of the canyon, following the rock
      const white = flow(kit), falls = [], mistAt = (x, z, w, size, n = 7, up = 5) => steam.push({ x, y: height(x, z) - 0.5, z, n, up, wide: w, size, secs: 2.8 });
      // rows: from the top down, each a list of [x, y, z] across. Bits that belong together share a mesh, so far ones cost nothing.
      const pour = (rows, far = 800) => { const pos = [], uv = [], index = [], n = rows[0].length; let run = 0; rows.forEach((row, i) => { const m = n >> 1; if (i) run += Math.hypot(...row[m].map((v, k) => v - rows[i - 1][m][k])); let u = 0; row.forEach((q, k) => { if (k) u += Math.hypot(q[0] - row[k - 1][0], q[2] - row[k - 1][2]); pos.push(...q); uv.push(u, run); if (i && k) { const a = i * n + k; index.push(a - n - 1, a - n, a - 1, a - 1, a - n, a); } }); }); falls.push({ pos, uv, index, far, z: rows[0][n >> 1][2] }); };
      const side = (z, s, w, ds, lift = 1.2) => { pour(ds.map((d, i) => [-w, 0, w].map(k => { const x = bend(z + k) + s * d; return [x - s * (lift + (i === ds.length - 1) * 2), height(x, z + k) + 1.2, z + k]; }))); const x = bend(z) + s * (ds.at(-1) - 1); mistAt(x, z, w * 1.3, 2.6 + w * 0.12); };
      const wall = [47, 41, 38.5, 36, 33.5, 31, 27.5], tall = [74, 68, 52, 40, 36, 32, 27.5];
      for (const [z, s, w] of [[-590, -1, 8], [-628, 1, 10], [-672, -1, 13], [-694, 1, 5], [-742, 1, 14], [-768, -1, 9], [-826, -1, 10], [-838, 1, 7]]) side(z, s, w, s < 0 && z > -690 ? tall : wall);
      // The big one, square on to the farm, with two thin ones beside it
      const front = (x, w, top = -520) => { const xs = [-1, -0.33, 0.33, 1].map(k => x + k * w); pour([top, -510, -506, -503, -499].map((z, i) => xs.map(X => { const crest = height(X, -511); return [X, i < 2 ? crest + 1.1 : crest + 1.1 - (crest - 45.6) * [0, 0, 0.3, 0.68, 1][i], z + (i ? 1.6 + i * 0.5 : 0)]; }))); mistAt(x, -496, w * 1.5, 2.6 + w * 0.2, 6 + Math.round(w / 2), 7); };
      front(-92, 15); front(-64, 3.4); front(-124, 5); front(-150, 3);
      // A low, wide cascade right across the far shore of the hot lagoon
      { const span = [-62, -44, -28, -12, 4, 20, 36, 52, 66], X = (o, z) => bend(z) + o, lip = -1006; pour([[-1030, 0.4], [-1012, 0.4], [lip + 1, 0.3], [lip + 3, -0.45], [lip + 5, -0.8], [lip + 8, -1]].map(([z, k], i) => span.map(o => { const y = height(X(o, lip - 6), lip - 6), jag = Math.sin(o * 0.7) * 2.2; return [X(o, z), k > 0 ? Math.max(height(X(o, z), z), y) + k : 0.15 + (y + 0.3) * (1 + k), z + (i > 1 ? jag : 0)]; })), 900); for (const o of [-44, -12, 20, 50]) steam.push({ x: X(o, -994), y: 0, z: -994, n: 5, up: 4, wide: 17, size: 2.3, secs: 2.6 }); }
      // Down the sea cliffs on the right, onto black sand
      for (const [z, w] of [[-1790, 9], [-1850, 4], [-1925, 12], [-1990, 5], [-2050, 8]]) { const ds = [175, 160, 140, 120, 90]; pour(ds.map(d => [-w, 0, w].map(k => { const x = bend(z + k) + d; return [x - 1.5, height(x, z + k) + 1.3, z + k]; })), 1000); mistAt(bend(z) + 92, z, w * 1.4, 4); }
      { const groups = {}; for (const f of falls) (groups[Math.round(f.z / 260)] ||= []).push(f); for (const list of Object.values(groups)) { const pos = [], uv = [], index = []; for (const f of list) { const n = pos.length / 3; pos.push(...f.pos); uv.push(...f.uv); index.push(...f.index.map(i => i + n)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(index); const o = new T.Mesh(g, white); group.add(o); show(o, -1e9, Math.max(...list.map(f => f.far))); } }
      // A rainbow in the spray: only light, so it's faint, soft at the edges, patchy with the mist, and gone when you get there
      { const R = 44, o = new T.Mesh(new T.RingGeometry(R * 0.8, R * 1.5, 72, 1, 0, Math.PI), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { clock: art.clock, noise: art.water.uniforms.noise }, vertexShader: 'varying vec2 at;varying float away;void main(){at=position.xy;vec4 p=modelViewMatrix*vec4(position,1.);away=length(p.xyz);gl_Position=projectionMatrix*p;}',
          fragmentShader: `varying vec2 at;varying float away;uniform sampler2D noise;uniform float clock;
            vec3 hue(float k){return clamp(vec3(1.5-abs(k*4.-3.6),1.5-abs(k*4.-2.2),1.5-abs(k*4.-.7))+vec3(smoothstep(.18,0.,k)*.55,0.,0.),0.,1.);}
            void main(){float r=length(at)/${R}.,k=(r-.93)/.14,b=(1.36-r)/.17,one=smoothstep(-.12,.35,k)*(1.-smoothstep(.65,1.12,k)),two=smoothstep(-.1,.4,b)*(1.-smoothstep(.6,1.1,b))*.22;
            vec3 c=mix(vec3(1.),two>one?hue(clamp(b,0.,1.)):hue(clamp(k,0.,1.)),.8);
            float mist=.55+.75*texture2D(noise,at*.006+vec2(clock*.006,-clock*.004)).r,foot=smoothstep(0.,16.,at.y);
            gl_FragColor=vec4(c,(one+two)*.46*mist*foot*smoothstep(35.,120.,away)*(1.-smoothstep(480.,800.,away)));}` })); o.position.set(-66, 45, -484); o.renderOrder = 2; group.add(o); show(o, -1e9, 850); }
      group.add(jets(kit, steam));

      // A green cone standing alone on the black plain, the way pilots like it
      { const g = new T.ConeGeometry(120, 118, 13, 5), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i) / 118 + 0.5, t = Math.atan2(a.getZ(i), a.getX(i)), k = 1 + 0.13 * Math.sin(t * 4 + y * 3) * (1 - y) - 0.24 * Math.sin(y * Math.PI); a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); } const f = g.toNonIndexed(); f.computeVertexNormals(); const x = GREEN.x, z = GREEN.z, o = new T.Mesh(join([[f, (px, y, pz, c) => c.set(y > 44 ? 0x57566b : Math.sin(px * 0.13 + pz * 0.1 + y * 0.05) > 0.45 ? 0x86aa3a : 0xaccb45), 0, 0, 0]]), toon({ vertexColors: true, flatShading: true })), y = 50; o.position.set(x, y, z); group.add(o); show(o, -1e9, 1500); const line = new T.Mesh(o.geometry, art.outline(0.003, { most: 1.6 })); line.position.copy(o.position); group.add(line); show(line, -1e9, 1500); }

      // Grass and lupins by the farm, moss tufts further on
      const short = [[], []]; for (let i = 0; i < 2300; i++) { const z = 60 - rnd() * 1000, o = 3 + rnd() ** 1.4 * 50, x = bend(z) + (rnd() < 0.5 ? -o : o), y = height(x, z); if (y < 3 || (z < -560 && Math.abs(o) > 26)) continue; const f = Math.sin(x * 0.07) + Math.sin(z * 0.05 + 1) + rnd() > 1.5 ? 1 : 0; short[f].push({ x, y: y - 0.05, z, size: 0.8 + rnd() * 0.8, tall: f ? 2 : 1, turn: rnd() * 6.28, color: f ? C.flowers[Math.floor(rnd() * 3)] : C.grass[Math.floor(rnd() * 2)] }); }
      short.forEach((list, k) => { for (const o of art.scatter(group, art.tufts[k ? 2 : 0], art.grassy, list, 130, false)) show(o, -1e9, 140); });
      // Boulders wearing moss, and chunks of glacier washed up on the black sand
      const stones = [], ice = [], stone = join([[lump(1.6, 1, 0.24, 0.85), GREYS[1], 0, 0.3, 0], [lump(1.45, 0, 0.2, 0.55), MOSS, 0, 1, 0]]), berg = join([[lump(1.5, 1, 0.3, 0.95), 0xbfe6ec, 0, 0.5, 0], [lump(1, 0, 0.3, 1.1), 0xeafafa, 0.7, 0.9, 0.3]]);
      for (let i = 0; i < 230; i++) { const z = -520 - rnd() * 1000, o = 14 + rnd() * 90, x = bend(z) + (rnd() < 0.5 ? -o : o), y = height(x, z); if (y > 3) stones.push({ x, y, z, size: 0.5 + rnd() ** 2 * 2.6, turn: rnd() * 6, color: 0xffffff }); }
      for (let i = 0; i < 70; i++) { const z = -2150 - rnd() * 420, s = -16 + rnd() * 26, x = coast(z) + s; if (Math.abs(x - bend(z)) < 14) continue; ice.push({ x, y: Math.max(-0.4, height(x, z)), z, size: 0.5 + rnd() ** 2 * 2.6, turn: rnd() * 6, color: 0xffffff }); }
      const chunky = toon({ vertexColors: true, flatShading: true }); for (const [shape, list] of [[stone, stones], [berg, ice]]) for (const o of art.scatter(group, shape, chunky, list, 170, false)) show(o, -1e9, 380);

      // One painted model for each cluster of set dressing
      const put = (parts, x, z, turn = 0, y = height(x, z), far = 600) => { const o = model(kit, parts, group); o.position.set(x, y, z); o.rotation.y = turn; o.updateMatrixWorld(true); show(o, -1e9, far); return o; }, move = (parts, dx, dz, dy = 0) => parts.map(([g, c, x, y, z, ...r]) => [g, c, x + dx, y + dy, z + dz, ...r]);
      // Turf houses: grass roofs down to the ground, wooden fronts in a row
      const turf = [0, 1, 2].flatMap(i => { const x = i * 7.4 - 7.4, front = new T.Shape(); front.moveTo(-2.9, 0); front.lineTo(-2.9, 2.4); front.lineTo(0, 6); front.lineTo(2.9, 2.4); front.lineTo(2.9, 0); const hill = new T.CylinderGeometry(4.6, 5.2, 12, 3, 1); hill.rotateX(Math.PI / 2); hill.rotateZ(Math.PI); return [[new T.ExtrudeGeometry(front, { depth: 0.5, bevelEnabled: false }), [0xd8503f, 0xfbf5e6, 0x3f6f8a][i], x, 0, 6], [hill, (a, y, z, c) => c.set(y > 0 ? MOSS : 0x86aa3a), x, 2.3, 0], box(1.5, 2.6, 0.3, i === 1 ? MAIN : WHITE, x, 1.3, 6.6), box(1.1, 0.9, 0.3, 0xffdf7a, x, 4, 6.6), rod(0.4, 2, GREYS[0], x + 1, 7, -2)]; });
      put(turf, -31, -52, 0.75); put(turf, 36, -92, -0.7);
      const horse = hue => [pill(0.8, 1.5, hue, 0, 1.9, 0, Math.PI / 2), pill(0.42, 1.2, hue, 0, 2.7, 1.5, 0.7), box(0.6, 0.65, 1.2, hue, 0, 3.3, 2.2, 0.35), ball(0.62, 0xf3dfa6, 0, 3.75, 1.65), box(0.4, 1.5, 1.1, 0xf3dfa6, 0.35, 3, 1.3, 0.6), box(0.75, 0.7, 0.35, 0xf3dfa6, 0, 3.55, 2.35, -0.4), cone(0.4, 1.9, 0xf3dfa6, 0, 1.6, -1.6, Math.PI + 0.25), ...[-0.4, 0.4].flatMap(x => [-0.9, 0.9].map(z => rod(0.18, 1.4, hue, x, 0.65, z)))];
      put([...horse(0x8f5a3f), ...move(horse(0x4a4450), 3.4, 1.4), ...move(horse(0xd9a468), 7, -1)], -17, -96, 2.3); put([...ICE.sheep(kit), ...move(ICE.sheep(kit, 0x4a4450), 3, 2), ...move(ICE.sheep(kit), -2.6, 3)], 15, -52, -2.4); put([...ICE.sheep(kit), ...move(ICE.sheep(kit), 3.4, -1)], -13, -28, 2);
      put([rod(0.09, 6, WHITE, 0, 3, 0), ...[0, 1, 2, 3].map(i => [new T.CylinderGeometry(0.46 - i * 0.07, 0.52 - i * 0.07, 0.75, 8), i % 2 ? WHITE : MAIN, 0.6 + i * 0.74, 5.8, 0, 0, 0, Math.PI / 2])], 9, -14);
      // Signs
      const words = (lines, w, h, bg) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = g.fillStyle = '#23263d'; g.lineWidth = 14; g.strokeRect(12, 12, c.width - 24, c.height - 24); g.textAlign = 'center'; g.textBaseline = 'middle'; const size = Math.min(c.height * 0.74 / lines.length, 92); g.font = `${size}px "Bowlby One", sans-serif`; lines.forEach((t, i) => g.fillText(t, 256, c.height / 2 + (i - (lines.length - 1) / 2) * size * 1.12, 440)); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.Mesh(new T.PlaneGeometry(w, h), toon({ map: t, shade: 0.4 })); };
      const sign = (lines, x, z, turn, w = 8, h = 3.8, up = 3, bg = '#f2b632') => { const o = put([box(w + 0.3, h + 0.3, 0.2, C.bark, 0, up + h / 2, 0), rod(0.18, up + h, C.bark, -w * 0.36, (up + h) / 2, -0.14), rod(0.18, up + h, C.bark, w * 0.36, (up + h) / 2, -0.14)], x, z, turn, undefined, 380), face = words(lines, w, h, bg); face.position.set(0, up + h / 2, 0.13); o.add(face); };
      sign(['SUNSET:', 'AUGUST'], -12, -132, 0.25); sign(['ELF HOUSE AHEAD', 'ROAD MOVED'], bend(-590) + 17, -596, -0.3, 9, 4, 5); sign(['SHOWER FIRST.', 'YES, YOU.'], bend(-862) - 25, -868, 0.4, 8, 4, 3, '#fbf5e6'); sign(['THE FLOOR', 'IS LAVA'], bend(-1060) - 14, -1064, 0.3);
      sign(['BREEZE', 'BIG BREEZE', 'BYE, TENT', 'GO HOME'], bend(-1392) + 15, -1396, -0.3, 8, 6.6, 3, '#fbf5e6');

      // Two people grilling hot dogs on the lava, and a rental car short of some doors
      const cast = Cast(kit); put([...cast.person({ shirt: 0xf2772e, hat: 0xf2772e, hands: [[-0.4, 0.7, 0.8], [0.5, 0.8, 0.9]], y: 0.7 }), ...cast.person({ shirt: 0x3a9bb0, hat: MAIN, hands: [[-0.5, 1.5, 0.3], [0.5, 0.8, 0.9]], x: 1.7, y: 0.7 }), box(0.9, 0.6, 0.8, 0x8a6a52, 0, 0.3, 0), box(0.9, 0.6, 0.8, 0x8a6a52, 1.7, 0.3, 0), rod(0.05, 3, 0x8a6a52, 0.6, 1.2, 2, 1.35), pill(0.16, 0.7, MAIN, 0.6, 1.5, 3.4, 0, 0, Math.PI / 2), rod(0.05, 3, 0x8a6a52, 2.2, 1.2, 2, 1.35), pill(0.16, 0.7, MAIN, 2.2, 1.5, 3.4, 0, 0, Math.PI / 2)], bend(-1268) + 16, -1268, 1.2).scale.setScalar(1.8);
      put([box(4.6, 1.3, 2.2, 0xe8e4da, 0, 1, 0), box(2.7, 1.1, 2, 0xe8e4da, -0.2, 2.1, 0), box(2.3, 0.8, 2.06, 0xa9d4de, -0.2, 2.1, 0), box(1.3, 1.6, 2.26, INK, 0.3, 1.5, 0), ...[-1.4, 1.4].flatMap(x => [-1.05, 1.05].map(z => [new T.CylinderGeometry(0.5, 0.5, 0.35, 10), INK, x, 0.5, z, Math.PI / 2])), box(0.3, 0.3, 1.8, 0xffdf7a, 2.25, 1.1, 0), ...cast.person({ shirt: 0x7b57a8, hands: [[-0.5, 1.6, 0.1], [0.5, 1.6, 0.1]], x: 0.2, y: 1.2 })], bend(-1440) + 23, -1440, -0.6).scale.setScalar(1.5);
      // The old plane on the black sand
      { const hull = new T.CylinderGeometry(2.3, 2.3, 17, 11, 4, true); hull.rotateX(Math.PI / 2); put([[hull, (x, y, z, c) => c.set(Math.abs(y - 0.4) < 0.5 && Math.floor(z * 0.9) % 2 ? INK : y > 1.6 ? 0xc9cfd6 : 0xe4e6e6), 0, 1.5, 0], [new T.SphereGeometry(2.3, 11, 6), 0xd4d8dc, 0, 1.5, 8.3], [new T.ConeGeometry(2.3, 7, 11).rotateX(-Math.PI / 2), 0xb5bcc6, 0, 1.5, -12], box(8, 0.4, 3.6, 0xb5bcc6, -5, 0.7, 2, 0, 0.25, 0.14), box(5, 0.4, 3.4, 0xb5bcc6, 4.4, 0.8, 2, 0, -0.2, -0.2), box(0.4, 1.4, 3, INK, 0, 2.9, 8.8, -0.5), box(1.6, 2.4, 0.3, INK, 2.2, 1.6, -2, 0, Math.PI / 2)], bend(-1590) - 24, -1590, 0.9, undefined, 750).scale.setScalar(1.25); }
      // Vik: a white church with a red roof above the landing field, and a few bright houses
      const house = (wall, roof) => [box(7, 4.4, 6, wall, 0, 2.2, 0), ...[-1, 1].map(s => box(5, 0.4, 7, roof, s * 1.9, 5.7, 0, 0, 0, -s * 0.72)), [new T.CylinderGeometry(3.6, 3.6, 5.8, 3, 1), wall, 0, 5, 0, -Math.PI / 2], ...[-1.9, 1.9].map(x => box(1.1, 1.2, 0.2, 0xffdf7a, x, 2.6, 3.05)), box(1.2, 2.4, 0.2, roof, 0, 1.2, 3.05)];
      for (let i = 0; i < 9; i++) { const z = -2275 - i * 38, x = bend(z) + 42 + (i % 3) * 13; put(house([0xfbf5e6, 0xf2c94c, 0x8fc1d6, 0xf2a7a0][i % 4], [0xd8503f, 0x3f6f8a, 0x4b4a5e][i % 3]), x, z, -1.2, height(x, z) - 0.4, 800); }
      { const z = -2420, x = bend(z) + 76; put([box(8, 7, 14, 0xfdfaf0, 0, 3.5, 0), ...[-1, 1].map(s => box(6.4, 0.6, 15, MAIN, s * 2.4, 8.6, 0, 0, 0, -s * 0.78)), box(4.6, 12, 4.6, 0xfdfaf0, 0, 6, 8), [new T.ConeGeometry(3.7, 9, 4).rotateY(Math.PI / 4), MAIN, 0, 16.4, 8], box(0.3, 2.2, 0.3, INK, 0, 21.6, 8), box(1.3, 0.3, 0.3, INK, 0, 21.8, 8), box(1.6, 3, 0.3, MAIN, 0, 1.5, 10.4), box(1.1, 2, 0.3, 0x8fc1d6, 0, 8, 10.4)], x, z, -1, height(x, z) - 0.5, 1100).scale.setScalar(1.35); }
      // Some people had a picnic on an iceberg. It left.
      { const z = -1880, x = bend(z) - 34; put([[lump(5, 1, 0.2, 0.4), 0xd6f1f4, 0, 0, 0], [lump(3, 0, 0.2, 0.9), 0xbfe6ec, -4, 0.6, -2], box(2, 0.1, 1.6, MAIN, 0.4, 1.95, 0), ...cast.person({ shirt: 0xf2b632, x: -1.6, y: 1.9, hands: [[-0.5, 1.5, 0.2], [0.5, 1.5, 0.2]] }), ...cast.person({ shirt: 0xf0508a, hat: 0x3a9bb0, x: 2.2, y: 1.9 }), rod(0.16, 0.8, 0x5e9a5f, 0.5, 2.4, 0)], x, z, 0.5, -0.2, 420).scale.setScalar(1.4); }

      // Four seasons in one flight, all as one cloud of specks that travels with the camera: rain in the canyon, ash and
      // sparks by the volcano, sideways snow on the plain, clear again at the sea
      const N = 1700, spots = new Float32Array(N * 3), luckOf = new Float32Array(N); for (let i = 0; i < N * 3; i++) spots[i] = rnd(); for (let i = 0; i < N; i++) luckOf[i] = (i + 0.5) / N;
      const bitsOf = new T.BufferGeometry(); bitsOf.setAttribute('position', new T.BufferAttribute(spots, 3)); bitsOf.setAttribute('luck', new T.BufferAttribute(luckOf, 1));
      const sky = new T.Points(bitsOf, new T.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { clock: art.clock, dotSize: art.dot },
        vertexShader: `attribute float luck;uniform float clock,dotSize;varying float fade,wet;varying vec3 tint;
          float span(float a,float b,float z){return smoothstep(a,a-50.,z)*(1.-smoothstep(b+50.,b,z));}
          void main(){float z=cameraPosition.z,rain=span(-550.,-850.,z),ash=span(-1030.,-1390.,z),snow=span(-1400.,-1650.,z);wet=step(ash+snow,rain);
          vec3 room=vec3(64.,40.,64.),drift=wet>.5?vec3(clock*5.,-clock*30.,0.):snow>ash?vec3(-clock*24.+sin(clock+luck*40.),-clock*4.,clock*5.):vec3(-clock*2.+sin(clock*.7+luck*40.),clock*(luck>.8?3.:-1.6),0.);
          vec3 w=mod(position*room+drift-cameraPosition,room)-room*.5+cameraPosition;vec4 p=viewMatrix*vec4(w,1.);
          tint=wet>.5?vec3(.9,.97,1.):snow>ash?vec3(1.,.995,.98):luck>.8?vec3(1.,.58,.16):vec3(.3,.28,.36);
          fade=step(fract(luck*61.),rain*.75+ash*.42+snow)*smoothstep(32.,25.,-p.z)*smoothstep(1.5,5.,-p.z);
          gl_Position=projectionMatrix*p;gl_PointSize=(wet>.5?min(dotSize*13.,dotSize*110./max(-p.z,1.)):min(dotSize*3.2,dotSize*(11.+luck*9.)/max(-p.z,1.)))*step(.01,fade);}`,
        fragmentShader: 'varying float fade,wet;varying vec3 tint;void main(){vec2 c=gl_PointCoord-.5;if(fade<.01||(wet>.5?abs(c.x+c.y*.16)>.025:length(c)>.5))discard;gl_FragColor=vec4(tint,fade*(wet>.5?.6:.95));}'
      })); sky.frustumCulled = false; sky.renderOrder = 3; group.add(sky);
    }
  });
}
