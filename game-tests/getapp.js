// The App Store invite: who sees it, that it goes away and stays away, and that nothing overlaps. node getapp.js [gameFolder] [picturesFolder]
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'), http = require('http'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || path.join(__dirname, '../game'), out = process.argv[3], TYPES = { js: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', png: 'image/png', jpg: 'image/jpeg' };
const V = 'AppleWebKit/605.1.15 (KHTML, like Gecko)', IPHONE = `Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) ${V}`;
const UA = { safari: `${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1`, chrome: `${IPHONE} CriOS/137.0 Mobile/15E148 Safari/604.1`, instagram: `${IPHONE} Mobile/15E148 Instagram 380.0`, android: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0 Mobile Safari/537.36', mac: `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${V} Version/18.5 Safari/605.1.15` };
(async () => {
  const server = http.createServer((q, r) => { try { const u = q.url.split('?')[0], f = u === '/' ? '/index.html' : u, d = fs.readFileSync(dir + f); r.setHeader('content-type', TYPES[f.split('.').pop()] || 'application/octet-stream'); r.end(f === '/getapp.js' && server.live ? String(d).replace('LIVE = false', 'LIVE = true') : d); } catch { r.statusCode = 404; r.end(); } });
  await new Promise(ok => server.listen(0, ok)); const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0;
  const ok = (name, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'BAD ', name, more); };
  const visit = async (ua, { w = 390, h = 664, before } = {}) => { const c = await browser.newContext({ userAgent: UA[ua], viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), page = await c.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); if (before) await page.addInitScript(before); const go = async () => { await page.goto(`http://localhost:${server.address().port}`, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.sendIt?.mode === 'menu', null, { timeout: 60000 }); }; await go(); return { page, go, errors, seen: () => page.evaluate(() => !!document.getElementById('getApp')?.offsetParent), close: () => c.close() }; };
  const one = async (name, want, ...a) => { const v = await visit(...a); ok(name, await v.seen() === want && !v.errors.length, v.errors.join()); await v.close(); };
  server.live = true;   // tests the bar even in a copy where it's switched off
  for (const [ua, want] of [['safari', true], ['chrome', true], ['instagram', true], ['android', false], ['mac', false]]) await one(`${ua}: ${want ? 'shown' : 'not shown'}`, want, ua);
  await one('inside the app: not shown', false, 'safari', { before: () => { globalThis.APP = { version: '1.0' }; } });
  await one('opened from the home screen icon: not shown', false, 'safari', { before: () => { Object.defineProperty(navigator, 'standalone', { value: true }); } });
  for (const [w, h] of [[390, 664], [375, 553], [320, 480], [844, 330], [667, 325], [667, 315]]) {
    const v = await visit('safari', { w, h }), r = await v.page.evaluate(() => { const box = q => document.querySelector(q).getBoundingClientRect(), b = box('#getApp'), over = (a, c) => a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom; return { inside: b.left >= 0 && b.right <= innerWidth && b.top >= 0 && box('#start nav').bottom <= innerHeight, title: over(b, box('#start h1')), corner: over(b, box('#homeSign')), fly: over(b, box('#fly')), line: document.querySelector('#flyLine').hidden ? false : over(b, box('#flyLine')), tap: ['a', 'button'].every(q => box('#getApp ' + q).height >= 44), cut: [...document.querySelectorAll('#getApp p,#getApp b')].some(e => e.scrollWidth > e.clientWidth + 1) }; });
    ok(`fits ${w}x${h}`, r.inside && !r.title && !r.corner && !r.fly && !r.line && r.tap && !r.cut, JSON.stringify(r)); if (out) { await v.page.waitForTimeout(2500); await v.page.screenshot({ path: `${out}/getapp-${w}.png` }); } await v.close();
  }
  await one('no room on a very low screen: not shown', false, 'safari', { w: 568, h: 270 });
  { const v = await visit('safari'), p = v.page; ok('link', await p.getAttribute('#getApp a', 'href') === 'https://apps.apple.com/app/id6853373948');
    await p.click('#tab-gear'); ok('not on the other pages', !await v.seen()); await p.click('#toHome'); ok('back on the home screen', await v.seen());
    await p.evaluate(() => sendIt.play('river', 'pudding', 'leafblower')); ok('not in a flight', !await v.seen());
    await v.go(); await p.click('#getApp button'); ok('goes away when closed', !await v.seen()); await v.go(); ok('stays away', !await v.seen());
    await p.evaluate(() => localStorage.setItem('sendit-app-asked', Date.now() - 31 * 864e5)); await v.go(); ok('asks again after 30 days', await v.seen());
    await p.evaluate(() => { Progress.land({ level: 'river', score: 10, finished: true }); }); await v.go(); ok('a guest with progress is told to sign in first', /Sign in first/.test(await p.textContent('#getApp'))); if (out) { await p.waitForTimeout(2500); await p.screenshot({ path: `${out}/getapp-guest.png` }); }
    await p.route('https://apps.apple.com/**', r => r.fulfill({ body: 'store' })); await p.click('#getApp a'); await p.waitForURL(/apps\.apple\.com/); ok('Get opens the App Store', true); ok('no page errors', !v.errors.length, v.errors.join()); await v.close(); }
  await browser.close(); server.close(); console.log(bad ? `${bad} BAD` : 'all good'); process.exit(bad ? 1 : 0);
})();
