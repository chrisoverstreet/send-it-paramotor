// Runs inside the app in the simulator (see simulator.sh). Each line is something the game needs that a web page inside an app could lack.
// The first time it reloads the page, to see that a reload stays inside the app and keeps what was saved.
if (!localStorage.getItem('check-reload')) { localStorage.setItem('check-reload', '1'); sessionStorage.setItem('check-tab', '1'); location.reload(); return ''; }
const r = {}, soon = (p, ms = 8000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('no answer')), ms))]), test = async (name, f) => { try { r[name] = await soon(f()); } catch (e) { r[name] = 'WRONG: ' + (e.message || e); } };
const need = (ok, more = '') => { if (!ok) throw Error('missing ' + more); return more || true; };
await test('reload stays in the app', async () => need(!!APP && document.querySelectorAll('script[src]').length === 0));
await test('a reload keeps the tab\'s notes', async () => need(sessionStorage.getItem('check-tab') === '1'));
await test('website address', async () => need(location.origin === 'https://senditppg.com', location.href));
await test('progress from before the move', async () => need(localStorage.getItem('sendit-check-moved') === 'yes'));
await test('an email link leaves the game open', async () => { const l = document.createElement('a'); l.href = 'mailto:' + CONTACT; document.body.append(l); l.click(); l.remove(); await new Promise(ok => setTimeout(ok, 1500)); return need(location.protocol === 'https:' && !!sendIt); });
await test('report and block', async () => need(typeof Safety.open === 'function'));
await test('secure page', async () => need(isSecureContext && crypto.subtle));
await test('fonts', async () => { await document.fonts.load('400 20px "Bowlby One"'); return need(document.fonts.check('400 20px "Bowlby One"')); });
await test('share sheet', async () => need(navigator.canShare({ files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })], text: 'x' })));
await test('portrait', async () => need(innerHeight > innerWidth && !screen.orientation?.angle, `${innerWidth}x${innerHeight} angle ${screen.orientation?.angle} / ${window.orientation}`));
await test('safe area', async () => { const d = document.createElement('div'); d.style.paddingLeft = 'env(safe-area-inset-top)'; document.body.append(d); const v = getComputedStyle(d).paddingLeft; d.remove(); return need(v !== '0px', v); });
await test('tilt can be asked for', async () => need(typeof DeviceOrientationEvent.requestPermission === 'function'));
await test('sound', async () => need(!!globalThis.AudioContext, 'audioSession ' + (navigator.audioSession?.type ?? 'none')));
await test('clips', async () => need(!!globalThis.VideoEncoder && !!globalThis.AudioEncoder, 'video and audio encoders'));
await test('leaderboard answers', async () => { const b = await Online.board('river', null, false); return need(Array.isArray(b.rows), b.rows.length + ' rows'); });
await test('group flight room answers', () => new Promise((ok, no) => { const w = new WebSocket(`wss://${location.host}/live/aaaaaaaaaa`); w.onopen = () => { w.send('ping'); }; w.onmessage = e => { w.close(); ok('connected, ' + e.data); }; w.onclose = e => no(Error('closed ' + e.code)); }));
await test('frames a second', async () => { sendIt.play('river', 'pudding'); await new Promise(ok => setTimeout(ok, 2000)); let n = 0, on = true; const f = () => { n++; if (on) requestAnimationFrame(f); }; f(); await new Promise(ok => setTimeout(ok, 3000)); on = false; return Math.round(n / 3) + ' (software drawing, so not what a phone does)'; });
return JSON.stringify(r, null, 2);
