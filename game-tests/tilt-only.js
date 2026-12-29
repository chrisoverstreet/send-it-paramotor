// A robot flies by tilting alone, with a person's delay, speed and shaky hands: takeoff, hops, dives, landing. Then what each tilt does.
// node tilt-only.js [gameFolder] [level,level] [wing] [out=folder]   The phone starts at a 50 degree hold and sinks 8 degrees during a flight.
(async () => {
  const args = process.argv.slice(2).filter(a => !a.includes('=')), out = process.argv.find(a => a.startsWith('out='))?.slice(4) || '/tmp'; let bad = 0;
  const ok = (n, yes, got = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', n, yes ? '' : JSON.stringify(got)); };
  const { page, errors, close } = await require('./browser.js')(args[0]);
  await page.evaluate(() => {
    window.__hold = 1; window.__nodraw = 1; window.__clock = 1000; performance.now = () => __clock; Object.defineProperty(screen.orientation, 'angle', { get: () => 90 }); const R = Math.PI / 180;
    // Held in landscape: roll and pitch in degrees, turned into what the phone would report
    window.tilt = (roll, pitch) => { const p = pitch * R, q = roll * R, ux = Math.sin(p) * Math.cos(q), uy = Math.sin(q), uz = Math.cos(p) * Math.cos(q); let beta = Math.asin(uy), gamma = Math.atan2(-ux, uz); if (Math.abs(gamma) > Math.PI / 2) { gamma -= Math.sign(gamma) * Math.PI; beta = (uy < 0 ? -1 : 1) * Math.PI - beta; } dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: beta / R, gamma: gamma / R })); };
    window.hand = { roll: 3, pitch: 50 }; window.base = { roll: 3, pitch: 50 };
    window.rest = secs => { for (let i = 0; i < secs * 30; i++) { __clock += 1000 / 30; tilt(base.roll + (hand.roll - base.roll), hand.pitch); sendIt.advance(1 / 30); } };
    setInterval(() => tilt(hand.roll, hand.pitch), 30);
  });
  await page.evaluate(() => { hand = { roll: 0, pitch: 50 }; }); await page.evaluate(async () => { const a = Lean.ask(); await a; }); ok('tilt only is on by default', await page.evaluate(() => TiltOnly.on));
  await page.waitForTimeout(100); ok('angles come out right', await page.evaluate(() => { for (const [r, p] of [[0, 50], [20, 30], [-15, 80], [10, 100], [5, -10]]) { tilt(r, p); const a = Lean.angles; if (Math.abs(a.roll - r) > 0.1 || Math.abs(a.pitch - p) > 0.1) return false; } return true; }), await page.evaluate(() => Lean.angles));
  for (const level of (args[1] || 'river').split(',')) {
    const r = await page.evaluate(([level, wing]) => {
      Progress.merge({ finished: {} }); sendIt.play(level, wing); const C = sendIt.course, log = [], said = [], seen = {}; let t = 0, at = null, shown = '', noise = 0; hand = { roll: 2, pitch: 50 };
      const slide = (k, to, rate) => { const d = to - hand[k]; hand[k] += Math.sign(d) * Math.min(Math.abs(d), rate / 30); }, off = News.on('flight', e => { seen[e.event] = (seen[e.event] || 0) + 1; });
      while (t < 420 && sendIt.mode === 'fly') {
        t += 1 / 30; __clock += 1000 / 30; const s = sendIt.state, m = document.getElementById('msg').textContent; said.push(m); const heard = said[Math.max(0, said.length - 12)], both = heard.startsWith('NOW'), sink = 8 * sendIt.progress();
        at = sendIt.input.guide ? sendIt.input.guide.at : at; const G = C.follow(s.x, s.z, at); at = G.at; const to = C.gems.find(d => d.s > G.s + 14) || C.points.find(p => p.s > G.s + 14) || C.points.at(-1); let e = Math.atan2(to.x - s.x, -(to.z - s.z)) - s.heading; e = Math.atan2(Math.sin(e), Math.cos(e)); e = Math.max(-.6, Math.min(.6, e * 1.2)) - s.bank - s.bankRate * .45;
        noise += (-noise * 0.1 + (Math.random() - 0.5) * 0.8); slide('roll', 2 + (both || s.ground ? 0 : Math.max(-26, Math.min(26, e * 60))) + noise, 140); slide('pitch', 50 - sink + (both ? 22 : 0) + noise, s.ground && !both ? 18 : 110);
        tilt(hand.roll, hand.pitch); if (m !== shown) { shown = m; if (m !== 'Whoosh') log.push(t.toFixed(0) + ' ' + m); } sendIt.advance(1 / 30); if (s.crashed) break;
      }
      const s = sendIt.state; return { result: s.crashed ? 'CRASHED: ' + s.why : sendIt.mode === 'crash' ? 'finished' : 'flying', secs: Math.round(t), score: +document.getElementById('score').textContent, how: s.how, seen, log: log.join(' | ') };
    }, [level, args[2] || 'pudding']);
    ok(`${level}: flown by tilt alone, no stall or collapse`, r.result === 'finished' && !r.seen.stall && !r.seen.collapse && r.seen.takeoff && !r.seen.dropped, r); console.log('    ', r.result, r.secs + ' s', r.score, JSON.stringify(r.seen)); if (process.env.LOG) console.log(r.log);
  }
  const fly = () => page.evaluate(() => { hand = { roll: 0, pitch: 50 }; tilt(0, 50); sendIt.play('practice', 'pudding'); const s = sendIt.state, p = sendIt.course.points[60]; Object.assign(s, { ground: false, up: true, rise: 1, air: 10, x: p.x, y: p.y + 10, z: p.z, heading: p.heading, speed: 11 }); rest(1.3); });
  const look = (roll, pitch, secs = 0.6) => page.evaluate(([roll, pitch, secs]) => { hand = { roll, pitch }; rest(secs); const i = sendIt.input, s = sendIt.state; return { l: +i.left.toFixed(2), r: +i.right.toFixed(2), lean: +i.shift.toFixed(2), bar: i.bar, fold: s.foldL + s.foldR }; }, [roll, pitch, secs]);
  const shot = async n => { await page.evaluate(() => { document.getElementById('msg').style.transition = 'none'; window.__nodraw = 0; sendIt.advance(.001); }); await page.screenshot({ path: `${out}/tilt-only-${n}.jpg`, type: 'jpeg', quality: 85 }); await page.evaluate(() => { window.__nodraw = 1; }); };
  await fly(); let r = await look(0, 50); ok('level pulls nothing', !r.l && !r.r && !r.lean && !r.bar, r); r = await look(4, 54); ok('small wobbles pull almost nothing', r.l < 0.05 && r.r < 0.12 && !r.bar, r);
  await fly(); r = await look(-20, 50); ok('left leans left and pulls the left brake', r.l > 0.5 && r.r < 0.1 && r.lean < -0.6 && !r.bar, r); await shot('left'); await fly(); r = await look(20, 50); ok('right does the same on the right', r.r > 0.5 && r.l < 0.1 && r.lean > 0.6, r);
  await fly(); r = await look(0, 70); ok('back pulls both', r.l > 0.6 && r.r > 0.6 && !r.bar, r); await shot('back');
  await fly(); r = await look(0, 34); ok('forward puts the speed bar on', r.bar && !r.l && !r.r, r); await shot('bar'); r = await look(25, 34, 1.5); ok('forward and right only leans, and folds nothing', r.bar && !r.r && r.lean > 0.7 && !r.fold, r); r = await look(0, 72, 0.7); ok('straight from forward to back brakes without a collapse', r.l > 0.6 && !r.bar && !r.fold, r);
  await fly(); r = await look(0, 44, 8); r = await look(0, 38, 8); r = await look(0, 38, 14); ok('sinking arms never set off the speed bar', !r.bar && !r.l, r);
  r = await page.evaluate(() => { const s = sendIt.state; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' })); hand = { roll: 8, pitch: 75 }; document.getElementById('resume').click(); rest(1.2); return [sendIt.input.left, sendIt.input.right, sendIt.input.bar]; }); ok('after a pause, the new hold is level', !r[0] && !r[1] && !r[2], r);
  await page.touchscreen.tap(200, 250); await page.evaluate(() => { for (const t of ['pointerdown', 'pointermove']) document.getElementById('touch').dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', clientX: 100, clientY: t === 'pointerdown' ? 150 : 350, bubbles: true })); rest(0.3); }); r = await look(8, 75); ok('thumbs do nothing', !r.l && !r.r, r);
  ok('no page errors', !errors.length, errors.join('\n')); await close(); console.log(bad ? bad + ' failed' : 'all good'); process.exit(bad ? 1 : 0);
})();
