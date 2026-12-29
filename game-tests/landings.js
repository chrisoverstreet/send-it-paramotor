// Lands on every level with every wing: a normal reaction, a late one, one too early and none at all. node landings.js [gameFolder] [level] [out=folder] [wings=pudding,badidea]
(async () => {
  const a = process.argv.slice(2), opt = Object.fromEntries(a.filter(x => x.includes('=')).map(x => x.split('='))), [dir, only] = a.filter(x => !x.includes('='));
  const { page, errors, close } = await require('./browser.js')(dir);
  await page.evaluate(() => { window.__hold = 1; window.__nodraw = 1;
    window.ready = (level, wing) => { sendIt.play(level, wing, 'leafblower'); const C = sendIt.course, p = C.points.reduce((a, b) => Math.abs(b.s - C.finishS + 25) < Math.abs(a.s - C.finishS + 25) ? b : a), s = sendIt.state; Object.assign(s, { ground: false, up: true, rise: 1, air: 30, x: p.x, y: p.y, z: p.z, heading: p.heading, speed: s.wing.speed }); window.t = 0; window.cue = null; window.msgs = []; };
    window.fly = (delay, until) => { const key = (c, d) => document.body.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, bubbles: true })); let at = null;
      while (t < 45 && sendIt.mode === 'fly') { t += 1 / 60; const s = sendIt.state, C = sendIt.course, m = document.getElementById('msg').textContent, gap = s.y - .95 - C.surface(s.x, s.z), G = C.follow(s.x, s.z, at); at = G.at; if (msgs.at(-1) !== m) msgs.push(m);
        if (cue === null && (delay < 0 ? s.y && G.s > C.landing.s && gap < 5.5 : m.startsWith('NOW'))) cue = t; const pull = delay !== null && cue !== null && t - cue > Math.max(0, delay);
        let e = Math.atan2(C.points[Math.min(C.points.length - 1, at + 3)].x - s.x, -(C.points[Math.min(C.points.length - 1, at + 3)].z - s.z)) - s.heading; e = Math.max(-.6, Math.min(.6, Math.atan2(Math.sin(e), Math.cos(e)) * 1.2)) - s.bank - s.bankRate * .45;
        key('KeyA', pull || e < -.1); key('KeyD', pull || e > .1); sendIt.advance(1 / 60);
        if (until === 'cue' && cue !== null) break; if (until === 'down' && (s.ground || s.crashed)) { for (let i = 0; i < 24; i++) sendIt.advance(1 / 60); break; } }
      const s = sendIt.state; return { hit: +(s.hit || 0).toFixed(2), speed: +(s.hitSpeed || 0).toFixed(1), end: s.crashed ? 'crash ' + s.why : s.event || '', mode: sendIt.mode, t: +t.toFixed(1), msgs: msgs.slice(-3).join(' | '), title: document.querySelector('#crash h2')?.textContent, text: document.getElementById('crashT')?.textContent || document.querySelector('#report p')?.textContent, on: !document.getElementById('onward').hidden }; };
  });
  const shot = async n => { await page.evaluate(() => { document.getElementById('msg').style.transition = 'none'; window.__nodraw = 0; sendIt.advance(.001); sendIt.advance(.001); window.__nodraw = 1; }); await page.screenshot({ path: `${opt.out}/${n}.jpg`, type: 'jpeg', quality: 85 }); };
  for (const level of (only ? [only] : ['river', 'mountains', 'dunes', 'beach', 'iceland', 'farm'])) for (const wing of (opt.wings || 'pudding,noodle,weekend,badidea').split(',')) for (const [name, delay] of [['good', .35], ['late', .8], ['early', -1], ['none', null]]) {
    await page.evaluate(([l, w]) => ready(l, w), [level, wing]);
    if (opt.out && name === 'good') { await page.evaluate(d => { while (sendIt.course.follow(sendIt.state.x, sendIt.state.z).s < sendIt.course.landing.s - 45 && t < 30) { t += 1 / 60; sendIt.advance(1 / 60); } }, delay); await shot(`${level}-${wing}-1`); await page.evaluate(d => fly(d, 'cue'), delay); await shot(`${level}-${wing}-2`); await page.evaluate(d => fly(d, 'down'), delay); await shot(`${level}-${wing}-3`); }
    const r = await page.evaluate(d => fly(d), delay); console.log(level, wing, name, JSON.stringify(r)); if (opt.out && name !== 'late' && name !== 'early') { await page.evaluate(() => { for (let i = 0; i < 40; i++) sendIt.advance(.05); }); await shot(`${level}-${wing}-${name === 'good' ? 4 : 5}`); }
  }
  console.log(errors.length ? 'ERRORS\n' + errors.join('\n') : 'no page errors'); await close();
})();
