// Database rules, called the way a cheater would: straight over the web
const B = 'http://localhost:8100', { execSync } = require('child_process'); let bad = 0;
const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
const j = async (p, b, t, m = 'POST') => { const r = await fetch(B + p, { method: m, headers: { 'content-type': 'application/json', apikey: 'x', ...(t && { authorization: 'Bearer ' + t }) }, body: b && JSON.stringify(b) }); return { s: r.status, d: await r.json().catch(() => null) }; };
const rpc = (n, a, t) => j('/rest/v1/rpc/' + n, a || {}, t);
const sql = q => execSync(`PGPASSWORD=pw psql -h localhost -p 54322 -U postgres -d postgres -qAt`, { input: q }).toString().trim();
const login = async e => { await j('/auth/v1/otp', { email: e, create_user: true }); await new Promise(r => setTimeout(r, 400)); const l = await (await fetch('http://localhost:8025/api/v1/search?query=to:' + e)).json(), m = await (await fetch('http://localhost:8025/api/v1/message/' + l.messages[0].ID)).json(), c = m.Text.match(/\b\d{6,8}\b/)[0]; const v = await j('/auth/v1/verify', { type: 'email', email: e, token: c }); return v.d.access_token; };
(async () => {
  sql('delete from auth.users'); const [a, b, c] = [await login('a@x.co'), await login('b@x.co'), await login('c@x.co')]; ok('email code signs in', a && b && c);
  const sc = (t, s, o = {}) => rpc('post_score', { p_level: 'river', p_wing: 'pudding', p_motor: 'leafblower', p_score: s, p_seconds: 200, ...o }, t);
  const pl = (t, name, o = {}) => rpc('save_player', { p_name: name, p_avatar: 'x', p_helmet: '#ff0000', p_suit: '', p_progress: { points: 5 }, ...o }, t);
  let r = await rpc('my_player', {}, a); ok('new player is null', r.s === 200 && r.d === null, r);
  r = await pl(a, '  Skyler   <b>Jones!! '); ok('name tidied', r.d.name === 'Skyler bJones', r);
  for (const n of ['fuckface', 'F.U.C.K', 'sh1t', 'n4zi', '', '🔥🔥', 'b i t c h']) { r = await pl(b, n); ok('blocked name ' + n, /^Pilot \d{4}$/.test(r.d.name), r); }
  for (const n of ['Akshita', 'Nazir', 'Zoë', 'Dick Van', 'Torpedo', '李雷']) { r = await pl(b, n); ok('allowed name ' + n, r.d.name === n, r); }
  r = await pl(b, 'Bo', { p_helmet: 'url(x)' }); ok('bad color refused', r.s === 400, r); r = await pl(b, 'Bo', { p_progress: { x: 'y'.repeat(9000) } }); ok('huge progress refused', r.s === 400, r); await pl(b, 'Bo');
  for (const [n, s, o] of [['too high', 99999], ['too fast', 100, { p_seconds: 20 }], ['negative', -5], ['null', null], ['NaN time', 100, { p_seconds: 'NaN' }]]) { r = await sc(a, s, o); ok('score refused: ' + n, r.s === 400 && r.d.code === '22023', r); }
  r = await sc(a, 10, { p_wing: 'hax' }); ok('unknown wing', r.d.code === 'P0002', r);
  r = await sc(null, 10); ok('guest can\'t post', r.s === 401, r); r = await rpc('my_player'); ok('guest can\'t read player', r.s === 401, r);
  r = await sc(a, 3000); ok('first is 1st', r.d.week.me.rank === 1 && r.d.all.me.rank === 1 && r.d.week.next === null, r);
  r = await sc(b, 2500); ok('second sees who is above', r.d.week.me.rank === 2 && r.d.week.next.name === 'Skyler bJones' && r.d.week.next.score === 3000, r);
  await sc(b, 3500, { p_wing: 'noodle' }); await sc(b, 1000); await sc(c, 3000, { p_seconds: 190 });
  r = await rpc('board', { p_level: 'river' }); ok('order, ties by time, one row each', r.d.rows.map(x => x.score + '/' + x.seconds).join() === '3500/200,3000/190,3000/200' && r.d.me === null, r.d); ok('no emails or ids leak', !/@|"id"|player"/.test(JSON.stringify(r.d)), r.d);
  r = await rpc('board', { p_level: 'river', p_wing: 'pudding' }); ok('wing filter', r.d.rows.map(x => x.score).join() === '3000,3000,2500', r.d);
  await sc(b, 3200, { p_motor: 'espresso' }); r = await rpc('board', { p_level: 'river', p_motor: 'espresso' }); ok('motor filter', r.d.rows.map(x => x.score + x.motor).join() === '3200espresso', r.d); r = await rpc('board', { p_level: 'river', p_motor: 'leafblower', p_wing: 'pudding' }); ok('each motor keeps its own best', r.d.rows.map(x => x.score).join() === '3000,3000,2500', r.d); sql("delete from send_it.bests where motor = 'espresso'");
  sql("insert into send_it.levels values ('river-short', 2000, 60, 20, false) on conflict do nothing"); r = await sc(a, 1500, { p_level: 'river-short', p_seconds: 50 }); ok('short course has its own board', r.d.week.me.score === 1500 && r.d.week.players === 1, r); r = await rpc('board', { p_week: false }, a); ok('short stays out of overall', r.d.me.score === 3000, r.d); r = await sc(a, 8000, { p_level: 'river-short', p_seconds: 50 }); ok('short refuses a full-length score', r.d.code === '22023', r); sql("delete from send_it.bests where level = 'river-short'");
  sql("insert into send_it.levels values ('daily', 9000, 300, 20, false) on conflict do nothing"); const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), dl = (t, s, n) => sc(t, s, { p_level: 'daily', p_day: n == null ? undefined : day(n) });
  r = await dl(a, 1200, 0); await dl(b, 1300, 0); await dl(a, 900, 0); await dl(a, 2000, -1); r = await rpc('board', { p_level: 'daily', p_day: day(0) }); ok('daily: best of each player that day', r.d.rows.map(x => x.score).join() === '1300,1200', r); r = await rpc('board', { p_level: 'daily', p_day: day(-1) }); ok('daily: yesterday apart', r.d.rows.map(x => x.score).join() === '2000', r);
  r = await dl(a, 1250, 0); ok('daily: says where you stand', r.d.week.me.rank === 2 && r.d.week.players === 2, r); r = await dl(a, 100, 1); ok('daily: ahead of UTC is fine', r.s === 200, r); for (const n of [2, -4, null]) { r = await dl(a, 100, n); ok('daily: day refused ' + n, r.d.code === '22023', r); }
  r = await rpc('board', { p_week: false }, a); ok('daily stays out of overall', r.d.me.score === 3000, r.d); sql("delete from send_it.bests where level = 'daily'");
  sql("update send_it.bests set week = week - 7 where score = 3500; insert into send_it.levels values ('test', 9000, 100, 10) on conflict do nothing");
  r = await rpc('board', { p_level: 'river' }); ok('weekly drops last week', r.d.rows[2].score === 2500, r.d); r = await rpc('board', { p_level: 'river', p_week: false }); ok('all time keeps it', r.d.rows[0].score === 3500, r.d);
  await sc(a, 4000, { p_level: 'test' }); r = await rpc('board', { p_week: false }, a); ok('overall adds levels', r.d.rows[0].score === 7000 && r.d.rows[0].levels === 2 && r.d.rows[0].me, r.d);
  sql("update send_it.players set hidden = true where name like 'Skyler%'"); r = await rpc('board', { p_level: 'river' }, b); ok('hidden player gone', !r.d.rows.some(x => /Skyler/.test(x.name)), r.d); r = await rpc('board', { p_level: 'river' }, a); ok('but sees self', r.d.rows.some(x => x.me), r.d);
  for (const t of ['players', 'bests', 'levels']) { r = await j('/rest/v1/' + t + '?select=*', null, a, 'GET'); ok('table closed: ' + t, r.s >= 400, r); }
  r = await rpc('clean_name', { raw: 'x' }, a); ok('inner functions closed', r.s === 404, r);
  let last; for (let i = 0; i < 62; i++) last = await sc(c, 100); ok('flood stopped', last.s >= 400 && last.d.code === '53400', last);
  r = await rpc('delete_me', {}, b); ok('delete account', r.s < 300 && sql("select count(*) from auth.users") === '2' && sql('select count(distinct player) from send_it.bests') === '2', r);
  sql("delete from send_it.bests where level='test'; delete from send_it.levels where id = 'test'; delete from auth.users"); console.log(bad ? bad + ' FAILED' : 'ALL PASS');
})();
