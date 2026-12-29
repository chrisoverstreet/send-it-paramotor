// Works out what each level can give, straight from the game, and writes levels.sql, plus send-it-database.sql with everything. Run it whenever a level, wing or
// motor is added or changed, then paste either one into Supabase's SQL Editor.   node make-levels.js [gameFolder]
const fs = require('fs'), path = require('path'), dir = path.resolve(process.argv[2] || path.join(__dirname, '../../game'));
const tests = fs.existsSync(path.join(__dirname, '../../game-tests/load.js')) ? '../../game-tests/load.js' : '../../tests/load.js';
require(tests)(dir);
const SLACK = 1800;   // tricks (barrel rolls, wingovers), obstacle bonuses, the wingtip touch (50), hoses (up to 125 each) and foot drags beyond 25 a second
const LANDING = 250;   // most a landing after the finish can add: 150, plus 100 for the painted target at the fly-in
const q = s => `'${String(s).replace(/'/g, "''")}'`, top = Math.max(...Object.values(GEAR.wings).map(w => w.speed * (1 + w.bar)));
// Every length of every level. Short and long ones have boards of their own (river-short) and stay out of the overall ranking.
// room: a longer course has more time for tricks and bonuses. diving goes a bit faster than the bar.
const lengths = globalThis.LENGTHS ? LENGTHS.map(l => l.id) : ['classic'];
const limits = (id, length) => {
  const c = COURSES[id](length); if (!c.finishS) return null;
  const all = c.gems.length * 10 + c.wingGems.length * 25 + c.rings.length * 50, room = Math.max(0.6, c.par / COURSES[id]().par);
  const extra = (globalThis.CloseCalls?.most(c) || 0) + (globalThis.Streak?.most(c.gems.length + c.wingGems.length) || 0) + (c.obstacles || []).filter(o => o.type === 'neighbor').length * 50 + (globalThis.Ears?.most(c) || 0) + (globalThis.Engine?.PAY.butter || 0);   // close calls, diamond streaks, good neighbors, landing with a dead engine, gold rings
  return { base: Math.ceil(all * 1.2 + SLACK * room + LANDING + extra), par: Math.ceil(c.par), fastest: Math.floor((c.finishS - (c.gap || 0)) / (top * 1.4)) };
};
const line = (id, l, overall) => `  (${q(id)}, ${l.base}, ${l.par}, ${l.fastest}, ${overall})`;
const levels = Object.keys(LEVELS).flatMap(id => lengths.map(n => { const l = limits(id, n); return l && line(n === 'classic' ? id : id + '-' + n, l, n === 'classic'); })).filter(Boolean);
// The daily flight is one level whatever the day, so it takes the widest limits of the next year's flights
if (globalThis.Daily) {
  const days = [...Array(370)].map((_, i) => Daily.of(new Date(Date.now() + (i - 3) * 864e5).toISOString().slice(0, 10))).map(d => limits(d.level, d.length));
  levels.push(line('daily', { base: Math.max(...days.map(d => d.base)), par: Math.max(...days.map(d => d.par)), fastest: Math.min(...days.map(d => d.fastest)) }, false));
}
const gear = [...Object.keys(GEAR.wings).map(id => `  ('wing', ${q(id)})`), ...Object.keys(GEAR.motors).map(id => `  ('motor', ${q(id)})`)];
fs.writeFileSync(path.join(__dirname, 'levels.sql'), `-- Written by make-levels.js. Run after schema.sql, and again whenever levels or gear change.
insert into send_it.levels (id, base, par, fastest, overall) values
${levels.join(',\n')}
  on conflict (id) do update set base = excluded.base, par = excluded.par, fastest = excluded.fastest, overall = excluded.overall;
insert into send_it.gear (kind, id) values
${gear.join(',\n')}
  on conflict do nothing;
`);
fs.writeFileSync(path.join(__dirname, 'send-it-database.sql'), fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'names.sql'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'levels.sql'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'ghosts.sql'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'notes.sql'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'safety.sql'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'apple.sql'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'join.sql'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'privacy.sql'), 'utf8'));   // all in one, to paste once
console.log(fs.readFileSync(path.join(__dirname, 'levels.sql'), 'utf8'));
