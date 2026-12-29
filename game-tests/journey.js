// A new player's whole evening in one sitting: name, pilot, every level in order from the results screen, then the menu.
// Real drawing and a slowed-down processor, to time loading. node journey.js [gameFolder] [out=folder]
(async () => {
  const dir = process.argv[2], out = (process.argv.find(a => a.startsWith('out=')) || '').slice(4), t0 = Date.now();
  const { page, errors, close } = await require('./browser.js')(dir); console.log('page ready after', Date.now() - t0, 'ms on this machine');
  const snap = async name => { if (out) await page.screenshot({ path: `${out}/j-${name}.jpg`, type: 'jpeg', quality: 85 }); };
  await page.evaluate(() => { window.__hold = 1; window.__nodraw = 1; });
  await page.evaluate(() => { document.getElementById('tab-pilot').click(); document.querySelector('#faces [data-id=mort]').click(); const n = document.getElementById('nameBox'); n.value = 'Tester'; n.oninput(); document.getElementById('tab-fly').click(); });
  for (let i = 0; i < 4; i++) {
    const r = await page.evaluate(async i => {
      const $ = id => document.getElementById(id), a = performance.now(); (i ? $('onward') : $('fly')).click(); for (let k = 0; k < 400 && sendIt.mode !== 'fly'; k++) await new Promise(q => setTimeout(q, 10)); const took = Math.round(performance.now() - a);
      const id = sendIt.course.id, mode = sendIt.mode, g = document.createElement('canvas'); for (let k = 0; k < 90; k++) sendIt.advance(.05); window.__nodraw = 0; const b = performance.now(); sendIt.advance(.02); R.getContext().finish(); const first = Math.round(performance.now() - b);
      return { id, mode, build: took, firstPicture: first, music: Sound.on, geometries: R.info.memory.geometries, textures: R.info.memory.textures, heap: Math.round(performance.memory.usedJSHeapSize / 1e6) + 'MB' };
    }, i); console.log(JSON.stringify(r)); await snap(i + '-fly');
    const e = await page.evaluate(() => { window.__nodraw = 1; const C = sendIt.course, s = sendIt.state, p = C.points.find(p => p.s >= C.finishS - 5); Object.assign(s, { ground: false, up: true, rise: 1, x: p.x, y: p.y, z: p.z, heading: p.heading, speed: 10, bank: 0, crashed: false }); for (let k = 0; k < 900 && sendIt.mode === 'fly'; k++) sendIt.advance(.05); window.__nodraw = 0; sendIt.world.draw(s, .01); window.__nodraw = 1; return [sendIt.mode, document.getElementById('crashT').textContent, document.getElementById('unlocked').textContent, document.getElementById('onward').hidden ? 'no next' : document.getElementById('onward').textContent].join(' / '); }); console.log('  ', e); await snap(i + '-result');
  }
  await page.evaluate(() => { document.getElementById('change').click(); window.__nodraw = 0; sendIt.advance(.02); }); await snap('menu-end');
  const lead = await page.evaluate(async () => { const b = [...document.querySelectorAll('#account button')].find(b => /leader/i.test(b.textContent)); b.click(); await new Promise(k => setTimeout(k, 400)); return document.body.innerText.slice(0, 500).replace(/\n+/g, ' | '); }); console.log('leaderboard:', lead); await snap('leaderboard');
  console.log(errors.length ? errors.join('\n') : 'no page errors'); await close();
})();
