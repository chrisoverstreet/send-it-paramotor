// Miss-free streaks: what they pay, what ends one, and the most they can add on every level and length.
// node streak.js [gameFolder]
require('./load.js')(process.argv[2]); let bad = 0; const ok = (name, yes, note = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', name, note); };
const seen = []; News.on('streak', o => seen.push('+' + o.points)); News.on('streak lost', o => seen.push('lost ' + o.streak));
const gems = Array.from({ length: 200 }, (_, i) => ({ s: i * 8, leg: 0 })), course = { gems, gates: [{ s: 1000, leg: 0 }], length: 1600 }, s = { time: 0 }, none = () => {};
const begin = i => { Streak.start(); Streak.step(s, course, 0, i * 8 + 3); };   // a flight always looks around before its first hit
const run = (from, to, hit = () => true, more = {}) => { for (let i = from; i < to; i++) { if (hit(i)) Streak.hit(gems[i], none, none); s.time += 1; Streak.step({ ...s, ...more }, course, 0, gems[i].s + 1); } };
Streak.start(); run(0, 60); ok('every tenth pays, growing to 100', seen.join() === '+20,+40,+60,+80,+100,+100', seen.join()); ok('it matches the limit', Streak.most(60) === 400);
Streak.hit({ s: 0 }, none, none); ok('a pink adds one', Streak.now === 61); seen.length = 0;
run(60, 70, i => i < 60); ok('missing a yellow ends it', seen.join() === 'lost 61' && Streak.best === 61 && !Streak.now, seen.join() + ', now ' + Streak.now);
begin(80); run(80, 100); seen.length = 0; run(100, 105, () => false, { out: true }); ok('not while the engine is out', Streak.now === 20);
begin(110); run(110, 121); run(121, 130, () => false); ok('not around a hop or a dive', Streak.now === 11, 'now ' + Streak.now);
for (const id in COURSES) console.log('  ' + id.padEnd(10), ['short', 'classic', 'long'].map(l => { const c = COURSES[id](l), n = c.gems.length + c.wingGems.length; return `${l} ${Streak.most(n)} (${n} diamonds)`; }).join(', '));
process.exit(bad ? 1 : 0);
