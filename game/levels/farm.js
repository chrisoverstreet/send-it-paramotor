// Farm country: gold wheat under a storm that's about to break. Run off the home pasture, climb over a patchwork of fields,
// surf the corn, fly through a barn, and explain to a hunter that you are not a duck. What you dodge is in obstacles/farm.js
{
  const FIELD = [120, 95], STORM = [-1440, -1540, -1950, -2060];   // a field's size; and z where the rain starts, is heaviest, thins out, and stops
  const CORN = { from: -705, to: -838, wide: 46, top: 11.7 };
  const MAZE = { z: -478, side: 48, w: 112, d: 128 };
  // What grows in a field: 0 wheat, 1 stubble, 2 beans, 3 plowed, 4 pasture, 5 a round field under a pivot. The shader works it out the same way.
  const crop = (x, z) => { const a = Math.floor(x / FIELD[0]), b = Math.floor(z / FIELD[1]), k = a * 7 + b * 11 + a * b * 3 + 6000; return z > -150 ? 4 : ((k % 6) + 6) % 6; };
  const along = (list, smooth) => z => { let i = 0; while (i < list.length - 2 && z < list[i + 1][0]) i++; const [a, u] = list[i], [b, w] = list[i + 1]; return u + (w - u) * smooth(0, 1, (a - z) / (a - b)); };
  const C = {
    ink: 0x2b2d45, haze: [0xf0dca6, 0xffe7a0], sky: [0xc9cdb8, 0x7f9fae, 0x4c6a85], cloud: [0xf3ead2, 0x8397a8], sun: 0xfff0bd, mist: 1250, shade: [0.5, 0.52, 0.66],
    ridges: [0xb9c0a6, 0x93a698, 0x6f8b8b], land: [0x9db35c, 0x8aa656, 0xc7b86c, 0xd9bd86, 0x9b8060, 0xb09f8c], patch: [0.94, 0.95, 0.92],
    water: [0x9fd0bd, 0x3f8c98, 0xf6f6e2], bark: 0x7a5a48, trees: [[0x5f8f50, 0x789f4e, 0x4d8055, 0x6d9650, 0xd9a03e], [0x3b7463], [0x8fae50, 0xb0ae52], [0x688f4c, 0x557f50]],
    grass: [0xdcb950, 0xeccd6e], reeds: [0xa9a758, 0xc4b76a], flowers: [0xfffaec, 0xf2b632, 0xd9573f], props: [0xc94a3a, 0xfbf0d9, 0xaaa79c, 0xf2b632], gem: [0xffe23a, 0xf0408a]
  };

  addLevel('farm', {
    name: 'Farm country', order: 6, blurb: 'Corn, cows, and a man who thinks you\'re a duck.', ending: 'Over the back forty', fly: 'Fly the farm', plants: false, pose: p => p.z < -1085, colors: C,
    picture: '<rect width="160" height="90" fill="#5f7f98"/><path d="M0 0h160v22q-14 12-30 3-16 12-34 2-20 11-38 0-18 10-34 1-12 6-24 0z" fill="#8397a8"/><path d="M0 40h160v50H0z" fill="#e6c25a"/><path d="M0 56l70-16h22L62 90H0z" fill="#8aa656"/><path d="M92 40h30l38 26v24h-52z" fill="#b98a5a"/><path d="M22 66V44l8-11 15-6 15 6 8 11v22z" fill="#c94a3a" stroke="#22304a" stroke-width="2.5"/><path d="M36 66V50h18v16z" fill="#22304a"/><path d="M106 70V40m-6 30l6-30 6 30" fill="none" stroke="#22304a" stroke-width="2"/><circle cx="106" cy="38" r="9" fill="#fbf0d9" stroke="#22304a" stroke-width="2"/><path d="M106 29v18M97 38h18" stroke="#c94a3a" stroke-width="3"/><path d="M0 82q40-10 80-3t80-3v14H0z" fill="#f1d477" stroke="#22304a" stroke-width="2"/>',
    // A fiddle hoedown, played by people who can see the weather coming
    music: { bpm: 134, pluck: 'guitar', voice: 'sawtooth', chords: 'D D G D D Bm A A D D G D Em A D D', lead: 'f#5 - a5 f#5 d5 - f#5 d5 a4 - d5 f#5 a5 - - - | b5 - a5 f#5 d5 - e5 f#5 e5 - d5 b4 a4 - - - | g4 - b4 d5 g5 - f#5 e5 d5 - b4 d5 g5 - - - | f#5 - e5 d5 a4 - b4 d5 f#5 - e5 - d5 - - - | f#5 - a5 f#5 d5 - f#5 d5 a4 - d5 f#5 a5 - - - | b5 - b5 a5 f#5 - d5 f#5 b5 - a5 - f#5 - - - | e5 - c#5 e5 a5 - e5 c#5 a4 - c#5 e5 a5 - g5 - | e5 - f#5 e5 c#5 - b4 - a4 - - - - - - - | d5 - d5 e5 f#5 - d5 - a5 - f#5 - d5 - - - | d5 - e5 f#5 a5 - b5 a5 f#5 - d5 - a4 - - - | b4 - d5 g5 b5 - a5 g5 d5 - g5 - b5 - - - | a5 - f#5 d5 f#5 - e5 d5 a4 - - - - - - - | e5 - g5 e5 b4 - e5 g5 b5 - a5 g5 e5 - - - | c#5 - e5 a5 g5 - e5 c#5 a4 - b4 c#5 e5 - - - | f#5 - e5 d5 b4 - a4 b4 d5 - e5 - f#5 - - - | d5 - a4 - f#4 - a4 - d5 - - - - - - -' },
    course: ({ smooth }) => {
      const bend = z => smooth(-430, -720, z) * (40 * Math.sin((z + 720) * Math.PI / 260) + 34 * Math.sin((z + 720) * Math.PI / 690));
      const lean = z => 1 / Math.hypot(1, (bend(z + 2) - bend(z - 2)) / 4);
      const lineY = along([[60, 23], [-35, 24], [-100, 33], [-260, 58], [-330, 58], [-560, 14], [-665, 14], [-700, 13], [-840, 13], [-875, 14], [-1262, 14], [-1312, 1.3], [-1396, 1.3], [-1440, 14], [-2500, 14]], smooth);
      const hill = along([[90, 14], [40, 22], [-90, 22], [-310, 47], [-350, 45], [-505, 5], [-2500, 5]], smooth);
      const dip = z => smooth(-1262, -1296, z) * (1 - smooth(-1408, -1440, z));
      const height = (x, z) => {
        const d = Math.abs(x - bend(z)) * lean(z), roll = 0.5 + 0.3 * Math.sin(x * 0.013 + z * 0.006 + 1) + 0.2 * Math.sin(z * 0.017 - x * 0.007), shore = 19 + 5 * Math.sin(z * 0.05) + 3 * Math.sin(z * 0.11 + (x > bend(z) ? 2 : 0));
        return hill(z) - 7.8 * dip(z) * (1 - smooth(shore - 6, shore + 9, d)) + smooth(24, 170, d) * roll * 9 + smooth(260, 900, d) * (22 + 40 * roll);
      };
      const fine = []; for (let z = 40; z > -2560; z -= 1) fine.push([bend(z), lineY(z), z]);
      return {
        loop: false, bend, fine, height, water: true, waterFrom: -1250, corn: CORN, noEngine: [[-690, -855]], start: { x: 0, z: 0, ground: true }, finish: -2200, landing: { from: 65, to: 260, top: 5 }, firstGem: -82, par: 280,
        gates: [{ type: 'hopCloud', name: 'cloud1', z: -300 }, { type: 'diveCloud', name: 'cloud2', z: -622 }, { type: 'pivot', name: 'pivot', z: -905 }, { type: 'barn', name: 'barn', z: -1180 }, { type: 'wire', name: 'wire', z: -1640 }, { type: 'conveyor', name: 'conveyor', z: -1895 }, { type: 'combines', name: 'combines', z: -2085 }],
        rings: [{ z: -200 }, { z: -410 }, { z: -490 }, { z: -690 }, { z: -860, up: 1 }, { z: -1125 }, { z: -1262 }, { z: -1455, up: 1 }, { z: -1690, up: 1 }, { z: -1950 }, { z: -2150, up: 1 }],
        wingRows: [{ z: -172, side: 0 }, { z: -370, side: 6.5 }, { z: -540, side: -7.5 }, { z: -672, side: -6 }, { z: -850, side: 5 }, { z: -1108, side: -5.5 }, { z: -1245, side: 5.5 }, { z: -1400, side: -6 }, { z: -1594, side: 6 }, { z: -1700, side: -6 }, { z: -1948, side: 6 }, { z: -2142, side: -5.5 }],
        obstacles: [
          ...(OBSTACLES.neighbor ? [{ type: 'neighbor', z: -405, who: 'house', roof: 0x6d7a86 }, { type: 'neighbor', z: -1795, who: 'horses' }] : []),   // someone's quiet afternoon: hop over it
          { type: 'farmCue', does: 'rooster', z: -70 }, { type: 'pilot', z: -462, side: -9.5, look: 1, says: 'The maze? I flew over it. That\'s cheating, apparently' },
          ...(OBSTACLES.wingtip ? [{ type: 'wingtip', z: -508, side: 1 }] : []),   // company
          { type: 'cornTops', z: -770 }, { type: 'scarecrow', z: -745, side: 6.5 }, { type: 'scarecrow', z: -802, side: -6.5 },
          { type: 'windpump', z: -962, side: 6.5 }, { type: 'windpump', z: -1012, side: -6.5 }, { type: 'cropDuster', z: -1068, side: 10 },
          { type: 'barnSide', z: -1180 }, { type: 'chickens', z: -1222, side: 2 },
          // He starts on the pond, where he's at least near some ducks. It gets less reasonable from there
          { type: 'hunter', z: -1352, side: 4.5, ammo: 'turnip', hide: 'blind', stand: 14 }, { type: 'hunter', z: -1478, side: 1.5, ammo: 'pumpkin', hide: 'bale' },
          { type: 'hunter', z: -1545, side: -1.6, ammo: 'boot', hide: 'cow' }, { type: 'sparrows', z: -1640, side: 0, line: -0.45 },
          { type: 'farmCue', does: 'rain', z: -1500 }, { type: 'farmCue', does: 'thunder', z: -1712, says: 'Forecast said dry. On Tuesday.' }, { type: 'farmCue', does: 'thunder', z: -1590 }, { type: 'baler', z: -1722, side: 17, beat: 0.4 },
          { type: 'hunter', z: -1765, side: 1.6, ammo: 'sink', hide: 'outhouse' },
          { type: 'silo', z: -1826, side: -8.5 }, { type: 'twister', z: -1960, side: 125, }, { type: 'farmCue', does: 'thunder', z: -1850 }, { type: 'pig', z: -2010, side: -7 }, { type: 'farmCue', does: 'combines', z: -2085 },
          { type: 'pilot', z: -2182, side: 15, look: 2, dodge: false, says: 'I just came for the eggs' }, { type: 'duckWarden', z: -2292, side: -17 },
          // Chores, electric (obstacles/rides.js)
          { type: 'ride', on: 'wheel', z: -540, side: -11, go: 6, secs: 5, look: 4, carry: 'eggs', says: 'ride eggs' }, { type: 'ride', on: 'board', z: -1100, side: 12, go: -4, secs: 7, look: 2, says: 'ride board' }, { type: 'ride', on: 'bike', z: -1470, side: -12, go: 6, secs: 5, look: 5, carry: 'dog', says: 'ride dog' }]
      };
    },

    dress: kit => {
      const { T, L, art, toon, join, lump, bake, rnd, smooth, course, group, height, show, INK, INK_CSS, MAIN, WHITE, TRIM, POST } = kit, { bend } = course, { ball, box, tube, cone, model, person } = Cast(kit); art.show = show;
      const tone = h => { const c = new T.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
      const put = (parts, x, z, turn = 0, far = 420, y = height(x, z), size = 1) => { const g = model(group, parts, x, y, z); g.rotation.y = turn; g.scale.setScalar(size); return show(g, -1e9, far); };
      const RED = 0xb8453a, STRAW = 0xe9c766, STRAW2 = 0xd3a94c, WOOD = 0x9a6f4e, STEEL = 0xb9c3c8;

      // The patchwork. Every field has its own crop, rows running one way or the other, and a dirt track around it.
      const field = group.children.find(o => o.material === art.ground);
      field.material = toon({ vertexColors: true, dots: 0.8, drift: true, extra: `vec2 g=spot.xz/vec2(${FIELD.map(v => v.toFixed(1)).join()}),cell=floor(g),f=fract(g);float kind=spot.z>-150.?4.:mod(cell.x*7.+cell.y*11.+cell.x*cell.y*3.+6000.,6.);
        float wob=texture2D(noise,spot.xz*.02).r-.5,big=smoothstep(.49,.51,texture2D(noise,spot.xz*.0052).r*.7+texture2D(noise,spot.xz*.017).g*.3);
        float across=mod(cell.x+cell.y,2.)<.5?spot.x:spot.z,row=across/3.4,rw=fwidth(row),rows=smoothstep(.5-rw,.5+rw,abs(fract(row)-.5)*2.)*(1.-smoothstep(.25,.6,rw));
        vec3 a=${tone(0xe3bd4e)},b=${tone(0xd6a93f)};
        if(kind>4.5){vec2 q=(f-.5)*vec2(${FIELD.map(v => v.toFixed(1)).join()});float r=length(q);if(r<44.){rows=step(.5,fract(r/7.));a=${tone(0x8fae52)};b=${tone(0x7c9f4b)};if(abs(atan(q.y,q.x)-.8)<.09*(12./max(r,12.))){a=b=${tone(0xc9a468)};}}else{a=b=${tone(0xd2b678)};}}
        else if(kind>3.5){rows=0.;a=${tone(0xa3b95e)};b=a;}else if(kind>2.5){a=${tone(0xa8784f)};b=${tone(0x8f6446)};}else if(kind>1.5){a=${tone(0x86a650)};b=${tone(0x9c8a55)};}else if(kind>.5){a=${tone(0xecd68e)};b=${tone(0xd9bd72)};}
        vec3 ground=mix(a,b,rows*.85)*mix(vec3(.94,.95,.93),vec3(1.),big);
        vec2 e=min(f,1.-f)*vec2(${FIELD.map(v => v.toFixed(1)).join()});float edge=min(e.x,e.y)+wob*2.,ew=fwidth(edge)*.7+.05;
        if(spot.z<-150.){ground=mix(${tone(0x93a958)},ground,smoothstep(3.2-ew,3.2+ew,edge));ground=mix(${tone(0xd8bd8a)},ground,smoothstep(1.7-ew,1.7+ew,edge));}
        ground=mix(${tone(0x93a55a)},ground,smoothstep(4.3,4.6,spot.y+wob));ground=mix(${tone(0xb79a6c)},ground,smoothstep(1.1,1.4,spot.y+wob));
        diffuseColor.rgb=ground;` });

      // Standing wheat and grass by the route, whipping past
      const short = [[], []]; for (let i = 0; i < 4300; i++) { const z = 40 - rnd() * 2300, d = 3 + rnd() ** 1.35 * 52, x = bend(z) + (rnd() < 0.5 ? -d : d), y = height(x, z), k = crop(x, z); if (y < 4.7 || (z < CORN.from + 4 && z > CORN.to - 4) || Math.abs(z + 1180) < 16 || (k !== 0 && k !== 4 && rnd() < 0.8)) continue; const w = k === 0 ? 1 : 0; short[w].push({ x, y: y - 0.05, z, size: w ? 0.85 + rnd() * 0.4 : 0.8 + rnd() * 0.7, turn: rnd() * 6.28, color: w ? L.grass[rnd() < 0.5 ? 0 : 1] : k === 4 ? (rnd() < 0.5 ? 0x93ac54 : 0xb5c36a) : L.grass[0] }); }
      short.forEach((list, k) => { for (const o of art.scatter(group, art.tufts[k], art.grassy, list, 130, false)) show(o, -1e9, 170); });

      // Trees keep to the field edges and the farmyards
      const wild = [[], [], [], []], add = (kind, x, z, size) => { const y = height(x, z), c = L.trees[kind]; if (y > 4.6 && Math.abs(x - bend(z)) > 40) wild[kind].push({ x, y: y - 0.3, z, size, tall: 0.9 + rnd() * 0.3, turn: rnd() * 6.28, color: c[Math.floor(rnd() * (rnd() < 0.12 ? c.length : Math.max(1, c.length - 1)))] }); };
      for (let i = 0; i < 820; i++) { const z = 260 - rnd() * 2900, d = 42 + 330 * rnd() ** 1.6, side = rnd() < 0.5 ? -d : d; let x = bend(z) + side, zz = z; if (rnd() < 0.5) x = Math.round(x / FIELD[0]) * FIELD[0]; else zz = Math.round(z / FIELD[1]) * FIELD[1]; const gap = Math.sin(Math.round(x / 60) * 3.1 + Math.round(zz / 60) * 1.7); if (gap < 0.05) continue; add(gap > 0.86 ? 2 : rnd() < 0.5 ? 3 : 0, x + rnd() * 3 - 1.5, zz + rnd() * 3 - 1.5, 0.75 + rnd() * 0.75); }
      wild.forEach((list, k) => { for (const o of art.scatter(group, art.trees[k][0], art.leafy, list, 230, true)) { show(o, -1e9, 70); show(art.twin(o, art.trees[k][1], art.leafy), 70, 850); show(art.twin(o, art.trees[k][0], art.leafInk), -1e9, 70); } });

      // Round bales left where they dropped
      const roll = join([[new T.CylinderGeometry(1.25, 1.25, 1.9, 12).rotateX(Math.PI / 2), (x, y, z, c) => c.set(Math.abs(z) > 0.9 && Math.sin(Math.hypot(x, y) * 10) > 0 ? STRAW2 : STRAW), 0, 1.15, 0]]), bales = [];
      for (let i = 0; i < 900 && bales.length < 190; i++) { const z = -160 - rnd() * 2100, d = 15 + rnd() ** 1.3 * 190, x = bend(z) + (rnd() < 0.5 ? -d : d), k = crop(x, z); if (k !== 1 || height(x, z) < 4.7 || (z < CORN.from && z > CORN.to && d < 60)) continue; bales.push({ x, y: height(x, z), z, size: 1.1 + rnd() * 0.3, turn: rnd() * 6, color: 0xffffff }); }
      for (const o of art.scatter(group, roll, toon({ vertexColors: true, flatShading: true }), bales, 190, false)) { show(o, -1e9, 480); show(art.twin(o, roll, art.outline(0.0038, { most: 0.25 })), -1e9, 150); }

      // Prize corn, tall enough to drag your feet in. A dark block for the bulk of it, with leaves and tassels on top.
      { const from = CORN.from, to = CORN.to, W = CORN.wide, p = [], index = [], cols = [-W, -W + 0.1, -30, -14, 0, 14, 30, W - 0.1, W], zs = kit.steps(from, to, 7), col = [], dark = new T.Color(0x55793f), lit = new T.Color(0x7d9c48);
        zs.forEach((z, r) => cols.forEach((o, i) => { const x = bend(z) + o, side = i === 0 || i === cols.length - 1, end = r === 0 || r === zs.length - 1, y = side || end ? height(x, z) - 0.5 : CORN.top - 1.1; p.push(x, y, z + (r === 1 ? 6.9 : r === zs.length - 2 ? -6 : 0)); const c = side || end ? dark : lit; col.push(c.r, c.g, c.b); if (r && i) { const n = cols.length, k = r * n + i; index.push(k - n - 1, k, k - 1, k - n - 1, k - n, k); } }));
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals(); const o = new T.Mesh(g, toon({ vertexColors: true, side: T.DoubleSide, extra: 'float r=spot.x/2.4;diffuseColor.rgb*=mix(.74,1.,step(.36,abs(fract(r)-.5)*2.));' })); o.receiveShadow = true; group.add(o); show(o, -1e9, 700);
        const leaf = (a, h, out, w) => { const g = new T.BufferGeometry(), c = Math.cos(a), s = Math.sin(a); g.setAttribute('position', new T.Float32BufferAttribute([-s * w, 0, c * w, s * w, 0, -c * w, c * out, h, s * out], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); return g; };
        const stalk = join([...[0, 1, 2, 3].map(i => [leaf(i * 1.57 + 0.3, 0.75 + i % 2 * 0.35, 0.95, 0.17), i % 2 ? 0x9cb65a : 0x84a34c, 0, 0, 0]), ...[0, 1, 2].map(i => [leaf(i * 2.1, 1.75, 0.3, 0.1), i ? 0xf0d27a : 0xdcb655, 0, 0, 0])]), list = [];
        for (let z = from - 6; z > to + 6; z -= 1.75) for (let o = -W + 1; o < W; o += Math.abs(o) < 16 ? 2.4 : 3.6) { if (Math.abs(o) > 16 && rnd() < 0.25) continue; const x = Math.round((bend(z) + o) / 2.4) * 2.4 + rnd() * 0.5; list.push({ x, y: CORN.top - 1.2 + rnd() * 0.25, z: z + rnd() * 0.9, size: 0.95 + rnd() * 0.35, turn: rnd() * 6.28, color: 0xffffff }); }
        for (const q of art.scatter(group, stalk, art.grassy, list, 60, false)) show(q, -1e9, 210); }

      // The corn maze, best appreciated from up here. Someone is still in it.
      { const c = document.createElement('canvas'); c.width = 1024; c.height = 688; const g = c.getContext('2d'); g.fillStyle = '#7f9f49'; g.fillRect(0, 0, 1024, 688); g.fillStyle = '#6d8f43'; for (let i = 0; i < 1024; i += 16) g.fillRect(i, 0, 6, 688);
        // Every wall of a grid falls one way or the other, which always makes a maze
        g.strokeStyle = '#e4c98e'; g.lineWidth = 11; g.lineCap = 'square'; for (let y = 32; y < 670; y += 32) for (let x = 32; x < 1000; x += 32) { if (y > 170 && y < 520) continue; g.beginPath(); if (rnd() < 0.5) { g.moveTo(x, y); g.lineTo(x + 32, y); } else { g.moveTo(x, y); g.lineTo(x, y + 32); } g.stroke(); }
        g.lineWidth = 16; g.strokeRect(16, 16, 992, 656); g.fillStyle = '#e4c98e'; g.fillRect(0, 168, 1024, 356); g.fillStyle = '#6d8f43'; g.font = '300px "Bowlby One", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = '#4f7038'; g.lineWidth = 14; g.strokeText('SEND IT', 512, 362, 960); g.fillText('SEND IT', 512, 362, 960);
        const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; const q = new T.PlaneGeometry(MAZE.w, MAZE.d, 16, 12).rotateX(-Math.PI / 2), at = q.attributes.position, x0 = bend(MAZE.z) + MAZE.side; for (let i = 0; i < at.count; i++) { const x = at.getX(i) + x0, z = at.getZ(i) + MAZE.z; at.setXYZ(i, x, height(x, z) + 1.2, z); } q.computeVertexNormals();
        const o = new T.Mesh(q, toon({ map, dots: 0.8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); group.add(o); show(o, -1e9, 900); put(person({ shirt: MAIN, hat: TRIM, hands: [[-0.6, 1.7, 0], [0.6, 1.7, 0]] }), x0 - 30, MAZE.z + 6, 0.6, 260, height(x0 - 30, MAZE.z + 6) + 1.6, 2.4); }

      // The home place: a farmhouse, a truck that runs sometimes, a windsock, and an audience that is mostly cows
      const house = [[box(9, 6, 8), WHITE, 0, 3, 0], [box(10, 0.4, 3.4), 0x6d7a86, 0, 3.6, 5.4, 0.12], ...[-4.4, -1.5, 1.5, 4.4].map(x => [box(0.3, 3.4, 0.3), WHITE, x, 1.7, 6.7]), ...[-1, 1].map(d => [box(6.4, 0.45, 9.4), 0x6d7a86, d * 2.5, 7.7, 0, 0, 0, -d * 0.68]), [new T.CylinderGeometry(4.5, 4.5, 7.9, 3, 1), WHITE, 0, 7.1, 0, -Math.PI / 2], [box(1.2, 3.6, 1.2), RED, 2.6, 9.6, -2], ...[-2.8, 2.8].flatMap(x => [[box(1.4, 1.7, 0.15), 0xffdf8a, x, 1.9, 4.05], [box(1.4, 1.6, 0.15), 0xffdf8a, x * 0.55, 6.6, 4.05]]), [box(1.4, 2.6, 0.15), RED, 0, 1.4, 4.05]];
      const shed = c => [[box(11, 6.5, 14), c, 0, 3.25, 0], ...[-1, 1].flatMap(d => [[box(4.4, 0.4, 15), 0x6d7a86, d * 4.3, 7.9, 0, 0, 0, -d * 0.95], [box(4.2, 0.4, 15), 0x6d7a86, d * 1.6, 10.1, 0, 0, 0, -d * 0.38]]), [box(8.4, 3.4, 13.8), c, 0, 7.6, 0], [box(4.4, 1.2, 13.7), c, 0, 9.6, 0], [box(4.2, 4.6, 0.2), WHITE, 0, 2.3, 7], [box(3.4, 3.8, 0.24), c, 0, 2.2, 7.05], [box(0.3, 5, 0.26), WHITE, 0, 2.3, 7.08, 0, 0, 0.75]], bin = (x, z, h, c) => [[new T.CylinderGeometry(2.6, 2.6, h, 12), STEEL, x, h / 2, z], [cone(2.9, 2.2, 12), c, x, h + 1, z]];
      const cow = [...OBSTACLES.twister.cowhide(kit, { ball }, 0.95, 1.5, 1.55), ...[-0.5, 0.5].flatMap(x => [-0.9, 0.9].map(z => [tube(0.15, 0.13, 1.2, 5), WHITE, x, 0.55, z])), [ball(0.48, 0.85, 0.95, 1.1), WHITE, 0, 2.1, 1.65], [ball(0.3), INK, 0.2, 2.35, 1.5], [ball(0.32, 1.05, 0.75, 0.9), 0xf0a0a0, 0, 1.85, 2.1], ...[-1, 1].flatMap(d => [[ball(0.17, 1.6, 0.6, 0.5), INK, d * 0.52, 2.3, 1.5], [ball(0.08), INK, d * 0.2, 2.25, 2.06]]), [ball(0.28), 0xf0a0a0, 0, 0.95, -0.7]];
      put(house, -30, -52, 0.75, 600, undefined, 1.15); put([...shed(RED), ...bin(10, -3, 11, RED), ...bin(15.5, -5, 9, 0x5b8f7b)], 38, -78, -0.75, 700); for (const [x, z, a] of [[13, -30, -1.9], [-15, -68, 1.8], [18, -52, 2.7], [-19, -92, 0.9], [15, -108, -1.2], [-13, -128, 2.2]]) put(cow, x, z, a, 330, undefined, 1.25);
      const truck = [[box(2.3, 0.9, 5.4), 0x5b8fa0, 0, 1.15, 0], [box(2.1, 1.1, 1.9), 0x5b8fa0, 0, 2.05, 0.2], [box(1.9, 0.75, 1.95), 0xbfe3e2, 0, 2.1, 0.2], [box(2.5, 0.25, 0.3), WHITE, 0, 0.85, 2.75], ...[-0.75, 0.75].map(x => [ball(0.24), 0xfff3b8, x, 1.3, 2.7]), ...[-1.1, 1.1].flatMap(x => [-1.7, 1.7].map(z => [tube(0.55, 0.55, 0.35, 11), INK, x, 0.55, z, 0, 0, Math.PI / 2])), [ball(0.7), TRIM, 0, 1.9, -1.7], [ball(0.5), TRIM, 0.6, 1.8, -2.2], [box(0.5, 1.4, 0.06), WOOD, 1, 1.7, -1.4]];
      put(truck, 11, -46, 0.5, 300, undefined, 1.35); put([[tube(0.09, 0.12, 6.4), WHITE, 0, 3.2, 0], ...[0, 1, 2, 3].map(i => [tube(0.5 - i * 0.08, 0.42 - i * 0.08, 0.85, 8), i % 2 ? WHITE : MAIN, 0.5 + i * 0.83, 6.1, 0, 0, 0, Math.PI / 2])], 9, -14, 0, 260);
      const rail = join([[box(0.24, 1.7, 0.24), WHITE, 0, 0.8, 0], [box(4.1, 0.2, 0.1), WHITE, 2, 1.35, 0], [box(4.1, 0.2, 0.1), WHITE, 2, 0.75, 0]]), rails = []; for (let z = 30; z > -145; z -= 4) for (const x of [-24, 24]) rails.push({ x, y: height(x, z), z, size: 1, turn: Math.PI / 2, color: 0xffffff }); for (const o of art.scatter(group, rail, toon({ vertexColors: true, flatShading: true }), rails, 90, false)) show(o, -1e9, 260);

      // Neighbors, far enough off to complain by phone
      [[-330, -92], [-560, 105], [-760, -108], [-930, 96], [-1090, -88], [-1330, 105], [-1500, -112], [-1700, -92], [-1800, 100], [-2040, -96], [-2260, 92], [-2330, -100]].forEach(([z, side], i) => { const s = Math.sign(side); put([...(i % 3 === 1 ? shed(RED) : shed(i % 3 ? 0xd9cdb4 : RED)), ...house.map(([g, c, x = 0, y = 0, zz = 0, ...r]) => [g, c, x - 17, y, zz + 3, ...r]), ...bin(10, -2, 12 + i % 3 * 3, i % 2 ? RED : 0x5b8f7b), ...bin(16, -4, 10, 0x5b8f7b)], bend(z) + side, z, -s * 0.9 + (i % 3 - 1) * 0.3, 640); });
      for (const [z, side, a] of [[-545, 20, 2], [-560, 25, 0.6], [-920, -22, 1.4], [-936, -27, 2.9], [-1040, 24, -1], [-1450, -26, 1.7], [-1735, -21, 1.3], [-1748, -26, 0.2], [-1985, 22, -1.6]]) put(cow, bend(z) + side, z, a, 330, undefined, 1.4);
      for (const [z, side] of [[-1322, -17], [-1330, -14], [-1338, -18], [-1384, 15], [-1392, 12]]) put([[ball(0.42, 0.85, 0.75, 1.4), z % 4 ? 0x8a7258 : WHITE, 0, 0.25, 0], [ball(0.24), z % 4 ? 0x3f7a5a : WHITE, 0, 0.78, 0.45], [cone(0.1, 0.32, 4), TRIM, 0, 0.74, 0.78, Math.PI / 2]], bend(z) + side, z, side, 260, 0, 1.6);
      const reeds = []; for (let i = 0; i < 620; i++) { const z = -1270 - rnd() * 170, d = 13 + rnd() * 24, x = bend(z) + (rnd() < 0.5 ? -d : d), y = height(x, z); if (y > -0.5 && y < 4) reeds.push({ x, y: Math.max(-0.1, y - 0.1), z, size: 0.9 + rnd() * 0.7, turn: rnd() * 6, color: L.reeds[i % 2] }); } for (const o of art.scatter(group, art.tufts[1], art.grassy, reeds, 170, false)) show(o, -1e9, 240);

      // Signs, painted between chores
      const sign = (lines, z, side, wide = 7, up = 2.4) => {
        const c = document.createElement('canvas'), tall = lines.length * 74 + 34; c.width = 512; c.height = tall; const p = c.getContext('2d'); p.fillStyle = '#fbf0d9'; p.fillRect(0, 0, 512, tall); p.strokeStyle = INK_CSS; p.lineWidth = 14; p.strokeRect(7, 7, 498, tall - 14); p.fillStyle = INK_CSS; p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = '54px "Bowlby One", Impact, sans-serif'; lines.forEach((t, i) => p.fillText(t, 256, 56 + i * 74, 460));
        const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; const h = wide * tall / 512, x = bend(z) + side, g = put([[box(0.35, h + up, 0.3), WOOD, -wide * 0.36, (h + up) / 2, -0.18], [box(0.35, h + up, 0.3), WOOD, wide * 0.36, (h + up) / 2, -0.18], [box(wide + 0.3, h + 0.3, 0.14), WOOD, 0, up + h / 2, 0]], x, z, side > 0 ? -0.3 : 0.3, 270), o = new T.Mesh(new T.PlaneGeometry(wide, h), toon({ map, dots: 0, shade: 0.4 })); o.position.set(0, up + h / 2, 0.09); g.add(o);
      };
      sign(['FRESH EGGS', 'NERVOUS HENS'], -58, 9, 6); sign(['NO LANDING', '(WE MEAN YOU)'], -118, -12, 7); sign(['CORN SURFING', 'NO LIFEGUARD'], -690, 13, 8, 5); sign(['LOW CEILING', 'HIGH OWL'], -1128, 15, 8, 4); sign(['DUCK POND', 'NO, DUCK!'], -1268, -20, 8, 4); sign(['TRESPASSERS', 'WILL BE FED'], -1432, 16, 8, 4); sign(['YOU MISSED', 'THE MAZE'], -575, 16, 7, 4); sign(['HARVEST', 'KEEP LEFT. UP.'], -2030, 17, 8, 4);

      // Rain that travels with the camera, heaviest in the middle of the storm
      const much = `smoothstep(${-STORM[0]}.,${-STORM[1]}.,-cameraPosition.z)*(1.-smoothstep(${-STORM[2]}.,${-STORM[3]}.,-cameraPosition.z))`;
      { const n = 420, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0], 3)); g.setAttribute('seed', new T.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, rnd), 4)); g.instanceCount = n;
        const o = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { clock: art.clock },
          vertexShader: `attribute vec4 seed;uniform float clock;varying float a;void main(){float storm=${much};vec3 room=vec3(46.,30.,46.),p=seed.xyz*room+vec3(clock*6.,-clock*(27.+seed.w*8.),clock*2.);p=mod(p-cameraPosition,room)-room*.5;a=step(seed.w,storm)*smoothstep(4.,8.,length(p))*(1.-smoothstep(18.,23.,length(p)));
            vec3 at=p+cameraPosition;at.y+=position.y*1.9;at.x-=position.y*.42;vec4 v=viewMatrix*vec4(at,1.);v.x+=position.x*.07;gl_Position=a<.01?vec4(2.,2.,2.,1.):projectionMatrix*v;}`,
          fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(.93,.97,1.,a*.62);}' })); o.frustumCulled = false; o.renderOrder = 9; group.add(o); }
      // The cloud itself: a dark lid that slides over the sky, low bumps along its edge, and gold light left under it
      { const o = new T.Mesh(new T.SphereGeometry(880, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: T.BackSide, uniforms: { clock: art.clock, dotSize: art.dot },
          vertexShader: `varying vec3 d;varying float much;void main(){much=${much};d=position/880.;gl_Position=much<.004?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
          fragmentShader: `uniform float clock,dotSize;varying vec3 d;varying float much;float puff(float x){float k=2.*fract(x)-1.;return sqrt(1.-k*k*.96);}
            void main(){vec2 g=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/dotSize;float ink=min(1.,length(fract(g)-.5)*1.5),a=atan(d.x,-d.z),t=clock*.012,low=mix(.95,.17,much),y=d.y;
            float edge=low-.05*max(puff(a*2.9+t),puff(a*5.1-t)*.7),two=low+.17-.07*max(puff(a*2.1-t*1.4),puff(a*3.7+t)*.8),three=low+.42-.1*puff(a*1.6+t);if(y<edge)discard;
            vec3 c=mix(vec3(.50,.58,.66),vec3(.37,.45,.55),smoothstep(-.012,.012,y-two+(ink-.5)*.05));c=mix(c,vec3(.27,.34,.45),smoothstep(-.012,.012,y-three+(ink-.5)*.07));c=mix(vec3(.24,.28,.38),c,smoothstep(.0,.006,y-edge));gl_FragColor=vec4(c,.96);}` })); o.frustumCulled = false; o.renderOrder = -1; group.add(o); }
      // The far side of the storm: a rainbow, on schedule
      { const o = new T.Mesh(new T.RingGeometry(330, 420, 48, 1, 0, Math.PI), new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, vertexShader: `varying float r;varying float k;void main(){r=(length(position.xy)-330.)/90.;k=smoothstep(1880.,2040.,-cameraPosition.z)*smoothstep(0.,90.,position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
          fragmentShader: 'varying float r;varying float k;void main(){float b=floor(r*6.);vec3 c=b<1.?vec3(.55,.42,.72):b<2.?vec3(.36,.62,.78):b<3.?vec3(.5,.72,.42):b<4.?vec3(.96,.82,.36):b<5.?vec3(.95,.58,.3):vec3(.85,.34,.28);gl_FragColor=vec4(c,k*.62);}' })); o.position.set(bend(-2500) - 60, 0, -3150); o.renderOrder = -1; o.frustumCulled = false; group.add(o); }
    }
  });
}
