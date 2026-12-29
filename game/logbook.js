// The pilot's logbook: what every flight adds up to, the last flights with remarks, and a jacket full of patches (drawn in
// patches.js). It only listens. It never adds points, so scores, gear and leaderboards don't know it exists.
//
// To add a patch: a picture in ART in patches.js, a line in PATCHES here, and a give('id') where it's earned.
//   name    on the ribbon and in the list          how     what it takes, shown from the start
//   clue    instead of `how` for a secret: a hint. `how` shows once it's earned
//   group   'place', 'feat' or 'secret'            goal    [how far along, out of how many], for patches that add up
globalThis.Logbook = (() => {
  const KEY = 'sendit-logbook', FLIGHTS = 'sendit-flights', MILE = 1609.34, num = n => Math.round(n).toLocaleString('en-US'), today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  const PLACES = ['river', 'mountains', 'dunes', 'beach', 'iceland', 'farm', 'canyon', 'flyin', 'towers'], FINDS = ['ufo', 'yetling', 'lamp', 'bottle', 'puffling', 'needle', 'fossil', 'ladder', 'hermit'];
  const place = (name, where) => ({ group: 'place', name, how: `Finish ${where} without restarting. Cross-country earns a gold edge.` });
  const PATCHES = {
    river: place('River rat', 'the river'), mountains: place('Yeti country', 'the mountains'), dunes: place('Sand everywhere', 'the dunes'), beach: place('Salty', 'the beach'), iceland: place('Fire and ice', 'Iceland'),
    farm: place('Crop inspector', 'the farm'), canyon: place('Rim to rim', 'the canyon'), flyin: place('Happy camper', 'the fly-in'), towers: place('Tower hopper', 'the towers'),
    world: { group: 'feat', name: 'World tour', how: 'Earn the patch of all nine places.', goal: () => [PLACES.filter(p => me.got[p]).length, 9] },
    butter: { group: 'feat', name: 'Butter bar', how: 'Make three soft landings in a row.' }, bullseye: { group: 'feat', name: 'Bullseye', how: 'Land in the middle of the fly-in\'s target.' },
    deadstick: { group: 'feat', name: 'Dead stick', how: 'The motor quits. Land softly anyway.' }, reserve: { group: 'feat', name: 'Plan B', how: 'Come down under your reserve.' },
    hosed: { group: 'feat', name: 'Hosed', how: 'Put out a burning wing with the fire hose.' }, phew: { group: 'feat', name: 'It\'s fine', how: 'Fold or stall the wing, then finish that same flight.' },
    clean: { group: 'feat', name: 'No crumbs', how: 'Hit 100 diamonds without a miss.' }, pinks: { group: 'feat', name: 'Pretty in pink', how: 'Get every pink diamond in one classic or cross-country flight.' },
    paint: { group: 'feat', name: 'Paint swapper', how: 'Chain five close calls.' }, rolls: { group: 'feat', name: 'Barrel of laughs', how: 'Do three barrel rolls in one flight.' }, whip: { group: 'feat', name: 'Windshield wiper', how: 'Do six wingovers in one flight.' },
    socks: { group: 'feat', name: 'Wet socks', how: 'Drag your feet for 15 seconds in one flight.' }, resoled: { group: 'feat', name: 'Resoled', how: 'Drag your feet for a whole mile, all flights together.', goal: () => [sum('d') / MILE, 1] },
    polite: { group: 'feat', name: 'Good neighbor', how: 'Hop over ten quiet neighbors.', goal: () => [sum('n'), 10] }, tips: { group: 'feat', name: 'Tip top', how: 'Touch wingtips with five pilots.', goal: () => [sum('w'), 5] },
    hangar: { group: 'feat', name: 'Full hangar', how: 'Finish with every wing and every motor.', goal: () => { const all = [...Object.keys(GEAR.wings), ...Object.keys(GEAR.motors)]; return [all.filter(g => me.seen.gear.includes(g)).length, all.length]; } },
    regular: { group: 'feat', name: 'The regular', how: 'Finish the daily flight on seven different days.', goal: () => [me.seen.days.length, 7] },
    hundred: { group: 'feat', name: 'Hundred mile club', how: 'Fly 100 miles, all flights together.', goal: () => [sum('m') / MILE, 100] }, dummy: { group: 'feat', name: 'Test dummy', how: 'Crash 50 times. For science.', goal: () => [sum('c'), 50] },
    duck: { group: 'secret', name: 'Odd duck', how: 'Found a rubber duck. There\'s one in every place.', clue: 'Something yellow, and it isn\'t a diamond.' },
    ducks: { group: 'secret', name: 'Quack pack', how: 'Found the rubber duck in all nine places.', clue: 'Nine places. Nine of them.', goal: () => [me.seen.ducks.length, 9] },
    ufo: { group: 'secret', name: 'Abducted', how: 'Got borrowed over the river, and returned.', clue: 'River. Follow the light, away from the route.' }, yetling: { group: 'secret', name: 'Snow me', how: 'Met the snow pilot, and who built it.', clue: 'Mountains. Someone built a you.' },
    lamp: { group: 'secret', name: 'Glitter forever', how: 'Made a wish in the dunes.', clue: 'Dunes. Look for a lamp nobody needs in daylight.' }, bottle: { group: 'secret', name: 'You\'ve got mail', how: 'Read the message off the beach.', clue: 'Beach. Someone out there wrote to you.' },
    puffling: { group: 'secret', name: 'Wingman', how: 'Flew with the smallest pilot in Iceland.', clue: 'Iceland. Not every pilot here is tall.' }, needle: { group: 'secret', name: 'Found it', how: 'Found the needle in the haystack.', clue: 'Farm. It really is in there.' },
    fossil: { group: 'secret', name: 'Old school', how: 'Paid respects to the first pilot.', clue: 'Canyon. The sport is older than you think.' }, ladder: { group: 'secret', name: 'The big ladder', how: 'Found out who took the big ladder.', clue: 'Fly-in. Listen to the loudspeaker.' },
    hermit: { group: 'secret', name: 'Parawaiting', how: 'Met the pilot still waiting for wind.', clue: 'Towers. Some pilots never launch.' }, goose: { group: 'secret', name: 'One of us', how: 'Led the geese as a goose.', clue: 'The geese want a leader who understands them.' },
    bones: { group: 'secret', name: 'Nothing to break', how: 'Crashed five times as Mort.', clue: 'Crashing is easier without skin.', goal: () => [sum('x'), 5] }, dawn: { group: 'secret', name: 'Dawn patrol', how: 'Took off between 5 and 7 in the morning.', clue: 'The air is best when your alarm is worst.' },
    banned: { group: 'secret', name: 'Banned for life', how: 'Woke up ten neighbors.', clue: 'Ten angry letters.', goal: () => [sum('a'), 10] }, couch: { group: 'secret', name: 'Couch pilot', how: 'Flew and crashed without touching a thing.', clue: 'Do nothing. Do it well.' },
    wait: { group: 'secret', name: 'Not today', how: 'Paused for two whole minutes, waiting for better wind.', clue: 'It might get better. Give it a couple of minutes.' }
  };
  const ALL = Object.keys(PATCHES);

  // What's kept. `by` has one block of counts for each device, and a device only ever adds to its own, so two phones merge
  // without losing or doubling anything: the bigger number wins, block by block. See all() and merge().
  //   f flights, t seconds in the air, m meters, c crashes, s swims, b soft landings, l good ones, k hard ones, r reserves, d meters
  //   of foot drag, g diamonds, n neighbors spared, a neighbors woken, w wingtip touches, u fuel in thousandths of a gallon,
  //   p seconds paused, q times the motor quit, h geese, x crashes as Mort
  const COUNTS = 'ftmcsblkrdgnawupqhx', BEST = ['long', 'high', 'fast', 'far', 'score'], SEEN = { ducks: PLACES, gear: null, days: null, gold: PLACES };
  const whole = (n, most = 1e9) => Math.min(most, Math.max(0, Math.floor(Number(n) || 0))), own = (o, k) => o && Object.hasOwn(o, k) ? o[k] : undefined;
  const fit = o => ({
    id: /^[a-z0-9]{4,8}$/.test(own(o, 'id')) ? o.id : Math.random().toString(36).slice(2, 8).padEnd(4, '0'), row: whole(own(o, 'row'), 9), ride: own(o, 'ride') !== false,
    by: Object.fromEntries(Object.entries(own(o, 'by') || {}).filter(([k, v]) => /^[a-z0-9]{4,8}$/.test(k) && v && typeof v === 'object').slice(0, 40).map(([k, v]) => [k, Object.fromEntries([...COUNTS].map(c => [c, whole(own(v, c))]).filter(([, n]) => n))])),
    best: Object.fromEntries(BEST.map(k => [k, whole(own(own(o, 'best'), k), 1e6)]).filter(([, n]) => n)), got: Object.fromEntries(ALL.map(k => [k, whole(own(own(o, 'got'), k), 99999)]).filter(([, n]) => n)),
    seen: Object.fromEntries(Object.entries(SEEN).map(([k, known]) => { const list = own(own(o, 'seen'), k); return [k, [...new Set((Array.isArray(list) ? list : []).filter(x => typeof x === 'string' && (known ? known.includes(x) : k === 'days' ? /^\d{4}-\d\d-\d\d$/.test(x) : x in GEAR.wings || x in GEAR.motors)))].slice(0, k === 'days' ? 7 : 40)]; })), fresh: (Array.isArray(own(o, 'fresh')) ? o.fresh : []).filter(k => ALL.includes(k))
  });
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  let me = fit(load(KEY, null)), flights = (list => Array.isArray(list) ? list.filter(f => f && typeof f === 'object').slice(0, 20) : [])(load(FLIGHTS, [])), dirty = false;
  const mine = () => me.by[me.id] ||= {}, plus = (k, n = 1) => { const m = mine(); m[k] = (m[k] || 0) + n; dirty = true; }, sum = k => Object.values(me.by).reduce((n, b) => n + (b[k] || 0), 0), most = (k, n) => { if (n > (me.best[k] || 0)) me.best[k] = Math.floor(n); };
  const save = () => { if (!dirty) return; dirty = false; try { const o = { ...me, by: { ...me.by, [me.id]: Object.fromEntries(Object.entries(mine()).map(([k, n]) => [k, Math.floor(n)])) } }; localStorage.setItem(KEY, JSON.stringify(o)); localStorage.setItem(FLIGHTS, JSON.stringify(flights)); } catch {} News.tell('logbook'); };

  // ---- Earning patches. Only while a flight is on: a clip being filmed plays the same news again.
  let flight = null, won = [], line = [];
  const give = id => { if (me.got[id] || !PATCHES[id]) return; me.got[id] = today(); me.fresh = [...me.fresh, id]; dirty = true; won.push(id); line.push(id); if (PLACES.includes(id)) totals(); };
  const totals = () => { for (const id of ALL) if (!me.got[id] && PATCHES[id].goal) { const [n, of] = PATCHES[id].goal(); if (n >= of) give(id); } };
  const add = (list, x, cap = 40) => { if (!me.seen[list].includes(x) && me.seen[list].length < cap) { me.seen[list].push(x); dirty = true; } };
  const real = () => flight && !flight.free;

  News.on('start', e => { close('left'); const hour = new Date().getHours(); flight = { ...e, free: !!LEVELS[e.level]?.free, t: 0, m: 0, high: 0, fast: 0, drag: 0, pinks: 0, folded: false, early: hour >= 5 && hour < 7, n: 0 }; won = []; line = []; });
  News.on('tick', ({ s, dt, score }) => {
    const f = flight; if (!f) return; f.score = score; if (line.length) announce();
    if (s.ground || s.crashed) return; f.t += dt; f.m += s.speed * dt; f.fast = Math.max(f.fast, s.speed); plus('t', dt); plus('m', s.speed * dt); plus('u', (0.35 + 1.1 * s.throttle) * dt / 3.6);
    if (++f.n % 12 === 0) f.high = Math.max(f.high, s.y - Flight.FEET - globalThis.sendIt.course.surface(s.x, s.z));
  });
  News.on('flight', ({ event }) => { if (!flight) return; if (event === 'collapse' || event === 'stall') flight.folded = true; if (event === 'takeoff' && flight.early) give('dawn'); });
  News.on('gem', e => { if (!flight) return; plus('g'); if (!real()) return; if (e.wing) flight.pinks++; if (e.streak >= 100) give('clean'); const all = globalThis.sendIt.course.wingGems?.length; if (all && flight.pinks >= all && !flight.restarted && !flight.daily && flight.length !== 'short') give('pinks'); });
  News.on('drag', ({ secs }) => { if (!flight) return; flight.drag += secs; plus('d', secs * (globalThis.sendIt.state?.speed || 9)); if (flight.drag >= 15) give('socks'); if (sum('d') >= MILE) give('resoled'); });
  News.on('trick', ({ name, times }) => { if (!real()) return; if (name === 'Barrel roll' && times >= 3) give('rolls'); if (name === 'Wingover' && times >= 6) give('whip'); });
  News.on('closecall', ({ chain }) => { if (real() && chain >= 5) give('paint'); });
  News.on('neighbor', ({ nice }) => { if (!flight) return; plus(nice ? 'n' : 'a'); totals(); });
  News.on('wingtip', () => { if (!flight) return; plus('w'); totals(); });
  News.on('hose', ({ saved }) => { if (!flight) return; if (saved) give('hosed'); });
  News.on('reserve', () => { if (!flight) return; plus('r'); flight.reserve = true; give('reserve'); });
  News.on('engine out', () => { if (!flight) return; plus('q'); flight.quit = true; });
  News.on('engine landing', ({ how }) => { if (!flight) return; if (how === 'butter') give('deadstick'); });
  News.on('honk', (e = {}) => { if (!flight || !e.many) return; plus('h'); if (Player.get().avatar === 'gerald') give('goose'); });
  News.on('secret', ({ id, level }) => { if (!flight) return; if (id === 'duck') { add('ducks', level); give('duck'); totals(); } else give(id); if (id !== 'duck') flight.secret = id; });
  News.on('crash', ({ why }) => { if (!flight) return; plus('c'); if (why === 'splash') plus('s'); flight.why = why; if (Player.get().avatar === 'mort') plus('x'); totals(); });
  News.on('landing', ({ how, points }) => {
    if (!flight || how === 'crash') { if (flight) me.row = 0; return; } flight.how = how; plus({ butter: 'b', landed: 'l', thump: 'k' }[how] || 'k');
    me.row = how === 'butter' ? me.row + 1 : 0; if (me.row >= 3) give('butter'); if (flight.level === 'flyin' && points === { butter: 250, landed: 175, thump: 125 }[how]) give('bullseye');
  });
  // Waiting on the ground is part of the sport, so the pause screen counts too
  let paused = 0; News.on('pause', () => { paused = Date.now(); save(); }); const waited = () => { if (!paused) return; const secs = Math.min(36e2, (Date.now() - paused) / 1000); paused = 0; plus('p', secs); if (secs >= 120) give('wait'); }; News.on('resume', waited);

  // The end of a flight, however it ended
  const close = (end, r) => {
    const f = flight; waited(); if (!f) return; flight = null; if (f.t < 3 && end === 'left') { save(); return; } plus('f');
    most('long', f.t); most('high', f.high * 3.281); most('fast', f.fast * 2.237); most('far', f.m); if (!f.free) most('score', f.score || 0);
    if (end === 'finished' && !f.free) {
      if (!f.restarted && !f.daily) { give(f.level); if (f.length === 'long' && PLACES.includes(f.level)) { if (!me.seen.gold.includes(f.level)) { if (!won.includes(f.level)) won.push(f.level); if (!me.fresh.includes(f.level)) me.fresh.push(f.level); } add('gold', f.level); } }
      if (f.folded && !f.restarted) give('phew'); if (!f.daily) { add('gear', f.wing); add('gear', f.motor); } else add('days', f.daily, 7);
    }
    if (end === 'crashed' && !f.free && !f.restarted && !f.score && f.t > 4) give('couch');
    totals();
    flights = [{ d: today(), l: f.level, n: f.daily ? 'daily' : f.length, w: f.wing, o: f.motor, t: Math.round(f.t), m: Math.round(f.m), s: Math.round(f.score || 0), r: remark(f, end) }, ...flights].slice(0, 20); dirty = true; save();
  };
  News.on('result', r => { close(r.finished ? 'finished' : 'crashed', r); results(); draw(); });
  News.on('menu', () => { close('left'); draw(); }); globalThis.addEventListener?.('pagehide', save);

  // ---- Remarks, for the last column of any proper logbook
  const REMARKS = {
    secret: ['Saw something. Won\'t say what.', 'Nobody will believe this one.', 'Took a detour. Worth it.'], reserve: ['Reserve works. Laundry done.', 'Repack needed. Also a snack.', 'Came down slowly, thinking about choices.'], splash: ['Motor is clean now.', 'Water: wet. Confirmed.', 'Bag of rice ordered. Large.'],
    stall: ['Held both brakes. Wing resigned.', 'Learned about airflow.'], collapse: ['Wing folded itself. Badly.', 'Brakes on speed bar. Never again. Again.'], crash: ['Landed. Technically.', 'Prop ordered.', 'Ground found. Exactly where I left it.', 'Good flight until the end part.', 'Nobody filmed it. Good.', 'Walked back. Told no one.', 'Cage is now more of an oval.'],
    butter: ['Butter. Nobody was watching.', 'Greased it. Looked around. No one.', 'Landing of the year. Again.'], landed: ['On my feet. Mostly.', 'Good landing. Will use it again.', 'Stood it up. Acted casual.'], thump: ['Knees have asked for a meeting.', 'Firm. Let\'s call it firm.', 'Shorter now, by an inch.'], quit: ['Motor quit. I did not.', 'Glider pilot for a minute.'], left: ['Went home early. Wind felt weird.', 'Turned around for pancakes.', 'Cut it short. Forgot the stove.'], finished: ['Uneventful. Suspicious.', 'Would fly again.']
  };
  const remark = (f, end) => { const key = f.secret ? 'secret' : f.reserve ? 'reserve' : end === 'left' ? 'left' : end === 'crashed' || !f.how && f.why ? REMARKS[f.why] ? f.why : 'crash' : f.quit ? 'quit' : f.how || 'finished', list = REMARKS[key], last = flights[0]?.r, from = list.filter(t => t !== last); return from[Math.floor(Math.random() * from.length)]; };

  // ---- The numbers page: [what, how much, a remark]
  const time = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${m} min` : m ? `${m} min` : `${s} sec`; }, miles = m => { const n = m / MILE; return n < 0.1 ? `${num(m * 3.281)} ft` : `${n < 100 ? n.toFixed(1) : num(n)} mi`; }, many = (n, one, more = one + 's') => `${num(n)} ${n === 1 ? one : more}`;
  const HOW_FAR = [[0, 'Around the field'], [1, 'To the gas station'], [5, 'To the good breakfast place'], [26.2, 'A marathon, sitting down'], [62, 'As far away as space'], [100, 'Hundred mile club'], [277, 'The length of the Grand Canyon'], [800, 'Clear across Texas'], [2800, 'Coast to coast'], [24901, 'Around the world']];
  const numbers = () => {
    const c = sum('c'), land = sum('b') + sum('l') + sum('k'), t = sum('t'), m = sum('m') / MILE, drag = sum('d'), fuel = sum('u') / 1000, b = me.best;
    return [
      ['Flights', num(Math.max(sum('f'), Progress.get().flights || 0)), land ? `${many(land, 'landing')} on purpose` : 'Landings on purpose: soon'], ['Airtime', time(t), `${time(t * 9)} spent telling people about it`], ['Distance', miles(sum('m')), HOW_FAR.filter(([n]) => m >= n).at(-1)[1]],
      ['Fuel burned', `${fuel < 10 ? fuel.toFixed(1) : num(fuel)} gal`, 'The smell is free'], ['Props owed', num(c), c ? 'One for each crash' : 'Give it time'], ['Reserves thrown', num(sum('r')), sum('r') ? 'It works!' : 'Still packed. Good.'],
      ['Feet dragged', miles(drag), `${(drag / MILE * 1.5).toFixed(1)} pairs of boots`], ['Unplanned swims', num(sum('s')), sum('s') ? 'Motors don\'t float' : 'Dry so far'], ['Soft landings', num(sum('b')), `${many(sum('k'), 'hard one')}, says your knees`],
      ['Diamonds', num(sum('g')), 'Can\'t be sold'], ['Neighbors spared', num(sum('n')), `${num(sum('a'))} woken up`], ['Motor failures', num(sum('q')), 'It ran great in the garage'],
      ['Highest', b.high ? `${num(b.high)} ft` : '-', 'Above the ground, on purpose'], ['Fastest', b.fast ? `${num(b.fast)} mph` : '-', 'Bugs in teeth: likely'], ['Longest flight', b.long ? time(b.long) : '-', b.far ? miles(b.far) : ''], ['Parawaiting', time(sum('p')), 'Time on the pause screen']
    ];
  };

  // ---- What the player sees
  const doc = globalThis.document, $ = id => doc.getElementById(id), html = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), date = d => new Date(d * 864e5).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }), gold = id => me.seen.gold.includes(id);
  const count = () => ALL.filter(id => me.got[id]).length, show = (id, size) => me.got[id] ? Patches.src(id, size, { name: PATCHES[id].name, gold: gold(id) }) : Patches.src(id, size, { hidden: PATCHES[id].group === 'secret' ? 'secret' : 'ghost' });
  let row, sheet, tab = 'patches', hide, job = 0;
  // In flight: the strip that finished goals use, once it's free. Anything still waiting shows on the results instead.
  const announce = () => {
    const strip = $('goalToast'); if (!strip || strip.classList.contains('on') || $('msg').classList.contains('on') && globalThis.sendIt.state?.crashed) return; const id = line.shift();
    strip.innerHTML = `<img class="patchPic" alt="" src="${show(id, 132)}"><span>New patch: ${html(PATCHES[id].name)}</span>`; strip.classList.remove('on'); void strip.offsetWidth; strip.classList.add('on'); clearTimeout(hide); hide = setTimeout(() => { if (strip.querySelector('.patchPic')) strip.classList.remove('on'); }, 3000); globalThis.Sound?.play('unlock');
  };
  const results = () => {
    $('patchNews')?.remove(); line = []; if (!won.length) return; const b = doc.createElement('button'), list = [...new Set(won)]; b.id = 'patchNews';
    b.innerHTML = list.slice(0, 4).map(id => `<img alt="" src="${show(id, 132)}">`).join('') + `<span>${list.length > 1 ? `${list.length} new patches` : `${gold(list[0]) && me.got[list[0]] !== today() ? 'Gold edge' : 'New patch'}: ${html(PATCHES[list[0]].name)}`}</span>`; b.onclick = () => open(list.length > 1 ? null : list[0]); $('moments').append(b);
  };
  const draw = () => { if (!row) return; const f = Math.max(sum('f'), Progress.get().flights || 0), n = me.fresh.length; row.innerHTML = `<b>Logbook</b><span>${many(f, 'flight')}, ${count()} of ${ALL.length} patches${n ? ` <em>${n} new</em>` : ''}</span>`; };

  const TABS = [['patches', 'Patches'], ['numbers', 'Numbers'], ['flights', 'Flights']], GROUPS = [['place', 'Places'], ['feat', 'Feats'], ['secret', 'Secrets']];
  const cell = id => { const P = PATCHES[id], got = me.got[id]; return `<button data-patch="${id}" class="${got ? 'got' : ''}"><img alt=""><span>${got || P.group !== 'secret' ? html(P.name) : 'Secret'}</span>${me.fresh.includes(id) ? '<em>New</em>' : ''}</button>`; };
  const fill = () => {
    const body = sheet.querySelector('.body'); sheet.dataset.tab = tab; for (const b of sheet.querySelectorAll('[role=tab]')) b.setAttribute('aria-selected', b.dataset.tab === tab); body.scrollTop = 0; job++;
    if (tab === 'patches') {
      body.innerHTML = GROUPS.map(([g, title]) => { const ids = ALL.filter(id => PATCHES[id].group === g); return `<h3>${title} <span>${ids.filter(id => me.got[id]).length} of ${ids.length}</span></h3><div class="jacket">${ids.map(cell).join('')}</div>`; }).join('') + (count() ? '<div class="row"><button data-share="jacket">Share my patches</button></div>' : '');
      // Sewing takes a moment, so it's done a few at a time while the page is already up
      const now = job, wait = [...body.querySelectorAll('[data-patch]')].sort((a, b) => b.classList.contains('got') - a.classList.contains('got') && 0), next = () => { if (now !== job || !sheet.open) return; const end = performance.now() + 9; do { const b = wait.shift(); if (!b) return; b.firstChild.src = show(b.dataset.patch, 200); } while (performance.now() < end); requestAnimationFrame(next); }; requestAnimationFrame(next);
    }
    if (tab === 'numbers') body.innerHTML = `<div class="numbers">${numbers().map(([a, b, c]) => `<div><span>${a}</span><b>${b}</b><i>${html(c)}</i></div>`).join('')}</div><div class="row"><button data-share="page">Share this page</button></div>`;
    if (tab === 'flights') body.innerHTML = flights.length ? `<ol class="flights">${flights.map(f => `<li><div><b>${html(LEVELS[f.l]?.name || 'Somewhere')}</b><span>${{ short: 'Short', long: 'Cross-country', daily: 'Daily', first: 'First flight' }[f.n] || ''}</span><time>${date(whole(f.d))}</time></div><p>${html(GEAR.wings[f.w]?.name || '')}, ${time(whole(f.t))}, ${miles(whole(f.m))}${f.s ? `, ${num(whole(f.s))} points` : ''}</p><p class="remark">${html(f.r || '')}</p></li>`).join('')}</ol><p class="small">Your last 20 flights, kept on this device.</p>` : '<p class="small">Nothing yet. Go fly, and it writes itself.</p>';
  };
  const detail = id => {
    const P = PATCHES[id], got = me.got[id], secret = P.group === 'secret', goal = P.goal?.(), body = sheet.querySelector('.body'), ducks = id === 'duck' || id === 'ducks'; job++; sheet.dataset.tab = 'one'; me.fresh = me.fresh.filter(k => k !== id); dirty = true;
    body.innerHTML = `<div class="one"><img alt="${html(got ? P.name + ' patch' : 'Not earned yet')}" src="${show(id, 560)}"><div><h3>${got || !secret ? html(P.name) : 'A secret'}</h3><p>${html(secret && !got ? P.clue : P.how)}</p>${got ? `<p class="small">Earned ${date(got)}${gold(id) ? ', with a gold edge' : ''}</p>` : ''}${goal && (!got || id === 'duck') ? `<p class="far"><i><u style="width:${Math.min(100, goal[0] / goal[1] * 100)}%"></u></i>${goal[1] < 2 ? Math.floor(goal[0] * 100) + '%' : `${num(Math.floor(Math.min(goal[0], goal[1])))} of ${goal[1]}`}</p>` : ''}
      ${id === 'ducks' && got ? `<p>A duck now rides on your motor.</p>` : ''}<div class="row">${got ? '<button class="go" data-share="patch">Share</button>' : ''}${id === 'ducks' && got ? `<button data-ride aria-pressed="${me.ride}">Duck: ${me.ride ? 'on' : 'off'}</button>` : ''}<button data-back>All patches</button></div>${ducks && got ? `<p class="ponds">${PLACES.map(p => `<span class="${me.seen.ducks.includes(p) ? 'got' : ''}">${html(LEVELS[p]?.name || p)}</span>`).join('')}</p>` : ''}</div></div>`;
    body.scrollTop = 0; body.dataset.id = id; save(); draw();
  };
  const open = id => { if (!sheet.open) sheet.showModal(); if (id) { tab = 'patches'; detail(id); } else fill(); };

  // ---- Pictures to send. A secret's picture never says how.
  const W = 1080, INK = '#22304a', PAPER = '#fbf0d9', BIG = '"Bowlby One",Impact,sans-serif', TEXT = 'Figtree,system-ui,sans-serif', who = () => { const p = Player.get(); return p.name || Avatar.get(p.avatar).name; };
  const canvas = async () => { await Promise.all([doc.fonts?.load(`400 40px "Bowlby One"`), doc.fonts?.load('700 40px Figtree')]).catch(() => {}); const c = doc.createElement('canvas'); c.width = c.height = W; return [c, c.getContext('2d')]; }, jpg = c => new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.9));
  const words = (g, text, font, size, weight, x, y, wide, color, most = 2) => { let lines; for (; ; size -= 2) { g.font = `${weight} ${size}px ${font}`; lines = ['']; for (const w of text.split(' ')) { const t = (lines.at(-1) + ' ' + w).trim(); if (g.measureText(t).width > wide && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; } if (size < 20 || lines.length <= most && lines.every(l => g.measureText(l).width <= wide)) break; } g.fillStyle = color; for (const l of lines) { g.fillText(l, x, y); y += size * 1.18; } return y; };
  const denim = g => { g.fillStyle = '#4a628c'; g.fillRect(0, 0, W, W); g.lineWidth = 2; for (let i = -W; i < W * 2; i += 7) { g.strokeStyle = i % 3 ? 'rgba(255,255,255,.07)' : 'rgba(10,18,40,.13)'; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + W * 0.55, W); g.stroke(); } g.setLineDash([26, 15]); g.lineWidth = 6; g.strokeStyle = '#efb878'; g.strokeRect(32, 32, W - 64, W - 64); g.setLineDash([]); };
  const title = (g, x, y, size) => { g.save(); g.translate(x, y); g.rotate(-0.035); g.textAlign = 'left'; g.font = `400 ${size}px ${BIG}`; g.lineJoin = 'round'; g.lineWidth = size * 0.28; g.strokeStyle = INK; g.strokeText('Send It', 0, 0); g.fillStyle = '#fff'; g.fillText('Send It', 0, 0); g.restore(); };
  const patchCard = async id => { const [c, g] = await canvas(), P = PATCHES[id]; denim(g); g.drawImage(Patches.draw(id, 800, { name: P.name, gold: gold(id) }), 140, 92); g.textAlign = 'center'; words(g, P.group === 'secret' ? 'Secret patch. I\'m not telling how.' : P.how.replace(/ Cross-country.*/, ''), TEXT, 42, 700, W / 2, 908, 880, '#fff'); g.textAlign = 'right'; words(g, `Earned by ${who()}`, TEXT, 32, 700, W - 70, 1020, 560, '#dfe6ee', 1); title(g, 66, 1022, 50); return jpg(c); };
  const jacketCard = async () => {
    const [c, g] = await canvas(), ids = ALL.filter(id => me.got[id]), n = ids.length, wide = Math.max(1, Math.ceil(Math.sqrt(n * 1.15))), high = Math.ceil(n / wide), size = Math.min(940 / wide, 790 / high, 460), left = (W - wide * size) / 2, top = 165 + (790 - high * size) / 2; denim(g); title(g, 66, 128, 64);
    g.textAlign = 'right'; words(g, `${who()}: ${n} of ${ALL.length} patches`, TEXT, 38, 700, W - 70, 116, 560, '#fff', 1); ids.forEach((id, i) => { const y = Math.floor(i / wide), last = y === high - 1 ? (wide * high - n) * size / 2 : 0; g.save(); g.translate(left + last + (i % wide + 0.5) * size, top + (y + 0.5) * size); g.rotate(((i * 37) % 9 - 4) * 0.012); g.drawImage(Patches.draw(id, Math.round(size * 0.94), { name: PATCHES[id].name, gold: gold(id) }), -size * 0.47, -size * 0.47); g.restore(); });
    g.textAlign = 'center'; const s = ids.filter(id => PATCHES[id].group === 'secret').length; words(g, s ? `${many(s, 'secret')} found. Ask me about ${s === 1 ? 'it' : 'them'}.` : 'Every one earned the hard way.', TEXT, 34, 700, W / 2, 1012, 800, '#dfe6ee', 1); return jpg(c);
  };
  const pageCard = async () => {
    const [c, g] = await canvas(); g.fillStyle = PAPER; g.fillRect(0, 0, W, W); g.fillStyle = '#d9573f'; g.fillRect(0, 0, W, 150); g.fillStyle = INK; g.fillRect(0, 146, W, 8); title(g, 50, 106, 66); g.textAlign = 'right'; words(g, `${who()}'s logbook`, BIG, 40, 400, W - 50, 98, 600, '#fff', 1);
    const list = numbers().slice(0, 12), H = 62; g.strokeStyle = '#8fb4d8'; g.lineWidth = 2; g.textAlign = 'left'; list.forEach(([a, b, note], i) => { const y = 208 + i * H; words(g, a, TEXT, 32, 700, 60, y, 270, INK, 1); g.fillStyle = '#c4462f'; words(g, b, BIG, 32, 400, 340, y, 240, '#c4462f', 1); words(g, note, TEXT, 28, 500, 600, y, 430, '#4b5674', 1); g.beginPath(); g.moveTo(40, y + 20); g.lineTo(W - 40, y + 20); g.stroke(); });
    const last = ALL.filter(id => me.got[id]).sort((a, b) => me.got[b] - me.got[a]).slice(0, 9); g.textAlign = 'center'; if (last.length) last.forEach((id, i) => g.drawImage(Patches.draw(id, 108, { name: PATCHES[id].name, gold: gold(id) }), W / 2 + (i - last.length / 2) * 112, 938)); else words(g, 'Patches: working on it', TEXT, 32, 700, W / 2, 1030, 800, INK, 1); return jpg(c);
  };
  const send = (kind, id) => {
    const P = PATCHES[id], what = { patch: () => ({ title: P.name, make: () => patchCard(id), words: P.group === 'secret' ? `I found a secret in Send It: "${P.name}". Not telling where.` : `I earned the "${P.name}" patch in Send It.` }), jacket: () => ({ title: 'Look at that jacket', make: jacketCard, words: `${count()} of ${ALL.length} patches in Send It. Some of them are secret.` }), page: () => ({ title: 'For the record', make: pageCard, words: `My Send It logbook: ${many(Math.max(sum('f'), Progress.get().flights || 0), 'flight')}, ${miles(sum('m'))}, ${many(sum('c'), 'prop')} owed.` }) }[kind]();
    globalThis.Share?.show?.(what);
  };

  // ---- Every duck found: one rides on top of the motor from then on
  let rider = null, home = null;
  const ride = () => {
    const w = globalThis.sendIt?.world, P = w?.pilot; if (!P?.pilot || !w.kit) return; const on = me.ride && me.got.ducks; if (!on) { rider?.removeFromParent(); rider = home = null; return; } if (rider?.parent === P.pilot && home === w) return;
    if (home !== w || !rider) { const C = Cast({ ...w.kit, bake: w.kit.bake || (() => {}) }), Y = 0xf9cf3f, box = new w.kit.T.Group(); C.model(box, [[C.ball(0.2, 1, 0.78, 1.25, 1), Y, 0, 0, 0], [C.ball(0.13), Y, 0, 0.2, -0.1], [C.ball(0.06, 1.3, 0.45, 1.3), 0xf08a2e, 0, 0.19, -0.24], [C.cone(0.1, 0.18, 5), Y, 0, 0.1, 0.24, 0.7]]); rider = box; home = w; }
    const cage = GEAR.motors[globalThis.sendIt.state?.motor && Object.keys(GEAR.motors).find(k => GEAR.motors[k] === globalThis.sendIt.state.motor)]?.look?.cage || 0.86; rider.position.set(cage * 0.66, 0.42 + cage * 0.75 + 0.14, 0.67); rider.rotation.z = -0.35; P.pilot.add(rider);
  };
  News.on('drawn', ride); News.on('menu', ride); News.on('start', ride);

  const build = () => {
    row = doc.createElement('button'); row.id = 'logRow'; row.setAttribute('aria-haspopup', 'dialog'); $('extras').append(row); row.onclick = () => open();
    sheet = doc.createElement('dialog'); sheet.id = 'logbook'; sheet.setAttribute('aria-labelledby', 'logbookT'); sheet.innerHTML = `<header><h2 id="logbookT" tabindex="-1" autofocus>Logbook</h2><nav role="tablist" aria-label="Logbook">${TABS.map(([id, t]) => `<button role="tab" data-tab="${id}">${t}</button>`).join('')}</nav><button class="shut" aria-label="Close">&times;</button></header><div class="body"></div>`; doc.body.append(sheet);
    sheet.onclick = e => { const b = e.target.closest('button'); if (e.target === sheet || b?.className === 'shut') return sheet.close(); if (!b) return; const { tab: t, patch, share } = b.dataset; if (t) { tab = t; fill(); } else if (patch) detail(patch); else if (share) send(share, sheet.querySelector('.body').dataset.id); else if ('back' in b.dataset) fill(); else if ('ride' in b.dataset) { me.ride = !me.ride; dirty = true; save(); ride(); detail('ducks'); } };
    sheet.onclose = () => { job++; if (tab === 'patches' && me.fresh.length) { me.fresh = []; dirty = true; save(); } draw(); }; News.on('synced', draw); draw();
  };
  if (doc) build();

  return {
    PATCHES, get ducks() { return me.seen.ducks.length; }, get got() { return { ...me.got }; }, sum, open, numbers,
    // For account/: what goes online, under 3,500 characters. If it ever gets longer, the lists that can be earned again go first.
    all: () => { const o = { v: 1, by: Object.fromEntries(Object.entries(me.by).map(([k, b]) => [k, Object.fromEntries(Object.entries(b).map(([c, n]) => [c, Math.floor(n)]))])), best: me.best, got: me.got, seen: { ...me.seen } }, long = () => JSON.stringify(o).length > 3500; for (const k of ['days', 'gear', 'ducks', 'gold']) if (long()) delete o.seen[k]; const small = Object.keys(o.by).filter(k => k !== me.id).sort((a, b) => (o.by[a].f || 0) - (o.by[b].f || 0)); while (long() && small.length) delete o.by[small.shift()]; return o; },
    merge: o => {
      if (!o || typeof o !== 'object') return; const t = fit(o), was = JSON.stringify([me.by, me.best, me.got, me.seen]);
      for (const [k, b] of Object.entries(t.by)) { const to = me.by[k] ||= {}; for (const [c, n] of Object.entries(b)) to[c] = Math.max(to[c] || 0, n); } for (const [k, n] of Object.entries(t.best)) me.best[k] = Math.max(me.best[k] || 0, n);
      for (const [k, d] of Object.entries(t.got)) me.got[k] = Math.min(me.got[k] || d, d); for (const [k, list] of Object.entries(t.seen)) me.seen[k] = [...new Set([...me.seen[k], ...list])].slice(0, k === 'days' ? 7 : 40);
      if (JSON.stringify([me.by, me.best, me.got, me.seen]) !== was) { dirty = true; save(); } draw();
    },
    // For trying things out: Logbook.give('ufo', 'river')
    give: (...ids) => { ids.forEach(give); save(); draw(); }
  };
})();
