// Friends, called the way a cheater would: straight over the web. Run after up.sh and gate.js.   node friends-api.js
const B = 'http://localhost:8100', { execSync } = require('child_process'); let bad = 0;
const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
const j = async (p, b, t, m = 'POST') => { const r = await fetch(B + p, { method: m, headers: { 'content-type': 'application/json', apikey: 'x', ...(t && { authorization: 'Bearer ' + t }) }, body: b && JSON.stringify(b) }); return { s: r.status, d: await r.json().catch(() => null) }; };
const rpc = (n, a, t) => j('/rest/v1/rpc/' + n, a || {}, t);
const sql = q => execSync(`PGPASSWORD=pw psql -h localhost -p 54322 -U postgres -d postgres -qAt`, { input: q }).toString().trim();
const login = async e => { await j('/auth/v1/otp', { email: e, create_user: true }); await new Promise(r => setTimeout(r, 400)); const l = await (await fetch('http://localhost:8025/api/v1/search?query=to:' + e)).json(), m = await (await fetch('http://localhost:8025/api/v1/message/' + l.messages[0].ID)).json(); return (await j('/auth/v1/verify', { type: 'email', email: e, token: m.Text.match(/\b\d{6,8}\b/)[0] })).d.access_token; };
(async () => {
  sql("delete from auth.users where email like '%@f.co'"); const [a, b, c, d] = [await login('a@f.co'), await login('b@f.co'), await login('c@f.co'), await login('d@f.co')];
  for (const [t, name] of [[a, 'Marla'], [b, 'Otis'], [c, 'Marlowe'], [d, 'Zed']]) await rpc('save_player', { p_name: name, p_avatar: 'gus', p_helmet: '#ff0000', p_suit: '', p_progress: {} }, t);
  const post = (t, s, o) => rpc('post_score', { p_level: 'river', p_wing: 'pudding', p_motor: 'leafblower', p_score: s, p_seconds: 200, ...o }, t); await post(a, 3000); await post(b, 2000); await post(d, 1000);
  const mine = async t => (await rpc('my_friends', {}, t)).d, names = l => l.map(p => p.name).join(), find = async (t, n) => (await rpc('find_players', { p_name: n }, t)).d, clean = x => !/@|"id"|email|"code"/.test(JSON.stringify(x));
  let r, A = await mine(a); ok('own code, nobody yet', /^[0-9a-f]{12}$/.test(A.code) && !A.friends.length && A.findable === true, A);
  // Links
  r = await rpc('invite', { p_code: A.code, p_level: 'river' }); ok('a guest sees who a link is from', r.d.name === 'Marla' && r.d.score === 3000 && clean(r.d), r); r = await rpc('invite', { p_code: 'ffffffffffff' }); ok('unknown code is null', r.s === 200 && r.d === null, r);
  r = await rpc('join_friend', { p_code: A.code }); ok('a guest can\'t join', r.s === 401, r); r = await rpc('join_friend', { p_code: A.code }, a); ok('own link does nothing', r.d.me === true, r);
  r = await rpc('join_friend', { p_code: A.code }, b); ok('link makes friends at once', r.d.name === 'Marla' && r.d.tie === 'friends' && r.d.fresh && clean(r.d), r); r = await rpc('join_friend', { p_code: A.code }, b); ok('again: already friends', r.d.tie === 'friends' && r.d.fresh === false, r);
  ok('both sides see it', names((await mine(a)).friends) === 'Otis' && names((await mine(b)).friends) === 'Marla');
  // Search
  r = await find(c, 'mar'); ok('search: starts with, not self', names(r) === 'Marla' && clean(r), r); r = await find(b, 'AR'); ok('search: inside, any case', names(r) === 'Marla,Marlowe', r); ok('search: shows standing', r[0].tie === 'friends' && r[1].tie === null, r);
  ok('search: one letter is too few', (await find(b, 'm')).length === 0); ok('search: % is a plain letter', (await find(b, '%%')).length === 0); r = await rpc('find_players', { p_name: 'mar' }); ok('search: not for guests', r.s === 401, r);
  await rpc('set_findable', { p_on: false }, a); ok('search: can opt out', names(await find(c, 'mar')) === '', 0); await rpc('set_findable', { p_on: true }, a);
  // Asking
  const tag = async (t, n) => (await find(t, n))[0].tag, marla = await tag(c, 'marla'), marlowe = await tag(b, 'marlowe');
  r = await rpc('ask_friend', { p_tag: marla }, c); ok('ask: waits for an answer', r.d === 'asked', r); ok('ask: shows on both sides', names((await mine(a)).asking) === 'Marlowe' && names((await mine(c)).asked) === 'Marla' && !(await mine(c)).friends.length);
  r = await rpc('board', { p_level: 'river', p_friends: true }, c); ok('ask alone shares nothing', r.d.rows.length === 0, r);
  r = await rpc('ask_friend', { p_tag: marla }, c); ok('asking twice can\'t say yes for them', r.d === 'asked', r); r = await rpc('ask_friend', { p_tag: marlowe }, a); ok('asking back says yes', r.d === 'friends' && (await mine(a)).friends.length === 2, r);
  await rpc('ask_friend', { p_tag: marlowe }, d); await rpc('drop_friend', { p_tag: await tag(c, 'zed') }, c); ok('no thanks: gone', !(await mine(c)).asking.length); r = await rpc('ask_friend', { p_tag: marlowe }, d); ok('refused: can\'t ask again, isn\'t told', r.d === 'asked' && !(await mine(c)).asking.length, r);
  r = await rpc('join_friend', { p_code: (await mine(c)).code }, d); ok('refused: their link doesn\'t get around it', r.d.tie !== 'friends' && !(await mine(c)).friends.some(p => p.name === 'Zed'), r);
  r = await rpc('ask_friend', { p_tag: await tag(c, 'zed') }, c); ok('whoever said no can change their mind', r.d === 'asked' && names((await mine(d)).asking) === 'Marlowe', r); await rpc('drop_friend', { p_tag: await tag(c, 'zed') }, c); ok('an ask can be taken back', !(await mine(d)).asking.length); r = await rpc('ask_friend', { p_tag: marlowe }, d); ok('and that isn\'t a no', names((await mine(c)).asking) === 'Zed', r);
  r = await rpc('ask_friend', { p_tag: 'x' }, a); ok('unknown tag', r.d.code === 'P0002', r); r = await rpc('ask_friend', { p_tag: marla }, a); ok('not yourself', r.d.code === 'P0002', r); r = await rpc('join_friend', { p_code: marla }, d); ok('a tag is not a link', r.d === null, r);
  // Boards
  r = await rpc('board', { p_level: 'river', p_friends: true }, a); ok('friends board: me and mine', names(r.d.rows) === 'Marla,Otis' && r.d.me.rank === 1 && r.d.players === 2, r.d); r = await rpc('board', { p_level: 'river', p_friends: true }, b); ok('friends board: next above', r.d.next.name === 'Marla' && names(r.d.rows) === 'Marla,Otis', r.d); r = await rpc('board', { p_friends: true }, b); ok('friends board: overall', names(r.d.rows) === 'Marla,Otis', r.d);
  r = await rpc('board', { p_level: 'river', p_friends: true }); ok('friends board: empty for guests', r.d.rows.length === 0 && r.s === 200, r); r = await rpc('board', { p_level: 'river' }); ok('guests get no tags', r.d.rows.length >= 3 && r.d.rows.every(x => x.tag === null && x.tie === null) && clean(r.d), r.d); r = await rpc('board', { p_level: 'river' }, b); ok('board shows standing', r.d.rows.find(x => x.name === 'Marla').tie === 'friends' && r.d.rows.find(x => x.me).tag === null && clean(r.d), r.d);
  // Ending it, new links, leaving
  await rpc('drop_friend', { p_tag: marla }, b); ok('remove: gone for both', !(await mine(b)).friends.length && names((await mine(a)).friends) === 'Marlowe'); r = await rpc('join_friend', { p_code: A.code }, b); ok('the one who removed can come back by link', r.d.tie === 'friends' && r.d.fresh, r);
  r = await rpc('new_link', {}, a); ok('new link', r.d !== A.code && (await rpc('invite', { p_code: A.code })).d === null && (await rpc('invite', { p_code: r.d })).d.name === 'Marla', r);
  r = await j('/rest/v1/friendships?select=*', null, a, 'GET'); ok('table closed', r.s >= 400, r); r = await rpc('tie', { me: 'x', them: 'y' }, a); ok('inner functions closed', r.s === 404, r);
  sql("update send_it.players set hidden = true where name = 'Zed'"); ok('hidden players not found', !(await find(a, 'zed')).length);
  for (let i = 0; i < 12; i++) r = (await Promise.all([...Array(14)].map(() => rpc('find_players', { p_name: 'mar' }, d)))).at(-1); ok('flood stopped', r.d.code === '53400', r); r = await rpc('my_friends', {}, d); ok('own list still opens', r.s === 200, r);
  await rpc('delete_me', {}, a); ok('deleting takes the friendships along', !(await mine(b)).friends.length && sql("select count(*) from send_it.friendships f where not exists (select 1 from send_it.players p where p.id = f.a) or not exists (select 1 from send_it.players p where p.id = f.b)") === '0');
  sql("delete from auth.users where email like '%@f.co'"); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
