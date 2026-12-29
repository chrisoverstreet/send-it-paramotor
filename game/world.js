// Everything you can see in one level: land, water, plants, obstacles and diamonds, plus the camera. The pilot is in
// pilot.js, the wing in wing.js, and obstacles build themselves in obstacles/. close() it before making the next one.
globalThis.makeWorld = (canvas, level, length) => {
  const L = level.colors, T = THREE, INK = L.ink, [MAIN, WHITE, POST, TRIM] = L.props, INK_CSS = '#' + INK.toString(16).padStart(6, '0');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, 0.3, 4000);
  scene.fog = new T.Fog(L.haze[0]);   // look.js decides how it fades
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const clampUnit = x => Math.max(0, Math.min(1, x));
  const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  const art = makeLook(rnd, L), { clock, sky, ridges, join, lump, toon } = art; scene.add(sky, ridges);
  const mat = (color, o = {}) => toon({ color, flatShading: true, ...o });
  // Low warm sun. Its shadows only cover the ground around the pilot, which is all you see up close.
  const sun = new T.DirectionalLight(0xffffff, Math.PI), SUN_AT = new T.Vector3(-0.66, 0.62, -0.32).normalize(), REACH = 75; scene.add(sun, sun.target);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 420 }); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.35;

  const paint = (w, h, dots) => { const c = document.createElement('canvas'); c.width = w; c.height = h; dots(c.getContext('2d')); const t = new T.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = T.SRGBColorSpace; return t; };
  const [low, mid, top, sand, mud, rock] = L.land.map(c => new T.Color(c)), cc = new T.Color();
  const m = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), puff = new T.IcosahedronGeometry(1, 1), soft = { flatShading: false };

  // A grid laid along the course: rows of z, columns measured from the middle of the river (or from x = 0)
  const sheet = (rows, cols, mid, y) => {
    const p = [], index = [], n = cols.length;
    rows.forEach((z, r) => cols.forEach((o, i) => { const x = mid(z) + o; p.push(x, y(x, z), z); if (r && i) { const k = r * n + i; index.push(k - n - 1, k, k - 1, k - n - 1, k - n, k); } }));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
  };
  const steps = (from, to, by) => Array.from({ length: Math.round(Math.abs(to - from) / by) + 1 }, (_, i) => from + Math.sign(to - from) * by * i);

  // Turns everything built from simple shapes inside a group into a single painted model, so it costs one draw
  const paintjob = toon({ vertexColors: true, flatShading: true }), penned = art.outline(0.0042, { most: 0.3 });
  const bake = group => {
    group.updateMatrixWorld(true); const back = group.matrixWorld.clone().invert(), parts = [], old = [];
    group.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.material.map) old.push(o); });
    for (const o of old) { const g = o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(back, o.matrixWorld)), had = g.attributes.color, flat = g.index ? g.toNonIndexed() : g, src = flat.attributes.color, tint = o.material.color; let i = 0; parts.push([flat, (x, y, z, c) => { src && had ? c.setRGB(src.getX(i), src.getY(i), src.getZ(i)) : c.copy(tint); i++; return c; }]); }
    for (const o of old) { o.removeFromParent(); o.geometry.dispose(); }
    const all = new T.Mesh(join(parts), paintjob); all.castShadow = true; group.add(all, new T.Mesh(all.geometry, penned));
  };
  // What obstacles, gates, levels, the pilot and the wing build with. README.md explains each part.
  const kit = { T, L, art, toon, mat, join, lump, bake, rnd, smooth, puff, steps, INK, INK_CSS, MAIN, WHITE, POST, TRIM };
  const lawn = [], woods = [], simple = [], inkLines = [], extras = [];   // grass and flowers, and trees, with how far away each block still shows
  const inView = (list, near, far, cam) => { for (const o of list) { const b = o.boundingSphere, d = Math.hypot(b.center.x - cam.x, b.center.z - cam.z) - b.radius; o.visible = o.parent.visible && d >= near && d < far; } };
  // Trees, bushes, grass and flowers, kept clear of the low parts of the course
  const plant = (course, group) => {
    const { height } = course, bend = course.bend || (() => 0);
    const clear = course.points.filter(p => p.y < 30), wild = art.trees.map(() => []), short = art.tufts.map(() => []), pick = a => a[Math.floor(rnd() * a.length)];
    // Trees grow in groves with open meadow between, mostly one color per grove
    for (let i = 0; i < (!course.loop ? 2300 : 1300); i++) {
      let x, z, ok;
      if (!course.loop) { z = 350 - rnd() * 3000; const o = 38 + 330 * rnd() ** 1.7; x = bend(z) + (rnd() < 0.5 ? -o : o); ok = height(x, z) > 3; }
      else { const a = rnd() * 6.28, d = 330 + rnd() * 1000; x = Math.cos(a) * d; z = Math.sin(a) * d; ok = !clear.some(p => Math.hypot(p.x - x, p.z - z) < 48); }
      const grove = Math.sin(x * 0.031 + 2) + Math.sin(z * 0.027 + x * 0.008) + 0.6 * Math.sin(z * 0.071 + 1); if (!ok || grove + rnd() * 1.1 < 0.75) continue;
      const y = height(x, z), sort = Math.sin(x * 0.013 + z * 0.011) + (y - 35) * 0.012, kind = rnd() < 0.16 ? 3 : sort > 0.45 ? 1 : rnd() < 0.12 ? 2 : 0, colors = L.trees[kind], n = colors.length;
      const color = kind === 0 && rnd() < 0.07 ? colors[n - 1] : colors[Math.floor((Math.sin(x * 0.019 + z * 0.023) * 0.5 + 0.5 + rnd() * 0.35) * 0.74 * (kind ? n : n - 1)) % (kind ? n : n - 1)];
      wild[kind].push({ x, y: y - 0.25, z, size: (kind === 3 ? 0.9 : 0.8) + rnd() * 0.95, tall: 0.92 + rnd() * 0.28, turn: rnd() * 6.28, color });
    }
    wild.forEach((list, k) => { for (const o of art.scatter(group, art.trees[k][0], art.leafy, list, 170, true)) { woods.push(o); simple.push(art.twin(o, art.trees[k][1], art.leafy)); inkLines.push(art.twin(o, art.trees[k][0], art.leafInk)); } });
    const TUFTS = 4200, meadow = [];
    for (let i = 0; i < TUFTS; i++) {
      const p = course.points[Math.floor(rnd() * course.points.length)], wide = course.water && p.z < (course.waterFrom ?? -440) ? 23 + rnd() ** 1.6 * 55 : 3 + rnd() ** 1.4 * 60, x = p.x + (rnd() < 0.5 ? -wide : wide), z = p.z + (rnd() - 0.5) * 8, y = height(x, z);
      if (y < (course.water ? 1.1 : -1) || p.y - y > 45) continue;
      const reed = course.water && y < 3.2; if (!reed && y < 3.4 && course.water) continue;
      const kind = reed ? (rnd() < 0.55 ? 1 : -1) : Math.sin(x * 0.09) + Math.sin(z * 0.07) + rnd() > 1.6 ? 2 : 0; if (kind < 0) continue;
      short[kind].push({ x, y: y - 0.05, z, size: 0.8 + rnd() * 0.9, turn: rnd() * 6.28, color: pick(art.TUFT_COLORS[kind]) });
    }
    short.forEach((list, k) => meadow.push(...art.scatter(group, art.tufts[k], art.grassy, list, 130, false)));
    for (const o of meadow) lawn.push(o);
  };
  // Evening light: one sheet over the whole picture that multiplies its colors. Only drawn after a cloud.
  const dusk = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, fog: false, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor, uniforms: { tint: { value: new T.Color(1, 1, 1) } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}' })); dusk.frustumCulled = false; dusk.renderOrder = 90; dusk.visible = false; scene.add(dusk);
  const prizes = [];   // the diamonds, which hide on the menu
  const buildStage = course => {
    const { height, surface } = course, group = new T.Group(), bend = course.bend || (() => 0); scene.add(group);
    const half = [0, 6, 12, 16, 19, 22, 25, 28, 32, 40, 52, 68, 90, 120, 160, 210, 280, 380, 520, 720, 1000, 1500];
    const cols = !course.loop ? [...half.slice(1).reverse().map(x => -x), ...half] : steps(-1800, 1800, 30);
    const rows = !course.loop ? [...steps(620, -2500, 10), ...steps(-2560, -4300, 60)] : steps(1800, -1800, 30);
    const land = sheet(rows, cols, bend, height), pos = land.attributes.position, flat = land.attributes.normal, col = [];
    for (let i = 0; i < pos.count; i++) {
      const h = pos.getY(i), steep = 1 - smooth(0.68, 0.86, flat.getY(i)); cc.copy(low).lerp(mid, smooth(5, 70, h)).lerp(top, smooth(110, 200, h)).lerp(rock, steep * 0.8); level.paint?.(cc, pos.getX(i), h, pos.getZ(i), steep);
      if (course.water) cc.lerp(sand, 1 - smooth(1.6, 4.2, h)).lerp(mud, 1 - smooth(-1.2, 0.7, h)); col.push(cc.r, cc.g, cc.b);
    }
    land.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const field = new T.Mesh(land, art.ground); field.receiveShadow = true; group.add(field);
    if (course.water) {
      const river = sheet([...steps(course.waterFrom ?? -440, -2500, 10), ...steps(-2560, -4300, 60)], [-34, -28, -25, -22, -19, -16, -12, -6, 0, 6, 12, 16, 19, 22, 25, 28, 34], bend, () => 0), at = river.attributes.position;
      river.setAttribute('deep', new T.Float32BufferAttribute(Array.from({ length: at.count }, (_, i) => -height(at.getX(i), at.getZ(i))), 1)); group.add(new T.Mesh(river, art.water));
    }

    if (level.plants !== false) plant(course, group);
    // Anything only this level has
    level.dress?.({ ...kit, course, group, height, surface, show: (o, near, far) => { if (!o.boundingSphere) o.boundingSphere = new T.Box3().setFromObject(o).getBoundingSphere(new T.Sphere()); extras.push({ o, near, far }); return o; } });

    if (course.landing) landingField({ ...kit, course, group, height, surface, show: (o, near, far) => { o.boundingSphere = new T.Box3().setFromObject(o).getBoundingSphere(new T.Sphere()); extras.push({ o, near, far }); return o; } });

    // Things to steer around, and things to hop or dive. Each kind knows how to build itself.
    // On a course flown in legs (lengths.js), only what's on the current leg shows, moves or counts. Each thing hangs in a holder
    // of its own, so parts it keeps outside its own group go with it.
    const movers = [], things = [], held = []; let now = 0;
    const holder = leg => { const o = new T.Group(); group.add(o); if (course.legs?.length > 1) held.push({ o, leg: leg || 0 }); return o; }, onLeg = leg => leg == null ? course : { ...course, near: (x, z) => course.near(x, z, leg) };
    for (const o of course.obstacles) {
      const type = OBSTACLES[o.type], at = new T.Group(); at.position.set(o.x, o.base, o.z); holder(o.leg).add(at); o.home = { x: o.x, z: o.z, base: o.base };
      type.build({ ...kit, course: onLeg(o.leg), height, surface }, o, at); if (type.bake !== false) bake(at); if (type.move) movers.push({ o, at, type });
      things.push({ o, at, far: type.far || 520 });
    }
    for (const g of course.gates) {
      const type = GATES[g.type], at = new T.Group(); at.position.set(g.x, 0, g.z); at.rotation.y = -g.heading; holder(g.leg).add(at);
      const box = (w, h, d, color, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), mat(color)); o.position.set(x, y, z); at.add(o); };
      const post = (x, w, topY, color) => { const y = Math.min(0, height(g.x + Math.cos(g.heading) * x, g.z + Math.sin(g.heading) * x)); box(w, topY - y, w, color, x, (topY + y) / 2, 0); };
      type.build({ ...kit, course: onLeg(g.leg), height, surface, box, post }, g, at); if (!type.easy && type.bake !== false) bake(at);
    }

    // The cloud at the end of every leg but the last
    for (const { to } of (course.legs || []).slice(0, -1)) {
      const p = course.points[to], n = 46, bank = new T.InstancedMesh(puff, mat(L.cloud[0], { shade: 0.45, ...soft }), n); bank.frustumCulled = false; bank.position.set(p.x + Math.sin(p.heading) * 9, p.y + 3, p.z - Math.cos(p.heading) * 9); bank.rotation.y = -p.heading;
      for (let i = 0; i < n; i++) { const a = i * 2.4, r = Math.sqrt(i / n), s = 4.5 + rnd() * 3.5; bank.setMatrixAt(i, m.compose(v.set(Math.cos(a) * r * 34, Math.sin(a) * r * 17, rnd() * 8), q, sc.set(s * 1.25, s * 0.9, s))); } holder(p.leg).add(bank);
    }

    // Finish banner across the river
    if (course.finishS) {
      const p = course.points.reduce((a, b) => Math.abs(b.s - course.finishS) < Math.abs(a.s - course.finishS) ? b : a), at = new T.Group(); at.position.set(p.x, course.finishBase || 0, p.z); at.rotation.y = -p.heading; group.add(at);
      const check = paint(256, 32, g => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? INK_CSS : '#fbf0d9'; g.fillRect(i * 8, j * 8, 8, 8); } });
      const flag = new T.Mesh(new T.PlaneGeometry(56, 6), toon({ map: check, side: T.DoubleSide, shade: 0.4 })); flag.position.y = 24; at.add(flag);
      for (const s of [-1, 1]) { const o = new T.Mesh(new T.CylinderGeometry(0.6, 0.8, 32, 8), mat(MAIN)); o.position.set(s * 28.5, 12, 0); at.add(o); }
      bake(at);
    }

    // Cloud rings
    const rings = [];
    for (const { a, x, y, z, s: along, leg, gold, pay, tip } of course.rings) {
      if (gold) {   // a gold ring, tipped the way big ears come down through it (ears.js)
        const r = new T.Group(), material = mat(L.gem[0], { shade: 0.35, transparent: true }), hoop = new T.TorusGeometry(5.6, 0.55, 8, 30); r.position.set(x, y, z); r.rotation.set(Math.atan(tip || 0), -a, 0, 'YXZ');
        r.add(new T.Mesh(hoop, material), new T.Mesh(hoop, art.outline(0.005, { most: 0.25 }))); holder(leg).add(r); rings.push({ group: r, material, x, y, z, a, s: along, leg: leg || 0, pop: 0, got: false, gold, pay, tip }); continue;
      }
      const r = new T.Group(), material = mat(L.cloud[0], { shade: 0.45, transparent: true, ...soft }); r.position.set(x, y, z); r.rotation.y = -a;
      const puffs = new T.InstancedMesh(puff, material, 26);
      for (let k = 0; k < 26; k++) { const b = k / 26 * 6.283, s = 1.1 + rnd() * 0.9; puffs.setMatrixAt(k, m.compose(v.set(Math.cos(b) * 9, Math.sin(b) * 9, (rnd() - 0.5) * 1.4), q, sc.set(s, s, s))); }
      r.add(puffs); holder(leg).add(r); rings.push({ group: r, material, x, y, z, a, s: along, leg: leg || 0, pop: 0, got: false });
    }

    // Diamonds: yellow for the pilot, pink for the wing. take(i) makes one pop and vanish; on a lap they come back
    // once the pilot is far around it.
    const makeGems = (list, color, size) => {
      const n = list.length, pop = new Float32Array(n).fill(-1), mesh = new T.InstancedMesh(join([[new T.OctahedronGeometry(size), 0xffffff]]), art.jewel(color), n), edge = art.twin(group.add(mesh) && mesh, mesh.geometry, art.outline(0.0055, { spin: true, most: 0.22, clear: true })); mesh.frustumCulled = edge.frustumCulled = false; prizes.push(mesh, edge);
      const put = i => { const p = list[i], k = pop[i], grow = !course.loop && p.leg !== now ? 0 : k < 0 ? 1 : k > 0.25 ? 0 : 1 + k * 6; mesh.setMatrixAt(i, m.compose(v.set(p.x, p.y + Math.max(0, k) * 6, p.z), q, sc.set(grow, grow * 1.35, grow))); mesh.instanceMatrix.needsUpdate = true; };
      const reset = () => { pop.fill(-1); list.forEach((_, i) => put(i)); }; reset();
      return {
        reset, redo: () => list.forEach((_, i) => put(i)), take: i => { if (pop[i] >= 0) return false; pop[i] = 0; const d = list[i]; sparkle(d.x, d.y, d.z, color); polish.pop(d.x, d.y, d.z, color, color === L.gem[1] ? 2.2 : 1.7); return true; },
        animate: (dt, s) => { for (let i = 0; i < n; i++) if (pop[i] >= 0) { const behind = (s - list[i].s + course.length) % course.length / course.length; if (pop[i] <= 0.25) { pop[i] += dt; put(i); } else if (course.loop && behind > 0.4 && behind < 0.8) { pop[i] = -1; put(i); } } }
      };
    };
    const gems = makeGems(course.gems, L.gem[0], 0.75), wingGems = makeGems(course.wingGems, L.gem[1], 1);
    // Obstacles that move do it by the flight's own clock, so they're in the same place on every run
    const move = time => { for (const { o, at, type } of movers) { if (time && (o.leg || 0) !== now) continue; type.move(o, time, at); at.position.set(o.x, o.base, o.z); } };
    const LIGHT = { short: [[1, 1, 1], [1, 0.95, 0.87]], long: [[1, 1, 1], [1, 0.92, 0.8], [1, 0.84, 0.8]] };   // later in the day after each cloud
    const leg = n => { if (n === now) return; now = n; for (const h of held) h.o.visible = h.leg === n; gems.redo(); wingGems.redo(); const tint = LIGHT[course.trip.startsWith('daily') ? 'long' : course.trip]?.[n]; dusk.visible = n > 0 && !!tint; if (tint) dusk.material.uniforms.tint.value.setRGB(...tint); };
    for (const h of held) h.o.visible = h.leg === 0;
    const reset = () => { Comic.clear(); leg(0); gems.reset(); wingGems.reset(); for (const o of course.obstacles) { o.gone = false; Object.assign(o, o.home); } move(0); for (const r of rings) { r.pop = 0; r.got = false; } };
    const animate = (dt, s) => { gems.animate(dt, s); wingGems.animate(dt, s); };

    // Landing bullseye
    const { target } = course;
    if (target) [[target.r, WHITE], [target.r - 4, L.land[1]], [27, MAIN], [18, WHITE], [9, MAIN]].forEach(([r, color], i) => {
      const o = new T.Mesh(new T.CircleGeometry(r, 40).rotateX(-Math.PI / 2), toon({ color, polygonOffset: true, polygonOffsetFactor: -2 - i * 2, polygonOffsetUnits: -2 - i * 2 }));
      o.position.set(target.x, surface(target.x, target.z) + 0.03 + i * 0.02, target.z); group.add(o);
    });
    return { course, group, things, leg, move, rings, take: gems.take, takeWing: wingGems.take, reset, animate };
  };
  let unready = true, crashing = false;
  // Draw everything once up front, seen or not, so nothing stutters the first time it comes into view
  const warmUp = () => { const held = []; scene.traverse(o => { if (o.frustumCulled) { held.push(o); o.frustumCulled = false; } }); for (const o of [...lawn, ...woods, ...simple, ...inkLines, ...extras.map(e => e.o)]) o.visible = true; renderer.render(scene, camera); for (const o of held) o.frustumCulled = true; unready = false; };
  let tick = 0;

  // Water spray and diamond sparkles
  const DROPS = 180, drops = Array.from({ length: DROPS }, () => ({ life: 0 })), spray = new T.InstancedMesh(new T.IcosahedronGeometry(0.16, 0), new T.MeshBasicMaterial(), DROPS), white = new T.Color(L.water[2]); let nextDrop = 0;
  spray.frustumCulled = false; scene.add(spray); for (let i = 0; i < DROPS; i++) spray.setColorAt(i, white);
  const throwDrop = (color, o) => { const i = nextDrop++ % DROPS; Object.assign(drops[i], { life: 1, fall: 9.8, ...o }); spray.setColorAt(i, color); spray.instanceColor.needsUpdate = true; };
  const any = k => (Math.random() - 0.5) * k;
  const splash = (x, z, n, up, vx = 0, vz = 0) => { for (let i = 0; i < n; i++) throwDrop(white, { x: x + any(0.7), y: 0.1, z: z + any(0.7), vx: vx + any(up), vy: up * (0.4 + Math.random() * 0.6), vz: vz + any(up) }); ripple(x, z); };
  const sparkle = (x, y, z, color) => { const c = new T.Color(color).lerp(white, 0.35); for (let i = 0; i < 9; i++) throwDrop(c, { x, y, z, vx: any(9), vy: any(9) + 1, vz: any(9) - 3, fall: 3 }); };
  // Rings of foam left behind on the water
  const RIPPLES = 50, rippleList = Array.from({ length: RIPPLES }, () => ({ life: 0, x: 0, z: 0 })), foamRing = new T.InstancedMesh(new T.RingGeometry(0.62, 1, 14).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: L.water[2], transparent: true, opacity: 0.55, depthWrite: false }), RIPPLES); let nextRipple = 0;
  foamRing.frustumCulled = false; scene.add(foamRing);
  const ripple = (x, z) => { const last = rippleList[(nextRipple + RIPPLES - 1) % RIPPLES]; if (last.life > 0 && Math.hypot(last.x - x, last.z - z) < 1.1) return; Object.assign(rippleList[nextRipple++ % RIPPLES], { life: 1, x, z }); };
  const moveSpray = dt => {
    spray.visible = drops.some(d => d.life > 0); if (spray.visible) drops.forEach((d, i) => { if (d.life > 0) { d.life -= dt * 1.3; d.vy -= d.fall * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < 0) d.life = 0; } const k = d.life > 0 ? 0.3 + d.life : 0; spray.setMatrixAt(i, m.compose(v.set(d.x || 0, d.y || 0, d.z || 0), q, sc.set(k, k, k))); });
    spray.instanceMatrix.needsUpdate = true; foamRing.visible = rippleList.some(d => d.life > 0); if (!foamRing.visible) return;
    rippleList.forEach((d, i) => { d.life = Math.max(0, d.life - dt * 0.55); const k = d.life > 0 ? 0.35 + (1 - d.life) * 2.2 : 0; foamRing.setMatrixAt(i, m.compose(v.set(d.x, 0.06 + 0.02 * d.life, d.z), q, sc.set(k * Math.min(1, d.life * 4), 1, k * Math.min(1, d.life * 4)))); }); foamRing.instanceMatrix.needsUpdate = true;
  };

  const P = makePilot(kit), { rig, pilot } = P, sail = makeWing(kit, rig, P.RISER), { setWing, shapeWing, wingPicture, tilt: tiltWing } = sail; scene.add(rig);   // P's other parts change with the pilot and motor, so read them from P

  // Comic lettering, and the slapstick after a crash
  Comic.attach({ T, scene, INK_CSS, pilot: () => rig.position });
  const effects = makeEffects(kit, scene, sail), tumble = makeTumble(kit, P, a => tiltWing(a), { splash, sparkle, effects, sail }); scene.add(tumble.stars, tumble.reserve);

  const stage = buildStage(COURSES[level.id](length));
  // The three ridges on the horizon, drawn as one now that the level has had its say about them
  { const p = [], c = [], i = []; for (const o of [...ridges.children]) { const g = o.geometry, n = p.length / 3; p.push(...g.attributes.position.array); c.push(...g.attributes.color.array); i.push(...Array.from(g.index.array, k => k + n)); if (o !== ridges.children[0]) { o.removeFromParent(); g.dispose(); } }
    const g = ridges.children[0].geometry; g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(i); }
  const polish = Polish.make({ T, L, art, scene, camera, sail, id: level.id, surface: stage.course.surface, fling: throwDrop });   // polish.js: the opening shot, ribbons, speed lines and the rest

  const shadow = new T.Mesh(new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x1f3a2a, transparent: true, opacity: 0.4, depthWrite: false })); scene.add(shadow);

  // Foot dragging: one leg swings out to the side, clear of the motor, and plants its boot on the water with spray coming off it.
  // The leg grows a bit to get there, so it reads from the flying camera. The lower side's foot goes in, and stays the one until it's out.
  const HEEL = 0.5, KNEE = 0.3, foot = { out: 0, side: 1, owed: 0, at: new T.Vector3() }, aim = new T.Vector3(), legX = new T.Vector3(), legY = new T.Vector3(), legZ = new T.Vector3(), legTurn = new T.Matrix4(), legTo = new T.Quaternion(), bend = new T.Quaternion(), tip = new T.Euler();
  const LEG = Math.hypot(0.42 + HEEL * Math.cos(KNEE), HEEL * Math.sin(KNEE)); bend.setFromAxisAngle(legX.set(1, 0, 0), Math.atan2(HEEL * Math.sin(KNEE), 0.42 + HEEL * Math.cos(KNEE)));
  const footOut = (s, me, course, gy, dt, snap) => {
    const gap = me.y - gy - Flight.FEET, near = !s.ground && !s.crashed && !view && course.wet(me.x, me.z) && Math.abs(s.bank) < 0.65 && gap < (foot.out ? 1.1 : 0.85);
    if (near && !foot.out) foot.side = s.bank < -0.06 ? 0 : 1;
    foot.out = s.crashed || s.ground || view ? 0 : snap ? +near : clampUnit(foot.out + (near ? 5 : -4) * dt);
    const k = foot.out * foot.out * (3 - 2 * foot.out); if (k) rig.position.y -= Math.max(0, Math.min(0.4, gap - 0.1)) * k;   // sink a little into the stretch
    P.legs.forEach((l, i) => {
      l.scale.setScalar(1); if (!k) return;
      if (i !== foot.side) { l.rotation.x += (1.25 - l.rotation.x) * k; l.shin.rotation.x += (-1.0 - l.shin.rotation.x) * k; return; }   // the other one stays dry
      const d = i ? 1 : -1, c = Math.cos(s.heading), n = Math.sin(s.heading), bob = Math.sin(s.time * 31) * 0.025, side = 1.15 * d, ahead = 0.35;
      foot.at.set(me.x + side * c + ahead * n, gy + 0.03 + bob, me.z + side * n - ahead * c); pilot.updateWorldMatrix(true, false); pilot.worldToLocal(aim.copy(foot.at)).sub(l.position);
      const long = aim.length(); legY.copy(aim).divideScalar(-long); legX.crossVectors(legY, legZ.set(0, 0, 1)).normalize(); legZ.crossVectors(legX, legY); legTo.setFromRotationMatrix(legTurn.makeBasis(legX, legY, legZ)).multiply(bend);
      l.quaternion.slerp(legTo, k); l.shin.rotation.x += (-KNEE - l.shin.rotation.x) * k; l.scale.setScalar(1 + (Math.max(1, Math.min(1.9, long / LEG)) - 1) * k);
    });
    if (!P.wader) P.wade(); P.wader.visible = k > 0.15;
    if (k) {   // the boot rides flat on the water, toes up a little, wherever the leg ends
      const l = P.legs[foot.side]; l.updateMatrix(); P.wader.position.set(0, -0.42 - HEEL * Math.cos(l.shin.rotation.x), -HEEL * Math.sin(l.shin.rotation.x)).applyMatrix4(l.matrix);
      P.wader.quaternion.setFromEuler(tip.set(0.3 - pilot.rotation.x, foot.side ? -0.12 : 0.12, (s.bank - pilot.rotation.z) * 0.8)); P.wader.scale.setScalar(0.6 + 0.4 * k);
    }
    if (k < 0.8 || gap > 0.8) { foot.owed = 0; return; }
    // Spray: a sheet thrown out to the side and a little tail behind, both kept off the boot itself
    const c = Math.cos(s.heading), n = Math.sin(s.heading), d = foot.side ? 1 : -1, fast = Math.min(1.3, s.speed / 11);
    for (foot.owed = Math.min(0.1, foot.owed + dt); foot.owed > 0.013; foot.owed -= 0.013) {
      const tail = Math.random() < 0.1, off = tail ? any(0.3) : d * (0.5 + Math.random() * 0.25), wide = tail ? any(1.2) : d * (2.6 + Math.random() * 3.6), go = s.speed * (tail ? 0.35 : 0.62), up = (tail ? 1.2 + Math.random() * 1.2 : 2 + Math.random() * 2.6) * fast;
      throwDrop(white, { x: foot.at.x + off * c - 0.25 * n, y: 0.08 + gy, z: foot.at.z + off * n + 0.25 * c, vx: wide * c + go * n, vy: up, vz: wide * n - go * c });
    }
    ripple(foot.at.x, foot.at.z);
  };

  const eye = new T.Vector3(), look = new T.Vector3(), want = new T.Vector3(); let nigh = 0, guest = 0, camHead = 0, camRoll = 0, seat = 1, lean = 0, close = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Close-up cameras for the menu: [turn around the pilot (0 is face on), how far, height, what height to look at, lens].
  // The pilot sits in the free half of the screen: the left when it's wide, the top when it's tall.
  const VIEWS = { hero: [0.5, 5.4, 0.15, 1.05, 50], face: [0.3, 2.5, 0.95, 0.72, 44], wing: [2.72, 15, 5.2, 3.6, 50], motor: [2.5, 3.7, 1.1, 0.5, 46] };
  let view = null, cam = null;
  const portrait = (s, dt, snap) => {
    const to = VIEWS[view]; cam = !cam || snap ? polish.arrive([...to]) : cam.map((x, i) => x + (to[i] - x) * (calm ? 1 : 1 - Math.exp(-(cam[1] > 8 && view !== 'wing' ? 2.6 : 5) * dt)));
    const wide = innerWidth > innerHeight, a = s.heading + cam[0] + (calm ? 0 : Math.sin(s.time * 0.3) * 0.08), far = cam[1] * (wide ? 1 : 1.75), at = rig.position;
    camera.position.set(at.x + Math.sin(a) * far, at.y + cam[2], at.z - Math.cos(a) * far); look.set(at.x, at.y + cam[3], at.z); camera.up.set(0, 1, 0); camera.lookAt(look);
    if (camera.fov !== cam[4]) { camera.fov = cam[4]; camera.updateProjectionMatrix(); }
  };
  const setView = v => { const same = !v === !view; view = v; if (same) return; cam = null; for (const o of prizes) o.visible = !v; if (!v) camera.clearViewOffset(); resize(); };
  const draw = (s, dt, snap) => {
    const { legs, prop, disc } = P;
    const { course, rings } = stage, { surface } = course;
    const over = s.crashed ? 1.35 : 0;
    const me = Flight.pilot(s); rig.position.set(me.x, me.y, me.z); rig.rotation.set(0, -s.heading, -s.bank);
    // Lean into the lines to bring the wing up, then stand tall against the motor's push. After liftoff keep running,
    // hang your legs, and slide back into the seat once there's some height.
    const high = me.y - surface(me.x, me.z); if (s.ground) seat = 0; else if (snap) seat = 1; else if (seat || high > 9) seat = Math.min(1, seat + dt * 1.1);
    const stance = s.ground ? (s.up ? (s.throttle > 0.3 ? 0.14 : 0) : s.speed > 0.3 ? -0.32 : 0) : seat * 0.12; lean += (stance - lean) * (snap ? 1 : Math.min(1, dt * 5));
    pilot.rotation.set(s.pitch * 1.2 * (s.ground ? 0.3 : 1) - over + lean, 0, -s.swing * 1.3 - s.shift * 0.3);
    const limp = s.ground ? clampUnit(1 - s.rise) : 0;   // cloth hangs loose until it's overhead
    shapeWing(limp ? { ...s, foldL: limp * 0.35, foldR: limp * 0.35 } : s);
    const shake = s.stalled ? 0.5 : s.shudder || 0, shiver = Math.sin(s.time * 47) * 0.07 * shake;   // a wing about to stall shudders, and a stalled one hangs back behind the pilot
    if (!s.crashed) pilot.rotation.x += shiver * 0.8;
    tiltWing(s.crashed ? -1.1 : s.ground && s.rise !== 1 ? (1 - s.rise) * 1.5 : Math.max(-0.5, Math.min(s.stalled ? 0.7 : 0.6, -s.climbAngle * 0.3 + s.pop * 0.35 + (s.stalled ? 0.5 : 0))) + shiver);
    const spin = s.throttle > 0.02 && !s.crashed; if (spin) prop.rotation.z -= (6 + s.throttle * 40) * dt; disc.visible = spin; disc.material.opacity = 0.1 + s.throttle * 0.15;
    const run = s.ground && s.speed > 0.4, gy = surface(me.x, me.z), up = me.y - gy, reach = course.wet(me.x, me.z) && !s.crashed ? 1 - smooth(1.4, 4, up) : 0;   // feet out for the water
    const stride = s.time * (5 + s.speed);
    legs.forEach((l, i) => {
      const step = Math.sin(stride + i * Math.PI);
      l.rotation.x = run ? 0.15 + step * (s.hover > 0.15 ? 0.45 : 0.7) : s.ground ? 0 : 0.12 + 0.95 * seat + Math.sin(s.time * 1.7 + i * 2) * 0.06 * (1 - reach) - s.pitch * 0.4 + reach * 0.1 + s.bar * 0.2;
      l.shin.rotation.x = run ? -0.35 - 0.75 * Math.max(0, Math.cos(stride + i * Math.PI)) : s.ground ? 0 : (-0.1 - 0.75 * seat) * (1 - reach) * (1 - s.bar) - 0.12 * reach;
    });
    footOut(s, me, course, gy, dt, snap);
    P.reach(0, s.left, !s.crashed); P.reach(1, s.right, !s.crashed);
    art.pilotAt.value.set(rig.position.x, rig.position.y - 0.3, rig.position.z);   // diamonds in front of the pilot let them show through
    if (!view) for (const o of prizes) o.visible = !s.crashed;   // nothing in the way of a good crash
    if (s.crashed) tumble.run(s, Polish.warp(dt, !crashing), me, course, course.obstacles.find(o => o.type === s.why && Math.hypot(o.x - me.x, o.z - me.z) < 14)); else tumble.clear(); crashing = s.crashed;
    const sx = rig.position.x, sz = rig.position.z, low = surface(sx, sz), size = 1.4 + Math.min(rig.position.y - low, 60) * 0.045; shadow.position.set(sx, low + 0.12, sz); shadow.scale.set(size * 2.2, 1, size); shadow.rotation.y = -s.heading; shadow.material.opacity = 0.34 / (1 + up * 0.02);
    for (const r of rings) { r.pop = Math.max(0, r.pop - dt * 1.2); r.group.scale.setScalar(1 + r.pop * 0.5); r.material.opacity = 1 - r.pop * 0.6; if (r.gold) r.group.visible = (!r.got || r.pop > 0) && Math.abs(r.z - me.z) < 420; }
    if (view || polish.facing) P.idle(s.time, dt); else if (P.eyes.visible) P.still();
    if (!view) globalThis.Selfie?.pose(s, P);   // selfie.js: one hand holds out a phone
    const e = snap ? 1 : 1 - Math.exp(-3.4 * dt); camHead += (s.heading - camHead) * e;
    // After a crash, move in and watch
    const f = tumble.moved, fx = s.x + f.x, fy = s.y + f.y, fz = s.z + f.z; close += ((s.crashed ? tumble.close : 0) - close) * (snap ? 1 : 1 - Math.exp(-3 * dt)); if (snap) close = 0;
    nigh += (foot.out - nigh) * (snap ? 1 : 1 - Math.exp(-1.8 * dt));   // step in for a good look at the foot on the water
    const visit = OBSTACLES.wingtip?.here || 0; guest += ((s.crashed ? 0 : visit) - guest) * (snap ? 1 : 1 - Math.exp(-2.2 * dt)); const room = Math.abs(guest) * (camera.aspect < 1 ? 1 : 0.35), aside = guest * (camera.aspect < 1 ? 5 : 1.5);   // step back and over when someone flies beside you
    const back = 16 - close * 8.5 + room * 10 - nigh * 3, upBy = 3.5 - Math.max(-0.5, Math.min(0.35, s.path)) * 9;
    want.set(fx - Math.sin(camHead) * back, fy + upBy, fz + Math.cos(camHead) * back); want.y = Math.max(want.y, surface(want.x, want.z) + 1.3);
    if (snap) eye.copy(want); else { eye.x = want.x; eye.z = want.z; eye.y += (want.y - eye.y) * (1 - Math.exp(-7 * dt)); }
    camera.position.copy(eye); look.set(fx + Math.sin(camHead) * 5 * (1 - close) + Math.cos(camHead) * aside, fy + 3.7 - close * 3 + s.path * 4 * (1 - close), fz - Math.cos(camHead) * 5 * (1 - close) + Math.sin(camHead) * aside); camera.position.x += Math.cos(camHead) * aside; camera.position.z += Math.sin(camHead) * aside; camera.up.set(0, 1, 0); camera.lookAt(look);
    camRoll += ((calm ? 0 : -Math.sin(s.bank) * 0.25) - camRoll) * e; camera.rotateZ(camRoll);
    if (view) portrait(s, dt, snap);
    polish.run(s, me, rig, look, dt, snap, view, lens);
    globalThis.Clips?.aim(camera, rig.position);   // a replay has its own cameras
    if (unready) warmUp();
    if (snap || tick++ % 12 === 0) { const c = camera.position; inView(lawn, -1e9, grassOn ? 150 : -1e9, c); inView(woods, -1e9, 70, c); inView(simple, 70, 1300, c); inView(inkLines, -1e9, 70, c); for (const { o, near, far } of extras) inView([o], near, far, c); for (const { o, at, far } of stage.things) at.visible = Math.hypot(o.x - c.x, o.z - c.z) < far; }
    sky.position.copy(camera.position); ridges.position.set(camera.position.x, 0, camera.position.z); clock.value += dt; moveSpray(dt); effects.run(s, me, dt, camera); Comic.animate(dt, camera);
    // Shadows follow the pilot in small steps, so their edges don't crawl
    const snapTo = v => Math.round(v / 2) * 2; sun.target.position.set(snapTo(s.x + Math.sin(camHead) * 38), snapTo(s.y), snapTo(s.z - Math.cos(camHead) * 38)); sun.position.copy(sun.target.position).addScaledVector(SUN_AT, 200);
    if (!view) globalThis.Selfie?.shoot(s, { renderer, scene, camera }, P, [...prizes, spray]);
    renderer.render(scene, camera);
  };
  // Quality steps, best first: [most pixels per point, shadows, grass]. The game moves down them if frames come too slowly.
  const STEPS = [[2, 1, 1], [1.65, 1, 1], [1.35, 1, 1], [1.35, 0, 1], [1.2, 0, 0], [1, 0, 0]]; let ratio, lens = 60, grassOn = true;
  const resize = () => { const w = innerWidth, h = innerHeight; const px = Math.min(devicePixelRatio || 1, ratio); renderer.setPixelRatio(px); art.dot.value = 4.6 * px; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = lens = w > h ? 60 : 78; if (view) w > h ? camera.setViewOffset(w, h, w * 0.27, 0, w, h) : camera.setViewOffset(w, h, 0, h * 0.24, w, h); camera.updateProjectionMatrix(); };
  const quality = n => { const [r, shadows, grass] = STEPS[n]; ratio = r; sun.castShadow = !!shadows; grassOn = !!grass; resize(); };
  quality(0);
  addEventListener('resize', resize);
  return { renderer, scene, camera, kit, flyers: makeFlyers(kit, scene, camera), draw, setWing, pilot: P, get view() { return view; }, set view(v) { setView(v); }, splash, sparkle, effects, quality, LEVELS: STEPS, wingPicture, stage, close: () => { removeEventListener('resize', resize); renderer.dispose(); renderer.forceContextLoss(); } };
};
