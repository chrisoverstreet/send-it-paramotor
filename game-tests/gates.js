// How forgiving is each hop and dive? Shows the earliest and latest moment (seconds before the gate) that still clears it,
// for a quick tug and for longer pulls. Aim for at least a 1.5 second window. node gates.js [level] [gameFolder]
require('./load.js')(process.argv[3]);
for (const id of process.argv[2] ? [process.argv[2]] : Object.keys(COURSES)) for (const w of Object.values(GEAR.wings)) {
  const C = COURSES[id](process.env.LENGTH), N = C.points.length, motor = Object.values(GEAR.motors)[0];
  for (const g of C.gates) { const out = []; for (const hold of g.kind === 'dive' ? [.3, 1, 2.4] : [.3, 1.2, 9]) { const ok = []; for (let rel = .1; rel < 3.2; rel += .2) {
    const from = C.points.reduce((a, b) => Math.abs(b.s - (g.s - 130)) < Math.abs(a.s - (g.s - 130)) ? b : a), s = Flight.create(w, motor, { x: from.x, y: from.y, z: from.z, heading: from.heading }); let at = C.points.indexOf(from), res = null, p = null;
    for (let t = 0; t < 25 && !res; t += 1 / 120) {
      const F = C.follow(s.x, s.z, at); at = F.at; const d = g.s - F.s, left = C.ahead(g, s.x, s.z) / Math.max(w.speed * .8, s.speed), near = d < 90 && d > -20;
      if (p == null && near && (g.kind === 'dive' ? d / w.speed < rel + hold : left < rel)) p = t; const both = p != null && t < p + hold && (g.kind === 'dive' || d > -5) ? 1 : 0;
      const to = C.points[Math.min(N - 1, at + 2)]; let e = Math.atan2(to.x - s.x, -(to.z - s.z)) - s.heading; e = Math.atan2(Math.sin(e), Math.cos(e)); e = Math.max(-.6, Math.min(.6, e * 1.2)) - s.bank - s.bankRate * .4;
      const o = Flight.pilot(s); F.y = Math.max(F.y, C.surface(s.x, s.z) + (C.wet(s.x, s.z) ? 1.2 : 8)); F.assist = C.assist(F.s, s.speed); Flight.step(s, { left: both || Math.max(0, Math.min(.8, -e)), right: both || Math.max(0, Math.min(.8, e)), shift: 0, throttle: Flight.autoThrottle(s, F.y, F.slope), guide: F }, 1 / 120, C.surface, C.wet);
      res = C.cross(g, Flight.pilot(s), o.x, o.z, s.bank); if (s.crashed) res = 'crash';
    } if (res === 'clear') ok.push(rel); }
    out.push(`${hold}s pull ${ok.length ? ok[0].toFixed(1) + '-' + ok.at(-1).toFixed(1) : 'NEVER'}`); } console.log(id, w.name, g.name, '|', out.join(' | ')); }
}
