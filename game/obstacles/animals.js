// Animals. All of them think they own the place.

// Lies in wait, then snaps at your feet as you skim past. With leap: true it jumps right up to your height instead.
OBSTACLES.gator = {
  size: { h: 2.1, r: 2.8 }, far: 330, bake: false, bang: 'CHOMP!',
  build: (kit, o, at) => {
    const { ball, box, cone, model, eyes } = Cast(kit), GREEN = 0x6c9a4e, DARK = 0x4f7d47, BELLY = 0xdcd79c, PALE = kit.WHITE; at.rotation.y = -o.heading + (o.leap ? 0 : -Math.sign(o.side || 1) * 0.5); at.scale.setScalar(o.leap ? 1.6 : 1.4);
    const body = o.body = new kit.T.Group(); at.add(body);
    const skin = (x, y, z, c) => c.set(y < -0.12 ? BELLY : Math.sin(z * 5) > 0.5 ? DARK : GREEN);
    model(body, [[ball(0.95, 1, 0.62, 2, 2), skin, 0, 0.1, -0.9], ...[0, 1, 2, 3].map(i => [ball(0.55 - i * 0.12, 1, 0.8, 1.7), skin, Math.sin(i) * 0.15, 0.05, -2.9 - i * 0.75]), ...[0, 1, 2, 3, 4, 5, 6].map(i => [cone(0.17, 0.36, 4), DARK, 0, 0.72 - Math.abs(i - 1.5) * 0.07, 0.3 - i * 0.62]),
      ...[-1, 1].flatMap(d => [[ball(0.3, 1, 0.6, 1.5), GREEN, d * 0.95, -0.2, 0.1], [ball(0.3, 1, 0.6, 1.5), GREEN, d * 0.95, -0.2, -1.9]]),
      [box(0.92, 0.2, 2), BELLY, 0, -0.08, 1.75], ...[-1, 1].flatMap(d => [0, 1, 2, 3].map(i => [cone(0.075, 0.24, 4), PALE, d * 0.4, 0.12, 1.1 + i * 0.45]))]);
    // The top jaw opens at the hinge. The eyes ride on it, half shut.
    o.jaw = model(body, [[box(0.96, 0.28, 2.05), GREEN, 0, 0.14, 1], [ball(0.3), DARK, 0, 0.3, 2], [ball(0.62, 1, 0.7, 1), GREEN, 0, 0.25, 0.1], ...eyes(0.34, 0.62, 0.3, 0.27, GREEN, 0.5), ...[-1, 1].flatMap(d => [0, 1, 2, 3].map(i => [cone(0.08, 0.26, 4), PALE, d * 0.4, -0.08, 0.5 + i * 0.45, Math.PI])),
      ...(o.leap ? [[kit.T ? new kit.T.CylinderGeometry(0.34, 0.4, 0.3, 10) : 0, PALE, 0, 0.78, -0.25], [new kit.T.CylinderGeometry(0.46, 0.46, 0.07, 10), 0x3a6f9b, 0, 0.66, -0.25]] : [])], 0, 0.12, 0.78);
  },
  move: (o, t) => {
    const near = Cast.cue(o, t, o.leap ? 2.3 : 1.7), bob = Math.sin(t * 1.6 + o.home.z) * 0.08; let open = 0.06, up = -0.12 + bob, nose = 0;
    if (near >= 0 && o.leap) {   // out of the water, up past the player, and back in
      const k = near / 2.9; if (k < 1) { up = -2 + Math.sin(k * Math.PI) * (o.leap + 1); nose = Math.cos(k * Math.PI) * 1.35; open = 0.25 + 0.5 * Math.abs(Math.sin(near * 6)); } else { up = -0.5; }
      if (Cast.once(o, t, 'out', true)) { Cast.splash(o.x, o.z, 45, 8); News.tell('gator'); } if (Cast.once(o, t, 'word', near > 1.5)) { Comic.burst('SNAP!', Cast.top(o, 3), { size: 1.1 }); News.tell('gator', { snap: true }); } if (Cast.once(o, t, 'back', k > 0.93)) { Cast.splash(o.x, o.z, 60, 7); News.tell('splash'); }
      o.h = 4.5;
    } else if (near >= 0 && near < 2.6) { const k = Math.sin(near / 2.6 * Math.PI); up += k * 0.75; nose = k * 0.45; open = 0.1 + 0.75 * Math.abs(Math.sin(near * 5)); if (Cast.once(o, t, 'bite', near > 1.3)) { Comic.burst('SNAP!', Cast.top(o, 0.9), { size: 0.8 }); Cast.splash(o.x, o.z, 16, 4); News.tell('gator', { snap: true }); } }
    else if (Cast.once(o, t, 'say', near > 2.7)) Comic.bubble(Jokes.line('gator'), Cast.top(o, 0.3));
    o.base = o.home.base + up; if (o.body) { o.body.rotation.x = -nose; o.jaw.rotation.x = -open; }
  },
  // Got you: shaken like a chew toy
  held: (o, t) => ({ x: o.x + Math.sin(t * 13) * 0.5, y: o.home.base + (o.leap ? Math.max(0.6, 7 - t * 7) : 1) + Math.abs(Math.sin(t * 6.5)) * 0.5, z: o.z + 1.6, rx: -1.3, ry: Math.sin(t * 13) * 0.9, rz: Math.sin(t * 13) * 0.4 })
};
Jokes.crashes('gator', [
  ['Chomp', 'You were advertised as a flying snack. The diamonds go around the alligators.'],
  ['Two and a half stars', '"Chewy, tastes of fuel." The diamonds go around the alligators.'],
  ['Later, gator', 'It was now, actually. The diamonds go around the alligators.']
]);
Jokes.lines('gator', ['Come back! Hug?', 'Smelled like snacks', 'Nice shoes. Were.', 'I\'ll wait', 'So close', 'Rude']);

