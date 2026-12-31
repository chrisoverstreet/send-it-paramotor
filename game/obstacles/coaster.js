// The rollercoaster at Grays Dominion: a full circuit beside the route, with a loop standing right across it. Fly through the
// loop for points while the train goes round it. Works on any level and from either end:
// { type: 'loopCoaster', z: -1410, sign: 'Grays Dominion' }
// It stands across the route on its own ground, and needs the route 9 to 13 m up, 88 m of room to the left (water is fine) and 56 m to the right, and
// nothing else solid within 20 m. The layout below is in meters: x to the right, y above the ground, z toward the player.
{
  const PI = Math.PI, R = 14, MID = R + 1.4, SPLIT = 1.7, YARD = 17;   // the loop's radius, the height of its middle, half the gap where its two ends pass, and how far in front the station runs
  const CLEAN = 100, SCRAPED = 50, TRACK = 0xe0523f, CREAM = 0xfbf0d9, TEAL = 0x3f9aa5, GOLD = 0xf2b632;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const across = (o, p) => (p.x - o.home.x) * Math.cos(o.heading) + (p.z - o.home.z) * Math.sin(o.heading);
  const play = name => globalThis.Sound?.play(name);

  // The whole circuit as evenly spaced spots, each with a direction and which way is up for a rider. `crest` is the top of
  // the lift hill and `peak` the top of the loop, both as distances along the track.
  let made; const circuit = T => made ||= (() => {
    const V = (x, y, z) => new T.Vector3(x, y, z), bend = list => new T.CatmullRomCurve3(list, false, 'centripetal'), raw = [];
    const out = bend([V(R * 0.02, 1.4, -SPLIT), V(14, 1.5, -SPLIT), V(24, 2.6, -SPLIT), V(33, 9.5, -SPLIT), V(41, 15, -SPLIT + 0.4), V(48, 15.4, 1), V(53, 13, YARD / 2), V(48, 9.6, YARD - 1), V(38, 5, YARD), V(28, 2.1, YARD), V(16, 1.6, YARD), V(0, 1.6, YARD), V(-20, 1.6, YARD), V(-28, 2.6, YARD), V(-50, 17.5, YARD), V(-70, 31.5, YARD), V(-77, 33.6, YARD - 1)]);
    const down = bend([V(-77, 33.6, YARD - 1), V(-85, 33.8, YARD * 0.55), V(-79, 33.2, SPLIT + 1), V(-70, 28.5, SPLIT), V(-54, 13.5, SPLIT), V(-40, 4, SPLIT), V(-28, 1.6, SPLIT), V(-14, 1.4, SPLIT), V(-R * 0.02, 1.4, SPLIT)]);
    // Through the loop first, so the count starts at the bottom of it
    for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI; raw.push([V(Math.sin(a) * R, MID - Math.cos(a) * R, SPLIT * Math.cos(a / 2)), V(-Math.sin(a), Math.cos(a), 0)]); }
    for (const [curve, n] of [[out, 84], [down, 46]]) curve.getSpacedPoints(n).slice(0, -1).forEach(p => raw.push([p, V(0, 1, 0)]));
    const N = raw.length, spots = raw.map(([p, up], i) => { const dir = raw[(i + 1) % N][0].clone().sub(raw[(i + N - 1) % N][0]).normalize(), side = dir.clone().cross(up).normalize(); return { p, dir, side, up: side.clone().cross(dir).normalize(), loop: i < 48 }; });
    let run = 0; spots.forEach((q, i) => { q.s = run; run += q.p.distanceTo(spots[(i + 1) % N].p); });
    const crest = spots.reduce((a, b) => b.p.y > a.p.y && b.p.x < -60 ? b : a).s, peak = spots[24].s;
    const at = s => { s = (s % run + run) % run; let i = 0, j = N; while (j - i > 1) { const m = i + j >> 1; if (spots[m].s <= s) i = m; else j = m; } const a = spots[i], b = spots[(i + 1) % N], k = (s - a.s) / ((i + 1 < N ? b.s : run) - a.s), blend = n => a[n].clone().lerp(b[n], k); return { p: blend('p'), dir: blend('dir').normalize(), side: blend('side').normalize(), up: blend('up').normalize() }; };
    return { spots, run, crest, peak, at };
  })();

  OBSTACLES.loopCoaster = {
    size: { h: 2 * R + 2, r: 0 }, far: 620, bake: false, dodge: false, roomy: true, bang: 'CLANG!',
    build: (kit, o, at) => {
      const { T, INK } = kit, { box, tube, ball, cone, model } = Cast(kit), C = circuit(T), N = C.spots.length; at.rotation.y = -o.heading;
      const land = (x, z) => kit.height(o.x + Math.cos(o.heading) * x - Math.sin(o.heading) * z, o.z + Math.sin(o.heading) * x + Math.cos(o.heading) * z) - o.base;
      const beam = (a, b, r, color, n = 5) => { const d = new T.Vector3().subVectors(b, a), g = new T.CylinderGeometry(r, r, d.length(), n, 1, true); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); return [g, color, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2]; }, V = (x, y, z) => new T.Vector3(x, y, z);
      // A pipe that follows the whole track: `side` and `up` meters off its middle
      const pipe = (side, up, r) => {
        const p = [], index = [], c = new T.Vector3(); for (const q of C.spots) for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; c.copy(q.p).addScaledVector(q.side, side + Math.cos(a) * r).addScaledVector(q.up, up + Math.sin(a) * r); p.push(c.x, c.y, c.z); }
        for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4, j = (i + 1) % N * 4, d = j + k, e = j + (k + 1) % 4; index.push(a, b, d, b, e, d); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
      };
      const parts = [[pipe(-0.75, 0, 0.2), TRACK], [pipe(0.75, 0, 0.2), TRACK], [pipe(0, -0.65, 0.34), TRACK]];
      C.spots.forEach((q, i) => { if (i % 2) return; const g = new T.BoxGeometry(1.7, 0.16, 0.3); g.applyMatrix4(new T.Matrix4().makeBasis(q.side, q.up, q.dir.clone().negate())); parts.push([g, CREAM, q.p.x - q.up.x * 0.25, q.p.y - q.up.y * 0.25, q.p.z - q.up.z * 0.25]); });
      // Legs under everything but the loop, which stands in a frame of its own
      let last = -9; for (const q of C.spots) { if (q.loop || q.s - last < 10.5 || q.p.y < 1.55 && Math.abs(q.p.x) < 30 && q.p.z < 3) continue; last = q.s; const { x, y, z } = q.p, tall = y - land(x, z); if (tall < 0.5) continue; const w = tall > 9 ? tall * 0.13 : 0, foot = d => V(x + q.side.x * d, land(x + q.side.x * d, z + q.side.z * d) - 0.4, z + q.side.z * d), top = V(x, y - 0.7, z); if (w) { parts.push(beam(top, foot(w), 0.24, CREAM), beam(top, foot(-w), 0.24, CREAM)); const h = d => top.clone().lerp(foot(d), 0.55); parts.push(beam(h(w), h(-w), 0.16, CREAM)); } else parts.push(beam(top, foot(0), 0.26, CREAM)); }
      for (const d of [-1, 1]) { const x = d * (R + 6.5), feet = [3.6, -3.6].map(z => V(x + d * 1.5, land(x, z) - 0.4, z)), top = V(x - d * 0.6, MID + 9.5, 0); for (const f of feet) parts.push(beam(top, f, 0.36, CREAM, 6)); for (const h of [0.35, 0.68]) parts.push(beam(top.clone().lerp(feet[0], 1 - h), top.clone().lerp(feet[1], 1 - h), 0.2, CREAM)); for (const a of [-0.55, 0, 0.62]) { const g = V(d * Math.cos(a) * (R + 0.75), MID + Math.sin(a) * (R + 0.75), 0); parts.push(beam(g, V(x - d * 0.6 + d * (MID + 9.5 - g.y) * 0.05, g.y + 0.8, 0), 0.22, CREAM)); } }
      // The station, the queue, and stalls with striped roofs
      const y0 = land(-10, YARD), stripe = (a, b) => (x, y, z, c) => c.set(Math.floor(x / 1.1 + 50) % 2 ? a : b);
      for (const [x, z, w, a] of [[27, 24, 5, TEAL], [36, 27, 4.4, GOLD], [-11, 27, 5, TRACK]]) { const y = land(x, z); parts.push([box(w, 2.6, 3.4), CREAM, x, y + 1.3, z], [box(w * 0.7, 1, 0.1), INK, x, y + 1.7, z + 1.72], [new T.BoxGeometry(w + 1, 0.3, 4.6, 6), stripe(a, CREAM), x, y + 3, z + 0.3, 0.14], [ball(0.24), GOLD, x, y + 3.6, z]); }
      for (const [x, z, c] of [[24, 28, TEAL], [31, 30, TRACK], [33, 29, GOLD], [-6, 29, GOLD], [-15.5, 29, TEAL], [-14, 31, CREAM]]) { const y = land(x, z); parts.push([box(0.7, 1.2, 0.5), c, x, y + 1.35, z], [box(0.6, 0.8, 0.4), INK, x, y + 0.4, z], [ball(0.38), 0xe0a878, x, y + 2.3, z]); }
      const flag = (x, y, z, c) => parts.push([tube(0.07, 0.07, 3), INK, x, y + 1.5, z], [box(1.7, 0.9, 0.06), c, x + 0.9, y + 2.5, z]); flag(-79, 34.2, YARD - 2, GOLD); flag(43, 16, -SPLIT, TEAL); flag(27, y0 + 3.2, 24, TRACK);

      // The name of the place, over the way in. Letters first, so it reads from the barn
      const board = (rows, w, h, x, y, z, turn, size = 0.72, ground = true) => {
        const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const p = c.getContext('2d'), H = c.height; p.fillStyle = '#e0523f'; p.fillRect(0, 0, 1024, H); p.fillStyle = '#fbf0d9'; p.fillRect(26, 26, 972, H - 52); p.fillStyle = '#23264a'; p.textAlign = 'center'; p.textBaseline = 'middle'; const px = Math.round((H - 60) / rows.length * size); p.font = `${px}px "Bowlby One", Impact, sans-serif`; rows.forEach((r, i) => p.fillText(r, 512, 30 + (H - 60) * (i + 0.54) / rows.length, 920));
        const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; const q = new T.Mesh(new T.PlaneGeometry(w, h), kit.toon({ map, dots: 0, shade: 0.4 })), c1 = Math.cos(turn), s1 = Math.sin(turn), long = y - h / 2 - land(x, z) + 1; q.position.set(x, y, z); q.rotation.y = turn; at.add(q); if (!ground) { const back = q.clone(); back.position.z -= 0.75; back.rotation.y = Math.PI; at.add(back); }   // cross-country flights come back this way
        const put = (g, color, a, b, d) => parts.push([g, color, x + a * c1 + d * s1, y + b, z - a * s1 + d * c1, 0, turn, 0]); put(box(w + 0.7, h + 0.7, 0.3), INK, 0, 0, -0.2); if (ground) for (const k of [-0.36, 0.36]) put(tube(0.3, 0.36, long, 6), CREAM, k * w, -h / 2 - long / 2 + 0.5, -0.45);
      };
      if (o.sign !== false) board([o.sign || 'Grays Dominion'], 25, 5, 0, 2 * R + 6.2, 0.6, 0, 0.72, false);
      if (o.sign !== false) board([o.sign || 'Grays Dominion'], 17, 3.7, 21, land(21, 38) + 6, 38, -0.2);   // and once more by the road, clear of the wing and the messages
      board(['YOU MUST BE THIS', 'UNWISE TO RIDE'], 8, 3.4, -21, land(-21, 34) + 4.2, 34, 0.3, 0.66);
      for (const d of [-1, 1]) parts.push(beam(V(d * 8, 2 * R + 6, 0), V(d * 7, MID + R * 0.88, 0), 0.26, CREAM));
      model(at, parts);

      // Four cars. Everyone's hands are up
      const rider = (x, z, shirt, face) => [[box(0.62, 0.8, 0.45), shirt, x, 1.35, z], [ball(0.34, 1, 1.05, 1, 0), face, x, 2.05, z], [box(0.7, 0.16, 0.6), shirt, x, 2.35, z], [box(0.16, 1, 0.16), face, x - 0.38, 2.2, z + 0.1, 0.2, 0, 0.2], [box(0.16, 1, 0.16), face, x + 0.38, 2.2, z + 0.1, 0.2, 0, -0.2]], WEAR = [0xf0508a, 0x7b57a8, 0x5f9fd8, GOLD, 0xe8705a, 0x4f8f5c, CREAM, 0x3d4a6a], FACE = [0xe0a878, 0x8a5a3c, 0xf0c8a0, 0xb9805a];
      o.cars = [0, 1, 2, 3].map(i => { const g = model(at, [[box(2, 0.75, 3.2), TEAL, 0, 0.55, 0], [box(2.1, 0.2, 3.3), GOLD, 0, 0.98, 0], [box(1.7, 0.6, 0.2), INK, 0, 1.3, -1.3], ...(i ? [] : [[cone(1.05, 1.7, 6), GOLD, 0, 0.6, 2.3, PI / 2], [ball(0.26), CREAM, -0.5, 0.95, 2.1], [ball(0.26), CREAM, 0.5, 0.95, 2.1]]), ...rider(-0.5, -0.4, WEAR[i * 2], FACE[i]), ...rider(0.5, -0.4, WEAR[i * 2 + 1], FACE[(i + 2) % 4])]); g.rotation.order = 'XYZ'; g.children.forEach(m => { m.castShadow = false; }); return g; });
      o.turn = new T.Matrix4(); o.flight = undefined;
    },
    // The train keeps to how far away the player is, not to the clock: over the crest at 66 m, and climbing the side of
    // the loop just as they fly through it, whatever the wing
    move: (o, t) => {
      if (!o.cars) return; const C = made, PASS = C.peak * 0.72, d = Cast.ahead(o), lift = C.crest - 9 - C.run, k = (66 - d) / 66;
      const s = d > 900 ? lift - 20 + Math.sin(t * 0.4) : d > 66 ? lift - Math.min(48, (d - 66) * 0.55) : d > 0 ? lift + (PASS - lift) * (0.12 * k + 0.88 * k ** 1.75) : PASS + Math.min(100, -d * 1.55 * (1 - 0.0035 * Math.min(100, -d)));
      o.cars.forEach((g, i) => { const q = C.at(s - i * 3.7); g.position.copy(q.p).addScaledVector(q.up, 0.15); g.quaternion.setFromRotationMatrix(o.turn.makeBasis(q.side.clone().negate(), q.up, q.dir)); });
      if (Cast.once(o, t, 'climb', d < 100 && d > 60)) play('coasterLift');
      if (Cast.once(o, t, 'drop', d < 52 && d > 0)) { play('coasterDrop'); }
      if (Cast.once(o, t, 'say', d < 40 && d > 0)) Comic.bubble(Jokes.line('loopCoaster'), () => { const p = o.cars[1].getWorldPosition(o.cars[1].userData.at ||= o.cars[1].position.clone()); return { x: p.x, y: p.y + 3, z: p.z }; });
    },
    // 'crash' when the pilot meets the track; true for a wing that brushes it or a pilot who is through
    touches: (o, me, s) => {
      const d = (o.home.x - s.x) * Math.sin(o.heading) - (o.home.z - s.z) * Math.cos(o.heading), was = o.flight === s ? o.was : undefined; if (o.flight !== s) { o.flight = s; o.brushed = false; } o.was = d; o.how = null; if (d > 12 || d < -6) return false;
      const x = across(o, me), y = me.y + 0.2 - o.base - MID, r = Math.hypot(x, y);
      if (Math.abs(d) < SPLIT + 0.6 && Math.abs(r - R) < 1.5) return 'crash';
      if (!o.brushed && Math.abs(d) < 1.6) for (let i = 0; i < 44; i++) { const a = i / 44 * 2 * PI, u = Math.sin(a) * (R - 0.4), p = { x: o.home.x + Math.cos(o.heading) * u, y: o.base + MID - Math.cos(a) * (R - 0.4), z: o.home.z + Math.sin(o.heading) * u }; if (Flight.wingGap(s, p) < 0.3) { o.how = 'brush'; o.push = -Math.sign(u) || 1; return true; } }
      if (was > -SPLIT && d <= -SPLIT && r < R) { o.how = 'through'; return true; } return false;
    },
    bump: (o, { s, me, say, add, sparkle, tell, save }) => {
      if (o.how === 'brush') { o.brushed = true; s.bankRate += o.push * 1.1 * (Math.cos(s.heading - o.heading) < 0 ? -1 : 1); for (let i = 0; i < 6; i++) sparkle(me.x, me.y + 5 + i * 0.3, me.z, i % 2 ? 0xffe08a : TRACK); Comic.burst('SCREECH!', { x: me.x, y: me.y + 6, z: me.z }, { size: 1.1 }); play('coasterScrape'); return; }
      o.gone = true; const points = o.brushed ? SCRAPED : CLEAN; add(points); save('loopCoaster', o.s + 12); for (let i = 0; i < 10; i++) sparkle(me.x + Math.sin(i * 0.63) * 4, me.y + 1 + Math.cos(i * 0.63) * 4, me.z, i % 2 ? GOLD : 0xffffff);
      say(`${o.brushed ? 'Scraped through the loop!' : 'Loop the loop!'} +${points}`, 1.8); play('coasterCheer'); tell('bump', { type: 'loopCoaster', points, clean: !o.brushed });
    }
  };

  Jokes.crashes('loopCoaster', [['Please exit to the left', 'You found the track. The hole is in the middle. Stay on the diamonds.'], ['Arms and wings inside', 'The ride is that way, the sky is this way. Aim for the middle of the loop.'], ['No refunds', 'You rode it for almost a second. Follow the diamonds through the middle.'], ['Single rider line', 'You skipped it. Ease off the turn early and the loop is as wide as a barn.']]);
  Jokes.lines('loopCoaster', ['There\'s someone IN the loop!', 'I want THAT ride!', 'Is that part of the show?!', 'We queued two hours for this!', 'My hat! My OTHER hat!', 'Do they have a fast pass?!', 'I had the chili dog!', 'Wave! No, don\'t wave!']);
  if (globalThis.document) addEventListener('DOMContentLoaded', () => {
    if (!globalThis.Sound?.add) return;
    Sound.add('coasterLift', (n, t) => { for (let i = 0; i < 13; i++) n.knock(t + i * 0.17, 620 + i % 2 * 90, 0.12); });
    Sound.add('coasterDrop', (n, t) => { const EE = [[[700, 900, 650], 1, 4], [[1900, 2300, 1700], 0.8, 6], [3300, 0.4, 5]]; n.hiss(t, 3.6, 700, 2100, { vol: 0.24, attack: 1.4, q: 0.7 }); for (let i = 0; i < 16; i++) n.knock(t + 0.4 + i * 0.16 * (1 - i * 0.012), 480 + i % 3 * 60, 0.07); [0.5, 0.75, 1.05, 1.5].forEach((d, i) => { const f = [520, 640, 430, 700][i]; n.voice(t + d, [[0, f], [0.25, f * 1.45], [1.5, f * 0.95]], EE, { vol: 0.17, attack: 0.08, breath: 0.25, rough: [27, 0.25] }); }); });
    Sound.add('coasterCheer', (n, t) => { const EE = [[[700, 900, 650], 1, 4], [[1900, 2300, 1700], 0.8, 6], [3300, 0.4, 5]]; [[0, 440], [0.06, 560], [0.12, 670]].forEach(([d, f]) => n.voice(t + d, [[0, f], [0.18, f * 1.3], [0.75, f * 1.1]], EE, { vol: 0.15, attack: 0.05, breath: 0.3 })); n.hiss(t, 1.1, 1100, 1700, { vol: 0.12, attack: 0.2, q: 0.6 }); });
    Sound.add('coasterScrape', (n, t) => { n.hiss(t, 0.5, 3200, 1800, { vol: 0.3, attack: 0.01, q: 6 }); n.struck(t, 740, [[1, 1, 0.4], [2.7, 0.5, 0.25]], { vol: 0.16 }); });
  });
}
