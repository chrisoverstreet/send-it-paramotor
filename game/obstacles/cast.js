// Building blocks for animals, people and vehicles, for any level's obstacles.
globalThis.Cast = kit => {
  const { T, join, INK } = kit, skin = kit.mat(0xffffff, { vertexColors: true }), PI = Math.PI;
  const C = {
    // Shapes. ball(0.5, 1, 0.6, 2) is half a meter, squashed flat and stretched long.
    ball: (r, sx = 1, sy = 1, sz = 1, fine = 1) => new T.IcosahedronGeometry(r, fine).scale(sx, sy, sz), box: (x, y, z) => new T.BoxGeometry(x, y, z),
    tube: (a, b, h, n = 7) => new T.CylinderGeometry(a, b, h, n), cone: (r, h, n = 6) => new T.ConeGeometry(r, h, n), ring: (r, t, n = 18) => new T.TorusGeometry(r, t, 7, n),
    // One inked model out of parts [shape, color, x, y, z, rx, ry, rz]. Give each part that moves its own.
    model: (parent, parts, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.order = 'YXZ'; g.add(new T.Mesh(join(parts), skin)); kit.bake(g); parent.add(g); return g; },
    // A pair of eyes facing +z. lid: 0 wide awake, 0.5 smug, 0.8 nearly asleep.
    eyes: (x, y, z, r, cover, lid = 0.5) => [-1, 1].flatMap(d => [[C.ball(r), 0xfffaec, d * x, y, z], [C.ball(r * 0.52), INK, d * x * 0.96, y - r * 0.12, z + r * 0.66], ...(lid ? [[new T.SphereGeometry(r * 1.12, 8, 5, 0, PI * 2, 0, PI * (0.18 + lid * 0.36)), cover, d * x, y, z, 0.25]] : [])]),
    // Someone sitting down, facing +z. Hands go wherever: hands: [[x, y, z], [x, y, z]]
    person: ({ shirt = 0x3a9bb0, legs = 0x3f5f8f, face = 0xe0a878, hat = 0xf2b632, hands = [[-0.5, 0.75, 0.35], [0.5, 0.75, 0.35]], x = 0, y = 0, z = 0 } = {}) => [
      [C.ball(0.32, 1, 1.25, 0.8), shirt, 0, 0.5, 0], [C.ball(0.25), face, 0, 1.12, 0], [new T.SphereGeometry(0.28, 9, 5, 0, PI * 2, 0, PI / 2), hat, 0, 1.15, 0], [C.box(0.36, 0.05, 0.3), hat, 0, 1.17, 0.26],
      ...C.eyes(0.09, 1.1, 0.2, 0.055, face, 0), ...hands.flatMap(([hx, hy, hz], i) => { const sx = i ? 0.28 : -0.28, d = new T.Vector3(hx - sx, hy - 0.7, hz), g = C.tube(0.08, 0.09, d.length(), 6); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())); return [[g, shirt, sx + d.x / 2, 0.7 + d.y / 2, d.z / 2], [C.ball(0.1), face, hx, hy, hz]]; }),
      ...[-0.14, 0.14].flatMap(dx => [[C.box(0.2, 0.2, 0.6), legs, dx, 0.12, 0.28], [C.box(0.2, 0.5, 0.2), legs, dx, -0.1, 0.55]])
    ].map(([g, c, a = 0, b = 0, d = 0, ...r]) => [g, c, a + x, b + y, d + z, ...r])
  };
  return C;
};
// Timing for obstacles that react to the player. They keep to the flight's own clock, so pausing and restarting just work.
Object.assign(Cast, {
  player: () => globalThis.sendIt?.state,
  // Meters until the player draws level with it
  ahead: o => { const s = Cast.player(); return s ? (o.home.x - s.x) * Math.sin(o.heading) - (o.home.z - s.z) * Math.cos(o.heading) : 1e9; },
  // Seconds since the player came within `secs` of it, or -1 before that. The same on every run, whatever the wing.
  cue: (o, time, secs, name = 'cue') => { const s = Cast.player(); if (time < o[name]) o[name] = undefined; if (o[name] === undefined) { const d = Cast.ahead(o); if (time > 0.1 && s && d > 0 && d < secs * Math.max(8, s.speed)) o[name] = time; else return -1; } return time - o[name]; },
  // True once per flight, the first time `when` holds
  once: (o, time, name, when) => { if (time < o['did' + name]) o['did' + name] = undefined; if (when && o['did' + name] === undefined) { o['did' + name] = time; return true; } return false; },
  // Which way to turn to look at the player, for a head on something that already faces them
  look: o => { const s = Cast.player(); return s ? Math.max(-1.3, Math.min(1.3, Math.atan2(s.x - o.x, s.z - o.z) + o.heading)) : 0; },
  top: (o, up = 0.6) => () => ({ x: o.x, y: o.base + o.h + up, z: o.z }),
  splash: (x, z, n, up) => globalThis.sendIt?.world?.splash(x, z, n, up)
});