// Stands on something it has no business standing on, and watches you go by
OBSTACLES.deer = {
  size: { h: 3.4, r: 1.4 }, far: 330, bake: false, bang: 'OH DEER!',
  build: (kit, o, at) => {
    const { ball, box, tube, model, eyes, cone } = Cast(kit), FUR = 0xb97a4a, PALE = 0xf0dcba, HORN = 0xe4cf9f, INK = kit.INK, k = o.size || 1.5; at.rotation.y = -o.heading; const lift = o.perch || 0;
    if (lift) { const tall = lift / (o.r * 0.9), g = kit.lump(o.r * 1.05, 1, 0.2, tall); kit.bake(at.add(new kit.T.Mesh(kit.join([[g, (x, y, z, c) => c.set(y < 1 ? kit.L.land[4] : kit.L.land[5]), 0, 0, 0]]), kit.mat(0xffffff)))); }
    const all = new kit.T.Group(); all.position.y = lift ? lift * 0.98 : 0; all.scale.setScalar(k); all.rotation.y = (o.home.x * 7 % 2 - 1) * 0.6; at.add(all); o.turn = all.rotation.y;
    model(all, [[ball(0.42, 0.85, 0.95, 1.7, 2), (x, y, z, c) => c.set(y < -0.2 ? PALE : Math.sin(x * 19) * Math.sin(z * 17 + y * 9) > 0.62 ? PALE : FUR), 0, 1.15, 0], [ball(0.14), PALE, 0, 1.4, -0.72], [tube(0.15, 0.24, 0.75), FUR, 0, 1.62, 0.62, 0.5], ...[-1, 1].flatMap(d => [0.42, -0.42].flatMap(z => [[tube(0.09, 0.06, 0.85, 5), FUR, d * 0.2, 0.5, z], [box(0.13, 0.12, 0.16), INK, d * 0.2, 0.06, z + 0.02]]))]);
    o.head = model(all, [[ball(0.25, 0.85, 0.9, 1.1), FUR, 0, 0.1, 0], [ball(0.16, 0.85, 0.75, 1.5), PALE, 0, 0, 0.27], [ball(0.07), INK, 0, 0.05, 0.5], ...[-1, 1].flatMap(d => [[ball(0.13, 1.8, 0.6, 0.5), FUR, d * 0.34, 0.2, -0.05, 0, 0, d * 0.35], [tube(0.03, 0.045, 0.65, 5), HORN, d * 0.24, 0.55, -0.06, 0, 0, -d * 0.45], [tube(0.025, 0.035, 0.4, 5), HORN, d * 0.27, 0.86, -0.06, 0, 0, d * 0.35], [tube(0.02, 0.035, 0.34, 5), HORN, d * 0.42, 0.68, -0.02, 0.2, 0, -d * 1.1]]),
      ...(o.shades ? [[box(0.24, 0.13, 0.05), INK, -0.13, 0.15, 0.24], [box(0.24, 0.13, 0.05), INK, 0.13, 0.15, 0.24], [box(0.5, 0.04, 0.05), INK, 0, 0.2, 0.24]] : eyes(0.13, 0.14, 0.17, 0.085, FUR, 0.55))], 0, 2.02, 0.85);
  },
  move: (o, t) => {
    if (!o.head) return; const d = Cast.ahead(o), near = Math.abs(d) < 110; o.head.rotation.y = near ? Cast.look(o) - o.turn : Math.sin(t * 0.4 + o.home.x) * 0.7; o.head.rotation.x = near ? 0 : Math.max(0, Math.sin(t * 0.5 + o.home.z)) * 0.7;
    if (o.talks !== false && Cast.once(o, t, 'say', d > 0 && d < 34)) { Comic.bubble(Jokes.line('deer'), Cast.top(o, 1.4)); News.tell('deer'); }
  }
};
Jokes.crashes('deer', [
  ['Oh deer', 'It was standing still. Follow the diamonds around it.'],
  ['Caught in the headlight', 'You were the headlight. Follow the diamonds around it.'],
  ['The deer is unhurt', 'And telling everyone. Follow the diamonds around it.']
]);
Jokes.lines('deer', ['Weird goose', 'You\'re loud', 'I climbed up here for quiet', 'Do you even graze?', 'Your fly is open', 'Nice leafblower']);

