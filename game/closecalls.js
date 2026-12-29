// Close calls: points for skimming past rocks, trees, towers, wires and water, and more for each one that follows soon after.
// It never pays for getting near people or animals. That's what the good neighbor spots in obstacles/neighbors.js are for.
// Something counts when its type is in THINGS, or has closeCall: true. A hop or dive counts when its gate is in GAPS, or has closeCall: true.
globalThis.CloseCalls = (() => {
  const THINGS = new Set(['pylon', 'rock', 'snag', 'snowPine', 'crag', 'arch', 'spire', 'column', 'colossus', 'elfRock', 'basalt', 'trollStack', 'windpump', 'silo', 'scarecrow', 'balancedRock']);
  const GAPS = new Set(['wire', 'bridge', 'ropeBridge', 'iceArch', 'pier', 'seaArch', 'trollRope', 'pivot', 'conveyor', 'highline', 'winchCable', 'rimFin']);
  // PAY: for the first, second, third... in a chain. SOON: seconds until a chain ends. NEAR: meters from the pilot, a bit less for
  // big things since the diamonds pass closer to those. GAP: meters to spare over or under a gate.
  const PAY = [10, 20, 30, 40, 50], SOON = 8, NEAR = 3.2, NEAR_BIG = 2.1, GAP = 1.1, SKIM = 0.8, SKIMS = 3;
  let now = null, near = new Map(), done = new Set(), chain = 0, last = -99, wet = 0, dry = 0, skims = 0, add = null, say = null;
  const reset = s => { now = s; near = new Map(); done = new Set(); chain = skims = wet = dry = 0; last = -99; };
  const count = (o, name) => OBSTACLES[o.type].closeCall ?? THINGS.has(name);
  const score = at => {
    chain = now.time - last < SOON ? chain + 1 : 1; last = now.time; const points = PAY[Math.min(chain, PAY.length) - 1]; add(points);
    Comic.burst(chain > 1 ? `CLOSE x${chain}! +${points}` : `CLOSE! +${points}`, at, { color: chain > 2 ? '#f0508a' : '#f2b632', size: Math.min(1.3, 0.8 + chain * 0.1) });
    if (chain > 1) say(`${Jokes.line(chain > 3 ? 'close many' : 'close')} +${points}`, 1.4); News.tell('closecall', { chain, points });
  };
  // Every step of a flight: how near is the nearest it got, once it's past
  const step = (s, me, pay, tell) => {
    if (s !== now) reset(s); add = pay; say = tell; if (s.ground || s.crashed || s.fire || s.out) return;
    for (const o of globalThis.sendIt.course.obstacles) {
      if (o.gone || (o.leg || 0) !== globalThis.sendIt.leg || done.has(o) || !count(o, o.type)) continue; const dx = me.x - o.x, dz = me.z - o.z; if (Math.abs(dx) > 30 || Math.abs(dz) > 30) continue;
      const past = dx * Math.sin(o.heading) - dz * Math.cos(o.heading), side = Math.max(0, Math.hypot(dx, dz) - o.r - 0.7), over = Math.max(0, me.y - 1 - o.base - o.h), gap = Math.hypot(side, over);
      near.set(o, Math.min(near.get(o) ?? 99, gap)); if (past < o.r + 2) continue;
      done.add(o); if (near.get(o) < (o.r > 2 ? NEAR_BIG : NEAR)) score({ x: o.x, y: Math.max(o.base + 2, Math.min(me.y + 1, o.base + o.h)), z: o.z });
    }
    const skim = s.skim || globalThis.sendIt.course.wet(me.x, me.z) && me.y - Flight.FEET < 0.7; dry = skim ? 0 : dry + 1 / 120; if (dry > 2) wet = 0;
    if (skim && wet >= 0 && skims < SKIMS && (wet += 1 / 120) > SKIM) { wet = -1; skims++; score({ x: me.x, y: me.y + 3.7, z: me.z }); }   // up by the lines, clear of the foot on the water
  };
  News.on('clear', ({ gate: g }) => {
    if (!now || !add || now.fire || !(GATES[g.type].closeCall ?? GAPS.has(g.type))) return; const me = Flight.pilot(now), spare = g.kind === 'hop' ? me.y - 1 - (GATES[g.type].deep ? g.top : g.edge) : g.edge - me.y - 6 * Math.max(0.2, Math.cos(now.bank));
    if (spare < GAP) score({ x: me.x, y: me.y + 3, z: me.z });
  });
  // The most a course can pay, for the leaderboard's limits
  const most = course => { const n = course.obstacles.filter(o => count(o, o.type)).length + course.gates.filter(g => GATES[g.type].closeCall ?? GAPS.has(g.type)).length + (course.points.some(p => course.wet(p.x, p.z)) ? SKIMS : 0); let sum = 0; for (let i = 0; i < n; i++) sum += PAY[Math.min(i, PAY.length - 1)]; return sum; };
  return { step, most, THINGS, GAPS };
})();
Jokes.lines('close', ['Paint: still on', 'You felt that breeze', 'Breathe in. Good.', 'That was a haircut', 'Your sleeve got a high five', 'It flinched first', 'One coat of paint to spare', 'Skinny line!', 'Your elbow says hello', 'Tuck everything in']);
Jokes.lines('close many', ['Again?!', 'Threading needles now', 'Your guardian angel wants overtime', 'Are you even using your eyes?', 'Somebody check this pilot\'s pulse', 'The scenery is getting nervous', 'You two should get a room. You and that rock.', 'Insurance just hung up', 'Magnet mode', 'This is a lifestyle now']);
