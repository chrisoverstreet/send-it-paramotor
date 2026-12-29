// Ghosts, called the way a cheater would: straight over the web. Run after up.sh, ghosts.sql and gate.js.   node ghosts-api.js
const B = 'http://localhost:8100', { execSync } = require('child_process'); let bad = 0;
const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
const j = async (p, b, t, m = 'POST') => { const r = await fetch(B + p, { method: m, headers: { 'content-type': 'application/json', apikey: 'x', ...(t && { authorization: 'Bearer ' + t }) }, body: b && JSON.stringify(b) }); return { s: r.status, d: await r.json().catch(() => null) }; };
const rpc = (n, a, t) => j('/rest/v1/rpc/' + n, a || {}, t);
const sql = q => execSync(`PGPASSWORD=pw psql -h localhost -p 54322 -U postgres -d postgres -qAt`, { input: q }).toString().trim();
const login = async e => { await j('/auth/v1/otp', { email: e, create_user: true }); await new Promise(r => setTimeout(r, 400)); const l = await (await fetch('http://localhost:8025/api/v1/search?query=to:' + e)).json(), m = await (await fetch('http://localhost:8025/api/v1/message/' + l.messages[0].ID)).json(); return (await j('/auth/v1/verify', { type: 'email', email: e, token: m.Text.match(/\b\d{6,8}\b/)[0] })).d.access_token; };
(async () => {
  sql("delete from auth.users where email like '%@g.co'"); const [a, b, c] = [await login('a@g.co'), await login('b@g.co'), await login('c@g.co')];
  for (const [t, name] of [[a, 'Marla'], [b, 'Otis'], [c, 'Zed']]) await rpc('save_player', { p_name: name, p_avatar: 'gus', p_helmet: '#ff0000', p_suit: '', p_progress: {} }, t);
  const post = (t, s, o) => rpc('post_score', { p_level: 'river', p_wing: 'pudding', p_motor: 'leafblower', p_score: s, p_seconds: 200, ...o }, t), track = n => Buffer.alloc(n, 7).toString('base64');
  const run = (t, s, o) => rpc('post_run', { p_level: 'river', p_wing: 'pudding', p_motor: 'leafblower', p_score: s, p_seconds: 200, p_track: track(6000), p_paint: { pattern: 'tips', colors: ['#ffffff'] }, ...o }, t);
  const clean = x => !/@|"id"|email|"code"|"player"/.test(JSON.stringify(x)), code = async t => (await rpc('my_friends', {}, t)).d.code; let r;
  // Saving
  r = await run(a, 3000); ok('no score, no ghost', r.d.code === '22023', r); await post(a, 3000); r = await run(a, 3001); ok('score must match', r.d.code === '22023', r); r = await run(a, 3000, { p_wing: 'noodle' }); ok('wing must match', r.d.code === '22023', r); r = await run(a, 3000, { p_seconds: 150 }); ok('time must match', r.d.code === '22023', r);
  r = await run(a, 3000); ok('saved', r.d === true, r); await post(a, 2500, { p_wing: 'noodle' }); r = await run(a, 2500, { p_wing: 'noodle' }); ok('a worse flight doesn\'t replace it', r.d === false, r);
  await post(a, 3500); r = await run(a, 3000); ok('refused once a better score is up', r.d.code === '22023', r); r = await run(a, 3500, { p_track: track(8000) }); ok('a better one does', r.d === true && sql("select count(*) from send_it.runs r join send_it.players p on p.id = r.player where p.name = 'Marla' and r.level = 'river'") === '1', r);
  for (const [n, o] of [['too big', { p_track: track(18001) }], ['too small', { p_track: 'AAAA' }], ['not base64', { p_track: '<script>'.repeat(20) }], ['big paint', { p_paint: { x: 'y'.repeat(400) } }], ['odd paint', { p_paint: [1] }], ['no path', { p_track: null }]]) { r = await run(a, 3500, o); ok('refused: ' + n, r.s >= 400, r); }
  r = await run(null, 3500); ok('not for guests', r.s === 401, r);
  // Reading by link, signed out
  const A = await code(a); r = await rpc('link_run', { p_code: A, p_level: 'river' }); ok('a guest can race a link', r.d.name === 'Marla' && r.d.score === 3500 && r.d.track === track(8000) && r.d.paint.pattern === 'tips' && clean(r.d), { ...r.d, track: r.d?.track?.length });
  r = await rpc('link_run', { p_code: A, p_level: 'dunes' }); ok('no ghost there: null', r.s === 200 && r.d === null, r); r = await rpc('link_run', { p_code: 'ffffffffffff', p_level: 'river' }); ok('unknown code: null', r.d === null, r);
  // Reading by tag: accepted friends only
  await rpc('ask_friend', { p_tag: (await rpc('find_players', { p_name: 'marla' }, c)).d[0].tag }, c); const tag = (await rpc('find_players', { p_name: 'marla' }, c)).d[0].tag;
  r = await rpc('friend_run', { p_tag: tag, p_level: 'river' }); ok('by tag: not for guests', r.s === 401, r); r = await rpc('friend_run', { p_tag: tag, p_level: 'river' }, b); ok('by tag: not for strangers', r.s === 200 && r.d === null, r); r = await rpc('friend_run', { p_tag: tag, p_level: 'river' }, c); ok('by tag: a waiting ask isn\'t enough', r.d === null, r); r = await rpc('friend_runs', {}, c); ok('list: a waiting ask isn\'t enough', r.d.length === 0, r);
  r = await rpc('link_run', { p_code: tag, p_level: 'river' }); ok('a tag is not a link', r.d === null, r); r = await rpc('friend_runs', {}); ok('list: not for guests', r.s === 401, r);
  await rpc('join_friend', { p_code: A }, b); r = await rpc('friend_run', { p_tag: tag, p_level: 'river' }, b); ok('by tag: a friend can', r.d?.score === 3500 && clean(r.d), r.s); r = await rpc('friend_runs', {}, b); ok('list: friends, without paths', r.d.length === 1 && r.d[0].tag === tag && r.d[0].me === false && !r.d[0].track && clean(r.d), r);
  r = await rpc('friend_run', { p_tag: null, p_level: 'river' }, a); ok('own ghost', r.d?.score === 3500, r.s); r = await rpc('friend_runs', {}, a); ok('list: own, without a tag', r.d.length === 1 && r.d[0].me && r.d[0].tag === null, r);
  // The daily keeps one day
  const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), daily = { p_level: 'daily', p_day: day(0), p_seconds: 150 }; await post(a, 900, { ...daily, p_day: day(-1) }); await post(a, 500, daily);
  r = await run(a, 900, { ...daily, p_day: day(-1) }); ok('daily: saved', r.d === true, r); r = await run(a, 500, daily); ok('daily: today replaces yesterday, even with less', r.d === true, r); r = await run(a, 900, { ...daily, p_day: day(-1) }); ok('daily: yesterday can\'t come back', r.d === false, r); r = await rpc('link_run', { p_code: A, p_level: 'daily', p_day: day(-1) }); ok('daily: only that day', r.d === null, r); r = await rpc('link_run', { p_code: A, p_level: 'daily', p_day: day(0) }); ok('daily: today', r.d?.score === 500, r.s);
  // Closing doors
  r = await j('/rest/v1/runs?select=*', null, a, 'GET'); ok('table closed', r.s >= 400, r); const fresh = (await rpc('new_link', {}, a)).d; ok('a new link ends the old one', (await rpc('link_run', { p_code: A, p_level: 'river' })).d === null && (await rpc('link_run', { p_code: fresh, p_level: 'river' })).d?.score === 3500);
  await rpc('drop_friend', { p_tag: tag }, b); r = await rpc('friend_run', { p_tag: tag, p_level: 'river' }, b); ok('no longer friends: closed', r.d === null, r);
  sql("update send_it.players set hidden = true where name = 'Marla'"); ok('hidden players have no ghost for others', (await rpc('link_run', { p_code: fresh, p_level: 'river' })).d === null); sql("update send_it.players set hidden = false where name = 'Marla'");
  await rpc('delete_me', {}, a); ok('deleting the account deletes the ghosts', sql("select count(*) from send_it.runs where score in (3500, 500)") === '0' && (await rpc('link_run', { p_code: fresh, p_level: 'river' })).d === null);
  await post(b, 1000); for (let i = 0; i < 12; i++) r = (await Promise.all([...Array(14)].map(() => run(b, 1000)))).at(-1); ok('flood stopped', r.d.code === '53400', r);
  console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
})();
