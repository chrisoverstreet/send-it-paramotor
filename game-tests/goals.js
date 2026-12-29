// The three small goals: every goal can be finished and reads well, nothing locked is ever offered, and points go to gear, never to the score.
// node goals.js [gameFolder] [out=folder]: also pictures of the menu card, panel, strip in flight, pause and results on three screens
(async () => {
  const args = process.argv.slice(2), out = (args.find(a => a.startsWith('out=')) || 'out=/tmp').slice(4), { page, errors, close } = await require('./browser.js')(args.find(a => !a.includes('=')));
  const r = await page.evaluate(() => {
    window.__hold = window.__nodraw = 1; const bad = [], texts = new Set(), ok = (t, what) => t || bad.push(what), tell = News.tell, start = (o = {}) => tell('start', { level: 'river', length: 'classic', wing: 'pudding', motor: 'leafblower', ...o });
    // A long run of flights by a new player: only offers what's open, three different kinds, never the same goal twice
    const seen = {}; let paid = 0;
    const flights = n => { for (let i = 0; i < n; i++) {
      start(); for (const g of Goals.now) { texts.add(g.text); seen[g.id] = 1; const G = Goals.ALL[g.id]; if (g.id.startsWith('spot-')) ok(G.open(), 'locked level: ' + g.text); if (g.x) ok(G.pick().includes(g.x), 'locked pick: ' + g.text); ok(g.text.length <= 45, 'long: ' + g.text); }
      ok(new Set(Goals.now.map(g => Goals.ALL[g.id].kind || g.id)).size === 3, 'same kind: ' + Goals.now.map(g => g.id));
      const was = Goals.done, g = Goals.now[i % 3], G = Goals.ALL[g.id]; if (G.own && g.id === 'next') start({ level: g.x });
      const lv = g.id.startsWith('spot-') && { geese: 'river', wire: 'river', laundry: 'mountains', ice: 'mountains', worm: 'dunes', fire: 'dunes', whale: 'beach', dolphin: 'beach', trolls: 'iceland', steam: 'iceland', combines: 'farm', pig: 'farm', rams: 'canyon', fin: 'canyon', stage: 'flyin', dragon: 'towers', net: 'towers' }[g.id.slice(5)]; if (lv) start({ level: lv });
      const types = ['wire', 'laundry', 'iceArch', 'worm', 'fireLine', 'whale', 'trollRope', 'steamVents', 'combines', 'ramBridge', 'rimFin', 'stage', 'dragonBoat', 'liftNet'];
      if (G.on !== 'end') for (let n = 0; n < 250 && Goals.now[i % 3].got < g.need; n++) for (const e of [{ wing: false, streak: 60 }, { wing: true, streak: 60 }, { how: 'butter' }, { secs: .25 }, { why: 'splash' }, { name: 'Wingover' }, { name: 'Barrel roll' }, { chain: 5 }, { nice: true }, { type: 'pig' }, ...types.map(type => ({ gate: { kind: GATES[type].kind, type } }))]) { if (G.on === 'gem' && !('wing' in e) || G.on === 'clear' && !e.gate || Goals.now[i % 3].got >= g.need) continue; tell(G.on, { level: g.id === 'next' ? g.x : 'river', wing: g.x || 'pudding', motor: g.x || 'leafblower', length: g.x || 'classic', ...(e.wing === undefined ? e : G.on === 'gem' ? e : {}) }); }
      const n = Goals.land({ score: 3500, finished: true, restarted: false }); ok(Goals.done > was || g.id === 'clean' && g.need > 1, 'cannot finish: ' + g.id + ' ' + g.text); ok(n > 0 || g.id === 'clean', 'paid nothing: ' + g.id); paid += n;
    } };
    flights(60); const early = Object.keys(seen).filter(id => id.startsWith('spot-')); ok(early.every(id => /geese|wire/.test(id)), 'early spots: ' + early);
    Progress.merge({ points: 99999, finished: { river: 1, mountains: 1, dunes: 1, beach: 1, iceland: 1, farm: 1, canyon: 1, flyin: 1, towers: 1 } }); flights(900);
    const never = Object.keys(Goals.ALL).filter(id => !seen[id]); ok(!never.length, 'never offered: ' + never);
    // Practice counts nothing, a daily flight counts only what isn't the player's choice, and a swap can be had once a flight
    Goals.set([['finish', 1], ['gems', 0], ['wing', 0, 'pudding']], 5); start({ level: 'practice' }); tell('finish', { level: 'practice', wing: 'pudding' }); ok(Goals.now.every(g => !g.got), 'practice counted'); ok(Goals.land({ score: 1, finished: true }) === 0, 'practice paid');
    start({ daily: '2026-12-28' }); tell('finish', { level: 'river', wing: 'pudding' }); ok(Goals.now[0].got === 1 && !Goals.now[2].got, 'daily: ' + JSON.stringify(Goals.now)); Goals.land({ score: 1, finished: true });
    const card = document.getElementById('goalCard'); card.click(); const names = () => Goals.now.map(g => g.id + g.x).join(); let was = names(); document.querySelector('[data-swap="1"]').click(); ok(names() !== was, 'swap did nothing'); was = names(); document.querySelector('[data-swap="0"]').click(); ok(names() === was, 'swapped twice'); document.getElementById('goalSheet').close();
    // Leaving halfway keeps what was done, and pays it
    Goals.set([['crash', 0], ['gems', 0], ['rings', 0]], 5); start(); tell('crash', { why: 'bank' }); const p = Progress.get().points; tell('menu'); ok(Progress.get().points === p + 100, 'leaving paid ' + (Progress.get().points - p)); ok(Goals.now[0].id !== 'crash', 'not replaced');
    // Two phones, and rubbish from storage
    const mine = Goals.done; Goals.merge({ done: mine + 5, now: [['soft'], ['roll'], ['nope'], ['gems']].map(([id]) => ({ id, k: 0, got: 0 })), past: [] }); ok(Goals.done === mine + 5 && Goals.now[0].id === 'soft' && Goals.now.length === 3, 'merge ' + JSON.stringify(Goals.now)); for (const junk of [null, 5, 'x', { now: 'x' }, { done: 1e6, now: [{ id: '__proto__' }, { id: 'wing', k: 0, x: '<b>' }, { id: 'gems', k: 9 }] }]) Goals.merge(junk); ok(Goals.now.length === 3 && Goals.now.every(g => g.text), 'junk');
    return { bad: [...new Set(bad)], texts: [...texts].sort(), average: Math.round(paid / 960), bytes: JSON.stringify(Goals.all()).length };
  });
  console.log(r.texts.join('\n'), '\n\npaid on average', r.average, 'bytes', r.bytes, r.bad.length ? '\nWRONG:\n' + r.bad.slice(0, 20).join('\n') : '\nall good');
  for (const [w, h] of [[844, 390], [667, 331], [390, 760]]) {
    await page.setViewportSize({ width: w, height: h }); const shot = async (name, f) => { await page.evaluate(f); await page.evaluate(() => { window.__nodraw = 0; sendIt.advance(.001); window.__nodraw = 1; }); await page.waitForTimeout(350); await page.screenshot({ path: `${out}/goals-${w}-${name}.jpg`, type: 'jpeg', quality: 88 }); };
    await shot('menu', () => { document.getElementById('toMenu').click(); document.getElementById('tab-fly').click(); Goals.set([['soft', 1, undefined, 1], ['next', 0, 'river'], ['spot-fin', 0]].map(g => g[0] === 'next' ? ['close', 1, undefined, 2] : g), 14); for (let i = 0; i < 60; i++) sendIt.advance(.05); });
    await shot('panel', () => document.getElementById('goalCard').click());
    await shot('flight', () => { document.getElementById('goalSheet').close(); sendIt.play('river', 'pudding', 'leafblower'); const p = sendIt.course.points.find(p => p.z < -700); Object.assign(sendIt.state, { ground: false, up: true, air: 10, x: p.x, y: p.y, z: p.z, heading: p.heading, speed: 10 }); for (let i = 0; i < 10; i++) sendIt.advance(1 / 30); News.tell('landing', { how: 'butter' }); });
    await shot('paused', () => { document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', bubbles: true })); if (sendIt.mode !== 'paused') document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', bubbles: true })); });
    await shot('crash', () => { document.getElementById('resume').click(); for (let i = 0; i < 900 && sendIt.mode === 'fly'; i++) { if (!sendIt.state.crashed) { sendIt.state.bank = 1.4; sendIt.state.y -= .1; } sendIt.advance(1 / 30); } });
    await shot('crash2', () => { document.getElementById('again').click(); const p = sendIt.course.points.find(p => p.z < -700); Object.assign(sendIt.state, { ground: false, up: true, air: 10, x: p.x, y: p.y, z: p.z, heading: p.heading, speed: 10 }); for (let i = 0; i < 900 && sendIt.mode === 'fly'; i++) { if (!sendIt.state.crashed) { sendIt.state.bank = 1.4; sendIt.state.y -= .1; } sendIt.advance(1 / 30); } });
  }
  console.log(errors.length ? errors.join('\n') : 'no page errors'); await close();
})();
