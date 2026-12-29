// How soon a selfie comes for someone who flies like a person, by keyboard: node selfie-real.js [gameFolder] [levels] [slop=0.3]. Messages fade by the flight's own clock.
(async () => {
  const { page, errors, close } = await require('./browser.js')(require('path').resolve(process.argv[2] || '../game')), slop = +(process.argv[4] || 0.3);
  for (const level of (process.argv[3] || 'river').split(',')) console.log(level, JSON.stringify(await page.evaluate(([level, slop]) => {
    window.__hold = window.__nodraw = 1; Progress.merge({ finished: { river: 1 } }); if (!window.fake) { window.fake = []; let id = 1e6; window.now = 0; const real = setTimeout; window.setTimeout = (f, ms = 0, ...a) => { fake.push({ id: ++id, at: now + ms / 1000, f }); return id; }; window.clearTimeout = i => { fake = fake.filter(x => x.id !== i); }; }
    const out = [], key = (code, d) => document.body.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code, bubbles: true }));
    for (let n = 0; n < 4; n++) {
      localStorage.setItem('sendit-selfie', '1'); sendIt.play(level, 'pudding'); const C = sendIt.course, why = {}; let at = null, noise = 0, began = 0, shot = null, was = null, said = [], hold = 0, a = false, d = false;
      for (let i = 0; i < 9000 && sendIt.mode === 'fly' && !sendIt.state.crashed && !shot; i++) {
        now += 1 / 30; for (const x of fake.filter(x => x.at <= now)) { fake.splice(fake.indexOf(x), 1); x.f(); }
        const s = sendIt.state, m = document.getElementById('msg').textContent; said.push(m); const both = said[Math.max(0, said.length - 12)].startsWith('NOW'); at = sendIt.input.guide?.at ?? at; const G = C.follow(s.x, s.z, at), to = C.gems.find(q => q.s > G.s + 14) || C.points.find(p => p.s > G.s + 14) || C.points.at(-1);
        noise += -noise * 0.03 + (Math.random() - 0.5) * slop; let e = Math.atan2(to.x - s.x, -(to.z - s.z)) - s.heading; e = Math.atan2(Math.sin(e), Math.cos(e)); e = Math.max(-.6, Math.min(.6, e * 1.2 + noise)) - s.bank - s.bankRate * .45; if (--hold < 0) { a = e < -.1; d = e > .1; if (a || d) hold = 5; }
        key('KeyA', both || a); key('KeyD', both || d); sendIt.advance(1 / 30); const T = Selfie.took; if (T && T !== was) { began++; was = T; } if (was?.off && !was.told) { was.told = 1; const c = s.out ? 'engine' : s.fire ? 'fire' : s.stalled ? 'stall' : 'both'; why['off ' + c] = (why['off ' + c] || 0) + 1; } if (T && s.time - T.from > 1.3 && !T.off) shot = +sendIt.progress().toFixed(2);
        if (sendIt.progress() > 0.3 && !T) { why.n = (why.n || 0) + 1; for (const [k, v] of Object.entries({ msg: document.getElementById('msg').classList.contains('on'), bank: Math.abs(s.bank) > .6, hands: Math.min(s.left, s.right) > .25, low: s.y - C.surface(s.x, s.z) < 4, loose: s.loose > .4, pitch: Math.abs(s.pitch) > .4, spot: !Selfie.clear(C).some(q => Math.abs(q - G.s) < 5) })) if (v) why[k] = (why[k] || 0) + 1; }
      }
      out.push({ shot, began, end: sendIt.state.crashed ? sendIt.state.why + ' at ' + sendIt.progress().toFixed(2) : '', why });
    } return out;
  }, [level, slop])).replace(/},{"shot/g, '},\n   {"shot')); console.log(errors.slice(0, 2)); await close();
})();
