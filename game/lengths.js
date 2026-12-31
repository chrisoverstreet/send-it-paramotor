// Short, classic and cross-country versions of every level, made from the level's own course. A course is flown in
// stretches ("legs"), each one a run between two z values. Between legs the pilot flies into a cloud and comes out at the
// start of the next: further on (short), or facing back the way they came (cross-country), later in the day.
// A level can choose its own with `lengths` in its course; without that, calm spots are found by themselves. See README.md.
globalThis.LENGTHS = [{ id: 'short', name: 'Short' }, { id: 'classic', name: 'Classic' }, { id: 'long', name: 'Cross-country' }];

globalThis.Legs = (() => {
  const JOIN = 150;     // meters added to the count at each cloud, so nothing on one leg reacts to things on the next
  const STEEP = 0.15;   // the steepest climb asked of anyone on the way back
  // Things that only make sense in the direction they were built for: they run ahead of the player, or belong to one spot in the story
  const ONE_WAY = new Set(['wingtip', 'racer', 'thief', 'fries', 'puffin', 'skier', 'snowball', 'roadrunner', 'twister', 'surfer', 'flock']);

  // How bad it would be to have a cloud at z: anything within reach of it gets left out of the course
  const fuss = (def, z) => {
    let n = 0;
    for (const g of def.gates) if (g.z < z + 95 && g.z > z - 95) n += 12;
    for (const o of def.obstacles || []) if (OBSTACLES[o.type].roomy && Math.abs(o.z - z) < 95) n += 12;
    for (const o of def.obstacles || []) { const d = Math.abs((o.z ?? 0) - z); if (d < 45 && !OBSTACLES[o.type].bump && Math.abs(o.side || 0) < 13) n += (45 - d) / 15; }
    for (const w of def.wingRows || []) if (w.z < z + 45 && w.z > z - 70) n += 2;
    return n;
  };
  const calm = (def, from, to) => { let best = from, least = Infinity; const mid = (from + to) / 2; for (let z = from; z >= to; z -= 5) { const n = fuss(def, z) + Math.abs(z - mid) / Math.abs(to - from || 1); if (n < least) { least = n; best = z; } } return best; };
  const pick = (def, length) => {
    if (def.lengths?.[length]) return def.lengths[length];
    const F = def.finish, first = def.gates.reduce((a, b) => a.z > b.z ? a : b).z;
    if (length === 'short') return [[null, calm(def, first - 60, first - 220)], [calm(def, F + 640, F + 470), null]];
    const turn = calm(def, F + 640, F + 300), back = calm(def, F * 0.36, F * 0.28); return [[null, turn], [turn, back], [turn, null]];
  };

  // The level's own layout (def), cut up and joined again. The result is a layout like any other, with a `leg` on everything.
  const cut = (def, length) => {
    def = globalThis.Daily?.vary(def, length) || def;   // the daily flight picks its own cuts (daily.js)
    const top = def.fine[0][2], end = def.fine.at(-1)[2], legs = pick(def, length).map(([a, b], leg) => ({ leg, a: a ?? top, b: b ?? end })).map(l => ({ ...l, back: l.b > l.a, hi: Math.max(l.a, l.b), lo: Math.min(l.a, l.b) }));
    const fine = [], out = { gates: [], rings: [], wingRows: [], obstacles: [], drops: [] };
    const fixed = o => ONE_WAY.has(o.type) || OBSTACLES[o.type].oneWay;
    for (const { leg, back, hi, lo } of legs) {
      const swap = back || !!def.flip, first = leg === 0, last = leg === legs.length - 1;
      const line = def.fine.filter(p => p[2] <= hi && p[2] >= lo).map(([x, y, z]) => [x, y, z, leg]);
      if (back) { line.reverse(); for (let i = line.length - 2; i >= 0; i--) { const [x, y, z] = line[i], [u, v, w] = line[i + 1]; line[i][1] = Math.max(y, v - STEEP * Math.hypot(u - x, w - z)); } }
      fine.push(...line);
      // Room after coming out of a cloud, and before going into one
      const fits = (z, after, before) => { const into = back ? z - lo : hi - z, left = back ? hi - z : z - lo; return (first || into >= after) && (last || left >= before); };
      const gates = def.gates.filter(g => fits(g.z, 80, 95)).map(g => ({ ...g, leg })); out.gates.push(...gates);
      out.rings.push(...def.rings.filter(r => fits(r.z, 30, 20)).map(r => ({ ...r, leg })));
      if (!back) out.drops.push(...(def.drops || []).filter(d => fits(d.z, 80, 0) && d.z <= hi && d.to >= lo).map(d => ({ ...d, leg })));   // a drop only works on the way down
      let things = (def.obstacles || []).filter(o => fits(o.z, OBSTACLES[o.type].bump ? 30 : 55, 15)).map(o => ({ ...o, leg }));
      if (back) things = things.filter(o => !fixed(o));
      if (swap) {
        // Coming back, near things swap sides, so it isn't the same slalom. Scenery stays where it was. `flip` on the layout does it onward too.
        things = things.map(o => ({ ...o, side: back ? Math.abs(o.side || 0) > 11 ? -o.side : o.side : Math.abs(o.side || 0) > 11 || fixed(o) ? o.side : -o.side || 0, ...(back && o.type === 'pilot' && { says: undefined, topic: 'pilot back' }) }));
        // Nothing solid in the last meters before a hop or a dive, where hands are busy
        things = things.filter(o => OBSTACLES[o.type].bump || !o.side || Math.abs(o.side) > 11 || !gates.some(g => { const d = g.z - o.z; return d > 9 && d < 52; }));
      }
      out.obstacles.push(...things);
      const solid = things.filter(o => o.side && Math.abs(o.side) < 13 && !OBSTACLES[o.type].bump);
      for (const w of def.wingRows || []) {
        const z = back ? w.z - 16 : w.z; if (!fits(z, 90, 45)) continue; let side = swap && !back && w.side && !things.some(o => fixed(o) && o.z < z + 60 && o.z > z - 90) ? -w.side : w.side;   // flipped along with what they were placed around
        if (back && side) { const next = solid.filter(o => o.z > z + 10 && o.z < z + 90).sort((p, q) => p.z - q.z)[0]; if (next) side = -Math.sign(next.side) * Math.abs(side); }   // pinks go on the side away from what comes next
        out.wingRows.push({ ...w, z, side, leg });
      }
    }
    return { ...def, ...out, fine, legs, trip: length, gap: JOIN * (legs.length - 1) };
  };
  // The white-out and its caption, the way a comic says time has passed
  let hold;
  const back = leg => { const C = globalThis.sendIt?.course; return !!C && Math.cos(C.points[C.legs[leg].from].heading) < 0; };   // flying the way they came
  const veil = (on, length, leg) => {
    const box = globalThis.document?.getElementById('cloud'); if (!box) return; clearTimeout(hold);
    if (on) { box.firstElementChild.textContent = Jokes.line(back(leg) ? 'cloud back' : back(leg - 1) ? 'cloud on' : 'cloud skip'); box.className = 'in'; } else if (box.className === 'in') { box.className = 'in'; hold = setTimeout(() => { box.className = 'out'; hold = setTimeout(() => { box.className = ''; }, 1500); }, 350); }
  };
  return { JOIN, cut, veil, calm };
})();

