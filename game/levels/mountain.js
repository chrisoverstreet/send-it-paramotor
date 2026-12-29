// Mountain pass: run off a high meadow, drop into a pine canyon, climb into the snow, sneak between a yeti's legs and
// ski the glacier down to a cold lake. Snow, peaks and scenery are here; what you dodge is in obstacles/mountain.js
{
  const BEND = [[-330, 0], [-480, 34], [-650, -30], [-820, 28], [-980, -18], [-1130, 22], [-1270, 0], [-1480, 0], [-1650, -42], [-1810, 36], [-1960, -8], [-2100, 0]];
  // Height of the line at each z
  const LINE = [[60, 111], [-35, 112], [-100, 121], [-215, 127], [-330, 127], [-600, 57], [-985, 57], [-1235, 97], [-1500, 97], [-1880, 7.5], [-1950, 7.5], [-1990, 1.3], [-2065, 1.3], [-2105, 8], [-2700, 8]];
  // Half the width of the valley floor, how high its walls go, and where the snow starts
  const WIDE = [[-330, 45], [-600, 25], [-960, 25], [-1200, 32], [-1440, 27], [-1620, 42], [-1860, 34], [-1990, 70], [-2300, 95]];
  const WALL = [[-200, 70], [-600, 105], [-1100, 120], [-1440, 170], [-1800, 110], [-2100, 75]];
  const SNOW = [[0, 134], [-240, 134], [-420, 92], [-800, 74], [-1080, 62], [-1300, 40], [-1800, 24], [-2050, 34]];
  // The meadow stays at 110 m, then the ground falls away under your feet
  const DROP = [[-185, 110], [-430, 48], [-640, 48]];
  const C = {
    ink: 0x2b2c50, haze: [0xe6dcec, 0xffdcc2], sky: [0xcdd6f0, 0x86a4de, 0x4668b6], cloud: [0xfff6f2, 0xcfcfe8], sun: 0xfff0d0, mist: 1250, shade: [0.5, 0.55, 0.82],
    ridges: [0xc9c6e4, 0xa7addb, 0x8290c4], land: [0xa9b765, 0x86a25c, 0xf7f2f2, 0xc9c3cf, 0x9c9bb2, 0x9a93ab], patch: [0.93, 0.95, 1],
    water: [0xa4e0dc, 0x3585b0, 0xf6fbff], bark: 0x6b5150, trees: [[0xe3a548, 0xedbb5a], [0x3f7674, 0x4b8780], [0xe3a548], [0x7c9a5c]],
    grass: [0xa3b45c, 0xc8cb76], reeds: [0xb5b465], flowers: [0xfffaf2, 0x8f7fd6, 0xf07a8a], props: [0xd8503f, 0xfbf3e6, 0xb99b80, 0xf2b632], gem: [0xffc220, 0xf0408a]
  };

  addLevel('mountains', {
    name: 'Mountain pass', order: 2, blurb: 'Thin air, thick snow, one very large local.', picture: '<rect width="160" height="90" fill="#8fb4e3"/><circle cx="26" cy="20" r="10" fill="#fff3c2"/><path d="M-6 74L34 26l22 24L92 8l40 48 14-14 22 30v24H-6z" fill="#8a93bf" stroke="#22304a" stroke-width="2.5"/><path d="M92 8L70 34l10-3 9 8 9-9 13 5zM34 26L22 40l8-2 6 5 9-6z" fill="#fff"/><path d="M0 74q44-16 88-4t72-6v26H0z" fill="#eef3fb"/><path d="M22 84l7-22 7 22zM38 86l6-17 6 17zM126 84l7-22 7 22z" fill="#3b7f6c" stroke="#22304a" stroke-width="2"/>', colors: C, ending: 'Over the pass', fly: 'Fly the mountains', plants: false, pose: p => p.z < -1180,
    music: { bpm: 112, pluck: 'guitar', voice: 'triangle', chords: 'C C F C C Am D G C C F C F C G C', lead: 'g4 - c5 - e5 - g5 - e5 - c5 - g4 - - - | e4 - g4 - c5 - e5 - c5 - - - - - - - | a4 - c5 - f5 - a5 - f5 - c5 - a4 - - - | g4 - c5 - e5 - d5 - c5 - - - - - - -' },
    // Three numbers for the ground shader below: how snowy, how rocky, and how dry the grass is
    paint: (c, x, h, z, steep) => { const k = i => Math.max(0, Math.min(1, i)); c.setRGB(k((h - at(SNOW, z)) / 44 + 0.5), k(steep * 1.15), k(0.5 + 0.5 * Math.sin(x * 0.02 + z * 0.013))); },
    course: ({ smooth }) => {
      const bend = z => at(BEND, z), lean = z => 1 / Math.hypot(1, (bend(z + 2) - bend(z - 2)) / 4), lineY = z => at(LINE, z);
      const floor = z => z > -620 ? at(DROP, z) : z > -1885 ? lineY(z) - 9 : -1.5 - 3 * smooth(-1885, -1960, z);
      const crag = (x, z) => 1 - Math.abs(Math.sin(x * 0.017 + Math.sin(z * 0.011) * 1.4)) * 0.45 - Math.abs(Math.sin(z * 0.019 + x * 0.006 + 1)) * 0.4;
      const height = (x, z) => {
        const off = x - bend(z), d = Math.abs(off) * lean(z), w = at(WIDE, z), rough = crag(x, z), open = smooth(-190, -420, z);
        const shore = z < -1840 ? smooth(-1840, -1900, z) * 5 * smooth(w - 6, w + 10, d) : 0;
        const valley = floor(z) + shore + smooth(w, w + 125, d) ** 0.85 * at(WALL, z) * rough + 170 * smooth(190, 900, d) * (0.6 + 0.4 * rough);
        if (open >= 1) return valley;
        // Around the launch: a green shelf, with the mountain going up on the left and thin air on the right
        const shelf = 110 - 1.2 * Math.sin(x * 0.05) * smooth(12, 40, Math.abs(x)) + (off < 0 ? smooth(48, 210, d) * 105 * rough + 120 * smooth(200, 800, d) : -smooth(46, 190, d) * 85 * rough + 190 * smooth(330, 900, d) * rough);
        return shelf * (1 - open) + valley * open;
      };
      const fine = []; for (let z = 40; z > -2560; z -= 1) fine.push([bend(z), lineY(z), z]);
      return {
        loop: false, bend, fine, height, water: true, waterFrom: -2490, start: { x: 0, z: 0, ground: true }, finish: -2270, landing: { from: 70, to: 280 }, firstGem: -82, par: 285,
        gates: [{ type: 'hopCloud', name: 'cloud1', z: -290 }, { type: 'diveCloud', name: 'cloud2', z: -640 }, { type: 'ropeBridge', name: 'rope', z: -925 }, { type: 'cableway', name: 'cable', z: -1268 },
          { type: 'yetiLegs', name: 'yeti', z: -1440 }, { type: 'iceArch', name: 'arch', z: -1925 }, { type: 'laundry', name: 'laundry', z: -2150 }],
        rings: [{ z: -200 }, { z: -395 }, { z: -480 }, { z: -870 }, { z: -1215 }, { z: -1375 }, { z: -1530 }, { z: -1850 }, { z: -2100, up: 1 }, { z: -2240 }],
        drops: [{ z: -385, to: -590, slope: 0.75, low: 57, rings: [22, 44, 66, 96, 126] }],   // big ears down to the valley floor: see ears.js
        wingRows: [{ z: -165, side: 0 }, { z: -350, side: 6.5 }, { z: -545, side: -7.5 }, { z: -860, side: -6 }, { z: -1200, side: 5 }, { z: -1380, side: 0 }, { z: -1505, side: 6.5 }, { z: -2030, side: 5 }, { z: -2215, side: -6 }],
        obstacles: [
          ...(OBSTACLES.neighbor ? [{ type: 'neighbor', z: -1550, who: 'house', wall: 0xb98262 }, { type: 'neighbor', z: -1735, who: 'horses' }] : []),   // someone's quiet afternoon: hop over it
          ...[-705, -751, -797, -843].map((z, i) => ({ type: 'snowPine', z, side: i % 2 ? 5.5 : -5.5 })),
          { type: 'choughs', z: -450, side: 6 }, { type: 'leapingDeer', z: -985, side: 7 },
          { type: 'snowball', z: -1045, says: 'Heeeelp!', side: -6.5 }, { type: 'snowball', z: -1100, says: 'Best holiday EVER', side: 6.5 }, { type: 'snowball', z: -1160, says: 'Is this the red run?', side: -6 },
          { type: 'cableCars', z: -1268 }, { type: 'bridgeGoat', z: -925, side: -7, line: 6.2 }, { type: 'deer', z: -66, side: -13, shades: true, dodge: false }, { type: 'pilot', z: -1848, side: -9, look: 2, says: 'Did the yeti wave at you too?' }, { type: 'crosswind', z: -1330, side: 1 }, { type: 'yeti', z: -1440 },
          { type: 'thrower', z: -1555, side: 20 }, { type: 'partyBalloon', z: -1610, side: -10 }, { type: 'partyBalloon', z: -1675, side: 10.5, look: 1 }, { type: 'thrower', z: -1730, side: -20 }, { type: 'crag', z: -1785, side: 6.5 },
          { type: 'skier', z: -1500 }, { type: 'wingtip', z: -480, side: -1 }, { type: 'wingtip', z: -1300, side: 1 }, { type: 'sauna', z: -2010, side: -8 }, { type: 'floe', z: -2070, side: -7 }
        ]
      };
    },

    dress: kit => {
      const { T, art, toon, join, lump, mat, rnd, smooth, course, group, height, show, INK, MAIN, WHITE, TRIM } = kit, { bend } = course; course.show = show;
      const tone = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
      // Snow, rock and grass with crisp torn edges, like cut paper. Red says how snowy a corner is, green how rocky.
      const ground = toon({ vertexColors: true, dots: 0.8, drift: true, extra: `vec3 is=diffuseColor.rgb;float wide=texture2D(noise,spot.xz*.0062).r,fine=texture2D(noise,spot.xz*.031+spot.y*.013).g,tear=(wide-.5)*.95+(fine-.5)*.3;
        float seam=sin(spot.y*.42+(wide-.5)*16.+(fine-.5)*5.);
        vec3 grass=mix(${tone(C.land[0])},${tone(C.land[1])},smoothstep(.49,.51,is.b*.5+wide*.5));
        vec3 stone=mix(${tone(0x85809d)},${tone(0xa9a2b8)},smoothstep(-.06,.06,seam+.25));
        vec3 snow=mix(${tone(0xe3e4f3)},${tone(0xfbf7f5)},smoothstep(.485,.5,wide*.7+fine*.3));
        float white=smoothstep(.49,.51,is.r+tear*.62-is.g*.24),bare=smoothstep(.49,.51,is.g+tear*.55-is.r*.12);
        diffuseColor.rgb=mix(mix(grass,snow,white),stone,bare);
        diffuseColor.rgb=mix(diffuseColor.rgb,${tone(C.land[3])},1.-smoothstep(.9,1.1,spot.y+(fine-.5)*2.));` });
      group.children[0].material = ground;

      // Big peaks on both sides, all one shape
      const peak = (x, z, r, tall, turn) => {
        const g = new T.ConeGeometry(r, tall, 9, 6), a = g.attributes.position; g.rotateY(turn);
        for (let i = 0; i < a.count; i++) { const y = a.getY(i) / tall + 0.5, px = a.getX(i), pz = a.getZ(i), t = Math.atan2(pz, px), k = 1 + (0.26 * Math.sin(t * 3 + turn * 5) + 0.16 * Math.sin(t * 5 + y * 7 + turn)) * (1 - y * 0.6); a.setXYZ(i, px * k + y * y * r * 0.12 * Math.sin(turn * 3), a.getY(i) + tall * 0.05 * Math.sin(t * 4 + y * 9) * (1 - y), pz * k); }
        const foot = Math.min(...[0, 1, 2, 3, 4, 5, 6, 7].map(k => height(x + Math.cos(k * 0.785) * r, z + Math.sin(k * 0.785) * r))) - 15, top = height(x, z) - 30 + tall, base = foot; g.scale(1, (top - foot) / tall, 1); const f = g.toNonIndexed(); f.computeVertexNormals(); return [f, (_, y, __, c) => c.setRGB(Math.max(0, Math.min(1, ((base + top) / 2 + y - at(SNOW, z)) / 60 + 0.5)), 0.4, 0.5), x, (base + top) / 2, z];
      };
      const peaks = join([[-330, -520, 170, 250], [330, -640, 190, 290], [-300, -900, 150, 230], [290, -1080, 160, 260], [-270, -1330, 150, 300], [260, -1420, 140, 280], [-360, -1700, 190, 300], [370, -1830, 200, 330], [-420, -2150, 210, 270], [120, -2850, 330, 420], [-330, -2750, 300, 330], [520, -2500, 260, 340], [560, -260, 230, 330], [-430, -120, 190, 260]].map(([x, z, r, h], i) => peak(x + bend(z), z, r, h, i * 1.7)));
      group.add(new T.Mesh(peaks, ground), new T.Mesh(peaks, art.outline(0.0032, { most: 2.2 })));

      // Lake, wider than the river the engine draws
      const zs = kit.steps(-1870, -2490, 10), xs = [-140, -110, -90, -75, -62, -50, -42, -34, -26, -16, 0, 16, 26, 34, 42, 50, 62, 75, 90, 110, 140], p = [], deep = [], index = [], n = xs.length;
      zs.forEach((z, r) => xs.forEach((o, i) => { const x = bend(z) + o, k = r * n + i; p.push(x, 0, z); deep.push(-height(x, z)); if (r && i) index.push(k - n - 1, k, k - 1, k - n - 1, k - n, k); }));
      const lake = new T.BufferGeometry(); lake.setAttribute('position', new T.Float32BufferAttribute(p, 3)); lake.setAttribute('deep', new T.Float32BufferAttribute(deep, 1)); lake.setIndex(index); group.add(new T.Mesh(lake, art.water));

      // Pines carrying snow, and golden larches lower down. Each one twice: full up close, simple from further off.
      const cone = (r, h, y, n, c) => [new T.ConeGeometry(r, h, n, 1, true), c, 0, y, 0], GREEN = [0x37696b, 0x41787a, 0x4d8983], SNOWY = 0xf8f6fb;
      const pine = n => join([[new T.CylinderGeometry(0.22, 0.36, 2, 5, 1, true), C.bark, 0, 0.9, 0], ...[[2.4, 3.4, 3], [1.9, 3, 4.9], [1.35, 2.8, 6.7]].flatMap(([r, h, y], i) => [cone(r, h, y, n, GREEN[i]), cone(r * 0.66, h * 0.62, y + h * 0.25, n, SNOWY)])]);
      const pineFar = join([cone(2.4, 4, 3.3, 6, GREEN[0]), cone(1.7, 4, 6, 6, GREEN[2]), cone(1.25, 2.9, 6.9, 5, SNOWY)]);
      const kinds = [[pine(9), pineFar], art.trees[1]], woods = [[], []];
      for (let i = 0; i < 2250; i++) {
        const z = 330 - rnd() * 2800, w = z > -330 ? 34 : at(WIDE, z), o = w + 7 + 210 * rnd() ** 1.5, x = bend(z) + (rnd() < 0.5 ? -o : o), y = height(x, z), snow = (y - at(SNOW, z)) / 44 + 0.5;
        const slope = Math.hypot(height(x + 4, z) - y, height(x, z + 4) - y) / 4, grove = Math.sin(x * 0.033 + 2) + Math.sin(z * 0.029 + x * 0.008) + 0.5 * Math.sin(z * 0.08);
        if (slope > 1.15 || y < 2.5 || snow > 1.7 || (z < -1300 && z > -1560) || grove + rnd() * 1.5 < 0.5 + Math.max(0, snow - 0.6)) continue;
        const gold = snow < 0.42 && rnd() < 0.42 ? 1 : 0; woods[gold].push({ x, y: y - 0.4, z, size: 0.85 + rnd() * 0.95, tall: 0.95 + rnd() * 0.3, turn: rnd() * 6.28, color: gold ? C.trees[0][rnd() < 0.5 ? 0 : 1] : rnd() < 0.5 ? 0xffffff : 0xeef2fb });
      }
      woods.forEach((list, k) => { for (const o of art.scatter(group, kinds[k][0], art.leafy, list, 170, true)) { show(o, -1e9, 70); show(art.twin(o, kinds[k][1], art.leafy), 70, 700); show(art.twin(o, kinds[k][0], art.leafInk), -1e9, 70); } });

      // Alpine meadow: short grass and lots of flowers, only where there's no snow
      const short = [[], []];
      for (let i = 0; i < 2600; i++) { const z = 50 - rnd() * 1000, o = 3 + rnd() ** 1.4 * 45, x = bend(z) + (rnd() < 0.5 ? -o : o), y = height(x, z); if ((y - at(SNOW, z)) / 44 > -0.25 || (z < -210 && z > -520)) continue; const f = rnd() < 0.42 ? 1 : 0; short[f].push({ x, y: y - 0.05, z, size: 0.8 + rnd() * 0.8, turn: rnd() * 6.28, color: f ? C.flowers[Math.floor(rnd() * 3)] : C.grass[Math.floor(rnd() * 2)] }); }
      short.forEach((list, k) => { for (const o of art.scatter(group, art.tufts[k ? 2 : 0], art.grassy, list, 130, false)) show(o, -1e9, 140); });

      // Boulders with snow on top
      const stones = []; const stone = join([[lump(1.6, 1, 0.24, 0.8), 0x9a93ab, 0, 0.3, 0], [lump(1.4, 0, 0.2, 0.55), 0xffffff, 0, 1, 0]]);
      for (let i = 0; i < 190; i++) { const z = -430 - rnd() * 1430, w = at(WIDE, z), o = w * 0.55 + rnd() * 60, x = bend(z) + (rnd() < 0.5 ? -o : o); stones.push({ x, y: height(x, z), z, size: 0.5 + rnd() ** 2 * 2.6, turn: rnd() * 6, color: 0xffffff }); }
      for (const o of art.scatter(group, stone, toon({ vertexColors: true, flatShading: true }), stones, 170, false)) show(o, -1e9, 320);

      // One painted model for each cluster of set dressing
      const paint = toon({ vertexColors: true, flatShading: true }), pen = art.outline(0.0042, { most: 0.3 });
      const put = (parts, x, z, turn = 0, y = height(x, z), far = 700) => { const g = join(parts), o = new T.Group(), body = new T.Mesh(g, paint); body.castShadow = true; o.add(body, new T.Mesh(g, pen)); o.position.set(x, y, z); o.rotation.y = turn; group.add(o); o.updateMatrixWorld(true); show(o, -1e9, far); return o; };
      const box = (w, h, d, c, x, y, z, rx, ry, rz) => [new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz], ball = (r, c, x, y, z) => [new T.IcosahedronGeometry(r, 1), c, x, y, z], stick = (r, h, c, x, y, z, rx, ry, rz) => [new T.CylinderGeometry(r, r, h, 6), c, x, y, z, rx, ry, rz];
      // Cows with bells, thoroughly unimpressed
      const cow = [[new T.CapsuleGeometry(0.75, 1.5, 3, 8), (x, y, z, c) => c.set(Math.sin(x * 5 + y * 4) + Math.sin(z * 6 + y * 3) > 0.35 ? 0x8a5a44 : 0xfbf3e6), 0, 1.6, 0, Math.PI / 2], ...[-0.45, 0.45].flatMap(x => [-0.8, 0.8].map(z => stick(0.16, 1.1, 0xfbf3e6, x, 0.55, z))), box(0.62, 0.62, 0.9, 0x8a5a44, 0, 2.15, 1.75), box(0.5, 0.36, 0.3, 0xf2b0a4, 0, 2, 2.3), stick(0.07, 0.4, WHITE, -0.34, 2.6, 1.6, 0, 0, 0.5), stick(0.07, 0.4, WHITE, 0.34, 2.6, 1.6, 0, 0, -0.5), box(0.4, 0.16, 0.12, 0x8a5a44, -0.5, 2.3, 1.6), box(0.4, 0.16, 0.12, 0x8a5a44, 0.5, 2.3, 1.6), box(0.7, 0.12, 0.7, MAIN, 0, 1.75, 1.4, 0.5), [new T.CylinderGeometry(0.14, 0.26, 0.36, 7), TRIM, 0, 1.35, 1.6], ball(0.09, INK, -0.2, 2.25, 2.21), ball(0.09, INK, 0.2, 2.25, 2.21)];
      [[-13, -38, 1.9], [15, -58, -2.2], [-19, -84, 2.6], [22, -110, -1.2], [-24, -20, 0.6]].forEach(([x, z, a]) => put(cow, x, z, a));
      // A launch sock, a bench, and a sign that has seen things
      put([stick(0.09, 6, WHITE, 0, 3, 0), ...[0, 1, 2, 3].map(i => [new T.CylinderGeometry(0.46 - i * 0.07, 0.52 - i * 0.07, 0.75, 8), i % 2 ? WHITE : MAIN, 0.6 + i * 0.74, 5.8 - i * 0.05, 0, 0, 0, Math.PI / 2])], 9, -14);
      const words = (lines, w, h, bg) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = g.fillStyle = '#2b2c50'; g.lineWidth = 14; g.strokeRect(12, 12, c.width - 24, c.height - 24); g.textAlign = 'center'; g.textBaseline = 'middle'; const size = Math.min(c.height * 0.72 / lines.length, 92); g.font = `${size}px "Bowlby One", sans-serif`; lines.forEach((t, i) => g.fillText(t, 256, c.height / 2 + (i - (lines.length - 1) / 2) * size * 1.12, 440)); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.Mesh(new T.PlaneGeometry(w, h), toon({ map: t, shade: 0.4 })); };
      const sign = (lines, x, z, turn, w = 7, h = 3.6, up = 3.4, bg = '#f2b632') => { const o = put([box(w + 0.3, h + 0.3, 0.2, C.bark, 0, up + h / 2, 0), stick(0.16, up + h, C.bark, -w * 0.36, (up + h) / 2, -0.12), stick(0.16, up + h, C.bark, w * 0.36, (up + h) / 2, -0.12)], x, z, turn, undefined, 420), face = words(lines, w, h, bg); face.position.set(0, up + h / 2, 0.13); o.add(face); };
      sign(['CLIFF AHEAD', '(THE GOOD KIND)'], -11, -150, 0.25, 8, 3.4, 2);
      sign(['FALLING ROCKS', 'THEY SAY HI'], bend(-1000) - 17, -1002, 0.25);
      sign(['NO YETIS', 'PAST THIS POINT'], 15, -1345, -0.2, 9, 4.2, 4);
      sign(['SLOW', 'YETI AT WORK'], -16, -1290, 0.2, 8, 4, 3);
      // Village on the lake
      const house = (wall, roof) => [box(9, 6, 8, wall, 0, 3, 0), box(9.2, 2, 8.2, 0xe9e2df, 0, 1, 0), ...[-1, 1].flatMap(s => [box(7.2, 0.5, 11, roof, s * 2.75, 7.7, 0, 0, 0, -s * 0.62), box(7, 0.6, 10.8, 0xfdfafb, s * 2.85, 8.15, 0, 0, 0, -s * 0.62)]), [new T.CylinderGeometry(4.6, 4.6, 7.9, 3, 1), wall, 0, 7.1, 0, -Math.PI / 2, 0, 0], box(1.2, 3, 1.2, 0xb0675a, 2.4, 10, -2), ...[-2.6, 0, 2.6].map(x => box(1.3, 1.5, 0.2, 0xffd977, x, 4.2, 4.05)), box(9.4, 0.5, 1.6, roof, 0, 2.9, 4.6), ...[-3, -1, 1, 3].map(x => box(1.1, 0.5, 0.5, x % 3 ? 0xe8506a : 0xf6c640, x, 3.4, 5.2))];
      for (let i = 0; i < 15; i++) { const s = i % 2 ? 1 : -1, z = -1985 - i * 27, o = at(WIDE, z) + 16 + (i % 3) * 9, x = bend(z) + s * o; put(house([0xb98262, 0xa56f56, 0xf4e6d2][i % 3], [0x7a4a40, 0x8d4f43][i % 2]), x, z, -s * 1.35, height(x, z) - 0.6, 900); }
      { const z = -2330, x = bend(z) - at(WIDE, z) - 6; put([box(7, 17, 7, 0xf6ecdf, 0, 8.5, 0), box(8, 0.8, 8, 0xd9cbbd, 0, 16.6, 0), [new T.SphereGeometry(4.2, 10, 8), 0x4f8f86, 0, 19.6, 0], [new T.ConeGeometry(1.6, 7, 8), 0x4f8f86, 0, 25.6, 0], ball(0.6, TRIM, 0, 29.4, 0), [new T.CylinderGeometry(1.9, 1.9, 0.4, 14), WHITE, 0, 13, 3.6, Math.PI / 2], box(0.3, 1.5, 0.2, INK, 0, 13.5, 3.9), box(1.1, 0.3, 0.2, INK, 0.4, 13, 3.9), box(10, 9, 16, 0xf6ecdf, 0, 4.5, -11), ...[-1, 1].map(s => box(8.4, 0.7, 17, 0xfdfafb, s * 3, 11, -11, 0, 0, -s * 0.72))], x, z, 0.7, height(x, z) - 0.8, 1300); }

      // Snowfall that travels with the camera: a few flakes low down, a proper storm on the pass, clear again at the lake
      const FLAKES = 2000, spots = new Float32Array(FLAKES * 3), luck = new Float32Array(FLAKES); for (let i = 0; i < FLAKES * 3; i++) spots[i] = rnd(); for (let i = 0; i < FLAKES; i++) luck[i] = (i + 0.5) / FLAKES;
      const flakes = new T.BufferGeometry(); flakes.setAttribute('position', new T.BufferAttribute(spots, 3)); flakes.setAttribute('luck', new T.BufferAttribute(luck, 1));
      const snow = new T.Points(flakes, new T.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: { clock: art.clock, dotSize: art.dot },
        vertexShader: `attribute float luck;uniform float clock,dotSize;varying float fade;
          void main(){float z=cameraPosition.z,storm=smoothstep(-900.,-1330.,z)*(1.-smoothstep(-1560.,-1880.,z)),some=smoothstep(-560.,-1000.,z)*(1.-smoothstep(-1800.,-2000.,z)),most=.02+.3*some+.68*storm;
          vec3 room=vec3(72.,44.,72.),drift=vec3(clock*(2.+9.*storm)+sin(clock*.9+luck*40.)*1.2,-clock*(3.2+luck*2.+storm*2.),clock*(1.+5.*storm));
          vec3 w=mod(position*room+drift-cameraPosition,room)-room*.5+cameraPosition;vec4 p=viewMatrix*vec4(w,1.);
          fade=step(fract(luck*61.),most)*smoothstep(36.,28.,-p.z)*smoothstep(1.5,5.,-p.z);gl_Position=projectionMatrix*p;gl_PointSize=min(dotSize*3.4,dotSize*(12.+luck*10.)/max(-p.z,1.))*step(.01,fade);}`,
        fragmentShader: 'varying float fade;void main(){float r=length(gl_PointCoord-.5);if(r>.5||fade<.01)discard;gl_FragColor=vec4(mix(vec3(1.,.995,1.),vec3(.66,.7,.88),smoothstep(.36,.42,r)),fade*.95);}'
      })); snow.frustumCulled = false; snow.renderOrder = 3; group.add(snow);
    }
  });

  // A value read off a list of [z, value], easing from one to the next
  function at(list, z) { if (z >= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) { const [z1, b] = list[i], [z0, a] = list[i - 1]; if (z > z1) { const t = (z0 - z) / (z0 - z1); return a + (b - a) * t * t * (3 - 2 * t); } } return list.at(-1)[1]; }
}
