// The wing: its shape, its artwork and its lines. What each wing looks like comes from gear/wings.js.
// size: how fine its picture is, 1 for the player and less for others (flyers.js).
globalThis.makeWing = ({ T, art, toon, smooth, INK_CSS }, rig, RISER, size = 1) => {
  // Wing: an elliptical sail swept back at the tips, with the front edge ballooning between the ribs. Its back edge
  // pulls down with each toggle. CH and TH: how far back each row of points is, and how thick the wing is there.
  const CH = [0, 0.014, 0.06, 0.17, 0.36, 0.6, 0.82, 1], TH = [0, 0.042, 0.082, 0.118, 0.122, 0.085, 0.042, 0], ROWS = CH.length, { LIFT } = Flight;
  const NOSE_UP = 0.46;   // tips the front edge up more than on a real wing, so you see the sunny top and its artwork from behind
  const HINGE = 0.66;   // how far out the big ears fold, 0 the middle to 1 the tip
  const taperAt = u => Math.sqrt(1 - 0.9 * u * u);
  let canopy, lines, wing;

  // The sail's artwork: top surface in the upper half of the picture, underside in the lower half, front edge first
  // One picture is kept per wing; painting the wing (gear/paint.js) makes a new look, and so a new picture
  const sails = {}, sail = w => (sails[w.name]?.look === w ? sails[w.name] : sails[w.name] = { look: w, art: sew(w) }).art, sew = w => {
    const W = 2048 * size, H = 256 * size, c = document.createElement('canvas'); c.width = W; c.height = H * 2; const g = c.getContext('2d'), cell = W / w.cells, dark = !!w.logo;   // a black sail shows its cells by their shine, not their shade
    for (const under of [0, 1]) {
      g.save(); g.beginPath(); g.rect(0, under * H, W, H); g.clip(); g.translate(W / 2, under * H);
      g.fillStyle = w.colors[0]; g.fillRect(-W / 2, 0, W, H);
      for (const side of [-1, 1]) for (const [color, ...corners] of w.panels) { g.fillStyle = w.colors[color]; g.beginPath(); for (const [u, v] of corners) g.lineTo(side * u * W / 2, v * H); g.fill(); }
      // The name goes on both sides, where a wing carries its maker's name, reading the right way up from behind
      if (w.logo) logos(g, w, W, H, under);
      else { g.save(); g.translate(0, H * 0.42); g.fillStyle = w.colors[w.lettering]; g.font = `italic 700 ${H * 0.4}px Figtree, system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.scale(1.25, under ? -1 : 1); g.fillText(w.name.toUpperCase(), 0, 0, W * (w.cells > 50 ? 0.17 : 0.3)); g.restore(); }
      // A front edge band, then the shading of each puffed cell and the seam at each rib
      g.fillStyle = w.colors[3]; g.fillRect(-W / 2, 0, W, H * (under ? 0.05 : 0.1));
      for (let i = 0; i < w.cells; i++) {
        const x = i * cell - W / 2, fade = g.createLinearGradient(x, 0, x + cell, 0), out = Math.abs((i + 0.5) / w.cells * 2 - 1);
        for (const [at, a] of [[0, 0.3], [0.28, 0.05], [0.5, 0], [0.72, 0.05], [1, 0.3]]) fade.addColorStop(at, dark ? `rgba(160,170,195,${(0.3 - a) * 0.3})` : `rgba(34,48,74,${a})`);
        g.fillStyle = fade; g.fillRect(x, 0, cell, H); g.fillStyle = dark ? 'rgba(10,11,14,.7)' : 'rgba(34,48,74,.5)'; g.fillRect(x - 1, 0, 2.5, H);
        if (under && out < 0.84) { g.fillStyle = INK_CSS; g.beginPath(); g.ellipse(x + cell / 2, H * 0.075, cell * 0.4, H * 0.045, 0, 0, 7); g.fill(); }   // the mouths that let the air in
      }
      g.fillStyle = 'rgba(34,48,74,.55)'; g.fillRect(-W / 2, H - 5, W, 5); g.restore();
    }
    return c;
  };
  // A sponsor's artwork, kept in its true shape on the finished sail, whose picture is stretched more one way than the other
  const logos = (g, w, W, H, under) => {
    const wide = (W / w.span) / (H / w.chord); g.fillStyle = w.colors[w.lettering];
    for (const [name, u, v, tall] of under && w.under || w.logo) { const L = DARKSIDE[name], k = H * tall / L.h; g.save(); g.translate(u * W / 2, v * H); g.scale(k * wide, under ? -k : k); g.translate(-L.w / 2, -L.h / 2); g.fill(new Path2D(L.d), 'evenodd'); g.restore(); }
  };
  // The wing laid out flat, for the menu
  const wingPicture = w => {
    w = Paint.look(w);
    const art = sail(w), c = document.createElement('canvas'), W = 560, H = 150, wide = W - 12, deep = wide * w.chord / w.span * 0.72; c.width = W; c.height = H; const g = c.getContext('2d'), y0 = (H - deep) / 2;
    const edge = x => { const u = Math.max(-1, Math.min(1, (x - 6) / wide * 2 - 1)), h = deep * taperAt(u); return [y0 + (deep - h) * 0.72, h]; };
    g.fillStyle = INK_CSS; for (let x = 3; x < W - 3; x++) { const [y, h] = edge(x); g.fillRect(x, y - 3, 1, h + 6); }
    for (let x = 6; x < W - 6; x++) { const [y, h] = edge(x); g.drawImage(art, (x - 6) / wide * art.width, 0, Math.max(1, art.width / wide), art.height / 2, x, y, 1.2, h); }
    return c.toDataURL();
  };

  // worn: already dressed in its paint, for wings that aren't the player's
  const setWing = (w, worn) => {
    if (!worn) w = Paint.look(w); if (wing === w) return; wing = w;
    for (const o of [canopy, lines]) if (o) { rig.remove(o); o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); }
    const cols = w.cells * 2 + 1, geo = new T.BufferGeometry(), uv = [], index = [];
    for (let s = 0; s < 2; s++) for (let i = 0; i < cols; i++) for (let j = 0; j < ROWS; j++) {
      uv.push(i / (cols - 1), 1 - (s + Math.max(0.004, Math.min(0.996, CH[j]))) / 2);
      if (i && j) { const D = (s * cols + i - 1) * ROWS + j, A = D - 1, B = A + ROWS, C = D + ROWS; index.push(...(s ? [A, B, C, A, C, D] : [A, C, B, A, D, C])); }
    }
    for (const name of ['position', 'normal']) geo.setAttribute(name, new T.BufferAttribute(new Float32Array(cols * ROWS * 2 * 3), 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(index);
    const map = new T.CanvasTexture(sail(w)); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
    // You mostly see it from below with the sun shining through, so its shade is light
    canopy = new T.Mesh(geo, toon({ map, side: T.DoubleSide, shade: 0.24, dots: 0 })); canopy.frustumCulled = false; canopy.castShadow = true;
    const rim = new T.Mesh(geo, art.outline(0.0026, { normals: true, most: 0.05 })); rim.frustumCulled = false; canopy.add(rim);

    // Lines: rows A, B and C spread out from the risers and fork on the way up; the brake lines fan out to the back edge.
    // Each is [end, end]; an end is a riser { x, y, z }, a point on the sail { col, row }, or a fork { from, to: [points] }.
    const list = [], half = w.cells / 2, tint = [], COLOR = w.lines.map(c => new T.Color(c));
    for (const d of [-1, 1]) for (const [row, z, forks, each, brake] of [[2, -0.1, 3, 3, 0], [4, 0, 3, 3, 0], [5, 0.1, 3, 3, 0], [7, 0.16, 3, 3, 1]]) {
      const from = { x: d * (RISER[0] + brake * 0.05), y: RISER[1] - brake * 0.1, z }, rib = k => 2 * Math.round(half + d * half * (0.06 + 0.9 * k / (forks * each - 1)));
      for (let f = 0; f < forks; f++) { const to = Array.from({ length: each }, (_, k) => ({ col: rib(f * each + k), row })), fork = { from, to, at: new T.Vector3() }; list.push([from, fork, brake], ...to.map(p => [fork, p, brake])); }
    }
    for (const [, , brake] of list) for (let k = 0; k < 2; k++) tint.push(COLOR[brake].r, COLOR[brake].g, COLOR[brake].b);
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(list.length * 6), 3)); lg.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
    lines = new T.LineSegments(lg, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6 })); lines.frustumCulled = false; lines.userData.list = list;
    rig.add(canopy, lines); shapeWing({ left: 0, right: 0, foldL: 0, foldR: 0, time: 0 });
  };
  const shapeWing = ({ left: L, right: R, foldL: FL, foldR: FR, ears: E = 0, time }) => {
    const { position, normal } = canopy.geometry.attributes, p = position.array, n = normal.array, cols = wing.cells * 2 + 1, under = cols * ROWS * 3, rad = Flight.wingRadius(wing);
    for (let i = 0; i < cols; i++) {
      const u = i / (cols - 1) * 2 - 1, out = Math.abs(u), f = (u < 0 ? FL : FR) * smooth(0.05, 0.75, out), arc = (u * 1.02 + Math.sign(u) * 0.1 * smooth(0.86, 1, out)) * (1 - 0.5 * f), chord = wing.chord * taperAt(u);
      const pull = (u < 0 ? L : R) * Math.min(1, out * 2.2 + 0.15), sin = Math.sin(arc), cos = Math.cos(arc), puffed = i % 2 ? 1 : 0.8;
      // Big ears: past the hinge the tip hangs straight down from the wing, trailing back and fluttering
      const tip = E ? E * smooth(0, 0.16, out - HINGE) : 0, edge = Math.sign(u) * HINGE * 1.02, hang = tip * (Math.abs(arc) - HINGE * 1.02) * rad, tx = Math.sin(edge) * rad - Math.sin(arc) * rad, ty = Math.cos(edge) * rad - Math.cos(arc) * rad;
      for (let j = 0; j < ROWS; j++) {
        const back = CH[j], down = pull * Math.max(0, back - 0.4) ** 1.4 * wing.chord * 0.95, flap = f ? f * Math.sin(time * 19 + i * 0.9 + j) * 0.22 : 0, base = rad - down - f * 2.6 + flap, bulge = TH[j] * chord * puffed * (1 - 0.6 * f), tilt = (0.5 - back) * chord * NOSE_UP;
        const z = (back - 0.62) * chord + 0.27 * wing.chord - 0.15 - (i % 2 ? 0.05 * (1 - Math.min(1, back * 12)) : 0) - pull * back * 0.15 + f * 0.9 + flap, nose = j === 0 ? -1 : j === ROWS - 1 ? 1 : j === 1 ? -0.6 : 0;
        for (let s = 0, k = (i * ROWS + j) * 3; s < 2; s++, k += under) {
          const r = base + (s ? -0.3 * bulge : bulge) + tilt, face = (s ? -1 : 1) * (1 - Math.abs(nose));
          p[k] = sin * r + tip * tx * 0.8; p[k + 1] = LIFT - rad + cos * r + tip * ty * 0.8 - hang * 0.75; p[k + 2] = z + (tip ? hang * 0.22 + Math.sin(time * 15 + i * 0.7) * 0.07 * tip : 0); n[k] = sin * face; n[k + 1] = cos * face; n[k + 2] = nose;
        }
      }
    }
    position.needsUpdate = normal.needsUpdate = true;
    const l = lines.geometry.attributes.position, a = l.array; let k = 0;
    const put = e => { if (e.at) e = e.at; if (e.col == null) { a[k++] = e.x; a[k++] = e.y; a[k++] = e.z; } else { const q = under + (e.col * ROWS + e.row) * 3; a[k++] = p[q]; a[k++] = p[q + 1]; a[k++] = p[q + 2]; } };
    for (const [from, to] of lines.userData.list) {
      if (to.at) { to.at.set(0, 0, 0); for (const e of to.to) { const q = under + (e.col * ROWS + e.row) * 3; to.at.x += p[q]; to.at.y += p[q + 1]; to.at.z += p[q + 2]; } to.at.multiplyScalar(0.62 / to.to.length); to.at.x += from.x * 0.38; to.at.y += from.y * 0.38; to.at.z += from.z * 0.38; }
      put(from); put(to);
    }
    l.needsUpdate = true;
  };
  const tilt = angle => { canopy.rotation.x = lines.rotation.x = angle; };
  // For fire: a place on the top surface (u: -1 left tip to 1 right tip, row: 0 front to 7 back), how burnt it looks, and gone altogether
  const spot = (u, row, into) => { const k = (Math.round((u + 1) / 2 * wing.cells * 2) * ROWS + row) * 3, p = canopy.geometry.attributes.position.array; return into.set(p[k], p[k + 1], p[k + 2]); };
  const char = k => canopy.material.color.setRGB(1 - k * 0.62, 1 - k * 0.7, 1 - k * 0.7), vanish = gone => { canopy.visible = lines.visible = !gone; };
  return { setWing, shapeWing, wingPicture, tilt, spot, char, vanish, get canopy() { return canopy; }, get gone() { return !canopy.visible; } };
};
