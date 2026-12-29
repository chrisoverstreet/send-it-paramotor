// The menu, the pause buttons and the results. The menu lists every level, wing and motor by itself, so new ones just appear.
// The menu opens on the home screen: the pilot, one big Fly button, four small buttons that open the pages, and Sign in/out in the corner. Keep it that
// way: anything new goes on a page, not on the home screen.
// Put your own parts in #account (top of the More page) and #afterFlight (results) from your own file, using News.on('menu'),
// News.on('result') and News.on('start'). A level can carry `blurb` (one line) and `picture` (SVG shapes on a 160 x 90 card).
globalThis.makeScreens = game => {
  const { $ } = game, num = n => Math.round(n).toLocaleString('en-US'), hex = c => typeof c === 'string' ? c : '#' + c.toString(16).padStart(6, '0'), clamp = x => Math.max(0.06, Math.min(1, x));
  const LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="3"/><rect x="4" y="10.5" width="16" height="11" rx="2.5" fill="currentColor"/></svg>', TICK = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" stroke-width="4.5"/></svg>';
  const list = (box, items, draw, pick) => { $(box).innerHTML = items.map(draw).join(''); for (const b of $(box).children) b.onclick = () => pick(b.dataset.id); };
  const press = (box, id) => { for (const b of $(box).children) b.setAttribute('aria-pressed', b.dataset.id === id); };

  // Levels still being built. Each entry steps aside by itself once a level with that id is added.
  const SOON = [['mountains', 'Mountains', 2, [0x9fd0e6, 0xe9f1f2, 0x8296ab, 0x5f7690]], ['dunes', 'Sand dunes', 3, [0xf6cf95, 0xe9a765, 0xd88a52, 0xf2c888]], ['beach', 'Beach', 4, [0x9adbe0, 0x52b4c4, 0x3a96ad, 0xf0dcab]]];
  const postcard = (sky, far, near, land, water) => `<rect width="160" height="90" fill="${hex(sky)}"/><circle cx="118" cy="26" r="12" fill="#fff3c2"/><path d="M0 56q20 -30 44 -12q18 -26 44 0q20 -18 40 0q14 -12 32 -2v50h-160z" fill="${hex(far)}"/><path d="M0 64q34 -22 74 -4q40 14 86 -8v40h-160z" fill="${hex(near)}"/>${water == null ? `<path d="M0 74q60 -16 160 4v14h-160z" fill="${hex(land)}"/>` : `<path d="M92 58q-34 8 -14 15q22 8 -30 19h72q14 -14 -14 -20q-20 -6 -2 -14z" fill="${hex(water)}" stroke="${hex(land)}" stroke-width="4"/>`}`;
  // The daily flight sits first in the list, dressed as today's level (daily.js)
  const dailyCard = l => { const d = Daily.of(), at = LEVELS[d.level], best = Daily.best(d), C = at.colors; return `<button data-id="daily" class="daily"><svg class="art" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${at.picture || postcard(C.sky[1], C.ridges[1], C.land[1], C.land[3], at.dry ? null : C.water[1])}</svg><i>Today</i><b>${l.name}</b><span>${best ? (Daily.flown() ? TICK : 'Best ') + num(best) : at.name}</span></button>`; };
  const card = (l, open) => {
    if (l.daily) return dailyCard(l);
    const done = Progress.get().finished[l.id], best = l.soon ? 0 : game.best(l.id, LengthPick.for(l.id)), L = l.colors, art = l.picture || (L ? postcard(L.sky[1], L.ridges[1], L.land[1], L.land[3], l.dry ? null : L.water[1]) : postcard(...l.art));
    return `<button data-id="${l.id}" class="${open ? '' : 'shut'}"><svg class="art" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${art}</svg><b>${l.name}</b><span>${l.soon ? 'Coming soon' : !open ? LOCK + 'Locked' : done ? TICK + num(best) : best && !l.free ? 'Best ' + num(best) : l.free ? 'Warm up' : 'New'}</span></button>`;
  };
  const levels = () => [{ id: 'daily', name: 'Daily flight', order: -1, daily: true }, ...Object.values(LEVELS), ...SOON.filter(([id]) => !LEVELS[id]).map(([id, name, order, art]) => ({ id, name, order, art, soon: true }))].sort((a, b) => a.order - b.order);

  // Motors as little front-view drawings, made from the same numbers as the real thing
  const motorPicture = ({ cage, hoop, tank, engine, blades, tip }) => { const r = cage * 44, blade = Array.from({ length: blades }, (_, i) => { const a = 25 + i * 360 / blades; return `<g transform="rotate(${a})"><rect x="0" y="-4" width="${r * 0.8}" height="8" rx="3" fill="#22304a"/><rect x="${r * 0.55}" y="-4" width="${r * 0.25}" height="8" rx="2" fill="${tip}"/></g>`; }).join('');
    return `<svg viewBox="-48 -48 96 96" aria-hidden="true"><circle r="${r}" fill="none" stroke="#22304a" stroke-width="8"/><circle r="${r}" fill="none" stroke="${hoop}" stroke-width="4"/>${[0, 60, 120].map(a => `<path d="M${-r} 0h${r * 2}" transform="rotate(${a})" stroke="#22304a" stroke-width="1.6"/>`).join('')}${blade}<rect x="-15" y="-17" width="30" height="27" rx="5" fill="${engine}" stroke="#22304a" stroke-width="3"/><path d="M-9 -10h18M-9 -4h18M-9 2h18" stroke="#22304a" stroke-width="2"/><rect x="-19" y="13" width="38" height="16" rx="7" fill="${tank}" stroke="#22304a" stroke-width="3"/></svg>`; };

  // What each piece is like, worked out from its real numbers so the bars can't disagree with the flying
  const wingBars = w => [['Speed', (w.speed - 7) / 11.5], ['Turning', (w.quick - 1) / 2.4], ['Forgiving', (w.slack / 1.1 + Math.min(1, (0.8 - w.spinBelow) / 0.2) + 1.4 / w.refill + w.stallTime / 2.8) / 4 * 1.05 - 0.05]], motorBars = m => [['Power', (m.climb - 1.2) / 4.4], ['Steady', 1 - (m.torque - 1) / 9.8], ['Light', 0.55 - m.heft * 0.35]];
  const spec = (g, bars) => { const open = Progress.gearOpen(g.id), left = g.opensAt - Progress.get().points; return `<div><b>${g.name}</b> ${open ? '' : `<p class="need">${LOCK}Opens in ${num(left)} points</p>`}<p><strong>${g.level}.</strong> ${g.blurb}</p></div><div>${bars(g).map(([n, v]) => `<div class="bar"><span>${n}</span><i><u style="width:${clamp(v) * 100}%"></u></i></div>`).join('')}</div>`; };

  // The parts of the menu
  let tab = 'home', level = globalThis.DailyCard?.arrived ? 'daily' : null, tryWing = null, tryMotor = null, last = 'wing';
  const withId = (all, id) => ({ id, ...all[id] }), TABS = ['fly', 'pilot', 'gear', 'settings', 'help'];
  const flyTab = () => {
    const all = levels(), open = l => l.daily || !l.soon && Progress.levelOpen(l.id);
    if (level !== 'daily' && (!level || !LEVELS[level] || !Progress.levelOpen(level))) level = all.find(l => open(l) && !l.free && !l.daily && !Progress.get().finished[l.id])?.id || (LEVELS[game.level] ? game.level : 'river');
    const note = l => { const i = all.indexOf(l); $('levelNote').textContent = l.daily ? Daily.note() : l.soon ? `${l.name} isn't built yet. It opens after ${all[i - 1].name}.` : !open(l) ? `Finish ${all[i - 1].name} to open this one.` : l.blurb || ''; News.tell('level', { id: l.id }); };
    list('levels', all, l => card(l, open(l)), id => { const l = all.find(a => a.id === id); note(l); if (!open(l)) return; level = id; press('levels', id); flyButton(); });
    press('levels', level); note(all.find(l => l.id === level)); showPicked('levels', 'page-fly');
  };
  // In a row, bring the chosen level or pilot to the middle so its neighbors show there's more; in a grid, scroll down to it
  const showPicked = (list, page) => { const box = $(list), b = box.querySelector('[aria-pressed=true]'); if (!b) return; const at = b.getBoundingClientRect(), row = box.getBoundingClientRect(), all = $(page).getBoundingClientRect(); const pin = box.querySelector('.daily'), held = pin && pin !== b && getComputedStyle(pin).position === 'sticky' ? pin.offsetWidth + 8 : 0; box.scrollLeft += at.left - row.left - held - (row.width - held - at.width) / 2; if (at.bottom > all.bottom) $(page).scrollTop += at.top - all.top - 12; };
  // A race someone was invited to (ghosts.js). The big button starts it, until the Levels page is opened. now: start it at once, from a tap
  let dare = null; News.on('dare', d => { dare = d; if (game.mode !== 'menu') return; flyButton(); if (d?.now) $('fly').click(); });
  // Somebody who has never flown gets the short first flight (first.js) from the big button, whatever level is picked, unless it's the practice field
  const firstUp = () => First.due() && !LEVELS[level]?.free;
  const flyButton = () => { LengthPick.draw(level, GEAR.wings[game.wing]); const first = firstUp(); $('fly').textContent = dare ? dare.text : first ? First.button : level === 'daily' ? 'Fly the daily' : LEVELS[level].fly || 'Fly ' + LEVELS[level].name.replace(/^./, c => c.toLowerCase());
    // One quiet line over the button, once there's something to say. A dot on Levels means today's daily flight is waiting.
    const trip = LENGTHS.find(l => l.id === LengthPick.for(level)), best = level === 'daily' ? Daily.best(Daily.of()) : game.best(level, LengthPick.for(level)); $('flyLine').textContent = dare ? dare.line : first ? First.line : [level === 'daily' ? LEVELS[Daily.of().level].name : LEVELS[level].free || trip.id === 'classic' && !best ? '' : trip.name, best ? 'best ' + num(best) : ''].filter(Boolean).join(', '); $('flyLine').hidden = !$('flyLine').textContent;
    $('tab-fly').classList.toggle('dot', !Daily.flown() && Object.keys(Progress.get().finished).length > 0); moreDot(); };
  const moreDot = () => $('tab-help').classList.toggle('dot', globalThis.Friends?.waiting > 0);   // a friend request is waiting for an answer
  News.on('friends', moreDot);
  const plate = () => { const p = Player.get(); $('who').textContent = p.name || Avatar.get(p.avatar).name; $('ride').textContent = `${GEAR.wings[game.wing].name} + ${GEAR.motors[game.motor].name}`; };
  const goal = () => { const n = Progress.next(), { points } = Progress.get(); return n ? `<span>${num(points)} / ${num(n.opensAt)} points to the ${n.name.replace(/^The /, '')}</span><i><u style="width:${Math.min(100, points / n.opensAt * 100)}%"></u></i>` : `<span>${num(points)} points. All gear open!</span>`; };
  const pilotTab = () => {
    const p = Player.get(), swatch = kind => c => `<button data-id="${c}" style="--c:${c}" aria-label="${kind} ${{ '#f2b632': 'yellow', '#d9573f': 'red', '#fbf0d9': 'cream', '#2f8f94': 'teal', '#4a6fa5': 'blue', '#ee7fa4': 'pink', '#7fa653': 'green', '#2b3350': 'navy', '#f29a2e': 'orange', '#8a6fae': 'purple', '#cdbb9d': 'sand', '#3b4258': 'charcoal' }[c] || c}"></button>`;
    const show = () => { const q = Player.get(), a = Avatar.get(q.avatar); for (const b of $('faces').children) b.firstChild.src = Avatar.picture({ ...q, avatar: b.dataset.id }, 120); press('faces', Avatar.CAST[q.avatar] ? q.avatar : 'gus'); press('helmets', q.helmet); press('suits', q.suit); $('bio').innerHTML = `<b>${a.name}.</b> ${a.line}`; for (const b of [...$('helmets').children, ...$('suits').children]) b.disabled = !!a.outfit; for (const k of ['helmets', 'suits']) $(k).style.opacity = a.outfit ? 0.3 : ''; plate(); };
    list('faces', Object.keys(Avatar.CAST), id => `<button data-id="${id}" aria-label="${Avatar.CAST[id].name}"><img alt=""></button>`, avatar => { Player.set({ avatar }); show(); game.greet(); });
    list('helmets', Player.HELMETS, swatch('Helmet'), helmet => { Player.set({ helmet }); show(); }); list('suits', Player.SUITS, swatch('Suit'), suit => { Player.set({ suit }); show(); });
    if (document.activeElement !== $('nameBox')) $('nameBox').value = p.name; show();
  };
  $('nameBox').oninput = () => { Player.set({ name: $('nameBox').value }); plate(); }; $('nameBox').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); }; $('nameBox').onblur = () => { $('nameBox').value = Player.get().name; scrollTo(0, 0); };
  const gearTab = () => {
    const w = tryWing || game.wing, m = tryMotor || game.motor, tag = (g, id) => Progress.gearOpen(id) ? '' : `<em>${LOCK}${num(g.opensAt)}</em>`;
    list('wings', Object.entries(GEAR.wings), ([id, g]) => `<button data-id="${id}" class="${Progress.gearOpen(id) ? '' : 'shut'}"><img src="${game.wingPicture(g)}" alt=""><b>${g.name}</b>${tag(g, id)}</button>`, id => { const ok = Progress.gearOpen(id); tryWing = ok ? null : id; if (ok) game.pickWing(id); last = 'wing'; again(); });
    list('motors', Object.entries(GEAR.motors), ([id, g]) => `<button data-id="${id}" class="${Progress.gearOpen(id) ? '' : 'shut'}">${motorPicture(g.look)}<b>${g.name.replace(/^The /, '')}</b>${tag(g, id)}</button>`, id => { const ok = Progress.gearOpen(id); tryMotor = ok ? null : id; if (ok) game.pickMotor(id); last = 'motor'; again(); });
    press('wings', w); press('motors', m); $('specs').innerHTML = last === 'wing' ? Paint.offer(w, spec(withId(GEAR.wings, w), wingBars)) : spec(withId(GEAR.motors, m), motorBars); plate();
    function again() { const at = $('page-gear').scrollTop; gearTab(); $('page-gear').scrollTop = at; $(last === 'wing' ? 'wings' : 'motors').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); view(); }
  };
  // Locked gear can be looked at, on the pilot too, but you fly with what you own
  const view = cut => game.hover({ home: 'hero', fly: 'hero', help: 'hero', settings: 'hero', pilot: 'face', gear: last }[tab], cut, tryWing || game.wing, tryMotor || game.motor);
  const open = (name, cut) => {
    tab = name; if (name === 'fly' && dare) { dare = null; flyButton(); } if (name !== 'gear') tryWing = tryMotor = null; if (name === 'gear' && !cut) last = 'wing';
    $('start').classList.toggle('home', name === 'home'); $('start').dataset.page = name;
    for (const t of TABS) { $('tab-' + t).setAttribute('aria-selected', t === name); $('tab-' + t).tabIndex = t === name || name === 'home' ? 0 : -1; $('page-' + t).hidden = t !== name; } ({ fly: flyTab, pilot: pilotTab, gear: gearTab, settings: () => modes.draw() })[name]?.(); if (name !== 'home') $('page-' + name).scrollTop = 0; if (name === 'fly') showPicked('levels', 'page-fly'); if (name === 'pilot') showPicked('faces', 'page-pilot'); view(cut);
  };
  TABS.forEach((t, i) => { $('tab-' + t).onclick = () => open(t); $('tab-' + t).onkeydown = e => { const by = { ArrowRight: 1, ArrowLeft: TABS.length - 1 }[e.key]; if (by) { const to = TABS[(i + by) % TABS.length]; open(to); $('tab-' + to).focus(); } }; });
  $('toHome').onclick = () => { const was = tab; open('home'); $('tab-' + was).focus({ preventScroll: true }); };
  const refresh = () => { plate(); $('goal').innerHTML = goal(); flyTab(); flyButton(); };
  LengthPick.onChange(() => { flyTab(); flyButton(); });
  const menu = () => { tab = 'home'; refresh(); open(tab, true); };
  News.on('progress', () => { if (game.mode === 'menu') { refresh(); if (tab === 'gear') gearTab(); } }); News.on('player', () => { if (game.mode === 'menu') { plate(); if (tab === 'pilot' && document.activeElement !== $('nameBox')) pilotTab(); } });

  // A new level takes a moment to build, so the button says so first
  let going = false;
  const go = async (b, id) => { if (going) return; going = true; const was = b.textContent, d = id === 'daily' ? Daily.of() : id.level ? id : null; if ((d?.level || id) !== game.level || (d?.length || LengthPick.for(id)) !== game.length) { b.textContent = 'Unpacking the wing...'; await new Promise(k => setTimeout(k, 50)); } try { d ? game.play(d.level, d.wing, d.motor, d.length) : game.play(id, undefined, undefined, LengthPick.for(id)); } finally { b.textContent = was; going = false; } };

  // How to fly is chosen in modes.js. The first Fly tap may ask to use tilt, and either answer starts the flight.
  const modes = makeModes(game);
  $('fly').onclick = () => { const b = $('fly'), id = !dare ? firstUp() ? First.trip : level : dare.level === 'daily' ? 'daily' : dare; $('nameBox').blur(); return modes.ready(async () => { if (game.mode !== 'menu') return; dare = null; if (Player.isNew) Player.set({}); await go(b, id); }); };

  $('again').onclick = $('restart').onclick = game.again; $('resume').onclick = game.resume; $('toMenu').onclick = $('change').onclick = $('quit').onclick = () => { tab = 'fly'; game.menu(); };
  return {
    menu, get modes() { return modes.some; },
    result: ({ first, daily, title, text, score, best, record, finished, got, level: id, restarted, tricks, streak, unsteered, carryOn }) => {
      const p = Player.get(), mood = finished ? 'win' : 'crash', next = Progress.levelAfter(id), on = !first && !daily && finished && next && Progress.levelOpen(next.id);
      $('crashT').textContent = title; $('crashP').textContent = text; $('crashS').textContent = daily && !unsteered && !restarted ? Daily.said(daily, score, best, record) : `Score ${num(score)}${tricks ? `, with ${num(tricks)} from tricks` : ''}. ${streak >= 10 ? `Longest streak ${streak}. ` : ''}` + (unsteered ? 'Steer to start scoring.' : first ? finished ? 'Next, try a real takeoff.' : 'Nobody saw that.' : restarted ? 'You restarted partway, so it stays off the leaderboard.' : record && score ? 'New best!' : `Best ${num(best)}.`); $('mug').src = Avatar.picture(p, 240, mood); $('quip').textContent = Avatar.says(p.avatar, mood); $('crash').classList.toggle('won', finished);
      $('unlocked').innerHTML = [...(got.level ? [`<p>New level: <b>${got.level.name}</b></p>`] : []), ...got.gear.map(g => `<p>New ${g.kind}: <b>${g.name}</b></p>`)].join(''); $('mark').innerHTML = got.counts ? goal() : '';
      if (got.level) level = got.level.id; $('onward').hidden = !on; $('onward').className = on ? 'go' : ''; $('again').className = on ? '' : 'go'; $('again').textContent = finished ? 'Fly it again' : carryOn ? 'Start over' : 'Send it again'; $('carryOn').hidden = !carryOn; $('carryOn').onclick = carryOn; if (carryOn) $('again').className = ''; if (on) { $('onward').textContent = next.fly || 'Next: ' + next.name; $('onward').onclick = () => { level = next.id; go($('onward'), next.id); }; }
      // After the first flight comes the real thing: whatever they came for, or the river
      if (first && finished) { $('onward').hidden = false; $('onward').className = 'go'; $('again').className = ''; $('onward').textContent = level === 'daily' ? 'Fly the daily' : LEVELS.river.fly; $('onward').onclick = () => go($('onward'), level === 'daily' ? 'daily' : level = 'river'); }
    },
    broken: () => { $('start').querySelector('main').innerHTML = '<section><p>The 3D view could not start. Check your connection and reload, or try another browser.</p></section>'; }
  };
};
