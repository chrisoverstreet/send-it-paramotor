// One real player and five made-up ones who fly the line on a jittery connection
const { start, bot, wait, log } = require('./live-lib.js'), B = 'http://localhost:8787';
(async () => {
  const { b, errors, open, shot } = await start(), A = await open('Marla', 'gus'); await A.evaluate(() => Live.open()); await A.waitForSelector('#live .crew'); const code = await A.evaluate(() => Live.code);
  await A.selectOption('#live [name=length]', 'classic');
  const looks = [['Big Dave', 'gerald', 'noodle', '#f2b632'], ['Pip', 'mort', 'weekend', '#2f8f94'], ['Otis', 'gus', 'badidea', '#4a6fa5'], ['Lucky', 'zork', 'pudding', '#7fa653'], ['Señor Send', 'gus', 'noodle', '#d9573f']];
  const bots = []; for (const [name, avatar, wing, helmet] of looks) bots.push(await bot(B, code, { name, avatar, wing, helmet, suit: helmet, motor: 'espresso', paint: name === 'Pip' ? { pattern: 'rays', colors: ['#fdf6e4', '#ee7fa4', '#5d4688', '#22304a'] } : null }));
  await wait(300); await shot(A, 'six-lobby'); const pts = await A.evaluate(() => { const C = COURSES.river(); return C.points.map(p => [p.x, p.y, p.z, p.heading, p.s]); }), at = s => { let i = pts.findIndex(p => p[4] > s); if (i < 1) i = 1; const a = pts[i - 1], c = pts[i], k = (s - a[4]) / (c[4] - a[4]); return a.map((v, j) => v + (c[j] - v) * k); };
  await A.evaluate(() => { window.seen = {}; const add = sendIt.world.flyers.add; sendIt.world.flyers.add = o => { const f = add(o), show = f.show; f.show = (st, dt) => { (seen[o.name] ||= []).push([performance.now(), st.x, st.y, st.z, st.fade]); return show(st, dt); }; return f; }; }); let t0 = 0; bots[0].on.go = () => { t0 = Date.now() + 3000; }; await A.click('#live [data-do=go]'); await wait(1500);
  const base = pts.findIndex(p => p[4] >= 0);
  // place A in the air on the line, and the bots around it
  await A.evaluate(() => { const C = sendIt.course; window.at0 = null; const s = sendIt.state, p = C.points.find(q => q.s > 330); Object.assign(s, { x: p.x, y: p.y, z: p.z, heading: p.heading, ground: false, up: true, rise: 1, air: 10, speed: s.wing.speed }); });
  let S = 330; const go = Date.now(), beat = setInterval(() => { const t = (Date.now() - go) / 1000; bots.forEach((p, i) => { const q = at(S + 10.5 * t + [6, 12, 40, -4, 90][i]), lag = Math.random() * 200, m = ['p', Date.now() - go + 5000, 0, q[0] + Math.sin(t + i) * 3, q[1] + Math.sin(t * 0.8 + i), q[2], q[3], Math.sin(t * 1.3 + i) * 0.5, 0, 0, 0, 0.2, 0.1, 0.5, 0, 0, 1, 10.5, 2, 100 * i, 0.2]; setTimeout(() => p.say(m), lag); }); }, 200);
  await wait(2500); const info = f => A.evaluate(f => { if (f != null) for (const p of [1]) window.__hide = f; window.__nodraw = 0; sendIt.advance(0.001); const i = R.info.render; const r = [i.calls, i.triangles]; window.__nodraw = 1; return r; }, f);
  log('draws, triangles with five friends', await info()); await shot(A, 'six1'); await wait(1500); await shot(A, 'six2'); await wait(3000); await shot(A, 'six3'); log(await A.innerText('#liveStrip'));
  // smoothness: how much the drawn speed varies from frame to frame, against the true 10.5 m/s
  await A.evaluate(() => { window.seen = {}; }); await wait(8000); log('mode', await A.evaluate(() => sendIt.mode + ' ' + sendIt.state.crashed));
  const seen = await A.evaluate(() => seen); for (const [n, l] of Object.entries(seen)) { const v = []; for (let i = 1; i < l.length; i++) { const dt = (l[i][0] - l[i - 1][0]) / 1000; if (dt > 0.004) v.push(Math.hypot(l[i][1] - l[i - 1][1], l[i][3] - l[i - 1][3]) / dt); } v.sort((a, b) => a - b); log(n, 'frames', l.length, 'speed 5%/50%/95%', [0.05, 0.5, 0.95].map(k => v[Math.floor(v.length * k)]?.toFixed(1)).join(' / ')); }
  clearInterval(beat); await wait(1200); log('after silence', await A.evaluate(() => [...document.querySelectorAll('#liveStrip span')].map(x => x.textContent).join())); await wait(3500); log('later', await A.evaluate(() => [...document.querySelectorAll('#liveStrip span')].map(x => x.textContent).join()));
  log(errors.length ? 'ERRORS ' + errors.join('\n') : 'no errors'); await b.close(); process.exit();
})().catch(e => { console.log('FAILED', e); process.exit(1); });