// A flock in formation. Fly into it and you're the new lead goose: they follow you for a while, for points.
OBSTACLES.geese = {
  size: { h: 3, r: 5 }, line: 0, far: 330, bake: false, dodge: false,
  build: (kit, o, at) => {
    const { ball, cone, model } = Cast(kit), GREY = 0x9a8f86, NECK = kit.INK, PALE = kit.WHITE, spots = [[-3.4, 0, 1.5], [3.4, 0.2, 1.5], [-6.4, 0.4, 4.2], [6.4, -0.1, 4.4], [9.2, 0.3, 7]]; at.rotation.y = -o.heading; at.scale.setScalar(1.4); o.all = new kit.T.Group(); at.add(o.all);
    model(o.all, spots.flatMap(([x, y, z]) => [[ball(0.42, 0.8, 0.75, 1.6), (a, b, c, k) => k.set(b < -0.08 ? PALE : GREY), x, y, z], [new kit.T.CylinderGeometry(0.09, 0.14, 0.9, 6), NECK, x, y + 0.2, z - 0.9, -1.15], [ball(0.17, 0.9, 0.9, 1.2), (a, b, c, k) => k.set(b < 0 ? PALE : NECK), x, y + 0.42, z - 1.35], [cone(0.08, 0.3, 5), 0xf2923a, x, y + 0.38, z - 1.65, -Math.PI / 2], [ball(0.05), PALE, x - 0.12, y + 0.48, z - 1.42], [ball(0.05), PALE, x + 0.12, y + 0.48, z - 1.42], [cone(0.2, 0.4, 5), PALE, x, y + 0.05, z + 0.75, 1.6]]));
    const wing = (x, y, z, d) => [new kit.T.ConeGeometry(0.42, 1.7, 4).scale(1, 1, 0.22).rotateX(Math.PI / 2).rotateY(d * Math.PI / 2), (a, b, c, k) => k.set(Math.abs(a) > 0.45 ? NECK : GREY), x + d * (0.16 + 0.85), y + 0.1, z];
    // All ten wings are one shape, to keep it to two draws. flap(angle) turns each one about its own shoulder, just inside the body
    const shape = model(o.all, spots.flatMap(([x, y, z]) => [wing(x, y, z, -1), wing(x, y, z, 1)])).children[0].geometry, at3 = shape.attributes.position, rest = at3.array.slice(), each = at3.count / spots.length / 2;
    o.flap = angle => { const c = Math.cos(angle), n = Math.sin(angle); for (let i = 0; i < at3.count; i++) { const w = Math.floor(i / each), [x, y] = spots[w >> 1], d = w % 2 ? 1 : -1, hx = x + d * 0.16, hy = y + 0.1, out = (rest[i * 3] - hx) * d, up = rest[i * 3 + 1] - hy; at3.setXY(i, hx + d * (out * c - up * n), hy + out * n + up * c); } at3.needsUpdate = true; };
  },
  bump: (o, { s, add, say }) => { if (o.with) return; o.with = s.time; add(50); say('Lead goose! +50', 1.6); Comic.burst('HONK!', () => ({ x: o.x + 3, y: o.base + 3, z: o.z })); News.tell('honk', { many: true }); s.bankRate += (o.side > 0 ? -1 : 1) * 0.35; },
  // Only counts near the middle of the flock, at its height
  touches: (o, me) => !o.with && Math.abs(me.y - o.base) < 4 && Math.hypot(me.x - o.x, me.z - o.z) < 6.5,
  move: (o, t) => {
    const s = Cast.player(); if (!o.flap || !s) return; if (t < o.with || t < 0.05) o.with = 0;
    o.flap(Math.sin(t * 9) * 0.5 + 0.12); o.all.position.y = -Math.sin(t * 9) * 0.12;
    if (o.with) {   // tuck in behind the player's shoulders, then peel off
      const k = t - o.with, off = k > 9 ? (k - 9) * 5 : 0, pull = Math.min(1, 0.02 + k * 0.03), x = s.x - Math.sin(s.heading) * 1, z = s.z + Math.cos(s.heading) * 1; o.x += (x + off - o.x) * pull; o.z += (z - o.z) * Math.min(1, pull * 2); o.base += (s.y + 0.4 + off * 0.8 - o.base) * pull; o.all.rotation.y = -(s.heading - o.heading);
      if (Cast.once(o, t, 'thanks', k > 2.2)) { Comic.bubble(Jokes.line('geese'), () => ({ x: o.x + 4, y: o.base + 1.4, z: o.z })); News.tell('honk'); }
    } else { o.x = o.home.x + Math.sin(t * 0.5) * 1.5; o.base = o.home.base + Math.sin(t * 0.8) * 0.4; o.all.rotation.y = 0; if (Cast.once(o, t, 'hey', Cast.cue(o, t, 3) >= 0)) News.tell('honk'); }
  }
};
Jokes.lines('geese', ['That one looks like they know the way', 'You\'re doing great, boss', 'Left! No, my left!', 'Is this south?', 'Big wing. Respect.']);

