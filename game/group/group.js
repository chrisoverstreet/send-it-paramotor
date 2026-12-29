// Group flights, everything you see: the meeting place before takeoff, the shared start, friends in the air, radio calls and
// the group's results. The connection is live.js, and the other pilots are drawn by flyers.js.
// What friends send is only ever drawn. Nothing here touches your flight, your score or what you hit.
if (globalThis.Live?.ready) {
  const { esc, num, face, panel } = Panels, $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const CALLS = ['Nice line!', 'Follow me!', 'Wait for me!', 'Watch this!', 'On your wing!', 'Too close!', 'Low on fuel and nerves', 'Breakfast after?'];   // rooms.js knows how many there are
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, now = () => performance.now();
  const levels = () => Object.values(LEVELS).filter(l => !l.free).sort((a, b) => a.order - b.order), day = length => Daily.on(length), known = r => r && Object.hasOwn(LEVELS, r.level) && !LEVELS[r.level].free;
  const place = r => !known(r) ? 'a course' : day(r.length) ? `Daily flight: ${LEVELS[r.level].name}` : LEVELS[r.level].name + ({ short: ', short', long: ', cross-country' }[r.length] || '');

  // ---- Who I am here. Wing and motor start as the usual ones and can be changed in the lobby.
  let wing = null, motor = null;
  const own = (kind, id, first) => GEAR[kind][id] && Progress.gearOpen(id) ? id : first, gear = () => { wing = own('wings', wing || load('sendit-wing'), 'pudding'); motor = own('motors', motor || load('sendit-motor'), 'leafblower'); };
  const paint = w => { const d = Paint.all()[w]; return d && !d.plain ? { pattern: d.pattern, colors: d.colors } : null; };
  const me = () => { gear(); const { name, avatar, helmet, suit } = Player.get(); return { name, avatar, helmet, suit, wing, motor, paint: paint(wing) }; };
  const look = () => Live.send({ t: 'look', ...me() }); News.on('player', look); News.on('paint', look);
  // Everyone else, with anything odd replaced by something plain
  const HEX = /^#[0-9a-f]{6}$/i, fit = p => ({ ...p, refused: !p.name, avatar: Avatar.CAST[p.avatar] ? p.avatar : 'gus', helmet: HEX.test(p.helmet) ? p.helmet : '#f2b632', suit: HEX.test(p.suit) ? p.suit : '#2f8f94', name: String(p.name || Avatar.get(p.avatar).name).slice(0, 16), ...(Safety.groupBlocked(p.id) && { blocked: true, name: 'Blocked pilot', avatar: 'gus', helmet: '#8d9296', suit: '#8d9296', paint: null }), wing: Object.hasOwn(GEAR.wings, p.wing) ? p.wing : 'pudding', motor: Object.hasOwn(GEAR.motors, p.motor) ? p.motor : 'leafblower' });
  let room = null, people = [], self = null, leads = false; const by = seat => people.find(p => p.seat === seat);

  // ---- The lobby
  const ui = panel('live', 'Fly together'), q = s => ui.body.querySelector(s); ui.d.onclick = null; ui.d.querySelector('.shut').textContent = 'Leave'; ui.d.querySelector('.shut').removeAttribute('aria-label');
  let going = false, note = '', copied = 0; const bubbles = {};   // going: closing the lobby to take off, not to leave
  ui.d.addEventListener('close', () => { if (!going) quit(); going = false; });
  const quit = () => { Live.leave(); room = self = null; people = []; clearSky(); strip.hidden = $('radio').hidden = true; };
  const WHY = { joining: 'Finding the group...', lost: 'The connection dropped. Trying again...', full: 'This group is full. Six wings is plenty for one sky.', out: 'After a report, this phone can\'t join group flights. If that\'s a mistake, write to us from Help and safety on the More page.', elsewhere: 'This group is open in another tab, so it closed here.', failed: 'Can\'t reach the group right now. Flying alone still works.' };
  const gearPick = (kind, id) => `<select name="${kind}" aria-label="${kind === 'wings' ? 'Wing' : 'Motor'}">${Object.entries(GEAR[kind]).filter(([k]) => Progress.gearOpen(k)).map(([k, g]) => `<option value="${k}" ${k === id ? 'selected' : ''}>${esc(g.name)}</option>`).join('')}</select>`;
  const status = p => bubbles[p.seat] ? `<q>${bubbles[p.seat]}</q>` : p.gone ? 'Left' : !p.here ? 'Stepped away' : p.fly === 'up' ? 'In the air' : p.fly === 'done' ? ({ finished: 'Landed', crashed: 'Crashed', left: 'Back early' }[p.end] || 'Down') + (p.end === 'left' ? '' : `, ${num(p.score)}`) : p.seat === room.lead ? 'Leads the group' : p.ready ? 'Ready' : 'Getting ready';
  const ENDS = { finished: r => `${num(r.score)} in ${mmss(r.time)}`, crashed: r => `${num(r.score)}, then crashed`, left: () => 'Headed back early', lost: () => 'Lost the signal' };
  const row = (p, i) => `<li class="${p.seat === self?.seat ? 'me' : ''} ${p.here === false ? 'away' : ''}">${room.last ? `<b class="rank">${i < 0 ? '' : i + 1}</b>` : ''}${face(p)}<span class="who"><b>${esc(p.name)}</b><span>${i >= 0 ? (ENDS[p.end] || ENDS.left)(p) : esc(GEAR.wings[p.wing].name)}</span></span><em>${p.here === undefined ? '' : p.blocked ? '' : status(p)}</em>${p.seat === self?.seat ? '' : Safety.more({ ...p, phone: p.id })}</li>`;
  const crew = () => {
    const last = room.last ? room.last.map(r => ({ ...fit(r), here: by(r.seat)?.here, fly: by(r.seat)?.fly, ready: by(r.seat)?.ready })) : [], rest = people.filter(p => !last.some(r => r.seat === p.seat)), open = 6 - people.length;
    return (last.length ? '<h3>How it went</h3>' : '') + `<ul>${last.map(row).join('')}${rest.map(p => row(p, -1)).join('')}</ul>${open ? `<p class="none">${people.length < 2 ? 'Just you so far. Send the link, and friends land here when they tap it.' : `Room for ${open} more.`}</p>` : ''}`;
  };
  const board = () => {
    const d = known(room) && day(room.length), course = leads
      ? `<label>Course<select name="level"><option value="daily" ${d ? 'selected' : ''}>Daily flight, loaned gear</option>${levels().filter(l => Progress.levelOpen(l.id) || l.id === room.level).map(l => `<option value="${l.id}" ${!d && l.id === room.level ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>${d ? '' : `<label>Length<select name="length">${LENGTHS.map(l => `<option value="${l.id}" ${l.id === room.length ? 'selected' : ''}>${l.name}</option>`).join('')}</select></label>`}`
      : `<p class="where"><b>${esc(place(room))}</b><span>${esc(by(room.lead)?.name || 'The leader')} picks the course</span></p>`;
    return `${Player.get().name && !self?.refused ? '' : '<label>Your name<input name="me" maxlength="16" autocomplete="nickname" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="' + (self?.refused && Player.get().name ? 'Name not allowed' : 'What do they call you?') + '"></label>'}${course}${d ? '' : `<div class="two">${gearPick('wings', wing)}${gearPick('motors', motor)}</div>`}`;
  };
  const buttons = () => {
    const up = people.some(p => p.fly === 'up'), invite = '<button data-do="share">Send the link</button>';
    const main = !known(room) ? '<p>Your game is out of date. Reload the page to join in.</p>' : self.fly === 'up' ? '<p>You\'re off!</p>' : up ? '<button class="go" data-do="late">Take off after them</button>' : leads ? `<button class="go" data-do="go">${people.filter(p => p.here).length > 1 ? 'Everybody launch' : 'Launch'}</button>` : `<button class="go" data-do="ready" aria-pressed="${self.ready}">${self.ready ? 'Ready!' : 'I\'m ready'}</button>`;
    return people.length < 2 ? `<button class="go" data-do="share">Send the link</button>${main.replace('class="go"', '')}` : main + (people.length < 6 ? invite : '');
  };
  let drawn = '';
  const draw = () => {
    if (!ui.d.open) return; const s = Live.state;
    if (!room || !self || s !== 'in' && s !== 'lost') { drawn = ''; ui.body.innerHTML = `<div class="hold"><p role="status">${WHY[s] || ''}</p>${s === 'joining' || s === 'out' ? '' : '<div class="row"><button class="go" data-do="retry">' + (s === 'failed' ? 'Try again' : 'Start a new group') + '</button></div>'}</div>`; return; }
    if (!q('.crew')) ui.body.innerHTML = `<div class="plan"><div class="set"></div><div class="acts"></div><p class="note" role="status"></p></div><div class="side"><div class="crew" aria-live="polite"></div><div class="talk" role="group" aria-label="Radio calls">${CALLS.map((c, i) => `<button data-call="${i}">${c}</button>`).join('')}</div></div>`;
    // The choices are only drawn again when they change, so a menu that's open on a phone doesn't close by itself
    const set = board(); if (set !== drawn && document.activeElement?.name !== 'me') { drawn = set; q('.set').innerHTML = set; }
    const acts = buttons(); if (q('.acts').innerHTML !== acts) q('.acts').innerHTML = acts; q('.crew').innerHTML = crew(); q('.note').textContent = s === 'lost' ? WHY.lost : note || (self.refused && Player.get().name ? `That name isn't allowed, so friends see ${self.name}. Try another.` : '');
  };
  const join = () => { const l = LEVELS[globalThis.sendIt?.course?.id]; Live.join(me, l && !l.free && Progress.levelOpen(l.id) ? l.id : 'river', 'classic'); };
  const open = () => { note = ''; if (!ui.d.open) { going = false; ui.open(); } if (Live.state === 'off' || WHY[Live.state] && !['joining', 'lost'].includes(Live.state)) join(); draw(); };
  Live.open = open;
  const share = async () => { const url = Live.link(), text = 'Group flight in Send It! Tap this and meet me at the launch.'; note = Friends.share ? await Friends.share(text, url) : url; draw(); clearTimeout(copied); copied = setTimeout(() => { note = ''; draw(); }, 5000); };
  ui.body.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.call) return call(+b.dataset.call); const what = b.dataset.do;
    if (['go', 'ready', 'late'].includes(what)) { if (TiltOnly.want || Lean.tilt) Lean.ask()?.catch?.(() => {}); if (Player.isNew) Player.set({}); }   // straight from the tap, or an iPhone won't ask about motion
    if (what === 'share') share(); else if (what === 'retry') { if (Live.state !== 'in') Live.leave(); join(); draw(); } else if (what === 'ready') Live.send({ t: 'ready', on: !self.ready }); else if (what) { Live.send({ t: what }); }
  };
  ui.body.onchange = e => {
    const { name, value } = e.target; if (name === 'me') { Player.set({ name: value }); return draw(); } if (name === 'wings' || name === 'motors') { if (name === 'wings') wing = value; else motor = value; return look(); }
    if (name === 'level') Live.send(value === 'daily' ? { t: 'set', level: Daily.of().level, length: Daily.of().length } : { t: 'set', level: value, length: day(room.length) ? 'classic' : room.length }); if (name === 'length') Live.send({ t: 'set', level: room.level, length: value });
  };
  ui.body.onkeydown = e => { if (e.key === 'Enter' && e.target.name === 'me') e.target.blur(); };

  // ---- Taking off together. The room says how long until the start; each phone builds the level, then stands at the launch until then.
  let start = 0, mine = null, held = 0, count = '', told = null;   // mine: 'river/classic' while I'm in the group's flight
  const banner = document.createElement('div'); banner.id = 'liveSay'; banner.setAttribute('role', 'status'); $('hud').append(banner); let quiet;
  const say = (text, secs = 2.5) => { banner.textContent = text; banner.classList.add('on'); clearTimeout(quiet); quiet = setTimeout(() => banner.classList.remove('on'), secs * 1000); };
  const launch = async g => {
    const at = now() + clamp(+g.in || 0, 0, 10000); if (!known(g)) return Live.send({ t: 'end', end: 'left' });
    if (['fly', 'paused'].includes(sendIt.mode) && !mine) { Live.send({ t: 'end', end: 'left' }); return say('The group is taking off. Go to the menu to join them', 5); }   // busy with a flight of their own
    going = ui.d.open; ui.d.close(); for (const d of document.querySelectorAll('dialog[open]')) d.close(); $('tiltAsk').hidden = true; mine = g.level + '/' + g.length; started = true; clearSky();
    await new Promise(r => setTimeout(r, 60)); const d = day(g.length) && Daily.of(day(g.length));
    try { d ? sendIt.play(d.level, d.wing, d.motor, d.length) : sendIt.play(g.level, wing, motor, g.length); } catch (err) { console.error(err); mine = null; return Live.send({ t: 'end', end: 'left' }); }
    start = at; held = 0; count = ''; hud(true);
  };
  let started = false;   // the next 'start' is the group's own
  const inGroup = () => !!mine && !!room && Live.state !== 'off';
  News.on('start', n => {
    if (started) { started = false; told = null; return; } if (!mine) return; if (start < now()) start = 0;   // choosing other controls at the launch starts the level again, but still waits for the others
    if (n.level + '/' + n.length !== mine) { stop(); return; }   // off to fly something else
    if (told) { told = null; Live.send({ t: 'again' }); clearSky(); hud(true); }          // had another go after a crash
  });
  const stop = () => { if (mine && !told) Live.send({ t: 'end', end: 'left' }); mine = told = null; start = 0; clearSky(); hud(false); };
  News.on('result', r => { if (!mine) return; told = { t: 'end', score: r.score, time: r.time, end: r.finished ? 'finished' : 'crashed' }; Live.send(told); results(); });
  News.on('menu', () => { if (Live.state === 'off') return; stop(); hud(false); open(); });
  News.on('live joined', () => { if (mine && self && told) Live.send(told); });   // back after a drop: anything they missed

  // One line on the results: who came first, or who's still up
  const line = document.createElement('p'); line.className = 'liveLine'; line.onclick = e => { if (e.target.closest('button')) { sendIt.mode === 'crash' && open(); } };
  const TH = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
  const results = () => {
    if (!inGroup() || !told) return line.remove(); if (!line.isConnected) $('moments').append(line);
    const up = people.filter(p => p.fly === 'up' && p.here && p !== self), last = room.last?.filter(r => r.end !== 'left' && r.end !== 'lost').map(fit), i = last ? last.findIndex(r => r.seat === self?.seat) : -1;
    line.innerHTML = (last?.length > 1 ? i === 0 ? `You came first of ${last.length} in the group!` : `<b>${esc(last[0].name)}</b> came first with ${num(last[0].score)}.${i > 0 ? ` You came ${TH[i]} of ${last.length}.` : ''}` : up.length ? `${up.length === 1 ? `<b>${esc(up[0].name)}</b> is` : up.length + ' friends are'} still in the air.` : 'Everyone is down.') + ' <button class="plain">See the group</button>';
  };

  // ---- Friends in the air
  const sky = new Map();   // seat -> { list of places, offset, delay, f (the drawn pilot), world, lane, side, seen }
  const spot = seat => sky.get(seat) || sky.set(seat, { list: [], base: Infinity, wait: 350, lane: 0, slide: 0, lift: 0, last: null, seen: 0 }).get(seat);
  const clearSky = () => { for (const o of sky.values()) try { o.f?.remove(); } catch {} sky.clear(); };
  const NAMES = ['time', 'leg', 'x', 'y', 'z', 'heading', 'bank', 'swing', 'pitch', 'climbAngle', 'left', 'right', 'throttle', 'foldL', 'foldR', 'rise', 'speed', 'flags', 'score', 'progress'];
  const FLAGS = ['ground', 'up', 'crashed', 'stalled', 'fire', 'bar', 'done', 'paused', 'primed', 'out'];
  News.on('live place', d => {
    if (!mine || d[1] === self?.seat || by(d[1])?.blocked) return; const p = {}; NAMES.forEach((n, i) => { p[n] = d[i + 2]; }); FLAGS.forEach((n, i) => { p[n] = !!(p.flags & 1 << i); }); if (p.foldL + p.foldR > 2) return;
    const o = spot(d[1]), t = now(), lag = t - p.time; if (o.list.length && p.time <= o.list.at(-1).time) { if (o.list.at(-1).time - p.time < 5000) return; o.list = []; o.base = Infinity; }   // out of order, or their clock started over
    // How late places arrive varies. Draw far enough behind the newest that there is nearly always one on each side to glide between.
    o.base = Math.min(lag, o.base + 2); o.wait += (clamp(260 + (lag - o.base) * 1.3, 260, 900) - o.wait) * (lag - o.base + 260 > o.wait ? 0.5 : 0.03); o.seen = t; o.list.push(p); if (o.list.length > 14) o.list.shift();
  });
  // Where they were at a moment: gliding along a curve through the places around it. Past the newest, carry on for a moment.
  const glide = (list, t) => {
    let i = list.length - 1; while (i > 0 && list[i - 1].time > t) i--; const b = list[i], a = list[i - 1]; if (!a) return b;
    const span = b.time - a.time, k = clamp((t - a.time) / span, 0, 1), s = Flyers.blend(a, b, k); if (span > 3000 || a.leg !== b.leg || a.crashed !== b.crashed || Math.hypot(b.x - a.x, b.z - a.z) > 80) return k < 0.5 ? a : b;
    const p = list[i - 2] || a, n = list[i + 1] || b;
    for (const c of ['x', 'y', 'z']) { const va = p === a ? (b[c] - a[c]) / span : (b[c] - p[c]) / (b.time - p.time), vb = n === b ? (b[c] - a[c]) / span : (n[c] - a[c]) / (n.time - a.time), k2 = k * k, k3 = k2 * k; s[c] = (2 * k3 - 3 * k2 + 1) * a[c] + (k3 - 2 * k2 + k) * span * va + (3 * k2 - 2 * k3) * b[c] + (k3 - k2) * span * vb; }
    if (t > b.time && !b.crashed && !b.paused && !b.ground) { const on = Math.min(600, t - b.time) / span; for (const c of ['x', 'y', 'z']) s[c] = b[c] + (b[c] - a[c]) * on * (c === 'y' ? 0.5 : 1); }
    return s;
  };
  const LANE = 11.5;
  const fly = (me, leg, dt) => {
    const t = now(), C = sendIt.course, sin = Math.sin(me.heading), cos = Math.cos(me.heading), near = [];
    for (const p of people) {
      if (p === self || p.blocked || p.on !== mine || !sky.has(p.seat) && p.fly !== 'up') continue; const o = spot(p.seat);
      if (o.world !== sendIt.world || o.look !== p.look) { try { o.f?.remove(); } catch {} o.world = sendIt.world; o.look = p.look; o.f = sendIt.world.flyers.add({ ...p, ghost: false }); o.fade = 0; }
      const s = o.list.length && glide(o.list, t - o.base - o.wait), here = s && s.leg === leg && t - o.seen < (s.paused ? 60000 : 3000) && (p.fly === 'up' || s.crashed && t - o.seen < 1500);
      o.last = s || null; o.fade = clamp((o.fade || 0) + (here ? dt * 2 : -dt * 2), 0, 1); if (!s || !o.fade) { o.f.hide(); o.lane = 0; o.slide = 0; continue; }
      const dx = s.x - me.x, dz = s.z - me.z; Object.assign(o, { s, right: dx * cos + dz * sin, ahead: dx * sin - dz * cos }); near.push(o);
    }
    // Real wings can't overlap. Everyone flies the same line, so a friend right beside you is drawn a wingspan over instead: first
    // one to the right, then the left, then further out. It fades in and out with distance, and only changes this picture.
    for (const o of near) { const d = Math.abs(o.ahead); if (d > 34) o.lane = 0; else if (!o.lane && d < 30) { const want = o.right < -2 ? [-1, 1, -2, 2, -3] : [1, -1, 2, -2, 3]; o.lane = want.find(l => !near.some(n => n.lane === l)) || 3; } }
    // Only the nearest is drawn in full, and not even that one on a phone that is already struggling
    [...near].sort((a, b) => Math.abs(a.ahead) - Math.abs(b.ahead)).forEach((o, i) => { o.simple = i >= (sendIt.level > 1 ? 0 : 1); });
    for (const o of near) {
      const { s } = o, w = o.lane ? 1 - smooth(14, 30, Math.abs(o.ahead)) : 0, to = (o.lane * LANE - o.right) * w; o.slide += (to - o.slide) * Math.min(1, dt * (o.fade < 0.2 ? 60 : 2.5));
      const x = s.x + cos * o.slide, z = s.z + sin * o.slide, was = C.surface(s.x, s.z), low = C.surface(x, z), wall = Math.abs(o.slide) > 0.5 && !s.ground ? Math.max(0, low + 2.2 - s.y) : 0, y = s.ground ? s.y - was + low : s.y + Math.min(wall, 9);
      // Someone level with the camera or behind it would fill the screen, and someone inside a cliff can't be seen anyway
      const clear = smooth(-15, -6, o.ahead) * (wall > 9 ? 0.25 : 1), out = { ...s, x, y, z, fade: o.fade * clear, simple: o.simple }; o.f.fade?.(out.fade); if (out.fade < 0.02) o.f.hide(); else o.f.show(out, dt);
    }
  };

  // ---- My own place, five times a second
  let sent = 0;
  const beam = (s, leg, score, done, paused) => { const n = (v, d = 3) => +(v || 0).toFixed(d), bits = [s.ground, s.up, s.crashed, s.stalled, s.fire, s.bar > 0.3, done, paused, s.primed, s.out].reduce((all, b, i) => all | (b ? 1 << i : 0), 0); Live.place([Math.round(now()), leg, n(s.x, 2), n(s.y, 2), n(s.z, 2), n(s.heading), n(s.bank), n(s.swing), n(s.pitch), n(s.climbAngle), n(s.left, 2), n(s.right, 2), n(s.throttle, 2), n(s.foldL, 2), n(s.foldR, 2), n(s.ground ? s.rise : 1, 2), n(s.speed, 1), bits, score, n(sendIt.progress())]); };
  News.on('tick', b => {
    if (!inGroup()) return; const t = now();
    if (start) {
      // Everyone starts walking at the same moment. The wait is set again often, in case this phone stutters.
      const left = (start - t) / 1000; if (left < -0.3) { start = 0; say('Go!', 1.2); } else { if (t - held > 400 && left > 0.1) { held = t; sendIt.hold(left); } const c = String(Math.ceil(Math.max(0, left))); if (c !== count && left > 0) { count = c; if (left < 5.5) { say(left > 3.2 ? 'Everyone launches together' : c, 1.1); if (left <= 3.2) globalThis.Sound?.play('bonk'); } } }
    }
    if (t - sent > 195 && people.some(p => p !== self && p.here)) { sent = t; beam(b.s, b.leg, b.score, b.done, false); }
    try { fly(b.s, b.leg, b.dt); } catch (err) { broke(err); } if (t - counted > 400) { counted = t; tally(); }
  });
  let counted = 0, trouble = 0; const broke = err => { if (!trouble++) console.error(err); if (trouble > 30) { clearSky(); mine = null; hud(false); } };   // drawing friends must never stop a flight
  News.on('pause', () => { if (inGroup()) { const s = sendIt.state; beam(s, sendIt.leg, 0, false, true); } });
  const fly2 = document.createElement('p'); fly2.className = 'liveFly'; fly2.textContent = 'The others keep flying while you hang here.'; fly2.hidden = true; $('paused').querySelector('.row').before(fly2);

  // ---- The strip: who's where, small, at the side near the top
  const strip = document.createElement('ul'); strip.id = 'liveStrip'; strip.hidden = true; strip.setAttribute('aria-label', 'The group'); $('hud').append(strip);
  const tally = () => {
    const C = sendIt.course, long = Math.max(1, (C.finishS || 0) - (C.gap || 0)), at = sendIt.progress(), rows = people.filter(p => p !== self && p.on === mine && !p.blocked).map(p => ({ p, o: sky.get(p.seat) }));
    strip.innerHTML = rows.map(({ p, o }) => { const s = o?.last, d = s ? Math.round((s.progress - at) * long * 3.281 / 10) * 10 : 0, text = bubbles[p.seat] || (p.fly === 'done' ? p.end === 'finished' ? num(p.score) + ' points' : p.end === 'crashed' ? 'Crashed' : 'Gone' : p.fly !== 'up' ? '' : !p.here || !s || now() - o.seen > 4000 && !s.paused ? 'No signal' : s.paused ? 'Paused' : s.crashed ? 'Ouch' : Math.abs(d) < 60 ? 'close by' : `${num(Math.abs(d))} ft ${d > 0 ? 'ahead' : 'back'}`); return `<li class="${bubbles[p.seat] ? 'talks' : ''}">${p.pic}<b>${esc(p.name)}</b><span>${text}</span></li>`; }).join('');
  };
  const hud = on => { on = !!on && inGroup(); strip.hidden = $('radio').hidden = !on; fly2.hidden = !on; if (!on) { calls.hidden = true; banner.classList.remove('on'); } else tally(); };

  // ---- Radio: eight set calls, so there's nothing to type and nothing to moderate
  const radio = document.createElement('button'); radio.id = 'radio'; radio.textContent = 'Radio'; radio.hidden = true; radio.setAttribute('aria-expanded', false); $('menuBtns').prepend(radio);
  const calls = document.createElement('div'); calls.id = 'liveCalls'; calls.hidden = true; calls.innerHTML = CALLS.map((c, i) => `<button data-call="${i}">${c}</button>`).join(''); $('hud').append(calls); let shut, last = 0;
  const flip = on => { calls.hidden = !on; strip.style.visibility = on && innerWidth < innerHeight ? 'hidden' : ''; radio.setAttribute('aria-expanded', on); clearTimeout(shut); if (on) shut = setTimeout(() => flip(false), 6000); };
  radio.onclick = () => { flip(calls.hidden); radio.blur(); }; calls.onclick = e => { const b = e.target.closest('button'); if (b) { call(+b.dataset.call); flip(false); b.blur(); } };
  const talk = (seat, n) => { bubbles[seat] = CALLS[n]; clearTimeout(talk[seat]); talk[seat] = setTimeout(() => { delete bubbles[seat]; draw(); }, 3200); draw(); if (mine && !strip.hidden) tally(); };
  const call = n => { if (!CALLS[n] || !self || now() - last < 800) return; last = now(); if (!Live.send({ t: 'call', n })) return; talk(self.seat, n); if (sendIt.mode === 'fly') globalThis.Comic?.bubble(CALLS[n]); };
  News.on('live call', ({ seat, n }) => { if (!CALLS[n] || !by(seat) || by(seat).blocked) return; talk(seat, n); globalThis.Sound?.play('radio'); if (sendIt.mode === 'fly' && mine) try { sky.get(seat)?.f?.say(CALLS[n]); } catch {} });
  addEventListener('keydown', e => { if (sendIt.mode === 'fly' && inGroup() && !e.repeat && /^Digit[1-8]$/.test(e.code)) call(+e.code[5] - 1); });
  globalThis.Sound?.add('radio', (n, t) => { n.hiss(t, 0.09, 2600, 1700, { vol: 0.16 }); n.tone(t + 0.08, [[0, 1250], [0.08, 1250]], { type: 'square', vol: 0.05 }); });

  // ---- News from the room
  News.on('blocked', () => { if (!room) return; News.tell('live room', room); for (const p of people) if (p.blocked) { try { sky.get(p.seat)?.f?.remove(); } catch {} sky.delete(p.seat); delete bubbles[p.seat]; } draw(); });
  News.on('live room', r => {
    const was = people; room = r; people = r.people.map(fit); for (const p of people) { p.look = [p.name, p.avatar, p.helmet, p.suit, p.wing, p.motor, JSON.stringify(p.paint)].join('|'); p.pic = was.find(o => o.look === p.look)?.pic || face(p); } self = by(r.you) || null; leads = r.lead === r.you;
    for (const [seat, o] of sky) if (!by(seat)) { try { o.f?.remove(); } catch {} sky.delete(seat); }
    if (mine && sendIt.mode === 'fly') for (const p of people) { const o = was.find(w => w.seat === p.seat); if (o && p !== self && !p.blocked && o.fly === 'up' && p.fly === 'done') say(p.end === 'finished' ? `${p.name} is down with ${num(p.score)}` : p.end === 'crashed' ? `${p.name} crashed at ${num(p.score)}` : `${p.name} headed back`); }
    draw(); if (told) results();
  });
  News.on('live go', launch); News.on('live state', ({ state }) => { draw(); if (state === 'full' || state === 'elsewhere' || state === 'out') { mine = null; clearSky(); hud(false); } });
  // Someone who tapped a group link, or came back to one, goes straight to the meeting place
  addEventListener('load', () => setTimeout(() => { if (Live.waiting && sendIt?.mode === 'menu') open(); }, 300));
}
