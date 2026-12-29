// Paint your own wing: its colors and pattern. How it flies never changes. Set colors and set patterns only, with no text or
// drawing, because other people may see it one day. Each wing keeps its own design on this device; account/ copies them.
// Paint.look(wing) gives the wing as it should be drawn. A wing nobody has painted comes back untouched.
globalThis.Paint = (() => {
  const KEY = 'sendit-paint', $ = id => document.getElementById(id), INK = '#22304a', CREAM = '#fdf6e4';
  const COLORS = { [CREAM]: 'cream', '#ffcf3a': 'yellow', '#f29a2e': 'orange', '#d9482f': 'red', '#a8324a': 'crimson', '#ee7fa4': 'pink', '#a98fd0': 'lilac', '#5d4688': 'purple', '#b9d24c': 'lime', '#4f9a5b': 'green', '#2ba6a6': 'teal', '#8fc9d4': 'sky blue', '#3f6f9f': 'blue', [INK]: 'navy', '#9aa3ad': 'gray', '#3b4258': 'charcoal' };
  const PARTS = ['Sail', 'Main', 'Accent', 'Edge'];
  // Real wings are sewn from straight-edged pieces that follow the cells, so every pattern is too. Same layout as `panels` in
  // wings.js: [color number, corners...], each corner [out from the middle, back from the front], drawn on one half and mirrored.
  // The middle stays plain, where the wing's name goes.
  const slant = (color, from, wide, back) => [color, [from, 0], [from + wide, 0], [from + wide - back, 1], [from - back, 1]];
  const PATTERNS = {
    tips: ['Dipped tips', [[2, [0.5, 0], [0.58, 0], [0.72, 1], [0.64, 1]], [1, [0.62, 0], [1, 0], [1, 1], [0.76, 1]], [3, [0.88, 0], [1, 0], [1, 1], [0.95, 1]]]],
    stripes: ['Race stripes', [slant(1, 0.5, 0.16, 0.14), slant(2, 0.7, 0.07, 0.14), slant(1, 0.81, 0.04, 0.14), [3, [0.93, 0], [1, 0], [1, 1], [0.79, 1]]]],
    split: ['Two tone', [[1, [0, 0.72], [1, 0.3], [1, 1], [0, 1]], [2, [0, 0.66], [1, 0.16], [1, 0.34], [0, 0.76]]]],
    heart: ['Big middle', [[1, [0, 0], [0.62, 0], [0.4, 1], [0, 1]], [2, [0.62, 0], [0.7, 0], [0.48, 1], [0.4, 1]], [3, [0.9, 0], [1, 0], [1, 1], [0.84, 1]]]],
    rays: ['Sunrise', [[1, [0.1, 1], [0.44, 0], [0.56, 0]], [2, [0.1, 1], [0.66, 0], [0.8, 0]], [1, [0.1, 1], [0.92, 0], [1, 0], [1, 0.22]], [2, [0.1, 1], [1, 0.46], [1, 0.72]], [3, [0, 1], [0, 0.88], [0.22, 0.88], [0.3, 1]]]],
    bolt: ['Lightning', [[1, [0.5, 0], [0.7, 0], [0.56, 0.42], [0.68, 0.42], [0.36, 1], [0.46, 0.58], [0.36, 0.58]], [2, [0.74, 0], [0.8, 0], [0.66, 0.42], [0.78, 0.42], [0.46, 1], [0.6, 0.52], [0.58, 0.52]], [3, [0.9, 0], [1, 0], [1, 1], [0.8, 1]]]],
    teeth: ['Shark bite', [[1, [0.42, 1], [0.5, 0], [1, 0], [1, 1]], ...[0, 1, 2, 3, 4].map(i => [2, [0.42 + i * 0.116, 1], [0.478 + i * 0.116, 0.42], [0.536 + i * 0.116, 1]])]],
    checks: ['Checkers', [[1, [0.52, 0], [1, 0], [1, 1], [0.52, 1]], ...Array.from({ length: 12 }, (_, i) => [i % 2, i >> 1]).map(([odd, k]) => [2, ...[[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => [0.52 + (k + x) * 0.08, ((k + odd * 2) % 4 + y) / 4])])]],
    barcode: ['Barcode', [0.42, 0.5, 0.58, 0.67, 0.77, 0.88].map((u, i) => [i % 3 === 1 ? 2 : 1, [u, 0], [u + 0.02 + i * 0.018, 0], [u + 0.02 + i * 0.018, 1], [u, 1]])],
    diamonds: ['Argyle', [[1, [0.46, 0], [1, 0], [1, 1], [0.46, 1]], ...[0.46, 0.64, 0.82].map(u => [2, [u, 0.5], [u + 0.09, 0], [u + 0.18, 0.5], [u + 0.09, 1]]), ...[0.55, 0.73].map(u => [3, [u + 0.05, 0.5], [u + 0.09, 0.28], [u + 0.13, 0.5], [u + 0.09, 0.72]])]],
    arrows: ['Arrows', [0.46, 0.64, 0.82].map((u, i) => [i === 1 ? 2 : 1, [u, 0], [u + 0.1, 0], [u + 0.18, 0.5], [u + 0.1, 1], [u, 1], [u + 0.08, 0.5]])]
  };
  // Sets that look good together, for "Surprise me"
  const SETS = ['cream red orange navy', 'teal yellow cream navy', 'cream blue sky-blue navy', 'charcoal orange cream navy', 'yellow navy cream red', 'pink cream purple navy', 'sky-blue cream orange blue', 'lime charcoal cream navy', 'purple yellow pink navy', 'red cream yellow charcoal', 'cream green lime navy', 'orange crimson yellow navy', 'gray red cream charcoal', 'lilac purple cream navy', 'navy pink sky-blue cream', 'cream teal yellow blue'].map(set => set.split(' ').map(n => Object.keys(COLORS).find(c => COLORS[c] === n.replace('-', ' '))));

  // What's saved: { wing id: { pattern, colors, at } }. pattern 'own' is the wing's own layout. at: when it was painted.
  const fit = (all, now = Date.now()) => Object.fromEntries(Object.entries(all && typeof all === 'object' ? all : {}).filter(([id, d]) => Object.hasOwn(GEAR.wings, id) && !GEAR.wings[id].fixed && d && (d.plain || (d.pattern === 'own' || Object.hasOwn(PATTERNS, d.pattern)) && Array.isArray(d.colors) && d.colors.length === 4 && d.colors.every((c, i) => Object.hasOwn(COLORS, c) || c === GEAR.wings[id].colors[i])))
    .map(([id, d]) => [id, { ...(d.plain ? { plain: true } : { pattern: d.pattern, colors: [...d.colors] }), at: Math.min(now, Math.max(0, Number(d.at) || 0)) }]));
  let saved = {}; const load = () => { try { saved = fit(JSON.parse(localStorage.getItem(KEY))); } catch {} }, keep = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch {} };
  const get = id => { const d = saved[id]; return d && !d.plain ? { pattern: d.pattern, colors: [...d.colors] } : { pattern: 'own', colors: [...GEAR.wings[id].colors] }; };

  // The name stays readable whatever is behind it
  const light = c => { const [r, g, b] = [1, 3, 5].map(i => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, contrast = (a, b) => { const [x, y] = [light(a), light(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const inside = (u, v, corners) => { let odd = false; corners.forEach(([x, y], i) => { const [p, q] = corners.at(i - 1); if ((y > v) !== (q > v) && u < (p - x) * (v - y) / (q - y) + x) odd = !odd; }); return odd; };
  const at = (panels, u, v) => panels.reduce((hit, [color, ...corners]) => inside(u, v, corners) ? color : hit, 0);
  const wear = (w, { pattern, colors }) => {
    const panels = pattern === 'own' ? w.panels : PATTERNS[pattern][1], behind = colors[at(panels, 0.08, 0.42)], ok = c => contrast(c, behind) > 2.4;
    const text = [pattern === 'own' ? colors[w.lettering] : colors[3], colors[2], INK, CREAM].find(ok) || INK;
    return { ...w, colors: [...colors, text], panels, lettering: 4 };
  };
  const looks = {}, look = w => {
    const id = Object.keys(GEAR.wings).find(k => GEAR.wings[k] === w), d = id && saved[id]; if (!d || d.plain) return w;
    const key = JSON.stringify([d.pattern, d.colors]); return (looks[id]?.key === key ? looks[id] : looks[id] = { key, look: wear(w, d) }).look;
  };
  const redraw = () => { const g = globalThis.sendIt; if (g?.mode === 'menu') g.world.setWing(g.state.wing); };
  const put = (id, d) => { saved[id] = { ...d, at: Date.now() }; keep(); redraw(); News.tell('paint', id); };

  // A small flat drawing of a wing, for the pattern buttons
  const flat = (w, colors) => {
    const X = u => 60 + u * 57, taper = u => Math.sqrt(1 - 0.9 * u * u), edge = Array.from({ length: 41 }, (_, i) => i / 20 - 1), y = (u, v) => 4 + (1 - taper(u)) * 0.72 * 24 + v * taper(u) * 24, line = (v, list) => list.map(u => `${X(u).toFixed(1)} ${y(u, v).toFixed(1)}`).join('L');
    const steps = (a, b, s) => Array.from({ length: 7 }, (_, i) => { const t = i / 7, u = s * (a[0] + (b[0] - a[0]) * t); return `${X(u).toFixed(1)} ${y(u, a[1] + (b[1] - a[1]) * t).toFixed(1)}`; }).join('L');   // edges bend with the wing
    const shape = `M${line(0, edge)}L${line(1, [...edge].reverse())}Z`, sew = w.panels.map(([c, ...p]) => [1, -1].map(s => `<path fill="${colors[c]}" d="M${p.map((a, i) => steps(a, p[(i + 1) % p.length], s)).join('L')}Z"/>`).join('')).join('');
    return `<svg viewBox="0 0 120 32" aria-hidden="true"><path d="${shape}" fill="${colors[0]}"/>${sew}<path d="M${line(0.05, edge)}" fill="none" stroke="${colors[3]}" stroke-width="2.4"/><path d="${shape}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/></svg>`;
  };

  // The paint shop takes the place of the Gear page. It opens from the button beside the name of a wing you own.
  let id = null, part = 1, box, before;
  const button = wing => Progress.gearOpen(wing) && !GEAR.wings[wing].fixed ? `<button class="paintBtn" data-paint="${wing}"><i aria-hidden="true">${[0, 1, 2].map(i => `<u style="background:${get(wing).colors[i]}"></u>`).join('')}</i>Paint it</button>` : '';
  // Puts that button beside the wing's name in the menu's description of it
  const offer = (wing, about) => about.replace(/<b>.*?<\/b>/, name => `<div class="paintRow">${name}${button(wing)}</div>`);
  const shut = () => { if (!id) return; id = null; box.hidden = true; $('start').classList.remove('painting'); };
  const show = () => {
    const w = GEAR.wings[id], d = get(id), stock = saved[id] && !saved[id].plain;
    for (const b of box.querySelectorAll('[data-part]')) { const i = +b.dataset.part; b.style.setProperty('--c', d.colors[i]); b.setAttribute('aria-pressed', i === part); }
    for (const b of box.querySelectorAll('[data-color]')) b.setAttribute('aria-pressed', b.dataset.color === d.colors[part]);
    for (const b of box.querySelectorAll('[data-pattern]')) { const p = b.dataset.pattern; b.firstChild.outerHTML = flat({ panels: p === 'own' ? w.panels : PATTERNS[p][1] }, d.colors); b.setAttribute('aria-pressed', p === d.pattern); }
    box.querySelector('[data-do=undo]').disabled = !before.length; box.querySelector('[data-do=plain]').disabled = !stock;
  };
  const change = d => { before.push(saved[id] || { plain: true }); put(id, d); show(); };
  const open = wing => {
    id = wing; part = 1; before = []; const w = GEAR.wings[id];
    if (!box) { box = document.createElement('section'); box.id = 'paint'; box.setAttribute('aria-label', 'Paint this wing'); $('page-gear').after(box); box.onclick = tap; }
    box.innerHTML = `<div class="top"><b>${w.name}</b><button data-do="random">Surprise me</button><button data-do="undo">Undo</button><button class="done" data-do="done">Done</button></div>
      <div class="sews" role="group" aria-label="Pattern">${[['own', ['Original']], ...Object.entries(PATTERNS)].map(([p, [n]]) => `<button data-pattern="${p}"><svg></svg><span>${n}</span></button>`).join('')}</div>
      <div class="parts" role="group" aria-label="Part to color">${PARTS.map((n, i) => `<button data-part="${i}">${n}</button>`).join('')}</div>
      <div class="inks" role="group" aria-label="Color">${Object.entries(COLORS).map(([c, n]) => `<button data-color="${c}" style="--c:${c}" aria-label="${n}"></button>`).join('')}</div>
      <div class="end"><p>Only the looks change. It flies the same.</p><button data-do="plain">Factory paint</button></div>`;
    $('start').classList.add('painting'); box.hidden = false; box.scrollTop = 0; show();
    const row = box.querySelector('.sews'), b = row.querySelector('[aria-pressed=true]'); row.scrollLeft = b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2; box.querySelector('.done').focus({ preventScroll: true });
  };
  const tap = e => {
    const b = e.target.closest('button'); if (!b) return; const d = get(id), { part: p, color, pattern, do: act } = b.dataset;
    if (p) { part = +p; show(); }
    else if (color) { if (color !== d.colors[part]) { d.colors[part] = color; change(d); } }
    else if (pattern) { if (pattern !== d.pattern) change({ ...d, pattern }); }
    else if (act === 'random') { const any = list => list[Math.floor(Math.random() * list.length)]; let n; do n = { pattern: any(Object.keys(PATTERNS)), colors: [...any(SETS)] }; while (n.pattern === d.pattern || n.colors.join() === d.colors.join()); change(n); const c = box.querySelector(`[data-pattern=${n.pattern}]`), row = c.parentElement; row.scrollTo({ left: c.offsetLeft - (row.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' }); }
    else if (act === 'undo') { put(id, before.pop()); show(); }
    else if (act === 'plain') change({ plain: true });
    else if (act === 'done') { $('tab-gear').click(); $('specs').querySelector('.paintBtn')?.focus({ preventScroll: true }); }
  };
  globalThis.addEventListener?.('DOMContentLoaded', () => { $('specs').addEventListener('click', e => { const b = e.target.closest('[data-paint]'); if (b) open(b.dataset.paint); }); $('start').querySelector('nav').addEventListener('click', shut, true); $('start').querySelector('nav').addEventListener('keydown', shut, true); });
  News.on('start', shut); News.on('menu', shut);

  load();
  return {
    look, button, offer, PATTERNS, COLORS,
    // Someone else's wing in their own paint, or its usual colors if the paint makes no sense
    worn: (id, d) => { const ok = fit({ [id]: d })[id]; return ok && !ok.plain ? wear(GEAR.wings[id], ok) : GEAR.wings[id]; },
    // For account/: everything painted, and taking in what another phone painted. The newest paint on each wing wins.
    all: () => JSON.parse(JSON.stringify(saved)),
    merge: other => { for (const [k, d] of Object.entries(fit(other))) if (!saved[k] || d.at > saved[k].at) saved[k] = d; keep(); redraw(); if (id) show(); }
  };
})();
