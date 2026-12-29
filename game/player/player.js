// Who is playing and what they've earned. Kept on this device; account/ copies it to the server for people who sign in.
globalThis.Player = (() => {
  const KEY = 'sendit-player', hex = c => /^#[0-9a-f]{6}$/i.test(c), clean = n => String(n ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  const HELMETS = ['#f2b632', '#d9573f', '#fbf0d9', '#2f8f94', '#4a6fa5', '#ee7fa4', '#7fa653', '#2b3350'], SUITS = ['#2f8f94', '#d9573f', '#f29a2e', '#4a6fa5', '#7fa653', '#8a6fae', '#cdbb9d', '#3b4258'];
  let me = { name: '', avatar: 'gus', helmet: HELMETS[0], suit: SUITS[0] };
  const fit = o => ({ name: clean(o.name ?? me.name), avatar: /^[a-z0-9]{1,16}$/.test(o.avatar ?? "-") ? o.avatar : me.avatar, helmet: hex(o.helmet) ? o.helmet : me.helmet, suit: hex(o.suit) ? o.suit : me.suit });
  let isNew = true; try { const old = JSON.parse(localStorage.getItem(KEY)); if (old) { me = fit(old); isNew = false; } } catch {}
  return {
    HELMETS, SUITS, get isNew() { return isNew; }, get: () => ({ ...me }),
    set: o => { me = fit(o); isNew = false; try { localStorage.setItem(KEY, JSON.stringify(me)); } catch {} News.tell('player', { ...me }); return { ...me }; }
  };
})();

// points is the career total. It only grows and is never spent: gear opens when it passes that item's `opensAt`.
// finished: levels flown to the end. gear: everything opened so far, so it stays open if the marks ever move.
globalThis.Progress = (() => {
  const KEY = 'sendit-progress', whole = n => Math.max(0, Math.floor(Number(n) || 0));
  const fit = o => ({ points: whole(o?.points), flights: whole(o?.flights), finished: Object.fromEntries(Object.keys(o?.finished || {}).map(k => [k, 1])), gear: [...new Set(Array.isArray(o?.gear) ? o.gear.filter(g => typeof g === 'string') : [])] });
  let p = fit({});
  try { const old = localStorage.getItem(KEY); p = fit(old ? JSON.parse(old) : { points: JSON.parse(localStorage.getItem('sendit-best-river')) }); } catch {}
  const items = () => [...Object.entries(GEAR.wings).map(([id, g]) => ({ id, kind: 'wing', ...g })), ...Object.entries(GEAR.motors).map(([id, g]) => ({ id, kind: 'motor', ...g }))];
  const earned = g => !g.opensAt || p.points >= g.opensAt || p.gear.includes(g.id);
  const save = () => { p.gear = items().filter(g => g.opensAt && earned(g)).map(g => g.id).concat(p.gear.filter(id => !items().some(g => g.id === id))); try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} News.tell('progress', get()); };
  const get = () => JSON.parse(JSON.stringify(p));
  // Levels in menu order. Finishing one opens the next. `free: true` (the practice field) is always open and earns nothing.
  const course = () => Object.values(LEVELS).filter(l => !l.free).sort((a, b) => a.order - b.order);
  const levelOpen = id => { const l = LEVELS[id], list = course(), i = list.indexOf(l); return !!l && (l.free || i === 0 || !!p.finished[id] || !!p.finished[list[i - 1].id]); };
  const next = () => items().filter(g => !earned(g)).sort((a, b) => a.opensAt - b.opensAt)[0] || null;
  return {
    get, levelOpen, next,
    gearOpen: id => earned(items().find(g => g.id === id) || { id, opensAt: Infinity }),
    levelAfter: id => { const list = course(), i = list.findIndex(l => l.id === id); return i < 0 ? null : list[i + 1] || null; },
    merge: other => { const o = fit(other); p = { points: Math.max(p.points, o.points), flights: Math.max(p.flights, o.flights), finished: { ...o.finished, ...p.finished }, gear: [...new Set([...p.gear, ...o.gear])] }; save(); return get(); },
    earn: n => { p.points += whole(n); save(); },   // points from outside a flight (goals.js)
    // A flight ended. Returns what it opened.
    land: ({ level, score, finished }) => {
      if (LEVELS[level]?.free) return { counts: false, gear: [], level: null };
      const shut = items().filter(g => !earned(g)), after = LEVELS[level] && course()[course().indexOf(LEVELS[level]) + 1], was = after && levelOpen(after.id);
      p.points += whole(score); p.flights++; if (finished) p.finished[level] = 1; save();
      return { counts: true, gear: shut.filter(earned), level: after && !was && levelOpen(after.id) ? after : null };
    },
  };
})();
