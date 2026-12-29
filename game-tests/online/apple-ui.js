// Continue with Apple on the website, with a pretend Apple. Apple's real window and Supabase's check of its answer only work on the live site.
// Run after up.sh and gate.js.   node apple-ui.js [folder for pictures]
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'), { createHash } = require('crypto'), out = process.argv[2];
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); }, wait = ms => new Promise(r => setTimeout(r, ms));
const FAKE = 'window.AppleID={auth:{init:c=>{(window.__init||=[]).push(c)},signIn:()=>{window.__active=navigator.userActivation.isActive;return window.__apple==="ok"?Promise.resolve({authorization:{id_token:"signed-note",code:"c"}}):Promise.reject({error:window.__apple})}}}';
const otp = async mail => { const j = b => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }), B = 'http://localhost:8100/auth/v1'; await fetch(B + '/otp', j({ email: mail, create_user: true })); await wait(700); const l = await (await fetch('http://localhost:8025/api/v1/search?query=to:' + mail)).json(), m = await (await fetch('http://localhost:8025/api/v1/message/' + l.messages[0].ID)).json(); return (await fetch(B + '/verify', j({ type: 'email', email: mail, token: m.Text.match(/\b\d{6,8}\b/)[0] }))).text(); };
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), errors = [];
  const visit = async ({ apple = 'com.test.web', app = false, script = FAKE, answer, size = { width: 844, height: 390 } } = {}) => {
    const c = await browser.newContext({ viewport: size, hasTouch: true, isMobile: true }), p = await c.newPage(); p.sent = []; p.asked = 0; p.on('pageerror', e => errors.push(e.stack));
    await p.addInitScript(app => { window.__nodraw = 1; if (app) window.APP = {}; }, app);
    await p.route('**/account/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `globalThis.ONLINE={url:'http://localhost:8100',key:'sb_publishable_test',apple:'${apple}'}` }));
    await p.route('https://appleid.cdn-apple.com/**', r => { p.asked++; return script ? r.fulfill({ contentType: 'text/javascript', body: script }) : r.abort(); });
    await p.route('**/auth/v1/token?grant_type=id_token', r => { p.sent.push(r.request().postDataJSON()); return answer ? r.fulfill({ contentType: 'application/json', body: answer }) : r.fulfill({ status: 400, contentType: 'application/json', body: '{"error":"invalid"}' }); });
    await p.goto('http://localhost:8100/', { waitUntil: 'load' }); await p.waitForFunction(() => window.sendIt); return p;
  };
  const door = async p => { await p.evaluate(() => Panels.signIn()); await wait(400); }, say = p => p.evaluate(() => document.querySelector('#signin .note').textContent), tap = async (p, how) => { await p.evaluate(h => { window.__apple = h; }, how); await p.click('#signin .apple'); await wait(500); };

  let p = await visit({ apple: '' }); await door(p); ok('no button until it is set up', !await p.$('#signin .apple') && !!await p.$('#signin .google')); ok('no emailed sign-in until that is set up', !await p.$('#signin input[name=email]') && !/email/i.test(await p.innerText('#signin').then(t => t.split('For ages')[0]))); ok('and Apple is never asked', !p.asked);
  p = await visit({ app: true }); await door(p); ok('not in the iPhone app, which has its own', !await p.$('#signin .apple') && !p.asked);

  p = await visit(); ok('nothing from Apple until the window opens', !p.asked); await door(p); ok('then its script loads', p.asked === 1);
  const init = await p.evaluate(() => __init[0]); ok('asks for the email only, for this address', init.clientId === 'com.test.web' && init.scope === 'email' && init.redirectURI === 'http://localhost:8100/' && init.usePopup === true, init);
  if (out) await p.screenshot({ path: out + '/apple-wide.png' });
  await tap(p, 'popup_closed_by_user'); ok('closing Apple\'s window says nothing', await say(p) === '' && !p.sent.length); ok('opened straight from the tap', await p.evaluate(() => __active));
  await tap(p, 'popup_blocked_by_browser'); ok('a blocked window says what to do', /Allow pop-ups/.test(await say(p)));
  await tap(p, 'ok'); ok('a refused answer says so', /didn't work/.test(await say(p))); await tap(p, 'ok'); ok('each try has its own number', p.sent.length === 2 && p.sent[0].nonce !== p.sent[1].nonce);
  ok('Apple only sees the scrambled number', await p.evaluate(() => __init.map(i => i.nonce)).then(h => p.sent.every(s => h.includes(createHash('sha256').update(s.nonce).digest('hex')) && s.id_token === 'signed-note' && s.provider === 'apple')));

  p = await visit({ script: '' }); await door(p); await tap(p, 'ok'); ok('Apple unreachable: says so, and nothing breaks', /No connection/.test(await say(p)), await say(p)); ok('Google still works there', !await p.$eval('#signin .google', b => b.disabled));

  p = await visit({ answer: await otp('x1y2z3@privaterelay.appleid.com') });
  await p.evaluate(() => { sendIt.play('river'); News.tell('result', { level: 'river', length: 'classic', wing: 'pudding', motor: 'leafblower', score: 4300, record: true, finished: true, time: 200 }); }); await door(p); await tap(p, 'ok'); await p.waitForFunction(() => Online.user && !Online.waiting, null, { timeout: 8000 }).catch(() => {});
  ok('signs in without leaving the page', await p.evaluate(() => !!Online.user)); ok('the flight is saved', await p.evaluate(() => Online.waiting) === 0 && /4,300/.test(await p.innerText('#hello')), await p.innerText('#hello')); ok('the window closes by itself', !await p.evaluate(() => document.getElementById('signin').open));
  await door(p); ok('a hidden email isn\'t shown as gibberish', /with your email hidden/.test(await p.innerText('#signin')));

  for (const [name, size] of [['phone', { width: 390, height: 844 }], ['small', { width: 667, height: 375 }]]) { p = await visit({ size }); await door(p); const box = await p.evaluate(() => { const d = document.getElementById('signin').getBoundingClientRect(), b = document.querySelector('#signin .body'); return { in: d.left >= 0 && d.right <= innerWidth && d.top >= 0 && d.bottom <= innerHeight, wide: b.scrollWidth <= b.clientWidth }; }); ok(name + ': fits', box.in && box.wide, box); if (out) await p.screenshot({ path: `${out}/apple-${name}.png` }); }
  console.log(errors.join('\n') || 'no page errors', bad || errors.length ? '\nPROBLEMS' : '\nALL PASS'); await browser.close(); process.exit(bad || errors.length ? 1 : 0);
})();
