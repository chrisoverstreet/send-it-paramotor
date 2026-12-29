// Ghosts: race the see-through pilot of your own best flight, or a friend's. Every finished flight is recorded as positions, four a
// second, packed into 6 to 10 KB. The best on each course stays on this device, and goes to the server beside its score for players who sign in.
// The ghost runs on the flight's own clock, so pausing, slow motion and restarts keep it in step. flyers.js draws it.
// Points decide a race, as on the leaderboard; the time gap in flight says who is ahead right now.
globalThis.Ghosts = (() => {
  const RATE = 4, STEP = 0.05, MOST = 2200, FULL = 17900, HEAD = 5, TURN = 256 / (2 * Math.PI), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const load = (k, d = null) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, save = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), num = n => Math.round(n || 0).toLocaleString('en-US'), $ = id => document.getElementById(id);
  // A course as the leaderboards name it: 'river', 'river-short', or 'daily' with its day
  const boardOf = (level, length, daily) => ({ board: daily ? 'daily' : length && length !== 'classic' ? level + '-' + length : level, day: daily || null });

  // ---- Packing. A sample is how far the pilot moved (in STEPs), then heading, bank, hands, what's going on, and points won. A small number
  // takes one byte; a big one, or a fresh start after a cloud, takes four.
  const GROUND = 1, FRESH = 2, FOLD = 4, CRASHED = 8;
  const recorder = () => {
    const out = [86, 1, RATE, 0, 0]; let n = 0, last = [0, 0, 0], points = 0, leg = 0, before = null, next = 0;
    const put = v => { v = clamp(Math.round(v), -8388607, 8388607); if (v >= -127 && v <= 127) out.push(v & 255); else out.push(128, v >> 16 & 255, v >> 8 & 255, v & 255); };
    const note = q => {
      if (n >= MOST || out.length > FULL) return; const fresh = !n || q.leg !== leg; leg = q.leg; if (fresh) last = [0, 0, 0];
      [q.x, q.y, q.z].forEach((v, i) => { const at = Math.round(v / STEP); put(at - last[i]); last[i] = at; });
      out.push(Math.round(q.heading * TURN) & 255, Math.round(q.ground ? clamp(q.rise, 0, 1.2) * 100 : q.bank * TURN) & 255, Math.round(clamp(q.left, 0, 1) * 15) << 4 | Math.round(clamp(q.right, 0, 1) * 15),
        (q.ground ? GROUND : 0) | (fresh ? FRESH : 0) | (q.fold ? FOLD : 0) | (q.crashed ? CRASHED : 0) | Math.round(clamp(q.throttle, 0, 1) * 15) << 4); put(q.score - points); points = q.score; n++;
    };
    return {
      get size() { return out.length; },
      // Each frame. Samples fall exactly on the beat, worked out between the two frames around it, or the ghost would jitter.
      take: (s, t, leg, score) => {
        const q = { t, leg, score, x: s.x, y: s.y, z: s.z, heading: s.heading, bank: s.bank, left: s.left, right: s.right, throttle: s.throttle, ground: s.ground, rise: s.rise, fold: s.foldL + s.foldR > 0.3 || s.stalled, crashed: s.crashed };
        while (t >= next) { const k = before && before.leg === leg && t > before.t ? clamp((next - before.t) / (t - before.t), 0, 1) : 1, mid = { ...q }; if (k < 1) { for (const v of ['x', 'y', 'z', 'left', 'right', 'throttle', 'rise']) mid[v] = before[v] + (q[v] - before[v]) * k; for (const v of ['heading', 'bank']) mid[v] = before[v] + wrap(q[v] - before[v]) * k; } note(mid); const was = next; next = n / RATE; if (next === was) { next = Infinity; } }
        before = q;
      },
      done: () => { out[3] = n >> 8; out[4] = n & 255; let text = ''; for (let i = 0; i < out.length; i += 4096) text += String.fromCharCode(...out.slice(i, i + 4096)); return btoa(text); }
    };
  };

  // ---- Unpacking. A flight can come from anyone, so nothing in it is trusted: any odd length, version or number and there is no ghost.
  const unpack = (text, course) => {
    try {
      if (typeof text !== 'string' || text.length > 24000) return null; const raw = atob(text), b = Uint8Array.from(raw, c => c.charCodeAt(0)), n = b[3] << 8 | b[4], rate = b[2]; if (b[0] !== 86 || b[1] !== 1 || rate !== RATE || n < 8 || n > MOST) return null;
      const T = { n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), h: new Float32Array(n), b: new Float32Array(n), rise: new Float32Array(n), hands: new Uint8Array(n), is: new Uint8Array(n), score: new Int32Array(n), leg: new Uint8Array(n), at: new Float32Array(n) }; let p = HEAD, at = [0, 0, 0], points = 0, leg = 0;
      const get = () => { const v = b[p++]; if (v !== 128) return v > 127 ? v - 256 : v; const w = b[p] << 16 | b[p + 1] << 8 | b[p + 2]; p += 3; return w > 8388607 ? w - 16777216 : w; };
      const last = (course.legs?.length || 1) - 1;
      for (let i = 0; i < n; i++) {
        const move = [get(), get(), get()], h = b[p++], bank = b[p++]; T.hands[i] = b[p++]; const is = T.is[i] = b[p++]; points += get(); if (p > b.length) return null;
        if (is & FRESH) { if (i) leg++; at = move; } else at = at.map((v, k) => v + move[k]); if (leg > last || at.some(v => Math.abs(v * STEP) > 9000) || Math.abs(points) > 1e6) return null;
        T.x[i] = at[0] * STEP; T.y[i] = at[1] * STEP; T.z[i] = at[2] * STEP; T.score[i] = points; T.leg[i] = leg;
        const smooth = (list, v) => i && !(is & FRESH) ? list[i - 1] + wrap(v / TURN - list[i - 1]) : wrap(v / TURN);   // turns run on past half a circle, so they can be smoothed
        T.h[i] = smooth(T.h, h); if (is & GROUND) { T.rise[i] = bank / 100; T.b[i] = i ? T.b[i - 1] * 0.5 : 0; } else { T.rise[i] = 1; T.b[i] = smooth(T.b, bank); }
      }
      if (p !== b.length) return null;
      // How far along the course it is at each sample, for the gap. A flight that strays from the line was made somewhere else.
      let place = null, stray = 0; for (let i = 0; i < n; i++) { if (i && T.leg[i] !== T.leg[i - 1]) place = course.legs[T.leg[i]].from; const g = course.follow(T.x[i], T.z[i], place); place = g.at; if (Math.abs(g.off) > 130) stray++; T.at[i] = Math.max(i ? T.at[i - 1] : 0, g.s); }
      return stray > n * 0.1 ? null : T;
    } catch { return null; }
  };
  // Where the ghost is at a time, as a flight state for flyers.js. Curves run through the samples, so four a second look smooth.
  const curve = (a, i, j, k, l, t) => { const p = a[i], q = a[j], r = a[k], s = a[l]; return q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p))); };
  const state = (T, time, into = {}) => {
    const f = clamp(time * RATE, 0, T.n - 1), same = (a, b) => T.leg[clamp(a, 0, T.n - 1)] === T.leg[b]; let j = Math.min(Math.floor(f), T.n - 2), k = j + 1, t = f - j;
    if (T.leg[j] !== T.leg[k]) { k = j; t = 0; } const i = j && same(j - 1, j) ? j - 1 : j, l = k + 1 < T.n && same(k + 1, k) ? k + 1 : k, v = a => curve(a, i, j, k, l, t), is = T.is[t < 0.5 ? j : k], step = (k - j || 1) / RATE, hand = (i, s) => (T.hands[i] >> s & 15) / 15, both = s => hand(j, s) + (hand(k, s) - hand(j, s)) * t;
    const flat = Math.hypot(T.x[k] - T.x[j], T.z[k] - T.z[j]), rate = (T.b[l] - T.b[i]) * RATE / Math.max(1, l - i);
    return Object.assign(into, { x: v(T.x), y: v(T.y), z: v(T.z), heading: v(T.h), bank: v(T.b), rise: v(T.rise), left: both(4), right: both(0), throttle: (is >> 4) / 15, ground: !!(is & GROUND), foldL: is & FOLD ? 0.6 : 0, foldR: is & FOLD ? 0.6 : 0, crashed: !!(is & CRASHED), speed: flat / step, climbAngle: Math.atan2(T.y[k] - T.y[j], flat || 1), swing: -clamp(rate * 0.16, -0.45, 0.45), pitch: 0.05, score: T.score[j], leg: T.leg[j], over: time * RATE > T.n + 3 });
  };
  // When the ghost was this far along
  const reached = (T, s) => { let lo = 0, hi = T.n - 1; if (s >= T.at[hi]) return hi / RATE; while (lo < hi) { const m = lo + hi >> 1; if (T.at[m] < s) lo = m + 1; else hi = m; } const a = T.at[lo - 1] ?? 0, gap = T.at[lo] - a; return Math.max(0, lo - (gap > 0 ? (T.at[lo] - s) / gap : 0)) / RATE; };

  // ---- The flights kept on this device: one per course, and one for the latest daily
  const KEY = 'sendit-ghost-', mine = ({ board, day }) => { const r = load(KEY + board); return r && r.track && (r.day || null) === day ? r : null; };
  const boards = () => { try { return Object.keys(localStorage).filter(k => k.startsWith(KEY)).map(k => k.slice(KEY.length)); } catch { return []; } };
  const keep = (c, run) => { const old = mine(c); if (old && (old.score > run.score || old.score === run.score && old.seconds <= run.seconds)) return false; return save(KEY + c.board, { ...run, day: c.day }); };
  // Beside its score on the server. It only takes a flight whose score is already up, so this follows each posted score.
  let sending = null;
  const send = () => sending ||= (async () => {
    if (!Online.user || !Online.runs) return; const me = Online.user.id;
    for (const board of boards()) {
      const r = load(KEY + board); if (!r?.track || r.up === me || r.tries > 3) continue; const now = { ...r };
      try { await Online.runs.post({ board, ...r }); now.up = me; } catch (e) { if (e.code !== '22023') { if (!e.status || e.status === 404) return; } now.tries = (r.tries || 0) + 1; }
      if (load(KEY + board)?.track === r.track) save(KEY + board, now);
    }
  })().finally(() => { sending = null; });
  const posted = () => { const go = () => send().then(() => look(true)).catch(() => {}); sending ? sending.then(go) : go(); };

  // ---- Who can be raced where. list: friends' ghosts and your own from the server, without the paths.
  let list = [], seen = 0, held = null;   // held: the ghost that came with a link
  const look = async force => { if (!Online.user || !Online.runs || !force && Date.now() - seen < 30000) return; seen = Date.now(); const who = Online.user.id; try { const d = await Online.runs.list(); if (Online.user?.id === who && Array.isArray(d)) { list = d; draw(); button(); } } catch { seen = 0; } };
  // pick: whose ghost to race, on every course they have one on. { who: 'me', a friend's tag, or 'link' }, or null for nobody
  let pick = load('sendit-race'), same = !!load('sendit-race-gear', false); if (pick?.who === 'link') pick = null;
  const choose = p => { pick = p; save('sendit-race', p && p.who !== 'link' ? p : null); button(); };
  const on = (r, c) => r.level === c.board && (r.day || null) === c.day;
  // What's known about the picked ghost on a course: gear, score and time, and the path if it's here already
  const about = (c, who = pick?.who) => {
    if (!who) return null; if (who === 'link') return held && on(held, c) ? held : null;
    if (who !== 'me') return list.find(r => r.tag === who && on(r, c)) || null;
    const here = mine(c), there = list.find(r => r.me && on(r, c)); return here && (!there || here.score >= there.score) ? { ...here, me: true } : there || null;
  };
  const paths = new Map();
  const fetchRun = async (c, who = pick?.who) => { const r = about(c, who); if (!r || r.track) return r; const k = [who, c.board, c.day, r.score, r.seconds].join('|'); if (!paths.has(k)) { if (paths.size > 12) paths.clear(); const p = Online.runs.of(r.me ? null : r.tag, c.board, c.day); paths.set(k, p); p.catch(() => paths.delete(k)); } const d = await paths.get(k); return d && { ...d, me: r.me }; };

  // ---- In flight
  let now = null, tape = null, turn = 0, clock = 0, race = null;   // race: { run, T, f, name... } while a ghost is up
  const chip = document.createElement('div'); chip.id = 'race'; chip.hidden = true; chip.innerHTML = '<img alt=""><span><b></b><em></em><i></i></span>'; $('hud').append(chip); const [face, called, says, worth] = ['img', 'b', 'em', 'i'].map(t => chip.querySelector(t));
  const together = () => (globalThis.Live?.state || 'off') !== 'off';   // a group flight has company enough
  const stop = () => { turn++; race?.f.remove(); race = null; chip.hidden = true; };
  const join = (run, c) => {
    const course = sendIt.course, T = run && unpack(run.track, course); if (!T) return; const who = run.me ? { ...run, ...Player.get(), name: 'Your best' } : run;
    const f = sendIt.world.flyers.add({ ...who, ghost: true }); race = { run, T, f, name: run.me ? 'Your best' : f.name, c, side: 0, out: 0, lead: 0, told: -20, wrote: -1, now: {} };
    face.src = Avatar.picture(f, 80); called.textContent = race.name; says.textContent = worth.textContent = ''; chip.hidden = false; chip.dataset.lead = '';
  };
  News.on('start', async e => {
    stop(); const mineNow = turn, c = boardOf(e.level, e.length, e.daily); clock = 0; now = c; tape = LEVELS[e.level]?.free || e.restarted || !sendIt.course.finishS ? null : recorder(); document.querySelector('#moments .race')?.remove();
    if (LEVELS[e.level]?.free || together() || !about(c)) return; try { const run = await fetchRun(c); if (turn === mineNow && now === c && sendIt.mode !== 'menu') join(run, c); } catch {}
  });
  const words = gap => { const t = Math.abs(gap); return t < 0.3 ? 'Neck and neck' : `${t < 10 ? t.toFixed(1) : Math.round(t)} s ${gap > 0 ? 'behind' : 'ahead'}`; };
  News.on('tick', ({ s, dt, clock: c, leg, score, at, done }) => {
    clock = done || s.crashed ? clock + dt : c; if (tape && !(s.crashed && !done)) tape.take(s, clock, leg, score); if (!race) return;
    const { T, f, now: g } = race, cam = sendIt.world.camera.position; state(T, clock, g); if (g.leg !== leg || g.over) f.hide(); else {
      // It never flies through you: close alongside, it moves over to give you room
      const x = g.x - s.x, z = g.z - s.z, C = Math.cos(s.heading), N = Math.sin(s.heading), right = x * C + z * N, along = Math.abs(x * N - z * C), near = clamp(1.6 - along / 9, 0, 1) * clamp(2 - Math.abs(g.y - s.y) / 6, 0, 1);
      if (!race.side || Math.abs(right) > 6) race.side = right < -0.5 ? -1 : 1; const want = near * Math.max(0, 7.5 - right * race.side) * race.side; race.out += (want - race.out) * (clock < 0.5 ? 1 : 1 - Math.exp(-2.5 * dt)); g.x += race.out * C; g.z += race.out * N;
      g.fade = clamp((Math.hypot(g.x - cam.x, g.y - cam.y, g.z - cam.z) - 7) / 5, 0, 1); f.show(g, dt);
    }
    if (done || s.crashed) return;
    const gap = reached(T, at) - clock; if (Math.abs(clock - race.wrote) > 0.25) { race.wrote = clock; const t = clock > 4 ? words(gap) : ''; says.textContent = t; worth.textContent = num(g.score); chip.dataset.lead = !t || Math.abs(gap) < 0.3 ? '' : gap > 0 ? 'you' : 'them'; }
    // A word when the lead changes, and only once it's clear
    const lead = gap > 0.6 ? 1 : gap < -0.6 ? -1 : race.lead; if (clock > 8 && lead !== race.lead && clock - race.told > 14) { const was = race.lead; race.lead = lead; race.told = clock; if (was || clock > 12) f.say(Jokes.line(lead > 0 ? 'ghost passed' : 'ghost passes') || 'Boo!', 2.4); } else if (!race.lead) race.lead = lead;
  });
  News.on('result', r => {
    const c = now, T = tape; tape = null; chip.hidden = true; if (!r.finished || r.restarted || !c) return; const seconds = Math.round(r.time * 100) / 100, lines = [];
    const kept = T && T.size > 60 && keep(c, { wing: r.wing, motor: r.motor, paint: Flyers.paint(r.wing), score: r.score, seconds, track: T.done() });
    if (race) {
      const them = race.run, by = r.score - them.score, quick = them.seconds - seconds, close = Math.abs(quick) >= 0.1 ? `${Math.abs(quick).toFixed(1)} s ${quick > 0 ? 'faster' : 'slower'}` : 'in the same time', won = by > 0 || !by && quick > 0, who = them.me ? 'your best' : esc(race.name);
      lines.push(!by && Math.abs(quick) < 0.1 ? `Dead heat with <b>${who}</b>. Spooky.` : won ? `You beat <b>${who}</b> by ${by ? num(by) + ' points' : 'time alone'}, ${close}.` : them.me ? `Your best is still ahead by ${by ? num(-by) + ' points' : 'time alone'}.` : `<b>${who}</b> wins by ${by ? num(-by) + ' points' : 'time alone'}.${quick > 0.1 ? ` You were ${close}, though.` : ' Rematch?'}`);
      race.won = won; last = { c, won, name: race.name, me: them.me };
    } else { last = null; if (kept && !load('sendit-race-told')) { save('sendit-race-told', true); lines.push('Your ghost is saved. Race it from the Levels page.'); } }
    if (lines.length) { const p = document.createElement('p'); p.className = 'race'; p.innerHTML = lines[0]; $('moments').append(p); }
  });
  News.on('blocked', () => { paths.clear(); look(true); });
  let last = null;   // the race just flown, for the words that go with a shared link
  News.on('menu', () => { stop(); tape = null; button(); look(); });
  News.on('synced', () => { look(true); posted(); }); News.on('account', () => { if (Online.user) return; list = []; seen = 0; paths.clear(); if (pick && pick.who !== 'me' && pick.who !== 'link') choose(null); draw(); });
  Jokes.lines('ghost passed', ['Hey! No passing the dead', 'I let you do that', 'Rude. I was here first.', 'Fine. I\'ll haunt the back.', 'Enjoy it while it lasts', 'I can see your carabiner from here', 'My other wing is faster', 'Boo! Didn\'t work, huh?', 'You\'ll run out of luck soon', 'I wasn\'t even using full power']);
  Jokes.lines('ghost passes', ['Boo. On your left!', 'Excuse me. Ghost coming through.', 'You look so alive. And so slow.', 'Smell my two-stroke', 'I\'ll leave the lights on for you', 'Should I wait?', 'Is your parking brake on?', 'See you at the pancakes', 'I don\'t even weigh anything!', 'Try it with less brake']);

  // ---- Choosing one. The button sits beside the level's one-line note on the Levels page; the window is for one course, or for one friend.
  const opener = document.createElement('button'); opener.id = 'raceBtn'; opener.type = 'button'; const noteRow = document.createElement('div'); noteRow.id = 'noteRow'; $('levelNote').before(noteRow); noteRow.append($('levelNote'), opener);
  const chosen = () => { const id = document.querySelector('#levels [aria-pressed=true]')?.dataset.id; return !id || LEVELS[id]?.free ? null : id === 'daily' ? { board: 'daily', day: Daily.today(), level: id } : { ...boardOf(id, LengthPick.for(id)), level: id }; };
  const button = () => { const c = chosen(), r = c && about(c); opener.hidden = !c; if (!c) return; opener.innerHTML = r ? `<img alt="" src="${Avatar.picture(r.me ? Player.get() : Flyers.who(r), 60)}"><span>${r.me ? 'Your best' : esc(r.name)}</span>` : '<span>Race a ghost</span>'; opener.classList.toggle('on', !!r); opener.setAttribute('aria-label', r ? `Racing ${r.me ? 'your best' : r.name}. Change` : 'Race a ghost'); };
  $('page-fly').addEventListener('click', () => setTimeout(button)); $('start').addEventListener('click', () => setTimeout(button));
  const ui = Panels.panel('ghosts', 'Race a ghost'); let view = null;   // view: { c } or { friend: tag }
  const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, gear = r => `${GEAR.wings[r.wing]?.name || 'Unknown wing'} + ${(GEAR.motors[r.motor]?.name || 'motor').replace(/^The /, '')}`;
  const place = r => { const [level, length] = r.level.split('-'); return r.level === 'daily' ? { level: 'daily', name: 'Daily flight', open: true } : { level, length: length || 'classic', name: Panels.called(r.level), open: !!LEVELS[level] && Progress.levelOpen(level) }; };
  const row = (r, act, on) => `<li><button data-${act}${on == null ? '' : ` aria-pressed="${on}"`}>${r.face || '<i class="none"></i>'}<span class="who"><b>${r.title}</b><span>${r.text}</span></span>${r.score == null ? '' : `<b class="pts">${num(r.score)}</b>`}</button></li>`;
  const draw = () => {
    if (!ui.d.open || !view) return; const { c, friend } = view;
    if (friend) { const all = list.filter(r => r.tag === friend && (r.level !== 'daily' || r.day === Daily.today())), one = all[0]; ui.title.textContent = one ? `Race ${one.name}` : 'Race a ghost';
      ui.body.innerHTML = all.length ? `<ul>${all.map(r => { const p = place(r); return p.open ? row({ face: `<svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${(LEVELS[p.level === 'daily' ? Daily.of().level : p.level].picture) || '<rect width="160" height="90" fill="#8fcbd6"/><path d="M0 60q40 -30 80 -6t80 -10v46h-160z" fill="#7fa653"/>'}</svg>`, title: esc(p.name), text: `${time(r.seconds)}, ${esc(gear(r))}`, score: r.score }, `go="${esc(r.level)}"`) : `<li class="shut"><i class="none"></i><span class="who"><b>${esc(p.name)}</b><span>Opens when you get that far</span></span><b class="pts">${num(r.score)}</b></li>`; }).join('')}</ul>${lend()}` : '<p class="none">No ghosts from them yet. One is saved the next time they finish a level.</p>'; return; }
    const me = about(c, 'me'), pals = list.filter(r => !r.me && on(r, c)), link = held && on(held, c) && !pals.some(r => r.name === held.name) ? held : null, who = about(c) ? pick.who : null, face = p => `<img alt="" src="${Avatar.picture(p, 80)}">`; ui.title.textContent = 'Race a ghost';
    ui.body.innerHTML = `<p class="where">${esc(c.board === 'daily' ? 'Today\'s flight' : Panels.called(c.board))}</p><ul>${row({ title: 'Nobody', text: 'Just you and the sky' }, 'who=""', !who)}${me ? row({ face: face(Player.get()), title: 'Your best', text: `${time(me.seconds)}, ${esc(gear(me))}`, score: me.score }, 'who="me"', who === 'me') : ''}${link ? row({ face: face(Flyers.who(link)), title: esc(link.name), text: `${time(link.seconds)}, ${esc(gear(link))}`, score: link.score }, 'who="link"', who === 'link') : ''}${pals.map(r => row({ face: face(Flyers.who(r)), title: esc(r.name), text: `${time(r.seconds)}, ${esc(gear(r))}`, score: r.score }, `who="${esc(r.tag)}"`, who === r.tag)).join('')}</ul>
      <p class="tip">${!me && !pals.length && !link ? 'Finish this course once and your own ghost is here to race.' : ''} ${!Online.ready ? '' : !Online.user ? 'Sign in to race your friends\' ghosts.' : pals.length ? '' : 'Friends show up here once they finish this course.'}</p>${Online.ready ? `<div class="row"><button data-do="${Online.user ? 'friends' : 'signin'}">${Online.user ? 'Invite friends' : 'Sign in'}</button></div>` : ''}${me || pals.length || link ? lend() : ''}`;
  };
  const lend = () => `<label class="lend"><input type="checkbox"${same ? ' checked' : ''}> Borrow the ghost's wing and motor, for an even race</label>`;
  const open = v => { view = v; ui.body.innerHTML = ''; ui.open(); draw(); look(); };
  opener.onclick = () => { const c = chosen(); if (c) open({ c }); };
  ui.body.onchange = e => { if (e.target.type === 'checkbox') save('sendit-race-gear', same = e.target.checked); };
  ui.body.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { who, go: to, do: what } = b.dataset;
    if (what) { ui.d.close(); return what === 'signin' ? Panels.signIn() : Friends.open(); }
    if (who != null) { choose(who ? { who } : null); for (const o of ui.body.querySelectorAll('[data-who]')) o.setAttribute('aria-pressed', o === b); setTimeout(() => ui.d.close(), 160); return; }
    if (to) race1(view.friend, to);
  };
  // Straight into a race, from a friend's list or the leaderboard
  const race1 = (who, board) => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); if (sendIt.mode === 'crash') $('change').click(); choose({ who }); const p = place({ level: board }); News.tell('dare', { level: p.level, length: p.length, text: 'Race!', line: '', now: true }); };
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-race]'); if (!b) return; e.stopPropagation(); e.preventDefault(); const { race: who, board } = b.dataset; board ? race1(who, board) : open({ friend: who }); }, true);
  // Small Race buttons for other lists. mark: for a leaderboard row, only when there is a ghost to race and the course is open. friend: for a row in Friends.
  const raceable = (r, c) => { const w = r.me ? 'me' : r.tag; return w && about(c, w) && place({ level: c.board }).open ? w : null; };
  const mark = (r, at) => { const [board, day] = String(at || '').split(':'), c = { board, day: day || null }; if (!at || day && day !== Daily.today()) return ''; const w = raceable(r, c); return w ? `<button class="raceIt" data-race="${esc(w)}" data-board="${esc(board)}" aria-label="Race ${r.me ? 'your own' : esc(r.name) + '\'s'} ghost">Race</button>` : ''; };
  const friend = p => list.some(r => r.tag === p.tag) ? `<button class="raceIt" data-race="${esc(p.tag)}" aria-label="Race ${esc(p.name)}">Race</button>` : '';

  // ---- Arriving from a friend's link to a course: their ghost is up, and the big button on the home screen starts the race. Even if
  // that level isn't open yet: they were invited.
  const from = Invite.arrived; let dare = null;
  const arriving = !from?.level || !Online.runs ? Promise.resolve(null) : Promise.race([Online.runs.link(from.code, from.level, from.day), new Promise(k => setTimeout(k, 4000))]).then(r => {
    if (!r || !on(r, { board: from.level, day: from.day }) || from.day && from.day !== Daily.today()) return null; const p = place(r); if (p.level !== 'daily' && !LEVELS[p.level]) return null;
    held = { ...r, ...Flyers.who(r) }; choose({ who: 'link' }); return dare = { level: p.level, length: p.length, text: `Race ${held.name}`, line: `${p.name}, ${num(r.score)} to beat` };
  }).catch(() => null);
  arriving.then(d => { if (d) News.tell('dare', d); });
  addEventListener('load', () => setTimeout(button));

  return {
    posted, mark, friend, open, arriving, start: () => dare && News.tell('dare', { ...dare, now: true }), get dared() { return dare; }, get racing() { return race; }, get list() { return list; }, choose, keep, unpack, recorder, state, reached,
    at: t => race && state(race.T, t, {}),   // the ghost's state at a moment of the race, for clips
    // For clips: puts the ghost where it was at that moment, to be drawn with the next frame
    film: (t, dt, leg) => { if (!race) return; const g = state(race.T, t, {}); if (g.over || leg != null && leg !== g.leg) return race.f.hide(); g.fade = 1; race.f.show(g, dt); },
    // The wing and motor to fly with when they're borrowed from the ghost, or null
    gear: (level, length) => { const day = Daily.on(length); if (!same || day || together() || LEVELS[level]?.free) return null; const r = about(boardOf(level, length)); return r && GEAR.wings[r.wing] && GEAR.motors[r.motor] ? [r.wing, r.motor] : null; },
    // What to say with a shared link after a flight
    words: name => last && !last.me ? last.won ? `I just beat ${last.name}'s ghost on ${name}. Race mine.` : `Race my ghost on ${name}.` : Online.user ? `Race my ghost on ${name}.` : null
  };
})();
