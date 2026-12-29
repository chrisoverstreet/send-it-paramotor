// A new player's very first flight: well under a minute, starting level in the air over the river and ending with a landing.
// Nothing solid stands in the way, and it teaches one thing at a time: turn, hop, land. The takeoff and the dive wait for later flights.
// It is flown on the river's own land as COURSES.river('first'), with course.trip 'first'. It earns points toward gear, but it
// isn't a level: it opens nothing, has no best score and no leaderboard. In the news it says restarted: true, which is how
// everything that keeps scores already knows to leave a flight out.
globalThis.First = (() => {
  const KEY = 'sendit-first', TRIP = 'first', read = () => { try { return localStorage.getItem(KEY); } catch { return null; } }, write = v => { try { localStorage.setItem(KEY, v); } catch {} };
  const smooth = Course.smooth;
  const layout = () => {
    const river = LEVELS.river.course(Course), { bend } = river;
    // Height of the line at each z: level over the water, down for your feet to touch it, then up for the hop and the finish
    const line = [[-540, 9], [-592, 9], [-622, 1.3], [-662, 1.3], [-695, 9], [-1400, 9]];
    const lineY = z => { let i = 0; while (i < line.length - 2 && z < line[i + 1][0]) i++; const [a, y] = line[i], [b, w] = line[i + 1]; return y + (w - y) * smooth(0, 1, (a - z) / (a - b)); };
    const fine = []; for (let z = -545; z > -1200; z -= 1) fine.push([bend(z), lineY(z), z]);
    return {
      ...river, id: 'river', trip: TRIP, fine, start: { x: bend(-560), z: -560 }, firstGem: -574, finish: -835, landing: { from: 75 }, par: 45, lengths: undefined, drops: [],
      gates: [{ type: 'hopCloud', name: 'first hop', z: -770 }], rings: [{ z: -710 }, { z: -812 }], wingRows: [],
      // Only soft things, and scenery nobody can hit (r: -1)
      obstacles: [{ type: 'geese', z: -606, side: 5 }, { type: 'cow', z: -652, side: 3 }, { type: 'deer', z: -705, side: -19, perch: 5, r: -1, shades: true, dodge: false, talks: false }]
    };
  };
  const river = COURSES.river; let built; COURSES.river = length => length === TRIP ? built ||= Course.build(layout()) : river(length);

  const on = trip => trip === TRIP;
  // Due until it has been flown to the end, for someone who has never flown. A crash doesn't use it up.
  const due = () => { const v = read(), p = Progress.get(); return v !== 'done' && !Object.keys(p.finished).length && (v === 'started' || !p.flights); };
  // Someone who has flown before, on another phone: once they sign in and their flights arrive, there's nothing left to teach here
  const { merge } = Progress; Progress.merge = o => { if (o?.flights > Progress.get().flights || Object.keys(o?.finished || {}).length) write('done'); return merge(o); };
  // A steadying hand, on this flight only: a pull fades once it has the wing leaning far over or pointing well away from the route,
  // and holding both too long lets go before the wing stalls. Small and well-timed pulls feel exactly as they do later.
  const hands = {};   // a copy, so thumbs that stay where they are get their pull back afterwards
  const steady = (s, input) => {
    Object.assign(hands, input); if (s.ground || s.crashed || !input.guide) return hands;
    const away = Math.atan2(Math.sin(s.heading - input.guide.heading), Math.cos(s.heading - input.guide.heading)), low = 1 - smooth(5, 18, s.y - Flight.FEET - globalThis.sendIt.course.surface(s.x, s.z));   // sooner near the ground
    const ease = way => 1 - Math.max(smooth(0.75 - 0.5 * low, 1.15 - 0.6 * low, s.bank * way), smooth(0.5, 1, away * way)), both = Math.min(input.left, input.right), tired = s.stallClock > s.wing.stallTime * 0.45 ? 0.25 : 1;
    hands.left = (both + (input.left - both) * ease(-1)) * tired; hands.right = (both + (input.right - both) * ease(1)) * tired; hands.shift = input.shift * ease(Math.sign(input.shift)); return hands;
  };
  News.on('start', o => { if (on(o.length)) { if (read() !== 'done') write('started'); if (!o.again) globalThis.sendIt.truth.climbAngle = 0; } });
  News.on('finish', o => { if (on(o.length)) write('done'); });
  return { TRIP, on, due, steady, trip: { level: 'river', length: TRIP }, button: 'Take your first flight', line: 'A quick one. You start in the air.' };
})();
