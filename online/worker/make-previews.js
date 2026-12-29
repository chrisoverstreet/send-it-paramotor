// Draws the pictures that chats show for links: one for the game, one per level, the icon, and links/levels.json with the levels' names for the worker.
// Run it after adding a level or changing how the game looks.   node make-previews.js [gameFolder] [level,level]
const fs = require('fs'), path = require('path'), dir = path.resolve(process.argv[2] || path.join(__dirname, '../../game')), only = process.argv[3]?.split(','), out = path.join(dir, 'links');
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const { page, errors, close } = await require(path.join(__dirname, '../../game-tests/browser.js'))(dir, { width: 1200, height: 630 });
  const { levels, pilots, wings } = await page.evaluate(() => ({ levels: Object.values(LEVELS).filter(l => !l.free).sort((a, b) => a.order - b.order).map(l => [l.id, l.name]), pilots: Object.keys(Avatar.CAST), wings: Object.keys(GEAR.wings) }));
  fs.writeFileSync(path.join(out, 'levels.json'), JSON.stringify(Object.fromEntries(levels)) + '\n');
  await page.addStyleTag({ content: `body>*:not(#view):not(#poster){display:none!important}#poster{position:fixed;inset:0;font-family:"Bowlby One",Impact,sans-serif;color:#fff;paint-order:stroke fill;-webkit-text-stroke:20px #22304a;line-height:1}
    #poster b{position:absolute;left:48px;top:44px;font-size:128px;font-weight:400;transform:rotate(-3deg)}#poster span{position:absolute;left:48px;bottom:44px;font-size:62px;color:#ffc83a;-webkit-text-stroke-width:16px;max-width:760px}` });
  await page.evaluate(async () => { window.__hold = 1; window.__nodraw = 1; const p = document.createElement('div'); p.id = 'poster'; document.body.append(p); await document.fonts.load('400 40px "Bowlby One"'); });
  const list = [['game', '', levels[0][0]], ...levels.map(([id, name]) => [id, name, id])];
  for (const [i, [file, title, level]] of list.entries()) {
    if (only && !only.includes(file)) continue;
    await page.evaluate(([title, level, pilot, wing, i]) => {
      Player.set({ name: 'Pilot', avatar: pilot, helmet: Player.HELMETS[i % 8], suit: Player.SUITS[(i + 2) % 8] });
      document.getElementById('poster').innerHTML = '<b>Send It</b><span></span>'; document.querySelector('#poster span').textContent = title;
      // On the route, just past a bend, leaning into it, as in the middle of a flight
      sendIt.play(level, wing); sendIt.world.pilot.dress(Player.get(), sendIt.state.motor); const C = sendIt.course, s = sendIt.state, want = (LEVELS[level].pose || (() => false)), P = C.points; let at = P.findIndex(want); if (at < 0) at = P.length >> 1;
      const p = P[at], q = P[Math.min(P.length - 1, at + 12)], turn = Math.atan2(Math.sin(q.heading - p.heading), Math.cos(q.heading - p.heading));
      sendIt.world.stage.reset(); sendIt.world.stage.leg?.(p.leg); const put = t => Object.assign(s, { ground: false, up: true, rise: 1, x: p.x, y: Math.max(p.y, 6), z: p.z, heading: p.heading, speed: 11, time: t, bank: turn < 0 ? -.3 : .3, swing: turn < 0 ? -.3 : .3, left: turn < 0 ? .7 : .05, right: turn < 0 ? .05 : .7 });
      for (let t = 1; t < 3; t += 1 / 30) { put(t); sendIt.world.stage.move(t); }
      window.__nodraw = 0; sendIt.world.draw(s, .001, true); window.__nodraw = 1;
    }, [title, level, pilots[i % pilots.length], wings[i % wings.length], i]);
    await page.screenshot({ path: path.join(out, file + '.jpg'), type: 'jpeg', quality: 80 });
  }
  if (!only || only.includes('icon')) {
    await page.setViewportSize({ width: 180, height: 180 });
    await page.evaluate(() => { document.getElementById('poster').innerHTML = `<div style="position:absolute;inset:0;background:#86c8d6"></div><img src="${Avatar.picture({ name: '', avatar: Object.keys(Avatar.CAST)[0], helmet: Player.HELMETS[0], suit: Player.SUITS[0] }, 180)}" style="position:absolute;inset:0;width:180px;height:180px">`; });
    await page.waitForTimeout(300); await page.screenshot({ path: path.join(out, 'icon.png') });
  }
  console.log(fs.readdirSync(out).map(f => f + ' ' + Math.round(fs.statSync(path.join(out, f)).size / 1024) + ' KB').join('\n'), errors.join('\n')); await close();
})();
