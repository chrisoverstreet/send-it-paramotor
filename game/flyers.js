// Other pilots in the air: ghosts (ghosts.js) and friends flying live. Each is a full pilot under their own wing, built from
// the same parts as the player's (pilot.js, wing.js) but with fewer corners, and merged so it costs about 9 draws up close.
//   const f = sendIt.world.flyers.add({ name, avatar, helmet, suit, wing: 'pudding', motor: 'leafblower', paint, ghost: true });
//   f.show(state, dt)   once per drawn frame, from News 'tick'. The names are the flight's own (flight.js); x, y, z, heading and bank will do.
//   simple: true in the state draws it without ink lines, for a crowd (about 4 draws and 3,000 triangles).
//   f.fade(0 to 1), f.hide(), f.say('text'), f.remove()
// Every world starts with none, so add them again on News 'start'. Who they are may come from a stranger's phone: anything odd gets a default.
globalThis.Flyers = (() => {
  const num = (v, d = 0) => Number.isFinite(v) ? v : d, turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  const own = (all, id, d) => typeof id === 'string' && Object.hasOwn(all, id) ? id : d, color = (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c : d;
  return {
    // Who someone is, with anything missing or made up replaced
    who: (o = {}) => { o = o && typeof o === 'object' ? o : {}; return { name: String(o.name ?? '').replace(/[^\p{L}\p{N} ._'-]/gu, '').trim().slice(0, 16) || 'Pilot', avatar: own(Avatar.CAST, o.avatar, 'gus'), helmet: color(o.helmet, Player.HELMETS[0]), suit: color(o.suit, Player.SUITS[0]), wing: own(GEAR.wings, o.wing, 'pudding'), motor: own(GEAR.motors, o.motor, 'leafblower'), paint: o.paint || null }; },
    // The player's own paint on a wing, to send to someone else. null: the wing's usual colors.
    paint: wing => { const d = Paint.all()[wing]; return d && !d.plain ? { pattern: d.pattern, colors: d.colors } : null; },
    // A state between two others: k is 0 at a, 1 at b
    blend: (a, b, k) => { const o = {}; for (const n in b) o[n] = typeof b[n] !== 'number' || typeof a[n] !== 'number' ? (k < 0.5 ? a[n] ?? b[n] : b[n]) : n === 'heading' || n === 'bank' ? turn(a[n], b[n], k) : a[n] + (b[n] - a[n]) * k; return o; }, num
  };
})();

globalThis.makeFlyers = (kit, scene, camera) => {
  const { T, art, toon, INK, INK_CSS } = kit, { num } = Flyers, live = new Set(), PALE = 'vec3(.80,.95,1.)', NEAR = 45, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  // The same shapes with about a third of the corners
  const few = n => n > 6 ? Math.max(6, Math.round(n * 0.6)) : n, LOW = { ...T };
  LOW.SphereGeometry = class extends T.SphereGeometry { constructor(r, a = 14, b = 10, ...more) { super(r, few(a), b > 5 ? Math.max(5, Math.round(b * 0.6)) : b, ...more); } };
  LOW.CapsuleGeometry = class extends T.CapsuleGeometry { constructor(r, l) { super(r, l, 2, 7); } };
  LOW.TorusGeometry = class extends T.TorusGeometry { constructor(R, r, a, b, arc) { super(R, r, Math.min(a, 4), few(b), arc); } };
  LOW.CylinderGeometry = class extends T.CylinderGeometry { constructor(a, b, h, n, ...more) { super(a, b, h, few(n), ...more); } };

  // See-through without blending or sorting: holes in a fine mesh, the same trick the diamonds use. mist.x: how much is filled
  // in, mist.y: how ghostly the color is.
  const HOLES = 'if(mist.x<.995&&fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))))>mist.x)discard;', SKIN = `mix(outgoingLight,${PALE},mist.y*.22)`;
  const haunt = (m, mist) => {
    const open = f => f.replace(/void main\(\)\s*\{/, x => `uniform vec2 mist;\n${x}${HOLES}`);
    if (m.isShaderMaterial) { m.uniforms = { ...m.uniforms, mist }; m.fragmentShader = open(m.fragmentShader).replace(/\}\s*$/, `gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.10,.42,.62),mist.y*.8);}`); return m; }
    const was = m.onBeforeCompile, key = m.customProgramCacheKey?.() || ''; m.onBeforeCompile = (f, r) => { was?.call(m, f, r); f.uniforms.mist = mist; f.fragmentShader = open(f.fragmentShader).replace('#include <opaque_fragment>', `outgoingLight=${SKIN};\n#include <opaque_fragment>`); };
    m.customProgramCacheKey = () => key + ' mist'; return m;
  };
  // Several painted meshes as one. Those with an ink line come first, so the line can be drawn for just that part.
  const v = new T.Vector3(), nm = new T.Matrix3(), merge = (meshes, root) => {
    root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert(), out = { position: [], normal: [], color: [], out3: [] }; let inked = 0;
    const inky = o => o.children.some(c => c.isMesh);
    for (const o of [...meshes].sort((a, b) => inky(b) - inky(a))) {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, m = back.clone().multiply(o.matrixWorld), n = g.attributes.position.count; nm.getNormalMatrix(m);
      for (const name in out) { const a = g.attributes[name]; for (let i = 0; i < n; i++) { if (!a) { out[name].push(0, 0, 0); continue; } v.fromBufferAttribute(a, i); if (name === 'position') v.applyMatrix4(m); else if (name !== 'color') v.applyMatrix3(nm).normalize(); out[name].push(v.x, v.y, v.z); } }
      if (inky(o)) inked += n;
    }
    const all = new T.BufferGeometry(), line = new T.BufferGeometry(); for (const name in out) { const a = new T.Float32BufferAttribute(out[name], 3); all.setAttribute(name, a); line.setAttribute(name, a); } line.setDrawRange(0, inked); return { all, line };
  };

  // The name: under the pilot's feet up close, clear of the messages at the top, and over the wing far off, clear of the player. It stays the same size on screen, so it also marks someone far ahead.
  const label = (text, ghost) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), font = '700 44px Figtree,system-ui,sans-serif'; g.font = font; const W = c.width = Math.ceil(g.measureText(text).width) + 52, H = c.height = 74;
    g.font = font; g.beginPath(); g.roundRect(4, 4, W - 8, H - 8, 20); g.fillStyle = ghost ? '#dff4fb' : '#fffaec'; g.fill(); g.lineWidth = 6; g.strokeStyle = INK_CSS; if (ghost) g.setLineDash([14, 9]); g.stroke(); g.fillStyle = INK_CSS; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 2);
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false, transparent: true, fog: false })); s.renderOrder = 8; s.shape = W / H; return s;
  };

  const add = (o = {}) => {
    const me = Flyers.who(o), ghost = !!o.ghost, mist = { value: new T.Vector2(1, ghost ? 1 : 0) }, w = Paint.worn(me.wing, me.paint), motor = GEAR.motors[me.motor];
    const root = new T.Group(), P = makePilot({ ...kit, T: LOW }), { rig, pilot } = P, trash = [], keep = x => (trash.push(x), x); P.dress(me, motor);
    const wing = makeWing(kit, rig, P.RISER, 0.5); wing.setWing(w, true); rig.removeFromParent(); root.add(rig); scene.add(root);
    // Pose, then merge: hands by the pulleys, legs hanging from the seat
    P.legs.forEach(l => { l.rotation.x = 1.07; l.shin.rotation.x = -0.85; }); P.reach(0, 0.12); P.reach(1, 0.12);
    const meshes = (g, not = []) => { const list = []; const walk = x => { if (not.includes(x)) return; if (x.isMesh && x.geometry.attributes.color) list.push(x); for (const c of x.children) if (!(x.isMesh && c.isMesh)) walk(c); }; walk(g); return list; };
    P.eyes.visible = true; pilot.position.set(0, 0, 0); const paint = keep(haunt(toon({ vertexColors: true, shade: 0.8, dots: 0 }), mist)), pen = keep(haunt(art.outline(0.0026, { most: 0.05 }), mist));
    const solid = ({ all, line }, parent, inked = true) => { keep(all); keep(line); const m = new T.Mesh(all, paint); parent.add(m); if (inked) { const i = new T.Mesh(line, pen); inks.push(i); m.add(i); } return m; }, inks = [];
    const body = merge(meshes(pilot, [...P.legs, P.prop, P.disc]), pilot), seated = merge(P.legs.flatMap(l => meshes(l)), pilot), straps = merge([P.straps], rig), prop = merge([P.prop], P.prop), hub = P.prop.position.clone();
    P.legs.forEach(l => { l.rotation.x = 0; l.shin.rotation.x = -0.12; }); const hips = P.legs.map(l => l.position.clone()), leg = merge(meshes(P.legs[0]), P.legs[0]);
    for (const g of [pilot, P.straps]) g.traverse(x => { if (x.isMesh) x.geometry.dispose(); }); pilot.clear(); P.straps.removeFromParent();
    const near = new T.Group(), far = new T.Group(); pilot.add(near, far); solid(body, near); const sit = solid(seated, near), run = hips.map(h => { const m = solid(leg, near); m.position.copy(h); return m; }), blades = solid(prop, near, false); blades.position.copy(hub); const risers = solid(straps, rig, false);
    // From far away: a few boxes and a ball in the right colors
    const speck = kit.join([[new T.BoxGeometry(0.62, 0.8, 0.5), me.suit, 0, 0.35, 0], [new T.IcosahedronGeometry(0.36, 1), me.helmet, 0, 0.96, 0], [new T.BoxGeometry(0.44, 0.24, 0.8), 0x4b5674, 0, -0.05, -0.45], [new T.TorusGeometry(motor.look.cage, 0.05, 3, 14), motor.look.hoop, 0, 0.42, 0.65]]); far.add(new T.Mesh(keep(speck), paint));
    const canopy = wing.canopy, lines = rig.children.find(x => x.isLineSegments), rim = canopy.children[0]; canopy.castShadow = false; for (const x of [canopy, rim]) haunt(x.material, mist); lines.material.opacity = ghost ? 0.45 : 0.6;
    // The wing with a quarter of its corners, sharing the same points
    const fine = canopy.geometry.index, ROWS = 8, cols = w.cells * 2 + 1, picks = [], rows = [0, 3, 5, 7]; for (let i = 0; i < cols - 1; i += 6) picks.push(i); picks.push(cols - 1); const coarse = [];
    for (let s = 0; s < 2; s++) for (let i = 1; i < picks.length; i++) for (let j = 1; j < rows.length; j++) { const at = (a, b) => (s * cols + picks[a]) * ROWS + rows[b], A = at(i - 1, j - 1), B = at(i, j - 1), C = at(i, j), D = at(i - 1, j); coarse.push(...(s ? [A, B, C, A, C, D] : [A, C, B, A, D, C])); }
    const rough = new T.Uint16BufferAttribute(coarse, 1), tag = o.tag === false ? null : label(me.name, ghost); if (tag) scene.add(tag);

    let shown = 1, distant = null, frame = 0, time = 0; const spot = new T.Vector3(), shape = { left: 0, right: 0, foldL: 0, foldR: 0, time: 0 };
    const f = {
      ...me, at: spot, get far() { return distant === 2; },
      show: (s, dt = 0) => {
        if (!s || !Number.isFinite(s.x + s.y + s.z)) return f.hide(); time += num(dt);
        const heading = num(s.heading), bank = num(s.bank), p = Flight.pilot({ x: s.x, y: s.y, z: s.z, heading, bank }), d = Math.hypot(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z), ground = !!s.ground, k = clamp(num(s.fade, 1), 0, 1) * shown;
        spot.set(p.x, p.y, p.z); root.visible = k > 0.03; if (tag) { tag.visible = root.visible; const high = 0.044 * Math.max(d, 9) * (camera.aspect < 1 ? 1.15 : 1); tag.position.set(p.x, d > 32 ? p.y + 8 + high * 0.5 : p.y - 1.3 - high * 0.5, p.z); tag.scale.set(high * tag.shape, high, 1); tag.material.opacity = (ghost ? 0.9 : 1) * k; }
        if (!root.visible) return;
        // Up close a ghost lets half the view through. Far off it fills in, or there'd be nothing left to see.
        mist.value.x = (ghost ? 0.66 + 0.24 * clamp((d - 18) / 50, 0, 1) : 1) * k;
        // Three ways to draw it: all of it up close, without ink lines and small parts when the state says simple, and a few boxes from far away
        const away = d > (distant === 2 ? NEAR - 5 : NEAR), level = away ? 2 : s.simple ? 1 : 0; if (level !== distant) { distant = level; near.visible = !away; far.visible = away; blades.visible = risers.visible = rim.visible = !level; for (const x of inks) x.visible = !level; canopy.geometry.setIndex(level ? rough : fine); } lines.visible = d < 90;
        rig.position.copy(spot); rig.rotation.set(0, -heading, -bank); pilot.rotation.set(num(s.pitch) * 1.2 * (ground ? 0.3 : 1) - (s.crashed ? 1.35 : 0) + (ground ? 0.1 : 0.12), 0, -num(s.swing) * 1.3);
        const rise = clamp(num(s.rise, 1), 0, 1.2), limp = ground ? clamp(1 - rise, 0, 1) * 0.35 : 0; wing.tilt(s.crashed ? -1.1 : ground ? (1 - rise) * 1.5 : clamp(-num(s.climbAngle) * 0.3, -0.5, 0.6));
        if (!away || frame++ % 3 === 0) { shape.left = clamp(num(s.left), 0, 1); shape.right = clamp(num(s.right), 0, 1); shape.foldL = clamp(num(s.foldL), limp, 1); shape.foldR = clamp(num(s.foldR), limp, 1); shape.time = time; wing.shapeWing(shape); }
        if (away) return;
        sit.visible = !ground; const stride = num(s.speed) > 0.4, pace = time * (5 + num(s.speed)); run.forEach((m, i) => { m.visible = ground; if (ground) m.rotation.x = stride ? 0.1 + Math.sin(pace + i * Math.PI) * 0.7 : 0; });
        blades.rotation.z -= s.crashed ? 0 : (6 + num(s.throttle, 0.4) * 40) * num(dt);
      },
      fade: k => { shown = clamp(num(k, 1), 0, 1); }, hide: () => { root.visible = false; if (tag) tag.visible = false; },
      say: (text, secs) => Comic.bubble(String(text), () => ({ x: spot.x, y: spot.y + 1.6, z: spot.z }), secs),
      remove: () => { if (!live.delete(f)) return; root.removeFromParent(); for (const x of trash) x.dispose(); for (const x of [canopy, lines]) { x.geometry.dispose(); x.material.map?.dispose(); x.material.dispose(); } rim.material.dispose(); if (tag) { tag.removeFromParent(); tag.material.map.dispose(); tag.material.dispose(); } }
    };
    f.hide(); live.add(f); return f;
  };
  return { add, get all() { return [...live]; } };
};
