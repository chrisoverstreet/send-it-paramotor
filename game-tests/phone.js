// Tilt and sound the way an iPhone treats them, with its permission rules imitated: no substitute for a real phone. node phone.js [gameFolder] [picture.jpg] [only cases with this in their name]
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
const http = require('http'), fs = require('fs'), path = require('path'), dir = process.argv[2] || path.join(__dirname, '../game');
const TYPES = { js: 'text/javascript', html: 'text/html', css: 'text/css' };
(async () => {
  const server = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/frame') { r.setHeader('content-type', 'text/html'); return r.end('<body style="margin:0"><iframe src="/" style="border:0;width:100vw;height:100vh"></iframe>'); } try { const d = fs.readFileSync(dir + (u === '/' ? '/index.html' : u)); r.setHeader('content-type', TYPES[(u === '/' ? 'html' : u.split('.').pop())] || 'application/octet-stream'); r.end(d); } catch { r.statusCode = 404; r.end(); } });
  await new Promise(ok => server.listen(0, ok));
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0;
  const check = (name, ok, got) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : JSON.stringify(got)); };
  // page: what Claude's page permission says (null: not inside Claude). ios: the phone's own answer.
  const run = async (name, opts) => { if (!process.argv[4] || name.includes(process.argv[4])) await one(name, opts); }, one = async (name, { page: motion = null, ios = 'granted', events = true, frame = false, want, picture }) => {
    const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Version/19.0 Mobile/15E148 Safari/604.1' })).newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(({ motion, ios, events }) => { try { localStorage.setItem('sendit-tilt-told', 'true'); if (localStorage.getItem('sendit-tilt-only') === null) localStorage.setItem('sendit-tilt-only', 'false'); } catch {}
      let tap = 0; addEventListener('click', () => { tap = 1; Promise.resolve().then(() => setTimeout(() => { tap = 0; }, 0)); }, true); window.__asks = 0; let open = false;
      if (motion) window.claude = { use: async n => n === 'permissions' ? { state: async () => { await new Promise(k => setTimeout(k, 20)); return motion; }, request: async () => { await new Promise(k => setTimeout(k, 20)); if (motion === 'prompt') motion = 'granted'; } } : null };
      DeviceOrientationEvent.requestPermission = async () => { window.__asks++; if (!tap || ios === 'reject') throw new DOMException('no', 'NotAllowedError'); if (ios === 'granted') open = true; return ios; };
      window.__beats = 0; const g = { gamma: 0, beta: 0 }; window.__tilt = g; setInterval(() => { if (open && events) dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: g.beta, gamma: g.gamma })), window.__beats++; }, 16);
      const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__hush = this; return play.call(this); };
    }, { motion, ios, events });
    await page.goto(`http://localhost:${server.address().port}${frame ? '/frame' : ''}`, { waitUntil: 'domcontentloaded' });
    const f = frame ? page.frames()[1] : page; await f.waitForFunction(() => window.sendIt, null, { timeout: 60000 }); await page.waitForTimeout(300);
    await f.locator('#tab-fly').tap(); await f.locator('#fly').tap(); await f.waitForFunction(() => sendIt.mode === 'fly', null, { timeout: 60000 });
    let got = await f.evaluate(() => Lean.status);
    if (want === 'retry') { check(name + ': first tap leaves it open to ask again', got === '', got); await f.evaluate(() => sendIt.menu ? sendIt.menu() : document.getElementById('toMenu').click()); await f.locator('#fly').tap(); await f.waitForFunction(() => sendIt.mode === 'fly', null, { timeout: 60000 }); await page.waitForTimeout(200); got = await f.evaluate(() => Lean.status); check(name + ': second tap turns it on', got === 'on', got); }
    else check(name, got === want, got);
    if (want === 'on') { const lean = async b => { await f.evaluate(b => { __tilt.beta = b; }, b); const n = await f.evaluate(() => __beats); await f.waitForFunction(n => __beats > n + 2, n); return f.evaluate(() => { let x = 0; for (let i = 0; i < 30; i++) x = Lean.read(0, 0, 0.05); return x; }); }; await f.evaluate(() => { Object.defineProperty(screen.orientation, 'angle', { get: () => 90 }); window.__beats = 0; Lean.level(); }); await f.waitForFunction(() => __beats > 2); const right = await lean(15), left = await lean(-15); check(name + ': tilting right and left leans each way', right > 0.4 && left < -0.4, [right, left]); }
    const snd = () => f.evaluate(() => ({ ac: Sound.ac?.state, hush: window.__hush ? !window.__hush.paused : null, loop: window.__hush?.loop }));
    let s = await snd(); check(name + ': sound runs, silent switch bypass playing', s.ac === 'running' && s.hush && s.loop, s);
    await f.evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' }))); await page.waitForTimeout(300); s = await snd(); const paused = await f.evaluate(() => sendIt.mode); check(name + ': pausing stops both', paused === 'paused' && s.ac === 'suspended' && !s.hush, [paused, s]);
    await f.locator('#resume').tap(); await page.waitForTimeout(300); s = await snd(); check(name + ': resuming starts both', s.ac === 'running' && s.hush, s);
    await f.evaluate(() => document.getElementById('toMenu').click()); await f.locator('#tab-help').tap(); await f.locator('#tab-settings').tap(); await page.waitForTimeout(200);
    const help = await f.evaluate(() => { const n = document.querySelector('#page-settings .modeNote'); return [[...document.querySelectorAll('#page-settings .modes:not([hidden]) b')].map(b => b.textContent).join(', ') || 'no choice', n.hidden ? '' : n.textContent]; }); console.log('     Settings says:', help.join(' | '));
    if (picture) { await f.evaluate(() => { const p = document.getElementById('page-settings'); p.scrollTop = p.scrollHeight; }); await page.waitForTimeout(400); await page.screenshot({ path: picture, type: 'jpeg', quality: 80 }); }
    await f.locator('#page-settings [data-sound]').tap(); await page.waitForTimeout(200); s = await snd(); check(name + ': Sound off stops both', s.ac === 'suspended' && !s.hush, s); await f.locator('#page-settings [data-sound]').tap(); await page.waitForTimeout(300); s = await snd(); check(name + ': Sound on starts both', s.ac === 'running' && s.hush, s);
    check(name + ': no page errors', !errors.length, errors); await page.close();
  };
  await run('Safari on the public site', { want: 'on' });
  await run('Safari inside Claude, allowed before', { page: 'granted', frame: true, want: 'on' });
  await run('Safari inside Claude, first time', { page: 'prompt', frame: true, want: 'retry' });
  await run('Claude app', { page: 'unavailable', ios: 'reject', frame: true, want: 'app', picture: process.argv[3] });
  await run('Claude app, no answer from Claude', { ios: 'reject', frame: true, want: 'app' });
  await run('Player says no', { ios: 'denied', want: 'refused' });
  await run('Allowed, but nothing arrives', { events: false, want: 'silent' });
  await browser.close(); server.close(); console.log(bad ? bad + ' failed' : 'all good'); process.exit(bad ? 1 : 0);
})();
