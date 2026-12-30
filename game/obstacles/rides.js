// Electric rides: what paramotor pilots do when it's too windy to fly. Scenery only: nobody can hit them, and they
// never score, so any level can have some without changing its leaderboard.
// { type: 'ride', z: -560, side: 8, on: 'board', secs: 4, go: 7 }
//   on:    board (one fat wheel in the middle), wheel (electric unicycle), scooter, bike (fat tires)
//   go:    meters a second along the route once the player is `secs` away; minus comes toward the player
//   run:   how far they get before they pull over, 85 m unless you say
//   round: carve a figure eight this many meters wide instead of going anywhere
//   race:  keeps up with the player for a while, then the nose touches down. They're fine
//   carry: motor, wing, pancakes, surfboard, dog, eggs
//   look:  0 to 5, the clothes. says: a list of lines in jokes ('ride board' and so on), or leave it out to ride in silence
// { type: 'rideRack', z: -880, side: 11 } is a row of them, all charging from one outlet.
// On the way back in cross-country they all just carve on the spot.
// Keep them 5 m or more to the side, on dry ground, and clear of anything standing there for the distance they ride.
{
  const PI = Math.PI, TIRE = 0x2b2d45, STEEL = 0xb9c3c8, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const WEAR = [[0xf0508a, 0x3f5f8f, 0xf2b632, 0xe0a878], [0x3fb0a8, 0x5a4a78, 0xfbf0d9, 0x8a5a3c], [0xf2b632, 0x3d4a6a, 0xe8705a, 0xf0c8a0], [0x7b57a8, 0x4a5f86, 0x3fb0a8, 0xb9805a], [0xe8705a, 0x3f5f8f, 0x5f9fd8, 0xe0a878], [0x5f9fd8, 0x6a5148, 0xf0508a, 0x8a5a3c]];
  const parts = kit => {
    const { T, WHITE } = kit, C = Cast(kit), { ball, box, tube, ring } = C, UP = new T.Vector3(0, 1, 0);
    const limb = (a, b, r, color, r2 = r) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new T.CylinderGeometry(r2, r, d.length(), 6, 1, true); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.clone().normalize())); return [g, color, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; };
    const tire = (r, wide, y, z, hub) => [[tube(r, r, wide, 16), TIRE, 0, y, z, 0, 0, PI / 2], [tube(r * 0.55, r * 0.55, wide + 0.06, 10), hub, 0, y, z, 0, 0, PI / 2]];
    // The rides, wheels on y = 0, facing +z. Each says where the feet, hips and hands go.
    const RIDES = {
      board: c => ({
        parts: [...tire(0.36, 0.36, 0.36, 0, STEEL), ...[-1, 1].flatMap(d => [[box(0.52, 0.12, 0.72), TIRE, 0, 0.4, d * 0.74], [box(0.5, 0.04, 0.6), 0x7d86a0, 0, 0.48, d * 0.74], [box(0.06, 0.12, 1.5), c, d * 0.26, 0.4, 0]]), [box(0.42, 0.08, 0.06), WHITE, 0, 0.4, 1.13], [box(0.42, 0.08, 0.06), 0xe0402f, 0, 0.4, -1.13], [box(0.46, 0.06, 0.62), c, 0, 0.76, 0]],
        feet: [[0, 0.52, 0.66], [0, 0.52, -0.66]], hip: [-0.12, 1.32, 0], chest: [0.06, 1.95, 0.05], hands: [[0.15, 1.75, 0.95], [-0.15, 1.95, -0.95]], across: true }),
      wheel: c => ({
        parts: [...tire(0.5, 0.26, 0.5, 0, c), [box(0.36, 0.85, 0.72), 0x3d4060, 0, 0.82, 0], [box(0.38, 0.2, 0.6), c, 0, 1.2, 0], [box(0.2, 0.14, 0.06), WHITE, 0, 1.1, 0.38], [box(0.2, 0.1, 0.06), 0xe0402f, 0, 1.1, -0.38], ...[-1, 1].flatMap(d => [[box(0.3, 0.07, 0.62), STEEL, d * 0.34, 0.34, 0], [box(0.1, 0.4, 0.4), TIRE, d * 0.22, 0.98, 0.06]])],
        feet: [[-0.34, 0.4, 0.05], [0.34, 0.4, 0.05]], hip: [0, 1.36, -0.08], chest: [0, 2, 0.06], hands: [[-0.72, 1.5, 0.2], [0.72, 1.5, 0.2]] }),
      scooter: c => ({
        parts: [...tire(0.24, 0.12, 0.24, 0.78, STEEL), ...tire(0.24, 0.12, 0.24, -0.72, STEEL), [box(0.32, 0.12, 1.3), TIRE, 0, 0.3, -0.05], [box(0.28, 0.03, 1.1), c, 0, 0.37, -0.1], limb([0, 0.3, 0.8], [0, 1.62, 0.6], 0.05, c), limb([-0.4, 1.62, 0.6], [0.4, 1.62, 0.6], 0.045, TIRE), [ball(0.09), WHITE, 0, 1.45, 0.7], [box(0.22, 0.16, 0.05), 0xe0402f, 0, 0.42, -0.86]],
        feet: [[0.05, 0.42, 0.2], [-0.05, 0.42, -0.4]], hip: [0, 1.3, -0.25], chest: [0, 1.95, -0.08], hands: [[-0.36, 1.66, 0.58], [0.36, 1.66, 0.58]] }),
      bike: c => ({
        parts: [...[0.95, -0.85].flatMap(z => [[ring(0.42, 0.15, 14), TIRE, 0, 0.56, z, 0, PI / 2, 0], [tube(0.12, 0.12, 0.3, 8), STEEL, 0, 0.56, z, 0, 0, PI / 2], [box(0.05, 0.8, 0.06), STEEL, 0, 0.56, z], [box(0.05, 0.06, 0.8), STEEL, 0, 0.56, z]]), limb([0, 0.56, -0.85], [0, 0.62, 0], 0.07, c), limb([0, 0.62, 0], [0, 1.25, 0.6], 0.12, c), limb([0, 1.2, -0.4], [0, 1.25, 0.6], 0.07, c), limb([0, 0.62, 0], [0, 1.2, -0.4], 0.07, c), limb([0, 0.56, 0.95], [0, 1.6, 0.55], 0.06, STEEL), limb([-0.45, 1.62, 0.5], [0.45, 1.62, 0.5], 0.045, TIRE), [box(0.3, 0.14, 1), TIRE, 0, 1.3, -0.5], [ball(0.13), WHITE, 0, 1.35, 0.78], [box(0.24, 0.12, 0.06), 0xe0402f, 0, 1.2, -1.03]],
        feet: [[-0.24, 0.52, 0.2], [0.24, 0.72, -0.05]], hip: [0, 1.5, -0.42], chest: [0, 2.1, -0.24], hands: [[-0.42, 1.66, 0.46], [0.42, 1.66, 0.46]] })
    };
    // Whoever is on it. Knees bend toward the front, or out to the side when they stand across a board.
    const rider = (r, [shirt, legs, hat, face], carry) => {
      const { hip, chest, across } = r, hands = r.hands.map(h => [...h]), out = []; if (carry === 'pancakes' || carry === 'eggs') hands[1] = [0.45, 2.45, 0.35];
      r.feet.forEach((f, i) => { const d = i ? 1 : -1, h = across ? [hip[0], hip[1], -d * 0.15] : [hip[0] + d * 0.13, hip[1], hip[2]], knee = [(f[0] + h[0]) / 2 + (across ? 0.3 : 0), (f[1] + h[1]) / 2 + 0.05, (f[2] + h[2]) / 2 + (across ? -d * 0.08 : 0.24)]; out.push(limb(f, knee, 0.1, legs, 0.12), limb(knee, h, 0.12, legs, 0.15), [across ? box(0.42, 0.13, 0.2) : box(0.2, 0.13, 0.42), WHITE, f[0] + (across ? 0.06 : 0), f[1] + 0.02, f[2] + (across ? 0 : 0.06)]); });
      out.push(limb(hip, chest, 0.24, shirt, 0.3), [ball(0.29, 1, 0.7, 1), shirt, ...chest]);
      hands.forEach((h, i) => { const d = i ? 1 : -1, sh = across ? [chest[0], chest[1], chest[2] - d * 0.28] : [chest[0] + d * 0.28, chest[1], chest[2]]; out.push(limb(sh, h, 0.09, shirt), [ball(0.12, 1, 1, 1, 0), face, ...h]); });
      const y = chest[1] + 0.52, z = chest[2] + 0.04, x = chest[0]; out.push([ball(0.26), face, x, y, z], [new T.SphereGeometry(0.31, 9, 4, 0, PI * 2, 0, PI * 0.56), hat, x, y + 0.03, z - 0.02], [box(0.4, 0.05, 0.2), hat, x, y + 0.06, z + 0.3], ...[-1, 1].flatMap(d => [[ball(0.062, 1, 1, 1, 0), 0xfffaec, x + d * 0.09, y - 0.04, z + 0.22], [ball(0.034, 1, 1, 1, 0), TIRE, x + d * 0.088, y - 0.045, z + 0.265]]));
      const [cx, cy, cz] = chest;
      if (carry === 'motor') out.push([ring(0.95, 0.06, 20), WHITE, cx, cy - 0.05, cz - 0.62], [ring(0.5, 0.04, 14), WHITE, cx, cy - 0.05, cz - 0.62], [box(1.9, 0.05, 0.05), WHITE, cx, cy - 0.05, cz - 0.62], [box(0.05, 1.9, 0.05), WHITE, cx, cy - 0.05, cz - 0.62], [box(0.45, 0.5, 0.34), TIRE, cx, cy - 0.05, cz - 0.45], [box(0.4, 0.3, 0.3), 0xe8705a, cx, cy - 0.55, cz - 0.45], [box(0.16, 1.5, 0.06), 0x8a5a3c, cx, cy - 0.05, cz - 0.7, 0, 0, 0.6]);
      if (carry === 'wing') out.push([ball(0.62, 0.95, 1.25, 0.8), hat, cx - (across ? 0.75 : 0), cy - 0.1, cz - (across ? 0 : 0.8)], [box(0.5, 0.14, 0.5), TIRE, cx - (across ? 0.75 : 0), cy + 0.66, cz - (across ? 0 : 0.8)]);
      if (carry === 'surfboard') out.push([ball(0.4, 0.2, 0.85, 3.6), 0xfbf0d9, 0.62, 1.35, -0.1], [ball(0.4, 0.22, 0.22, 3.65), 0xe8705a, 0.62, 1.35, -0.1]);
      if (carry === 'pancakes') { out.push([tube(0.5, 0.36, 0.06, 14), WHITE, 0.45, 2.6, 0.35]); for (let i = 0; i < 5; i++) out.push([tube(0.38, 0.38, 0.12, 12), i % 2 ? 0xe9b468 : 0xc98544, 0.45 + (i % 2) * 0.05, 2.7 + i * 0.13, 0.35]); out.push([box(0.2, 0.1, 0.2), 0xffe27a, 0.45, 3.37, 0.35]); }
      if (carry === 'eggs') out.push([tube(0.42, 0.3, 0.34, 10), 0xb98a5c, 0.45, 2.7, 0.35], ...[[0, 0], [0.18, 0.1], [-0.18, 0.1], [0.08, -0.18], [-0.1, -0.16]].map(([a, b]) => [ball(0.13, 1, 1.25, 1), WHITE, 0.45 + a, 2.92, 0.35 + b]));
      if (carry === 'dog') out.push([box(0.62, 0.42, 0.5), 0xb98a5c, 0, 1.55, 0.98], [ball(0.24, 0.9, 1.1, 0.9), 0xc98a55, 0, 1.85, 0.98], [ball(0.23), 0xc98a55, 0, 2.2, 1.04], [ball(0.12, 1, 0.8, 1.3), WHITE, 0, 2.14, 1.26], [ball(0.05), TIRE, 0, 2.18, 1.42], ...[-1, 1].flatMap(d => [[ball(0.13, 0.5, 1.2, 0.8), 0x8a5a3c, d * 0.23, 2.2, 0.96], [ball(0.04), TIRE, d * 0.09, 2.27, 1.24]]));
      return out;
    };
    return { C, RIDES, rider, limb };
  };
  // Where the route is `s` meters along, `side` meters off it. Stays on the leg it started on.
  const spot = (o, s, side) => { const P = o.path; let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (P[m].s <= s) a = m; else b = m; } const p = P[a], q = P[b], u = clamp((s - p.s) / (q.s - p.s || 1), 0, 1), x = p.x + (q.x - p.x) * u, z = p.z + (q.z - p.z) * u, h = Math.atan2(q.x - p.x, p.z - q.z); return [x + Math.cos(h) * side, z + Math.sin(h) * side]; };
  const SIZE = 1.6;

  OBSTACLES.ride = {
    size: { h: 0, r: 0 }, dodge: false, far: 130, bake: false, touches: () => false, bump: () => {},
    build: (kit, o, at) => {
      const { C, RIDES, rider } = parts(kit), wear = WEAR[(o.look || 0) % WEAR.length], r = RIDES[o.on || 'board'](wear[2]);
      if (Math.cos(o.heading) < 0) { o.round = 3.5; o.race = false; }   // cross-country, on the way back: they stay where they are and carve
      o.floor = kit.height; o.path = kit.course.points.filter(p => (p.leg || 0) === (o.leg || 0)); o.tilt = new kit.T.Group(); o.tilt.rotation.order = 'YXZ'; o.tilt.scale.setScalar(SIZE); at.add(o.tilt);
      const mine = rider(r, wear, o.carry); if (!o.race) C.model(o.tilt, [...r.parts, ...mine]); else { C.model(o.tilt, r.parts); o.body = C.model(o.tilt, mine); }
    },
    move: (o, t) => {
      if (!o.tilt) return; const s = Cast.player(), away = s ? Math.hypot(o.home.x - s.x, o.home.z - s.z) : 0; if (t > 0.05 && away > 330) return;
      const k = o.round ? t : Cast.cue(o, t, o.secs || 4), id = o.home.z * 0.37;
      if (o.race && k >= 0 && !(o.from <= t && t - o.from < 30)) { o.from = t; o.pace = clamp(s?.speed || 10, 8, 14) * 1.02; }
      const RUN = 6.5, fell = o.race ? k - RUN : -1, slow = fell > 0 ? RUN + 0.35 * (1 - Math.exp(-fell * 3)) : k;   // when the race ends, the board stops
      const where = u => { u = Math.max(0, u); if (o.round) { const a = u * 5 / o.round + id; return [o.home.x + Math.sin(a) * o.round, o.home.z + Math.sin(a * 2) * o.round * 0.5]; } let far = (u < 1 ? u * u / 2 : u - 0.5) * (o.race ? o.pace || 10 : Math.abs(o.go || 7)); const R = o.run || 85, last = R * 0.3; if (!o.race && far > R - last) far = R - last * Math.exp((R - last - far) / last); return spot(o, o.s + (o.go < 0 ? -far : far), o.side + Math.sin(u * 1.3 + id) * 0.9 - Math.sin(id) * 0.9); };
      const D = 0.12, [x, z] = where(slow), a = where(slow - D), b = where(slow + D), still = !o.round && k <= 0, back = !o.race && o.go < 0;
      o.x = x; o.z = z; o.base = o.floor(x, z);
      const facing = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]), v = Math.hypot(b[0] - a[0], b[1] - a[1]) / (2 * D), rest = still || fell > 0 || v < 0.4, turn = rest ? 0 : Math.atan2(Math.sin(facing([x, z], b) - facing(a, [x, z])), Math.cos(facing([x, z], b) - facing(a, [x, z]))) / D;
      if (still) o.yaw = PI - o.heading + (back ? PI : 0); else if (!rest) o.yaw = facing(a, b);
      const fx = Math.sin(o.yaw), fz = Math.cos(o.yaw), rise = Math.atan2(o.floor(x + fx, z + fz) - o.floor(x - fx, z - fz), 2);
      o.tilt.rotation.set(-rise + (still ? 0 : 0.07) + (fell > 0 ? 0.3 * Math.exp(-fell) : 0), o.yaw, clamp(-turn * v * 0.09, -0.5, 0.5)); o.tilt.position.y = rest ? 0 : Math.abs(Math.sin(t * 9 + id)) * 0.06;
      if (o.body) {   // over the front, one full roll, and up on their feet
        const f = Math.max(0, fell), u = Math.min(1, f / 0.9), up = clamp((f - 1.6) / 0.5, 0, 1); const flat = u * (1 - up), HIP = 1.3, r = u * PI * 2 - flat * 1.35; o.body.rotation.x = r; o.body.position.set(0, HIP - HIP * Math.cos(r) + Math.sin(u * PI) * 0.9 - flat * 0.88 - u * up * 0.5 + (f > 2.2 ? Math.abs(Math.sin(f * 5)) * 0.15 : 0), u * 3.4 - HIP * Math.sin(r));
        if (Cast.once(o, t, 'race', k > 0.6 && k < RUN)) Comic.bubble(Jokes.line('ride race'), o.above, 2.6);
        if (Cast.once(o, t, 'fall', fell > 0 && fell < 1)) { Comic.burst('NOSEDIVE!', { x, y: o.base + 5, z }, { size: 0.9 }); globalThis.Sound?.play('tumble'); }
        if (Cast.once(o, t, 'fine', fell > 1.7 && fell < 3)) Comic.bubble(Jokes.line('ride fell'), o.above, 2.6);
      } else if (o.says && Cast.once(o, t, 'say', o.round ? Cast.cue(o, t, 4, 'near') >= 0 : k > 0.5)) Comic.bubble(Jokes.line(o.says), o.above, 2.6);
    }
  };
  // Bubbles follow the rider
  { const build = OBSTACLES.ride.build; OBSTACLES.ride.build = (kit, o, at) => { o.above = () => ({ x: o.x, y: o.base + 6, z: o.z }); build(kit, o, at); }; }

  // One generator, one outlet, everybody's ride
  OBSTACLES.rideRack = {
    size: { h: 0, r: 0 }, dodge: false, far: 150, bake: false, touches: () => false, bump: () => {},
    build: (kit, o, at) => {
      const { C, RIDES, rider, limb } = parts(kit), { box, tube, model, ball } = C, { WHITE, INK } = kit, all = [], add = (list, x, z, turn, lean = 0) => { const g = new kit.T.Group(); g.position.set(x, 0, z); g.rotation.set(0, turn, lean, 'YXZ'); g.updateMatrix(); for (const [s, c, a = 0, b = 0, d = 0, ...r] of list) { const m = new kit.T.Matrix4().makeRotationFromEuler(new kit.T.Euler(...[r[0] || 0, r[1] || 0, r[2] || 0])).setPosition(a, b, d); all.push([s.clone().applyMatrix4(m).applyMatrix4(g.matrix), c]); } };
      at.rotation.y = -o.heading + (o.side > 0 ? -PI / 2 : PI / 2);
      ['board', 'wheel', 'scooter', 'board', 'bike', 'wheel'].forEach((on, i) => { const x = (i - 2.5) * 1.35; add(RIDES[on](WEAR[i][2]).parts, x, 0, 0.12 * (i % 3 - 1), on === 'wheel' ? 0.16 : 0); all.push(limb([x, 0.7, -0.5], [x * 0.35, 0.12, -1.9], 0.045, i % 2 ? 0xe8705a : 0xf2b632), limb([x * 0.35, 0.12, -1.9], [0, 0.55, -2.3], 0.045, i % 2 ? 0xe8705a : 0xf2b632)); });
      all.push([box(1.7, 1, 1), 0xe8705a, 0, 0.65, -2.8], [box(1.8, 0.12, 1.1), INK, 0, 1.2, -2.8], [tube(0.12, 0.12, 0.6, 7), STEEL, 0.6, 1.5, -2.9], [box(0.4, 0.3, 0.1), WHITE, 0, 0.7, -2.27]);
      add(rider({ feet: [[-0.2, 0.1, 0.05], [0.2, 0.1, 0.05]], hip: [0, 0.98, -0.02], chest: [0, 1.6, 0], hands: [[-0.5, 1.1, 0.2], [0.35, 2.05, 0.35]] }, WEAR[1]), 5, -1, 0.3);
      for (const x of [-2.6, 2.6]) all.push([box(0.18, 3.7, 0.18), 0x8a5f50, x, 1.85, -3.8]); all.push([box(6.4, 1.9, 0.14), INK, 0, 3.6, -3.65]);
      const g = model(at, all); g.scale.setScalar(1.45); const paint = OBSTACLES.beanBag?.kitParts?.words; if (paint) { const w = paint(kit, ['CHARGING', 'ONE OUTLET. BE NICE.'], 6, 1.6); w.position.set(0, 3.6, -3.5); g.add(w); }
      o.floor = kit.height;
    },
    move: (o, t) => { if (Cast.once(o, t, 'say', Cast.cue(o, t, 3.6) >= 0)) Comic.bubble(Jokes.line('ride rack'), { x: o.x, y: o.base + 9, z: o.z }, 2.6); }
  };

  for (const [who, list] of Object.entries({
    'ride board': ['It\'s basically flying. Lower.', 'Too windy to fly. Never too windy for this.', 'I only fall off when people watch', 'Forward is lean. Stop is also lean.', 'My knees file complaints', 'One wheel. How hard can it be?'],
    'ride wheel': ['No handlebars! No plan!', 'You get used to the staring', 'It\'s a unicycle, but with opinions', 'I sold a motor to buy this', 'Look, no anything!', 'Took me two weeks and one fence'],
    'ride scooter': ['Fifteen miles an hour! Feels like sixty!', 'It folds! So did I!', 'Coming through! Slowly!', 'The hill won. We\'re walking home.'],
    'ride bike': ['I\'m still pedaling. Technically.', 'It\'s exercise if nobody asks', 'Forty miles of range! Thirty-nine from the car!', 'These tires float! Don\'t ask how I know.'],
    'ride motor': ['Best launch cart I ever bought!', 'If I hit the throttle, is it cheating?', 'Fifty pounds of motor, one wheel, no regrets', 'Hybrid! Gas AND electric!'],
    'ride pancakes': ['Pancake delivery! Don\'t brake!', 'Order for the guy in the sky!', 'Syrup makes it aerodynamic'],
    'ride dog': ['He picks the route', 'He\'s the one with the license', 'Hold on, buddy! He means me.'],
    'ride eggs': ['Two dozen left the barn. Don\'t count now.', 'Smooth road! Smooth road!', 'Farm to table. Mostly road.'],
    'ride race': ['Race you to the stage!', 'I can beat a lawn chair with a fan!', 'Full charge! Let\'s GO!', 'Bet you a pancake!'],
    'ride fell': ['I\'m good! I MEANT that!', 'It does that to say hi', 'Pads! Always wear pads!', 'Did anybody film it? No? Great.', 'The board\'s fine. I checked it first.'],
    'ride rack': ['Whose is the purple one? It\'s been full since Tuesday.', 'Who unplugged the coffee?!', 'Two percent. I\'ll wait.', 'I just need five minutes. Or four hours.', 'Is anyone NOT charging something?']
  })) Jokes.lines(who, list);
}
