// Connect Apple in the account window, with a pretend Apple and the real joining of two pilots. Run after up.sh and gate.js.   node connect-ui.js [folder for pictures]
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'), { execSync } = require('child_process'), out = process.argv[2], B = 'http://localhost:8100';
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); }, wait = ms => new Promise(r => setTimeout(r, ms));
const FAKE = 'window.AppleID={auth:{init:()=>{},signIn:()=>window.__apple==="ok"?Promise.resolve({authorization:{id_token:"signed-note",code:"code-"+(window.__sub||"")}}):Promise.reject({error:window.__apple})}}';
const sql = q => execSync(`PGPASSWORD=pw psql -h localhost -p 54322 -U postgres -d postgres -qAt`, { input: q }).toString().trim();
const j = async (p, b, t) => { const r = await fetch(B + p, { method: 'POST', headers: { 'content-type': 'application/json', apikey: 'x', ...(t && { authorization: 'Bearer ' + t }) }, body: JSON.stringify(b) }); return r.json().catch(() => null); }, rpc = (n, a, t) => j('/rest/v1/rpc/' + n, a, t);
const login = async (mail, provider) => { await j('/auth/v1/otp', { email: mail, create_user: true }); await wait(500); const l = await (await fetch('http://localhost:8025/api/v1/search?query=to:' + mail)).json(), m = await (await fetch('http://localhost:8025/api/v1/message/' + l.messages[0].ID)).json(), d = await j('/auth/v1/verify', { type: 'email', email: mail, token: m.Text.match(/\b\d{6,8}\b/)[0] }); sql(`update auth.identities set provider='${provider}', provider_id='${provider}-'||user_id where user_id='${d.user.id}'`); return d; };
const save = (d, name, progress = {}) => rpc('save_player', { p_name: name, p_avatar: 'gus', p_helmet: '', p_suit: '', p_progress: progress }, d.access_token), post = (d, level, s) => rpc('post_score', { p_level: level, p_wing: 'pudding', p_motor: 'leafblower', p_score: s, p_seconds: 200 }, d.access_token);
const exists = d => sql(`select count(*) from auth.users where id='${d.user.id}'`) === '1';
(async () => {
  sql("delete from auth.users where email like '%@c.co' or email like '%c1@privaterelay.appleid.com'"); const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), errors = [];
  const visit = async (me, answer, { app = false, size = { width: 844, height: 390 } } = {}) => {
    const c = await browser.newContext({ viewport: size, hasTouch: true, isMobile: true, deviceScaleFactor: out ? 2 : 1 }), p = await c.newPage(); p.on('pageerror', e => errors.push(e.stack));
    await p.addInitScript(([app, s]) => { window.__nodraw = 1; if (app) window.APP = {}; localStorage.setItem('sendit-session', s); }, [app, JSON.stringify({ token: me.access_token, refresh: me.refresh_token, until: Date.now() + 3e6, user: { id: me.user.id, email: me.user.email } })]);
    await p.route('**/account/config.js', r => r.fulfill({ contentType: 'text/javascript', body: `globalThis.ONLINE={url:'${B}',key:'sb_publishable_test',apple:'com.test.web'}` }));
    await p.route('https://appleid.cdn-apple.com/**', r => r.fulfill({ contentType: 'text/javascript', body: FAKE }));
    await p.route('**/auth/v1/token?grant_type=id_token', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify(answer) }));
    await p.goto(B + '/', { waitUntil: 'load' }); await p.waitForFunction(() => window.sendIt && Online.user); await wait(900); await p.evaluate(() => Panels.signIn()); await wait(700); return p;
  };
  const say = p => p.evaluate(() => document.querySelector('#signin .note').textContent), also = p => p.innerText('#signin .also'), tap = async (p, what, how = 'ok') => { await p.evaluate(h => { window.__apple = h; }, how); await p.click(`#signin [data-do=${what}]`); await wait(1500); }, shot = async (p, n) => { if (out) await p.screenshot({ path: `${out}/connect-${n}.png` }); };

  // Someone with a Google pilot, whose Apple sign-in made a second, empty one with a hidden email
  let me = await login('a@c.co', 'google'), it = await login('c1@privaterelay.appleid.com', 'apple'); await save(me, 'Marla'); await post(me, 'river', 3000); await save(it, 'Pilot 1234');
  let p = await visit(me, it); ok('offers to connect Apple', !!await p.$('#signin [data-do=connect]')); await shot(p, 'offer');
  await tap(p, 'connect', 'popup_closed_by_user'); ok('closing Apple\'s window changes nothing', await say(p) === '' && exists(it) && !!await p.$('#signin [data-do=connect]'), await say(p));
  await tap(p, 'connect', 'popup_blocked_by_browser'); ok('a blocked window says what to do', /Allow pop-ups/.test(await say(p)));
  await tap(p, 'connect'); ok('an empty pilot joins without a question', /All set/.test(await say(p)) && !exists(it), await say(p)); ok('the button is gone', !await p.$('#signin [data-do=connect]') && /Every way you sign in/.test(await also(p)), await also(p)); await shot(p, 'done');
  ok('still the same pilot', await p.evaluate(() => Online.user.id) === me.user.id && await p.evaluate(() => Player.get().name) === 'Marla'); ok('Apple opens it', sql(`select count(*) from auth.identities where user_id='${me.user.id}'`) === '2');
  p = await visit(me, it); ok('next time it knows', !await p.$('#signin [data-do=connect]') && /Every way/.test(await also(p)));

  // Apple's pilot has flights: asks first
  me = await login('b@c.co', 'google'); it = await login('d@c.co', 'apple'); await save(me, 'Otis'); await post(me, 'river', 3000); await save(it, 'Zed<b>', { best: { river: 9100 }, points: 777, goals: {} }); await post(it, 'river', 3600); await post(it, 'dunes', 2000);
  const theirName = (await rpc('my_player', {}, it.access_token)).name;
  p = await visit(me, it, { size: { width: 390, height: 844 } }); await tap(p, 'connect'); let t = await also(p); ok('asks before joining one with scores', t.includes(theirName) && /2 course scores/.test(t) && !/friend\b.*with|0 /.test(t) && exists(it), t); await shot(p, 'ask-phone');
  await tap(p, 'apart'); ok('keeping them apart leaves both', exists(it) && exists(me) && /Nothing changed/.test(await say(p)) && !!await p.$('#signin [data-do=connect]'));
  it = await login('d2@c.co', 'apple'); await save(it, 'Zed', { points: 777, finished: { dunes: 1 } }); await post(it, 'river', 3600); await post(it, 'dunes', 2000);
  p = await visit(me, it, { size: { width: 667, height: 375 } }); await tap(p, 'connect'); await shot(p, 'ask-small'); const box = await p.evaluate(() => { const d = document.getElementById('signin').getBoundingClientRect(), b = document.querySelector('#signin .body'); return { in: d.left >= 0 && d.right <= innerWidth && d.top >= 0 && d.bottom <= innerHeight, wide: b.scrollWidth <= b.clientWidth }; }); ok('fits a small phone', box.in && box.wide, box);
  await tap(p, 'join'); ok('joins', /Joined/.test(await say(p)) && !exists(it), await say(p)); ok('the best scores of both', sql(`select string_agg(level||score, ',' order by level) from send_it.bests where player='${me.user.id}'`) === 'dunes2000,river3600');
  const saved = JSON.parse(sql(`select progress from send_it.players where id='${me.user.id}'`)), here = await p.evaluate(() => Progress.get()); ok('progress on the phone and the server', saved.points === 777 && here.points === 777 && saved.finished.dunes === 1 && here.finished.dunes === 1, [saved, here]);
  // The rest
  me = await login('e@c.co', 'google'); await save(me, 'Eve'); p = await visit(me, me); await tap(p, 'connect'); ok('the same email: nothing to join', /All set/.test(await say(p)) && exists(me)); 
  p = await visit(me, me, { app: true }); ok('not in the iPhone app', await also(p) === '');
  me = await login('f@c.co', 'apple'); await save(me, 'Fay'); p = await visit(me, me); ok('Apple only: says how to join a Google one', /Sign in with Google, then connect/.test(await also(p)) && !await p.$('#signin [data-do=connect]'), await also(p));
  // Joining fails halfway: nothing is lost
  me = await login('g@c.co', 'google'); it = await login('h@c.co', 'apple'); await save(me, 'Gil'); await save(it, 'Hal'); p = await visit(me, it); await p.route('**/rpc/join_take', r => r.abort()); await tap(p, 'connect'); ok('no signal: says so and keeps both', /No connection/.test(await say(p)) && exists(it) && !!await p.$('#signin [data-do=connect]'), await say(p));
  await p.unroute('**/rpc/join_take'); await tap(p, 'connect'); ok('and works on the next try', /All set/.test(await say(p)) && !exists(it), await say(p));
  sql("delete from auth.users where email like '%@c.co'"); console.log(errors.join('\n') || 'no page errors', bad || errors.length ? '\nPROBLEMS' : '\nALL PASS'); await browser.close(); process.exit(bad || errors.length ? 1 : 0);
})();
