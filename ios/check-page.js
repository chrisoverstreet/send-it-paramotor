// Opens the packed page the way the app does: at the website's address, with no network, and the app's side imitated.   node check-page.js [out.png]
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'), fs = require('fs'), path = require('path'), web = path.join(__dirname, 'web');
const SITE = 'https://senditppg.com', out = '/tmp/send-it-app/game.html', assert = (ok, what) => { console.log((ok ? 'ok    ' : 'WRONG ') + what); if (!ok) process.exitCode = 1; };
(async () => {
  require('child_process').execFileSync('python3', [path.join(web, 'bundle.py'), path.join(__dirname, '../game'), out]);
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), html = fs.readFileSync(out, 'utf8'), read = f => fs.readFileSync(path.join(web, f), 'utf8');
  const visit = async (address, saved = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(), asked = [], posts = [], errors = [];
    await ctx.route('**/*', r => { const u = r.request().url(); if (r.request().isNavigationRequest() && u.startsWith(SITE)) return r.fulfill({ contentType: 'text/html', body: html }); asked.push(u); if (/functions\/v1\/apple$/.test(u)) posts.push(r.request().postData()); if (/auth\/v1\/user$/.test(u)) return r.fulfill({ json: { id: 'someone' }, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }); return r.abort(); });
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(`globalThis.__told = []; globalThis.webkit = { messageHandlers: { app: { postMessage: m => __told.push(m) } } }; globalThis.APP = ${JSON.stringify({ version: '1.0', saved })};\n` + read('before.js').replace('document.documentElement.append(css)', 'addEventListener("DOMContentLoaded", () => document.head.append(css))'));
    await page.goto(SITE + address, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.sendIt); await page.evaluate(read('after.js'));
    return { page, asked, posts, errors, told: what => page.evaluate(w => __told.filter(m => m.what === w), what) };
  };
  const a = await visit('/', { 'sendit-learned': '"x"', 'sendit-progress': '{"points":777}' });
  assert(!a.errors.length, 'the page opens without errors ' + a.errors.join('; ')); assert((await a.told('ready')).length === 1, 'it tells the app it is ready');
  assert(await a.page.evaluate(() => document.fonts.load('400 20px "Bowlby One"').then(f => f.length > 0 && document.fonts.check('700 20px Figtree'))), 'the fonts are inside');
  assert(!a.asked.some(u => !u.includes('supabase.co')), 'nothing is fetched except from Supabase ' + a.asked.filter(u => !u.includes('supabase.co')));
  assert(await a.page.evaluate(() => localStorage.getItem('sendit-learned')) === '"x"', 'saved progress comes back when storage is empty');
  if (process.argv[2]) await a.page.screenshot({ path: process.argv[2] });
  await a.page.evaluate(() => sendIt.play('river', 'pudding')); assert((await a.told('awake')).some(m => m.on), 'the screen stays awake in flight');
  await a.page.evaluate(() => { News.tell('gem', {}); News.tell('crash', { why: 'x' }); News.tell('menu'); }); assert((await a.told('feel')).map(m => m.kind).join().includes('gem,crash'), 'diamonds and crashes are felt');
  await a.page.evaluate(() => { localStorage.setItem('sendit-session', '{"token":"secret"}'); }); await a.page.waitForTimeout(1800);
  const kept = (await a.told('keep')).at(-1)?.saved || {}; assert(kept['sendit-learned'] && !('sendit-session' in kept), 'progress is copied, the sign-in is not');
  await a.page.evaluate(() => { localStorage.removeItem('sendit-session'); Panels.signIn(); }); await a.page.waitForTimeout(100);
  assert(await a.page.evaluate(() => document.querySelector('#signin .apple + .google') !== null), 'Apple is offered above Google');
  await a.page.click('#signin .apple'); await a.page.waitForTimeout(200); assert(/^[0-9a-f]{64}$/.test((await a.told('apple'))[0]?.nonce), 'Apple gets a hashed nonce');
  await a.page.evaluate(() => APP.appleAnswer(null));
  if (process.argv[2]) await a.page.screenshot({ path: process.argv[2].replace('.png', '-signin.png') });
  await a.page.evaluate(() => { const real = fetch; globalThis.fetch = (u, o) => /id_token/.test(u) ? Promise.resolve(new Response('{"access_token":"a","refresh_token":"r","expires_in":3600}')) : real(u, o); });
  await a.page.click('#signin .apple'); await a.page.waitForTimeout(200); await Promise.all([a.page.waitForEvent('load'), a.page.evaluate(() => APP.appleAnswer('token', 'code'))]);
  for (let i = 0; i < 20 && !a.posts.length; i++) await a.page.waitForTimeout(100);
  assert(a.posts.some(p => p && JSON.parse(p).code === 'code' && JSON.parse(p).app), 'the code for canceling Apple sign-in is handed over');
  const n = await visit('/'), noted = () => n.asked.filter(u => /rpc\/note$/.test(u)).length; await n.page.evaluate(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await n.page.evaluate(() => sendIt.play('river', 'pudding')); await n.page.waitForTimeout(300); await n.page.evaluate(() => sendIt.menu?.() ?? document.getElementById('change').click()); await n.page.waitForTimeout(1000);
  assert(noted() === 0 && await n.page.evaluate(() => !!document.querySelector('#ask[open]')), 'no notes before a yes, and it asks after the first flight'); if (process.argv[2]) await n.page.screenshot({ path: process.argv[2].replace('.png', '-ask.png') });
  await n.page.click('#ask [data-a=yes]'); await n.page.evaluate(() => sendIt.play('river', 'pudding')); await n.page.waitForTimeout(400); assert(noted() > 0, 'notes go out after a yes');
  await n.page.evaluate(() => { document.getElementById('change').click(); document.getElementById('tab-help').click(); document.getElementById('tab-settings').click(); document.getElementById('page-settings').scrollTop = 9999; }); await n.page.waitForTimeout(1500); if (process.argv[2]) await n.page.screenshot({ path: process.argv[2].replace('.png', '-settings.png') });
  await a.page.close(); await n.page.close();   // pages left flying slow the rest down
  const f = await visit('/f/0123456789ab/river'); assert(await f.page.evaluate(() => Invite.arrived?.level === 'river' && location.pathname === '/'), 'a share link is understood');
  await f.page.close(); const g = await visit('/g/abcdefghjk/river'); assert(await g.page.evaluate(() => Live.arrived === true), 'a group flight link is understood');
  await browser.close();
})();
