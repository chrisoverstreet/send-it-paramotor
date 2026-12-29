// Joining two pilots, straight over the web, the way a cheater would. Run after up.sh and gate.js.   node join-api.js
const B = 'http://localhost:8100', { execSync } = require('child_process'); let bad = 0;
const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
const j = async (p, b, t, m = 'POST') => { const r = await fetch(B + p, { method: m, headers: { 'content-type': 'application/json', apikey: 'x', ...(t && { authorization: 'Bearer ' + t }) }, body: b && JSON.stringify(b) }); return { s: r.status, d: await r.json().catch(() => null) }; };
const rpc = (n, a, t) => j('/rest/v1/rpc/' + n, a || {}, t);
const sql = q => execSync(`PGPASSWORD=pw psql -h localhost -p 54322 -U postgres -d postgres -qAt`, { input: q }).toString().trim();
const login = async e => { await j('/auth/v1/otp', { email: e, create_user: true }); await new Promise(r => setTimeout(r, 400)); const l = await (await fetch('http://localhost:8025/api/v1/search?query=to:' + e)).json(), m = await (await fetch('http://localhost:8025/api/v1/message/' + l.messages[0].ID)).json(); const d = (await j('/auth/v1/verify', { type: 'email', email: e, token: m.Text.match(/\b\d{6,8}\b/)[0] })).d; return { t: d.access_token, id: d.user.id, r: d.refresh_token }; };
const as = (u, provider) => sql(`update auth.identities set provider='${provider}', provider_id='${provider}-'||user_id where user_id='${u.id}'`);
(async () => {
  sql("delete from auth.users where email like '%@j.co'");
  const [a, b, x, y, z, e] = [await login('a@j.co'), await login('b@j.co'), await login('x@j.co'), await login('y@j.co'), await login('z@j.co'), await login('e@j.co')];
  as(a, 'google'); as(b, 'apple'); as(e, 'apple');
  for (const [u, name] of [[a, 'Marla'], [b, 'Otis'], [x, 'Xena'], [y, 'Yuri'], [z, 'Zed']]) await rpc('save_player', { p_name: name, p_avatar: 'gus', p_helmet: '', p_suit: '', p_progress: {} }, u.t);
  const post = (u, level, s, o) => rpc('post_score', { p_level: level, p_wing: 'pudding', p_motor: 'leafblower', p_score: s, p_seconds: 200, ...o }, u.t), run = (u, level, s) => rpc('post_run', { p_level: level, p_wing: 'pudding', p_motor: 'leafblower', p_score: s, p_seconds: 200, p_track: Buffer.alloc(3000, 7).toString('base64'), p_paint: null }, u.t);
  await post(a, 'river', 3000); await run(a, 'river', 3000); await post(a, 'dunes', 2000); await run(a, 'dunes', 2000); await post(b, 'river', 2500); await run(b, 'river', 2500); await post(b, 'dunes', 2600); await run(b, 'dunes', 2600); await post(b, 'beach', 1500); await post(b, 'river', 1200, { p_wing: 'noodle' });
  const code = async u => (await rpc('my_friends', {}, u.t)).d.code, tag = u => sql(`select tag from send_it.players where id='${u.id}'`), tie = (u, v) => sql(`select send_it.tie('${u.id}','${v.id}')`), state = (u, v) => sql(`select state||' '||case when by='${u.id}' then 'me' else 'them' end from send_it.friendships where a=least('${u.id}'::uuid,'${v.id}') and b=greatest('${u.id}'::uuid,'${v.id}')`);
  await rpc('join_friend', { p_code: await code(x) }, b.t); await rpc('ask_friend', { p_tag: tag(y) }, a.t); await rpc('join_friend', { p_code: await code(y) }, b.t); await rpc('ask_friend', { p_tag: tag(z) }, b.t); await rpc('join_friend', { p_code: await code(a) }, b.t);
  // Who may
  let r = await rpc('join_ask'); ok('guests can\'t ask', r.s === 401 || r.s === 403 || r.d?.code, r); r = await rpc('join_take', { p_code: 'nope' }, a.t); ok('a made-up code is refused', r.d.code === '22023', r); r = await rpc('join_take', { p_code: null }, a.t); ok('so is none', r.s >= 400, r);
  r = await j('/rest/v1/joins?select=*', null, a.t, 'GET'); ok('codes can\'t be read', r.s >= 400, r);
  r = await rpc('join_ask', {}, b.t); ok('says what is in it', r.d.name === 'Otis' && r.d.scores === 3 && r.d.friends === 3 && r.d.code.length === 64, r); const first = r.d.code;
  r = await rpc('join_take', { p_code: first }, b.t); ok('not into itself', r.d.code === '22023', r);
  const second = (await rpc('join_ask', {}, b.t)).d.code; r = await rpc('join_take', { p_code: first }, a.t); ok('a newer code ends the older', r.d.code === '22023', r);
  sql(`update send_it.joins set until=now()-interval '1 second' where player='${b.id}'`); r = await rpc('join_take', { p_code: second }, a.t); ok('codes run out', r.d.code === '22023', r); ok('and nothing moved', sql(`select count(*) from send_it.bests where player='${b.id}'`) === '4');
  // Joining
  const third = (await rpc('join_ask', {}, b.t)).d.code; r = await rpc('join_take', { p_code: third }, a.t); ok('joined', r.d === true, r);
  const best = (l, w = 'pudding') => sql(`select score from send_it.bests where player='${a.id}' and level='${l}' and wing='${w}'`), ghost = l => sql(`select score from send_it.runs where player='${a.id}' and level='${l}'`);
  ok('best of both scores', best('river') === '3000' && best('dunes') === '2600' && best('beach') === '1500' && best('river', 'noodle') === '1200'); ok('best of both ghosts', ghost('river') === '3000' && ghost('dunes') === '2600');
  ok('friends come along', tie(a, x) === 'friends' && tie(a, y) === 'friends' && tie(a, z) === 'asked' && state(a, z) === 'asked me', [tie(a, x), tie(a, y), state(a, z)]); ok('not a friend of itself', sql(`select count(*) from send_it.friendships where '${b.id}' in (a,b) or a=b`) === '0');
  ok('keeps its own name', (await rpc('my_player', {}, a.t)).d.name === 'Marla'); ok('the other pilot is gone', sql(`select count(*) from auth.users where id='${b.id}'`) === '0' && sql(`select count(*) from send_it.players where id='${b.id}'`) === '0');
  r = await j('/auth/v1/user', null, a.t, 'GET'); ok('both sign-ins open this pilot', r.d.identities.map(i => i.provider).sort().join() === 'apple,google' && r.d.app_metadata.providers.join() === 'apple,google', r.d); ok('the email stays', r.d.email === 'a@j.co');
  r = await j('/auth/v1/token?grant_type=refresh_token', { refresh_token: a.r }); ok('still signed in after', !!r.d.access_token, r);
  r = await j('/auth/v1/token?grant_type=refresh_token', { refresh_token: b.r }); ok('the other sign-in ended', r.s >= 400, r); r = await post(b, 'river', 9); ok('and can\'t post', r.s >= 400, r); r = await rpc('join_ask', {}, b.t); ok('or ask again', r.s >= 400, r);
  r = await rpc('join_take', { p_code: third }, x.t); ok('a code works once', r.d.code === '22023', r);
  // An empty one, never saved; and a hidden one
  r = await rpc('join_ask', {}, e.t); ok('an empty pilot', r.d.name === null && r.d.scores === 0 && r.d.friends === 0, r); r = await rpc('join_take', { p_code: r.d.code }, z.t); ok('joins too', r.d === true && sql(`select count(*) from auth.identities where user_id='${z.id}' and provider='apple'`) === '1', r);
  sql(`update send_it.players set hidden=true where id='${y.id}'`); as(y, 'apple'); r = await rpc('join_take', { p_code: (await rpc('join_ask', {}, y.t)).d.code }, x.t); ok('a hidden pilot stays hidden', r.d === true && sql(`select hidden from send_it.players where id='${x.id}'`) === 't', r);
  // A no isn't lost
  const [p, q, s] = [await login('p@j.co'), await login('q@j.co'), await login('s@j.co')]; as(q, 'apple'); for (const u of [p, q, s]) await rpc('save_player', { p_name: 'Pat', p_avatar: '', p_helmet: '', p_suit: '', p_progress: {} }, u.t);
  await rpc('ask_friend', { p_tag: tag(s) }, q.t); await rpc('drop_friend', { p_tag: tag(q) }, s.t); await rpc('ask_friend', { p_tag: tag(s) }, p.t); await rpc('join_take', { p_code: (await rpc('join_ask', {}, q.t)).d.code }, p.t); ok('someone who said no isn\'t asked again', state(s, p) === 'no me', state(s, p));
  sql("delete from auth.users where email like '%@j.co'"); console.log(bad ? '\nPROBLEMS' : '\nALL PASS'); process.exit(bad ? 1 : 0);
})();
