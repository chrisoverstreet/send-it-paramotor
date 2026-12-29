// Smoke from the motor's exhaust once a hard turn has gone on for a while, and fire on the wing. Both are pools of simple shapes that are only
// drawn while there's something to see: smoke is one draw, flames are one more.
globalThis.makeEffects = ({ T, L }, scene, wing) => {
  const m = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), sc = new T.Vector3(), c = new T.Color(), WHITE = new T.Color(0xfffaf0), SOOT = new T.Color(0x6a6470), any = k => (Math.random() - 0.5) * k;
  // Smoke puffs are gone before the camera reaches them, so they never fill the screen
  const PUFFS = 96, LIFE = 1.05, puffs = Array.from({ length: PUFFS }, () => ({ life: 0 })), smoke = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial(), PUFFS); let next = 0;
  smoke.frustumCulled = smoke.visible = false; scene.add(smoke); for (let i = 0; i < PUFFS; i++) smoke.setColorAt(i, WHITE);
  const puff = (x, y, z, color, size = 0.5, up = 0.4, last = LIFE, grow = 0) => { const i = next++ % PUFFS; Object.assign(puffs[i], { life: 1, last, grow, x, y, z, vx: any(0.8), vy: up + any(0.5), vz: any(0.8), size: size * (0.8 + Math.random() * 0.4) }); smoke.setColorAt(i, color); smoke.instanceColor.needsUpdate = true; };

  // Flames sit along the top of the wing and move with it
  const FLAMES = 26, flames = new T.InstancedMesh(new T.ConeGeometry(0.42, 1.5, 5).translate(0, 0.6, 0), new T.MeshBasicMaterial(), FLAMES), HOT = [0xffd23a, 0xff9a2e, 0xf0562e].map(x => new T.Color(x));
  flames.frustumCulled = flames.visible = false; for (let i = 0; i < FLAMES; i++) flames.setColorAt(i, HOT[i % 3]);

  // The end of the exhaust can, low on the right of the motor. back: seconds ago, so quick flying leaves no gaps
  const HARD = 1.5, PALE = new T.Color(0xe6e4ea), exhaust = (s, me, into, back) => {
    const c = Math.cos(s.heading), n = Math.sin(s.heading), right = 0.36 * Math.cos(s.bank), behind = 0.75 + back * s.speed;
    return into.set(me.x + right * c - behind * n, me.y + 0.2 - 0.36 * Math.sin(s.bank), me.z + right * n + behind * c);
  };
  let trailing = false, hard = 0, eased = 0, owed = 0, sooty = 0, now = null; const at = new T.Vector3();
  const run = (s, me, dt, camera) => {
    if (now !== s) { now = s; trailing = false; hard = eased = 0; for (const p of puffs) p.life = 0; }
    // Smoke oil in a hot exhaust: a thick white rope of it. It starts after HARD seconds of hard turning, and stops soon after you level out
    const lean = Math.abs(s.bank), flying = !s.ground && !s.crashed && !s.out, turning = lean > 0.45 || Math.abs(s.left - s.right) > 0.7 && lean > 0.12; hard = !flying ? 0 : turning ? Math.min(HARD + 0.1, hard + dt) : Math.max(0, hard - dt * (lean < 0.25 ? 2.5 : 0.5)); eased = turning ? 0 : eased + dt; trailing = flying && (trailing ? eased < 0.7 : hard >= HARD);
    if (trailing) for (owed += dt; owed > 0.02; owed -= 0.02) { exhaust(s, me, at, owed); puff(at.x, at.y, at.z, next % 3 ? WHITE : PALE, 0.29, -0.9, 1.8, 1.9); }
    const burn = s.fire ? Math.min(1, (s.time - s.fire.from) / 1.1) : 0, on = burn > 0 && !wing.gone;
    if (on) {
      if (flames.parent !== wing.canopy) wing.canopy.add(flames);
      for (let i = 0; i < FLAMES; i++) {
        const u = ((i * 0.618) % 1) * 1.7 - 0.85, near = 1 - Math.abs(u), k = Math.max(0, Math.min(1, burn * 2.2 - (1 - near))) * (0.75 + 0.45 * Math.sin(s.time * 21 + i * 2.4)) * (0.8 + near * 0.5);
        wing.spot(u, 2 + i % 4, v); q.setFromAxisAngle(at.set(0, 0, 1), -u * 0.9 + Math.sin(s.time * 13 + i) * 0.16); flames.setMatrixAt(i, m.compose(v, q, sc.setScalar(Math.max(0.001, k))));
      }
      flames.instanceMatrix.needsUpdate = true; sooty += dt; if (sooty > 0.045 && !s.crashed) { sooty = 0; const y = Flight.LIFT + 0.6; puff(me.x + Math.sin(s.bank) * y * Math.cos(s.heading) + any(3), me.y + Math.cos(s.bank) * y, me.z + Math.sin(s.bank) * y * Math.sin(s.heading) + any(3), SOOT, 0.4, 2.2); }
    }
    flames.visible = on; wing.char(burn);
    let live = 0;
    for (let i = 0; i < PUFFS; i++) {
      const p = puffs[i]; if (p.life > 0) { p.life -= dt / p.last; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; } const k = p.life > 0 ? p.size * (1 + (p.grow || 0) * (1 - p.life)) * (p.grow && camera ? Math.max(0, Math.min(1, (Math.hypot(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z) - 5) / 5)) : 1) * Math.min(1, (1 - p.life) * 5 + 0.35) * (p.life > 0.55 ? 1 + (1 - p.life) * 0.8 : 1.36 * p.life / 0.55) : 0; if (k) live++;
      smoke.setMatrixAt(i, m.compose(v.set(p.x || 0, p.y || 0, p.z || 0), q.identity(), sc.setScalar(k)));
    }
    smoke.visible = live > 0; if (live) smoke.instanceMatrix.needsUpdate = true;
  };
  const cloud = (x, y, z, n = 20, color = SOOT) => { for (let i = 0; i < n; i++) puff(x + any(7), y + any(1.6), z + any(2), color, 0.7, 1.5); };
  return { run, cloud, puff, get trailing() { return trailing; } };
};
