// The rules, scoring, coaching and the game loop. Thumbs are in controls.js, the menu and results in screens.js.
{
  const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  try { localStorage.removeItem('sendit-tune'); } catch {}   // handling comes only from the gear files now
  let wingId = load('sendit-wing', 'pudding'); if (!GEAR.wings[wingId] || !Progress.gearOpen(wingId)) wingId = 'pudding';
  let motorId = load('sendit-motor', 'leafblower'); if (!GEAR.motors[motorId] || !Progress.gearOpen(motorId)) motorId = 'leafblower';
  Lean.tilt = load('sendit-tilt', true);
  let world, s, mode = 'menu', leaving = false, landing = false, wasInside = false, stood = 0, place = null, msgTimer, course, clock = 0, done = 0;
  const input = { left: 0, right: 0, shift: 0, throttle: 0, bar: false, ears: false };

  const { thumbs, keys, setBar, letGo } = makeControls({ $, input, flying: () => mode === 'fly' && s, say: (...a) => say(...a), pause: () => pause(), resume: () => resume(), paused: () => mode === 'paused' });

  const say = (text, secs = 1.6) => { clearTimeout(msgTimer); $('msg').textContent = Wording.of(text); $('msg').classList.add('on'); msgTimer = setTimeout(() => $('msg').classList.remove('on'), secs * 1000); };
  const show = m => { mode = m; $('start').hidden = m !== 'menu'; $('crash').hidden = m !== 'crash'; $('paused').hidden = m !== 'paused'; $('hud').hidden = m === 'menu' || m === 'crash'; letGo(); };
  // Pausing keeps the speed bar as it was. Coming back starts in slow motion for a moment, so your thumbs can catch up.
  let slow = 1;
  const pause = () => { if (mode !== 'fly' || s.crashed || done) return; show('paused'); News.tell('pause'); };
  const resume = () => { if (mode !== 'paused') return; show('fly'); slow = 0.15; News.tell('resume'); };
  // Things that happen a little later in the flight. They wait while the game is paused.
  let later = []; const after = (secs, f) => later.push({ secs, f });

  // Each level is its own world with its own colors, so changing level makes a new one on a fresh canvas
  // length: 'short', 'classic' or 'long' (lengths.js)
  const setCourse = (id, length = 'classic') => {
    if (LEVELS[id].free) length = 'classic'; const which = id + '/' + length;
    if (world?.id !== which) { if (world) { world.close(); $('view').replaceWith($('view').cloneNode()); } world = makeWorld($('view'), LEVELS[id], length); world.id = which; world.quality(level); }
    course = world.stage.course; best = load(bestKey(), 0);
  };
  const bestKey = (id = course.id, length = course.trip) => id === 'practice' ? 'sendit-best' : 'sendit-best-' + id + (length === 'classic' ? '' : '-' + length);
  // Every flight starts on the line, either in the air or standing on the grass
  // Finished a level once? Then the full lessons stop and only short cues and the timing calls stay. Practice always teaches.
  const seasoned = () => course.id !== 'practice' && !First.on(course.trip) && Object.keys(Progress.get().finished).length > 0;
  // from: a checkpoint to carry on from after a crash. Without one, it's a fresh flight.
  const begin = from => {
    const first = First.on(course.trip), { ground } = course.start, p = course.near(course.start.x, course.start.z);
    Lean.level(); later = []; slow = 1; setBar(false); $('bar').hidden = first || !(learned.bar || seasoned());
    s = Flight.create(GEAR.wings[wingId], GEAR.motors[motorId], { x: p.x, z: p.z, heading: p.heading, y: ground ? course.surface(p.x, p.z) + Flight.FEET : p.y });
    if (ground) Object.assign(s, { ground: true, up: false, rise: 0, speed: 0, climbAngle: 0, throttle: 0 });
    input.throttle = s.throttle; leaving = landing = wasInside = false; place = null; input.guide = null; stood = ground ? 1.2 : 0; clock = done = drag = dragged = 0; glide = null;
    leg = 0; puffed = false; pinked = false; Legs.veil(false);
    fresh(from); called = ''; course.shape(s.wing, s.motor); world.view = null; world.stage.reset(); world.sky(Conditions.pick(course.id, course.trip)); if (from) rejoin(from); world.setWing(s.wing); world.pilot.dress(Player.get(), GEAR.motors[motorId]); world.draw(s, 0, true); show('fly'); document.activeElement?.blur();
    $('vsTxt').textContent = course.finishS ? 'time' : 'ft/min';
    if (first) slow = 0.25; say(from ? 'Take two!' : first ? 'You\'re flying! Follow the diamonds' : ground ? (seasoned() ? 'Walk it up!' : 'Here comes the wing. Hands off for now') : 'Have fun', ground && !from ? 4 : 2.2); News.tell('start', { level: course.id, length: course.trip, daily: Daily.on(course.trip), wing: wingId, motor: motorId, restarted: !!from || first, again: !!from });
  };

  // Each cleared hop or dive is a checkpoint. A flight that carries on from one is for practice: it can finish a level and
  // earn career points for the new part, but it never counts as a best score or goes on the leaderboard.
  let checkpoint = null, restarted = false, banked = 0;
  const fresh = from => { score = from ? from.score : 0; $('score').textContent = score; banked = score; restarted = !!from || First.on(course.trip); checkpoint = from || null; steered = !!from; nudged = false; tricks = from ? { ...from.tricks } : {}; lastSwing = null; Streak.start(); };
  const rejoin = from => {
    const p = course.points.reduce((a, b) => Math.abs(b.s - from.s) < Math.abs(a.s - from.s) ? b : a); clock = from.clock; place = course.points.indexOf(p); leg = p.leg; world.stage.leg(leg); stood = 0;
    Object.assign(s, { x: p.x, y: p.y, z: p.z, heading: p.heading, ground: false, up: true, rise: 1, air: 10, speed: s.wing.speed, climbAngle: 0, throttle: 0.35, time: from.time }); input.throttle = 0.35; world.stage.move(s.time);
    world.stage.rings.forEach(r => { if (r.s < from.s) r.got = true; });
  };
  const LINES = {
    stall: ['The wing quit', 'You held both toggles too long and it stopped flying. Hands up sooner.'],
    collapse: ['Laundry day', 'The wing folded and ran out of sky. Hands up, let it reopen, then steer.'],
    bank: ['Lawn dart', 'You were still turning when the grass arrived.'],
    hard: ['That left a dent', 'Too steep. Level out, then pull both toggles just before touchdown.'],
    fast: ['Faceplant', 'Your legs top out well below that speed. Pull both toggles to slow down first.'],
    splash: ['Swim lesson', 'Motors don\'t float. Stay level near the water and your feet drag on their own.']
  };
  const result = (title, text) => {
    text = Wording.of(text);
    const record = !restarted && score > best; if (record) save(bestKey(), best = score);
    const day = Daily.on(course.trip), finished = !!done, got = Progress.land({ level: course.id, score: score - banked + (globalThis.Goals?.land({ score, finished, restarted }) || 0), finished: finished && !day && !First.on(course.trip) && Progress.levelOpen(course.id) }), flown = Object.values(tricks).reduce((n, t) => n + t.points, 0), again = !done && !course.loop && checkpoint && steered ? checkpoint : null;
    if (day && finished) Daily.finished(day);   // a daily earns points, but doesn't open the next level
    screens.result({ first: First.on(course.trip), daily: day, title, text, score, best, record, finished, got, level: course.id, restarted, tricks: flown, streak: Streak.best, unsteered: !steered, carryOn: again && (() => begin(again)), from: again?.name }); show('crash'); setBar(false); News.tell('result', { level: course.id, length: course.trip, daily: day, wing: wingId, motor: motorId, score, record, finished, restarted, tricks: flown, streak: Streak.best, time: clock });
  };
  // Fire doesn't end a flight at once: the wing burns for a moment, then drops the pilot, and the reserve opens on the way
  // down. Water puts it out: see `hose` in obstacles/friends.js. Any obstacle or gate with burns: true sets the wing alight.
  const BURN = 3.2, ignite = (why, o) => { if (s.fire || s.crashed) return; s.fire = { why, o, from: s.time, until: s.time + BURN }; called = ''; say('Your wing is on fire!', BURN); News.tell('fire', { why }); };
  const crash = (why, o) => { s.crashed = true; s.why = why; if (course.wet(s.x, s.z)) world.splash(s.x, s.z, 60, 7); const it = s; News.tell('crash', { why, o }); if (done) News.tell('landing', { how: 'crash', points: 0 }); after(s.fire?.why === why ? 5.4 : 2.3, () => { if (s === it && done) { const [title, tip] = Jokes.crash(why === 'splash' ? 'splash' : 'landing'); return result(title, `${tip} ${ending}`); } if (s === it) result(...(globalThis.Jokes?.crash(why, o) || LINES[why] || OBSTACLES[why]?.crash || GATES[why]?.crash)); }); };
  const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  // Crossing the finish line: add the time bonus, coast for a moment, then show the result
  const finish = () => {
    const bonus = Math.max(0, Math.round((course.par - clock) * 10)), it = s; done = 1; ending = `${LEVELS[course.id].ending || 'Finished'}${{ short: ', the short way', long: ', the long way' }[course.trip] || ''} in ${mmss(clock)}. Time bonus ${bonus}.`; if (bonus) add(bonus); say('YOU SENT IT!', 2.5); after(4, () => { if (glide === null && !s.crashed) say('Stay with it. Landing ahead', 2.5); }); News.tell('finish', { level: course.id, length: course.trip, daily: Daily.on(course.trip), wing: wingId, motor: motorId, score, time: clock });
    if (!course.landing) after(2.2, () => { if (s === it && !s.crashed) result(globalThis.Jokes?.line('finish') || 'You sent it!', ending); });
  };
  // Then the motor cuts and you glide in. A good flare pays a bonus; a bad landing is only embarrassing, since the level is already won.
  const LANDING = { butter: 150, landed: 75, thump: 25 }; let ending = '', glide = null;
  const glideIn = (dt, g) => {
    input.throttle = 0; if (s.ground || (glide === null && g.s < course.landing.s)) { if (!s.ground) input.throttle = Flight.autoThrottle(s, g.y, g.slope); return; }
    if (glide === null) { glide = 0; setBar(false); say(course.landing.spot ? 'Motor off. Land on the target!' : 'Motor off. Time to land', 2); }
    const was = glide, gap = s.y - Flight.FEET - course.surface(s.x, s.z), it = s; glide += dt; g.landing = g.final = true; g.assist = null;
    if (gap < 2.7 && !s.flare && called !== 'flare') { called = 'flare'; say('NOW! Pull both and hold', 1.6); }
    if (was < 25 && glide >= 25) after(0, () => { if (s === it && !s.crashed) result(Jokes.line('finish'), ending); });   // never leave anyone hanging
  };
  const touchdown = how => {
    // A level with landing.spot pays extra for coming down on the target: a list of [meters from the middle, points], nearest first
    const L = course.landing, g = course.follow(s.x, s.z, place), off = Math.hypot(g.s - L.s - (L.target ?? 62), g.off), spot = L.spot?.find(([r]) => off < r)?.[1] || 0;
    const points = LANDING[how] + spot, it = s; add(points); say(`${spot ? spot === L.spot[0][1] ? 'BULLSEYE!' : 'On the target!' : globalThis.Jokes?.line(how) || 'Down!'} +${points}`, 2.2); News.tell('landing', { how, points }); globalThis.Share?.snap?.();
    after(2.4, () => { if (s === it) result(globalThis.Jokes?.line('finish') || 'You sent it!', `${ending} Landing ${points}.`); });
  };

  const react = () => {
    if (s.event === 'takeoff' && s.how === 'pop') steered = true;
    if (s.event) News.tell('flight', { event: s.event, how: s.how });
    if (s.event === 'crash' || s.event === 'stall' || s.event === 'collapse') setBar(false);
    if (s.event === 'up') { called = ''; say(seasoned() ? 'Wing\'s up! Run!' : 'Run! Get ready to slide both thumbs down', 3); }
    if (s.event === 'dropped') { called = ''; hushed = performance.now() + 900; }
    if (s.event === 'stall' || s.event === 'collapse') hushed = performance.now() + 1500; if (s.event === 'shudder') { called = ''; hushed = performance.now() + 900; }
    if (s.event === 'crash') crash(s.why);
    else if (done && LANDING[s.event]) touchdown(s.event);
    else if (s.out && globalThis.Engine?.down(s.event, add, say)) {}
    else if (s.event) { const t = { shudder: 'Wing\'s shaking! Let both up', stall: 'STALL! Let both up!', recovered: 'Phew', takeoff: s.how === 'pop' ? 'You\'re flying!' : 'Finally! Next time, pull both and slowly let up', dropped: 'Too fast! Pull both again', barrel: s.event === 'barrel' && trick('Barrel roll'), collapse: s.how === 'bar' ? 'Wing folded! Never pull on speed bar' : s.how === 'slack' ? 'COLLAPSE! Swing harder' : 'COLLAPSE! Ease off', reopened: 'It\'s flying again', butter: 'Butter', landed: 'Nice landing', thump: 'Ow, my knees' }[s.event]; if (t) say(t); }
  };
  const urgent = () => /^(Ready|NOW|Let go|Up you|Big ears|Open up)/.test(called);   // a prize or a joke never covers the calls for a hop or a dive
  const collide = (px, pz) => {
    const me = Flight.pilot(s);
    if (done) return; swings();
    // A type can judge a hit its own way with touches(), and turn it into something other than a crash with bump()
    const save = (name, at) => { if (steered && !s.fire) checkpoint = { s: at, name, score, clock, time: s.time, tricks: { ...tricks } }; };   // somewhere to carry on from after a crash
    for (const o of course.obstacles) {
      if (o.gone || (o.leg || 0) !== leg) continue; const type = OBSTACLES[o.type];
      const hit = type.touches ? type.touches(o, me, s) : me.y - 1 < o.base + o.h && me.y > o.base - 1 && Math.hypot(me.x - o.x, me.z - o.z) < o.r + 0.7; if (!hit) continue;
      if (!type.bump || hit === 'crash') { if (type.burns) { ignite(o.type, o); continue; } return crash(o.type, o); }
      type.bump(o, { s, me, say: (text, secs) => urgent() || say(text, secs), add, splash: world.splash, sparkle: world.sparkle, tell: News.tell, save }); if (s.crashed) return;
    }
    collect(me); if (steered) Streak.step(s, course, leg, input.guide.s); globalThis.CloseCalls?.step(s, me, n => steered && add(n), (text, secs) => called || say(text, secs));
    for (const g of course.gates) {
      if ((g.leg || 0) !== leg) continue;
      const r = course.cross(g, me, px, pz, s.bank), hop = g.kind === 'hop'; if (!r) continue;
      if (r === 'clear' || g.easy) save(g.type, g.s + 12);
      if (r === 'clear') { passed(g); News.tell('clear', { gate: g }); say(globalThis.Jokes?.line('clear ' + g.type) || globalThis.Jokes?.line(g.kind) || (hop ? 'Nice hop!' : 'Nice dive!')); }
      else if (g.easy) say(hop ? 'Poof! Pull both a bit sooner' : 'Poof! Pull both, then let go sooner', 2.4);
      else if (GATES[g.type].burns) ignite(g.type); else return crash(g.type);
    }
    for (const r of world.stage.rings) {
      if (r.leg !== leg) continue;
      if (r.gold) {   // big ears only: how close the pilot came to its middle, as they went by
        const past = (me.x - r.x) * Math.sin(r.a) - (me.z - r.z) * Math.cos(r.a), was = (px - r.x) * Math.sin(r.a) - (pz - r.z) * Math.cos(r.a);
        if (!r.got && steered && was <= 0 && past > 0 && Math.hypot(me.x - r.x, me.y - r.y, me.z - r.z) < 6.4) { r.got = true; r.pop = 1; world.sparkle(r.x, r.y, r.z, 0xffc220); News.tell('ring', Ears.ring(course.rings[world.stage.rings.indexOf(r)], course, { add, say })); } continue;
      }
      const nx = Math.sin(r.a), nz = -Math.cos(r.a), a = (px - r.x) * nx + (pz - r.z) * nz, b = (me.x - r.x) * nx + (me.z - r.z) * nz;
      if (a * b <= 0 && a !== b && !r.got && steered && Math.hypot(me.x - r.x, me.y - r.y, me.z - r.z) < 9) { r.got = !course.loop; r.pop = 1; add(50); News.tell('ring'); if (!called) say('Whoosh', 0.7); }
    }
    footDrag(me);
    if (Math.abs(input.guide.off) > 350 || s.y > 600) { begin(); say('Back to the start'); }
  };

  // Short and cross-country courses are flown in legs with a cloud between them. Just before the end of a leg everything goes
  // white; inside, the pilot is set down on the line at the start of the next one, wings level and in slow motion for a moment.
  let leg = 0, puffed = false;
  const clouds = () => {
    const next = course.legs?.[leg + 1]; if (!next || s.crashed) return; const left = course.points[course.legs[leg].to].s - input.guide.s;
    if (!puffed && left < s.speed * 0.9 + 4) { puffed = true; setBar(false); Legs.veil(true, course.trip, leg + 1); } if (left > 3) return;
    const p = course.points[next.from]; leg++; puffed = false; place = next.from; called = ''; slow = 0.35; lastSwing = null; top = 0; if (OBSTACLES.wingtip) OBSTACLES.wingtip.here = 0; Comic.clear();
    Object.assign(s, { x: p.x, y: Math.max(p.y, course.surface(p.x, p.z) + 1.5), z: p.z, heading: p.heading, speed: Math.max(s.speed, s.wing.speed), climbAngle: 0, bank: 0, bankRate: 0, swing: 0, swingRate: 0, pitch: 0, pitchRate: 0, stalled: false, stallClock: 0, shudder: 0, foldL: 0, foldR: 0, spiral: 0, slide: 0, boost: 0, trend: 0, loose: 0, over: 0, path: 0, dip: 0, perch: 0 });
    input.guide = course.follow(s.x, s.z, place); world.stage.leg(leg); world.draw(s, 0, true); Legs.veil(false); News.tell('cloud', { leg, length: course.trip });
  };
  // How much of the whole flight is behind the pilot, 0 to 1
  const progress = () => { if (!course.finishS || !input.guide) return 0; const gone = s => s - (course.legs?.length > 1 ? leg * Legs.JOIN : 0); return clamp(gone(input.guide.s) / (course.finishS - course.gap), 0, 1); };

  // Skimming the river drags your feet all by itself, for points
  let drag = 0, dragged = 0, dry = 0;
  const footDrag = me => {
    const wet = !s.ground && course.wet(me.x, me.z) && me.y - Flight.FEET < 0.7 && Math.abs(s.bank) < 0.6;
    if (wet && steered) {
      dry = 0; const before = drag, run = dragged; drag += STEP;
      if (Math.floor(drag * 4) > Math.floor(before * 4)) { add(5); dragged += 5; News.tell('drag', { secs: 0.25 }); if (run < 15 && dragged >= 15 && !called) say('Foot drag!'); }
    } else if (dragged && (dry += STEP) > 0.6) { if (dragged >= 15 && !called) say(`Foot drag +${dragged}`); dragged = 0; }
  };

  // The motor and the course hold both follow the nearest point on the lap. Pull both toggles over the target to
  // land; the motor stays off until you're down, then powers up again.
  const pilotAids = dt => {
    const g = course.follow(s.x, s.z, place), over = k => !!course.target && Math.hypot(s.x - course.target.x, s.z - course.target.z) < course.target.r * k, inside = over(1); place = g.at;
    if (inside && !wasInside && !s.ground && !leaving) say('Pull both to land'); wasInside = inside;
    if (!inside) leaving = false;
    if (inside && !leaving && !s.ground && Math.min(input.left, input.right) > 0.35) landing = true;
    if (landing && !over(3)) landing = false;
    const stopped = s.ground && s.speed < 0.3;
    if (stopped) { stood += dt; if (stood > 2.5) { landing = false; leaving = inside; } } else if (!s.ground) stood = 0;
    g.y = Math.max(g.y, course.surface(s.x, s.z) + (course.wet(s.x, s.z) ? 1.2 : 8)); g.landing = landing; g.assist = landing ? null : course.assist(g.s, s.speed); g.ears = course.earsAt(g.s, leg); input.guide = g; if (done && course.landing) return glideIn(dt, g);
    if (!landing && globalThis.Engine?.run(s, g, input, { add, say, setBar, busy: !!called })) return;   // the motor quit: see engine.js
    input.throttle = landing || (stopped && stood < 2.5) ? 0 : Flight.autoThrottle(s, g.y, g.slope);
  };

  // Teaching. Each hop or dive is explained well before it's needed, then called on the beat. Once you've cleared
  // the easy one twice the lesson stops, and the same goes for the calls at the bridge and the wire.
  const learned = load('sendit-learned', {}); let pinked = false; let called = '', heldFor = 0, hushed = 0, lesson = null, phase = 0;
  const key = g => course.id + '-' + g.name, passed = g => { learned[key(g)] = (learned[key(g)] || 0) + 1; learned[g.kind] = 1; save('sendit-learned', learned); };
  // Somebody new gets one thing at a time: take off, turn, hop, dive, and only then pink diamonds and the speed bar
  const basics = () => seasoned() || Object.keys(Progress.get().finished).length > 0 || learned.hop && learned.dive;
  const lessons = () => {
    if (called || $('msg').classList.contains('on')) return '';
    if (!learned.turn) return !seasoned() && s.air > 1.5 ? 'Slide one thumb down to turn that way' : '';
    if ($('bar').hidden && basics() && !First.on(course.trip)) { learned.bar = 1; save('sendit-learned', learned); $('bar').hidden = false; return 'New: speed bar. Tap it to go faster, but don\'t pull'; }
    return '';
  };
  const coach = dt => {
    if (!learned.turn && !s.ground && Math.abs(s.left - s.right) > 0.25) { learned.turn = 1; save('sendit-learned', learned); }
    if (done) return;   // the landing has its own calls
    if (s.out) { called = ''; return; }   // and so does a motor that quit
    heldFor = Math.min(s.left, s.right) > 0.35 ? heldFor + dt : 0;
    if (s.ground && !s.crashed && (s.throttle > 0.3 || !s.up)) {
      const down = Math.min(s.left, s.right) > (s.up ? Flight.PULL : 0.3), now = !s.up ? (down ? 'Hands up! Let the wing rise' : '') : !Flight.canLaunch(s) ? (down ? 'Run faster first' : '') : s.primed ? 'Slowly let up...' : seasoned() ? 'NOW! Pull both toggles' : 'NOW! Slide both thumbs down';
      if (now && now !== called && performance.now() > hushed) { say(now, 2.5); called = now; } return;
    }
    if (s.ground || s.crashed || s.fire || done || Math.cos(s.heading - (input.guide?.heading ?? s.heading)) < 0.3) { called = ''; return; }
    const v = Math.max(s.wing.speed * 0.8, s.speed), here = input.guide.s;
    let now = '', stay = 1.3;
    for (const g of course.gates) {
      const known = (learned[key(g)] || 0) >= 2 && course.id !== 'practice';   // the calls stay, the explaining stops
      const along = course.loop ? (g.s - here + course.length) % course.length : g.s - here, left = (along < 40 ? course.ahead(g, s.x, s.z) : along) / v;
      if (along > 200 || along < 0 || left > (lesson === g ? 13 : 9.5) || left <= 0) continue;
      const hop = g.kind === 'hop', want = hop ? (heldFor > 0.8 && left < 3.2 ? 3 : left < 1.7 ? 2 : left < 3.2 ? 1 : 0) : left < 1.8 || (heldFor > 0.5 && left < 3.6) ? 2 : left < 3.6 ? 1 : 0;
      phase = lesson === g ? Math.max(phase, want) : want; lesson = g;           // braking changes the timing, so never step back
      now = input.bar && left < 6 ? 'Speed bar off!' : [!g.easy ? GATES[g.type].ahead : known ? '' : seasoned() ? (hop ? 'Hop ahead' : 'Dive ahead') : GATES[g.type].ahead,
        hop ? 'Ready to hop...' : 'NOW! Pull both', hop ? 'NOW! Pull both' : 'Let go! Dive!', 'Up you go! Ease up'][phase];
      if (!phase) stay = known || seasoned() ? 2 : 4.5;
      break;
    }
    if (!now && (now = Ears.call(s, course, leg, here, v))) { lesson = null; stay = now.startsWith('Gold') ? 3 : 1.8; }
    if (!now) { lesson = null; if (now = lessons()) stay = 3.2; }
    // Pink diamonds get explained until a few have been hit
    if (!now && !seasoned() && basics() && (learned.wing || 0) < 4 && !pinked && course.wingGems.some(d => d.s > here && d.s - here < v * 5)) { now = 'Pink diamonds pay more. Swing up to them'; stay = 3; } if (called === 'Pink diamonds pay more. Swing up to them' && now !== called) pinked = true;
    if (performance.now() < hushed) return;   // let a warning finish
    if (now && now !== called) say(now, stay); called = now;
  };

  // Score: diamonds and rings. A diamond only counts when the pilot or the wing really runs into it (meters).
  let score = 0, best = 0;
  // Nothing counts until the player has pulled a toggle or leaned in the air, or used the toggles to take off, so a phone left on a table scores nothing
  let steered = false, nudged = false;
  const steering = () => { if (steered || s.ground || s.crashed || s.primed) return; if (input.ears || Math.max(input.left, input.right) > 0.15 || Lean.tilting() && Math.abs(input.shift) > 0.35) steered = true; else if (!nudged && clock > 9 && !called) { nudged = true; say('Steer to start scoring', 2.6); } };
  // Tricks. Doing the same one again in a flight pays less each time, so nobody can circle for points.
  const TRICKS = { 'Barrel roll': [200, 150, 100, 75, 50, 25], 'Wingover': [50, 40, 30, 20, 10] };
  let tricks = {}, lastSwing = null, top = 0;
  const trick = name => {
    if (done || !steered) return name.toUpperCase() + '!'; const pay = TRICKS[name], { times = 0, points = 0 } = tricks[name] || {}, n = pay[Math.min(times, pay.length - 1)];
    tricks[name] = { times: times + 1, points: points + n }; lastSwing = null; add(n); News.tell('trick', { name, points: n, times: times + 1 }); return `${name.toUpperCase()}! +${n}`;
  };
  // A wingover is a big swing one way, then straight into a big swing the other way (about 57 degrees each)
  const BIG = 1;
  const swings = () => {
    if (s.ground || s.stalled || s.foldL + s.foldR > 0.1 || s.over) { lastSwing = null; top = 0; return; }
    if (Math.abs(s.bank) > BIG) { top = Math.max(top, Math.abs(s.bank)); return; } if (!top) return;
    const side = Math.sign(s.bank), big = top; top = 0; if (big > 2.2) { lastSwing = null; return; }   // that far over is a failed roll, or the start of one
    if (lastSwing && lastSwing.side !== side && s.time - lastSwing.at < 3) { const t = trick('Wingover'); if (!called && !lesson && !(tricks.Wingover?.times > 3)) say(t); } else lastSwing = { side, at: s.time };
  };
  const add = n => { if (!steered) return; score += n; $('score').textContent = score; $('scoreBox').classList.remove('bump'); void $('scoreBox').offsetWidth; $('scoreBox').classList.add('bump'); };
  const collect = me => {
    if (!steered) return;
    // The pilot, the wing and its lines all collect both colors. Pinks hang higher and pay more.
    course.gems.forEach((d, i) => { if ((course.loop || d.leg === leg) && Math.abs(d.z - me.z) < 8 && Math.abs(d.x - me.x) < 12 && Flight.touches(s, d) && world.stage.take(i)) { add(10); News.tell('gem', { at: d, wing: false, streak: Streak.hit(d, add, t => called && !called.startsWith('Pink') || say(t, 1.3)) }); } });
    course.wingGems.forEach((d, i) => { if ((course.loop || d.leg === leg) && Math.abs(d.x - me.x) < 12 && Math.abs(d.z - me.z) < 12 && Flight.touches(s, d) && world.stage.takeWing(i)) { add(25); const streak = Streak.hit(d, add, t => called && !called.startsWith('Pink') || say(t, 1.3)); News.tell('gem', { at: d, wing: true, streak }); learned.wing = (learned.wing || 0) + 1; save('sendit-learned', learned); if ((!called || called.startsWith('Pink')) && !Streak.pay(streak)) say(Flight.wingGap(s, d) < 1.3 ? 'Wing tap! +25' : 'Got a pink! +25', 0.9); } });
  };

  // The motor's torque leans you left. The meter tips the same way by the same share, and one message says why, twice at most.
  const MOST = Math.max(...Object.values(GEAR.motors).map(m => m.torque)); let twist = 0, pulled = 0;
  const torque = dt => {
    const now = s.ground || s.crashed ? 0 : s.throttle * s.motor.torque / MOST * (1 - Math.min(1, s.fresh / 2)); twist += (now - twist) * Math.min(1, dt * 6);
    pulled = twist > 0.3 && !done ? pulled + dt : 0; if (pulled < 1 || called || (learned.torque || 0) >= 2 || !(seasoned() || learned.hop) || told === s || First.on(course.trip) || $('msg').classList.contains('on')) return;
    told = s; learned.torque = (learned.torque || 0) + 1; save('sendit-learned', learned); say('Motor torque is pulling you left. Pull right a little', 3);
  };
  let told = null;

  const STEP = 1 / 120; let last = 0, owed = 0;
  const hud = () => {
    $('alt').textContent = Math.max(0, Math.round((s.y - Flight.FEET - course.surface(s.x, s.z)) * 3.281)); $('mph').textContent = Math.round(s.speed * 2.237);
    const v = Math.round(-s.sink * 196.85 / 10) * 10; $('vs').textContent = course.finishS ? mmss(clock) : (v > 0 ? '+' : '') + v; $('thrDot').style.left = $('thrFill').style.width = s.throttle * 100 + '%'; $('motor').style.setProperty('--twist', twist.toFixed(2)); $('hud').classList.toggle('tiltonly', TiltOnly.on); const launch = !s.how && !s.crashed && (s.ground || s.time < 4) && screens.modes; if ($('modeBtn').hidden === launch) { $('modeBtn').hidden = !launch; $('hud').classList.toggle('launch', launch); } $('hud').classList.toggle('deep', s.shudder > 0 && !s.crashed); const auto = Lean.tilting() && !Keyboard.on ? 'Weight shift' : 'Auto weight shift'; if ($('weightT').textContent !== auto) $('weightT').textContent = auto; $('weight').style.setProperty('--lean', input.shift.toFixed(2));
    const at = (v, el) => `calc(24px + (100% - 48px) * ${v})`;
    $('knobL').style.top = at(input.left); $('knobR').style.top = at(input.right);
    // Takeoff: rings on the pads rise at the right pace to follow
    for (const id of ['paceL', 'paceR']) { $(id).hidden = !s.primed; $(id).style.top = at(Math.max(0, s.peak * (1 - s.ease / Flight.EASE))); }
  };
  const beat = {};   // what 'tick' carries: one object, filled in again every frame, so copy what you keep
  const advance = dt => {
    if (globalThis.Clips?.busy) return;   // clips.js is using the canvas; the flight is over
    if (mode === 'paused') return world.draw(s, 0);
    if (mode === 'fly') {
      const real = dt; slow = Math.min(1, slow + dt * 0.9); dt *= slow;
      for (const w of later) w.secs -= dt; const due = later.filter(w => w.secs <= 0); later = later.filter(w => w.secs > 0); for (const w of due) w.f(); if (mode !== 'fly') return;
      world.stage.move(s.time);
      pilotAids(dt);
      if (TiltOnly.on) TiltOnly.read(s, input, real, setBar); else if (Keyboard.on) Keyboard.read(s, input, dt, { keys, thumbs, setBar });
      else {
        for (const k of ['left', 'right']) if (!thumbs[k]) input[k] = Math.max(0, input[k] - 6 * dt);
        const k = input.bar && !Lean.tilting() ? 4 : 1;   // on the speed bar a light touch leans the pilot, since the brakes are off limits
        input.shift = Lean.read(Math.min(1, input.left * k), Math.min(1, input.right * k), dt);
      }
      input.ears = Ears.held(course, keys, real); Ears.show(s, course, called);
      steering();
      const hands = First.on(course.trip) ? First.steady(s, input) : input;
      for (owed += dt; owed >= STEP; owed -= STEP) {
        if (s.crashed) continue;
        const { x, z } = Flight.pilot(s); Flight.step(s, hands, STEP, course.surface, course.wet); if ((!s.ground || s.speed > 0.3) && !done) clock += STEP; react(); if (!s.crashed) collide(x, z); if (s.fire && !s.crashed && s.time > s.fire.until) crash(s.fire.why, s.fire.o);
      }
      clouds();
      if (course.finishS && !done && !s.crashed && !s.fire && input.guide.s >= course.finishS) finish();
      coach(dt); torque(dt); globalThis.Jokes?.tick(s); world.stage.animate(dt, input.guide.s); hud();
      Object.assign(beat, { s, dt, clock, leg, score, at: input.guide.s, done: !!done }); News.tell('tick', beat);
    } else if (mode === 'menu') { s.time += dt; const sway = Math.sin(s.time * 0.25) * 8; s.x = posed.x + Math.cos(posed.heading) * sway; s.z = posed.z + Math.sin(posed.heading) * sway; s.bank = s.swing = Math.cos(s.time * 0.25) * 0.05; s.left = s.right = 0.06; }
    world.draw(s, dt); News.tell('drawn');
  };
  // Keeps the game smooth: when a second of flying averages under about 48 frames a second, drop one quality step. If two
  // steps in a row don't help, the phone is capping the frame rate itself, so put the looks back and leave them alone.
  let level = 0, frames = 0, spent = 0, before = 0, useless = 0, fixed = false;
  const setLevel = n => { level = n; world.quality(n); };
  const pace = raw => {
    if (fixed) return; frames++; spent += raw; if (frames < 50) return;
    const average = spent / frames; frames = spent = 0;
    if (before) { useless = average > before * 0.93 ? useless + 1 : 0; before = 0; if (useless >= 2) { fixed = true; return setLevel(Math.max(0, level - 2)); } }
    if (average > 0.0208 && level < world.LEVELS.length - 1) { before = average; setLevel(level + 1); save('sendit-quality', level); }
  };
  const frame = now => {
    const raw = (now - last) / 1000; last = now;
    if (mode === 'fly' && raw < 0.2) pace(raw);
    advance(Math.min(raw, 0.05)); requestAnimationFrame(frame);
  };

  let posed;   // where the pilot hovers behind the menu, in whichever level was flown last
  let own = null;   // the player's own wing and motor, while a daily flight has them on loaned gear
  const showMenu = () => {
    if (own) [wingId, motorId] = own; own = null;
    posed = course.points.find(LEVELS[course.id].pose || ((p, i, all) => i > all.length * 0.2)) || course.points[Math.floor(course.points.length / 2)]; show('menu'); Legs.veil(false); world.stage.reset(); world.sky('clear'); world.stage.leg(posed.leg); hover('hero', true); screens.menu(); News.tell('menu');
  };
  // The pilot hanging under the wing behind the menu. The camera (hero, face, wing or motor) glides to a new view unless it's a cut.
  const hover = (view, cut, wing = wingId, motor = motorId) => {
    const time = s?.time || 0; s = Flight.create(GEAR.wings[wing], GEAR.motors[motor], { x: posed.x, y: posed.y + 2, z: posed.z, heading: posed.heading }); s.time = time; s.throttle = 0.12;
    course.shape(s.wing, s.motor); world.setWing(s.wing); world.pilot.dress(Player.get(), GEAR.motors[motor]); world.view = view; if (cut) world.draw(s, 0, true);
  };
  News.on('player', () => { if (mode === 'menu' && world) world.pilot.dress(Player.get(), s.motor); });
  const play = (id, wing, motor, length = 'classic') => {
    // Gear on loan, for a daily flight or an even race with a ghost (ghosts.js), goes back before anything else is flown
    const lent = globalThis.Ghosts?.gear(id, length); if (own && !lent && !Daily.on(length)) { [wingId, motorId] = own; own = null; } if (lent || Daily.on(length)) own ||= [wingId, motorId]; [wingId, motorId] = lent || [wing || wingId, motor || motorId]; setCourse(id, length); begin(); };
  const screens = makeScreens({
    $, save, play, pause, resume, again: () => begin(), menu: showMenu, wingPicture: w => world.wingPicture(w),
    get wing() { return wingId; }, get motor() { return motorId; }, get mode() { return mode; },
    get level() { return course.id; }, get length() { return course.trip; }, best: (id, length = 'classic') => load(bestKey(id, length), 0), hover, greet: () => { world.pilot.greet = 1.6; },
    pickWing: id => { wingId = id; save('sendit-wing', id); }, pickMotor: id => { motorId = id; save('sendit-motor', id); }
  });
  const boot = () => {
    if (!globalThis.THREE) throw 0;
    level = Math.max(0, load('sendit-quality', 0) - 1); setCourse('river', First.due() ? First.TRIP : undefined);   // start near what this phone managed last time
    showMenu(); requestAnimationFrame(t => { last = t; frame(t); });
  };
  try { boot(); } catch (err) { console.error(err); screens.broken(); }
  globalThis.sendIt = { get state() { return globalThis.Clips?.stand || s; }, get truth() { return s; }, get mode() { return mode; }, get course() { return course; }, input,
    // A joke for the top of the screen. It waits its turn: never over coaching or another message.
    quip: (text, secs = 2) => { if (mode !== 'fly' || called || s.crashed || $('msg').classList.contains('on')) return false; say(text, secs); return true; },
    // For flights in a group: stand at the launch for this many more seconds, so everyone walks together
    hold: secs => { if (mode === 'fly' && s.ground) stood = 2.5 - secs; },
    advance, pace, progress, get leg() { return leg; }, get world() { return world; },
    play, get level() { return level; } };
}
