// Limestone towers: run off a rice terrace, float down past the balloons to a jade river, follow it into a cave with teeth and out
// into a hidden lagoon, then burst into a bay full of stone towers, a floating village and monkeys. Land on a sandbar.
// Land, water, rock and scenery are here; the rock's shape and everything you meet is in obstacles/towers.js.
{
  const { smooth } = Course, at = (list, z) => { if (z >= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) { const [z1, b] = list[i], [z0, a] = list[i - 1]; if (z > z1) return a + (b - a) * smooth(0, 1, (z0 - z) / (z0 - z1)); } return list.at(-1)[1]; };
  const BEND = [[-330, 0], [-470, 34], [-640, -30], [-800, 26], [-950, -10], [-1040, 0], [-1155, 6], [-1225, -6], [-1300, 0], [-1345, 0], [-1500, 36], [-1660, -30], [-1820, 28], [-1980, -26], [-2120, 8], [-2200, 0]];
  // Height of the line at each z
  const LINE = [[60, 41], [-35, 42], [-100, 51], [-215, 57], [-310, 57], [-505, 14.5], [-700, 12], [-730, 10.5], [-862, 10.5], [-902, 1.3], [-955, 1.3], [-995, 9.5], [-1088, 9.5], [-1140, 1.3], [-1222, 1.3], [-1268, 9], [-1345, 9], [-1400, 11], [-1635, 11], [-1685, 1.3], [-1748, 1.3], [-1786, 8], [-1870, 8], [-1910, 11], [-2160, 11], [-2220, 12], [-2700, 12]];
  const FLOOR = [[-135, 40], [-325, 3]], RIVER = [[-300, 0], [-345, 1]], VALLEY = [[-290, 0], [-430, 1], [-930, 1], [-1040, 0.35]], BED = [[-1000, 13.5], [-1050, 62]];
  const C = {
    ink: 0x17383d, haze: [0xf7ecc9, 0xffd98c], sky: [0xd3e6bd, 0x86c9b8, 0x3f9aa6], cloud: [0xfffaea, 0xd5dfc4], sun: 0xfff6d0, mist: 1250, shade: [0.42, 0.55, 0.62],
    ridges: [0xc3d9c0, 0x9bc3b2, 0x76a99f], land: [0x6fae52, 0x6fae52, 0x8fbf5e, 0xe9d7a4, 0xb08a5a, 0x9a9a86], patch: [0.93, 0.96, 0.9],
    water: [0x9be6c0, 0x1d9d88, 0xfafff0], bark: 0x7b5c43, trees: [[0x4f9d4a, 0x3d8a4c, 0x6cb04a, 0x2f7a4a, 0x9cc04e], [0x2f7a4a], [0x7db84c], [0x5aa84e, 0x3f8f52, 0x86bf4e]],
    grass: [0x8cc653, 0xb8d667], reeds: [0xa9cc58, 0xd5d873], flowers: [0xf0508a, 0xffd23f, 0xfffaf0], props: [0xe8503a, 0xfffaec, 0xa98a5e, 0xffc233], gem: [0xffd21f, 0xf0328a]
  };

  addLevel('towers', {
    name: 'Limestone towers', order: 9, blurb: 'A cave, a lagoon, and a monkey with plans.', ending: 'Through the towers', fly: 'Fly the towers', colors: C, plants: false, pose: p => p.z < -1420,
    picture: '<rect width="160" height="90" fill="#86c9b8"/><path d="M0 34h160v56H0z" fill="#f7ecc9"/><circle cx="112" cy="30" r="11" fill="#fff6d0"/><g stroke="#17383d" stroke-width="2.2"><path d="M88 64q-2-32 7-38 9 5 9 38z" fill="#c9d3b4"/><path d="M4 70Q2 20 18 12q18 2 20 58z" fill="#ddd8c2"/><path d="M118 72q0-42 17-54 19 8 21 54z" fill="#ddd8c2"/><path d="M5 34Q7 14 18 10q14 1 18 22-5-6-9-1-4-7-9-1-6-4-13 4zM120 42q3-19 15-26 14 5 18 24-6-7-10-1-5-6-10 0-6-5-13 3z" fill="#4f9d4a"/></g><path d="M0 68q40-7 80-2t80 0v24H0z" fill="#1d9d88"/><path d="M58 78q18 6 38 0l6-6q-4 12-14 13H68q-8-2-10-7z" fill="#7b5c43" stroke="#17383d" stroke-width="2"/><path d="M76 76V46q18 4 17 28zM74 74V50q-12 6-12 22z" fill="#e8503a" stroke="#17383d" stroke-width="2"/>',
    // Unhurried, on plucked strings and something like a marimba
    music: { bpm: 112, pluck: 'guitar', voice: 'sine', bass: 'sine', chords: 'C C Am Am F F G G C Em Am F Dm F G C', roll: [0, 2, 1, 3, 2, 3, 1, 2],
      lead: 'g4 - c5 - - e5 - g5 - - e5 - d5 - c5 - | d5 - - e5 - - c5 - - - - - - - - - | a4 - c5 - - e5 - a5 - - g5 - e5 - d5 - | e5 - - - c5 - - - a4 - - - - - - - | f4 - a4 - c5 - - d5 f5 - - e5 d5 - c5 - | a4 - - - c5 - - - f5 - - - - - - - | g5 - - e5 d5 - - b4 d5 - - - g4 - - - | b4 - d5 - g5 - - - - - - - - - - - | e5 - g5 - - e5 - c6 - - b5 - g5 - e5 - | g5 - - - b4 - e5 - - - - - - - - - | c5 - e5 - a5 - - g5 e5 - - d5 c5 - - - | a4 - c5 - f5 - - - - - e5 - d5 - - - | d5 - f5 - a5 - - f5 - - d5 - a4 - - - | c5 - - d5 - - f5 - - - a5 - - - - - | g5 - - - f5 - d5 - b4 - d5 - g4 - - - | c5 - - g4 - - e5 - c5 - - - - - - -' },
    course: () => {
      const bend = z => at(BEND, z), lean = z => 1 / Math.hypot(1, (bend(z + 2) - bend(z - 2)) / 4), lineY = z => at(LINE, z);
      // Hillsides rise in flat steps, each one a rice field
      const step = h => { if (h < 4.6) return h; const k = (h - 4.6) / 2.6, i = Math.floor(k); return 4.6 + 2.6 * (i + smooth(0.6, 1, k - i)); };
      const height = (x, z) => {
        const d = Math.abs(x - bend(z)) * lean(z), low = at(FLOOR, z), sea = smooth(-1325, -1362, z), wide = at(BED, z), far = smooth(230, 600, d);
        let h = low + 30 * at(VALLEY, z) * smooth(36, 200, d + 9 * Math.sin(z * 0.021) + 5 * Math.sin(z * 0.05 + x * 0.02)) + (z > -330 ? 3 * smooth(40, 160, d) * Math.sin(x * 0.02 + z * 0.013) : 0); if (z > -135) h = Math.min(h, 43); h = step(h) - far * 8 * smooth(6, 20, h);
        h -= at(RIVER, z) * (low + 3.4) * (1 - smooth(wide, wide + 6.5, d)); return h + (-3.6 - h) * sea;
      };
      const fine = []; for (let z = 40; z > -2480; z -= 1) fine.push([bend(z), lineY(z), z]);
      return {
        loop: false, bend, lean, fine, height, water: true, waterFrom: -300, start: { x: 0, z: 0, ground: true }, finish: -2235, landing: { from: 60, to: 240, top: 3, half: 17 }, firstGem: -82, par: 285,
        gates: [{ type: 'mistHop', name: 'mist', z: -290 }, { type: 'lanternDive', name: 'lanterns', z: -655 }, { type: 'bambooBridge', name: 'bamboo', z: -838 }, { type: 'caveTeeth', name: 'cave', z: -1062 },
          { type: 'monkeyBridge', name: 'monkeys', z: -1600 }, { type: 'dragonBoat', name: 'dragon', z: -1845 }, { type: 'liftNet', name: 'net', z: -2100 }],
        rings: [{ z: -200 }, { z: -530 }, { z: -935, up: 1 }, { z: -1110 }, { z: -1185, up: 1 }, { z: -1310 }, { z: -1500 }, { z: -1660 }, { z: -1735, up: 1 }, { z: -2200, up: 1 }],
        wingRows: [{ z: -170, side: 0 }, { z: -345, side: -6.5 }, { z: -785, side: 6 }, { z: -1160, side: 0 }, { z: -1208, side: 6 }, { z: -1250, side: -6 }, { z: -1660, side: -6.5 }, { z: -1795, side: 6 }, { z: -2150, side: -6 }],
        // Calm stretches, at about -560, -1525 and -2030, are where the short and long versions of the course are cut and joined, and where the motor may quit
        lengths: { short: [[null, -560], [-1525, null]], long: [[null, -1525], [-1525, -560], [-1525, null]] },
        obstacles: [
          { type: 'towerRock', z: -1000 }, { type: 'buffalo', z: -52, side: 14 }, { type: 'dawnBalloon', z: -335, side: 19, up: 40, look: 0 }, { type: 'dawnBalloon', z: -485, side: -20, up: 10, look: 1 },
          { type: 'karst', z: -396, side: 9, h: 58, r: 5.5 }, { type: 'karst', z: -452, side: -8.5, h: 47 }, { type: 'karst', z: -716, side: 8 }, { type: 'karst', z: -768, side: -8, h: 37 }, { type: 'scooter', z: -838 },
          { type: 'tuber', z: -912, side: 6.5 }, { type: 'tuber', z: -958, side: -6.5, look: 1 },
          { type: 'towerCue', z: -1085, does: 'cave', quip: true, sound: 'caveEcho', secs: 1 }, { type: 'bats', z: -1118 }, { type: 'towerCue', z: -1168, does: 'lagoon', quip: true, secs: 1 }, { type: 'cliffJumper', z: -1222, side: -21 },
          { type: 'towerCue', z: -1345, does: 'bay', quip: true, secs: 1 }, { type: 'neighbor', z: -1356, who: 'nap' }, { type: 'pilot', z: -1386, side: 9, look: 2, says: 'Is that monkey with you?' }, { type: 'longtail', z: -1418, side: 7 }, { type: 'longtail', z: -1464, side: -7, look: 1 },
          { type: 'towerCue', z: -1600, does: 'gang', up: 24, secs: 4.6 }, { type: 'stowaway', z: -1618 }, { type: 'towerCue', z: -1690, does: 'village', up: 8, across: -20, secs: 2 }, { type: 'marketBoat', z: -1708, side: 6.5 }, { type: 'marketBoat', z: -1758, side: -6.5, look: 1 },
          { type: 'towerCue', z: -1845, does: 'drummer', up: 11, across: 12, sound: 'drum', secs: 4.6 }, { type: 'junk', z: -1902, side: 9.5 }, { type: 'karst', z: -1955, side: -8.5, look: 'nail', h: 34 }, { type: 'neighbor', z: -2005, who: 'nap', roof: 0xf2b632 }, { type: 'towerCue', z: -2100, does: 'netMan', up: 10, across: 24, secs: 4.6 }, { type: 'wingtip', z: -2168, side: 1 }
        ].filter(o => OBSTACLES[o.type])
      };
    },

    dress: kit => {
      const { T, art, toon, join, rnd, course, group, height, show, INK, MAIN, WHITE, TRIM } = kit, { bend, lean } = course, tone = h => KARST.tone(T, h), stone = KARST.stone(kit);
      course.show = show;
      const near = (o, far) => show(o, -1e9, far);

      // The land, laid along the river with extra corners where the terraces are. None is needed under the bay.
      { const old = group.children[0], river = group.children.find(o => o.material === art.water), cc = new T.Color(), soil = [C.land[3], C.land[4], C.land[1]].map(c => new T.Color(c));
        const fields = toon({ vertexColors: true, dots: 0.8, drift: true, extra: `vec2 p=spot.xz;float y=spot.y,big=texture2D(noise,p*.0045).r;
          if(y>2.5&&spot.z>-1035.&&spot.z<230.&&(spot.z<-150.||abs(spot.x)>15.)){float L=(y-4.6)/2.6,n=floor(L);bool hill=y>4.7&&spot.z<-140.;vec2 g=hill?vec2(n+.5,spot.z/26.+n*.37+spot.x*.012):vec2(p.x/19.+floor(p.y/13.)*.37+(big-.5)*2.,p.y/13.);
            vec2 f=fract(g);float k=fract(sin(dot(floor(g),vec2(12.9,78.2)))*437.58),edge=hill?max(step(.58,fract(L)),step(f.y,.045)):max(step(f.x,.06),step(f.y,.09));
            vec3 crop=k<.3?${tone(0xbfe6cf)}:k<.62?${tone(0x86c750)}:k<.84?${tone(0xb9d95c)}:${tone(0xe2d873)};
            if(k>=.3)crop*=.94+.06*step(.5,fract((hill?spot.x+spot.z:p.y)*.9));else crop=mix(crop,vec3(1.),step(.985,sin(p.y*.8+big*20.)));diffuseColor.rgb=mix(crop,${tone(0x4d8f45)},edge);
          }else if(spot.z>-2000.)diffuseColor.rgb*=mix(vec3(.9,.95,.88),vec3(1.),smoothstep(.495,.505,big));` });
        const strip = (rows, half, mid) => {
          const p = [], col = [], index = [], cols = [...half.slice(1).reverse().map(d => -d), ...half], n = cols.length;
          rows.forEach((z, r) => cols.forEach((d, i) => { const x = mid(z) + d, y = height(x, z); p.push(x, y, z); cc.copy(soil[2]).lerp(soil[0], 1 - (z < -2000 ? 0 : kit.smooth(2, 3.2, y))).lerp(soil[1], 1 - kit.smooth(-1, 0.5, y)); if (z < -2000) cc.copy(soil[0]).lerp(soil[1], 1 - kit.smooth(-1, 0.5, y)); col.push(cc.r, cc.g, cc.b); if (r && i) { const k = r * n + i; index.push(k - n - 1, k, k - 1, k - n - 1, k - n, k); } }));
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals(); const o = new T.Mesh(g, fields); o.receiveShadow = true; group.add(o); return o;
        };
        const top = [0, 8, 16, 26, 40, 60, 90, 130, 190, 280, 420, 700, 1200], sides = [0, 13, 17, 20.5, 26, 34, 43, 53, 64, 76, 89, 103, 118, 134, 152, 172, 200, 240, 320, 460, 760, 1300];
        strip([600, 300, 200, 130, ...kit.steps(90, -120, 21), ...kit.steps(-135, -297, 5.4)], top, bend); strip(kit.steps(-297, -681, 9.6), sides, bend); strip(kit.steps(-681, -1065, 9.6), sides, bend); strip(kit.steps(-1065, -1375, 15.5), [0, 30, 58, 64, 70, 90, 120, 170, 240, 340, 500, 800, 1300], bend);
        strip(kit.steps(-2258, -2522, 6), [0, 6, 11, 15, 19, 23, 27, 31, 36], bend);
        for (const o of [old, river]) { group.remove(o); o.geometry.dispose(); }
        // Water: the river as far as the cave, then sea to the horizon. Foam follows the shore and the cave walls.
        const sheet = (rows, half) => {
          const p = [], deep = [], index = [], cols = [...half.slice(1).reverse().map(d => -d), ...half], n = cols.length;
          rows.forEach((z, r) => cols.forEach((d, i) => { const x = bend(z) + d; p.push(x, 0, z); deep.push(Math.min(-height(x, z), z < -1056 && z > -1340 ? Math.max(0, (KARST.wall(z) - Math.abs(d)) * 0.45) : 9)); if (r && i) { const k = r * n + i; index.push(k - n - 1, k, k - 1, k - n - 1, k - n, k); } }));
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('deep', new T.Float32BufferAttribute(deep, 1)); g.setIndex(index); const o = new T.Mesh(g, art.water); o.frustumCulled = false; group.add(o);
        };
        sheet(kit.steps(-298, -998, 15), [0, 6, 12, 14, 16, 18, 20, 23]); sheet([...kit.steps(-998, -1348, 10), ...kit.steps(-1378, -2198, 41), ...kit.steps(-2240, -2540, 10), ...kit.steps(-2700, -4300, 200)], [0, 8, 14, 17, 20, 23, 26, 30, 35, 42, 52, 66, 90, 150, 300, 700, 1700]); }

      // The horizon is more of the same: rows of towers, fading
      art.ridges.children.forEach((o, k) => { const p = o.geometry.attributes.position, tall = [250, 185, 120][k]; for (let i = 0; i < p.count; i++) { const j = Math.floor(i / 4), part = i % 4; if (!part) continue; const u = j % 220 / 220 * [26, 31, 37][k] + k * 0.4, n = Math.floor(u), f = (u - n) * 2 - 1, luck = Math.sin(n * 127.1 + k * 31) * 43758.5 % 1, big = Math.abs(luck); p.setY(i, 14 + tall * (0.3 + 0.7 * big) * Math.max(0, 1 - Math.abs(f / (0.62 + 0.3 * big)) ** 3.2) + (part === 3 ? 6 : 0)); } p.needsUpdate = true; });

      // Towers everywhere, in three shapes, each full up close and simple from further off
      { const sets = [[], [], []]; KARST.towers(course).forEach((t, i) => sets[t.kind].push({ x: t.x, y: t.y, z: t.z, size: t.r / 10, tall: t.h / 50 / (t.r / 10), turn: i * 2.4, color: 0xffffff }));
        const pen = art.outline(0.0034, { most: 0.9 }), thin = art.outline(0.0022, { most: 2 });
        sets.forEach((list, k) => { const full = KARST.shape(kit, k, true), plain = KARST.shape(kit, k, false); for (const o of art.scatter(group, full, stone, list, 320, true)) { near(o, 6); near(art.twin(o, full, pen), 6); show(art.twin(o, plain, stone), 6, 1500); show(art.twin(o, plain, thin), 6, 260); } });
        const rings = sets.flat().filter(t => t.y < 0).map(t => ({ ...t, y: 0.06, tall: 1 })), foam = new T.RingGeometry(8.1, 10.4, 18).rotateX(-Math.PI / 2); for (const o of art.scatter(group, join([[foam, 0xffffff]]), new T.MeshBasicMaterial({ color: C.water[2], transparent: true, opacity: 0.75, depthWrite: false }), rings, 500, false)) near(o, 380); }

      KARST.cave(kit);

      // Jungle: broad trees and palms on the banks and between the fields
      { const palmLeaf = (n, sides) => Array.from({ length: n }, (_, i) => { const leaf = new T.ConeGeometry(0.62, 3.6, sides, 2, true); leaf.scale(1, 1, 0.16); leaf.translate(0, 1.7, 0); const q = leaf.attributes.position; for (let j = 0; j < q.count; j++) q.setZ(j, q.getZ(j) + q.getY(j) ** 2 * 0.13); leaf.computeVertexNormals(); leaf.rotateX(0.85 + (i % 2) * 0.3); leaf.rotateY(i / n * 6.283); return [leaf, i % 2 ? C.trees[0][1] : C.trees[0][2], 1.5, 8, 0]; });
        const palm = (sides, n) => join([...[0, 1, 2, 3].map(i => [new T.CylinderGeometry(0.24 - i * 0.03, 0.3 - i * 0.03, 2.1, sides, 1, true), i % 2 ? C.bark : 0x957a57, i * i * 0.13, 0.95 + i * 1.95, 0, 0, 0, -0.08 - i * 0.07]), ...palmLeaf(n, sides > 3 ? 4 : 3)]);
        const woods = [[], [], []], tufts = [[], [], []], free = z => !(z < -805 && z > -868) && !(z < -1035), pick = a => a[Math.floor(rnd() * a.length)];
        for (let i = 0; i < 900 && woods[0].length + woods[1].length < 160; i++) { const z = 70 - rnd() * 1110, s = rnd() < 0.5 ? -1 : 1, top = z > -140, d = top ? 24 + rnd() ** 1.4 * 150 : 22.5 + rnd() ** 1.7 * 190, x = bend(z) + s * d / lean(z), y = height(x, z); if (!free(z) || (z < -140 && z > -345) || y < 2.2 || Math.sin(z * 0.05 + s * 2) + Math.sin(x * 0.06) + rnd() * 1.7 < 0.55) continue; const k = rnd() < 0.58 ? 1 : 0; woods[k].push({ x, y: y - 0.3, z, size: 0.8 + rnd() * 0.7, tall: 1 + rnd() * 0.25, turn: rnd() * 6.28, color: k ? 0xffffff : pick(C.trees[0]) }); }
        for (let i = 0; i < 60; i++) { const z = -330 - rnd() * 690, s = rnd() < 0.5 ? -1 : 1, x = bend(z) + s * (21.5 + rnd() * 9) / lean(z), y = height(x, z); if (free(z) && y > 1.4) woods[2].push({ x, y: y - 0.1, z, size: 0.8 + rnd() * 0.9, turn: rnd() * 6.28, color: pick(C.trees[3]) }); }
        for (let i = 0; i < 9; i++) { const z = -2300 - rnd() * 190, s = i % 2 ? -1 : 1, x = bend(z) + s * (19 + rnd() * 4); woods[1].push({ x, y: height(x, z) - 0.2, z, size: 0.8 + rnd() * 0.5, turn: rnd() * 6, color: 0xffffff }); }
        const swaying = toon({ vertexColors: true, flatShading: true, wind: 0.02 }), pen = art.outline(0.0038, { most: 0.3, wind: 0.02 }), ball = art.trees[0][1], broad = join([[ball, (x, y, z, c) => y < 2.7 ? c.set(C.bark) : c.setScalar(0.9 + 0.02 * y)], [ball.clone().translate(0, -5.4, 0).scale(0.62, 0.6, 0.62), (x, y, z, c) => y < -2 ? c.set(C.bark) : c.setScalar(0.97), 2, 5, 0.7]]);
        for (const [list, shape, m, ink, far] of [[woods[0], broad, art.leafy, art.leafInk, 330], [woods[1], palm(3, 7), swaying, pen, 330], [woods[2], art.trees[3][1], art.leafy, art.leafInk, 130]]) for (const o of art.scatter(group, shape, m, list, 240, far > 300 && list !== woods[1])) { near(o, far); near(art.twin(o, shape, ink), 5); }
        for (let i = 0; i < 1900; i++) { const z = 60 - rnd() * 1090, d = (z > -150 ? 3 : 21) + rnd() ** 1.4 * 48, x = bend(z) + (rnd() < 0.5 ? -d : d) / lean(z), y = height(x, z); if (y < 1.1 || (z < -140 && z > -300) || z < -1035) continue; const k = y < 2.9 ? 1 : rnd() < 0.13 ? 2 : 0; tufts[k].push({ x, y: y - 0.05, z, size: 0.8 + rnd() * 0.8, turn: rnd() * 6.28, color: pick(art.TUFT_COLORS[k]) }); }
        tufts.forEach((list, k) => { for (const o of art.scatter(group, art.tufts[k], art.grassy, list, 150, false)) near(o, 105); }); }

      // Morning mist that hasn't got up yet
      { const list = []; for (let i = 0; i < 14; i++) { const z = -340 - rnd() * 640, s = i % 2 ? 1 : -1, x = bend(z) + s * (95 + rnd() * 190); list.push({ x, y: height(x, z) + 7 + rnd() * 5, z, size: 9 + rnd() * 10, tall: 0.24, turn: rnd() * 6, color: 0xfffdf0 }); } for (const o of art.scatter(group, kit.puff, toon({ flatShading: false, shade: 0.35, transparent: true, opacity: 0.55, depthWrite: false }), list, 700, false)) near(o, 900); }

      const paint = toon({ vertexColors: true, flatShading: true }), pen = art.outline(0.0042, { most: 0.3 });
      const put = (parts, x, z, turn = 0, y = Math.max(0, height(x, z)), far = 460) => { const g = join(parts), o = new T.Group(), body = new T.Mesh(g, paint); body.castShadow = true; o.add(body, new T.Mesh(g, pen)); o.position.set(x, y, z); o.rotation.y = turn; group.add(o); o.updateMatrixWorld(true); near(o, far); return o; };
      const box = (w, h, d, c, x, y, z, rx, ry, rz) => [new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz], rod = (r, h, c, x, y, z, rx, ry, rz) => [new T.CylinderGeometry(r, r, h, 6), c, x, y, z, rx, ry, rz], BAMBOO = 0xd6b765, THATCH = 0xc79a55;
      const roof = (w, h, d, c, y) => { const g = new T.CylinderGeometry(0.01, 1, h, 4, 1); g.rotateY(Math.PI / 4); g.scale(w * 0.72, 1, d * 0.72); return [g, c, 0, y + h / 2, 0]; };
      // Shifts and turns a whole set of parts, so several things can share one model
      const moved = (parts, x, y, z, turn) => parts.map(([g, c, a = 0, b = 0, d = 0, rx = 0, ry = 0, rz = 0]) => [g.clone().applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(a, b, d)).applyMatrix4(new T.Matrix4().makeRotationY(turn).setPosition(x, y, z)), c]);
      // A house on legs. On land the legs keep it off the mud; in the bay they become a raft.
      const house = (wall, top, raft) => [...(raft ? [box(9, 0.5, 8, 0xb98a5c, 0, 0.35, 0), ...[-3, 0, 3].map(x => rod(0.6, 8.4, [MAIN, 0x3a86a8, TRIM][(x + 3) / 3], x, 0, 0, Math.PI / 2))] : [box(7, 0.4, 6.4, 0xb98a5c, 0, 2.3, 0), ...[-2.8, 2.8].flatMap(x => [-2.5, 2.5].map(z => rod(0.18, 3.4, C.bark, x, 1, z))), box(1, 0.2, 4, C.bark, 1.8, 1.2, 4.4, 0.6)]), ...[[box(5.4, 3, 4.6, wall, 0, raft ? 2.1 : 4, -0.4), box(1.2, 2.1, 0.2, INK, 1.3, raft ? 1.7 : 3.6, 1.95), box(1.3, 1.1, 0.2, 0xffe6a0, -1.2, raft ? 2.3 : 4.2, 1.95), roof(8.6, 2.8, 7.8, top, raft ? 3.4 : 5.4)]].flat()];
      const row = (list, raft, walls, tops, turn) => put(list.flatMap(([z, d, k]) => moved(house(walls[k], tops[k], raft), bend(z) + d, raft ? 0.1 : height(bend(z) + d, z), z, turn(d))), 0, 0, 0, 0, 620);
      const inland = d => d > 0 ? -1.2 : 1.2, plaster = [0xe9c98f, 0x9fc9b4, 0xe8a583], tiles = [THATCH, 0xc0553d, THATCH];
      row([[-405, 52, 0], [-478, -50, 1], [-585, 58, 2]], false, plaster, tiles, inland); row([[-690, -52, 0], [-775, 54, 1], [-905, -48, 2], [-930, 50, 0]], false, plaster, tiles, inland);
      // The floating village: a main street of water with houses down both sides
      row([[-1668, 25, 0], [-1672, -27, 1], [-1694, 26, 2], [-1701, -26, 0], [-1722, 27, 1], [-1730, -25, 2], [-1750, 26, 0], [-1772, 28, 2], [-1778, -27, 1]], true, [0x8fc7c2, 0xf0b48a, 0xf3d98b], [0xc0553d, 0x3a86a8, THATCH], d => d > 0 ? -Math.PI / 2 + 0.15 : Math.PI / 2 - 0.1);
      const sign = (lines, x, z, turn, w, h, up, bg = '#fffaec', y) => {
        const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, c.height); g.strokeStyle = g.fillStyle = kit.INK_CSS; g.lineWidth = 14; g.strokeRect(10, 10, 492, c.height - 20); g.textAlign = 'center'; g.textBaseline = 'middle'; const size = Math.min(c.height * 0.72 / lines.length, 88); g.font = `${size}px "Bowlby One", Impact, sans-serif`; lines.forEach((t, i) => g.fillText(t, 256, c.height / 2 + (i - (lines.length - 1) / 2) * size * 1.12, 450));
        const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const o = put([box(w + 0.3, h + 0.3, 0.2, C.bark, 0, up + h / 2, 0), rod(0.17, up + h + 3, BAMBOO, -w * 0.36, (up + h - 3) / 2, -0.2), rod(0.17, up + h + 3, BAMBOO, w * 0.36, (up + h - 3) / 2, -0.2)], x, z, turn, y, 340), face = new T.Mesh(new T.PlaneGeometry(w, h), toon({ map, dots: 0, shade: 0.4 })); face.position.set(0, up + h / 2, 0.13); o.add(face);
      };
      sign(['RUNWAY', '(ALSO RICE)'], -12, -112, 0.25, 8, 3.8, 1.6, '#ffc233'); sign(['CAVE AHEAD', 'DUCK. ALL OF YOU'], bend(-1024) - 23, -1024, 0.3, 9, 4, 3, '#ffc233'); sign(['DO NOT FEED', 'THE MONKEYS', '(THEY HAVE CARDS)'], bend(-1555) - 20, -1555, 0.3, 9, 5.4, 2); sign(['SLOW DOWN', 'WE JUST MOPPED'], bend(-1652) + 19, -1652, -0.35, 8, 3.8, 1.6);
      // Breakfast at the launch, with a view of people making mistakes
      put([box(6, 0.2, 5, BAMBOO, 0, 3.4, 0, 0, 0, 0.08), ...[-2.6, 2.6].flatMap(x => [-2, 2].map(z => rod(0.12, 3.5, C.bark, x, 1.7, z))), box(4.4, 1.1, 0.9, MAIN, 0, 0.6, 1.6), box(4.6, 0.14, 1.1, WHITE, 0, 1.2, 1.6), ...[-1.4, -0.7, 0.1].map((x, i) => rod(0.17, 0.5, [WHITE, TRIM, 0x3a86a8][i], x, 1.5, 1.6)), rod(0.42, 0.5, INK, 1.2, 1.5, 1.6), ...[-1.6, 0, 1.6].flatMap(x => [rod(0.3, 0.1, [MAIN, 0x3a86a8, TRIM][x / 1.6 + 1], x, 0.75, 3), rod(0.05, 0.75, INK, x, 0.35, 3)])], -17, -30, 0.6);

      // Paper lanterns going up from the sandbar as you come in
      { const n = 70, g = new T.InstancedBufferGeometry(), paper = new T.CylinderGeometry(0.75, 0.5, 1.5, 7, 1, true); g.index = paper.index; g.setAttribute('position', paper.attributes.position); g.setAttribute('from', new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, () => [bend(-2300) + (rnd() - 0.5) * 230, rnd() * 95, -2190 - rnd() * 420, 0.8 + rnd() * 0.7]).flatMap(a => { if (Math.abs(a[0]) < 20) a[0] += 40 * Math.sign(a[0]); return a; })), 4)); g.instanceCount = n;
        const o = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { clock: art.clock, haze: { value: new T.Color(C.haze[0]).convertLinearToSRGB() } }, vertexShader: 'attribute vec4 from;uniform float clock;varying float y,away;void main(){y=position.y;vec3 p=from.xyz;p.y=mod(p.y+clock*1.7,95.)+2.;p.x+=sin(clock*.5+from.z)*2.;vec4 q=viewMatrix*vec4(p+position*from.w*1.5,1.);away=-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform vec3 haze;varying float y,away;void main(){vec3 c=y<-.35?vec3(1.,.95,.62):y<.25?vec3(1.,.72,.3):vec3(.94,.48,.24);gl_FragColor=vec4(mix(c,haze,.8*(1.-exp(-pow(away/1100.,1.45)))),1.);}' })); o.boundingSphere = new T.Sphere(new T.Vector3(0, 40, -2400), 260); o.frustumCulled = false; group.add(o); near(o, 700); }
    }
  });
}