// The switch on the Fly tab, and which length is chosen. screens.js calls draw(level id) whenever the menu's level changes.
globalThis.LengthPick = (() => {
  const KEY = 'sendit-length', known = id => LENGTHS.some(l => l.id === id); let now = 'classic', changed = () => {}; try { const old = JSON.parse(localStorage.getItem(KEY)); if (known(old)) now = old; } catch {}
  // About how long a flight takes on the chosen wing, to the nearest half minute
  const minutes = (id, length, wing) => { const c = COURSES[id](length), m = Math.max(1, Math.round(((c.finishS - c.gap) / (wing.speed * 0.98) + 8) / 30) / 2); return `${Math.floor(m) || ''}${m % 1 ? '½' : ''} min`; };
  const draw = (id, wing) => {
    const box = document.getElementById('lengths'), l = LEVELS[id]; if (!box) return; box.hidden = !l || !!l.free; if (box.hidden) return;
    box.innerHTML = LENGTHS.map(o => `<button data-id="${o.id}" aria-pressed="${o.id === now}"><b>${o.name}</b><span>${minutes(id, o.id, wing)}</span></button>`).join('');
    for (const b of box.children) b.onclick = () => { now = b.dataset.id; try { localStorage.setItem(KEY, JSON.stringify(now)); } catch {} for (const o of box.children) o.setAttribute('aria-pressed', o === b); changed(); };
  };
  return { draw, get now() { return now; }, for: id => LEVELS[id]?.free ? 'classic' : now, onChange: f => { changed = f; } };
})();

Jokes.lines('cloud skip', ['Several bends later...', 'We cut the boring part', 'Fast-forward!', 'The director\'s cut', 'Some editing required', 'Skipping the paperwork...', 'You didn\'t need to see that', 'Later, but not much later...']);
Jokes.lines('cloud back', ['Forgot the car keys. Back we go!', 'Turned around in a cloud. Smooth.', 'U-turn! Nobody saw.', 'And now, the other way', 'Left the stove on. Heading back!', 'Wrong way? Scenic way.', 'Who put a cloud here?', 'The snacks were back there']);
Jokes.lines('cloud on', ['Later that evening...', 'Found the keys. Onward!', 'Several sandwiches later...', 'Where were we? Oh, right.', 'And turn around. Again.', 'The stove was off. Of course.', 'Dinner\'s getting cold...', 'Last stretch. Probably.']);
Jokes.lines('pilot back', ['You again?', 'Didn\'t you just go that way?', 'Did you drop something?', 'The finish is behind you!', 'I\'m not lost! Are you?', 'We have to stop meeting like this', 'Back already?', 'Tell me you\'ve got a map']);
