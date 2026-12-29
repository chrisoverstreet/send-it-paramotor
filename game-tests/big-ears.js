// Flies the mountain with big ears by each way to fly, reacting 0.4 s after the calls, and checks the rings, the streak and the way back.
// node big-ears.js <gameFolder> keys|thumbs|tilt|never [wing] [shots=1] [out=folder] [size=844x390] [level=mountains]
(async () => {
  const a = process.argv.slice(2), opt = Object.fromEntries(a.filter(x => x.includes('=')).map(x => x.split('='))), [dir, how = 'keys', wing = 'pudding'] = a.filter(x => !x.includes('='));
  const [width, height] = (opt.size || '844x390').split('x').map(Number), { page, errors, close } = await require('./browser.js')(dir, { width, height });
  await page.evaluate(() => { window.__hold = 1; window.__nodraw = 1; Progress.merge({ finished: { river: 1 } }); });
  await page.evaluate(([level, wing, how]) => {
    window.__clock = 1000; performance.now = () => __clock; Object.defineProperty(Lean, 'x', { value: 1 });
    if (how === 'tilt') { Object.defineProperty(TiltOnly, 'on', { get: () => true }); Object.defineProperty(TiltOnly, 'words', { get: () => true }); TiltOnly.read = (s, input) => { input.left = hand.l; input.right = hand.r; input.shift = (hand.r - hand.l) * .7; }; }
    if (how !== 'keys') Keyboard.use(false); window.hand = { l: 0, r: 0 };
    sendIt.play(level, wing); const C = sendIt.course, $ = id => document.getElementById(id), said = [], log = window.log = [], rings = window.rings = []; let t = 0, at = null, shown = '', on = false;
    const key = (code, d) => document.body.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code, bubbles: true })), point = (el, type, id, x, y) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', clientX: x, clientY: y, bubbles: true }));
    News.on('ring', e => rings.push(e.gold ? 'gold' + e.n : 'white')); News.on('streak lost', e => log.push('STREAK LOST ' + e.streak)); News.on('flight', e => log.push('<' + e.event + '>'));
    const ears = want => { if (want === on) return; on = want; if (how === 'keys') key('KeyE', want); if (how === 'thumbs') { if (want && $('ears').hidden) log.push('NO BUTTON'); point($('ears'), want ? 'pointerdown' : 'pointerup', 41, 200, 300); } if (how === 'tilt') for (const id of [51, 52]) point($('touch'), want ? 'pointerdown' : 'pointerup', id, id * 5, 300); };
    window.go = z => {
      while (t < 420 && sendIt.mode === 'fly') {
        t += 1 / 30; __clock += 1000 / 30; const s = sendIt.state, m = $('msg').textContent; said.push(m); const heard = said[Math.max(0, said.length - 12)], both = heard.startsWith('NOW');
        at = sendIt.input.guide ? sendIt.input.guide.at : at; const G = C.follow(s.x, s.z, at); at = G.at;
        if (how !== 'never') { if (heard.startsWith('Big ears NOW')) ears(true); if (on && (heard.startsWith('Open up') || G.s > C.drops[0].last + 25)) ears(false); }
        const to = (!on && C.gems.find(d => d.s > G.s + 14)) || C.points.find(p => p.s > G.s + 14) || C.points.at(-1); let e = Math.atan2(to.x - s.x, -(to.z - s.z)) - s.heading; e = Math.atan2(Math.sin(e), Math.cos(e)); e = Math.max(-.6, Math.min(.6, e * 1.2)) - s.bank - s.bankRate * .45;
        const l = both || e < -.1, r = both || e > .1;
        if (how === 'tilt') { hand.l += ((l ? both ? 1 : .7 : 0) - hand.l) * (s.primed ? .03 : .25); hand.r += ((r ? both ? 1 : .7 : 0) - hand.r) * (s.primed ? .03 : .25); } else if (how === 'thumbs') for (const [side, id, x, want] of [['l', 61, 100, l && !on], ['r', 62, innerWidth - 100, r]]) { const to = want ? Math.min(1, both ? 1 : .8) : 0, goal = hand[side] + Math.max(s.primed ? -.022 : -.4, Math.min(.35, to - hand[side])); if (goal > 0 && !hand[side]) point($('touch'), 'pointerdown', id, x, 120); hand[side] = Math.max(0, goal); if (hand[side] > 0) point($('touch'), 'pointermove', id, x, 125 + hand[side] * ($('padL').clientHeight - 48) * s.wing.reach); else point($('touch'), 'pointerup', id, x, 120); }
        else { key('KeyA', l); key('KeyD', r); }
        if (m !== shown) { shown = m; if (m !== 'Whoosh') log.push(t.toFixed(0) + ' ' + m); } sendIt.advance(1 / 30); if (s.crashed || (z != null && s.z < z)) break;
      }
      const s = sendIt.state; return { result: s.crashed ? 'CRASHED: ' + s.why : sendIt.mode === 'crash' ? 'finished' : 'flying', secs: Math.round(t), z: Math.round(s.z), y: Math.round(s.y), score: +$('score').textContent, ears: s.ears, rings: rings.join(' ') };
    };
  }, [opt.level || 'mountains', wing, how]);
  if (opt.shots) for (const z of (opt.at || '-340,-383,-398,-418,-440,-470,-515,-545').split(',').map(Number)) { const r = await page.evaluate(z => { const r = go(z); document.getElementById('msg').style.transition = 'none'; window.__nodraw = 0; sendIt.advance(.001); return r; }, z); await page.screenshot({ path: `${opt.out || '/tmp'}/ears-${how}-${width}${z}.jpg`, type: 'jpeg', quality: 85 }); await page.evaluate(() => { window.__nodraw = 1; }); console.log(z, JSON.stringify(r)); }
  if (opt.stop) console.log(await page.evaluate(() => log.join(' | '))); else console.log(how, wing, JSON.stringify(await page.evaluate(() => go())), '\n ', await page.evaluate(() => log.join(' | ')));
  console.log(errors.length ? 'ERRORS\n' + errors.join('\n') : '  no page errors'); await close();
})();
