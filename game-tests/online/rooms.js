// The rules of live group flights, against the real room code in Cloudflare's own local runtime.
// Start it first from a copy of the repository: npx wrangler dev --local --port 8787 --var ROOM_AWAY:3000 --var ROOM_EMPTY:4000
// node rooms.js [http://localhost:8787]      needs the `ws` package (NODE_PATH)
const WS = require('ws'), base = process.argv[2] || 'http://localhost:8787', wait = ms => new Promise(r => setTimeout(r, ms)); let bad = 0;
const ok = (name, yes, more = '') => { if (!yes) bad++; console.log((yes ? '  ok   ' : '  FAIL ') + name + (yes ? '' : '  ' + JSON.stringify(more))); };
const code = () => Array.from({ length: 10 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join(''), key = () => Array.from({ length: 32 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
const join = (room, name, more = {}, k = key()) => new Promise(done => {
  const ws = new WS(base.replace('http', 'ws') + '/live/' + room, { origin: base }), p = { ws, key: k, got: [], places: [], calls: [], go: null, room: null, closed: null, say: m => ws.send(typeof m === 'string' ? m : JSON.stringify(m)), me: () => p.room?.people.find(q => q.seat === p.room.you) };
  ws.on('open', () => { p.say({ t: 'hi', key: k, name, avatar: 'gus', helmet: '#d9573f', suit: '#2f8f94', wing: 'noodle', motor: 'espresso', ...more }); setTimeout(() => done(p), 250); }); ws.on('error', () => {});
  ws.on('message', d => { const m = JSON.parse(d); p.got.push(m); if (m[0] === 'p') p.places.push(m); else if (m.t === 'room') p.room = m; else if (m.t === 'call') p.calls.push(m); else if (m.t === 'go') p.go = m; }); ws.on('close', c => { p.closed = c; done(p); });
});
const at = (x = 1) => ['p', Date.now(), 0, x, 20, -100, 0.1, 0.2, 0, 0, 0, 0, 0, 0.5, 0, 0, 1, 10, 2, 50, 0.1];
const tests = {
  async basics() {
    const R = code(), a = await join(R, 'Marla', { level: 'beach', length: 'short' }), b = await join(R, 'Big Dave', { level: 'farm' });
    ok('both see each other', a.room.people.length === 2 && b.room.people.length === 2); ok('the maker leads and picks the level', a.room.lead === a.room.you && b.room.level === 'beach' && b.room.length === 'short', b.room);
    ok('no secret goes out', !JSON.stringify(b.got).includes(a.key)); b.say({ t: 'set', level: 'river', length: 'long' }); b.say({ t: 'go' }); await wait(150); ok('only the lead can change the level or launch', a.room.level === 'beach' && !a.go);
    a.say({ t: 'set', level: 'river', length: 'classic' }); b.say({ t: 'ready', on: true }); await wait(150); ok('level and ready reach everyone', b.room.level === 'river' && a.room.people[1].ready);
    b.say(at()); await wait(100); ok('nobody is drawn before the flight', !a.places.length); a.say({ t: 'go' }); await wait(200); ok('launch reaches both', a.go?.in === 6000 && b.go?.level === 'river', [a.go, b.go]);
    b.say(at(7)); a.say({ t: 'call', n: 3 }); a.say({ t: 'call', n: 4 }); a.say({ t: 'call', n: 99 }); a.say({ t: 'call', n: 'hi' }); await wait(150); ok('places arrive with the seat', a.places[0]?.[1] === b.room.you && a.places[0][4] === 7, a.places); ok('own place never comes back', !b.places.length); ok('calls: known ones only, not too fast', b.calls.length === 1 && b.calls[0].n === 3, b.calls);
    const c = await join(R, 'Late Pete'); ok('a latecomer sees they are flying', c.room.people[0].fly === 'up' && c.me().fly === 'no'); c.say({ t: 'late' }); await wait(150); ok('and can take off after them', c.go?.in === 2500 && c.me().fly === 'up');
    a.say({ t: 'end', score: 900, time: 80, end: 'finished' }); b.say({ t: 'end', score: 1200, time: 90, end: 'crashed' }); await wait(150); ok('no results while one is up', !a.room.last); b.say({ t: 'again' }); await wait(100); b.say({ t: 'end', score: 1300, time: 95, end: 'finished' }); c.say({ t: 'end', score: 1e99, time: -5, end: '<b>' }); await wait(200);
    ok('results for all three, best first', a.room.last?.map(p => p.name).join() === 'Late Pete,Big Dave,Marla' && a.room.last[1].score === 1300, a.room.last); ok('odd numbers are tamed', a.room.last?.[0].score === 1e7 || a.room.last?.[0].score === 0, a.room.last?.[0]); ok('back at the launch', a.room.people.every(p => p.fly === 'no' && !p.ready));
    a.ws.close(4100); await wait(200); ok('leaving frees the seat, and the lead passes on', b.room.people.length === 2 && b.room.lead === b.room.you, b.room); b.ws.close(); c.ws.close();
  },
  async drops() {
    const R = code(), a = await join(R, 'Host'), b = await join(R, 'Guest'); a.ws.terminate(); await wait(300); ok('a dropped host is away, and the guest leads meanwhile', b.room.people[0].here === false && b.room.lead === b.room.you, b.room);
    const a2 = await join(R, 'Host', {}, a.key); ok('back in the same seat, and leading again', a2.room.you === 0 && a2.room.lead === 0 && a2.room.people.length === 2, a2.room);
    const a3 = await join(R, 'Host', {}, a.key); await wait(100); ok('a second connection replaces the first', a2.closed === 4002 && a3.room.people.length === 2 && a3.me().name === 'Host', a2.closed);
    a3.say({ t: 'go' }); await wait(150); b.ws.terminate(); await wait(200); a3.say({ t: 'end', score: 5, time: 5, end: 'finished' }); await wait(200); ok('waits a while for a dropped pilot', !a3.room.last); await wait(4200); ok('then ends the flight without them', a3.room.last?.length === 2 && a3.room.last.find(p => p.name === 'Guest').end === 'lost' && a3.room.people.length === 1, a3.room);
    a3.ws.close(); await wait(9500); const z = await join(R, 'New', { level: 'dunes' }); ok('an empty room is wiped', z.room.level === 'dunes' && z.room.lead === z.room.you && z.room.people.length === 1, z.room); z.ws.close();
  },
  async full() {
    const R = code(), all = []; for (let i = 0; i < 6; i++) all.push(await join(R, 'P' + i)); const x = await join(R, 'Seventh'); ok('a seventh is turned away', x.closed === 4001, x.closed); ok('six seats, all different', new Set(all[0].room.people.map(p => p.seat)).size === 6);
    all[0].say({ t: 'go' }); await wait(200); const N = 40; for (let i = 0; i < N; i++) { for (const p of all) p.say(at(i)); await wait(200); } await wait(300); ok('six pilots at 5 a second all get through', all.every(p => p.places.length === N * 5), all.map(p => p.places.length)); all.forEach(p => p.ws.close());
  },
  async nasty() {
    const R = code(), a = await join(R, 'Good'), b = await join(R, '<img src=x onerror=alert(1)>', { avatar: '"><script>', helmet: 'red', wing: '__proto__', paint: { pattern: 'x', colors: ['url(evil)', 1, 2, 3] } }), q = a.room.people[1];
    ok('looks are cleaned', !/[<>]/.test(JSON.stringify(a.room.people)) && q.avatar === 'gus' && q.helmet === '#f2b632' && q.paint === null && q.wing === 'pudding', q); const c = await join(R, 'F u c k'), d = await join(R, 'Scunthorpe Sh1t'); ok('blocked names come through empty', a.room.people.slice(2).every(p => p.name === ''), a.room.people.map(p => p.name));
    a.say({ t: 'go' }); await wait(150); a.places.length = 0;
    for (const m of ['nope', '[]', '["p"]', 'null', '5', '{"t":"room"}', '{"t":"end","score":"9"}'.replace('end', 'x'), JSON.stringify(at().map((v, i) => i === 3 ? null : v)), JSON.stringify([...at(), 1]), JSON.stringify(at().map((v, i) => i === 4 ? 'x' : v))]) { b.say(m); await wait(60); } ok('broken messages go nowhere', !a.places.length && a.ws.readyState === 1, a.places);
    b.say(JSON.stringify(at(1e300)).replace('1e+300', '99999999')); await wait(120); ok('wild places are pulled in', a.places[0]?.[4] === 20000, a.places[0]);
    b.say('x'.repeat(5000)); await wait(150); ok('a huge message hangs up', b.closed === 4009, b.closed); for (let i = 0; i < 300; i++) if (c.ws.readyState === 1) c.say(at(i)); await wait(400); ok('a flood hangs up', c.closed === 4008, c.closed); ok('and the others only got a trickle', a.places.length < 20, a.places.length);
    const none = await new Promise(r => { const w = new WS(base.replace('http', 'ws') + '/live/' + R, { origin: 'https://evil.example' }); w.on('open', () => r('open')); w.on('error', e => r(e.message)); }); ok('other websites are refused', /403/.test(none), none); const s = await new Promise(r => { const w = new WS(base.replace('http', 'ws') + '/live/short', { origin: base }); w.on('open', () => r('open')); w.on('error', e => r(e.message)); }); ok('a bad code is refused', /404/.test(s), s);
    const page = await (await fetch(base + '/g/' + R + '/river')).text(); ok('the link has its own preview', /Group flight on River slalom/.test(page) && /links\/river\.jpg/.test(page) && /<base href="\/">/.test(page)); ok('odd links go home', (await fetch(base + '/g/<script>', { redirect: 'manual' })).status === 302); a.ws.close(); d.ws.close();
  }
};
Promise.all(Object.entries(tests).filter(([n]) => !process.argv[3] || n === process.argv[3]).map(async ([n, f]) => { try { await f(); } catch (e) { bad++; console.log('  FAIL', n, e); } })).then(() => { console.log(bad ? bad + ' failed' : 'all good'); process.exit(bad ? 1 : 0); });
