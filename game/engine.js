// Engine quits. In some flights, once at most, the motor coughs and stops over a clear stretch. The player glides down and
// flares, just like the landing after the finish, and then the motor catches and carries them back up to the line.
// It only happens to someone who has finished a level, never on the practice field, and only where nothing is in the way.
globalThis.Engine = (() => {
  const CHANCE = 0.5, COUGH = 1.6, PAY = { butter: 200, landed: 120, thump: 60 };
  const LOW = 15, ROOM = 3;   // the line can be at most LOW meters up, and nothing solid within ROOM meters of it. Things further out are for the player to steer around, as always.
  const GRABBY = new Set(['neighbor', 'gator', 'shark', 'hunter', 'thrower', 'thief', 'boat', 'boulderRoll', 'twister', 'parasail']);   // no fair landing beside these
  let now = null, spot = null, g = null;
  // How much clear route it takes, from the first cough to being back on the line, for this wing and height
  const needs = (wing, high) => 25 + wing.speed * (COUGH + high / 2 + 3);
  const spots = (course, wing) => {
    const things = [...course.obstacles.filter(o => GRABBY.has(o.type) || o.r > 0 && Math.abs(o.side) - o.r < ROOM).map(o => o.s), ...course.gates.map(q => q.s), ...(course.legs || []).flatMap(l => [course.points[l.from].s, course.points[l.to].s]), course.finishS].sort((a, b) => a - b), out = [];
    for (const p of course.points) {
      const high = p.y - course.surface(p.x, p.z); if (high > LOW || high < 4) continue;
      const before = things.filter(x => x <= p.s).at(-1), after = things.find(x => x > p.s); if (before === undefined || p.s < before + 10 || after === undefined || after - p.s < needs(wing, high)) continue;
      const way = course.points.filter(q => q.s > p.s && q.s < p.s + needs(wing, high)), wet = way.map(q => course.wet(q.x, q.z));
      if (way.some(q => q.y - course.surface(q.x, q.z) > LOW + 3 || Math.abs(q.slope) > 0.1) || wet.some(w => w !== wet[0]) || (course.noEngine || []).some(([a, b]) => way.some(q => q.z < a && q.z > b))) continue; out.push(p.s);
    }
    return out;
  };
  const reset = s => {
    now = s; spot = null; const { course } = globalThis.sendIt, ready = Engine.always || Object.keys(Progress.get().finished).length > 0; if (course.loop || !course.finishS || !ready || !Engine.always && Math.random() > CHANCE) return;
    const all = spots(course, s.wing).filter(at => at > (s.air > 5 && !s.ground ? course.near(s.x, s.z, course.legs && globalThis.sendIt.leg).s + 60 : 0)); if (all.length) spot = all[Math.floor(Math.random() * all.length)];
  };
  const smoke = (s, n) => { const me = Flight.pilot(s), fx = globalThis.sendIt.world.effects; for (let i = 0; i < n; i++) fx?.puff(me.x - Math.sin(s.heading) * 1.2, me.y + 0.6, me.z + Math.cos(s.heading) * 1.2, SOOT, 0.26, 0.9, 1.1, 1.2); };
  const SOOT = globalThis.THREE ? new THREE.Color(0x5c5662) : null;
  const up = (s, say) => {
    Object.assign(s, { ground: false, up: true, rise: 1, how: 'restart', speed: Math.max(8.5, s.speed), push: 2, air: 10, loose: 0, flare: 0, stallClock: 0, climbAngle: 0.1, boost: 3 }); s.out.act = 'climb'; s.out.at = s.time; say('It caught! Hands up', 1.6); News.tell('engine back'); smoke(s, 6);
    Comic.burst(Jokes.line('restart'), { x: s.x, y: s.y + 2.5, z: s.z }, { color: '#f2b632', size: 1.2 });
  };
  // A landing, on grass or on water. One that isn't good enough is an ordinary crash.
  const down = (how, add, say) => {
    const s = now, o = s?.out; if (!o || o.act !== 'glide' || !PAY[how]) return false; o.act = 'down'; o.at = s.time; o.how = how; add(PAY[how]); say(`${Jokes.line(how)} +${PAY[how]}`, 1.1); News.tell('engine landing', { how, points: PAY[how] }); return true;
  };
  // Called every frame. True while it is flying the throttle.
  const run = (s, guide, input, { add, say, setBar, busy }) => {
    if (s !== now) reset(s); g = guide; const { course } = globalThis.sendIt;
    if (!s.out) {
      if (spot === null || s.ground || s.crashed || g.s < spot) return false; const late = g.s > spot + 12, calm = !s.fire && !s.stalled && s.foldL + s.foldR < 0.1 && Math.abs(s.bank) < 0.8 && s.spiral < 0.1 && s.loose < 0.6 && s.speed < s.wing.speed * 1.12 && !busy; if (late || !calm) { if (late) spot = null; return false; }
      spot = null; s.out = { act: 'cough', at: s.time, puffs: 0 }; setBar(false); say(Jokes.line('cough', 'The motor coughed. It never coughs.'), COUGH); News.tell('cough');
    }
    const o = s.out, k = s.time - o.at; if (s.crashed || s.fire) return false;
    if (o.act === 'cough') {
      input.throttle = Math.sin(k * 17) > 0 ? 0.7 : 0; if (k * 7 > o.puffs) { o.puffs++; smoke(s, 2); }
      if (k > COUGH) { o.act = 'glide'; o.at = s.time; say('Motor quit! Pull both to land softly', 2.4); News.tell('engine out'); } return true;
    }
    if (o.act === 'climb') {   // hands coming up now is no dive
      s.armed = Math.min(s.armed, Math.min(s.left, s.right)); s.settled = Math.max(s.settled, Math.min(s.left, s.right)); s.loose = 0; input.throttle = 1; if (k > 2.6) s.out = null; return k <= 2.6;
    }
    input.throttle = 0; g.landing = g.final = true; g.assist = null;
    if (o.act === 'glide') {
      const gap = s.y - Flight.FEET - course.surface(s.x, s.z), rush = o.gap === undefined ? 0 : (o.gap - gap) / Math.max(0.001, s.time - o.seen); o.gap = gap; o.seen = s.time;   // rising ground comes up quicker
      if ((gap < 2.7 || gap < rush * 1.25) && !s.flare && !o.called) { o.called = true; say('NOW! Pull both and hold', 1.6); }
      if (s.skim) down(!s.flare ? 'thump' : s.hit < 1.05 ? 'butter' : 'landed', add, say);
    } else if (k > 0.9) up(s, say);
    return true;
  };
  return { run, down, spots, needs, PAY, get spot() { return spot; } };
})();
Jokes.lines('cough', ['The motor coughed. It never coughs.', 'That sound is new', 'Fuel check: optimistic', 'The motor has something to say', 'Was that you or the motor?', 'It ran great in the garage', 'The motor would like a word']);
Jokes.lines('restart', ['BRAAAP!', 'IT LIVES!', 'VROOM!', 'PUTT PUTT!', 'GOOD MOTOR!']);
