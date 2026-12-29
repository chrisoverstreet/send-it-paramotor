// Yellows and pinks both count for the pilot, the wing and the lines between. Each spot is tried on every level with every wing. node diamonds.js [gameFolder]
(async () => {
  const { page, errors, close } = await require('./browser.js')(process.argv[2]); const r = await page.evaluate(() => {
    window.__hold = window.__nodraw = 1; const out = {}, key = d => document.body.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: 'KeyA', bubbles: true }));
    for (const level of Object.keys(LEVELS).filter(l => l !== 'practice')) for (const wing of ['pudding', 'noodle', 'weekend', 'badidea']) {
      const w = GEAR.wings[wing], R = Flight.wingRadius(w), edge = a => [Math.sin(a) * R, Flight.LIFT - R + Math.cos(a) * R];
      const spots = { pilot: [0, 0.3], 'wing middle': edge(0), 'wing left': edge(-.6), 'wing right': edge(.6), 'left tip': edge(-1), 'right tip': edge(1), lines: [0.6, 3], 'side lines': [edge(.6)[0] * .6, edge(.6)[1] * .6], 'beside the pilot': [4.5, 0], 'under the pilot': [0, -3], 'over the wing': [0, 8.5] };
      sendIt.play(level, wing, 'leafblower'); const s = sendIt.state, C = sendIt.course; for (const pink of [false, true]) { let i = 0; const all = pink ? C.wingGems : C.gems, good = all.filter(g => g.y - C.surface(g.x, g.z) > 9.5 && !C.gates.some(o => Math.abs(o.s - g.s) < 45) && !C.obstacles.some(o => !OBSTACLES[o.type].bump && Math.abs(o.s - g.s) < 40) && !C.rings.some(o => Math.hypot(o.x - g.x, o.z - g.z) < 15) && (pink || !C.wingGems.some(o => Math.abs(o.s - g.s) < 20)));
      for (const [name, [x, h]] of Object.entries(spots)) for (const bank of [0, .5]) { sendIt.world.stage.reset(); const g = good[i++ * 3 % good.length], p = C.near(g.x, g.z), c = Math.cos(bank), n = Math.sin(bank); world: { const a = x * c + h * n, b = h * c - x * n, back = 1.2;
          Object.assign(s, { ground: false, up: true, rise: 1, air: 30, heading: p.heading, speed: w.speed, climbAngle: 0, bank, bankRate: 0, swing: bank, swingRate: 0, crashed: false, foldL: 0, foldR: 0, stalled: false, boost: 0, slide: 0 }); s.x = g.x; s.y = g.y; s.z = g.z; const me = Flight.pilot(s), ox = me.x - s.x, oy = me.y - s.y, oz = me.z - s.z;
          s.x = g.x - Math.cos(p.heading) * a - ox - Math.sin(p.heading) * back; s.z = g.z - Math.sin(p.heading) * a - oz + Math.cos(p.heading) * back; s.y = g.y - b - oy; }
        key(1); let hit = 0; const heard = o => { if (o.wing === pink) hit++; }; window.heard = heard; if (!window.on) { window.on = 1; News.on('gem', o => window.heard(o)); } for (let k = 0; k < 6; k++) sendIt.advance(1 / 60); key(0); sendIt.advance(1 / 60); (out[(pink ? 'pink: ' : 'yellow: ') + name + (bank ? ' (banked)' : '')] ||= []).push(hit); } }
    } return out; });
  for (const k in r) console.log(k.padEnd(36), r[k].filter(Boolean).length + '/' + r[k].length); console.log(errors.length ? errors.join('\n') : 'no page errors'); await close();
})();
