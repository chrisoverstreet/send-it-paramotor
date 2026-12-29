// Clips: a few seconds of a flight's best moment as a video for the group chat. Nothing is filmed while flying. flightlog.js keeps
// where everything was, this file notes what happened when, and once the player asks for it the moment is flown again for a better
// camera, drawn frame by frame and packed by the phone's own video encoder. It all stays on the phone until the player shares it.
//
// To make something new worth a clip: tell News about it, and add a line to `SEEN` with how good it is, and one to `KINDS`.
globalThis.Clips = (() => {
  if (!globalThis.document) return null;   // the checks load the rules without a browser
  const W = 720, H = 1280, FPS = 30, HZ = 48000, SITE = 'senditppg.com', END = 1.5, INK = '#22304a', $ = id => document.getElementById(id);
  const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };

  // ---- What happened when. Everything is stamped with the flight log's clock.
  let log = [], moments = [], filming = false, stand = null, still = null, job = 0;
  const note = o => { if (!filming && globalThis.sendIt?.mode === 'fly' && log.length < 4000) log.push({ t: FlightLog.now, ...o }); }, seen = (kind, score, more) => { if (!filming) moments.push({ t: FlightLog.now, kind, score, ...more }); };
  const wrapped = new WeakSet(), wrap = (it, name, f) => { const was = it[name]; it[name] = (...a) => f(a, () => was.apply(it, a)); return was; };
  // While a clip is being filmed the flight happens again, but nobody else should hear about it: no points, no sounds, no jokes used up
  wrap(News, 'tell', (a, go) => filming ? undefined : go());
  wrap(Jokes, 'line', (a, go) => filming ? '' : go());
  const burst = wrap(Comic, 'burst', (a, go) => { if (filming) return; note({ comic: 'burst', a }); return go(); }), bubble = wrap(Comic, 'bubble', (a, go) => { if (filming) return; note({ comic: 'bubble', a }); return go(); });
  Sound.heard = (name, o) => { if (filming) return true; if (name !== 'tap' && name !== 'sad') note({ sound: name, o }); };
  for (const type of Object.values(OBSTACLES)) if (type.bump) { const was = type.bump; type.bump = function (o, x) { note({ bump: o }); return was.call(this, o, x); }; type.bump.again = was; }
  const listen = world => {
    if (!world || wrapped.has(world)) return; wrapped.add(world); const { stage } = world;
    for (const name of ['splash', 'sparkle']) { const go = wrap(world, name, (a, go) => { if (filming) return; note({ world: name, a }); return go(); }); world[name].again = go; }
    for (const name of ['take', 'takeWing']) { const go = wrap(stage, name, (a, go) => { const got = go(); if (got) note({ gem: name, a }); return got; }); stage[name].again = go; }
  };
  News.on('start', () => { stop(); log = []; moments = []; listen(globalThis.sendIt?.world); }); News.on('menu', () => stop());
  const SEEN = {
    crash: ({ why, o }) => { const s = globalThis.sendIt.state, fire = s.fire?.why === why; note({ crash: why, x: s.x, z: s.z }); seen('crash', fire ? 100 : OBSTACLES[why] || GATES[why] ? 96 : 92, { why, o, fire }); },
    fire: () => { const f = globalThis.sendIt.state.fire; note({ fire: f }); },
    trick: ({ name, times }) => name === 'Barrel roll' ? seen('roll', 91 - times) : seen('swing', 48 - times),
    closecall: ({ chain }) => seen('close', Math.min(84, 40 + chain * 12)),
    landing: ({ how, points }) => { if (how !== 'crash') seen('landing', points >= 225 ? 86 : { butter: 64, landed: 42, thump: 44 }[how] || 40, { how, points }); },
    wingtip: () => seen('tip', 70), 'engine back': () => seen('engine', 66), finish: () => seen('finish', 38), hose: () => seen('hose', 60),
    flight: ({ event }) => { if (event === 'collapse' || event === 'stall') seen('fold', event === 'stall' ? 56 : 54); }
  };
  for (const [name, f] of Object.entries(SEEN)) News.on(name, f);

  // ---- How each kind of moment is told. from, to: seconds around it. again: shown a second time, slower. Shots are further down.
  const KINDS = {
    crash: { name: 'The crash', from: -2.1, to: 0.4, again: [-0.6, 2.15], slow: 0.3, shots: ['behind', 'watch'] },
    burn: { name: 'The crash', from: -4.2, to: 4.4, slow: 1, shots: ['front'] },
    roll: { name: 'Barrel roll', from: -2.9, to: 0.7, again: [-1.9, 0.35], slow: 0.5, at: -0.9, wide: 1.1, shots: ['front', 'low'] },
    swing: { name: 'Wingover', from: -4, to: 0.8, slow: 0.6, at: -1.2, shots: ['front'] },
    close: { name: 'Close call', from: -2.4, to: 0.7, again: [-1, 0.9], slow: 0.3, at: -0.25, shots: ['behind', 'watch'] },
    landing: { name: 'The landing', from: -3.6, to: 2.1, slow: 0.5, at: -0.1, shots: ['watch'] },
    tip: { name: 'Wingtip touch', from: -3.2, to: 2.2, slow: 0.45, at: 0.1, shots: ['front'] },
    engine: { name: 'Engine out', from: -3.4, to: 2.4, slow: 1, shots: ['side'] },
    hose: { name: 'The hose', from: -2.4, to: 1.8, slow: 0.45, at: 0.05, shots: ['front'] },
    fold: { name: 'Wing trouble', from: -1.6, to: 3.2, slow: 0.45, at: 0.3, shots: ['front'] },
    finish: { name: 'The finish', from: -3.2, to: 1.6, slow: 0.6, at: 0, shots: ['watch'] }
  };
  Jokes.lines('clip crash', ['It was going so well.', 'Moments before the paperwork.', 'A calm, sensible flight.', 'Somebody had just said "watch this."', 'The last photo of an unbent propeller.', 'Everything here is under control.', 'Plan A.', 'Please note the confidence.', 'The wing was brand new.', 'What could possibly go wrong?', 'It has never done this before.', 'Three seconds of glory remain.']);
  Jokes.lines('clip crash again', ['Again, but slower.', 'For the insurance company.', 'Let\'s ask the judges.', 'And now, for the group chat.', 'In case you missed it.', 'Pause here to feel something.', 'Evidence, item one.', 'His instructor asked for a copy.'.replace('His', 'The'), 'Enhance.', 'Science demands a second look.']);
  Jokes.lines('clip burn', ['Something smells expensive.', 'Who ordered it well done?', 'The wing is now a candle.', 'Warranty void in 3, 2, 1...']);
  Jokes.lines('clip roll', ['Breakfast was a mistake.', 'The wing goes on top. Usually.', 'Hold my coffee.', 'Which way is the ground?', 'Please don\'t show this to my mother.', 'Loose change leaves the pockets here.', 'Everyone act natural.']);
  Jokes.lines('clip roll again', ['Again, but slower.', 'Yes, on purpose.', 'Note the total lack of regret.', 'The stomach arrives later.', 'Again, for the haters.']);
  Jokes.lines('clip swing', ['Just a gentle little turn.', 'Left. No, right. No, left.', 'Rock-a-bye pilot.']);
  Jokes.lines('clip close', ['Plenty of room.', 'Personal space is overrated.', 'Nobody breathe.', 'A perfectly sensible route.', 'Shortcut!', 'The paint is optional.']);
  Jokes.lines('clip close again', ['Measured in coats of paint.', 'Again, for the insurance company.', 'That\'s a haircut.', 'Note the eyebrows. Gone.', 'It could have been a postcard.']);
  Jokes.lines('clip landing', ['Knees, meet planet.', 'Nobody ever films the good ones.', 'And the crowd holds its breath.', 'Please return your seat to upright.', 'Watch the feet. The feet are key.']);
  Jokes.lines('clip tip', ['Making friends up here.', 'High five, but expensive.', 'Two pilots, one brain cell.', 'Nobody sneeze.']);
  Jokes.lines('clip engine', ['The motor would like a word.', 'Suddenly, a glider.', 'It\'s quiet. Too quiet.']);
  Jokes.lines('clip hose', ['Free wash with every fill-up.', 'Bath day.', 'Somebody aimed that.']);
  Jokes.lines('clip fold', ['Where did the wing go?', 'Some folding required.', 'The laundry flies itself.']);
  Jokes.lines('clip finish', ['Yes, that was the plan.', 'Cue the slow clap.', 'Roll credits.']);

  // The best few moments of the last flight, best first, one of each kind
  const best = () => {
    const out = []; for (const m of [...moments].sort((a, b) => b.score - a.score)) { const c = cut(m); if (c && !out.some(x => x.kind === m.kind) && out.length < 3) out.push(c); } return out;
  };
  // Where a clip starts and ends. It never crosses a cloud between two legs, or either end of the flight.
  const cut = m => {
    const kind = m.fire ? 'burn' : m.kind, K = KINDS[kind], o = {}, leg = x => FlightLog.at(x, o).leg, mine = leg(m.t), hold = x => { x = clamp(x, 0.05, FlightLog.length - 0.02); const by = x < m.t ? 0.1 : -0.1; for (let i = 0; i < 80 && leg(x) !== mine; i++) x += by; return x; };
    const from = hold(m.t + K.from), to = hold(m.t + K.to), again = K.again && [hold(m.t + K.again[0]), hold(m.t + K.again[1])]; if (to - from < 0.8 && !again) return null;
    return { ...m, story: kind, K, leg: mine, name: K.name, key: m.t, parts: [{ from, to, slow: again ? 1 : K.slow, shot: K.shots[0] }, ...(again && again[1] - again[0] > 0.6 ? [{ from: again[0], to: again[1], slow: K.slow, shot: K.shots[1] }] : [])] };
  };
  // Which moment of the flight each frame shows. Time slows down smoothly around the best bit.
  const frames = c => {
    const out = []; c.parts.forEach((p, i) => { const at = c.key + (c.K.at || 0), wide = c.K.wide || 0.55; for (let x = p.from; x < p.to;) { const rate = lerp(1, p.slow, ease(1.4 - Math.abs(x - at) / wide)); out.push({ x, part: i, rate }); x += rate / FPS; } }); return out;
  };

  // ---- Flying it again
  const things = () => globalThis.sendIt.world, hidden = f => { const r = things().renderer, was = r.render; r.render = () => {}; try { f(); } finally { r.render = was; } };
  let next = 0; const QUIET = { say: () => {}, add: () => {}, splash: () => {}, sparkle: () => {}, tell: () => {} };
  const pose = x => { FlightLog.at(x, stand); stand.fire = stand.fire ? stand.burning : null; stand.out = stand.out ? {} : null; stand.motorOff = false; return stand; };
  const replay = (x, show) => {
    const { world } = globalThis.sendIt, { stage } = world;
    for (; next < log.length && log[next].t <= x; next++) {
      const e = log[next]; if (e.crash) { stand.why = e.crash; stand.hitAt = e.t; } if (e.fire) stand.burning = e.fire;
      if (e.bump) OBSTACLES[e.bump.type].bump.again.call(OBSTACLES[e.bump.type], e.bump, { ...QUIET, s: { ...stand }, me: Flight.pilot(stand) });
      if (e.gem) stage[e.gem].again(...e.a); if (!show) continue;
      if (e.world) world[e.world].again(...e.a); if (e.comic === 'bubble') bubble.apply(Comic, e.a); if (e.comic === 'burst') { const [text, at, o] = e.a, near = stand.crashed && x > stand.hitAt + 0.3; burst.call(Comic, text, near && typeof at !== 'function' ? { ...at, y: at.y - 0.9 } : at, near ? { ...o, size: (o?.size || 1) * 0.55 } : { ...o, size: (o?.size || 1) * 0.8 }); }   // the camera is close by then
    }
  };
  // Goes to second x of the flight: everything back to its place, then a quick run up to it unseen, so animals are mid-step and smoke is in the air
  const seek = (c, x) => {
    const { world } = globalThis.sendIt, { stage } = world, real = globalThis.sendIt.truth; stand = { ...real, crashed: false, why: null }; stage.reset(); stage.leg(c.leg); next = 0;
    const early = Math.max(0.03, x - 10), o = {}; FlightLog.at(early, o); for (const r of stage.rings) r.got = r.s < o.along; hidden(() => {
      pose(early); replay(early, false); stage.animate(0.2, stand.along); stage.animate(0.2, stand.along); world.draw(stand, 0, true); let was = early;
      for (let t = early; t < x; t += 1 / 24) { const near = t > x - 1.6; pose(t); replay(t, near); stage.move(stand.time); if (near) { stage.animate(t - was, stand.along); world.draw(stand, t - was); } was = t; }
    });
  };

  // ---- Cameras. Each gives a function that places the camera for second x: [position, what to look at, lens].
  // side: 1 for the right of the route, -1 for the left. Several are tried and the one with the clearest view is used.
  const T = () => THREE, up = v => { const c = globalThis.sendIt.course; v.y = Math.max(v.y, c.surface(v.x, v.z) + 1.5); return v; };
  const SHOTS = {
    // Flying along with the pilot. a: which way round, 0 is ahead looking back at their face, 3.14 is right behind
    ride: (c, p, side, [a0, a1, d0, d1, high, lens = 54]) => { const h = c.view.heading; return (x, me, s) => { const k = ease((x - p.from) / (p.to - p.from)), a = lerp(a0, a1, k), d = lerp(d0, d1, k), mid = middle(s, me); return [up(new (T().Vector3)(mid.x + (Math.sin(h) * Math.cos(a) + Math.cos(h) * Math.sin(a) * side) * d, mid.y + high, mid.z + (-Math.cos(h) * Math.cos(a) + Math.sin(h) * Math.sin(a) * side) * d)), mid, lens]; }; },
    behind: (c, p, side) => SHOTS.ride(c, p, side, [2.6, 2.25, 19, 17.5, 2]),
    front: (c, p, side) => SHOTS.ride(c, p, side, [0.35, 1.35, 19, 17.5, 0.2]),
    side: (c, p, side) => SHOTS.ride(c, p, side, [1.9, 0.9, 19, 17.5, 0.8]),
    low: (c, p, side) => SHOTS.ride(c, p, side, [0.75, 0.1, 18.5, 17.5, -3.5]),
    // Somebody standing there with a long lens, following the pilot past. After a crash they run over to have a look, round the side where the wing won't be in the way.
    watch: (c, p, side, [ahead, out] = [8, 7]) => {
      const { heading: h, x: X, y: Y, z: Z } = c.view, eye = up(new (T().Vector3)(X + Math.sin(h) * ahead + Math.cos(h) * out * side, Y + 0.8, Z - Math.cos(h) * ahead + Math.sin(h) * out * side));
      return (x, me, s) => { const hit = s.crashed ? ease((stand.since || 0) / 0.9) : 0, mid = middle(s, me), spot = hit ? up(new (T().Vector3)(lerp(eye.x, me.x + (Math.cos(h) * side * 0.92 - Math.sin(h) * 0.4) * 8.5, hit), lerp(eye.y, me.y + 1.6, hit), lerp(eye.z, me.z + (Math.sin(h) * side * 0.92 + Math.cos(h) * 0.4) * 8.5, hit))) : eye, far = spot.distanceTo(mid); return [spot, mid, clamp(Math.atan(lerp(16.5, 7, hit) / 2 / far) * 2 * 57.3, 12, 74)]; };
    }
  };
  // The middle of the pilot and wing together, and just the pilot after a crash
  const middle = (s, me) => { const k = s.crashed ? ease((stand.since || 0) / 0.6) : 0, high = s.crashed && s.burning ? 2.2 : 0.4; return new (T().Vector3)(lerp(s.x, me.x, k), lerp(s.y + 3, me.y + high, k), lerp(s.z, me.z, k)); };
  const choose = (c, p) => {
    const { world, course } = globalThis.sendIt, ray = new (T().Raycaster)(), o = {}, dir = new (T().Vector3)(), list = [];
    for (const name of p.shot === 'watch' ? ['watch', 'watch2', 'watch3'] : [p.shot, 'low', 'front']) for (const side of [c.side || 1, -(c.side || 1)]) list.push(name === 'watch2' ? SHOTS.watch(c, p, side, [15, 9]) : name === 'watch3' ? SHOTS.watch(c, p, side, [-9, 11]) : SHOTS[name](c, p, side));
    const gems = new Set([course.gems.length, course.wingGems.length]); world.stage.group.updateMatrixWorld(true); let top = null, least = 99;
    list.forEach((shot, i) => {
      let bad = i * 0.12;   // the first is the one we'd like, all else equal
      for (let k = 0; k < 6; k++) {
        const x = lerp(p.from, Math.min(p.to, c.kind === 'crash' ? c.key : 1e9), k / 5); FlightLog.at(x, o); o.crashed = false; const [eye, at] = shot(x, o, o), far = eye.distanceTo(at); if (course.obstacles.some(q => (q.leg || 0) === c.leg && !q.gone && eye.y < q.base + q.h + 1 && Math.hypot(eye.x - q.x, eye.z - q.z) < q.r + 1.5)) { bad += 2; continue; }
        if (far < 5) bad += 1; ray.set(eye, dir.subVectors(at, eye).normalize()); ray.near = 0.2; ray.far = Math.max(0.3, far - 3); if (ray.intersectObject(world.stage.group, true).some(h => shown(h.object) && !(h.object.isInstancedMesh && !h.object.frustumCulled && gems.has(h.object.count)))) bad += 1;
      }
      if (bad < least) { least = bad; top = shot; }
    }); return top;
  };
  const shown = o => { for (; o; o = o.parent) if (!o.visible && o.type === 'Group') return false; return true; };
  let shot = null, clock = 0;
  // world.js calls this once its own camera is in place
  const aim = (camera, me) => { if (!filming || !shot) return; const [eye, at, lens] = shot(clock, me, stand); camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(at); for (const r of things().stage.rings) r.group.visible = eye.distanceTo(r.group.position) > 18;   // never fly the camera through a cloud
    if (camera.fov !== lens) { camera.fov = lens; camera.updateProjectionMatrix(); } };

  // ---- What's drawn on top
  const BIG = '400 SIZE "Bowlby One", Impact, sans-serif', TEXT = '700 SIZE Figtree, system-ui, sans-serif', layer = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineJoin = 'round'; return g; };
  const fit = (g, text, font, size, width, most) => { for (; ; size -= 2) { g.font = font.replace('SIZE', size + 'px'); const lines = ['']; for (const w of text.split(/\s+/)) { const line = (lines.at(-1) + ' ' + w).trim(); if (g.measureText(line).width > width && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = line; } if (size <= 20 || lines.length <= most && lines.every(l => g.measureText(l).width <= width)) return { lines, size }; } };
  const inked = (g, text, x, y, line) => { g.lineWidth = line; g.strokeStyle = INK; g.strokeText(text, x, y); g.fillText(text, x, y); };
  // The narrator's box at the top of a comic panel
  const narrator = (text, color = '#f7cf68') => { const g = layer(), f = fit(g, text, TEXT, 46, W - 150, 2), tall = f.lines.length * f.size * 1.18 + 40, wide = Math.max(...f.lines.map(l => g.measureText(l).width)) + 56; g.translate(34, 46); g.rotate(-0.012); g.fillStyle = INK; g.fillRect(7, 8, wide, tall); g.fillStyle = color; g.fillRect(0, 0, wide, tall); g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(0, 0, wide, tall); g.fillStyle = INK; g.textBaseline = 'middle'; f.lines.forEach((l, i) => g.fillText(l, 28, 21 + (i + 0.5) * f.size * 1.18)); return g.canvas; };
  const footer = who => { const g = layer(), y = H - 112; g.fillStyle = INK; g.fillRect(0, y, W, 112); g.fillStyle = '#ffc83a'; g.fillRect(0, y, W, 7); g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = BIG.replace('SIZE', '44px'); g.fillText('Send It', 32, y + 62); g.textAlign = 'right'; g.font = TEXT.replace('SIZE', '29px'); g.fillStyle = '#fbf0d9'; g.fillText(who, W - 32, y + 40, 440); g.fillStyle = '#ffc83a'; g.fillText(SITE, W - 32, y + 78, 450); return g.canvas; };
  const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const ending = async r => {
    const g = layer(), p = Player.get(), mood = r.finished ? 'win' : 'crash', face = await picture(Avatar.picture(p, 480, mood)); g.fillStyle = 'rgba(34,48,74,.55)'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,200,58,.2)'; for (let y = 10, k = 0; y < H; y += 22, k++) for (let x = k % 2 * 15; x < W; x += 30) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    g.save(); g.translate(W / 2, 214); g.rotate(-0.04); g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = BIG.replace('SIZE', '118px'); inked(g, 'Send It', 0, 0, 34); g.restore();
    g.fillStyle = INK; g.beginPath(); g.roundRect(W / 2 - 172, 560, 344, 344, 28); g.fill(); g.save(); g.beginPath(); g.roundRect(W / 2 - 162, 570, 324, 324, 20); g.clip(); g.drawImage(face, W / 2 - 162, 570, 324, 324); g.restore();
    const q = fit(g, $('quip').textContent || 'Send it.', TEXT, 42, 540, 3), tall = q.lines.length * q.size * 1.2 + 44, top = 516 - tall; g.beginPath(); g.roundRect(54, top, W - 108, tall, 28); g.moveTo(W / 2 - 30, top + tall - 3); g.lineTo(W / 2 + 6, top + tall + 40); g.lineTo(W / 2 + 34, top + tall - 3); g.lineWidth = 14; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; q.lines.forEach((l, i) => g.fillText(l, W / 2, top + 24 + (i + 0.5) * q.size * 1.2));
    g.textBaseline = 'alphabetic'; g.font = BIG.replace('SIZE', '50px'); g.fillStyle = '#ffc83a'; inked(g, `${Math.round(r.score).toLocaleString('en-US')} points`, W / 2, 982, 16); g.fillStyle = '#fff'; g.font = BIG.replace('SIZE', '64px'); inked(g, 'Your turn', W / 2, 1070, 20);
    g.fillStyle = '#ffc83a'; g.beginPath(); g.roundRect(44, 1106, W - 88, 84, 18); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; g.font = TEXT.replace('SIZE', '35px'); g.fillText(SITE, W / 2, 1160, W - 120); g.fillStyle = '#fff'; g.font = TEXT.replace('SIZE', '28px'); g.lineWidth = 8; inked(g, 'Free, in your phone\'s browser', W / 2, 1234, 9); return g.canvas;
  };

  // ---- Filming
  // What this phone can do. Safari has had the video part since 16.4 and the sound part since 26. Without the first there are no clips, and without the second they're silent.
  let can = null; const LOOKS = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'].map(codec => ({ codec, width: W, height: H, bitrate: 5e6, framerate: FPS, avc: { format: 'avc' } })), VOICE = { codec: 'mp4a.40.2', sampleRate: HZ, numberOfChannels: 1, bitrate: 96000 };
  const ready = () => can ||= (async () => { let look = null, voice = false; if (globalThis.VideoEncoder && globalThis.VideoFrame) for (const l of LOOKS) if (!look) try { if ((await VideoEncoder.isConfigSupported(l)).supported) look = l; } catch {} try { voice = !!look && (await AudioEncoder.isConfigSupported(VOICE)).supported; } catch {} return { look, voice }; })();
  const rest = () => new Promise(ok => setTimeout(ok, 0));

  // The sound of it, made in one go by sound.js from what was heard at the time
  const hear = async (c, all, secs) => {
    const cues = [], flow = [], o = {}, when = (x, part) => { const i = all.findIndex(f => f.part === part && f.x >= x); return i < 0 ? null : i / FPS; };
    c.parts.forEach((p, part) => { for (const e of log) if (e.sound && e.t >= p.from && e.t < p.to && !(part && /gem|streak/i.test(e.sound))) { const t = when(e.t, part); if (t !== null) cues.push({ t, name: e.sound, o: e.o }); } });
    all.forEach((f, i) => { if (i % 3) return; FlightLog.at(f.x, o); flow.push({ t: i / FPS, power: o.throttle, speed: o.speed, bank: o.bank, on: !o.crashed, quiet: o.out || o.ground && !o.throttle, rate: f.rate }); }); const over = all.length / FPS; flow.push({ t: over, power: 0, speed: 0, bank: 0, on: false, rate: 1 });
    const hit = c.kind === 'crash' ? when(c.key, 0) : null; cues.push(c.kind === 'crash' ? { t: over, name: 'sad' } : { t: over, name: 'unlock' }); return Sound.film({ secs, cues, flow, hz: HZ, music: hit === null ? secs : hit });
  };
  const listenBack = async (buffer, secs) => {   // squeeze the sound into AAC
    const out = [], enc = new AudioEncoder({ output: k => { const d = new Uint8Array(k.byteLength); k.copyTo(d); out.push(d); }, error: e => console.warn('No sound on this clip', e) }); enc.configure(VOICE); const all = buffer.getChannelData(0), N = 4096;
    for (let i = 0; i < Math.min(all.length, secs * HZ); i += N) { const data = all.slice(i, i + N), a = new AudioData({ format: 'f32-planar', sampleRate: HZ, numberOfFrames: data.length, numberOfChannels: 1, timestamp: Math.round(i / HZ * 1e6), data }); enc.encode(a); a.close(); } await enc.flush(); enc.close(); return out;
  };

  // Films clip c. onFrame(share done, canvas) after each frame. Gives a video as a Blob, or null if something stopped it.
  const film = async (c, { result, say = () => {}, look, voice } = {}) => {
    const mine = ++job, { sendIt } = globalThis, { world } = sendIt, r = world.renderer, view = r.domElement, on = () => job === mine && world === sendIt.world;
    await Promise.all([document.fonts?.load('400 40px "Bowlby One"'), document.fonts?.load('700 40px Figtree')]).catch(() => {});
    const who = `${result.who}, ${LEVELS[result.level].name}`, line = k => Jokes.line('clip ' + k) || 'Meanwhile, up in the air...', words = c.parts.map((p, i) => narrator(i ? line(c.story + ' again') : line(c.story), i ? '#fbf0d9' : undefined)), foot = footer(who), last = await ending(result); if (!on()) return null;
    const all = frames(c), secs = all.length / FPS + END, total = Math.round(secs * FPS), video = [], page = layer(), g = page; let head = null, enc = null, failed = null;
    let sound = []; if (voice) try { sound = await listenBack(await hear(c, all, secs), secs); } catch (err) { console.warn('No sound on this clip', err); sound = []; } if (!on()) return null;
    if (look) { enc = new VideoEncoder({ output: (k, meta) => { const d = new Uint8Array(k.byteLength); k.copyTo(d); video.push({ data: d, key: k.type === 'key', time: Math.round(k.timestamp * FPS / 1e6) }); if (meta?.decoderConfig?.description) head = meta.decoderConfig; }, error: e => { failed = e; } }); enc.configure(look); }
    // Leave the last picture of the flight on the screen while the same canvas is used for filming
    if (!still) { still = document.createElement('canvas'); still.width = view.width; still.height = view.height; still.id = 'still'; world.draw(sendIt.truth, 0); still.getContext('2d').drawImage(view, 0, 0); view.after(still); }
    filming = true; const act = f => { filming = true; try { return f(); } finally { if (!on()) filming = false; } };
    const size = () => { if (view.width === W && view.height === H) return; world.quality(0); r.setPixelRatio(1); r.setSize(W, H, false); const cam = world.camera; cam.clearViewOffset(); cam.aspect = W / H; cam.updateProjectionMatrix(); };
    const send = async (i, force) => { if (enc) { const f = new VideoFrame(page.canvas, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(f, { keyFrame: i % 60 === 0 || !!force }); f.close(); while (enc.encodeQueueSize > 3 && !failed && on()) await rest(); } say((i + 1) / total, page.canvas); await rest(); };
    try {
      let part = -1, was = 0, began = 0;
      for (let i = 0; i < all.length; i++) {
        const { x, part: p } = all[i]; size();
        act(() => {
          if (p !== part) { part = p; shot = null; was = c.parts[p].from; began = i; c.view = FlightLog.at(c.key, {}); if (c.kind !== 'crash' && c.K.at) c.view = FlightLog.at(c.key + c.K.at / 2, {}); const near = c.o || nearest(c); c.side = near ? -Math.sign(near.side || 1) : 1; seek(c, was); shot = choose(c, c.parts[p]); }
          clock = x; pose(x); stand.since = stand.crashed ? (stand.since || 0) + (x - was) : 0; replay(x, true); world.stage.move(stand.time); world.stage.animate(x - was, stand.along); world.draw(stand, x - was);
        }); was = x;
        g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(view, 0, 0, W, H); const pop = Math.min(1, 0.72 + (i - began) * 0.08) + (i - began < 6 && i > began ? 0.03 : 0); g.save(); g.translate(34, 46); if (i) g.scale(pop, pop); g.translate(-34, -46); g.drawImage(words[part], 0, 0); g.restore(); g.drawImage(foot, 0, 0);
        await send(i, i === began); if (failed) throw failed; if (!on()) return null;
      }
      // Hold the last picture, with where to find the game
      const end = layer(); end.drawImage(view, 0, 0, W, H);
      for (let i = all.length; i < total; i++) { const k = i - all.length, big = k < 7 ? 1 + 0.12 * (1 - k / 7) ** 2 : 1; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(end.canvas, 0, 0); g.globalAlpha = Math.min(1, (k + 1) / 4); g.translate(W / 2, H / 2); g.scale(big, big); g.drawImage(last, -W / 2, -H / 2); g.globalAlpha = 1; await send(i, !k); if (failed) throw failed; if (!on()) return null; }
      if (!enc) return null; await enc.flush(); if (failed) throw failed; return on() ? Mp4.pack({ width: W, height: H, rate: FPS, video, avcC: new Uint8Array(head.description.buffer || head.description, head.description.byteOffset || 0, head.description.byteLength), color: head.colorSpace, sound, hz: HZ }) : null;
    } finally { try { if (enc?.state !== 'closed') enc?.close(); } catch {} if (job === mine) back(); }
  };
  const nearest = c => { const { course } = globalThis.sendIt, o = FlightLog.at(c.key, {}); let top = null, d = 9; for (const q of course.obstacles) { const far = Math.hypot(q.x - o.x, q.z - o.z) - q.r; if ((q.leg || 0) === c.leg && q.r > 0 && far < d) { d = far; top = q; } } return top; };
  // The canvas goes back to the game's own size. The still stays up until the next flight or the menu, because that flight is over.
  const back = () => { filming = false; shot = stand = null; const { world, level } = globalThis.sendIt; Comic.clear(); for (const r of world.stage.rings) r.group.visible = true; world.camera.fov = 60; world.quality(level); };
  const stop = () => { const was = filming; job++; if (was) back(); if (still) { still.remove(); still = null; } };
  const cancel = () => { const was = filming; job++; if (was) back(); };

  return { best, film, ready, cancel, aim, get stand() { return filming ? stand : null; }, get busy() { return !!still; }, get filming() { return filming; }, W, H, get log() { return log; }, get moments() { return moments; } };
})();
