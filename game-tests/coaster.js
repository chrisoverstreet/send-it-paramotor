// The rollercoaster's loop: straight through pays, the track crashes, a wingtip only scrapes, from both ends and on every wing.
// Also trees and bales standing in the track, seen in the pictures it takes. node coaster.js [gameFolder] [outFolder]
(async () => {
  const { page, errors, close } = await require('./browser.js')(process.argv[2]), out = process.argv[3] || '/tmp';
  const rows = await page.evaluate(() => {
    window.__hold = window.__nodraw = 1; const rows = [], heard = []; News.on('bump', e => e.type === 'loopCoaster' && heard.push(e)); News.on('crash', e => heard.push({ crash: e.why }));
    for (const [length, leg] of [['classic', 0], ['long', 1]]) for (const wing of Object.keys(GEAR.wings)) for (const [name, off, up, bank] of [['middle', 0, 0, 0], ['6 m right', 6, 0, 0], ['7 m left', -7, 0, 0], ['wing scrapes', 10.2, 0, 0], ['track', 12.8, 0, 0], ['dive', 0, -4.5, 0], ['hop', 0, 6.5, 0], ['outside', 24, 0, 0]]) {
      sendIt.play('beach', wing, undefined, length); const C = sendIt.course, o = C.obstacles.filter(o => o.type === 'loopCoaster')[leg]; for (const x of C.obstacles) if (x !== o) x.gone = true;
      const s = Flight.create(GEAR.wings[wing], GEAR.motors.leafblower, {}); let end = 'nothing', p0 = C.near(o.x, o.z, o.leg), sum = 0; const tools = { s, say: () => {}, add: n => { sum += n; }, sparkle: () => {}, tell: () => {}, save: () => {} };
      for (let d = 14; d > -5; d -= 0.12) { s.heading = o.heading; s.ground = false; s.bank = bank; s.x = o.home.x - Math.sin(o.heading) * d + Math.cos(o.heading) * off; s.z = o.home.z + Math.cos(o.heading) * d + Math.sin(o.heading) * off; s.y = p0.y + up; if (o.gone) break; const hit = OBSTACLES.loopCoaster.touches(o, Flight.pilot(s), s); if (hit === 'crash') { end = 'crash'; break; } if (hit) { const how = o.how; OBSTACLES.loopCoaster.bump(o, { ...tools, me: Flight.pilot(s) }); end = end === 'nothing' ? how : end + '+' + how; } }
      rows.push(`${length} ${wing} ${name}: ${end} ${sum}`); o.gone = false;
    }
    // A real flight that turns into the track, to see the crash through
    sendIt.play('beach', 'pudding'); const C = sendIt.course, o = C.obstacles.find(o => o.type === 'loopCoaster'), s = sendIt.state, p = C.points.find(p => p.s > o.s - 4); heard.length = 0; Object.assign(s, { ground: false, up: true, rise: 1, air: 20, x: p.x + Math.cos(p.heading) * 12.6, y: p.y, z: p.z + Math.sin(p.heading) * 12.6, heading: p.heading, speed: 10 });
    for (let i = 0; i < 150; i++) sendIt.advance(1 / 30); rows.push('real crash: ' + JSON.stringify(heard) + ' ' + document.getElementById('crashT').textContent + ' / ' + document.getElementById('crashP').textContent); return rows;
  });
  const want = { middle: /through 100/, '6 m right': /: through 100/, '7 m left': /: through 100/, 'wing scrapes': /brush\+through 50|badidea.*through 100/, track: /crash 0/, dive: /: through 100/, hop: /: through 100/, outside: /nothing 0/ };
  for (const r of rows) { const k = Object.keys(want).find(k => r.includes(' ' + k + ':')); if (!k || !want[k].test(r)) console.log(k ? 'LOOK ' : '', r); }
  // Pictures from outside, and what it costs to draw
  for (const [name, w] of [['front', [0, 30, 95]], ['left', [-60, 26, 60]], ['right', [75, 24, 55]], ['above', [0, 130, 30]], ['back', [30, 20, -70]]]) {
    await page.evaluate(([x, y, z]) => { sendIt.play('beach', 'pudding'); const C = sendIt.course, o = C.obstacles.find(o => o.type === 'loopCoaster'), s = sendIt.state, p = C.points.find(p => p.s > o.s - 14); Object.assign(s, { ground: false, up: true, rise: 1, air: 20, x: p.x, y: p.y, z: p.z, heading: p.heading, speed: 10 }); window.__nodraw = 0; sendIt.advance(1 / 30);
      window.__nodraw = 0; sendIt.world.draw(s, .01, true); const cam = sendIt.world.camera, c = Math.cos(o.heading), n = Math.sin(o.heading); window.__nodraw = 0; cam.position.set(o.home.x + c * x - n * z, o.home.base + y, o.home.z + n * x + c * z); cam.up.set(0, 1, 0); cam.lookAt(o.home.x, o.home.base + 11, o.home.z); cam.updateMatrixWorld(); R.render(sendIt.world.scene, cam); window.__nodraw = 1; return document.getElementById('view').toDataURL('image/jpeg'); }, w).then(pic => require('fs').writeFileSync(`${out}/coaster-${name}.jpg`, Buffer.from(pic.split(',')[1], 'base64')));
  }
  console.log(errors.join('\n') || 'no page errors'); await close();
})();
