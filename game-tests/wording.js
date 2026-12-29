// Lists every crash tip, gate call and message that still talks about thumbs after being put into words for tilt or keys. node wording.js [gameFolder]
const fs = require('fs'), path = require('path'), vm = require('vm'), dir = process.argv[2] || path.join(__dirname, '../game');
globalThis.TiltOnly = globalThis.Keyboard = { on: false }; vm.runInThisContext(fs.readFileSync(dir + '/wording.js', 'utf8'));
const files = ['game.js', 'jokes.js', 'engine.js', 'closecalls.js', 'streak.js', 'goals.js', ...fs.readdirSync(dir + '/obstacles').map(f => 'obstacles/' + f), ...fs.readdirSync(dir + '/levels').map(f => 'levels/' + f)];
const all = new Set(); for (const f of files) for (const m of fs.readFileSync(dir + '/' + f, 'utf8').replace(/^\s*\/\/.*$|\s\/\/ .*$/gm, '').matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) all.add(m[1].replace(/\\'/g, "'"));
const HANDS = /toggle|thumb|pull|brake|let go|let up|both|hands|slide|tap it|ease/i; let bad = 0;
for (const how of ['tilt', 'keys']) { console.log('\n' + how); for (const t of [...all].filter(t => HANDS.test(t) && / /.test(t))) { const w = Wording.of(t, how), left = /toggle|thumb|pull both|let both|slide (one|both)|tap it/i.test(w) || how === 'tilt' && /let go|let up|hands|pull/i.test(w); if (left) bad++; if (left || process.argv[3] === 'all') console.log(left ? 'LOOK' : 'ok  ', w); } }
console.log(bad, 'to look at');
