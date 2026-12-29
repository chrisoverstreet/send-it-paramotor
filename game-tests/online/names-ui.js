// What a player sees when their name is turned down: the Pilot tab, the account window, and a group lobby. Needs up.sh, gate.js, and wrangler dev on 8787.
const { start, bot, wait } = require('./live-lib.js'), { execSync } = require('child_process'); let bad = 0; const ok = (n, y, m = '') => { if (!y) bad++; console.log((y ? 'ok   ' : 'FAIL ') + n + (y ? '' : '  ' + JSON.stringify(m))); };
const sql = q => execSync('PGPASSWORD=pw psql -h localhost -p 54322 -U postgres -d postgres -qAt', { input: q }).toString().trim();
(async () => {
  const { b, open, shot, errors } = await start(process.argv[2] || 'http://localhost:8787');
  // Group lobby, as a guest
  const A = await open('Fu Ck', 'gus'); await A.evaluate(() => Live.open()); await A.waitForSelector('#live .crew li.me'); const code = await A.evaluate(() => Live.code), f = await bot('http://localhost:8787', code, { name: 'Bot', avatar: 'mort' }); await wait(300);
  ok('friends never get the name', f.room.people[0].name === '', f.room.people[0]); ok('the lobby says so', /isn't allowed/.test(await A.innerText('#live .note')), await A.innerText('#live .note')); await shot(A, 'names-lobby');
  await A.fill('#live [name=me]', 'Marla'); await A.press('#live [name=me]', 'Enter'); await wait(600); ok('a new name goes through', f.room.people[0].name === 'Marla', f.room.people[0]); ok('and the note goes', !/allowed/.test(await A.innerText('#live .note')) && !await A.locator('#live [name=me]').count());
  // Signed in, on the site with the local database
  sql("delete from auth.users where email = 'names@x.co'"); const p = await open('Marla', 'gus', 'http://localhost:8100/');
  await p.evaluate(() => Panels.signIn()); await p.fill('#signin input[name=email]', 'names@x.co'); await p.click('#signin form button'); await p.waitForSelector('#signin input[name=code]'); await wait(900);
  const l = await (await fetch('http://localhost:8025/api/v1/search?query=to:names@x.co')).json(), m = await (await fetch('http://localhost:8025/api/v1/message/' + l.messages[0].ID)).json();
  await p.fill('#signin input[name=code]', m.Text.match(/\b\d{6,8}\b/)[0]); await p.click('#signin form button'); await p.waitForSelector('#hello:not([hidden])'); await wait(800); const name = () => sql("select name from send_it.players p join auth.users u using (id) where email = 'names@x.co'");
  ok('a fine name is kept', name() === 'Marla', name()); ok('the usual hello', /signed in as Marla/.test(await p.innerText('#hello')), await p.innerText('#hello'));
  await p.evaluate(() => { document.getElementById('hello').hidden = true; Player.set({ name: 'sh1t' }); }); await p.waitForSelector('#hello:not([hidden])'); await wait(300); ok('Pilot tab: says it, and offers a change', /isn't allowed, so you're Pilot \d{4} for now/.test(await p.innerText('#hello')) && /Change name/.test(await p.innerText('#hello')), await p.innerText('#hello')); ok('the database never has it', /^Pilot \d{4}$/.test(name()), name()); await shot(p, 'names-hello');
  await p.click('#hello button'); await p.fill('#signin input[name=name]', 'F.u.c.k'); await p.click('#signin form button'); await p.waitForFunction(() => /isn't allowed/.test(document.querySelector('#signin .note').textContent)); ok('account window: says it', /^Pilot \d{4}$/.test(await p.inputValue('#signin input[name=name]'))); await shot(p, 'names-account');
  await p.fill('#signin input[name=name]', '  Orbit   Chris '); await p.click('#signin form button'); await wait(2200); ok('tidied, not refused', name() === 'Orbit Chris' && !/isn't allowed/.test(await p.innerText('#signin')), name());
  await p.evaluate(() => { document.getElementById('signin').close(); sendIt.play('river'); Player.set({ name: 'nazi' }); }); await wait(2200); ok('never over a flight', await p.isHidden('#hello')); 
  ok('no errors', !errors.length, errors); await b.close(); console.log(bad ? bad + ' failed' : 'all fine'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
