// The pilot and motor. Returns P, whose parts world.js moves: legs[i].shin and arms[i].fore bend at the knee and elbow, and
// head turns (hat is a group inside it, or null). P.dress(player, motor) rebuilds every part in place, so always read them
// from P. Who the pilots are comes from player/avatars.js, and what the motor looks like from gear/motors.js.
globalThis.makePilot = ({ T, art, toon, join, INK }) => {
  const rig = new T.Group(), pilot = new T.Group(); rig.rotation.order = pilot.rotation.order = 'YXZ'; rig.add(pilot);
  const PALE = 0xfbf0d9, METAL = 0x9a9fa8, HOT = 0xd9573f, TROUSERS = 0x4b5674, HEAD = 0.96, cap = (r, l) => new T.CapsuleGeometry(r, l, 4, 10), tube = (r, l, n = 8) => new T.CylinderGeometry(r, r, l, n), slab = (x, y, z) => new T.BoxGeometry(x, y, z), ball = (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b);
  const glossy = toon({ vertexColors: true, shade: 0.8, dots: 0 }), wire = toon({ vertexColors: true, shade: 0.4, dots: 0 }), ink = art.outline(0.0026, { most: 0.05 });
  const RISER = [0.42, 1.32], P = { rig, pilot, RISER, legs: [], arms: [], hat: null };
  // Everything solid gets an ink line: the same shape again, a touch bigger and inside out
  const solid = (parts, parent, shadow = true) => { const o = new T.Mesh(join(parts), glossy); o.castShadow = shadow; o.add(new T.Mesh(o.geometry, ink)); parent.add(o); return o; };
  const group = (parent, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };

  // Shapes for heads. Most sit on the surface of the head: a turn to the side, a tilt up, and how far they stick out.
  const R = 0.3, on = (a, p, r) => [Math.sin(a) * Math.cos(p) * r, Math.sin(p) * r, -Math.cos(a) * Math.cos(p) * r];
  const shapes = helmet => ({
    helmet,
    ball: (r, c, a, p, out = 0) => [ball(r, 10, 8), c, ...on(a, p, R + out)],
    pill: (r, l, c, a, p, out = 0, lean = 0) => [cap(r, l), c, ...on(a, p, R + out), 0, -a, lean],
    spike: (r, l, c, a, p) => { const g = new T.ConeGeometry(r, l, 7); g.translate(0, l * 0.4, 0); const [x, y, z] = on(a, p, R - 0.02); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(x, y, z).normalize())); return [g, c, x, y, z]; },
    beak: (r, l, c, a, p) => { const g = new T.ConeGeometry(r, l, 10); g.scale(1, 1, 0.5); g.translate(0, l * 0.4, 0); g.rotateX(-Math.PI / 2 - 0.12); return [g, c, ...on(a, p, R - 0.03)]; },
    ring: (r, w, a, p, out) => [new T.TorusGeometry(r, w, 6, 18), INK, ...on(a, p, R + out), 0, -a, 0],
    frame: (w, h, t, a, p, out) => { const g = new T.TorusGeometry(w * 0.68, t, 4, 4); g.rotateZ(Math.PI / 4); g.scale(1, h / w, 1); return [g, INK, ...on(a, p, R + out), 0, -a * 0.6, 0]; },
    smile: (r, a, p, out = 0.004) => { const g = new T.TorusGeometry(r, 0.014, 5, 12, Math.PI * 0.8); g.rotateZ(Math.PI * 1.1); g.translate(0, r * 0.7, 0); return [g, INK, ...on(a, p, R + out), 0, -a, 0]; },
    block: (w, h, d, c, x, y, z) => [slab(w, h, d), c, x, y, z], stick: (r, l, c, x, y, z, rx = Math.PI / 2) => [new T.CylinderGeometry(r * (rx ? 1 : 0.82), r, l, 14), c, x, y, z, rx], dab: (r, c, x, y, z) => [ball(r, 6, 5), c, x, y, z],
    disc: (r, h, c, x, y, z) => [new T.CylinderGeometry(r, r, h, 20), c, x, y, z], loose: (r, l, c, x, y, z, rx) => [cap(r, l), c, x, y, z, rx],
    // For a cap in place of a helmet: the crown (how far down it comes, as a share of pi), the brim (worn backwards), ear cups, sunglasses, and a triangle with an eye in it
    dome: (r, down, c) => [new T.SphereGeometry(r, 20, 8, 0, Math.PI * 2, 0, Math.PI * down), c, 0, 0, 0],
    bill: c => { const g = new T.CylinderGeometry(0.2, 0.2, 0.028, 18); g.scale(1.1, 1, 1.05); return [g, c, 0, 0.1, 0.36, 0.22]; },
    cup: (d, c, middle) => [[tube(0.1, 0.1, 12), c, d * 0.32, -0.03, 0, 0, 0, Math.PI / 2], [tube(0.06, 0.12, 12), middle, d * 0.33, -0.03, 0, 0, 0, Math.PI / 2]],
    lens: (w, h, c, a, p, out) => { const g = new T.CylinderGeometry(w * 0.62, w * 0.7, 0.05, 4); g.rotateY(Math.PI / 4); g.rotateX(-Math.PI / 2); g.scale(1, h / w, 1); return [g, c, ...on(a, p, R + out), 0, -a * 0.7, 0]; },
    sign: (r, c, a, p, out) => { const g = new T.TorusGeometry(r, 0.016, 4, 3), e = ball(0.032, 8, 6); g.rotateZ(Math.PI / 2); e.scale(1.5, 1, 0.5); e.translate(0, -0.012, 0); for (const s of [g, e]) { s.rotateX(-p); s.rotateY(Math.PI - a); } const at = on(a, p, R + out); return [[g, c, ...at], [e, c, ...at]]; },
    pair: f => [-1, 1].flatMap(d => { const o = f(d); return Array.isArray(o[0]) ? o : [o]; })
  });
  const buildHead = (who, player) => {
    const head = P.head = group(pilot, 0, HEAD, -0.03), h = shapes(player.helmet), bright = new T.Color(player.helmet).getHSL({}).l > 0.8, stripe = bright ? HOT : PALE, two = (x, y, z, c) => c.set(Math.abs(x) < 0.05 ? stripe : player.helmet), front = Math.PI * 1.5, open = Math.PI * 0.4;
    // The hat is whatever flies off: the whole helmet for most, and it stays put on someone whose head goes instead
    const shell = who.shell ? who.shell(h) : [[new T.SphereGeometry(0.335, 20, 7, 0, Math.PI * 2, 0, Math.PI * 0.36), two, 0, 0, 0], [new T.SphereGeometry(0.335, 16, 6, front + open, Math.PI * 2 - open * 2, Math.PI * 0.36, Math.PI * 0.3), two, 0, 0, 0],
      ...h.pair(d => [[tube(0.1, 0.1, 12), INK, d * 0.32, -0.03, 0, 0, 0, Math.PI / 2], [tube(0.06, 0.12, 12), stripe, d * 0.33, -0.03, 0, 0, 0, Math.PI / 2]]), ...(who.hat?.(h) || [])];
    solid([[ball(R, 20, 14), who.skin, 0, 0, 0], ...who.head(h), ...(who.pops === 'head' ? shell : [])], head, who.pops === 'head');   // under a hat, the hat's shadow will do
    if (who.pops !== 'head') { P.hat = group(head, 0, 0, 0); solid(shell, P.hat); }
    // Eyes are apart so they can blink. From behind nobody sees them, so they aren't drawn in flight.
    const { r = 0.078, yaw = 0.36, pitch = 0.05, dark, glow } = who.eye || {}, eyes = P.eyes = group(head, 0, Math.sin(pitch) * R, 0), at = (d, a, out) => { const [x, , z] = on(d * a, pitch, R + out); return [x, 0, z]; };
    eyes.add(new T.Mesh(join(h.pair(d => glow ? [[ball(r), glow, ...at(d, yaw, 0.07)]] : dark ? [[ball(r), INK, ...at(d, yaw, 0.005)], [ball(r * 0.36, 6, 5), 0xffffff, at(d, yaw, 0.045)[0] - 0.012, 0.016, at(d, yaw, 0.045)[2]]]
      : [[ball(r), 0xffffff, ...at(d, yaw, 0)], [ball(r * 0.5, 10, 8), INK, ...at(d, yaw - 0.05, r * 0.68)], [ball(r * 0.17, 6, 5), 0xffffff, at(d, yaw, r)[0] - 0.014, 0.018, at(d, yaw, r * 1.14)[2]]])), glossy)); eyes.children[0].add(new T.Mesh(eyes.children[0].geometry, ink)); eyes.visible = false;
  };
  // A white light strip around the cage, for flying at night, like the LED kits real pilots tape to the hoop: always lit all the way
  // around, with two bright streaks and fading tails chasing each other. A thin tube, and its glow on a flat ring behind it, in one draw.
  // It comes up with the headlamp (mdLamp), and world.js hides it in daylight.
  const strip = new T.ShaderMaterial({ uniforms: { clock: art.clock }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec2 off;varying vec2 r;void main(){r=off;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    // r.x runs across the strip, r.y once around it. tail is 1 at the front of a streak and fades to 0 behind it.
    fragmentShader: 'uniform float mdLamp,clock;varying vec2 r;void main(){float tail=1.-fract(r.y*2.+clock*1.7),hot=pow(tail,1.7)*smoothstep(0.,.05,1.-tail),core=1.-smoothstep(.10+.12*hot,.17+.14*hot,abs(r.x)),glow=pow(max(0.,1.-abs(r.x)),2.2)*(.12+1.1*hot);gl_FragColor=vec4(mix(vec3(.80,.90,1.)*glow,mix(vec3(.40,.46,.60),vec3(1.),min(1.,hot*1.25)),core),max(core*.92,glow*.35))*mdLamp;}' }); strip.glows = true;
  const lights = (cage, y) => {
    const WIDE = 0.34, N = 64, p = [], off = [], index = []; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, k = i * 3; for (const o of [-1, 0, 1]) { p.push(Math.cos(a) * (cage + o * WIDE), y + Math.sin(a) * (cage + o * WIDE), 0.82); off.push(o, i / N); } if (i) index.push(k - 3, k, k - 2, k - 2, k, k + 1, k - 2, k + 1, k - 1, k - 1, k + 1, k + 2); }
    const tube = new T.TorusGeometry(cage, 0.045, 5, N), from = p.length / 3, t = tube.attributes.position; for (let i = 0; i < t.count; i++) { p.push(t.getX(i), y + t.getY(i), 0.82 + t.getZ(i)); off.push(0, (i % (N + 1)) / N); } index.push(...Array.from(tube.index.array, i => i + from)); tube.dispose();
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('off', new T.Float32BufferAttribute(off, 2)); g.setIndex(index); const o = new T.Mesh(g, strip); o.renderOrder = 6; o.frustumCulled = false; return o;
  };
  const buildMotor = ({ cage, hoop, tank, engine, blades, tip }) => {
    const y = 0.42, small = cage * 0.52;
    const net = new T.Mesh(join([
      [new T.TorusGeometry(cage, 0.03, 6, 44), hoop, 0, y, 0.56], [new T.TorusGeometry(cage, 0.022, 6, 44), hoop, 0, y, 0.78], [new T.TorusGeometry(small, 0.014, 5, 32), hoop, 0, y, 0.56],
      ...Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2; return [tube(0.012, cage * 0.86, 4), hoop, Math.cos(a) * cage * 0.57, y + Math.sin(a) * cage * 0.57, 0.56, 0, 0, a + Math.PI / 2]; }),
      ...Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2 + 0.39; return [tube(0.016, 0.22, 4), hoop, Math.cos(a) * cage, y + Math.sin(a) * cage, 0.67, Math.PI / 2]; })
    ]), wire); pilot.add(net);   // the cage stays thin, with no outline, so you can see the pilot through it
    if (T === THREE) pilot.add(P.lights = lights(cage, y));   // the player's own cage only, not other pilots (flyers.js)
    const long = cage * 0.79; P.prop = new T.Mesh(join(Array.from({ length: blades }, (_, i) => { const a = i / blades * Math.PI * 2; return [slab(long, 0.11, 0.025), (x, y, z, c) => c.set(x > long * 0.32 ? tip : INK), Math.cos(a) * long * 0.52, Math.sin(a) * long * 0.52, 0, 0.35, 0, a]; })), glossy); P.prop.add(new T.Mesh(P.prop.geometry, ink)); P.prop.position.set(0, y, 0.68); pilot.add(P.prop);
    P.disc = new T.Mesh(new T.CircleGeometry(cage * 0.86, 32), haze); P.disc.position.set(0, y, 0.7); pilot.add(P.disc);
    const big = cage / 0.86;
    return [[slab(0.34 * big, 0.34 * big, 0.2), METAL, 0, 0.5, 0.42], ...[0, 1, 2, 3].map(i => [tube(0.15 * big, 0.025, 12), 0xc9cdd2, 0, 0.62 + i * 0.05, 0.44]), [tube(0.11 * big, 0.24), engine, 0, 0.5, 0.6, Math.PI / 2],
      [cap(0.07 * big, 0.34), 0xb7bcc4, 0.27, 0.48, 0.46, 0, 0, 0.25], [cap(0.12, 0.3), tank, 0, 0.14, 0.42, 0, 0, Math.PI / 2]];
  };
  // A sponsor's logo printed on the chest, wrapped around the body
  const prints = {}, print = name => {
    const L = DARKSIDE[name], tall = 0.36, R = 0.257, wide = tall * L.w / L.h / R, g = new T.CylinderGeometry(R, R, tall, 14, 1, true, Math.PI - wide / 2, wide); g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.012), 3));   // on other pilots (flyers.js) it's plain shirt
    const o = new T.Mesh(g, prints[name] ||= (() => { const c = document.createElement('canvas'); c.width = L.w; c.height = L.h; const x = c.getContext('2d'); x.fillStyle = '#f4f3ee'; x.fill(new Path2D(L.d), 'evenodd'); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }); })());
    o.position.set(0, 0.5, 0); return o;
  };
  const haze = new T.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.18, side: T.DoubleSide, depthWrite: false });
  let worn = '';
  P.dress = (player = Player.get(), motor = Object.values(GEAR.motors)[0]) => {
    const fit = Avatar.get(player.avatar).outfit || {}; player = { ...player, helmet: fit.helmet || player.helmet, suit: fit.suit || player.suit }; const web = fit.harness || INK;
    const now = [player.avatar, player.helmet, player.suit, motor.name].join(); if (now === worn) return; worn = now;
    for (const g of [pilot, P.straps]) g?.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); pilot.clear(); P.straps?.removeFromParent(); P.wader = null;
    const who = P.who = Avatar.get(player.avatar), suit = player.suit, trim = fit.trim || (new T.Color(suit).getHSL({}).h < 0.08 ? 0xf2b632 : HOT); P.hat = null;
    solid([
      [cap(0.25, 0.42), (x, y, z, c) => c.set(Math.abs(y - 0.06) < 0.09 && !fit.shirt ? trim : suit), 0, 0.36, 0], [tube(0.1, 0.16), who.skin, 0, 0.7, -0.02],
      ...(fit.shirt ? [-1, 1].map(d => [slab(0.07, 0.62, 0.05), web, d * 0.225, 0.42, -0.15, 0, d * -0.75, 0]).concat([[slab(0.44, 0.06, 0.05), web, 0, 0.24, -0.235]]) : [[slab(0.09, 0.62, 0.05), web, -0.15, 0.4, -0.235], [slab(0.09, 0.62, 0.05), web, 0.15, 0.4, -0.235], [slab(0.4, 0.07, 0.05), web, 0, 0.42, -0.24]]),
      [slab(0.56, 0.16, 0.56), web, 0, 0.03, -0.12], [slab(0.52, 0.5, 0.12), web, 0, 0.3, 0.2], ...buildMotor(motor.look)
    ], pilot);
    if (fit.shirt) pilot.add(print(fit.shirt));
    buildHead(who, player);
    // Legs bend at the knee, arms at the elbow
    const goose = who === Avatar.CAST.gerald, bone = who === Avatar.CAST.mort, hand = goose || bone ? who.skin : web, boot = goose ? 0xf29a2e : fit.boot || trim, trousers = fit.trousers || TROUSERS;
    P.legs = [-0.14, 0.14].map(x => { const l = group(pilot, x, 0, -0.18); solid([[cap(0.105, 0.3), trousers, 0, -0.2, 0]], l); l.shin = group(l, 0, -0.42, 0); solid([[cap(0.085, 0.28), trousers, 0, -0.2, 0], [slab(goose ? 0.24 : 0.15, goose ? 0.06 : 0.13, goose ? 0.4 : 0.34), boot, 0, -0.42 - (goose ? 0.05 : 0), -0.07], ...(goose ? [] : [[slab(0.16, 0.05, 0.36), web, 0, -0.5, -0.07]])], l.shin); return l; });
    // A bigger boot for dragging a foot on the water (world.js), so it shows from the flying camera. Built when first asked for: other flyers never need it.
    P.wade = () => {
      const w = P.wader = group(pilot, 0, 0, 0); w.visible = false;
      solid(goose ? [[slab(0.5, 0.09, 0.62), boot, 0, 0.06, -0.2], ...[-0.2, 0, 0.2].map(x => [slab(0.13, 0.1, 0.24), boot, x, 0.065, -0.56, 0, -x * 1.4, 0]), [tube(0.09, 0.3), boot, 0, 0.2, 0.02]]
        : [[slab(0.32, 0.22, 0.7), boot, 0, 0.18, -0.14], [slab(0.35, 0.09, 0.76), web, 0, 0.05, -0.14], [new T.CylinderGeometry(0.2, 0.17, 0.32, 12), boot, 0, 0.36, 0.05], [new T.CylinderGeometry(0.225, 0.225, 0.09, 12), fit.boot ? 0x4a4a52 : PALE, 0, 0.52, 0.05]], w, false);
    };
    P.arms = [-1, 1].map(s => { const a = group(pilot, s * 0.31, 0.62, -0.02); solid([[cap(0.08, 0.24), suit, 0, 0.16, 0]], a); a.fore = group(a, 0, 0.33, 0); solid([[cap(0.065, 0.22), suit, 0, 0.15, 0], [ball(0.085, 8, 6), hand, 0, 0.33, 0], [slab(0.18, 0.035, 0.05), fit.toggle || HOT, 0, 0.37, 0]], a.fore, false); return a; });
    P.cords = [0, 1].map(() => { const c = new T.Mesh(cord, wire); pilot.add(c); return c; });
    // Risers: three straps a side, from the harness up to where the lines begin
    P.straps = solid([-1, 1].flatMap(d => [-0.1, 0, 0.1].map((z, i) => [slab(0.05, 0.68, 0.03), [fit.strap || HOT, web, web][i], d * 0.36, 1.01, z - 0.02, z * 0.9, 0, -d * 0.2])), rig, false);
  };
  // Hands on the toggles. Each hand starts just under the pulley on its riser and comes straight down past the ear and the
  // ribs to the hip, with the elbow folding out and back. pull runs from 0 (hands up) to 1 (buried). The cord follows it.
  const cord = new T.CylinderGeometry(0.011, 0.011, 1, 5); cord.setAttribute('color', new T.BufferAttribute(new Float32Array(cord.attributes.position.count * 3).fill(0.12), 3));
  const BONE = 0.33, UP = [0.43, 1.2, -0.1], DOWN = [0.5, 0.08, -0.08], hand = new T.Vector3(), pulley = new T.Vector3(), way = new T.Vector3(), pole = new T.Vector3(), side = new T.Vector3(), across = new T.Vector3(), elbow = new T.Vector3(), turn = new T.Matrix4(), unlean = new T.Quaternion(), upper = new T.Quaternion();
  const along = (q, y) => { across.crossVectors(y, side); turn.makeBasis(across, y, side); return q.setFromRotationMatrix(turn); };   // a bone lies along its own y
  P.reach = (i, pull, holding = true) => {
    const d = i ? 1 : -1, a = P.arms[i], k = 1 - (1 - Math.max(0, Math.min(1, pull))) ** 1.35, c = P.cords[i];
    unlean.copy(pilot.quaternion).invert(); pulley.set(d * (RISER[0] + 0.05), RISER[1] - 0.1, 0.16).applyQuaternion(unlean);   // the risers don't lean with the body
    hand.set(d * (UP[0] + (DOWN[0] - UP[0]) * k), UP[1] + (DOWN[1] - UP[1]) * k, UP[2] + (DOWN[2] - UP[2]) * k - Math.sin(k * Math.PI) * 0.1);
    way.copy(hand).sub(a.position); const long = Math.min(way.length(), BONE * 1.98); way.normalize(); pole.set(d * 0.75, -0.5, 0.15); side.crossVectors(way, pole).normalize(); pole.crossVectors(side, way);
    elbow.copy(way).multiplyScalar(long / 2).addScaledVector(pole, Math.sqrt(BONE * BONE - long * long / 4)); hand.copy(way).multiplyScalar(long);
    along(a.quaternion, elbow.normalize()); elbow.multiplyScalar(BONE); along(upper, way.copy(hand).sub(elbow).normalize()); a.fore.quaternion.copy(a.quaternion).invert().multiply(upper);
    c.visible = holding; if (holding) { hand.add(a.position); way.copy(pulley).sub(hand); c.scale.y = way.length(); c.position.copy(hand).addScaledVector(way, 0.5); c.quaternion.setFromUnitVectors(pole.set(0, 1, 0), way.normalize()); }
  };
  // Small signs of life for the menu: looking around, blinking, and a wave when a new pilot steps up
  P.greet = 0;
  P.idle = (time, dt) => {
    P.eyes.visible = true; P.eyes.scale.y = time % 3.7 < 0.12 || (time + 0.3) % 9 < 0.1 ? 0.1 : 1; P.head.rotation.set(Math.sin(time * 0.9) * 0.05, Math.sin(time * 0.55) * 0.28, Math.sin(time * 0.7) * 0.06);
    P.greet = Math.max(0, P.greet - dt); if (P.greet) { P.cords[0].visible = false; const k = Math.min(1, P.greet * 3, (1.6 - P.greet) * 5); P.arms[0].rotation.set(-0.5, 0, 0.35 + 0.75 * k); P.arms[0].fore.rotation.set(0, 0, (0.1 + Math.sin(time * 13) * 0.45) * k); }
  };
  P.still = () => { P.eyes.visible = false; P.head.rotation.set(0, 0, 0); };
  P.dress(); return P;
};
