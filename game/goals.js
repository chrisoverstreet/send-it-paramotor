// Three small goals at a time. Finish one and a new one takes its place when the flight ends. They pay career points toward
// new gear, never flight score, so the leaderboard can't tell. They count on every level except the practice field.
//
// To add a goal, add a line to ALL:
//   on     the News event it listens to
//   by     how much that event is worth: a number, or true for 1. Leave it out to count every one.
//   size   [how many, what it pays], from easy to hard
//   text   what the player reads. Keep it under about 45 letters. n is how many, x is what `pick` chose.
//   kind   two goals of the same kind never show together
//   best   true when one flight has to do it all: the biggest number counts, instead of adding up
//   top    with best: the event carries a running count, so keep the highest
//   from   how many goals to finish first, so harder ideas come later
//   pick   choices for goals about a certain level, wing or length. Only offer what the player has opened.
//   own    true when it depends on the player's own choice of level, wing or length, so the daily flight doesn't count
globalThis.Goals = (() => {
  const KEY = 'sendit-goals', num = n => Math.round(n).toLocaleString('en-US'), times = n => n === 1 ? '' : n === 2 ? ' twice' : ` ${n} times`, a = (n, one, many) => n === 1 ? one : `${n} ${many}`;
  const levels = () => Object.values(LEVELS).filter(l => !l.free && Progress.levelOpen(l.id)), finished = () => Object.keys(Progress.get().finished).length, gear = all => Object.keys(all).filter(Progress.gearOpen);
  // Things to do on one level. Each is on all three lengths of it. [level, event, type, text]
  const SPOTS = {
    geese: ['river', 'honk', null, 'Lead the geese on the river'], wire: ['river', 'clear', 'wire', 'Hop a power line on the river'],
    laundry: ['mountains', 'clear', 'laundry', 'Hop the village washing line'], ice: ['mountains', 'clear', 'iceArch', 'Dive through the ice arch'],
    worm: ['dunes', 'clear', 'worm', 'Dive under the giant dune worm'], fire: ['dunes', 'clear', 'fireLine', 'Hop the wall of fire in the dunes'],
    whale: ['beach', 'clear', 'whale', 'Hop a whole whale at the beach'], dolphin: ['beach', 'dolphin', null, 'Meet a dolphin at the beach'],
    trolls: ['iceland', 'clear', 'trollRope', 'Hop the trolls\' rope in Iceland'], steam: ['iceland', 'clear', 'steamVents', 'Hop the steam vents in Iceland'],
    combines: ['farm', 'clear', 'combines', 'Hop the combines on the farm'], pig: ['farm', 'bump', 'pig', 'Prove that pigs fly, on the farm'],
    rams: ['canyon', 'clear', 'ramBridge', 'Dive under the canyon\'s stone bridge'], fin: ['canyon', 'clear', 'rimFin', 'Hop the rock fence in the canyon'],
    stage: ['flyin', 'clear', 'stage', 'Stage dive at the fly-in'], dragon: ['towers', 'clear', 'dragonBoat', 'Hop the dragon boat at the towers'], net: ['towers', 'clear', 'liftNet', 'Dive under the big net at the towers']
  };
  const ALL = {
    gems: { on: 'gem', by: e => !e.wing, size: [[20, 150], [80, 250], [200, 400]], text: n => `Collect ${n} yellow diamonds` },
    pinks: { on: 'gem', by: e => e.wing, size: [[5, 150], [15, 300], [40, 500]], text: n => `Collect ${n} pink diamonds`, from: 2 },
    pinkRun: { on: 'gem', kind: 'pinks', by: e => e.wing, best: true, size: [[4, 200], [7, 350], [9, 500]], text: n => `Get ${n} pinks in one flight`, from: 5 },
    streak: { on: 'gem', best: true, top: true, by: e => e.streak, size: [[15, 200], [30, 350], [50, 600]], text: n => `Get ${n} diamonds without a miss`, open: () => !!globalThis.Streak, from: 2 },
    rings: { on: 'ring', size: [[2, 150], [6, 250], [12, 400]], text: n => `Fly through ${n} rings` },
    hops: { on: 'clear', by: e => e.gate.kind === 'hop', size: [[1, 150], [5, 250], [12, 400]], text: n => a(n, 'Hop over something', 'clean hops').replace(/^\d/, 'Make $&') },
    dives: { on: 'clear', by: e => e.gate.kind === 'dive', size: [[1, 150], [5, 250], [12, 400]], text: n => a(n, 'Dive under something', 'clean dives').replace(/^\d/, 'Make $&') },
    crash: { on: 'crash', size: [[1, 100], [3, 200], [6, 300]], text: n => n === 1 ? 'Crash once. Everybody does.' : `Crash ${n} times. You'll manage.` },
    swim: { on: 'crash', kind: 'crash', by: e => e.why === 'splash', size: [[1, 150], [2, 250], [3, 350]], text: n => `Crash into the water${times(n)}`, from: 6 },
    finish: { on: 'finish', size: [[1, 200], [3, 400], [5, 600]], text: n => a(n, 'Finish any level', 'levels, any you like').replace(/^\d/, 'Finish $&') },
    clean: { on: 'end', kind: 'finish', by: e => e.finished && !e.restarted, size: [[1, 250], [2, 400], [4, 700]], text: n => `Finish${times(n)} without restarting`, from: 4 },
    next: { on: 'finish', kind: 'finish', own: true, by: (e, x) => e.level === x, size: [[1, 500]], text: (n, x) => /^Fly /.test(LEVELS[x].fly) ? LEVELS[x].fly.replace('Fly', 'Finish') : `Finish ${LEVELS[x].name.replace(/^./, c => c.toLowerCase())}`, pick: () => levels().filter(l => !Progress.get().finished[l.id]).map(l => l.id), from: 1 },
    soft: { on: 'landing', by: e => e.how === 'butter', size: [[1, 200], [2, 350], [4, 600]], text: n => `Land softly${times(n)}`, open: finished },
    drag: { on: 'drag', by: e => e.secs, size: [[5, 150], [20, 300], [60, 500]], text: n => `Drag your feet for ${n} seconds`, from: 1 },
    wingover: { on: 'trick', kind: 'trick', by: e => e.name === 'Wingover', size: [[1, 200], [4, 350], [10, 550]], text: n => `Do ${a(n, 'a wingover', 'wingovers')}`, from: 3 },
    roll: { on: 'trick', kind: 'trick', by: e => e.name === 'Barrel roll', size: [[1, 300], [3, 450], [6, 700]], text: n => `Do ${a(n, 'a barrel roll', 'barrel rolls')}`, from: 5 },
    close: { on: 'closecall', size: [[2, 200], [6, 350], [15, 550]], text: n => `Have ${n} close calls`, from: 3 },
    chain: { on: 'closecall', kind: 'close', best: true, top: true, by: e => e.chain, size: [[2, 250], [3, 400], [4, 600]], text: n => `Chain ${n} close calls in a row`, from: 6 },
    polite: { on: 'neighbor', by: e => e.nice, size: [[1, 200], [3, 350], [6, 550]], text: n => `Hop over ${a(n, 'a quiet neighbor', 'quiet neighbors')}`, from: 2 },
    wingtip: { on: 'wingtip', size: [[1, 250], [2, 400], [3, 550]], text: n => `Touch wingtips with a pilot${times(n)}`, from: 4 },
    motor: { on: 'engine landing', size: [[1, 300], [2, 500]], text: n => n === 1 ? 'Land after the motor quits' : `Land after ${n} motor failures`, open: finished, from: 5 },
    score: { on: 'end', best: true, by: e => e.score, size: [[1000, 200], [2000, 350], [3000, 600]], text: n => `Score ${num(n)} in one flight`, from: 2 },
    wing: { on: 'finish', kind: 'gear', own: true, by: (e, x) => e.wing === x, size: [[1, 300]], text: (n, x) => `Finish with the ${GEAR.wings[x].name} wing`, pick: () => gear(GEAR.wings), open: finished, from: 3 },
    engine: { on: 'finish', kind: 'gear', own: true, by: (e, x) => e.motor === x, size: [[1, 300]], text: (n, x) => `Finish with ${GEAR.motors[x].name}`, pick: () => gear(GEAR.motors), open: finished, from: 3 },
    length: { on: 'finish', kind: 'finish', own: true, by: (e, x) => e.length === x, size: [[1, 350]], text: (n, x) => x === 'long' ? 'Finish a cross-country course' : 'Finish a short course', pick: () => globalThis.LENGTHS ? ['short', 'long'] : [], open: finished, from: 3 }
  };
  for (const [id, [level, on, type, text]] of Object.entries(SPOTS)) ALL['spot-' + id] = { on, kind: 'spot', by: e => flight?.level === level && (!type || (e.gate?.type || e.type) === type), size: [[1, 250]], text: () => text, open: () => LEVELS[level] && Progress.levelOpen(level), from: 1 };
  const FIRST = [['gems', 0], ['hops', 0], ['crash', 0]];   // everyone's first three

  // What's kept: three goals ({ id, k: which size, x: which pick, got }), how many are finished, the last few so they don't
  // come straight back, points waiting for the flight to end, and whether a swap is ready
  let me = { now: [], done: 0, past: [], owed: 0, swap: true }, flight = null, won = [], dirty = false;
  const kind = id => ALL[id].kind || id, choices = g => ALL[g.id].pick?.() || null, need = g => ALL[g.id].size[g.k][0], pay = g => ALL[g.id].size[g.k][1], text = g => ALL[g.id].text(need(g), g.x);
  const known = g => !!(g && Object.hasOwn(ALL, g.id) && ALL[g.id].size[g.k] && (!ALL[g.id].pick || (ALL[g.id].own && (g.x in LEVELS || g.x in GEAR.wings || g.x in GEAR.motors || g.x === 'short' || g.x === 'long')))), full = g => g.got >= need(g);
  // Still possible? A level goal goes stale once that level has been finished some other way, such as on another phone.
  const fair = g => known(g) && (full(g) || (ALL[g.id].open?.() ?? true) && (!ALL[g.id].pick || choices(g).includes(g.x)));
  const whole = n => Math.max(0, Math.floor(Number(n) || 0)), fit = o => ({ now: (Array.isArray(o?.now) ? o.now : []).filter(known).slice(0, 3).map(g => ({ id: g.id, k: g.k, ...(g.x && { x: g.x }), got: Math.max(0, Number(g.got) || 0) })), done: whole(o?.done), past: (Array.isArray(o?.past) ? o.past : []).filter(p => typeof p === 'string').slice(-9), owed: Math.min(5000, whole(o?.owed)), swap: o?.swap !== false });
  const save = () => { dirty = false; try { localStorage.setItem(KEY, JSON.stringify(me)); } catch {} };

  const any = list => list[Math.floor(Math.random() * list.length)];
  const fresh = () => {
    const taken = me.now.map(g => kind(g.id)), first = me.done < 3 && FIRST.find(([id]) => !me.past.includes(id) && !taken.includes(kind(id))); if (first) return { id: first[0], k: first[1], got: 0 };
    const top = me.done < 10 ? 0 : me.done < 28 ? 1 : 2, ok = Object.keys(ALL).filter(id => me.done >= (ALL[id].from || 0) && !taken.includes(kind(id)) && (ALL[id].open?.() ?? true) && (!ALL[id].pick || ALL[id].pick().length));
    const last = me.past.slice(-6), rested = ok.filter(id => !last.includes(id)), from = rested.length ? rested : ok;
    // By kind first, so the many level goals don't crowd out the rest
    const id = any(from.filter((want => id => kind(id) === want)(any([...new Set(from.map(kind))])))), k = Math.min(ALL[id].size.length - 1, Math.max(0, top - (Math.random() < 0.35 ? 1 : 0))), g = { id, k, got: 0 }; if (ALL[id].pick) g.x = any(ALL[id].pick()); return g;
  };
  // Finished or stale goals make room for new ones, in the same place on the list
  const renew = () => {
    for (let i = 0; i < 3; i++) { const g = me.now[i]; if (g && fair(g) && !full(g)) continue; const old = me.now; me.now = old.filter((o, j) => o && j !== i); if (g && known(g) && !me.past.includes(g.id)) me.past = [...me.past, g.id].slice(-9); const n = fresh(); me.now = old; me.now[i] = n; }
    save();
  };

  const count = (on, e) => {
    if (!flight || flight.free) return;
    for (const g of me.now) {
      const G = ALL[g.id]; if (G.on !== on || full(g) || G.own && flight.daily) continue; const n = G.by ? Number(G.by(e, g.x)) || 0 : 1; if (n <= 0) continue;
      // `best` goals start over with each flight. Counting ones, such as pinks, add up within it.
      if (G.best && (on === 'end' || G.top)) g.got = Math.max(g.got, n); else g.got += n; dirty = true;
      if (full(g)) { g.got = need(g); me.done++; me.owed += pay(g); won.push({ text: text(g), pay: pay(g) }); save(); shout(g); }
    }
  };
  for (const on of new Set(Object.values(ALL).map(g => g.on))) if (on !== 'end') News.on(on, e => count(on, e || {}));
  News.on('start', e => { renew(); flight = { ...e, free: !!LEVELS[e.level]?.free }; won = []; if (!e.restarted) for (const g of me.now) if (ALL[g.id].best) g.got = 0; });
  // game.js calls this as a flight ends. The answer is how many career points the finished goals add.
  const land = e => { if (!flight || flight.free) return 0; count('end', e); flight = null; const n = me.owed; me.owed = 0; me.swap = true; renew(); return n; };
  // Left for the menu in the middle of a flight: what was finished still counts
  News.on('menu', () => { flight = null; const n = me.owed; me.owed = 0; renew(); if (n) Progress.earn(n); draw(); });
  News.on('pause', () => { if (dirty) save(); draw(); });

  // ---- What the player sees
  const doc = globalThis.document, $ = id => doc.getElementById(id), html = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" stroke-width="5"/></svg>';
  const got = g => num(Math.min(need(g), Math.floor(g.got))), tally = g => need(g) > 1 ? `${got(g)}/${num(need(g))}` : '', share = g => Math.min(100, g.got / need(g) * 100);
  const item = g => `<li class="${full(g) ? 'done' : ''}"><i>${full(g) ? TICK : ''}</i><span>${html(text(g))}</span>${tally(g) ? `<b>${tally(g)}</b>` : ''}</li>`;
  let card, sheet, after, toast, hide;
  // Goal done: a strip along the top, above where the game talks, so neither covers the other
  const shout = g => { if (!toast) return; toast.innerHTML = `${TICK}<span>${html(text(g))}</span><b>+${num(pay(g))}</b>`; toast.classList.remove('on'); void toast.offsetWidth; toast.classList.add('on'); clearTimeout(hide); hide = setTimeout(() => toast.classList.remove('on'), 3200); globalThis.Sound?.play('unlock'); };
  const draw = () => {
    if (!card) return; card.innerHTML = `<em>Goals</em><ul>${me.now.map(item).join('')}</ul>`; $('pausedGoals').innerHTML = flight && !flight.free ? me.now.map(item).join('') : '';
    if (sheet.open) fill();
  };
  const fill = () => {
    const next = Progress.next();
    sheet.querySelector('.body').innerHTML = `<ol>${me.now.map((g, i) => `<li><div><span>${html(text(g))}</span><b>+${num(pay(g))}</b></div><div><i><u style="width:${share(g)}%"></u></i><em>${got(g)} of ${num(need(g))}</em><button data-swap="${i}"${me.swap ? '' : ' disabled'} aria-label="Swap this goal: ${html(text(g))}">Swap</button></div></li>`).join('')}</ol>
      <p>${next ? 'Goals pay points toward new gear.' : 'Goals add to your career points.'} ${me.swap ? 'Don\'t like one? You can swap one per flight.' : 'Fly once to swap another.'}${me.done ? ` <b>${num(me.done)} done so far.</b>` : ''}</p>`;
  };
  const swap = i => { if (!me.swap || !me.now[i]) return; me.swap = false; const old = me.now[i]; me.past = [...me.past.filter(p => p !== old.id), old.id].slice(-9); const all = me.now; me.now = all.filter((g, j) => j !== i); const n = fresh(); me.now = all; me.now[i] = n; save(); draw(); News.tell('goals'); };
  const build = () => {
    card = doc.createElement('button'); card.id = 'goalCard'; card.setAttribute('aria-haspopup', 'dialog'); $('account').after(card);
    toast = doc.createElement('div'); toast.id = 'goalToast'; toast.setAttribute('role', 'status'); $('hud').append(toast);
    after = doc.createElement('div'); after.id = 'goalResult'; $('mark').after(after);
    const list = doc.createElement('ul'); list.id = 'pausedGoals'; $('paused').querySelector('.row').before(list);
    sheet = doc.createElement('dialog'); sheet.id = 'goalSheet'; sheet.setAttribute('aria-labelledby', 'goalSheetT'); sheet.innerHTML = '<header><h2 id="goalSheetT" tabindex="-1" autofocus>Three small goals</h2><button class="shut" aria-label="Close">&times;</button></header><div class="body"></div>'; doc.body.append(sheet);
    card.onclick = () => { fill(); sheet.showModal(); }; sheet.onclick = e => { const b = e.target.closest('button'); if (e.target === sheet || b?.className === 'shut') sheet.close(); else if (b?.dataset.swap) swap(+b.dataset.swap); };
    // After a flight: what got done, or else the goal that's nearest
    News.on('result', e => {
      const near = [...me.now].sort((p, q) => share(q) - share(p))[0]; after.className = won.length ? 'won' : '';
      after.innerHTML = LEVELS[e.level]?.free ? '' : won.length ? won.map(w => `<p>${TICK}<span>${html(w.text)}</span><b>+${num(w.pay)}</b></p>`).join('') : `<p><span>Goal: ${html(text(near))}</span>${tally(near) ? `<b>${tally(near)}</b>` : ''}</p>`; draw();
    });
    News.on('progress', () => { if (!flight) { renew(); draw(); } }); addEventListener('pagehide', () => dirty && save());
  };
  // The goals are drawn once everything that can open or close one has loaded. The first `menu` news fills them in.
  try { me = fit(JSON.parse(localStorage.getItem(KEY))); } catch {}
  if (doc) build();

  return {
    land, ALL, text, get now() { return me.now.map(g => ({ ...g, text: text(g), need: need(g), pay: pay(g) })); }, get done() { return me.done; },
    // For account/: whoever has finished more goals has the newer list. On a tie, keep the further of each.
    all: () => ({ now: me.now, done: me.done, past: me.past }),
    merge: o => { if (!o || typeof o !== 'object' || flight) return; const t = fit(o); if (t.done > me.done) me = { ...t, owed: me.owed, swap: me.swap }; else if (t.done === me.done) for (const g of me.now) { const same = t.now.find(q => q.id === g.id && q.k === g.k && q.x === g.x); if (same) g.got = Math.max(g.got, Math.min(same.got, need(g))); } renew(); draw(); },
    // For trying things out: Goals.set([['soft', 1], ['wing', 0, 'pudding']], 12)
    set: (list, done = me.done) => { me = fit({ ...me, done, now: list.map(([id, k = 0, x, got = 0]) => ({ id, k, x, got })) }); renew(); draw(); }
  };
})();
