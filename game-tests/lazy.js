// Nothing gets waved through: a pilot who follows the line but never hops or dives has to hit every solid gate. LENGTH=long node lazy.js [gameFolder]
require('./load.js')(process.argv[2]); const bad = [], hit = [];
for (const id of Object.keys(COURSES)) for (const w of Object.values(GEAR.wings)) { const C = COURSES[id](process.env.LENGTH); for (const g of C.gates) { if (g.easy) continue;
  const from = C.points.reduce((a, b) => Math.abs(b.s - (g.s - 100)) < Math.abs(a.s - (g.s - 100)) ? b : a), s = Flight.create(w, Object.values(GEAR.motors)[1], { x: from.x, y: from.y, z: from.z, heading: from.heading }); let at = C.points.indexOf(from), res = null;
  for (let t = 0; t < 22 && !res; t += 1 / 120) { const F = C.follow(s.x, s.z, at); at = F.at; const to = C.points[Math.min(C.points.length - 1, at + 2)]; let e = Math.atan2(to.x - s.x, s.z - to.z) - s.heading; e = Math.atan2(Math.sin(e), Math.cos(e)); e = Math.max(-.6, Math.min(.6, e * 1.2)) - s.bank - s.bankRate * .4;
    const o = Flight.pilot(s); F.y = Math.max(F.y, C.surface(s.x, s.z) + (C.wet(s.x, s.z) ? 1.2 : 8)); F.assist = C.assist(F.s, s.speed); Flight.step(s, { left: Math.max(0, Math.min(.3, -e)), right: Math.max(0, Math.min(.3, e)), shift: 0, throttle: Flight.autoThrottle(s, F.y, F.slope), guide: F }, 1 / 120, C.surface, C.wet); res = C.cross(g, Flight.pilot(s), o.x, o.z, s.bank); }
  (res === 'hit' ? hit : bad).push(`${id} ${w.name} ${g.name}: ${res}`); } }
console.log(hit.length, 'gates hit as they should be'); console.log(bad.join('\n') || 'none can be ignored');
