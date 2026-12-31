// Beach: run off a dune, over the crowd and the kites, out past the pier into the surf with the jet skis, back in through
// the rollercoaster's loop, then out through a squall to a whale. The sea is on the left. Its obstacles are in obstacles/beach.js.
{
  const { smooth } = Course;
  const along = list => z => { let i = 0; while (i < list.length - 2 && z < list[i + 1][0]) i++; const [z0, a] = list[i], [z1, b] = list[i + 1]; return a + (b - a) * smooth(0, 1, (z0 - z) / (z0 - z1)); };
  const coast = z => 14 * Math.sin(z * 0.0045) + 5 * Math.sin(z * 0.013 + 1);   // x of the water's edge
  // How far inland of the water's edge the route runs (minus is out to sea), and how high
  const inland = along([[60, 62], [-150, 60], [-290, 38], [-640, 30], [-775, -46], [-960, -52], [-1090, -58], [-1190, -48], [-1255, -44], [-1380, 26], [-1440, 26], [-1570, -56], [-1760, -74], [-1900, -58], [-2010, -40], [-2165, 27], [-2400, 27]]);
  const lineY = along([[60, 9.5], [-35, 10.5], [-105, 19], [-190, 23], [-300, 23], [-420, 17], [-500, 15], [-640, 13], [-735, 10], [-815, 10], [-880, 1.3], [-935, 1.3], [-965, 2.8], [-1065, 2.8], [-1100, 10], [-1300, 10], [-1370, 14], [-1435, 14], [-1530, 9], [-1640, 9], [-1690, 6], [-1745, 6], [-1790, 1.3], [-1860, 1.3], [-1900, 10], [-2400, 10]]);
  const bend = z => coast(z) + inland(z);
  const height = (x, z) => {
    const d = x - coast(z);
    if (d < 0) return Math.max(-4, d * 0.055) + 0.35 * Math.sin(x * 0.05 + z * 0.02) * smooth(-25, -60, d);
    const launch = 5.5 * smooth(24, 46, d) * (1 - smooth(-110, -190, z)), dunes = 1.6 * smooth(48, 60, d) * (1 - smooth(64, 74, d)) * (0.6 + 0.4 * Math.sin(z * 0.05)) * smooth(-150, -220, z);
    return Math.min(3, d * 0.055) + launch + dunes + 26 * smooth(210, 700, d) * (0.7 + 0.3 * Math.sin(z * 0.006 + x * 0.004));
  };

  // The sea: the game's own water, with breakers that roll in and wash up the sand
  const sea = ({ T, art, group, steps }) => {
    const old = group.children.find(o => o.material === art.water); if (old) { group.remove(old); old.geometry.dispose(); }
    const out = [...steps(-14, 65, 3.6), 78, 90, 110, 140, 200, 300, 480, 800, 1400, 3400].reverse(), rows = [...steps(620, -2600, 23), ...steps(-2680, -4300, 90)], p = [], deep = [], off = [], index = [], n = out.length;
    rows.forEach((z, r) => out.forEach((u, i) => { const x = coast(z) - u; p.push(x, 0, z); deep.push(-height(x, z)); off.push(u); if (r && i) { const k = r * n + i; index.push(k - n - 1, k, k - 1, k - n - 1, k - n, k); } }));
    const g = new T.BufferGeometry(); for (const [name, a, size] of [['position', p, 3], ['deep', deep, 1], ['shore', off, 1]]) g.setAttribute(name, new T.Float32BufferAttribute(a, size)); g.setIndex(index);
    const WAVE = `varying float off;float wave(float u,float z){float k=fract(u/27.+clock*.1+.22*sin(z*.011)+.07*sin(z*.047));k=k<.3?k/.3:1.-(k-.3)/.7;
      return pow(k,3.)*smoothstep(3.,20.,u)*(1.-smoothstep(50.,88.,u))*(.62+.38*sin(z*.021+1.));}\n`;
    const material = new T.ShaderMaterial({
      uniforms: art.water.uniforms,
      vertexShader: `attribute float deep;attribute float shore;uniform float clock;varying vec3 w;varying float d;${WAVE}void main(){off=shore;float up=wave(off,position.z)*1.5+.13*sin(clock*.8+position.z*.02)*(1.-smoothstep(10.,40.,off));d=deep+min(up,.2);w=position;w.y+=up;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: art.water.fragmentShader.replace('void main(){', WAVE + 'void main(){').replace('float edge=d+', `float rise=wave(off,w.z),lace=texture2D(noise,w.xz*vec2(.11,.06)+vec2(clock*.03,0.)).b;
        c=mix(c,vec3(.62,.93,.86)*mdLight,smoothstep(.16,.2,rise)*.55);
        c=mix(c,vec3(1.,.995,.96)*mdLight,smoothstep(.4,.43,rise+(lace-.5)*.5));
        float lag=wave(off-5.,w.z);c=mix(c,vec3(1.,.995,.96)*mdLight,smoothstep(.3,.33,lag)*smoothstep(.55,.58,lace)*.8);
        float edge=d+`)
    });
    const o = new T.Mesh(g, material); o.frustumCulled = false; group.add(o);
    o.onBeforeRender = (_, __, cam) => BEACH.cull(art, cam.position.z);   // the sea is always in view, so it keeps an eye on the rest
  };

  // Open sea to the left: the hills on the horizon drop away there, leaving a couple of islands
  const horizon = art => { for (const [k, o] of art.ridges.children.entries()) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) continue; const a = Math.atan2(p.getX(i), -p.getZ(i)), isle = k === 2 ? 0.55 * Math.max(smooth(0.09, 0, Math.abs(a + 0.72)), 0.7 * smooth(0.06, 0, Math.abs(a + 0.5)), smooth(0.12, 0, Math.abs(a + 1.5))) : 0; const keep = Math.max(isle, 0.42 * smooth(0.12, 0.5, a) * smooth(3.1, 2.7, a)); p.setY(i, keep < 0.02 ? -60 : y * keep); } p.needsUpdate = true; } };

  const dress = kit => {
    const { T, art, toon, join, rnd, group, height, show, L, INK, MAIN, WHITE, POST, TRIM } = kit, { cyl, ball, cone, slab, person } = BEACH;
    const TEAL = 0x2fa9a4, PINK = 0xf59ab0, WOOD = 0xc69a6b, SKIN = [0xf0c39b, 0xb97a50, 0x7a4c33], park = kit.course.obstacles.filter(o => o.type === 'loopCoaster'), clear = q => !park.some(o => { const c = Math.cos(o.heading), n = Math.sin(o.heading), a = (q.x - o.x) * c + (q.z - o.z) * n, b = (q.z - o.z) * c - (q.x - o.x) * n; return Math.abs(a) < 90 && b > -9 && b < 42; }),   // nobody sunbathes under the rollercoaster
      put = (list, z, d, o = {}) => list.push({ x: coast(z) + d, y: height(coast(z) + d, z), z, size: 1, turn: 0, color: 0xffffff, ...o });
    sea(kit); horizon(art);
    const still = toon({ vertexColors: true, flatShading: true }), swaying = toon({ vertexColors: true, flatShading: true, wind: 0.02 }), dancing = toon({ vertexColors: true, flatShading: true, wind: 0.045 }), pen = art.outline(0.0038, { most: 0.3 }), penWind = art.outline(0.0038, { most: 0.3, wind: 0.02 });
    const many = (shape, material, list, far, ink, shadows = true, block = 150) => { for (const o of art.scatter(group, shape, material, list.filter(clear), block, shadows)) { show(o, -1e9, far); if (ink) show(art.twin(o, shape, ink), -1e9, 75); } };

    // Beach camps: umbrella, towels, a sunbather and a cooler. Three colors to a group, with a ball and a sandcastle nobody
    // asked you to fly over. Groups keep the drawing cheap.
    const camp = (a, k, dx, dz) => [
      [cyl(0.05, 3, 4), WHITE, 0, 1.4, 0, 0, 0, 0.12], ...Array.from({ length: 8 }, (_, i) => [new T.ConeGeometry(1.9, 0.8, 1, 1, true, i * Math.PI / 4, Math.PI / 4), i % 2 ? WHITE : a, -0.18, 2.95, 0, 0, 0, 0.12]),
      [slab(1, 0.05, 2.1), a, 1.7, 0.05, 0.3], [slab(1, 0.05, 2.1), k ? TRIM : TEAL, -1.7, 0.05, 0, 0, 0.3, 0],
      [slab(0.5, 0.28, 1), SKIN[k], 1.7, 0.2, 0.35], [slab(0.52, 0.32, 0.4), k === 1 ? MAIN : INK, 1.7, 0.2, 0.75], [new T.SphereGeometry(0.22, 6, 4), SKIN[k], 1.7, 0.3, -0.4], [slab(0.4, 0.09, 0.14), INK, 1.7, 0.5, -0.42], [slab(0.4, 0.16, 0.8), SKIN[k], 1.7, 0.14, 1.3],
      [slab(0.7, 0.45, 0.45), k === 2 ? MAIN : 0x4aa3d8, -0.5, 0.22, 1.1], [slab(0.74, 0.1, 0.49), WHITE, -0.5, 0.48, 1.1]].map(([g, c, x, y, z, ...r]) => [g, c, x + dx, y, z + dz, ...r]);
    const castle = [[slab(2.4, 0.7, 2.4), 0xe2c388, 0, 0.35, 0], ...[-1, 1].flatMap(a => [-1, 1].map(b => [cyl(0.36, 1.5, 6), 0xe9cd95, a, 0.75, b])), [cyl(0.5, 2.1, 6), 0xe9cd95, 0, 1, 0], [cone(0.62, 0.9, 6), 0xd9b679, 0, 2.5, 0], [slab(0.5, 0.3, 0.04), MAIN, 0.25, 3.2, 0]].map(([g, c, x, y, z]) => [g, c, x - 1, y, z + 6]);
    const beachBall = Array.from({ length: 6 }, (_, i) => [new T.SphereGeometry(0.6, 1, 5, i * Math.PI / 3, Math.PI / 3), i % 2 ? WHITE : [MAIN, TRIM, TEAL][i >> 1], 4, 0.6, 5]);
    { const list = []; for (let z = -8; z > -2080; z -= 20 + rnd() * 16) { const d = z > -150 ? 15 : 15 + rnd() * 27; put(list, z, d, { turn: rnd() * 6.28, size: 0.95 + rnd() * 0.2 }); } many(join([...camp(MAIN, 0, -4, 0), ...camp(TEAL, 1, 4.5, -2), ...camp(PINK, 2, 2, -8.5), ...castle, ...beachBall]), still, list, 320, pen, false); }
    // People on their feet in threes, waving at whoever is about to land on them
    { const list = []; for (let i = 0; i < 80; i++) { const z = 60 - rnd() * 2400, d = rnd() < 0.3 ? 80 + rnd() * 4 : 3 + rnd() * 42; if ((z > -150 && d > 20 && d < 74) || (z < -2090 && d < 74)) continue; put(list, z, d, { turn: rnd() * 6.28, size: 0.95 + rnd() * 0.2 }); } many(join([0, 1, 2].flatMap(k => person(T, SKIN[k], [MAIN, TRIM, TEAL][k], k !== 1).map(([g, c, x, y, z]) => [g, c, x + (k - 1) * 1.6, y, z + (k % 2) * 1.1]))), dancing, list, 200, null, false); }
    // Palms along the boardwalk, and grass on the dunes
    { const palm = (sides, fronds) => join([...[0, 1, 2, 3].map(i => [new T.CylinderGeometry(0.24 - i * 0.03, 0.3 - i * 0.03, 2.1, sides, 1, true), i % 2 ? L.bark : 0x9a7558, i * i * 0.13, 0.95 + i * 1.95, 0, 0, 0, -0.08 - i * 0.07]),
        ...Array.from({ length: fronds }, (_, i) => { const a = i / fronds * 6.283, leaf = new T.ConeGeometry(0.62, 3.6, sides > 3 ? 4 : 3, 2, true); leaf.scale(1, 1, 0.16); leaf.translate(0, 1.7, 0); const q = leaf.attributes.position; for (let j = 0; j < q.count; j++) q.setZ(j, q.getZ(j) + q.getY(j) ** 2 * 0.13); leaf.computeVertexNormals(); leaf.rotateX(0.85 + (i % 2) * 0.3); leaf.rotateY(a); return [leaf, i % 2 ? L.trees[1][0] : L.trees[0][0], 1.5, 8, 0]; }), ...(sides > 3 ? [[new T.OctahedronGeometry(0.28), 0x7a5138, 1.7, 7.7, 0.2], [new T.OctahedronGeometry(0.26), 0x7a5138, 1.3, 7.7, -0.2]] : [])]), list = [];
      for (let z = 80; z > -2500; z -= 24) { put(list, z + rnd() * 8, 74.5, { turn: rnd() * 6.28, size: 0.85 + rnd() * 0.35 }); if (rnd() < 0.6) put(list, z + rnd() * 20, 120 + rnd() * 70, { turn: rnd() * 6.28, size: 0.9 + rnd() * 0.5 }); }
      const near = palm(6, 9), far = palm(3, 7); for (const o of art.scatter(group, near, swaying, list.filter(clear), 170, true)) { show(o, -1e9, 95); show(art.twin(o, near, penWind), -1e9, 95); show(art.twin(o, far, swaying), 95, 620); }
      const grass = []; for (let i = 0; i < 1500; i++) { const z = 90 - rnd() * 2450, d = z > -190 ? (rnd() < 0.5 ? 26 + rnd() * 20 : 72 + rnd() * 5) : 49 + rnd() * 22; put(grass, z, d, { size: 0.8 + rnd(), turn: rnd() * 6.28, color: L.grass[rnd() * 2 | 0] }); }
      many(art.tufts[0], art.grassy, grass.filter((_, i) => i % 3), 150, null, false); many(art.tufts[1], art.grassy, grass.filter((_, i) => i % 3 === 0), 150, null, false); }

    // The boardwalk and its shops, in blocks so the ones out of view cost nothing
    const block = (parts, far) => { const o = new T.Mesh(join(parts), still); o.castShadow = true; group.add(o); show(o, -1e9, far); const line = new T.Mesh(o.geometry, pen); group.add(line); show(line, -1e9, 200); return o; };
    const PAINT = [0xf7b7a3, 0x8fd3c8, 0xffe0a3, 0xf59ab0, 0xa9c8ec, 0xfdf3e0];
    for (let z0 = 60; z0 > -2400; z0 -= 150) {
      const parts = [], add = (g, color, z, d, y, ry = 0, rx = 0, rz = 0) => parts.push([g, color, coast(z) + d, height(coast(z) + d, z) + y, z, rx, ry, rz]);
      for (let k = 0; k < 10; k++) { const z = z0 - k * 15 - 7, turn = Math.atan2(coast(z - 7) - coast(z + 7), -14); add(slab(9, 0.5, 15.6), k % 2 ? WOOD : 0xd1a878, z, 82, 0.2, turn); add(slab(0.14, 0.14, 15.6), WHITE, z, 77.6, 1.4, turn); add(slab(0.16, 1.4, 0.16), WHITE, z, 77.6, 0.7); }
      for (let z = z0 - 9; z > z0 - 146; z -= 17 + rnd() * 5) {
        const w = 11 + rnd() * 4, h = 5 + Math.floor(rnd() * 3) * 3.2, color = PAINT[Math.floor(rnd() * 6)], front = 92, trim = rnd() < 0.5 ? WHITE : TEAL;
        add(slab(10, h, w), color, z, front + 5, h / 2); add(slab(10.6, 0.5, w + 0.6), trim, z, front + 5, h);
        for (let i = 0; i < 6; i++) add(slab(2.6, 0.14, w / 6), i % 2 ? WHITE : MAIN, z - w / 2 + (i + 0.5) * w / 6, front - 1.2, 3.1, 0, 0, 0.32);
        add(slab(0.2, 2.3, w * 0.7), INK, z, front - 0.02, 1.5); for (let y = 5; y < h - 1; y += 3.2) for (const s of [-0.28, 0.28]) add(slab(0.2, 1.5, 1.7), 0x3f6f8a, z + w * s, front - 0.02, y + 0.4);
        if (rnd() < 0.3) { add(cone(0.9, 2.4, 8), 0xd9a55e, z, front + 1, h + 1.6, 0, Math.PI); add(ball(1.05), PINK, z, front + 1, h + 3.1); add(ball(0.8), WHITE, z, front + 1, h + 4.1); }   // a rooftop ice cream
      }
      block(parts, 850);
    }
    // Lifeguard towers, volleyball, and a bored metal detector
    for (const [z, d] of [[-215, 14], [-500, 12], [-1000, 14], [-1330, 13], [-1700, 14], [-2050, 14]]) { const parts = [], x = coast(z) + d, y = height(x, z), add = (g, c, a, b, e, ...r) => parts.push([g, c, x + a, y + b, z + e, ...r]);
      for (const a of [-1.5, 1.5]) for (const b of [-1.5, 1.5]) add(slab(0.25, 3.4, 0.25), WHITE, a, 1.5, b); add(slab(4.4, 0.3, 4.4), WOOD, 0, 3.1, 0); add(slab(3, 2.2, 3), MAIN, 0.4, 4.3, 0); add(slab(0.1, 1, 2), 0x3f6f8a, -1.12, 4.6, 0); add(slab(4.4, 0.25, 4), WHITE, 0, 5.6, 0, 0, 0, 0.09); add(slab(3.6, 0.2, 1.2), WOOD, 3.4, 1.6, 0, 0, 0, -0.9); add(slab(0.06, 2, 0.06), INK, 0, 6.6, 0); add(slab(1.2, 0.7, 0.05), TRIM, 0.6, 7.3, 0);
      for (const [g, c, a, b, e] of person(T, SKIN[1], MAIN, true)) add(g, c, -1.7, 3.3 + b, a, 0, -Math.PI / 2, 0); block(parts, 700); }
    for (const z of [-255, -585, -1290, -1480, -1930]) { const parts = [], x = coast(z) + 30, y = height(x, z), add = (g, c, a, b, e, ...r) => parts.push([g, c, x + a, y + b, z + e, ...r]);
      for (const s of [-4.5, 4.5]) add(cyl(0.09, 3, 5), WHITE, s, 1.5, 0); for (let i = 0; i < 4; i++) add(slab(9, 0.06, 0.04), INK, 0, 1.7 + i * 0.35, 0); add(slab(9, 0.12, 0.05), TRIM, 0, 2.85, 0); add(ball(0.2), WHITE, 1.4, 4.4, 1);
      for (const [a, e, k] of [[-2.5, 3, 0], [2, 4, 1], [-1, -3.5, 2], [2.8, -3, 0]]) for (const [g, c, px, b, pz] of person(T, SKIN[k], e > 0 ? MAIN : TEAL, true)) add(g, c, a + px, b, e + pz); block(parts, 420); }
    // One very ambitious sandcastle
    { const z = -1235, x = coast(z) + 22, y = height(x, z), S = [0xecd097, 0xdcb97c], parts = [], add = (g, c, a, b, e, ...r) => parts.push([g, c, x + a, y + b, z + e, ...r]); add(slab(18, 5, 18), S[0], 0, 2.5, 0); for (const a of [-9, 9]) for (const b of [-9, 9]) { add(cyl(2.4, 9, 10), S[0], a, 4.5, b); add(cone(2.9, 4, 10), S[1], a, 11, b); } add(cyl(3.6, 15, 12), S[0], 0, 7.5, 0); add(cone(4.4, 5.5, 12), S[1], 0, 17.6, 0); add(slab(0.15, 4, 0.15), INK, 0, 22, 0); add(slab(3.4, 1.8, 0.1), MAIN, 1.7, 23, 0); add(slab(0.2, 3, 3), INK, -9.05, 1.6, 0);
      for (const [g, c, a, b, e] of person(T, SKIN[0], TRIM, true)) add(g, c, -13 + a, b, e); block(parts, 900); }

    // Out at sea: sailboats, a cruise ship, the lighthouse past the finish, and a rainbow behind the squall
    { const list = []; for (let i = 0; i < 34; i++) { const z = 100 - rnd() * 3200, d = -(150 + rnd() * 700); list.push({ x: coast(z) + d, y: 0, z, size: 0.9 + rnd() * 0.9, turn: rnd() * 6.28, color: 0xffffff }); }
      const sail = (w, h, s) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(s > 0 ? [0, 0, 0.06, w, 0, 0.06, 0, h, 0.06, w, 0, -0.06, 0, 0, -0.06, 0, h, -0.06] : [-w, 0, 0.06, 0, 0, 0.06, 0, h, 0.06, 0, 0, -0.06, -w, 0, -0.06, 0, h, -0.06], 3)); g.computeVertexNormals(); return g; };
      [MAIN, TRIM, TEAL].forEach((c, k) => many(join([[new T.CylinderGeometry(1.1, 0.7, 7, 6).rotateZ(Math.PI / 2).scale(1, 0.8, 1), WHITE, 0, 0.5, 0], [slab(7, 0.25, 2.1), c, 0, 1.1, 0], [cyl(0.09, 10, 4), L.bark, 0.4, 6, 0], [sail(3.2, 8.4, 1), c, 0.6, 2, 0], [sail(2.8, 7.4, -1), WHITE, 0.2, 2, 0]]), still, list.filter((_, i) => i % 3 === k), 1200, null, false, 1600)); }
    { const x = -620, z = -1500, parts = [[slab(24, 13, 190), WHITE, x, 6, z], [slab(24.6, 3, 191), INK, x, 1.5, z], [cone(17, 34, 4), WHITE, x, 6, z - 105, -Math.PI / 2, 0, 0]]; for (let i = 0; i < 5; i++) { parts.push([slab(21 - i, 3.4, 150 - i * 16), i % 2 ? 0xe6eef0 : WHITE, x, 14.5 + i * 3.6, z + i * 5]); parts.push([slab(22 - i, 1.1, 144 - i * 16), 0x3f6f8a, x, 14.7 + i * 3.6, z + i * 5]); } for (const k of [20, 45]) parts.push([cyl(5, 13, 10), MAIN, x, 37, z + k], [cyl(5.2, 2.5, 10), INK, x, 44, z + k]); block(parts, 1500); }
    { const z = -2110, x = coast(z) - 78, parts = [[kit.lump(13, 1, 0.25, 0.5), 0x9c8f8a, x, 0, z], [kit.lump(7, 1, 0.25, 0.7), 0xb0a29a, x + 9, 0, z + 5]]; for (let i = 0; i < 6; i++) parts.push([new T.CylinderGeometry(3.3 - i * 0.3, 3.6 - i * 0.3, 5, 12), i % 2 ? WHITE : MAIN, x, 8 + i * 5, z]); parts.push([cyl(2.9, 0.6, 12), INK, x, 35.8, z], [cyl(1.5, 3, 10), TRIM, x, 37.6, z], [cone(2.3, 2.6, 10), MAIN, x, 40.4, z]); block(parts, 1400); }
    { const bands = [0xf26d5b, 0xf7a24b, 0xfcd75a, 0x7fcf8a, 0x57b4d9, 0x9a86d3], p = [], col = [], idx = [], c = new T.Color(), N = 48; bands.forEach((h, b) => { c.set(h); for (let i = 0; i <= N; i++) { const a = i / N * Math.PI; for (const r of [330 - b * 9, 330 - b * 9 - 9]) { p.push(Math.cos(a) * r, Math.sin(a) * r, 0); col.push(c.r, c.g, c.b); } if (i) { const j = (b * (N + 1) + i) * 2; idx.push(j - 2, j - 1, j, j, j - 1, j + 1); } } });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); const o = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false, fog: false })); o.position.set(-330, -40, -2750); group.add(o); show(o, 500, 1900); }

    // A passing squall: rain around the camera while you're in it, under a dark cloud
    { const n = 260, p = []; for (let i = 0; i < n; i++) { const x = rnd() * 44, y = rnd() * 30, z = rnd() * 44; p.push(x, y, z, 0, x, y, z, 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p.filter((_, i) => i % 4 < 3), 3)); g.setAttribute('end', new T.Float32BufferAttribute(p.filter((_, i) => i % 4 === 3), 1));
      const strength = { value: 0 }, o = new T.LineSegments(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { clock: art.clock, strength }, vertexShader: 'attribute float end;uniform float clock;void main(){vec3 c=cameraPosition,p=mod(position+vec3(clock*5.,-clock*32.,0.)-c,vec3(44.,30.,44.))-vec3(22.,15.,22.);p+=c+end*vec3(-.22,1.3,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float strength;void main(){gl_FragColor=vec4(.93,.98,1.,.6*strength);}' }));
      o.frustumCulled = false; o.onBeforeRender = (_, __, cam) => { const z = cam.position.z; strength.value = smooth(-1475, -1530, z) * (1 - smooth(-1650, -1700, z)); }; group.add(o);
      const list = []; for (let i = 0; i < 32; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 92, size = 16 + rnd() * 12; list.push({ x: coast(-1600) - 60 + Math.cos(a) * r, y: 62 + rnd() * 8 - r * 0.05, z: -1600 + Math.sin(a) * r * 1.1, size, tall: 0.5, turn: rnd() * 6, color: [0x8c9fb4, 0x7b8fa8, 0xa0b1c2][i % 3] }); }
      for (const c of art.scatter(group, kit.puff, toon({ flatShading: false, shade: 0.5 }), list, 1e5, false)) show(c, -1e9, 1000); }
  };

  addLevel('beach', {
    name: 'Beach', order: 4, blurb: 'Surf, sharks and sunburn. Guard your fries.',
    picture: '<rect width="160" height="90" fill="#74cfdd"/><circle cx="34" cy="26" r="11" fill="#fff5cf"/><rect y="42" width="160" height="48" fill="#27a0be"/><path d="M0 60 Q22 54 44 60 T88 60 L160 46 V90 H0Z" fill="#8ee4d3"/><path d="M28 90 Q70 66 160 56 V90Z" fill="#f8e6c0" stroke="#fffdf4" stroke-width="3"/><g fill="none" stroke="#24405c" stroke-width="1.5"><circle cx="66" cy="30" r="15" stroke="#f0604d" stroke-width="2.5"/><path d="M51 30H81M66 15V45M55 19L77 41M77 19L55 41M58 52L66 30L74 52M44 52H112M50 52V62M66 52V62M82 52V61M98 52V58"/></g><path d="M124 80V60" stroke="#24405c" stroke-width="2"/><path d="M108 64Q124 44 140 64Z" fill="#f0604d" stroke="#24405c" stroke-width="1.5"/><path d="M118 64Q124 46 130 64Z" fill="#fffaf0"/>',
    // Surf guitar, slightly too fast
    music: { bpm: 150, pluck: 'guitar', chords: 'Em Em D D C C B B Em Em G G Am B Em Em', lead: 'e5 - e5 - g5 - e5 - d5 - b4 - d5 - e5 - | e5 - - - b4 - d5 - e5 - - - - - - - | d5 - d5 - f#5 - d5 - a4 - d5 - f#5 - d5 - | a4 - - - d5 - a4 - f#4 - - - - - - - | c5 - c5 - e5 - g5 - e5 - c5 - g4 - c5 - | e5 - - - d5 - c5 - g4 - - - - - - - | b4 - eb5 - f#5 - b5 - a5 - f#5 - eb5 - f#5 - | b4 - - - - - - - - - - - - - - -' },
    fly: 'Fly the beach', ending: 'Down the beach', plants: false, dress, pose: p => p.z < -690,
    paint: (c, x, h, z) => { const d = x - coast(z); if (d > 90) c.lerp(BEACH.lawn, smooth(108, 120, d)); else if (z > -200 && h > 5) c.lerp(BEACH.lawn, 0.22 * smooth(5, 8, h)); },
    colors: {
      ink: 0x24405c, haze: [0xfdeee2, 0xffe6bd], sky: [0xc4ece6, 0x74cfdd, 0x319fd1], cloud: [0xfffdf6, 0xd5e7ee], sun: 0xfff5cf, mist: 1500, shade: [0.5, 0.56, 0.74],
      ridges: [0xc7dfe0, 0xa5cdd2, 0x86b9bd], land: [0xf4dfb4, 0xb9c474, 0xb9c474, 0xf8e6c0, 0xdcc198, 0xd9c3a0], patch: [0.95, 0.94, 0.91],
      water: [0x8ee4d3, 0x27a0be, 0xfffdf4], bark: 0x86634f, trees: [[0x5fae6b], [0x46957a], [0x9dbb58], [0x75a85a]],
      grass: [0xa9bd62, 0xc9d07c], reeds: [0xb5b465, 0xd0c67c], flowers: [0xfffaec, 0xf2b632, 0xe8705a], props: [0xf0604d, 0xfffaf0, 0xd3bd9a, 0xffbf3a], gem: [0xffc21f, 0xf0408c]
    },
    course: () => {
      const fine = []; for (let z = 50; z > -2350; z -= 1) fine.push([bend(z), lineY(z), z]);
      return {
        loop: false, noEngine: [[-440, -660], [-1360, -1440]], bend, fine, height, coast, water: true, start: { x: bend(0), z: 0, ground: true }, finish: -2010, landing: { from: 135, to: 330, top: 2.2 }, firstGem: -82, par: 260,
        gates: [{ type: 'bubbles', name: 'bubbles', z: -265 }, { type: 'pennants', name: 'pennants', z: -462 }, { type: 'pier', name: 'pier', z: -795 }, { type: 'planeBanner', name: 'banner', z: -1135, words: 'MARRY ME, DEBRA?' },
          { type: 'whale', name: 'whale', z: -1722 }, { type: 'planeBanner', name: 'banner2', z: -1930, words: 'SHE SAID NO. FREE CAKE' }],
        rings: [{ z: -205 }, { z: -385 }, { z: -735 }, { z: -855, up: 3 }, { z: -1180 }, { z: -1345 }, { z: -1665 }, { z: -1780, up: 5 }, { z: -1985 }],
        wingRows: [{ z: -165, side: 0 }, { z: -355, side: 6.5 }, { z: -690, side: -7 }, { z: -890, side: 5.5 }, { z: -1175, side: -5.5 }, { z: -1335, side: 6 }, { z: -1480, side: -7 }, { z: -1655, side: 5 }, { z: -1815, side: -6 }],
        obstacles: [
          ...(OBSTACLES.neighbor ? [{ type: 'neighbor', z: -660, who: 'nap', roof: 0x3f8f92 }, { type: 'neighbor', z: -1300, who: 'nap' }] : []),   // someone's quiet afternoon: hop over it
          { type: 'fries', z: -322 }, { type: 'wingtip', z: -385, side: -1 }, { type: 'wingtip', z: -1660, side: 1 },
          { type: 'kite', z: -535, side: 5.5, look: 0 }, { type: 'kite', z: -581, side: -5.5, look: 1 }, { type: 'kite', z: -627, side: 5.5, look: 2 },
          { type: 'thief', z: -665 },
          { type: 'shark', z: -918, side: -6.5 },
          { type: 'jetski', z: -965, side: 5.5, look: 0 }, { type: 'jetski', z: -1010, side: -5.5, look: 1 }, { type: 'jetski', z: -1055, side: 5.5, look: 2 },
          { type: 'floatie', z: -1215, side: 7.5, look: 0 }, { type: 'floatie', z: -1268, side: -7.5, look: 1 }, { type: 'thief', z: -1295 },
          { type: 'loopCoaster', z: -1410, sign: 'Grays Dominion' },   // fly through its loop (obstacles/coaster.js)
          { type: 'parasail', z: -1545, side: 8, look: 0 }, { type: 'parasail', z: -1605, side: -8, look: 1 },
          { type: 'dolphin', z: -1800, side: 5 }, { type: 'dolphin', z: -1826, side: -4 }, { type: 'dolphin', z: -1850, side: 4.5 }, { type: 'thief', z: -1795 },
          { type: 'pilot', z: -218, side: 16, look: 1, dodge: false, says: 'The gulls know my name' }, { type: 'pilot', z: -1865, side: 24, look: 3, dodge: false, says: 'Did she say yes?' }, { type: 'boat', kind: 'fishing', z: -945, side: -17, h: 3.2, r: 2.4, dodge: false },
          { type: 'shout', z: -1135, side: -30, line: 11, says: 'She\'s going to love it!' }, { type: 'shout', z: -1722, side: -9, line: 1.5, says: 'Do you mind?' }, { type: 'shout', z: -1930, side: -30, line: 11, says: 'The cake is good, though' },
          { type: 'racer', z: -200 }, { type: 'flock', z: -620, side: -45, up: 26 }, { type: 'flock', z: -1330, side: -50, up: 24 }, { type: 'surfer', z: -700, side: -36, look: 0 }, { type: 'surfer', z: -1000, side: 18, look: 1 }, { type: 'surfer', z: -1500, side: -22, look: 2 }, { type: 'surfer', z: -1900, side: 22, look: 0 },
          // Rolling along the sand (obstacles/rides.js)
          { type: 'ride', on: 'bike', z: -345, side: -14, go: 6, secs: 6, look: 5, carry: 'surfboard', says: 'ride bike' }, { type: 'ride', on: 'board', z: -470, side: 13, go: 6.5, secs: 5, look: 0, says: 'ride board' }, { type: 'ride', on: 'wheel', z: -478, side: 16, go: 6.5, secs: 5.8, look: 3 }, { type: 'ride', on: 'wheel', z: -1462, side: 13, round: 5, look: 1, says: 'ride wheel' }
        ]
      };
    }
  });
}
