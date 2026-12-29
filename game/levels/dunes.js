// Sand dunes: launch from camp on the biggest dune, run the flamethrowers, jump the freight train, drag your feet through
// the oasis, get lost in a sandstorm, and meet the locals. Late sun, violet shadows.
{
  const STORM = [-1550, -1640, -1930, -2010];   // z where the storm starts, is thickest, starts to clear, and is gone
  // Straight pieces joined smoothly: [[z, value], ...], z going down
  const along = (list, smooth) => z => { let i = 0; while (i < list.length - 2 && z < list[i + 1][0]) i++; const [a, u] = list[i], [b, w] = list[i + 1]; return u + (w - u) * smooth(0, 1, (a - z) / (a - b)); };

  addLevel('dunes', {
    name: 'Sand dunes', order: 3, blurb: 'Fire, camels, and something under the sand.', picture: '<rect width="160" height="90" fill="#e39a9a"/><circle cx="112" cy="34" r="15" fill="#ffe9b0"/><path d="M0 58q30-22 62-4t98-10v46H0z" fill="#d98a5a"/><path d="M0 74q50-30 92-8 34 14 68-4v28H0z" fill="#efb878" stroke="#22304a" stroke-width="2.5"/><path d="M30 66V42m0 14h-8v-9m8 5h8v-9" fill="none" stroke="#22304a" stroke-width="8" stroke-linecap="round"/><path d="M30 66V42m0 14h-8v-9m8 5h8v-9" fill="none" stroke="#5e9a5f" stroke-width="4" stroke-linecap="round"/><path d="M132 62q-7-11 0-22 7 11 0 22z" fill="#f2923a" stroke="#22304a" stroke-width="2"/>', ending: 'Across the dunes', fly: 'Fly the dunes', pose: p => p.z < -690, plants: false,
    // A slow camel walk in a desert scale
    music: { bpm: 108, pluck: 'oud', voice: 'triangle', bass: 'triangle', chords: 'E E F E E E F E Am Am E E Dm F E E', roll: [0, 2, 1, 2, 3, 1, 0, 2],
      lead: 'e5 - - f5 e5 - d5 - c5 - b4 - - - - - | b4 - c5 - b4 - ab4 - b4 - - - - - - - | c5 - - d5 c5 - b4 - a4 - c5 - - - - - | b4 - ab4 - f4 - ab4 - e4 - - - - - - - | e5 - - f5 e5 - ab5 - f5 - e5 - - - - - | d5 - c5 - b4 - c5 - d5 - e5 - - - - - | f5 - e5 - d5 - c5 - a4 - c5 - - - - - | b4 - - c5 b4 - ab4 - e4 - - - - - - - | a4 - - b4 c5 - - d5 e5 - - - c5 - - - | a5 - ab5 - a5 - e5 - c5 - a4 - - - - - | b4 - - c5 d5 - - c5 b4 - - - ab4 - - - | e5 - f5 - e5 - d5 - b4 - - - - - - - | d5 - - e5 f5 - - e5 d5 - - - a4 - - - | c5 - d5 - c5 - a4 - f4 - a4 - c5 - - - | b4 - c5 - b4 - ab4 - f4 - ab4 - b4 - - - | e4 - - - e5 - - - e4 - - - - - - -' },
    colors: {
      ink: 0x3b2347, haze: [0xf7d3b0, 0xffe6ad], sky: [0xf3b99a, 0xc98fa3, 0x7c6f9f], cloud: [0xffeed8, 0xe6b3a8], sun: 0xfff6d2, mist: 1150, shade: [0.56, 0.45, 0.66],
      ridges: [0xe3aaa0, 0xc98d98, 0xa9758f], land: [0xeebb86, 0xf0b07a, 0xf4c795, 0xf7d3a0, 0x8f9a5e, 0xc98763], patch: [0.965, 0.95, 0.96],
      water: [0x8fdcc8, 0x2f9aa6, 0xfdf8e6], bark: 0x7d4f4a, trees: [[0x5f9a63, 0x79ab5c, 0x4c8a66, 0x8fb35a, 0xd9a84e], [0x3b7f6c], [0x9dbb58], [0x75a85a]],
      grass: [0xb58f55, 0xd0a866], reeds: [0x8fa65a, 0xb5b465], flowers: [0xfffaec, 0xf2b632, 0xe8705a], props: [0xd2483c, 0xfff1d8, 0x8b6b74, 0xf5b83a], gem: [0xffe03a, 0xf0328a]
    },
    course: ({ smooth }) => {
      const bend = z => smooth(-430, -720, z) * (52 * Math.sin((z + 720) * Math.PI / 235) + 30 * Math.sin((z + 720) * Math.PI / 620));
      const lean = z => 1 / Math.hypot(1, (bend(z + 2) - bend(z - 2)) / 4);
      const lineY = along([[60, 23], [-35, 24], [-100, 33], [-260, 58], [-330, 58], [-560, 11], [-690, 11], [-790, 22], [-880, 11.5], [-1040, 11.5], [-1085, 13], [-1140, 13], [-1205, 1.3], [-1300, 1.3], [-1350, 11.5], [-1500, 11.5], [-1590, 25], [-1690, 11.5], [-2090, 11.5], [-2170, 14], [-2400, 14]], smooth);
      // The sand right under the line: a giant launch dune, two crests to surf over, and a dip that holds the oasis
      const floor = along([[90, 14], [40, 22], [-90, 22], [-310, 47], [-350, 45], [-440, 3], [-700, 2.5], [-780, 12.5], [-795, 12.5], [-845, 2.5], [-1140, 2.5], [-1185, -2.6], [-1310, -2.6], [-1345, 2.5], [-1500, 2.5], [-1583, 15.5], [-1598, 15.5], [-1650, 2.5], [-2400, 2.5]], smooth);
      // A long gentle side facing the wind and a short steep one behind the crest, like real dunes
      const dune = u => { u -= Math.floor(u); return u < 0.68 ? smooth(-0.12, 0.68, u) * 1.02 - 0.02 : 1 - smooth(0.68, 1.02, u) * 0.98; };
      const height = (x, z) => {
        const d = Math.abs(x - bend(z)) * lean(z), warp = 0.34 * Math.sin(z * 0.0105 + x * 0.004) + 0.13 * Math.sin(z * 0.027 + 1.3), far = smooth(260, 620, d);
        const near = dune(x / 134 + z / 290 + warp), big = dune(x / 640 + z / 1500 + 0.4 * Math.sin(z * 0.0021)), open = smooth(13, 88, d) * (z > -450 ? 0.35 + 0.65 * smooth(-330, -450, z) : 1);
        const mouth = Math.exp(-(((z + 1110) / 42) ** 2)) * smooth(52, 84, d) * 1.3;   // tall sand on both sides where the train goes in
        return floor(z) + open * ((7 + near * 29 * (0.75 + 0.25 * Math.sin(z * 0.006 + (x > 0 ? 2 : 0)))) * (1 - far) + (12 + big * 95) * far) * (1 - Math.min(1, mouth)) + 27 * Math.min(1, mouth);
      };
      const fine = []; for (let z = 40; z > -2480; z -= 1) fine.push([bend(z), lineY(z), z]);
      const fire = Array.from({ length: 4 }, (_, i) => ({ type: 'flamethrower', z: -888 - i * 46, side: i % 2 ? 5.5 : -5.5, beat: i * 0.9 }));
      return {
        loop: false, bend, fine, height, water: true, waterFrom: -1130, start: { x: 0, z: 0, ground: true }, finish: -2235, landing: { from: 60, to: 240, top: 2.6 }, firstGem: -82, par: 285,
        gates: [{ type: 'hopCloud', name: 'cloud1', z: -300 }, { type: 'diveCloud', name: 'cloud2', z: -625 }, { type: 'train', name: 'train', z: -1110 }, { type: 'fireArch', name: 'arch', z: -1850 }, { type: 'worm', name: 'worm', z: -2010 }, { type: 'fireLine', name: 'flames', z: -2135 }],
        rings: [{ z: -200 }, { z: -410 }, { z: -480 }, { z: -680 }, { z: -790, up: 1 }, { z: -1172 }, { z: -1360, up: 1 }, { z: -1590, up: 1 }, { z: -1800 }, { z: -1950 }, { z: -2190, up: 1 }],
        wingRows: [{ z: -172, side: 0 }, { z: -370, side: 6.5 }, { z: -525, side: -8.5 }, { z: -665, side: -7.5 }, { z: -835, side: 6 }, { z: -1235, side: -6.5 }, { z: -1335, side: 6 }, { z: -1545, side: -6.5 }, { z: -1812, side: 0 }, { z: -1955, side: 5 }, { z: -2070, side: -5 }],
        obstacles: [
          ...(OBSTACLES.neighbor ? [{ type: 'neighbor', z: -705, who: 'camp', roof: 0x3f8f92 }, { type: 'neighbor', z: -1600, who: 'camp' }] : []),   // someone's quiet afternoon: hop over it
          { type: 'hose', z: -1873, side: 2.5, from: 1 }, { type: 'wingtip', z: -395, side: 1 }, { type: 'wingtip', z: -1575, side: 1 },
          { type: 'arch', x: bend(-742), z: -742, h: 33 }, { type: 'archHole', x: bend(-742), z: -742 }, { type: 'spire', z: -722, side: 40, dodge: false, h: 30, r: 5 }, { type: 'spire', z: -765, side: -46, dodge: false, h: 36, r: 5.5 }, { type: 'buggy', z: -806, side: 0, x: bend(-806) }, ...fire,
          { type: 'vulture', z: -1060, side: 9, up: 9.5 }, { type: 'camel', z: -1392, side: 17, beat: 0.3 }, { type: 'camel', z: -1430, side: -17, beat: 1.5 }, { type: 'carpet', z: -1478, side: 5 }, { type: 'carpet', z: -1515, side: -4, beat: 2.4, look: 1 },
          { type: 'vulture', z: -1448, side: -10, up: 9, pace: -0.8 }, { type: 'column', z: -1660, side: 6.5, h: 21 }, { type: 'column', z: -1700, side: -6.5, broken: true, h: 15 }, { type: 'colossus', z: -1756, side: 10.5 }, { type: 'vulture', z: -1915, side: 8, up: 9.5, beat: 2 },
          ...[['train', -1110], ['mirage', -1415], ['storm', -1560], ['flames', -1850], ['worm', -2010], ['flames', -2135]].map(([does, z]) => ({ type: 'duneCue', does, z })),
          // Two others out enjoying the day
          ...(OBSTACLES.pilot ? [{ type: 'pilot', z: -452, side: -9.5, look: 2, says: 'Wait, I ordered DESSERT' }, { type: 'pilot', z: -2222, side: 15, look: 3, dodge: false, says: 'Is this the beach?' }] : [])]
      };
    },
    paint: (c, x, h, z, steep) => { if (h > 4 && steep < 0.5) c.offsetHSL(0, 0, 0.018 * Math.sin(z * 0.011 + x * 0.017)); if (steep) c.setRGB(c.r * (1 + steep * 0.12), c.g, c.b * (1 + steep * 0.1)); },
    dress: kit => {
      const { T, L, art, toon, mat, join, lump, bake, rnd, smooth, course, group, height, show, INK, MAIN, WHITE, TRIM, POST } = kit, { bend } = course;
      art.show = show;   // obstacles use it to stay hidden until they're near enough to matter
      const vec = h => `vec3(${[h >> 16 & 255, h >> 8 & 255, h & 255].map(v => (v / 255).toFixed(3))})`;
      const put = (parts, x, z, turn = 0, y = height(x, z), far = 420) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = turn; group.add(g); g.add(new T.Mesh(join(parts), toon({ vertexColors: true, flatShading: true }))); bake(g); return show(g, -1e9, far); };
      const tube = (r, l, r2 = r, n = 7) => new T.CylinderGeometry(r2, r, l, n), slab = (x, y, z) => new T.BoxGeometry(x, y, z);

      // Wind ripples: thin wavy lines in the sand close by
      const field = group.children.find(o => o.material === art.ground);
      field.material = toon({ vertexColors: true, dots: 0.8, drift: true, extra: `float big=texture2D(noise,spot.xz*.0045).r*.7+texture2D(noise,spot.xz*.016).g*.3;diffuseColor.rgb*=mix(vec3(${L.patch.map(v => v.toFixed(3))}),vec3(1.),smoothstep(.495,.505,big));
        float away=length(vViewPosition),wave=(spot.x*.35+spot.z)*.62+texture2D(noise,spot.xz*.012).r*9.,thin=fwidth(wave)*.9,rib=abs(fract(wave)-.5);
        diffuseColor.rgb*=1.-.13*(1.-smoothstep(.07,.07+thin+.03,rib))*smoothstep(.38,.5,texture2D(noise,spot.xz*.03+.3).g)*(1.-smoothstep(45.,120.,away))*step(3.,spot.y);` });

      // Stones and dry scrub whip past, so you can feel the speed
      const pebble = join([[lump(0.6, 0, 0.25, 0.7), 0xffffff, 0, 0.1, 0], [lump(0.35, 0, 0.2, 0.7), 0xffffff, 0.8, 0.05, 0.3]]), stones = [], scrub = [], palms = [];
      for (let i = 0; i < 900; i++) { const z = 30 - rnd() * 2430, d = 4 + rnd() ** 1.5 * 70, x = bend(z) + (rnd() < 0.5 ? -d : d), y = height(x, z); if (y < 2) continue; (rnd() < 0.3 ? stones : scrub).push({ x, y: y - 0.05, z, size: 0.6 + rnd() * (i % 9 ? 0.9 : 2), turn: rnd() * 6.28, color: 0 }); }
      for (const o of stones) o.color = [L.land[5], 0xb97b66, 0xdfa87c][Math.floor(rnd() * 3)]; for (const o of scrub) o.color = L.grass[Math.floor(rnd() * 2)];
      for (const o of [...art.scatter(group, pebble, toon({ vertexColors: true, flatShading: true }), stones, 130, false), ...art.scatter(group, art.tufts[1], art.grassy, scrub, 130, false)]) show(o, -1e9, 230);

      // The oasis: palms and reeds around the water
      const leaf = (a, tip) => { const g = new T.BufferGeometry(), c = Math.cos(a), n = Math.sin(a), at = (r, y, w) => [c * r - n * w, y, n * r + c * w], A = at(0.1, 6.4, 0), B = at(1.7, 7.1, 0.5), C = at(1.7, 7.1, -0.5), D = at(3.5, tip, 0), M = at(1.7, 7.35, 0); g.setAttribute('position', new T.Float32BufferAttribute([...A, ...B, ...M, ...A, ...M, ...C, ...B, ...D, ...M, ...M, ...D, ...C, ...A, ...C, ...B, ...B, ...C, ...D], 3)); g.computeVertexNormals(); return g; };
      const palm = join([...[0, 1, 2, 3].map(i => [tube(0.34 - i * 0.04, 1.7, 0.27 - i * 0.03, 6), i % 2 ? 0xffd9b0 : 0xe0b48c, 0.05 + i * i * 0.07, 0.8 + i * 1.6, 0, 0, 0, -0.06 * i]), ...Array.from({ length: 8 }, (_, i) => [leaf(i * 0.785 + (i % 2) * 0.2, i % 2 ? 4.6 : 5.5), 0xffffff, 0.75, 0, 0]), ...[0, 2, 4].map(a => [new T.SphereGeometry(0.28, 6, 5), 0xc98a5a, 0.75 + Math.cos(a) * 0.35, 6.2, Math.sin(a) * 0.35])]);
      const reeds = [];
      for (let i = 0; i < 400; i++) { const z = -1160 - rnd() * 180, d = 14 + rnd() ** 1.4 * 40, x = bend(z) + (rnd() < 0.5 ? -d : d), y = height(x, z); if (y < 0.4 || y > 9) continue; if (y < 2.6) reeds.push({ x, y: y - 0.1, z, size: 0.8 + rnd() * 0.7, turn: rnd() * 6, color: L.reeds[i % 2] }); else if (palms.length < 34 && palms.every(p => Math.hypot(p.x - x, p.z - z) > 5)) palms.push({ x, y: y - 0.3, z, size: 0.8 + rnd() * 0.8, turn: rnd() * 6.28, color: L.trees[0][i % 4] }); }
      const crown = toon({ vertexColors: true, wind: 0.012, side: T.DoubleSide }); for (const o of art.scatter(group, palm, crown, palms, 170, true)) { show(o, -1e9, 520); show(art.twin(o, palm, art.outline(0.0036, { wind: 0.012, most: 0.2 })), -1e9, 160); }
      for (const o of art.scatter(group, art.tufts[1], art.grassy, reeds, 170, false)) show(o, -1e9, 260);
      // Two camels at the bar, and an inflatable flamingo someone will want back
      for (const [z, side, turn] of [[-1262, 21, 2.7], [-1272, 23, 3.4]]) { const g = new T.Group(), x = bend(z) + side; g.position.set(x, Math.max(0, height(x, z)), z); g.rotation.y = turn; g.scale.setScalar(1.4); OBSTACLES.camel.model(kit, g, side > 22).rotation.z = -1.35; group.add(g); show(g, -1e9, 420); }
      put([[new T.TorusGeometry(1.5, 0.62, 7, 14).rotateX(Math.PI / 2), 0xf28aa8, 0, 0.3, 0], [new T.CapsuleGeometry(0.27, 1.8, 3, 8), 0xf28aa8, 1.5, 1.6, 0, 0, 0, 0.15], [new T.SphereGeometry(0.48, 8, 6), 0xf28aa8, 1.55, 2.8, 0], [new T.ConeGeometry(0.24, 0.8, 6), INK, 2.15, 2.65, 0, 0, 0, -1.9], [slab(0.12, 0.2, 1), INK, 1.75, 2.95, 0]], bend(-1215) - 11, -1215, 0.6, 0);

      // Launch camp
      const tent = c => [[new T.ConeGeometry(3.4, 4.2, 4, 1), (x, y, z, k) => k.set(Math.abs(y) < 0.9 ? WHITE : c), 0, 2, 0, 0, 0.785, 0], [slab(1.3, 2, 0.2), INK, 0, 0.9, 1.75, -0.42, 0, 0]];
      put(tent(MAIN), -17, -24, 0.5); put(tent(0x3f8f92), -24, -38, 0.9); put(tent(TRIM), 19, -46, -0.7);
      put([[tube(0.09, 7), WHITE, 0, 3.4, 0], ...[0, 1, 2, 3].map(i => [new T.CylinderGeometry(0.62 - i * 0.11, 0.52 - i * 0.11, 1.1, 8, 1).rotateZ(Math.PI / 2), i % 2 ? WHITE : MAIN, 0.7 + i * 1.05, 6.6 - i * 0.12, 0])], 13, -20, -0.4);
      const parked = new T.Group(); parked.position.set(16, height(16, -30), -30); parked.rotation.y = 2.2; parked.scale.setScalar(1.3); OBSTACLES.buggy.model(kit, parked); group.add(parked); show(parked, -1e9, 300);
      // Signs, painted by someone with time on their hands
      const sign = (lines, x, z, wide = 7, y) => {
        const c = document.createElement('canvas'), tall = lines.length * 74 + 34; c.width = 512; c.height = tall; const p = c.getContext('2d'); p.fillStyle = '#fff1d8'; p.fillRect(0, 0, 512, tall); p.strokeStyle = kit.INK_CSS; p.lineWidth = 14; p.strokeRect(7, 7, 498, tall - 14); p.fillStyle = kit.INK_CSS; p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = '54px "Bowlby One", Impact, sans-serif'; lines.forEach((t, i) => p.fillText(t, 256, 56 + i * 74, 460));
        const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; const h = wide * tall / 512, g = put([[tube(0.16, h + 4), L.bark, -wide * 0.36, h / 2, -0.15], [tube(0.16, h + 4), L.bark, wide * 0.36, h / 2, -0.15], [slab(wide, h, 0.12), L.bark, 0, 2.4 + h / 2, 0]], x, z, x > bend(z) ? -0.3 : 0.3, y, 260), o = new T.Mesh(new T.PlaneGeometry(wide, h), toon({ map, dots: 0, shade: 0.4 })); o.position.set(0, 2.4 + h / 2, 0.08); g.add(o);
      };
      sign(['BEACH', '900 MILES'], 11, -62, 6); sign(['FIRE AREA', 'NO SMOKING'], bend(-852) + 13, -852, 8); sign(['DO NOT', 'FEED WORM'], bend(-1935) - 13, -1935, 8); sign(['OASIS', 'NO RUNNING'], bend(-1155) - 21, -1155, 7);

      // Bones, some of them bigger than others
      const ribs = []; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) ribs.push([new T.TorusGeometry(3.4 - Math.abs(i - 2.5) * 0.35, 0.27, 5, 9, 1.9), WHITE, 0, 0.4, i * 2.1, 0, s > 0 ? 0 : Math.PI, 0]);
      put([...ribs, [tube(0.35, 15), WHITE, 0, 3.7, 6.2, Math.PI / 2, 0, 0], [slab(2.3, 1.7, 3), WHITE, 0, 1.4, -3.2, 0.25, 0, 0], [slab(0.7, 0.7, 0.3), INK, -0.6, 1.8, -4.3, 0.25, 0, 0], [slab(0.7, 0.7, 0.3), INK, 0.6, 1.8, -4.3, 0.25, 0, 0]], bend(-655) - 24, -655, 0.7);

      // Someone learning to handle a wing in too much wind. He has been at it since Tuesday.
      const learner = new T.Group(), sail = new T.TorusGeometry(4.4, 0.55, 6, 14, 2.3).rotateZ(0.42).scale(1, 1, 3); group.add(learner);
      learner.add(new T.Mesh(join([[sail, (x, y, z, c) => c.set(Math.abs(x) < 1.6 ? WHITE : 0x3f8f92), 6, 0.6, 0, 0, 0, -0.75], ...[-1, 0, 1].map(k => [tube(0.035, 8.4, 0.035, 3), INK, 4.6, 2.3, k * 1.1, k * 0.1, 0, -1.08]), [new T.CapsuleGeometry(0.34, 1.1, 3, 8), MAIN, 0, 0.45, 0, 0, 0, Math.PI / 2 - 0.12], [new T.SphereGeometry(0.36, 8, 6), TRIM, 1, 0.72, 0], [tube(0.12, 1.1), POST, -1.2, 0.35, 0.25, 0, 0.2, Math.PI / 2], [tube(0.12, 1.1), POST, -1.2, 0.35, -0.25, 0, -0.2, Math.PI / 2], [new T.TorusGeometry(0.75, 0.05, 5, 16), INK, -0.2, 1.15, 0, Math.PI / 2, 0, 0]]), toon({ vertexColors: true, flatShading: true }))); bake(learner);
      learner.children[0].onBeforeRender = () => { const t = art.clock.value * 4.5 % 70, x = bend(-590) - 38 + t, z = -590 - t * 0.3; learner.position.set(x, height(x, z) + 0.35 * Math.abs(Math.sin(t * 1.9)), z); learner.rotation.z = 0.15 * Math.sin(t * 2.3); learner.scale.setScalar(1.3 * smooth(0, 5, t) * (1 - smooth(65, 70, t)) + 0.01); };
      learner.children[0].frustumCulled = false;

      // A mirage. Free fuel, right up until you get close: it comes apart in print dots.
      { const g = new T.Group(), z = -1405, x = bend(z) + 40, melt = 'float near=length(vViewPosition);if(smoothstep(62.,105.,near)<inkDot()*.98+.01)discard;';
        g.position.set(x, height(x, z), z); g.rotation.y = -0.75; g.scale.setScalar(1.25); group.add(g);
        const c = document.createElement('canvas'); c.width = 512; c.height = 160; const p = c.getContext('2d'); p.fillStyle = '#d2483c'; p.fillRect(0, 0, 512, 160); p.fillStyle = '#fff1d8'; p.font = '104px "Bowlby One", Impact, sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText('FREE FUEL', 256, 88, 470);
        const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
        g.add(new T.Mesh(join([[slab(18, 1, 9), WHITE, 0, 7, 0], [slab(18.4, 0.4, 9.4), MAIN, 0, 6.4, 0], [tube(0.4, 7), WHITE, -7, 3, 0], [tube(0.4, 7), WHITE, 7, 3, 0], [slab(8, 5, 4), 0x8fd0cc, 0, 2, -7], [slab(8.6, 0.6, 4.6), TRIM, 0, 4.7, -7], ...[-3, 3].flatMap(k => [[slab(1.5, 3, 1.1), MAIN, k, 1.3, 0], [slab(1, 0.8, 0.2), WHITE, k, 2.1, 0.6]]), ...[-10, 10].flatMap(k => [[tube(0.35, 6), 0xc98a5a, k, 2.5, 3], [new T.ConeGeometry(2.8, 1.6, 7), 0x5f9a63, k, 6, 3]])]), toon({ vertexColors: true, flatShading: true, extra: melt })));
        const board = new T.Mesh(new T.PlaneGeometry(13, 4), toon({ map, extra: melt, shade: 0.3 })); board.position.set(0, 9.6, 1); g.add(board); show(g, 40, 620); }

      // The storm. First the wall, which stands across the whole desert and parts in dots as you reach it...
      { const list = [], cloud = new T.IcosahedronGeometry(1, 1);
        for (let i = 0; i < 130; i++) { const side = (rnd() - 0.5) * 760, k = rnd() ** 1.5, r = 15 + rnd() * 15 + k * 8, z = STORM[0] - 80 - rnd() * 60 - k * 30; list.push([bend(z) + side, 6 + k * (165 - Math.abs(side) * 0.15), z, r, [0xe9b088, 0xf2c196, 0xd99a80, 0xf6cfa4][Math.floor(rnd() * 4)]]); }
        const o = new T.InstancedMesh(cloud, toon({ color: 0xffffff, shade: 0.4, extra: 'if(smoothstep(70.,190.,length(vViewPosition))<inkDot()*.98+.01)discard;' }), list.length), m = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color();
        list.forEach(([x, y, z, r, color], i) => { o.setMatrixAt(i, m.compose(new T.Vector3(x, y, z), q, new T.Vector3(r * 1.25, r, r))); o.setColorAt(i, c.set(color)); }); group.add(o); o.computeBoundingSphere(); show(o, -1e9, 1150); }
      // ...then layers of blown sand around the camera, each hiding a little more of what's behind it
      const inside = `smoothstep(${-STORM[0]}.,${-STORM[1]}.,-cameraPosition.z)*(1.-smoothstep(${-STORM[2]}.,${-STORM[3]}.,-cameraPosition.z))`;
      [[230, 0.94], [120, 0.55], [62, 0.3]].forEach(([r, most], i) => {
        const shell = new T.Mesh(new T.SphereGeometry(r, 20, 12), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, uniforms: { clock: art.clock, noise: { value: null } },
          vertexShader: `uniform float clock;varying vec3 d;varying float much;void main(){d=position/${r}.;much=${inside};gl_Position=much<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
          fragmentShader: `uniform float clock;varying vec3 d;varying float much;
            void main(){float a=atan(d.x,-d.z)*3.,y=d.y*${(9 + i * 4).toFixed(1)}+sin(a*1.3+clock*.8)*.5,band=sin(y*2.+a+clock*${(2.6 + i).toFixed(1)}+sin(y*3.7-clock*1.7+a*2.)*1.2);
            vec3 c=mix(${vec(0xdf9f7c)},${vec(0xf3c297)},smoothstep(-.1,.1,band)*.6+.4*smoothstep(-.3,.6,d.y));gl_FragColor=vec4(c,much*${most}*(.86+.14*smoothstep(-.1,.1,band)));}` }));
        shell.frustumCulled = false; shell.renderOrder = 5 + i; group.add(shell);
      });

      // Sand on the wind: streaks that keep blowing through the space around you, a few on a calm stretch, a lot in the storm
      { const n = 170, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, -0.5, 0, 1, 0, 0, 0, 0.5, 0, 0, -0.5, 0, 0, 0.5, 0, -1e9, 0, 0], 3)); g.setAttribute('seed', new T.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, rnd), 4)); g.instanceCount = n;
        const o = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { clock: art.clock },
          vertexShader: `attribute vec4 seed;uniform float clock;varying float a;void main(){float storm=${inside};vec3 box=vec3(70.,34.,70.),p=seed.xyz*box+vec3(clock*(15.+seed.w*9.+storm*14.),sin(clock*1.3+seed.w*40.)*1.5,clock*3.);
            p=mod(p-cameraPosition,box)-box*.5;a=step(seed.w,.12+storm)*smoothstep(8.,17.,length(p))*(1.-smoothstep(24.,35.,length(p)))*(.5+.35*storm);
            vec3 at=p+cameraPosition;at.x+=position.x*(.7+storm*1.2);at.y+=position.y*.07+position.x*.05;at.z+=position.x*.2;gl_Position=a<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(at,1.);}`,
          fragmentShader: `varying float a;void main(){gl_FragColor=vec4(${vec(0xfff0d2)},a);}` })); o.frustumCulled = false; o.renderOrder = 9; group.add(o); }
    }
  });
}
