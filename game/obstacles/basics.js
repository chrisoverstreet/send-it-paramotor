// The first obstacles and gates. See README.md for what each part does.

OBSTACLES.pylon = {
  size: { h: 14, r: 1.3 }, crash: ['Hugged a pylon', 'The pylon is fine. Thanks for asking.'],
  build: ({ T, mat, MAIN, WHITE, TRIM, course }, o, at) => {
    for (let k = 0; k < 4; k++) { const s = new T.Mesh(new T.CylinderGeometry(1.5 - k * 0.32 - 0.32, 1.5 - k * 0.32, o.h / 4, 10), mat(k % 2 ? WHITE : MAIN)); s.position.y = o.h / 8 + k * o.h / 4; at.add(s); }
    if (course.wet(o.x, o.z)) { const f = new T.Mesh(new T.CylinderGeometry(2.4, 2.4, 0.9, 12), mat(TRIM)); f.position.y = 0.3; at.add(f); }
  }
};

OBSTACLES.rock = {
  size: { h: 10, r: 4.5 }, crash: ['Rock 1, you 0', 'It has been there ten thousand years. Follow the diamonds around it.'],
  build: ({ T, mat, toon, join, lump, smooth, L, WHITE, course }, o, at) => {
    const tall = o.h / o.r, pale = new T.Color(WHITE), wet = (x, y, z, c) => c.set(L.land[5]).lerp(pale, 0.35 * smooth(0.3, 0.9, y / o.h)).multiplyScalar(y < 0.7 ? 0.6 : 1);
    at.add(new T.Mesh(join([[lump(o.r, 1, 0.24, tall), wet, 0, 0, 0, 0, o.z, 0], [lump(o.r * 0.6, 1, 0.2, tall * 0.8), wet, o.r * 0.6, 0, o.r * 0.45, 0, o.z + 2, 0], [lump(o.r * 0.45, 1, 0.2, tall * 0.7), wet, -o.r * 0.7, 0, -o.r * 0.2, 0, o.z + 4, 0]]), toon({ vertexColors: true, flatShading: true })));
    if (course.wet(o.x, o.z)) { const foam = new T.Mesh(new T.CylinderGeometry(o.r + 1.2, o.r + 1.6, 0.16, 14), mat(L.water[2], { shade: 0.2 })); foam.position.y = 0.02; at.add(foam); }
  }
};

// Soft clouds to learn on. Missing one only costs you the points.
{
  const cloud = kind => ({ T, mat, L, rnd, puff }, g, at) => {
    const n = 22, o = new T.InstancedMesh(puff, mat(L.cloud[0], { shade: 0.45, flatShading: false }), n), m = new T.Matrix4(), q = new T.Quaternion();
    for (let i = 0; i < n; i++) { const r = 1.5 + rnd() * 0.5; o.setMatrixAt(i, m.compose(new T.Vector3((i / (n - 1) - 0.5) * 44, g.edge + (kind === 'hop' ? -r * 0.8 : r * 0.8), 0), q, new T.Vector3(r * 1.3, r * 0.8, r * 1.3))); }
    o.frustumCulled = false; at.add(o);
  };
  GATES.hopCloud = { kind: 'hop', easy: true, edge: -0.9, ahead: 'Hop coming up. Get ready to pull both', build: cloud('hop') };
  GATES.diveCloud = { kind: 'dive', easy: true, edge: 5.7, ahead: 'Dive coming up. Pull both, then let go fast', build: cloud('dive') };
}

GATES.bridge = {
  kind: 'dive', deep: true, edge: 5.5, ahead: 'Bridge ahead. Dive under it', crash: ['Bridge, meet face', 'Pull both toggles early, then let go fast to dive under it.'],
  build: ({ T, mat, box, post, INK, MAIN, WHITE, POST, TRIM, course }, g, at) => {
    const wide = course.loop ? 130 : 190, leg = course.loop ? 50 : 27; box(wide, 2, 5, MAIN, 0, (g.edge + g.top) / 2, 0);
    for (const s of [-1, 1]) {
      box(wide, 0.9, 0.3, WHITE, 0, g.top + 0.45, s * 2.4); post(s * leg, 4, g.edge, POST);
      for (let i = -Math.floor(wide / 8); i <= wide / 8; i++) box(0.25, 1.5, 0.25, WHITE, i * 4, g.top + 0.6, s * 2.4);
      for (const side of [-1, 1]) for (const reach of [6, 11]) { const o = new T.Mesh(new T.BoxGeometry(0.6, reach * 1.25, 0.6), mat(MAIN)); o.position.set(side * leg - side * reach * 0.45, g.edge - reach * 0.42, s * 1.6); o.rotation.z = side * 0.82; at.add(o); }
      for (let i = -8; i <= 8; i++) box(3.6, 0.5, 0.12, i % 2 ? INK : TRIM, i * 3.6, g.edge + 0.3, s * 2.56);
    }
  }
};

GATES.wire = {
  kind: 'hop', edge: -0.5, ahead: 'Power line ahead. Hop over it', crash: ['Local power cut', 'Pull both toggles about a second before the wire to hop over it.'],
  build: ({ T, mat, box, post, INK, MAIN, WHITE, L, course }, g, at) => {
    const out = course.loop ? 55 : 40;
    for (const s of [-1, 1]) { post(s * out, 0.6, g.edge + 1.6, L.bark); box(0.4, 0.4, 4, L.bark, s * out, g.edge + 0.1, 0); }
    for (const d of [-1.5, 0, 1.5]) box(out * 2, 0.12, 0.12, INK, 0, g.edge, d);
    for (let i = -4; i <= 4; i++) { const o = new T.Mesh(new T.IcosahedronGeometry(0.5, 1), mat(i % 2 ? MAIN : WHITE)); o.position.set(i * 8, g.edge, 0); at.add(o); }
  }
};
