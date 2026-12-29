// Flies levels by robot and checks the selfie: when it happens, what the picture shows, and how rarely.
// node selfie.js [gameFolder] [levels=river,farm] [wing=pudding] [out=/tmp] [size=844x390] [pilot=gus]
(async () => {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.includes('=')).map(a => a.split(/=(.*)/s))), dir = args.find(a => !a.includes('=')), [width, height] = (opt.size || '844x390').split('x').map(Number), out = opt.out || '/tmp';
  const { page, errors, close } = await require('./browser.js')(dir && require('path').resolve(dir), { width, height, scale: 2 }); let bad = 0; const check = (ok, what) => { if (!ok) bad++; console.log(ok ? '  ok  ' : '  BAD ', what); };
  await page.evaluate(p => { Progress.merge({ finished: { river: 1 } }); if (p) Player.set({ avatar: p }); window.__hold = 1; }, opt.pilot);
  const fly = (level, wing, until) => page.evaluate(([l, w, until]) => {
    window.__nodraw = 1; const key = (code, d) => document.body.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code, bubbles: true })); if (l) { sendIt.play(l, w); window.said = []; window.at = null; }
    const C = sendIt.course; for (let i = 0; i < 9000 && sendIt.mode === 'fly' && !sendIt.state.crashed; i++) {
      const s = sendIt.state, T = Selfie.took; if (until === 'out' && T && s.time - T.from > 0.9 || until === 'click' && T?.shot || until === 'after' && T && s.time - T.from > 1.6) return { t: +s.time.toFixed(1), z: Math.round(s.z), done: +sendIt.progress().toFixed(2), off: T.off };
      const m = document.getElementById('msg').textContent; said.push(m); if (said.length > 60 && said.at(-60) === m) document.getElementById('msg').classList.remove('on'); const both = said[Math.max(0, said.length - 12)].startsWith('NOW');
      window.at = sendIt.input.guide ? sendIt.input.guide.at : window.at; const G = C.follow(s.x, s.z, window.at), to = C.gems.find(d => d.s > G.s + 14) || C.points.find(p => p.s > G.s + 14) || C.points.at(-1); let e = Math.atan2(to.x - s.x, -(to.z - s.z)) - s.heading; e = Math.atan2(Math.sin(e), Math.cos(e)); e = Math.max(-.6, Math.min(.6, e * 1.2)) - s.bank - s.bankRate * .45;
      key('KeyA', both || e < -.1); key('KeyD', both || e > .1);
      const T2 = Selfie.took, near = T2 && !T2.shot && !T2.off && s.time - T2.from > 1.15; if (near) window.__nodraw = 0; sendIt.advance(1 / 30); window.__nodraw = 1;
    }
    return { end: sendIt.state.crashed ? 'crashed ' + sendIt.state.why : sendIt.mode, seen: !!document.querySelector('#selfie') };
  }, [level, wing, until]);
  const pic = async name => { await page.evaluate(() => { window.__nodraw = 0; sendIt.advance(.001); document.getAnimations().forEach(a => a.finish()); }); await page.screenshot({ path: `${out}/selfie-${name}.jpg`, type: 'jpeg', quality: 88 }); };
  const wing = opt.wing || 'pudding';
  for (const level of (opt.levels || 'river').split(',')) {
    await page.evaluate(() => { Selfie.always = true; });
    const a = await fly(level, wing, 'out'); console.log(level, JSON.stringify(a)); if (a.end) { check(false, 'a selfie on ' + level); continue; } await pic(level + '-out');
    const b = await fly(null, null, 'click'); console.log('  click', JSON.stringify(b)); await fly(null, null, 'after'); await pic(level + '-photo');
    const url = await page.evaluate(() => document.querySelector('#selfie canvas')?.toDataURL('image/png')); if (url) require('fs').writeFileSync(`${out}/selfie-${level}-close.png`, Buffer.from(url.split(',')[1], 'base64')); check(!!url, 'a selfie on ' + level);
  }
  // How often: start 40 flights and count the ones with one due
  const often = await page.evaluate(() => { Selfie.always = false; window.__nodraw = 1; localStorage.removeItem('sendit-selfie'); const got = []; for (let i = 1; i <= 40; i++) { sendIt.play('river'); if (Selfie.due) { got.push(i); localStorage.setItem('sendit-selfie', JSON.stringify(3 + i % 3)); } } return got; });
  const gaps = often.slice(1).map((n, i) => n - often[i]); check(often[0] === 2 && gaps.every(g => g >= 3 && g <= 5), 'due on flights ' + often.join(', '));
  check(!errors.length, 'no page errors ' + errors.slice(0, 3).join('\n')); await close(); process.exit(bad ? 1 : 0);
})();
