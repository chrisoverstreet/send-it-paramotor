// A robot flies a whole level by following the diamonds and the on-screen calls.
// node play.js <level> <wing> [motor] [shots=-60,-900] [out=folder] [length=short|classic|long] [dir=gameFolder] [seasoned=1]   seasoned: someone who has finished a level; shots are z positions to photograph, or shares of the flight like 40%
(async () => {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.includes('=')).map(a => a.split(/=(.*)/s))), [level = 'river', wing = 'pudding', motor] = args.filter(a => !a.includes('='));
  const { page, errors, close } = await require('./browser.js')(opt.dir);
  if (opt.seasoned) await page.evaluate(() => Progress.merge({ finished: { river: 1 } }));
  await page.evaluate(([l, w, m, len]) => {
    window.__hold = 1; window.__nodraw = 1; sendIt.play(l, w, m, len); const C = sendIt.course, key = (code, d) => document.body.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code, bubbles: true })), said = []; let t = 0, at = null, shown = ''; window.log = [];
    window.go = (secs, z) => {
      for (let i = 0; i < secs * 30 && sendIt.mode === 'fly'; i++) {
        t += 1 / 30; const s = sendIt.state, m = document.getElementById('msg').textContent; said.push(m); const both = said[Math.max(0, said.length - 12)].startsWith('NOW');   // reacts 0.4 s late, like a person
        at = sendIt.input.guide ? sendIt.input.guide.at : at; const G = C.follow(s.x, s.z, at); at = G.at; const to = C.gems.find(d => d.s > G.s + 14) || C.points.find(p => p.s > G.s + 14) || C.points.at(-1); let e = Math.atan2(to.x - s.x, -(to.z - s.z)) - s.heading; e = Math.atan2(Math.sin(e), Math.cos(e)); e = Math.max(-.6, Math.min(.6, e * 1.2)) - s.bank - s.bankRate * .45;
        key('KeyA', both || e < -.1); key('KeyD', both || e > .1); if (m !== shown) { shown = m; if (m !== 'Whoosh') log.push(t.toFixed(0) + ' ' + m); } sendIt.advance(1 / 30); if (s.crashed || (z != null && (typeof z === 'string' ? sendIt.progress() * 100 >= +z : s.z < z))) break;
      }
      const s = sendIt.state; return { result: s.crashed ? 'CRASHED: ' + s.why : sendIt.mode === 'crash' ? 'finished' : 'flying', seconds: +t.toFixed(0), z: Math.round(s.z), score: +document.getElementById('score').textContent };
    };
  }, [level, wing, motor, opt.length]);
  for (const z of (opt.shots || '').split(',').filter(Boolean).map(z => z.endsWith('%') ? z.slice(0, -1) : +z)) { await page.evaluate(z => { go(300, z); document.getElementById('msg').style.transition = 'none'; window.__nodraw = 0; sendIt.advance(.001); }, z); await page.screenshot({ path: `${opt.out || '/tmp'}/${level}-${wing}${opt.length ? '-' + opt.length : ''}${typeof z === 'string' ? '-' + z : z}.jpg`, type: 'jpeg', quality: 88 }); await page.evaluate(() => { window.__nodraw = 1; }); }
  if (opt.end !== 'shots') console.log(level, wing, JSON.stringify(await page.evaluate(() => go(sendIt.course.loop ? 110 : 420))), '\n ', await page.evaluate(() => log.join(' | ')));
  console.log(errors.length ? 'ERRORS\n' + errors.join('\n') : '  no page errors'); await close();
})();
