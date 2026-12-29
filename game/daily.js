// The daily flight: one course and one set of gear for everyone, new each day at the player's own midnight. Fly it as often
// as you like, and the best score counts. The date decides everything, so nothing is stored or fetched: a level, how it is
// cut up (lengths.js flies it in stretches), whether the near obstacles swap sides, and which wing and motor are on loan.
// A daily is a course length called 'daily-2026-12-28'. No drawing here, so tests and the score limits can use it too.
globalThis.Daily = (() => {
  const NAME = /^daily-(\d{4}-\d\d-\d\d)$/, two = n => String(n).padStart(2, '0'), num = n => Math.round(n).toLocaleString('en-US');
  const today = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  const count = day => Math.round(Date.parse(day + 'T00:00:00Z') / 864e5);   // days as whole numbers, whatever the clocks do
  const on = length => NAME.exec(length)?.[1] || null;   // the date of a daily course, or null for any other length

  // Random numbers that come out the same on every phone
  const dice = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = h + 0x6d2b79f5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  // Goes through a whole list in a mixed order before anything comes back, and never gives the same thing two days running
  const deal = (what, list, n) => {
    const N = list.length, mix = round => { const roll = dice(what + round), a = [...list]; for (let i = N - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const round = Math.floor(n / N), a = mix(round); if (N > 2 && a[0] === mix(round - 1)[N - 1]) [a[0], a[1]] = [a[1], a[0]]; return a[n - round * N];
  };
  // What's in the draw, and from which day on. A finished day must never change, or its leaderboard would name the wrong
  // course. So when a level, wing or motor is added, add a line that starts a few days ahead; don't edit an old line.
  const DRAW = [
    { from: '2026-01-01', levels: ['river', 'mountains', 'dunes', 'beach', 'iceland', 'farm', 'canyon', 'flyin', 'towers'], wings: ['pudding', 'weekend', 'noodle', 'badidea'], motors: ['leafblower', 'espresso', 'complaint'] }
  ];
  const of = (day = today()) => {
    const n = count(day), { levels, wings, motors } = DRAW.filter(d => d.from <= day).at(-1) || DRAW[0];
    return { day, level: deal('level', levels, n), wing: deal('wing', wings, n), motor: deal('motor', motors, n), length: 'daily-' + day };
  };

  // The day's version of a level's layout, for Legs.cut. Always the takeoff first and the finish last, with a piece of the
  // middle between: flown onward, or turned around in a cloud and flown back. Nothing that depends on luck stays in, so
  // everyone gets the same chances: no wingtip visitor, and the engine never quits.
  const vary = (def, length) => {
    const day = on(length); if (!day) return def;
    const roll = dice(day), F = def.finish, first = def.gates.reduce((a, b) => a.z > b.z ? a : b).z, calm = (from, to) => Legs.calm(def, from, to), end = calm(F + 560, F + 430);
    let cuts;
    if (roll() < 0.35) { const turn = calm(F * (0.42 + roll() * 0.12), F * 0.6), back = calm(turn + 380, Math.min(turn + 560, first - 60)); cuts = [[null, turn], [turn, back], [end, null]]; }
    else { const from = first - 220 + (F * 0.44 - first + 220) * roll(), a = calm(from, from - 110), b = calm(a - 480, Math.max(a - 640, end + 60)); cuts = [[null, calm(first - 60, first - 220)], [a, b], [end, null]]; }
    return { ...def, lengths: { [length]: cuts }, flip: roll() < 0.5, noEngine: [[Infinity, -Infinity]], obstacles: def.obstacles.filter(o => o.type !== 'wingtip') };
  };

  // Days in a row, and today's best. Older days' best scores are cleared away.
  const KEY = 'sendit-daily', load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const best = (d = of()) => { try { return JSON.parse(localStorage.getItem(`sendit-best-${d.level}-${d.length}`)) || 0; } catch { return 0; } };
  const row = (day = today()) => { const { last, row = 0 } = load(); return last && count(day) - count(last) <= 1 && count(day) >= count(last) ? row : 0; };   // 0 once a day has been missed
  const flown = (day = today()) => load().last === day;
  const finished = day => { const { last } = load(); if (last && count(day) <= count(last)) return; try { localStorage.setItem(KEY, JSON.stringify({ last: day, row: row(day) + 1 })); } catch {} };
  const tidy = () => { try { for (const k of Object.keys(localStorage)) { const day = /^sendit-best-.+-daily-(.+)$/.exec(k)?.[1]; if (day && count(day) < count(today()) - 1) localStorage.removeItem(k); } } catch {} };
  if (globalThis.localStorage) tidy();
  News.on('result', r => { if (r.daily && r.finished) News.tell('daily', { day: r.daily, row: row(r.daily) }); });

  // Words for the menu and the results
  const left = (now = new Date()) => { const m = Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 6e4), h = Math.round(m / 60); return m < 60 ? m + (m === 1 ? ' minute' : ' minutes') : h + (h === 1 ? ' hour' : ' hours'); };
  const streak = day => { const n = row(day); return n > 1 ? `${n} days in a row!` : ''; };
  const note = () => { const d = of(), run = streak(); if (flown()) return `${run || 'Done for today!'} Next one in ${left()}.`; return `${best(d) ? LEVELS[d.level].name + ' with a' : 'With a'} borrowed ${GEAR.wings[d.wing].name} and ${GEAR.motors[d.motor].name.replace(/^The /, '')}. ${run || 'Same for everyone.'} Next in ${left()}.`; };
  const said = (day, score, best, record) => `Score ${num(score)}. ${record && score ? 'Your best today!' : `Your best today: ${num(best)}.`} ${streak(day)}`.trim();
  return { DRAW, today, on, of, vary, best, row, flown, finished, note, said, left };
})();
