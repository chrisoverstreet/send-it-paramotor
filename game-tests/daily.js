// The next days of the daily flight: what comes up, that every phone agrees, and that a robot can finish each one.
// node daily.js [gameFolder] [days=14] [from=2026-12-28] [shots=folder]
(async () => {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.includes('=')).map(a => a.split('='))), dir = args.find(a => !a.includes('=')) || require('path').join(__dirname, '../game'); require('./load.js')(dir);
  const from = opt.from || Daily.today(), day = i => new Date(Date.parse(from + 'T00:00:00Z') + i * 864e5).toISOString().slice(0, 10), days = Array.from({ length: +opt.days || 14 }, (_, i) => day(i)), seen = {}; let bad = 0;
  // A year of dates on paper: no level or gear twice running, everything gets its share, every course has what it needs
  let was = null; for (let i = 0; i < 366; i++) { const d = Daily.of(day(i)); for (const k of ['level', 'wing', 'motor']) { if (was?.[k] === d[k]) { bad++; console.log('SAME TWICE', k, d.day); } (seen[k] ||= {})[d[k]] = (seen[k][d[k]] || 0) + 1; } was = d; } console.log(JSON.stringify(seen));
  const D = Daily.DRAW.at(-1), out = [...Object.values(LEVELS).filter(l => !l.free && !D.levels.includes(l.id)), ...Object.keys(GEAR.wings).filter(w => !D.wings.includes(w)), ...Object.keys(GEAR.motors).filter(m => !D.motors.includes(m))]; if (out.length) console.log('NOT IN THE DRAW YET (add a line to DRAW in daily.js):', out.map(o => o.id || o).join(', '));
  const { page, errors, close } = await require('./browser.js')(dir);
  await page.evaluate(() => { window.__hold = window.__nodraw = 1; });
  for (const d of days) {
    const here = Daily.of(d), C = COURSES[here.level](here.length), hard = C.gates.filter(g => !g.easy).length, first = C.legs.map(l => Math.round(C.points[l.from].z) + ' to ' + Math.round(C.points[l.to].z)).join(', ');
    const r = await page.evaluate(d => {
      const o = Daily.of(d); sendIt.play(o.level, o.wing, o.motor, o.length); const C = sendIt.course, key = (code, on) => document.body.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, bubbles: true })), said = []; let t = 0, at = null;
      for (let i = 0; i < 30 * 420 && sendIt.mode === 'fly'; i++) {
        t += 1 / 30; const s = sendIt.state; said.push(document.getElementById('msg').textContent); const both = said[Math.max(0, said.length - 12)].startsWith('NOW');
        at = sendIt.input.guide ? sendIt.input.guide.at : at; const G = C.follow(s.x, s.z, at); at = G.at; const to = C.gems.find(q => q.s > G.s + 14) || C.points.find(p => p.s > G.s + 14) || C.points.at(-1); let e = Math.atan2(to.x - s.x, s.z - to.z) - s.heading; e = Math.max(-.6, Math.min(.6, Math.atan2(Math.sin(e), Math.cos(e)) * 1.2)) - s.bank - s.bankRate * .45;
        key('KeyA', both || e < -.1); key('KeyD', both || e > .1); sendIt.advance(1 / 30); if (s.crashed) return { crashed: s.why, z: Math.round(s.z), leg: sendIt.leg, o: JSON.stringify(o) };
      }
      return { t: Math.round(t), score: +document.getElementById('score').textContent, text: document.getElementById('crashS').textContent, squares: JSON.parse(localStorage['sendit-daily-card'] || '{}'), o: JSON.stringify(o) };
    }, d);
    if (r.o !== JSON.stringify(here)) { bad++; console.log('DISAGREES', d); } if (r.crashed || !hard) bad++;
    console.log(d, here.level, here.wing, here.motor, C.flip ? 'flipped' : '', '|', first, '|', hard, 'hard gates |', r.crashed ? `CRASHED: ${r.crashed} at ${r.z}, stretch ${r.leg + 1}` : `${r.t} s, ${r.text} ${(r.squares.squares || '') + (r.squares.end || '')}`);
  }
  console.log(errors.length ? errors.join('\n') : 'no page errors', bad ? bad + ' PROBLEMS' : 'all good'); await close();
})();
