// Everything that makes a flight feel good but changes nothing about it: the opening shot and title card, speed lines, wingtip ribbons,
// the pop of a diamond, confetti, the jolt of a crash, the turn to face the pilot after a landing, and what drifts in the air.
// It only listens to News and moves the camera after world.js has placed it. No rules, no scores, no handling here.
// Drawing cost: the specks in the air are one draw, and ribbons, speed lines and pops are one each, only while they show.
globalThis.Polish = (() => {
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); }, toward = (x, t, k) => x + (t - x) * Math.min(1, k);
  const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches, $ = id => document.getElementById(id);
  // What the News said since the last picture. world.js calls run() on every picture and that's where it all happens.
  let kick = 0, jolt = 0, impact = 0, streak = 0, landed = -1, opening = null, party = 0, shots = 0, snapped = false, booted = false, home = false, tears = 0;

  // The opening shot: [turn around the pilot, 0 is face on; how far; how high; what height to look at; lens]. It starts close to the
  // pilot's face with the wing coming up behind, and swings round to the usual place before anything has to be done.
  const OPENINGS = [[0.55, 5.6, 0.7, 2.1, 56], [-0.8, 6.6, -0.35, 2.9, 60], [0.95, 5, 1.5, 1.7, 52]], SWING = [0.1, 2.35];   // seconds after the pilot starts walking, so a start that's held for friends just waits
  const FACING = [0.5, 5.8, 0.8, 1.55, 54], TURN = 1.9;   // after a landing
  // What floats about on each level: [how many, size in meters, how it moves, colors]. Levels with their own weather are left out.
  const AIR = { river: [64, 0.075, 'fluff', [0xffffff, 0xfffaec, 0xf6e7a8]], practice: [64, 0.075, 'fluff', [0xffffff, 0xfffaec, 0xf6e7a8]], farm: [64, 0.07, 'fluff', [0xf7dc86, 0xfff1c0, 0xe8b84e]], canyon: [56, 0.06, 'fluff', [0xffd9a8, 0xffc08a, 0xfff0d8]], towers: [60, 0.13, 'petal', [0xf7b3c4, 0xfbd5dc, 0xffffff]], flyin: [60, 0.1, 'glow', [0xffe27a, 0xffc24a, 0xfff3b8]] };
  // Ribbon colors: plain in turns and on the speed bar, then by how many diamonds in a row
  const RIBBONS = [[0, [0xffffff]], [10, [0xf2b632]], [25, [0xf0508a]], [50, [0xe8604a, 0xf2b632, 0x8cc25a, 0x3a9bb0, 0x8a6fc0]]], tier = () => RIBBONS.filter(([n]) => streak >= n).length - 1;
  const heat = () => { const h = $('hud'); if (h) h.dataset.heat = tier(); };

  // The title card, and an inked page that slides away from one screen to the next
  const card = o => {
    const c = $('card'); if (!c) return; const level = LEVELS[o.level], daily = !!o.daily, length = { short: ' · Short', long: ' · Cross-country' }[o.length] || '';
    c.innerHTML = '<span></span><b></b>'; c.firstChild.textContent = daily ? 'Daily flight' : level.free ? 'No pressure' : `Level ${level.order}${length}${globalThis.Conditions?.label ? ' · ' + Conditions.label : ''}`; c.lastChild.textContent = level.name; c.hidden = false; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); $('hud').classList.add('titled');
  };
  const hideCard = () => { const c = $('card'); if (c && !c.hidden) { c.hidden = true; $('hud').classList.remove('titled'); } };
  let wiping = false; const unwipe = () => { wiping = false; const w = $('wipe'); if (w) w.className = ''; };
  const wipe = () => { const w = $('wipe'); if (!w || calm) return; wiping = true; w.className = 'shut'; setTimeout(() => { if (wiping) w.className = 'open'; }, 50); };

  if (globalThis.News) {
    News.on('start', o => { kick = jolt = impact = streak = party = tears = 0; landed = -1; snapped = false; heat(); const ground = COURSES[o.level](o.length === 'short' || o.length === 'long' ? o.length : o.length || 'classic').start.ground; opening = o.restarted || !ground || calm ? null : OPENINGS[shots++ % OPENINGS.length]; hideCard(); if (!o.restarted && ground && (globalThis.Live?.state || 'off') === 'off') card(o); wipe(); });
    News.on('menu', () => { opening = null; landed = -1; hideCard(); if (home) wipe(); home = true; });
    News.on('gem', o => { streak = o.streak || 0; heat(); });
    News.on('streak', () => { tears = 14; kick = Math.max(kick, 0.35); });
    News.on('streak lost', () => { streak = 0; heat(); });
    News.on('ring', () => { kick = 1; });
    News.on('clear', () => { kick = Math.max(kick, 0.55); });
    News.on('trick', o => { kick = 1; tears = o.name === 'Barrel roll' ? 26 : 10; });
    News.on('closecall', () => { jolt = Math.max(jolt, 0.16); kick = Math.max(kick, 0.4); });
    News.on('flight', o => { if (o.event === 'takeoff') kick = Math.max(kick, 0.6); if (o.event === 'collapse' || o.event === 'stall') jolt = Math.max(jolt, 0.3); });
    News.on('crash', () => { jolt = 0.9; impact = 1; streak = 0; heat(); hideCard(); });
    News.on('finish', () => { party = 3; kick = 1; });
    News.on('landing', o => { if (o.how === 'crash') return; landed = 0; snapped = false; jolt = o.how === 'thump' ? 0.35 : 0; if (o.how === 'butter') party = Math.max(party, 1.6); });
    News.on('drawn', () => { if (landed > TURN && !snapped) { snapped = true; globalThis.Share?.snap?.(); } });   // the share picture shows the pilot's face
  }

  // One per world: the things it draws. fling(color, { x, y, z, vx, vy, vz, fall }) throws one of world.js's bits of spray.
  const make = ({ T, L, art, scene, camera, sail, id, surface, fling }) => {
    const v = new T.Vector3(), w = new T.Vector3(), side = new T.Vector3(), m = new T.Matrix4(), sc = new T.Vector3(), c = new T.Color(), any = k => (Math.random() - 0.5) * k, INK = new T.Color(L.ink), vec = h => { const k = new T.Color(h); return `vec3(${k.r.toFixed(3)},${k.g.toFixed(3)},${k.b.toFixed(3)})`; };
    const add = (o, order = 0) => { o.frustumCulled = false; o.renderOrder = order; scene.add(o); return o; };

    // Specks in the air. They live in a box around the camera and wrap from one side to the other, all on the graphics chip.
    if (AIR[id]) {
      const [n, size, how, colors] = AIR[id], p = [], luck = [], index = []; let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < n; i++) { const l = [rnd(), rnd(), rnd()]; for (const [x, y] of [[-1, 0], [0, -0.7], [1, 0], [0, 0.7]]) { p.push(x, y, 0); luck.push(...l); } const k = i * 4; index.push(k, k + 1, k + 2, k, k + 2, k + 3); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('luck', new T.Float32BufferAttribute(luck, 3)); g.setIndex(index);
      const drift = { fluff: 'vec3(clock*.9+sin(clock*.6+luck.x*40.)*.8,sin(clock*.5+luck.y*30.)*.9,clock*.3)', petal: 'vec3(clock*1.1+sin(clock+luck.x*40.)*.7,-clock*.8,sin(clock*.8+luck.z*30.)*.7)', glow: 'vec3(sin(clock*.5+luck.x*40.)*2.,sin(clock*.7+luck.y*30.)*1.2,cos(clock*.4+luck.z*30.)*2.)' }[how];
      add(new T.Mesh(g, new T.ShaderMaterial({
        uniforms: { clock: art.clock }, side: T.DoubleSide,
        vertexShader: `attribute vec3 luck;uniform float clock;varying vec3 tint;void main(){vec3 room=vec3(44.,24.,44.),at=mod(luck*room+${drift}-cameraPosition,room)-room*.5;
          vec4 p=viewMatrix*vec4(at+cameraPosition,1.);float far=-p.z,size=${size.toFixed(3)}*(.6+luck.y*.8)*smoothstep(1.5,4.,far)*smoothstep(22.,15.,far)${how === 'glow' ? '*(.35+.65*smoothstep(-.3,.6,sin(clock*2.3+luck.z*60.)))' : ''};
          float a=clock*(luck.x-.5)*${how === 'petal' ? '5.' : '2.'}+luck.z*6.28;vec2 q=vec2(position.x,position.y${how === 'petal' ? '*(.3+.7*abs(sin(clock*2.+luck.x*20.)))' : ''});p.xy+=mat2(cos(a),-sin(a),sin(a),cos(a))*q*size;
          tint=luck.x<.45?${vec(colors[0])}:luck.x<.8?${vec(colors[1])}:${vec(colors[2])};gl_Position=projectionMatrix*p;}`,
        fragmentShader: 'varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}'
      })));
    }

    // Two ribbons, one from each wingtip, always turned to the camera, with an ink edge. Each point keeps the strength and color it was made with.
    const N = 34, LAST = 1.05, EVERY = 0.034, trail = [0, 1].map(() => []), rib = new T.BufferGeometry(), pos = new Float32Array(N * 4 * 3), tint = new Float32Array(N * 4 * 3), edge = new Float32Array(N * 4), across = [];
    for (let t = 0; t < 2; t++) for (let i = 0; i < N; i++) { const k = (t * N + i) * 2; edge[k] = -1; edge[k + 1] = 1; if (i) across.push(k - 2, k - 1, k, k - 1, k + 1, k); }
    for (const [name, a, n] of [['position', pos, 3], ['color', tint, 3], ['edge', edge, 1]]) rib.setAttribute(name, new T.BufferAttribute(a, n)); rib.setIndex(across);
    const ribbons = add(new T.Mesh(rib, new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'attribute vec3 color;attribute float edge;varying vec3 tint;varying float e;void main(){tint=color;e=edge;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 tint;varying float e;void main(){gl_FragColor=vec4(mix(tint,${vec(L.ink)},step(.76,abs(e))),1.);}` }))); ribbons.visible = false;
    let since = 0, count = 0, power = 0;
    const flow = (s, dt) => {
      const flying = !s.ground && !s.crashed && !s.fire && !sail.gone && s.foldL + s.foldR < 0.2 && !s.stalled, t = tier(), want = !flying ? 0 : Math.max(t ? 0.75 : 0, clamp((Math.abs(s.bank) - 0.5) * 2.2), s.bar * 0.8); power = toward(power, want, dt * (want > power ? 5 : 9));
      const colors = RIBBONS[t][1], last = Math.min(LAST, 11.5 / Math.max(6, s.speed)); since += dt; const fresh = since > EVERY; if (fresh) { since = 0; count++; }
      let any = false; sail.canopy.updateWorldMatrix(true, false);
      for (let k = 0; k < 2; k++) {
        const list = trail[k]; sail.spot(k ? 1 : -1, 5, v); sail.canopy.localToWorld(v);
        for (const p of list) p.age += dt; while (list.length && list.at(-1).age > last) list.pop();
        if (flying && (power > 0.02 || list.length)) { if (fresh || !list.length) { if (list.length >= N) list.pop(); list.unshift({ age: 0 }); } const h = list[0]; h.x = v.x; h.y = v.y; h.z = v.z; h.age = 0; h.power = power; c.setHex(colors[Math.floor(count / 6) % colors.length]); h.r = c.r; h.g = c.g; h.b = c.b; }
        for (let i = 0; i < N; i++) {
          const p = list[Math.min(i, list.length - 1)], j = (k * N + i) * 6; if (!p) { for (let q = 0; q < 6; q++) pos[j + q] = 0; continue; }
          const a = list[Math.max(0, Math.min(i, list.length - 1) - 1)], b = list[Math.min(i + 1, list.length - 1)], wide = i >= list.length ? 0 : p.power * 0.2 * Math.min(1, 0.45 + p.age * 5) * (1 - p.age / last); if (wide > 0.004) any = true;
          w.set(a.x - b.x, a.y - b.y, a.z - b.z); side.set(camera.position.x - p.x, camera.position.y - p.y, camera.position.z - p.z).cross(w); const l = side.length(); side.multiplyScalar(l > 1e-6 ? wide / l : 0);
          pos[j] = p.x - side.x; pos[j + 1] = p.y - side.y; pos[j + 2] = p.z - side.z; pos[j + 3] = p.x + side.x; pos[j + 4] = p.y + side.y; pos[j + 5] = p.z + side.z; for (let q = 0; q < 2; q++) { tint[j + q * 3] = p.r; tint[j + q * 3 + 1] = p.g; tint[j + q * 3 + 2] = p.b; }
        }
      }
      ribbons.visible = any; if (any) rib.attributes.position.needsUpdate = rib.attributes.color.needsUpdate = true;
    };

    // Comic speed lines: spikes from the edges of the screen toward the middle, redrawn twelve times a second. Dark and closer in for a crash.
    const LINES = 44, lg = new T.BufferGeometry(), lp = [], ink = { value: new T.Color(0xfffaec) }, reach = { value: 0 }, frame = { value: 0 };
    for (let i = 0; i < LINES; i++) for (const k of [0, -1, 1]) lp.push(i, k, 0); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3));
    const lines = add(new T.Mesh(lg, new T.ShaderMaterial({ depthTest: false, depthWrite: false, side: T.DoubleSide, uniforms: { ink, reach, frame },
      vertexShader: `uniform float reach,frame;float luck(float n){return fract(sin(n*12.9898+frame*4.1414)*43758.5453);}
        void main(){float i=position.x,a=(i+luck(i)*.9)/${LINES}.*6.28318,k=position.y,in0=mix(1.45,.98-luck(i+70.)*.34,min(reach,1.))-max(0.,reach-1.)*.35,r=k==0.?in0:1.75;vec2 d=vec2(cos(a),sin(a));
        gl_Position=vec4(d*r+vec2(-d.y,d.x)*k*(.008+.026*luck(i+31.))*min(1.6,reach),0.,1.);}`,
      fragmentShader: 'uniform vec3 ink;void main(){gl_FragColor=vec4(ink,1.);}' })), 80); lines.visible = false;

    // The pop of a diamond: short ink-pen dashes flying outward, moving along with the pilot so you see them
    const POPS = 10, pops = Array.from({ length: POPS }, () => ({ life: 0 })), dash = new T.BufferGeometry(), dp = []; let next = 0;
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), r = i % 2 ? 1.15 : 1; dp.push(x * 0.55, y * 0.55, 0, x * r - y * 0.075, y * r + x * 0.075, 0, x * r + y * 0.075, y * r - x * 0.075, 0); } dash.setAttribute('position', new T.Float32BufferAttribute(dp, 3));
    const burst = add(new T.InstancedMesh(dash, new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false }), POPS), 1); burst.visible = false; for (let i = 0; i < POPS; i++) burst.setColorAt(i, INK);
    const pop = (x, y, z, color, size = 1.7, last = 0.3) => { const i = next++ % POPS; Object.assign(pops[i], { life: 1, last, size, x, y, z, turn: Math.random() * 6, still: last > 0.5 }); burst.setColorAt(i, c.set(color)); burst.instanceColor.needsUpdate = true; };
    const turn = new T.Quaternion(), FRONT = new T.Vector3(0, 0, 1);
    const moveSpots = (s, dt) => {
      let live = false; const go = s.crashed ? 0 : s.speed * 0.85 * dt;
      pops.forEach((p, i) => { if (p.life > 0) { p.life -= dt / p.last; if (!p.still) { p.x += Math.sin(s.heading) * go; p.z -= Math.cos(s.heading) * go; } live = true; } const k = p.life > 0 ? p.size * (1.15 - p.life ** 3 * 0.8) : 0; burst.setMatrixAt(i, m.compose(v.set(p.x || 0, p.y || 0, p.z || 0), turn.setFromAxisAngle(FRONT, p.turn || 0).premultiply(camera.quaternion), sc.set(k, k, k))); });
      burst.visible = live; if (live) burst.instanceMatrix.needsUpdate = true;
    };

    // Confetti, with a few fireworks after the finish line
    const PAPER = [0xe8604a, 0xf2b632, 0x3a9bb0, 0xf0508a, 0xfffaec].map(x => new T.Color(x)); let shower = 0, rocket = 0;
    const confetti = (s, me, dt) => {
      if (tears > 0) { for (let i = 0; i < tears; i++) { const a = i / tears * 6.28, h = s.heading; fling(PAPER[i % 5], { x: me.x + Math.cos(a) * Math.cos(h) * 1.5, y: me.y + 1.5 + Math.sin(a) * 1.5, z: me.z + Math.cos(a) * Math.sin(h) * 1.5, vx: Math.cos(a) * Math.cos(h) * 6 + Math.sin(h) * s.speed * 0.9, vy: Math.sin(a) * 6 + 1, vz: Math.cos(a) * Math.sin(h) * 6 - Math.cos(h) * s.speed * 0.9, fall: 5 }); } tears = 0; }
      if (party <= 0) return; party -= dt; const h = s.heading, ahead = s.ground ? 0 : s.speed;
      for (shower += dt; shower > 0.022; shower -= 0.022) { const o = any(16), f = any(8) + 3; fling(PAPER[Math.floor(Math.random() * 5)], { x: me.x + Math.cos(h) * o + Math.sin(h) * f, y: me.y + 8 + any(3), z: me.z + Math.sin(h) * o - Math.cos(h) * f, vx: Math.sin(h) * ahead + any(3), vy: -1.5, vz: -Math.cos(h) * ahead + any(3), fall: 3.2 }); }
      if ((rocket -= dt) < 0 && !s.ground) { rocket = 0.32; const o = any(70), f = 55 + Math.random() * 25; pop(me.x + Math.cos(h) * o + Math.sin(h) * f, me.y + 12 + Math.random() * 18, me.z + Math.sin(h) * o - Math.cos(h) * f, PAPER[Math.floor(Math.random() * 4)], 9 + Math.random() * 5, 0.75); }
    };

    // The camera. world.js has just put it behind the pilot, looking at `look`. k blends from there to a shot of the pilot's face.
    let rush = 0, face = 0, walked = 0, began = 0, seen = null, dive = 0;
    const shot = (s, at, look, [turnTo, far, up, lookUp, fov], k, base) => {
      const dx = camera.position.x - at.x, dz = camera.position.z - at.z, sign = Math.sign(turnTo); let a = Math.atan2(dx, -dz) - s.heading; a = Math.atan2(Math.sin(a), Math.cos(a)); if (a * sign < 0) a += Math.PI * 2 * sign;
      const mix = (from, to) => from + (to - from) * k, d = mix(Math.hypot(dx, dz), far * (camera.aspect < 1 ? 1.3 : 1)), b = s.heading + mix(a, turnTo), x = at.x + Math.sin(b) * d, z = at.z - Math.cos(b) * d;
      camera.position.set(x, Math.max(mix(camera.position.y, at.y + up), surface(x, z) + 0.55), z); v.set(mix(look.x, at.x), mix(look.y, at.y + lookUp), mix(look.z, at.z)); camera.up.set(0, 1, 0); camera.lookAt(v); return mix(base, fov);
    };
    const run = (s, me, rig, look, dt, snap, view, base) => {
      if (snap || seen !== s) { seen = s; rush = face = walked = 0; began = s.time; power = 0; for (const t of trail) t.length = 0; for (const p of pops) p.life = 0; }
      kick = Math.max(0, kick - dt * 1.5); jolt *= Math.exp(-6.5 * dt); impact = Math.max(0, impact - dt * 4.5); const flying = !view && !s.crashed;
      if (!view) { flow(s, dt); confetti(s, me, dt); } else ribbons.visible = false; moveSpots(s, dt); lines.visible = false; if (view) { if (!snap) booted = true; return; }
      let fov = base; face = 0;
      if (!s.ground || s.speed > 0.05) walked += dt; if (opening && s.ground && !s.crashed && walked < SWING[1]) face = 1 - ease((walked - SWING[0]) / (SWING[1] - SWING[0])); else opening = null;
      if (face) fov = shot(s, rig.position, look, opening, face, base); if (walked > 1.45) hideCard(); if (wiping && s.time - began > 0.7) unwipe();
      if (landed >= 0 && !s.crashed) { landed += dt; if (!calm) { face = ease(landed / TURN); fov = shot(s, rig.position, look, FACING, face, base); } }
      // The faster it feels, the wider the lens: speed bar, a ring, a dive, a trick
      dive = toward(dive, flying && !s.ground ? clamp((-s.path - 0.12) * 2.5) : 0, dt * 4); rush = toward(rush, flying ? Math.max(s.bar, kick * 0.75, dive * 0.6) : 0, dt * 6); if (!calm) fov += rush * (base > 70 ? 7 : 10);
      if (Math.abs(fov - camera.fov) > 0.02) { camera.fov = fov; camera.updateProjectionMatrix(); }
      if (calm) return;
      if (jolt > 0.01) { const t = art.clock.value; camera.position.y += Math.sin(t * 71) * jolt * 0.35; camera.rotateZ(Math.sin(t * 59) * jolt * 0.035); camera.rotateX(Math.sin(t * 83) * jolt * 0.02); }
      const amount = impact > 0 ? 1.2 + impact * 0.7 : Math.max(s.bar * 0.85, kick - 0.25) * (flying ? 1 : 0); if (amount > 0.05) { lines.visible = true; reach.value = amount; ink.value.set(impact > 0 ? L.ink : 0xfffaec); frame.value = Math.floor(art.clock.value * (impact > 0 ? 24 : 12)) % 97; }
    };
    // Coming back to the menu for the first time: the camera drops in from high up
    const arrive = to => calm || booted ? to : [to[0] + 1.5, 30, 9, 4, 56];
    return { run, pop, arrive, get facing() { return face > 0.35; } };
  };
  // Time for the tumble after a crash: it stops dead for a blink, then runs slow, then catches up
  let hit = 0; const warp = (dt, first) => { if (first) hit = 0; hit += dt; return calm ? dt : hit < 0.09 ? dt * 0.05 : dt * clamp(0.3 + (hit - 0.09) * 1.5); };
  return { make, warp };
})();
