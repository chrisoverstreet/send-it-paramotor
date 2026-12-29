// Double tap: pauses on two clean taps, never on toggle tugs or with two thumbs down. node taps.js [gameFolder]
(async () => { const { page, errors, close } = await require('./browser.js')(process.argv[2]); await page.evaluate(() => { window.__nodraw = 1; sendIt.play('practice'); });
  const cdp = await page.context().newCDPSession(page), wait = ms => page.waitForTimeout(ms), live = new Map(), send = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...live].map(([id, p]) => ({ id, ...p })) });
  const down = (id, x, y) => { live.set(id, { x, y }); return send('touchStart'); }, move = (id, x, y) => { live.set(id, { x, y }); return send('touchMove'); }, up = id => { live.delete(id); return send('touchEnd'); };
  const tap = async (x, y, id = 1, ms = 50) => { await down(id, x, y); await wait(ms); await up(id); }, tug = async (x, y, far) => { await down(1, x, y); await move(1, x, y + far / 2); await move(1, x, y + far); await wait(40); await up(1); };
  const mode = () => page.evaluate(() => sendIt.mode), check = async (name, want) => { const m = await mode(); console.log(m === want ? 'ok  ' : 'FAIL', name, '->', m); if (m === 'paused' && want === 'fly') await page.evaluate(() => document.getElementById('resume').click()); await wait(400); };
  await tap(130, 250); await wait(80); await tap(133, 252); await check('double tap', 'paused');
  const a = await page.evaluate(() => [sendIt.state.x, sendIt.state.time]); await wait(400); const b = await page.evaluate(() => [sendIt.state.x, sendIt.state.time]); console.log(a + '' === b + '' ? 'ok   nothing moves while paused' : 'FAIL moved while paused');
  await tap(420, 60); await wait(80); await tap(420, 60); await check('double tap again', 'fly');
  await tug(130, 220, 60); await wait(60); await tug(130, 220, 60); await check('two quick tugs', 'fly'); await tug(130, 220, 16); await wait(60); await tug(130, 220, 16); await check('two tiny tugs', 'fly');
  await tap(130, 250); await wait(500); await tap(130, 250); await check('two slow taps', 'fly'); await tap(130, 250); await wait(60); await tap(700, 250); await check('left tap then right tap', 'fly');
  await down(2, 700, 250); await tap(130, 250); await wait(60); await tap(130, 250); await up(2); await check('double tap while the other thumb is down', 'fly');
  await tap(130, 250, 1, 350); await wait(60); await tap(130, 250, 1, 350); await check('two long presses', 'fly');
  await page.evaluate(() => { window.__hold = 1; }); console.log(errors.length ? errors.join('\n') : 'no page errors'); await close(); })();
