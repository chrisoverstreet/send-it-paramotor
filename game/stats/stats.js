// Chris's page: how many people fly, where they crash, what breaks. The numbers come from stats() in online/database/notes.sql,
// which answers only the accounts in send_it.watchers. It uses the sign-in the game keeps on this device.
// Anyone can send notes, so everything here is put on the page as plain text, never as HTML.
(() => {
  const $ = id => document.getElementById(id), load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, save = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const el = (tag, text = '', cls = '', ...kids) => { const e = document.createElement(tag); if (text !== '') e.textContent = text; if (cls) e.className = cls; e.append(...kids); return e; };
  const num = n => Number(n || 0).toLocaleString('en-US'), share = (n, of) => of ? Math.round(n / of * 100) + '%' : '–', some = (n, one, many = one + 's') => `${num(n)} ${n === 1 ? one : many}`, mmss = t => t == null ? '' : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  const LENGTH = { short: ', short', long: ', cross-country', daily: ', daily flight', first: ', first flight' }, WHY = { splash: 'Hit the water', hard: 'Came down too steep', fast: 'Touched down too fast', bank: 'Still turning at touchdown', collapse: 'Wing collapsed', stall: 'Wing stalled' };
  const WINGS = { pudding: 'Pudding', noodle: 'Spicy Noodle', weekend: 'Long Weekend', badidea: 'Bad Idea', darkside: 'Darkside' }, CONTROLS = { tilt: 'Tilt', thumbs: 'Thumbs', keys: 'Keyboard' };
  const words = w => { const t = String(w || 'unknown').replace(/([A-Z])/g, ' $1').toLowerCase(); return t[0].toUpperCase() + t.slice(1); }, why = w => WHY[w] || words(w);
  let names = {}, days = 7, data = null, picked = null;
  const place = (level, length) => (level === 'practice' ? 'Practice' : names[level] || words(level)) + (LENGTH[length] || '');
  const shut = (text, { game, again } = {}) => { $('why').textContent = text; $('toGame').hidden = !game; $('retry').hidden = !again; $('gate').hidden = false; $('page').hidden = true; };

  const ask = async (path, body, token) => { const r = await fetch(ONLINE.url + path, { method: 'POST', headers: { apikey: ONLINE.key, 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) }, body: JSON.stringify(body) }), d = await r.json().catch(() => null); if (!r.ok) throw { status: r.status, code: d?.code }; return d; };
  // The same shape the game keeps, saved back so the game goes on using it
  const token = async () => {
    const s = load('sendit-session'); if (!s) throw { status: 401 }; if (Date.now() < s.until) return s.token;
    const d = await ask('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh }).catch(e => { throw { status: e.status === 400 ? 401 : e.status }; }), next = { token: d.access_token, refresh: d.refresh_token, until: Date.now() + (d.expires_in - 60) * 1000, user: { id: d.user.id, email: d.user.email } };
    save('sendit-session', next); return next.token;
  };
  let turn = 0;
  const get = async () => {
    const mine = ++turn;
    try {
      const d = await ask('/rest/v1/rpc/stats', { p_days: days, p_own: $('own').checked, p_zone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York' }, await token()); if (mine !== turn) return; data = d; draw(); reports(); $('gate').hidden = true; $('page').hidden = false;
    } catch (e) {
      if (mine !== turn) return;
      if (e?.status === 401) shut('Sign in to the game on this device first, then come back to this page.', { game: true });
      else if (e?.status === 403 || e?.code === '42501') shut('This page is only for the person who runs the game.', { game: true });
      else shut('Could not get the numbers. Check your connection.', { again: true });
    }
  };

  const table = (box, heads, rows) => { const t = el('table'); t.append(el('tr', '', '', ...heads.map(h => el('th', h)))); for (const r of rows) t.append(el('tr', '', '', ...r.map(c => el('td', String(c ?? '–'))))); box.replaceChildren(rows.length ? t : el('p', 'Nothing yet.', 'small')); };
  const ago = at => { const m = Math.round((Date.now() - new Date(at)) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
  const draw = () => {
    const d = data; for (const b of document.querySelectorAll('[data-days]')) b.setAttribute('aria-pressed', +b.dataset.days === days);
    $('now').textContent = d.now ? some(d.now, 'flight') + ' in the air right now' : 'Nobody in the air right now';
    const notes = []; if (d.full?.length) notes.push('Some days had more notes than the daily limit, so their numbers are too low.'); if (!d.visits && !d.flights) notes.push(d.since ? 'Nobody has played in this time.' : 'No visits recorded yet. They start with the first person to open the new version.'); $('note').textContent = notes.join(' '); $('note').hidden = !notes.length;
    $('tiles').replaceChildren(...[[num(d.visits), 'visits'], [num(d.fresh), 'of them new players'], [share(Math.min(d.visits_flown, d.visits), d.visits), 'of visits had a flight'], [num(d.flights), 'flights'], [share(d.finished, d.flights - d.now), 'finished'], [num(d.minutes), 'minutes flown']].map(([n, t]) => el('div', '', '', el('b', n), el('span', t))));

    const broke = d.errors.map(e => { const x = el('details'), s = el('summary', e.what); s.append(el('small', `${some(e.times, 'time')}, last ${ago(e.latest)}. ${e.place ? 'In: ' + e.place + '. ' : ''}${e.devices.join('; ')}. Version ${e.version || 'unknown'}`)); x.append(s, el('pre', e.stack || 'No more details came with this one.')); return x; });
    if (d.vanished) broke.push(el('p', `${some(d.vanished, 'flight')} ended without a word. That's usually a phone that lost its connection or closed the game to free memory.`, 'small'));
    $('errors').replaceChildren(...(broke.length ? broke : [el('p', 'Nothing. No errors reported in this time.', 'small')]));

    const top = Math.max(1, ...d.days.map(x => x.flights)), few = d.days.length <= 8;
    $('days').replaceChildren(...d.days.map((x, i) => { const on = new Date(x.day + 'T12:00'), b = el('i'), show = few || x.flights === top || i === d.days.length - 1; b.style.height = x.flights / top * 100 + 'px'; const c = el('div', '', '', el('em', show && x.flights ? num(x.flights) : ''), b, el('em', few || i % Math.ceil(d.days.length / 6) === 0 ? on.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '')); c.title = `${on.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: ${some(x.flights, 'flight')}, ${num(x.finished)} finished, ${some(x.visits, 'visit')}`; return c; }));

    const order = ['practice', ...Object.keys(names)], levels = [...d.levels].sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level) || a.length.localeCompare(b.length)), key = l => l.level + '/' + l.length;
    if (!levels.some(l => key(l) === picked)) picked = levels.length ? key(levels.reduce((a, b) => b.crashed > a.crashed ? b : a)) : null;
    $('levels').replaceChildren(...(levels.length ? levels.map(l => {
      const bar = el('span', '', 'bar'); for (const [n, c] of [[l.finished, 'fin'], [l.crashed, 'cra'], [l.stopped, 'sto']]) if (n) { const i = el('i', '', c); i.style.flex = n; bar.append(i); }
      const b = el('button', '', 'level', el('b', place(l.level, l.length)), bar, el('small', `${some(l.flights, 'flight')}: ${share(l.finished, l.flights)} finished, ${share(l.crashed, l.flights)} crashed, ${share(l.stopped, l.flights)} stopped` + (l.finished ? `. Usual finish ${num(l.score)} points, ${mmss(l.seconds)}` : '')));
      b.setAttribute('aria-pressed', key(l) === picked); b.onclick = () => { picked = key(l); draw(); $('map').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }; return b;
    }) : [el('p', 'Nothing yet.', 'small')])); map();

    const f = d.first; $('first').textContent = f.flights ? `${some(f.flights, 'first-ever flight')}: ${share(f.finished, f.flights)} finished and ${share(f.crashed, f.flights)} crashed. ${some(f.again, 'player')} went on to a second flight.` : 'Nobody new has flown in this time.';
    table($('devices'), ['Device', 'Flights', 'Finished', 'Frames a second', 'Jerky', 'Vanished', 'Loads in'], d.devices.map(x => [x.device, num(x.flights), share(x.finished, x.flights), x.fps, x.slow == null ? null : x.slow + '%', num(x.vanished), x.ms == null ? null : (x.ms / 1000).toFixed(1) + ' s']));
    table($('controls'), ['Controls', 'Flights', 'Finished'], d.controls.map(x => [CONTROLS[x.controls] || words(x.controls), num(x.flights), share(x.finished, x.flights)]));
    table($('wings'), ['Wing', 'Flights', 'Finished'], d.wings.map(x => [WINGS[x.wing] || words(x.wing), num(x.flights), share(x.finished, x.flights)]));
    $('recent').replaceChildren(...(d.recent.length ? d.recent.slice(0, 15).map(r => {
      const end = { finished: `Finished with ${num(r.score)} points in ${mmss(r.seconds)}` + (r.landing === 'crash' ? ', then crashed the landing' : ''), crashed: `Crashed ${r.place == null ? '' : r.place + '% of the way '}(${why(r.why).toLowerCase()})`, quit: `Stopped ${r.place ?? 0}% of the way`, left: `Closed the game ${r.place ?? 0}% of the way`, vanished: 'Never heard how it ended', now: 'In the air now' }[r.how] || r.how;
      return el('p', `${place(r.level, r.length)}. ${end}.`, '', el('small', [ago(r.at), r.device + (r.app ? ' app' : ''), WINGS[r.wing] || r.wing, CONTROLS[r.controls], r.before ? some(r.before, 'earlier flight') : 'first flight ever', r.restarted && 'retry from partway', r.together && 'group flight', r.own && 'yours'].filter(Boolean).join(', ')));
    }) : [el('p', 'Nothing yet.', 'small')]));
  };
  // Players who were reported, and what to do about them (online/database/safety.sql). Taking someone out asks once more in place.
  const REASON = { name: 'Offensive name', cheating: 'Cheating', bothering: 'Bothering people', other: 'Something else' };
  const SAID = { fine: 'Closed. Nothing changed for them.', rename: 'Name taken down. They have a made-up one now and can\'t use the old one again.', suspend: 'Done. They\'re out until you let them back in.', restore: 'They\'re back in. Their old name stays down.' };
  const reports = async () => {
    let d; try { d = await ask('/rest/v1/rpc/reports', {}, await token()); } catch (e) { if (e?.status === 404) $('reports').hidden = true; else { $('reports').hidden = false; $('reportNote').textContent = 'Could not get the reports. Reload to try again.'; } return; }
    $('reports').hidden = false; $('reportNote').textContent = $('reportNote').textContent.startsWith('Could not') ? '' : $('reportNote').textContent;
    const act = (p, ruling, text, sure) => { const b = el('button', text); b.onclick = async () => {
      if (sure && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = sure; b.classList.add('sure'); return; } b.disabled = true;
      try { await ask('/rest/v1/rpc/settle', { p_tag: p.tag || null, p_phone: p.phone || null, p_ruling: ruling }, await token()); $('reportNote').textContent = `${p.name}: ${SAID[ruling]}`; await reports(); } catch { b.disabled = false; $('reportNote').textContent = 'That didn\'t go through. Try again.'; }
    }; return b; };
    const open = d.open.map(p => el('div', '', 'report', el('b', p.name), el('small', [p.phone ? 'In a group flight, may be a guest' : `${num(p.score)} points overall`, `reported by ${some(p.people, 'person', 'people')}`, p.suspended && 'already out'].filter(Boolean).join(', ')),
      el('ul', '', '', ...p.reports.map(r => el('li', `${REASON[r.reason] || r.reason}${r.note ? `: "${r.note}"` : ''}`, '', el('small', [r.name !== p.name && `called "${r.name}" then`, r.place && (r.place === 'group flight' || !names[r.place] ? r.place : names[r.place]), r.guest && 'from a guest', ago(r.at)].filter(Boolean).join(', '))))),
      el('div', '', 'acts', act(p, 'fine', 'Nothing wrong'), ...(p.tag ? [act(p, 'rename', 'Take down name', 'Yes, take it down')] : []), act(p, 'suspend', p.tag ? 'Suspend player' : 'Keep out of groups', p.tag ? 'Yes, suspend' : 'Yes, keep out'))));
    const out = d.out.map(p => el('div', '', 'report', el('b', p.name), el('small', (p.tag ? 'Suspended: off the leaderboards, no friends' : 'Kept out of group flights') + (p.at ? ', ' + ago(p.at) : '')), el('div', '', 'acts', act(p, 'restore', 'Let back in', 'Yes, let back in'))));
    $('reportList').replaceChildren(...(open.length ? open : [el('p', 'None waiting.', 'small')]), ...(out.length ? [el('h3', 'Out right now'), ...out] : []));
  };
  // Where people crash along one level, in 25 steps from takeoff to finish
  const map = () => {
    const box = $('map'); box.hidden = !picked; if (!picked) return; const [level, length] = picked.split('/'), here = data.crashes.filter(c => c.level === level && c.length === length), total = here.reduce((n, c) => n + c.n, 0), bins = Array.from({ length: 25 }, () => ({ n: 0, why: {} })), reasons = {};
    for (const c of here) { if (c.place != null) { const b = bins[Math.min(24, Math.floor(c.place / 4))]; b.n += c.n; b.why[c.why] = (b.why[c.why] || 0) + c.n; } const r = reasons[c.why] ||= { n: 0, at: {} }; r.n += c.n; if (c.place != null) r.at[c.place] = (r.at[c.place] || 0) + c.n; }
    box.replaceChildren(el('h2', 'Crashes on ' + place(level, length))); if (!total) return box.append(el('p', 'No crashes here in this time.', 'small'));
    const most = Math.max(...bins.map(b => b.n)), strip = el('div'); strip.id = 'strip'; strip.setAttribute('role', 'img'); strip.setAttribute('aria-label', 'Crashes from takeoff to finish; the table below has the same numbers');
    strip.append(...bins.map((b, i) => { const x = el('i'); x.style.height = b.n / (most || 1) * 100 + '%'; x.title = `${i * 4} to ${i * 4 + 4}% of the way: ${some(b.n, 'crash', 'crashes')}` + Object.entries(b.why).map(([w, n]) => `\n${why(w)}: ${n}`).join(''); return x; }));
    const t = el('div', '', 'scroll'); t.style.marginTop = '14px'; box.append(strip, el('div', '', 'ends', el('span', 'Takeoff'), el('span', 'Finish')), t);
    table(t, ['What they hit', 'Crashes', 'Mostly at'], Object.entries(reasons).sort((a, b) => b[1].n - a[1].n).slice(0, 12).map(([w, r]) => { const at = Object.entries(r.at).sort((a, b) => b[1] - a[1])[0]; return [why(w), num(r.n), at ? at[0] + '%' : null]; }));
  };

  for (const b of document.querySelectorAll('[data-days]')) b.onclick = () => { days = +b.dataset.days; get(); };
  $('own').checked = !!load('sendit-stats-own'); $('own').onchange = () => { save('sendit-stats-own', $('own').checked || null); get(); };
  $('mine').checked = !!load('sendit-own'); $('mine').onchange = () => save('sendit-own', $('mine').checked || null);
  $('retry').onclick = get; document.addEventListener('visibilitychange', () => { if (!document.hidden) get(); });
  if (!ONLINE.url) return shut('This page only works on the public website.', {});
  fetch('../links/levels.json').then(r => r.json()).then(n => { names = n; }).catch(() => {}).then(get);
})();
