// The slapstick after a crash: the pilot bounces, flails, plants their helmet in the ground or bobs upside down in the
// water, and always ends with a thumbs up. An obstacle can hold on to the pilot instead, with held(o, time) in its type.
globalThis.makeTumble = ({ T, join, toon, bake }, P, tiltWing, { splash, sparkle, effects, sail }) => {
  // P's parts are read when they're used, because changing avatar swaps them
  const at = new T.Vector3(), from = new T.Vector3(), v = new T.Vector3(); let t = -1, spin = 0, turn = 0, hits = 0, state = '', since = 0, still = 0;
  const stars = new T.Group(), gold = new T.Group(); stars.add(gold); gold.add(new T.Mesh(join([0, 1, 2, 3].map(i => [new T.OctahedronGeometry(0.2), 0xffc83a, Math.cos(i * 1.571) * 0.75, 0, Math.sin(i * 1.571) * 0.75])), toon({ vertexColors: true }))); bake(gold); stars.visible = false;
  // The reserve: a small round parachute in orange and white, with its lines. It opens by itself after a fire.
  const reserve = new T.Group(), cloth = new T.Group(), HIGH = 4.6, WIDE = 2.7; let burnt = false, opened = 0; reserve.add(cloth); reserve.visible = false;
  { const gores = Array.from({ length: 10 }, (_, i) => [new T.SphereGeometry(WIDE, 2, 6, i * Math.PI / 5, Math.PI / 5, 0, Math.PI * 0.46), i % 2 ? 0xf08a2e : 0xfbf0d9, 0, HIGH, 0]), string = i => { const a = i * Math.PI / 4, to = new T.Vector3(Math.cos(a) * WIDE * 0.98, HIGH + 0.35, Math.sin(a) * WIDE * 0.98), from = new T.Vector3(Math.sign(to.x) * 0.25, 0.9, 0), d = to.clone().sub(from); return [new T.CylinderGeometry(0.022, 0.022, d.length(), 3).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())), 0x22304a, (from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2]; };
    cloth.add(new T.Mesh(join(gores), toon({ vertexColors: true, side: T.DoubleSide, shade: 0.35 }))); bake(cloth); const lines = new T.Group(); lines.add(new T.Mesh(join([0, 1, 2, 3, 4, 5, 6, 7].map(string)), toon({ vertexColors: true }))); cloth.add(lines); }
  const say = (word, color, size) => Comic.burst(word, { x: at.x, y: at.y + 2.4, z: at.z }, { color, size });
  const SOLID = ['BONK!', 'CLONK!', 'SPLAT!', 'BOING!'], LAND = ['OOF!', 'THUD!', 'WHUMP!'], BUMP = ['Boing', 'Ow', 'Why'];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  // Whatever isn't strapped on leaves on its own: a hat, or for some pilots the whole head
  let loose = null; const flown = new T.Vector3(), fling = new T.Vector3();
  const pop = () => { loose = P.who?.pops === 'head' ? P.head : P.hat; if (loose) { flown.set(0, 0, 0); loose.home = loose.position.clone(); fling.set(2.2, 7, 1.5); } for (const c of P.who?.burst || []) sparkle(at.x, at.y + 0.6, at.z, c); };
  const start = (s, me, course) => {
    const hit = !!(OBSTACLES[s.why] || GATES[s.why]), go = Math.max(3, s.speed) * (hit ? -0.3 : 0.55); at.set(me.x, me.y, me.z); from.copy(at); t = since = still = 0; hits = 0; state = 'air';
    v.set(Math.sin(s.heading) * go, hit ? 5 : 6, -Math.cos(s.heading) * go); spin = hit ? 7.5 : -8.5; turn = 0;
    if (!course.wet(me.x, me.z) || hit) { say(OBSTACLES[s.why]?.bang || (s.fire?.why === s.why ? 'SIZZLE!' : 0) || pick(hit ? SOLID : LAND), '#e8604a', 1.35); News.tell('bonk', { hit, hard: 1 }); }
    burnt = s.fire?.why === s.why; opened = 0;
    if (burnt) { const low = at.y - course.surface(at.x, at.z); state = 'fall'; v.set(Math.sin(s.heading) * 5, Math.sqrt(32 * Math.max(3, 12 - low)), -Math.cos(s.heading) * 5); spin = -5; }
    pop();
  };
  const run = (s, dt, me, course, thing) => {
    if (t < 0) start(s, me, course); t += dt; since += dt;
    const grip = thing && OBSTACLES[s.why]?.held?.(thing, t), floor = course.surface(at.x, at.z), wet = course.wet(at.x, at.z);
    if (grip) { at.set(grip.x, grip.y, grip.z); P.pilot.rotation.set(grip.rx || 0, grip.ry || 0, grip.rz || 0); state = 'held'; }
    else if (state === 'air') {
      v.y -= 16 * dt; at.addScaledVector(v, dt); turn += spin * dt; P.pilot.rotation.set(turn, 0, Math.sin(turn * 0.7) * 0.5);
      if (at.y < floor + 0.35 && v.y < 0) {
        at.y = floor + 0.35;
        if (wet) { splash(at.x, at.z, 70, 8); say('SPLOOSH!', '#3a9bb0', 1.3); News.tell('sploosh'); state = 'float'; since = 0; }
        else if (hits++ < 2 && Math.abs(v.y) > 2.5) { v.y *= -0.5; v.x *= 0.6; v.z *= 0.6; spin *= -0.8; say(BUMP[hits - 1], '#f2b632', 0.8); sparkle(at.x, at.y, at.z, 0xcdbb9d); News.tell('bonk', { hard: 0.6 / hits }); }
        else { state = 'lie'; since = 0; still = Math.round(turn / Math.PI / 2) * Math.PI * 2; say(BUMP[2], '#f2b632', 0.7); News.tell('bonk', { hard: 0.3 }); }
      }
    }
    // Out of the smoke, up, over the top, and then the one piece of gear nobody wants to test
    else if (state === 'fall') {
      v.y -= 16 * dt; at.addScaledVector(v, dt); turn += spin * dt; P.pilot.rotation.set(turn, 0, Math.sin(t * 9) * 0.3);
      if (t > 0.35 && !sail.gone) { sail.vanish(true); effects.cloud(at.x, at.y + 5, at.z); }
      if (v.y < -2 || at.y < floor + 4 && v.y < 0) { state = 'reserve'; since = 0; v.multiplyScalar(0.25); spin = Math.max(2.4, (at.y - floor) / 2.6); turn = Math.atan2(Math.sin(turn), Math.cos(turn)); Comic.burst(Jokes.line('reserve') || 'POOMF!', () => ({ x: at.x, y: at.y + 8, z: at.z }), { color: '#f08a2e', size: 1.2, secs: 1.5 }); News.tell('reserve'); }
    }
    else if (state === 'reserve') {
      v.y += (-spin - v.y) * Math.min(1, dt * 6); at.addScaledVector(v, dt); const k = Math.min(1, since * 2.6); opened = k < 1 ? 1 + Math.sin(k * 7) * (1 - k) * 0.5 - (1 - k) ** 3 : 1; turn *= Math.exp(-5 * dt); P.pilot.rotation.set(turn + 0.1, 0, Math.sin(since * 2.4) * 0.28);
      if (since > 0.55 && !stars.shot) { stars.shot = true; globalThis.Share?.snap?.(); }
      if (since > 1.1 && !stars.said) { stars.said = true; Comic.bubble(Jokes.line('under reserve') || 'Well. It works.', () => ({ x: at.x, y: at.y + 1.7, z: at.z }), 1.9); }
      if (at.y < floor + 0.35) { at.y = floor + 0.35; since = 0; v.set(0, 0, 0); if (wet) { splash(at.x, at.z, 50, 6); say('SPLOOSH!', '#3a9bb0', 1.2); News.tell('sploosh'); state = 'float'; } else { state = 'lie'; turn = 0; still = 0; News.tell('bonk', { hard: 0.35 }); } }
    }
    if (burnt && sail.gone) { reserve.visible = opened > 0; const down = state === 'reserve' ? 0 : Math.min(1, since * 1.1), ease = down * down; cloth.scale.set(opened * (1 + ease * 0.25), opened * (1 - ease * 0.93), opened * (1 + ease * 0.25)); reserve.position.set(at.x + Math.sin(s.heading) * ease * 3.4, at.y + ease * 0.15, at.z - Math.cos(s.heading) * ease * 3.4); reserve.rotation.set(0, -s.heading, state === 'reserve' ? Math.sin(since * 2.4) * 0.16 : 0); }
    // Upside down in the river, legs still running. Or face down in the grass.
    const settle = Math.min(1, since * 5);
    if (state === 'float') { at.y = floor - 0.05 + Math.sin(t * 3) * 0.12; P.pilot.rotation.set(Math.PI * settle, 0, Math.sin(t * 2.2) * 0.2); }
    if (state === 'lie') P.pilot.rotation.set(turn + (still - 1.45 - turn) * settle, 0, 0);
    const flail = state === 'lie' ? 0.12 : state === 'float' ? 0.7 : state === 'reserve' ? 0.25 : 1, thumb = state === 'lie' && since > 0.5;
    P.legs.forEach((l, i) => { l.rotation.x = 0.4 + Math.sin(t * 17 + i * Math.PI) * 0.9 * flail; l.shin.rotation.x = -0.5 + Math.cos(t * 17 + i * Math.PI) * 0.6 * flail; });
    P.arms.forEach((a, i) => { const out = i ? -1 : 1; if (thumb && i) { a.rotation.set(1.6, 0, 0); a.fore.rotation.set(0, 0, 0); } else { a.rotation.set(Math.sin(t * 15 + i * 2) * 1.2 * flail, 0, out * (0.9 + Math.cos(t * 13 + i) * 0.8 * flail)); a.fore.rotation.set(0, 0, -out * 0.5); } });
    if (loose) { fling.y -= 13 * dt; flown.addScaledVector(fling, dt); if (flown.y < -0.6) { flown.y = -0.6; fling.multiplyScalar(0); } loose.position.copy(loose.home).add(flown); loose.rotation.set(flown.y * 3, flown.x * 2, flown.x * 3); }
    P.rig.position.copy(at); P.rig.rotation.set(0, -s.heading, 0); tiltWing(-Math.min(1.42, 0.2 + t * 1.5));
    stars.visible = state === 'lie'; if (stars.visible) { stars.position.set(at.x - Math.sin(s.heading) * -0.9, floor + 1.5, at.z - Math.cos(s.heading) * 0.9); stars.rotation.y = t * 5; }
  };
  return { stars, reserve, run, get close() { return burnt && state !== 'lie' && state !== 'float' ? 0.25 : 1; }, clear: () => { t = -1; stars.visible = reserve.visible = stars.shot = stars.said = burnt = false; if (sail.gone) sail.vanish(false); if (loose) { loose.position.copy(loose.home); loose.rotation.set(0, 0, 0); loose = null; } }, get moved() { return t < 0 ? { x: 0, y: 0, z: 0 } : { x: at.x - from.x, y: at.y - from.y, z: at.z - from.z }; } };
};