// Birds lined up on a wire. They leave when you arrive, unimpressed.
OBSTACLES.sparrows = {
  size: { h: 1, r: 1 }, far: 330, bake: false, dodge: false, touches: () => false,
  build: (kit, o, at) => {
    const { ball, cone, model } = Cast(kit), tint = [0x3a6f9b, 0xd9573f, 0xf2b632, 0x5f7fa8]; at.rotation.y = -o.heading; o.birds = [0, 1].map(k => model(at, [-9, -7.6, -6.6, -3, 2.5, 4, 5.2, 9.5].filter((_, i) => i % 2 === k).flatMap((x, i) => { const c = tint[(i + k) % 4]; return [[ball(0.42, 0.9, 1.1, 1), c, x, 0.42, 0], [ball(0.28, 1, 0.9, 0.7), kit.WHITE, x, 0.32, 0.2], [cone(0.09, 0.26, 4), 0xf2923a, x, 0.6, 0.48, Math.PI / 2], ...Cast(kit).eyes(0.15, 0.68, 0.3, 0.1, c, 0.6).map(([g, col, a, ...r]) => [g, col, a + x, ...r])]; })));
  },
  move: (o, t) => {
    if (!o.birds) return; const k = Cast.cue(o, t, 1.9); if (Cast.once(o, t, 'go', k >= 0)) { Comic.burst('EEP!', Cast.top(o, 1), { size: 0.8 }); News.tell('tweet'); }
    o.birds.forEach((b, i) => { const up = Math.max(0, k - i * 0.15); b.position.set((i ? 1 : -1) * up * 9, up * up * 5 + up * 3 + (k < 0 ? Math.max(0, Math.sin(t * 7 + i * 2)) * 0.12 : 0), -up * 6); b.visible = up < 4; b.rotation.y = k < 0 ? Math.sin(t + i) * 0.03 : 0; });
  }
};
