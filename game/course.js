// Turns a level's layout into a course to fly. Plain math with no drawing, so it can be tested on its own.
// Distances in meters; -z is north. Each course has a line that the motor and course hold follow, plus what's on it.
{
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const G = Math.exp, WING_TOP = 6;   // the wing flies about this far above the pilot

  // def: { id, loop, fine: [[x, y, z]...], gates, rings, obstacles, wingRows, height, water, finish, ... }. See README.md.
  // Shorter and longer versions (lengths.js) are flown in legs: every point has a `leg`, and s jumps ahead between legs so
  // nothing on one reacts to the next. whole is the classic course, for scenery that asks about parts this one skips.
  const build = (def, whole) => {
    const { fine, loop } = def, points = [], legs = []; let since = 5;
    fine.forEach((p, i) => { const o = fine[i ? i - 1 : loop ? fine.length - 1 : 0], leg = p[3] || 0; since += Math.hypot(p[0] - o[0], p[2] - o[2]); if (since >= 5 || leg !== (o[3] || 0)) { since = 0; points.push({ x: p[0], y: p[1], z: p[2], leg }); } });
    points.forEach((p, i) => { const l = legs[p.leg] ||= { from: i }; l.to = i; });
    const N = points.length, idx = i => loop ? (i + N) % N : clamp(i, 0, N - 1);
    const mate = (i, k) => loop ? idx(i + k) : clamp(i + k, legs[points[i].leg].from, legs[points[i].leg].to);   // a neighbor on the same leg
    let run = 0;
    points.forEach((p, i) => {
      const a = points[mate(i, -2)], b = points[mate(i, 2)], q = points[idx(i + 1)], d = Math.hypot(b.x - a.x, b.z - a.z);
      p.heading = Math.atan2(b.x - a.x, a.z - b.z); p.slope = (b.y - a.y) / d; p.s = run; run += q.leg !== p.leg ? Legs.JOIN : Math.hypot(q.x - p.x, q.z - p.z);
    });
    // Past the finish the ground levels out into a landing field, whatever was there before. from and to: meters of z after
    // the finish where it starts and ends. half: half its width. top: how high it lies.
    const field = def.finish ? { from: 75, to: 330, half: 16, top: 3, ...def.landing } : null;
    const height = !field ? def.height : (x, z) => {
      const past = def.finish - z; if (past < field.from - 25 || past > field.to + 40) return def.height(x, z);
      const k = smooth(field.from - 25, field.from, past) * (1 - smooth(field.to, field.to + 40, past)) * (1 - smooth(field.half, field.half + 14, Math.abs(x - def.bend(z)))), h = def.height(x, z); return h + (field.top - h) * k;
    };
    const nearest = (x, z, from, count) => { let best = Infinity, at = 0; for (let k = 0; k < count; k++) { const i = idx(from + k), d = Math.hypot(points[i].x - x, points[i].z - z); if (d < best) { best = d; at = i; } } return [at, best]; };
    const onLeg = (x, z, leg) => nearest(x, z, legs[leg].from, legs[leg].to - legs[leg].from + 1)[0];
    // The spot on the line nearest to a place. With a leg, only on that leg.
    const near = (x, z, leg) => leg != null ? points[onLeg(x, z, leg)] : whole ? whole.near(x, z) : points[nearest(x, z, 0, N)[0]];
    // Where the pilot is along the course. Looks near the last spot first, so nearby legs don't steal them.
    const follow = (x, z, last) => {
      let at, d = Infinity;
      if (last != null) { const from = loop ? last - 6 : mate(last, -6); [at, d] = nearest(x, z, from, loop ? 26 : mate(last, 19) - from + 1); }
      if (d > 110) at = last != null && !loop ? onLeg(x, z, points[last].leg) : nearest(x, z, 0, N)[0];
      const p = points[at], h = p.heading, along = clamp((x - p.x) * Math.sin(h) - (z - p.z) * Math.cos(h), -4, 4);
      return { at, s: p.s + along, y: p.y + p.slope * along, slope: p.slope, heading: h, off: (x - p.x) * Math.cos(h) + (z - p.z) * Math.sin(h) };   // off: + is right of the line
    };
    // side: meters right of the line
    const beside = (p, side) => ({ x: p.x + Math.cos(p.heading) * side, z: p.z + Math.sin(p.heading) * side });
    const LAST = legs.length - 1, place = o => { if (o.x != null) return near(o.x, o.z, loop ? null : o.leg || 0); const { from, to } = legs[o.leg || 0]; let p = points[from]; for (let i = from + 1; i <= to; i++) if (Math.abs(points[i].z - o.z) < Math.abs(p.z - o.z)) p = points[i]; return p; };

    // Hops and dives, in order. Easy ones are soft clouds that only need a small move and don't hurt.
    const gates = def.gates.map(o => {
      const type = GATES[o.type], p = place(o), edge = p.y + (o.edge ?? type.edge);
      return { ...o, kind: type.kind, easy: !!type.easy, s: p.s, x: p.x, y: p.y, z: p.z, heading: p.heading, edge, top: edge + 2 };
    });
    const ahead = (g, x, z) => (g.x - x) * Math.sin(g.heading) - (g.z - z) * Math.cos(g.heading);   // meters left to a gate
    // The hop or dive the pilot is right in front of (within a few seconds) or just leaving, if any
    const assist = (s, speed) => gates.find(g => { const d = loop ? (g.s - s + run + 20) % run - 20 : g.s - s; return d > -9 && d < speed * 4.5; })?.kind;
    // How the pilot (me) got past a gate since the last step: 'clear', 'hit', or null when not crossing it now
    const cross = (g, me, fromX, fromZ, bank) => {
      if (Math.hypot(me.x - g.x, me.z - g.z) > 60) return null;
      const a = ahead(g, me.x, me.z), was = ahead(g, fromX, fromZ), wingTop = me.y + WING_TOP * Math.max(0.2, Math.cos(bank)), feet = me.y - 1;
      if (GATES[g.type].deep) {   // a bridge deck has depth
        if (Math.abs(a) < 3.3 && wingTop > g.edge && feet < g.top) return 'hit';
        return was > -3.3 && a <= -3.3 ? 'clear' : null;
      }
      if (!(was > 0 && a <= 0)) return null;
      if (g.easy) return (g.kind === 'hop' ? feet > g.edge : wingTop < g.edge) ? 'clear' : 'hit';
      return feet < g.edge && wingTop > g.edge ? 'hit' : 'clear';
    };

    const rings = def.rings.map(o => { const p = place(o); return { x: p.x, y: p.y + (o.up || 0), z: p.z, a: p.heading, s: p.s, leg: p.leg }; });
    // Drops: big ears (ears.js) follow a steep path down from the route at z to a low stretch at height `low`, until `to`. rings: meters past z
    // along the course, each a gold ring on that path. The route itself carries on above, so a drop is always a choice.
    const drops = (def.drops || []).map(o => {
      const p = place(o), s0 = p.s, end = place({ z: o.to, leg: o.leg }).s, top = p.y, at = s => { const i = points.findIndex(q => q.s >= s), q = points[i < 0 ? N - 1 : i], y = top - o.slope * (s - s0); return y < o.low ? { y: Math.min(o.low, q.y), slope: 0 } : { y: Math.min(y, q.y), slope: -o.slope }; };
      const golds = o.rings.map(d => { const q = points.reduce((a, b) => Math.abs(b.s - s0 - d) < Math.abs(a.s - s0 - d) ? b : a); return { x: q.x, y: at(q.s).y, z: q.z, a: q.heading, s: q.s, leg: q.leg, gold: true, pay: o.pay || 100, tip: at(q.s).slope }; });
      rings.push(...golds); return { s: s0, end, last: golds.at(-1).s, leg: p.leg, at, rings: golds };
    });
    const earsAt = (s, leg = 0) => drops.find(d => d.leg === leg && s >= d.s && s <= d.end)?.at(s) || null;
    const surface = def.water ? (x, z) => Math.max(0, height(x, z)) : height, wet = (x, z) => !!def.water && height(x, z) < 0;
    const obstacles = (def.obstacles || []).map(o => { const type = OBSTACLES[o.type], p = place(o), side = o.side || 0, at = beside(p, side); return { h: 14, r: 1.3, ...type.size, ...o, ...at, side, s: p.s, heading: p.heading, base: (o.line ?? type.line) != null ? p.y + (o.line ?? type.line) : surface(at.x, at.z) + (o.up || 0) }; });   // line: height against the route instead of the ground
    // Diamonds along the line: around the far side of anything solid, dipping for dives and rising for hops
    const dodge = obstacles.filter(o => o.side && (o.dodge ?? OBSTACLES[o.type].dodge) !== false).sort((a, b) => a.s - b.s).map(o => ({ s: o.s - (OBSTACLES[o.type].meet || 0), side: -Math.sign(o.side) * (o.r > 2 ? o.r + 3.5 : 7) }));
    const weave = s => {
      const i = dodge.findIndex(d => d.s > s), b = i < 0 ? null : dodge[i], a = i < 0 ? dodge.at(-1) : dodge[i - 1], ease = t => smooth(0, 1, t);
      const from = a && s - a.s < 60 ? a : null, to = b && b.s - s < 60 ? b : null;
      if (from && to) return from.side + (to.side - from.side) * ease((s - from.s) / (to.s - from.s));
      return from ? from.side * (1 - ease((s - from.s) / 45)) : to ? to.side * (1 - ease((to.s - s) / 45)) : 0;
    };
    const inRow = s => (def.wingRows || []).some(o => { const d = s - place(o).s; return d > -14 && d < 14 + 16; });   // pinks get a gap in the yellows, so it's one or the other
    // The yellows before a pink row bend toward it, more and more, so following them starts the turn. They pick up
    // again on the line, which is the easy way back for anyone who doesn't carry the turn on to the pinks.
    const LEAD = 48, lead = s => { for (const o of def.wingRows || []) { const t = (s - place(o).s + 14 + LEAD) / LEAD; if (t > 0 && t <= 1) return o.side * 0.45 * t * t; } return 0; };
    const gems = points.map(p => ({ ...beside(p, weave(p.s) + lead(p.s)), y: p.y, line: p.y, s: p.s, leg: p.leg })).filter(d => !inRow(d.s) && (!def.finish || (d.s < place({ z: def.finish, leg: LAST }).s && d.s > place({ z: def.firstGem }).s)));
    // Pink diamonds, in short rows up at wing height, so it's nearly always the wing that hits them. side 0 is right overhead;
    // out to a side, each a bit further than the last, takes carrying a turn on that way.
    const wingGems = (def.wingRows || []).flatMap(o => { const from = place(o).s; return [0, 7, 14].map((d, k) => { const p = points.reduce((a, b) => Math.abs(b.s - from - d) < Math.abs(a.s - from - d) ? b : a); return { ...beside(p, weave(p.s) + o.side * (1 + k / 4)), y: p.y + (o.side ? 4.4 : 5.6), s: p.s, leg: p.leg }; }); });
    // Each wing hops and dives differently, so a ghost pilot flies every gate on the chosen wing, following the
    // on-screen calls with ordinary reactions, and the yellow diamonds are hung on the path it took.
    const FROM = -60, TO = 80, paths = {};
    const ghost = (g, wing, motor) => {
      const wrap = d => loop ? ((d + run / 2) % run + run) % run - run / 2 : d, mine = points.filter(p => p.leg === (g.leg || 0)), start = mine.reduce((a, b) => Math.abs(wrap(b.s - g.s + 120)) < Math.abs(wrap(a.s - g.s + 120)) ? b : a);
      const f = Flight.create(wing, motor, { x: start.x, y: start.y, z: start.z, heading: start.heading }), hop = g.kind === 'hop', rise = []; let at = points.indexOf(start), pulled = null;
      for (let t = 0; t < 30; t += 1 / 120) {
        const line = follow(f.x, f.z, at), d = wrap(line.s - g.s), y = line.y; at = line.at; if (d > TO) break;
        if (pulled === null && d > -90 && ahead(g, f.x, f.z) / Math.max(wing.speed * 0.8, f.speed) < (hop ? 1.35 : 3.25)) pulled = t;
        const both = pulled !== null && t < pulled + (hop ? 1.15 : 0.85) ? 1 : 0, aim = points[mate(at, 3)], off = Math.atan2(aim.x - f.x, f.z - aim.z) - f.heading;
        const turn = clamp(Math.atan2(Math.sin(off), Math.cos(off)) * 1.2, -0.6, 0.6) - f.bank - f.bankRate * 0.4;
        line.y = Math.max(y, surface(f.x, f.z) + (wet(f.x, f.z) ? 1.2 : 8)); line.assist = assist(line.s, f.speed);
        Flight.step(f, { left: both || Math.max(0, -turn), right: both || Math.max(0, turn), shift: 0, throttle: Flight.autoThrottle(f, line.y, line.slope), guide: line }, 1 / 120, surface, wet);
        if (d >= FROM) rise[Math.round(d - FROM)] = f.y - y;
      }
      for (let i = 0; i <= TO - FROM; i++) rise[i] ??= rise[i - 1] ?? 0;
      const soft = rise.map((_, i) => { const near = rise.slice(Math.max(0, i - 2), i + 3); return near.reduce((a, b) => a + b, 0) / near.length; });
      return s => { const d = wrap(s - g.s) - FROM, i = Math.floor(d); return d < 0 || i >= TO - FROM ? 0 : (soft[i] + (soft[i + 1] - soft[i]) * (d - i)) * smooth(0, 10, d) * (1 - smooth(TO - FROM - 15, TO - FROM, d)); };
    };
    const shape = (wing, motor = Object.values(GEAR.motors)[0]) => { const rises = paths[wing.name + motor.name] ||= gates.map(g => ghost(g, wing, motor)); for (const d of gems) d.y = Math.max(1, d.line + rises.reduce((sum, rise) => sum + rise(d.s), 0)); };
    // The time to beat keeps the classic pace, whatever the length
    const par = () => { if (!whole) return def.par; const s = place({ z: def.finish, leg: LAST }).s - def.gap; return Math.round(whole.par * s / whole.finishS / 5) * 5; };
    return { ...def, height, landing: field && { ...field, s: place({ z: def.finish - field.from, leg: LAST }).s }, shape, points, length: run, follow, near, assist, gates, ahead, cross, rings, drops, earsAt, obstacles, gems, wingGems, surface, wet, finishS: def.finish ? place({ z: def.finish, leg: LAST }).s : null, legs, gap: def.gap || 0, par: par() };
  };

  globalThis.Course = { build, clamp, smooth };
}
