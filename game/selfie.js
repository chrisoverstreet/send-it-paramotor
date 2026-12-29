// Every few flights the pilot takes one hand off a toggle, holds out a selfie stick and grins. The picture drops in at the side for
// a moment, really taken from where the phone is. It's only for fun: no points, and it never touches the flying. Pull both
// toggles and the hand goes straight back to work, and the pilot tries again later in the flight. Steering doesn't stop it.
// Selfie.always = true takes one in every flight, for testing.
globalThis.Selfie = (() => {
  if (!globalThis.document) return null;
  const EVERY = [3, 5], FIRST = 2;   // a selfie, then this many flights until the next; and the flight a new player's first one comes on
  const WINDOW = [0.1, 0.35];       // how far into a flight the pilot starts looking for a good moment
  const UP = 0.45, CLICK = 1.25, DOWN = 1.9, BACK = 0.4, SHOW = 3.1;   // seconds: arm out, picture, arm in, how long that takes, how long the picture stays
  const KEY = 'sendit-selfie', $ = id => document.getElementById(id), smooth = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  // How many flights to go. Kept on this device.
  const left = () => { try { const n = JSON.parse(localStorage.getItem(KEY)); return Number.isFinite(n) ? n : FIRST; } catch { return FIRST; } }, keep = n => { try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} };
  let due = false, after = 0, took = null, calm = 0, card = null, spots = [];

  // Clear stretches of the route: no hop, dive, cloud or finish coming up, and nothing solid close ahead
  const clear = course => {
    const busy = [...course.gates.map(g => g.s), ...(course.legs || []).flatMap(l => [course.points[l.from].s, course.points[l.to].s]), course.finishS], solid = course.obstacles.filter(o => o.r > 0 && Math.abs(o.side) - o.r < 9).map(o => o.s);
    return course.points.filter(p => !course.drops?.some(d => p.s > d.s - 75 && p.s < d.end) && !busy.some(x => x > p.s - 14 && x < p.s + 62) && !solid.some(x => x > p.s - 5 && x < p.s + 34)).map(p => p.s);
  };
  const hide = () => card?.classList.remove('on');
  News.on('start', o => {
    took = null; due = false; calm = 0; hide(); const { course } = globalThis.sendIt; if (course.loop || !course.finishS || o.daily) return;
    const n = Math.max(0, left() - (o.restarted ? 0 : 1));   // carrying on after a crash is still the same flight, so it isn't counted, but a selfie that was due still is
    keep(n); due = !n || !!Selfie.always; if (!due) return; after = WINDOW[0] + Math.random() * (WINDOW[1] - WINDOW[0]); spots = clear(course);
  });
  News.on('menu', () => { took = null; due = false; hide(); }); News.on('crash', () => { due = false; hide(); });

  const easy = (s, at) => !s.ground && !s.crashed && !s.fire && !s.out && !s.stalled && !s.shudder && !s.ears && s.foldL + s.foldR < 0.05 && s.bar < 0.2 && Math.abs(s.bank) < 0.6 && Math.abs(s.pitch) < 0.4 && Math.min(s.left, s.right) < 0.25 && s.loose < 0.4 && !s.skim
    && !OBSTACLES.wingtip?.here && !$('msg').classList.contains('on') && s.y - globalThis.sendIt.course.surface(s.x, s.z) > 4 && spots.some(x => Math.abs(x - at) < 5);
  News.on('tick', ({ s, dt, at, done }) => {
    if (took) {
      const t = s.time - took.from; if (!took.shot && !took.off && (Math.min(s.left, s.right) > 0.5 || s.fire || s.out || s.stalled || done)) { took.off = t; calm = -2; }   // back to work
      if (took.off && t > took.off + BACK) { took = null; return; }
      if (took.shot && !took.said) { took.said = true; Comic.burst('CLICK!', took.spot, { color: '#fffaec', size: 0.8 }); }
      if (t > CLICK + SHOW) hide(); return;
    }
    if (!due || done) return; calm = easy(s, at) && globalThis.sendIt.progress() > after ? calm + dt : Math.min(calm, 0); if (calm < 0) calm = Math.min(0, calm + dt); if (calm < 0.25) return;
    took = { from: s.time, i: s.left > s.right ? 1 : 0, shot: false };   // with the hand that isn't busy
  });

  // How far out the stick is at this second of the flight, 0 to 1. It goes by the flight's clock, so replays (clips.js) show it too.
  const out = s => { if (!took) return 0; const t = s.time - took.from; return t < 0 ? 0 : smooth(t / UP) * (1 - smooth((t - (took.off ?? DOWN)) / BACK)); };
  let gear = null; const STICK = 0.95, ARM = 0.66;
  const build = ({ T, join, toon }) => {
    const g = new T.Group(), tube = (r, l) => new T.CylinderGeometry(r, r, l, 6), slab = (x, y, z) => new T.BoxGeometry(x, y, z);
    const stick = new T.Mesh(join([[tube(0.04, STICK), 0x22304a, 0, STICK / 2, 0], [tube(0.06, 0.2), 0xd9573f, 0, 0.02, 0]]), toon({ vertexColors: true, shade: 0.8, dots: 0 }));
    const phone = new T.Mesh(join([[slab(0.6, 0.38, 0.06), 0x22304a, 0, 0, 0], [slab(0.5, 0.28, 0.03), 0xf6fdff, 0, 0, 0.025]]), stick.material); g.add(stick, phone); g.phone = phone; g.stick = stick; return g;
  };
  let q = null;
  // world.js calls this once the arms are in place: one of them lets go and holds out the stick
  const pose = (s, P) => {
    const k = s.crashed ? 0 : out(s); if (!k) { if (gear?.visible) { gear.visible = false; P.head.rotation.set(0, 0, 0); } return; }
    const { world } = globalThis.sendIt, { T } = world.kit, i = took.i, d = i ? 1 : -1, a = P.arms[i]; q ||= { up: new T.Vector3(0, 1, 0), way: new T.Vector3(), to: new T.Quaternion(), none: new T.Quaternion(), m: new T.Matrix4() };
    if (gear?.world !== world) { gear = build(world.kit); gear.world = world; } if (gear.parent !== a.fore) a.fore.add(gear);
    q.to.setFromUnitVectors(q.up, q.way.set(d * 0.62, 0.44, -0.62).normalize()); a.quaternion.slerp(q.to, k); a.fore.quaternion.slerp(q.none, k); P.cords[i].visible = false;
    const long = 0.15 + 0.85 * smooth(k * 1.6 - 0.6); gear.visible = true; gear.position.set(0, ARM / 2, 0); gear.stick.scale.y = long; gear.phone.position.set(0, STICK * long, 0);
    // The phone's screen faces its owner, whatever the arm does
    P.pilot.updateMatrixWorld(true); gear.phone.up.copy(q.up).transformDirection(P.pilot.matrixWorld); gear.phone.lookAt(P.head.getWorldPosition(q.way));
    P.head.rotation.set(0.1 * k, -d * 0.45 * k, d * 0.14 * k);
  };

  // The picture: drawn once from the phone, small, in a corner of the game's own canvas just before the real picture goes over it
  const SIZE = 150; let cam = null;
  const shoot = (s, { renderer: r, scene, camera }, P, prizes = []) => {
    if (!took || took.shot || took.off || globalThis.Clips?.filming || s.crashed || s.time - took.from < CLICK) return; took.shot = true; due = false;
    try {
      const { T } = globalThis.sendIt.world.kit, v = r.domElement, was = r.getViewport(new T.Vector4()), px = r.getPixelRatio(), n = Math.min(SIZE, Math.floor(Math.min(v.width, v.height) / px)); cam ||= new T.PerspectiveCamera(74, 1, 0.1, camera.far);
      const at = gear.phone.getWorldPosition(new T.Vector3()), d = took.i ? 1 : -1, up = new T.Vector3(0, 1, 0).transformDirection(P.pilot.matrixWorld); took.spot = { x: at.x, y: at.y + 1.3, z: at.z };
      // A little further round to the front than the stick really is, so the straps don't cross the pilot's face
      P.pilot.localToWorld(cam.position.copy(P.head.position).add(at.set(d * 0.78, 0.22, -1.62))); P.head.getWorldPosition(at).addScaledVector(up, 0.36); cam.up.copy(up); cam.lookAt(at);
      const gone = [...prizes, gear, ...scene.children.filter(o => o.isSprite || o.renderOrder >= 80)].filter(o => o.visible); for (const o of gone) o.visible = false; const eyes = P.eyes.visible, shadows = r.shadowMap.autoUpdate; P.eyes.visible = true; P.eyes.scale.y = 1; r.shadowMap.autoUpdate = false;
      try { r.setViewport(0, 0, n, n); r.render(scene, cam); show(v, Math.floor(n * px)); } finally { r.setViewport(was); r.shadowMap.autoUpdate = shadows; P.eyes.visible = eyes; for (const o of gone) o.visible = true; }
      keep(EVERY[0] + Math.floor(Math.random() * (EVERY[1] - EVERY[0] + 1))); Sound.play('shutter'); News.tell('selfie', { level: globalThis.sendIt.course.id });
    } catch (err) { console.warn('No selfie this time', err); }
  };
  const show = (view, n) => {
    if (!card) { card = document.createElement('div'); card.id = 'selfie'; card.setAttribute('aria-hidden', 'true'); card.innerHTML = '<canvas></canvas><p></p>'; $('hud').append(card); }
    const c = card.firstChild; c.width = c.height = n; c.getContext('2d').drawImage(view, 0, view.height - n, n, n, 0, 0, n, n); card.lastChild.textContent = Jokes.line('selfie') || 'Hi, Mom!'; void card.offsetWidth; card.classList.add('on');
  };
  return { pose, shoot, clear, get took() { return took; }, get due() { return due; } };
})();
if (globalThis.Selfie) {
  Sound.add('shutter', (n, t) => { n.hiss(t, 0.03, 4200, 2600, { vol: 0.3, q: 1.5, attack: 0.001 }); n.knock(t, 900, 0.12); n.hiss(t + 0.09, 0.05, 3200, 1800, { vol: 0.26, q: 1.5, attack: 0.002 }); n.knock(t + 0.09, 700, 0.1); });
  Jokes.lines('selfie', ['Hi, Mom!', 'My good side', 'New profile pic', 'Wish you were here', 'Office view today', 'No filter. Some bugs.', 'Both hands? Optional.', 'Do I look fast?', 'Bugs in teeth: 3', 'Outfit of the day', 'Technically at work', 'Say cheese, wing!', 'Look, no lawn chair!', 'Helmet hair: hidden', 'Tell my boss I\'m sick', 'Dating app material']);
}
