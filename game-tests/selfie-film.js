// Films a selfie as the player sees it, frame by frame. node selfie-film.js <gameFolder> <level> <wing> <pilot> <outFolder>
(async () => {
  const [dir, level, wing, pilot, out] = process.argv.slice(2), fs = require('fs'); fs.mkdirSync(out, { recursive: true });
  const filmFrom = async from => { const { page, errors, close } = await require('./browser.js')(require('path').resolve(dir), { width: 844, height: 390, scale: 2 });
  await page.addStyleTag({ content: '.pad,#bar,#earsBtn,#modeBtn{visibility:hidden!important}' });
  const go = await page.evaluate(([level, wing, pilot, from]) => { let seed = 7; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    window.__hold = window.__nodraw = 1; Progress.merge({ finished: { river: 1 } }); Player.set({ avatar: pilot }); Selfie.always = true; window.fake = []; window.now = 0; let id = 1e6; window.setTimeout = (f, ms = 0) => { fake.push({ id: ++id, at: now + ms / 1000, f }); return id; }; window.clearTimeout = i => { fake = fake.filter(x => x.id !== i); };
    const key = (code, d) => document.body.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code, bubbles: true })), said = []; let at = null; sendIt.play(level, wing);
    window.one = () => {
      now += 1 / 30; for (const x of fake.filter(x => x.at <= now)) { fake.splice(fake.indexOf(x), 1); x.f(); }
      const C = sendIt.course, s = sendIt.state; said.push(document.getElementById('msg').textContent); const both = said[Math.max(0, said.length - 12)].startsWith('NOW'); at = sendIt.input.guide?.at ?? at; const G = C.follow(s.x, s.z, at), to = C.gems.find(q => q.s > G.s + 14) || C.points.find(p => p.s > G.s + 14) || C.points.at(-1); let e = Math.atan2(to.x - s.x, -(to.z - s.z)) - s.heading; e = Math.atan2(Math.sin(e), Math.cos(e)); e = Math.max(-.6, Math.min(.6, e * 1.2)) - s.bank - s.bankRate * .45;
      key('KeyA', both || e < -.1); key('KeyD', both || e > .1); sendIt.advance(1 / 30); for (const a of document.getAnimations()) { if (a.playState === 'finished') continue; a.pause(); a.t = (a.t ?? 0) + 1000 / 30; const end = a.effect.getComputedTiming().endTime; if (a.t >= end) a.finish(); else a.currentTime = a.t; }
    };
    // Fly it once unseen to learn when the selfie comes, with the same luck both times
    let i = 0; for (; i < 9000 && sendIt.mode === 'fly' && !sendIt.state.crashed && !Selfie.took && i !== from; i++) one(); return { i, took: !!Selfie.took, p: sendIt.progress(), z: sendIt.state.z };
  }, [level, wing, pilot, from]);
  console.log(level, JSON.stringify(go)); if (from < 0) { await close(); return go.i; }
  for (let f = 0; f < 185; f++) { await page.evaluate(() => { window.__nodraw = 0; one(); }); await page.screenshot({ path: `${out}/${String(f).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 93 }); }
  console.log(await page.evaluate(() => JSON.stringify({ off: Selfie.took?.off, words: document.querySelector('#selfie p')?.textContent })), errors.slice(0, 2)); await close(); };
  const i = await filmFrom(-1); await filmFrom(i - 36);
})();
