// The logbook on two phones with one account: nothing lost, nothing counted twice. Run after up.sh and gate.js.   node logbook-ui.js
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'), { execSync } = require('child_process'), B = 'http://localhost:8100';
let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x) ?? ''); }, wait = ms => new Promise(r => setTimeout(r, ms));
const sql = q => execSync(`PGPASSWORD=pw psql -h localhost -p 54322 -U postgres -d postgres -qAt`, { input: q }).toString().trim(), stored = () => JSON.parse(sql("select progress->'logbook' from send_it.players p join auth.users u on u.id = p.id where u.email = 'log@x.co'"));
const total = (l, k) => Object.values(l.by).reduce((n, b) => n + (b[k] || 0), 0);
(async () => {
  sql("delete from auth.users where email = 'log@x.co'");
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--host-resolver-rules=MAP host.docker.internal 127.0.0.1'] }), errors = [];
  const phone = async book => { const c = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => errors.push(e.stack)); await p.addInitScript(b => { window.__nodraw = 1; localStorage['sendit-logbook'] ||= JSON.stringify(b); }, book); await go(p); return p; };
  const go = async p => { await p.goto(B + '/', { waitUntil: 'load' }); await p.waitForFunction(() => window.sendIt); }, all = p => p.evaluate(() => Logbook.all());
  const signIn = async p => { await p.evaluate(() => Online.email('log@x.co')); await wait(1100); const l = await (await fetch('http://localhost:8025/api/v1/search?query=to:log@x.co')).json(), m = await (await fetch('http://localhost:8025/api/v1/message/' + l.messages[0].ID)).json(); await p.evaluate(c => Online.code('log@x.co', c), m.Text.match(/\b\d{6,8}\b/)[0]); await wait(1500); };
  const a = await phone({ v: 1, id: 'aaaaaa', by: { aaaaaa: { f: 10, m: 5000, c: 3 } }, best: { long: 200, score: 4000 }, got: { river: 20800 }, seen: { ducks: ['river'], gear: ['pudding'], days: [], gold: [] } });
  await signIn(a); let s = stored(); ok('first phone is saved online', total(s, 'f') === 10 && total(s, 'm') === 5000 && s.got.river === 20800, s);
  const b = await phone({ v: 1, id: 'bbbbbb', by: { bbbbbb: { f: 4, m: 900, c: 7 } }, best: { long: 100, score: 6000 }, got: { river: 20700, reserve: 20750 }, seen: { ducks: ['dunes'], gear: ['noodle'], days: [], gold: [] } });
  await signIn(b); s = stored(); const y = await all(b);
  for (const [n, l] of [['online', s], ['second phone', y]]) ok(n + ': added up, best and earliest kept', total(l, 'f') === 14 && total(l, 'm') === 5900 && total(l, 'c') === 10 && l.best.long === 200 && l.best.score === 6000 && l.got.river === 20700 && l.got.reserve === 20750 && l.seen.ducks.length === 2, l);
  await go(a); await wait(2500); await go(b); await wait(2500); await go(a); await wait(2500); s = stored(); ok('syncing again counts nothing twice', total(s, 'f') === 14 && total(await all(a), 'f') === 14 && total(await all(b), 'f') === 14, s);
  ok('the rest of the progress is still there', sql("select progress ? 'points' and progress ? 'goals' from send_it.players p join auth.users u on u.id = p.id where u.email = 'log@x.co'") === 't');
  console.log(errors.join('\n') || 'no page errors', '\nsize online:', sql("select length(progress::text) from send_it.players p join auth.users u on u.id = p.id where u.email = 'log@x.co'")); console.log(bad || errors.length ? 'PROBLEMS' : 'ALL PASS'); await browser.close(); process.exit(bad ? 1 : 0);
})();
