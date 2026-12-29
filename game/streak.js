// Miss-free streaks: diamonds hit in a row without letting a yellow one go by. Pinks add to a streak, but skipping them is
// fine. Every tenth diamond pays a bonus that grows. game.js calls start() for each flight, hit() for each diamond and step()
// as the flight goes on. Tells News 'streak' { streak, points } for each bonus and 'streak lost' { streak } after 5 or more.
globalThis.Streak = (() => {
  const EACH = 10, GROW = 20, MOST = 100, BEHIND = 10, GRACE = 4;   // a yellow this many meters behind the pilot was missed
  // Diamonds around a hop or a dive don't end a streak: that's where hands are busiest, and it depends on split-second timing
  const busy = (course, d) => course.gates.some(g => (g.leg || 0) === (d.leg || 0) && d.s - g.s > -40 && d.s - g.s < 60);
  const pay = n => n % EACH ? 0 : Math.min(MOST, GROW * n / EACH);
  const most = diamonds => { let sum = 0; for (let n = EACH; n <= diamonds; n += EACH) sum += pay(n); return sum; };   // the most one flight can earn, for the leaderboard's limits
  let now = 0, best = 0, got = new Set(), judged = new Set(), quiet = 0, hide = 0;
  const box = () => globalThis.document?.getElementById('streak');
  const show = (text, look = '') => { const b = box(); if (!b) return; clearTimeout(hide); b.textContent = text; b.className = look; b.hidden = !text; };
  const start = () => { now = best = quiet = 0; got.clear(); judged.clear(); show(''); };
  const hit = (d, add, say) => {
    got.add(d); now++; best = Math.max(best, now); const points = pay(now); if (now >= 3) show(`${now} in a row`, points ? 'up' : '');
    if (points) { add(points); News.tell('streak', { streak: now, points }); say(`${now} in a row! +${points}`); } return now;
  };
  const lost = () => { const was = now; now = 0; if (was < 3) return; show(`Missed! ${was}`, 'lost'); hide = setTimeout(() => show(''), 1600); if (was >= 5) News.tell('streak lost', { streak: was }); };
  // s: the pilot, at: how far along the course. An engine that's out, a wing on fire or big ears isn't a miss, nor is getting back afterwards.
  const step = (s, course, leg, at) => {
    if (s.out || s.fire || s.ground || s.ears > 0.3) quiet = s.time + GRACE;
    for (const d of course.gems) {
      if (!course.loop && d.leg !== leg) continue; const past = course.loop ? (at - d.s + course.length) % course.length : at - d.s;
      if (past > BEHIND && past < 60) { if (judged.has(d)) continue; judged.add(d); if (!got.delete(d) && now && s.time > quiet && !busy(course, d)) lost(); } else if (course.loop && past >= 60) judged.delete(d);
    }
  };
  return { start, hit, step, pay, most, get now() { return now; }, get best() { return best; } };
})();
