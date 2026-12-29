// Changing conditions: sunset, fog, night and wind on the levels that already exist. Only the picture changes. Handling, points,
// obstacles and leaderboards are the same in every one, so a best score is a fair best score.
// look.js draws the sky, haze, water and light from a handful of numbers (art.mood); this file works those numbers out from the
// level's own colors, picks which condition a flight gets, and draws the wind. Changing them costs nothing: no new shaders, no
// new shapes, one extra draw in wind.
//
// Which one: a level's own light until it has been finished once, then the next in the list after each finish, so trying again
// after a crash keeps the same sky. The daily and group flights go by the date, the same for everyone. 'first' is always clear.
// The button on the Settings page chooses one for good. To add a condition: a line in SKIES, a recipe in MOODS.
globalThis.Conditions = (() => {
  const SKIES = { clear: 'Clear', sunset: 'Sunset', wind: 'Windy', night: 'Night', fog: 'Fog' }, ORDER = Object.keys(SKIES), KEY = 'sendit-sky', COUNT = 'sendit-skies';
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(x => x / 255), mix = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k), toward = (list, to, k) => list.map((h, i) => mix(rgb(h), rgb(to[i]), k));

  // The numbers for one level. light: what every color is multiplied by. soft: how much of the shade is filled in. far: how much the
  // ridges sink into the haze. lamp: the pilot's headlamp. rays, stars: in the sky. blow: how hard the wind blows, 1 is a normal day.
  const DAY = { light: [1, 1, 1], soft: 0, far: 0, lamp: 0, rays: 1, disc: 1, stars: 0, aurora: 0, blow: 1, height: 0.2 };
  const MOODS = {
    clear: L => ({ ...DAY, haze: L.haze.map(rgb), sky: L.sky.map(rgb), cloud: L.cloud.map(rgb), sun: rgb(L.sun), mist: L.mist }),
    sunset: L => ({ ...DAY, haze: toward(L.haze, [0xf59a72, 0xffc766], 0.75), sky: toward(L.sky, [0xe88777, 0x9a6a9c, 0x4a4c8c], 0.75), cloud: toward(L.cloud, [0xffc79c, 0xb4708f], 0.75), sun: rgb(0xfff0bd), mist: L.mist, light: [1, 0.85, 0.75], far: 0.22, rays: 1.5, height: 0.1 }),
    night: L => ({ ...DAY, haze: toward(L.haze, [0x34477a, 0x6f82b4], 0.9), sky: toward(L.sky, [0x2b3b72, 0x1c2857, 0x111a40], 0.92), cloud: toward(L.cloud, [0x7686b8, 0x3c4a80], 0.9), sun: rgb(0xf8f3dc), mist: L.mist, light: [0.45, 0.54, 0.83], far: 0.35, lamp: 1, rays: 0, stars: 1, height: 0.27 }),
    fog: L => { const pale = mix(rgb(L.haze[0]), rgb(0xe3e8e6), 0.55), high = mix(pale, rgb(L.sky[1]), 0.18); return { ...DAY, haze: [pale, mix(pale, rgb(L.haze[1]), 0.4)], sky: [pale, mix(pale, high, 0.6), high], cloud: [mix(pale, [1, 1, 1], 0.35), pale], sun: mix(pale, [1, 1, 1], 0.7), mist: 145, light: [0.95, 0.96, 0.97], soft: 0.5, far: 0.8, rays: 0, height: 0.2 }; },
    wind: L => ({ ...MOODS.clear(L), sky: toward(L.sky, [0xb9ced4, 0x7fa3b6, 0x4c7391], 0.4), cloud: toward(L.cloud, [0xf4f3ee, 0xaebcc8], 0.6), light: [0.97, 0.98, 1], blow: 3 })
  };
  // Where the light goes as a long course wears on
  const LATER = { clear: 'sunset', sunset: 'night', wind: 'sunset', fog: 'sunset', night: 'night' };
  const blend = (a, b, k) => { const out = {}; for (const n in a) out[n] = Array.isArray(a[n]) ? Array.isArray(a[n][0]) ? a[n].map((x, i) => mix(x, b[n][i], k)) : mix(a[n], b[n], k) : a[n] + (b[n] - a[n]) * k; return out; };

  // ---- Which one a flight gets
  let want = load(KEY, 'any'); if (want !== 'any' && !SKIES[want]) want = 'any'; let now = 'clear', force = null;
  const hash = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); return (h ^ h >>> 12) >>> 0; };
  const pick = (id, trip) => {
    if (force) return force; if (trip === 'first' || LEVELS[id]?.free) return 'clear';
    const day = Daily.on(trip); if (day) return ORDER[hash('sky' + day) % ORDER.length];
    if ((globalThis.Live?.state || 'off') !== 'off') return ORDER[hash(id + new Date().toISOString().slice(0, 10)) % ORDER.length];
    if (want !== 'any') return want; const n = load(COUNT, {})[id] ?? (Progress.get().finished[id] ? 1 : 0); return ORDER[n % ORDER.length];
  };
  if (globalThis.News) News.on('finish', o => { if (o.daily || o.length === 'first' || LEVELS[o.level]?.free || (globalThis.Live?.state || 'off') !== 'off') return; const all = load(COUNT, {}), n = Number(all[o.level]) || 0; all[o.level] = (n || (Progress.get().finished[o.level] ? 1 : 0)) + 1; save(COUNT, all); });

  // ---- One per world
  const make = ({ T, L, art, scene, id }) => {
    const { mood } = art, made = {}, of = sky => { if (!made[sky]) { made[sky] = MOODS[sky](L); if (sky === 'night' && id === 'iceland') made[sky].aurora = 1; if (sky === 'night' && id === 'canyon') made[sky].disc = 0; } return made[sky]; };   // the canyon has a moon of its own
    let sky = 'clear', k = 0, blow = 1, streaks = null;
    const put = m => {
      m.haze.forEach((c, i) => mood['mdHaze' + i].value.set(...c)); m.sky.forEach((c, i) => mood['mdSky' + i].value.set(...c)); m.cloud.forEach((c, i) => mood['mdCloud' + i].value.set(...c)); mood.mdSun.value.set(...m.sun); mood.mdLight.value.set(...m.light);
      for (const n of ['mist', 'soft', 'far', 'lamp', 'rays', 'disc', 'stars', 'aurora', 'blow']) mood['md' + n[0].toUpperCase() + n.slice(1)].value = m[n]; mood.mdAt.value.set(-0.5, m.height, -1).normalize(); blow = m.blow;
    };
    // Wind you can see: pen strokes that curl past, and leaves. One draw, on the graphics chip, only while it blows.
    const gale = () => {
      const N = 90, SEG = 22, p = [], index = [], seeds = []; let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i <= SEG; i++) p.push(i / SEG, -1, 0, i / SEG, 1, 0); for (let i = 0; i < SEG; i++) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(index); for (let i = 0; i < N * 4; i++) seeds.push(rnd()); g.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(seeds), 4)); g.instanceCount = N;
      const vec = h => `vec3(${rgb(h).map(x => x.toFixed(3)).join(',')})`, leaf = L.trees?.[0] || [0xc2bf5a, 0xe9a64c];
      const o = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { clock: art.clock }, vertexShader: `attribute vec4 seed;uniform float clock;varying vec4 c;
        void main(){float leaf=step(.62,seed.w);vec3 room=vec3(58.,26.,58.),p=mod(seed.xyz*room+vec3(clock*(17.+seed.w*9.),sin(clock*1.1+seed.x*40.)*1.6-clock*leaf*1.5,clock*4.)-cameraPosition,room)-room*.5;float far=length(p),u=position.x;
        vec3 at=p+cameraPosition;float line=min(u,.68),t=(1.-leaf)*step(.3,seed.x)*max(0.,u-.68)/.32*5.2,r=.75*(1.-t*.1);
        at.x+=mix(line*7.+sin(t)*r,(u-.5)*.55,leaf);at.y+=mix(sin(line*4.+seed.y*20.+clock)*.35+(1.-cos(t))*r,sin(u*6.28+clock*9.+seed.x*30.)*.2,leaf);
        vec4 q=viewMatrix*vec4(at,1.);float show=smoothstep(8.,13.,far)*(1.-smoothstep(23.,29.,far)),wide=position.y*mix(.06,.17*abs(cos(clock*7.+seed.z*30.))+.03,leaf)*sin(clamp(u,.03,.97)*3.1416);q.xy+=vec2(-sin(t),cos(t))*wide;
        c=vec4(leaf<.5?vec3(1.,.99,.95):seed.w<.8?${vec(leaf[0])}:${vec(leaf[leaf.length - 1])},show*mix(.7+.25*sin(clock*2.+seed.z*30.),1.,leaf));gl_Position=show<.01?vec4(2.,2.,2.,1.):projectionMatrix*q;}`, fragmentShader: 'varying vec4 c;void main(){gl_FragColor=c;}' })); o.frustumCulled = false; o.renderOrder = 7; o.visible = false; scene.add(o); return o;
    };
    streaks = gale();   // made with the level, so the first windy flight doesn't stutter
    const apply = () => { put(k ? blend(of(sky), of(LATER[sky]), k) : of(sky)); streaks.visible = blow > 1.2; };
    apply(); let next = 5;
    return {
      set: to => { sky = SKIES[to] ? to : 'clear'; k = 0; now = sky; next = 4; apply(); },
      late: to => { to = Math.max(0, Math.min(1, to || 0)); if (Math.abs(to - k) < 0.004 && to !== 0 && to !== 1 || to === k) return; k = to; apply(); },
      get sky() { return sky; }, get blow() { return blow; },
      // How the wing and the pilot rock in the wind: only drawn, the flight itself is steady. [wing, pilot]
      rock: time => blow > 1.05 ? [(Math.sin(time * 2.3) * 0.6 + Math.sin(time * 3.7 + 1) * 0.4) * 0.022 * (blow - 1), (Math.sin(time * 1.9 + 2) * 0.7 + Math.sin(time * 4.3) * 0.3) * 0.045 * (blow - 1)] : null,
      run: (dt, flying) => { mood.mdRun.value += dt * (1 + (blow - 1) * 7); if (blow > 2 && flying && (next -= dt) < 0) { next = 6 + Math.random() * 6; globalThis.Sound?.play?.('gust'); } }
    };
  };

  // ---- The choices on the Settings page: one button each, the chosen one filled in
  const box = globalThis.document?.getElementById('skies');
  const show = () => { for (const b of box?.children || []) b.setAttribute('aria-pressed', b.dataset.sky === want); };
  if (box) {
    box.innerHTML = Object.entries({ any: 'Mix it up', ...SKIES }).map(([id, name]) => `<button data-sky="${id}">${name}</button>`).join('');
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; want = b.dataset.sky; save(KEY, want); show(); });
  }
  if (globalThis.News) { News.on('menu', show); let taught = false; News.on('start', () => { if (taught || !globalThis.Sound?.add) return; taught = true; Sound.add('gust', (n, t) => { n.hiss(t, 1.7, 420, 1050, { vol: 0.13, q: 1.4, attack: 0.7 }); n.hiss(t + 0.7, 1.3, 1150, 600, { vol: 0.07, q: 2.5, attack: 0.5 }); }); }); } show();
  return { SKIES, ORDER, MOODS, make, pick, get now() { return now; }, get label() { return now === 'clear' ? '' : SKIES[now]; }, get want() { return want; }, set force(v) { force = v; } };
})();
