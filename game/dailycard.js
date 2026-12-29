// A daily flight's result, made to be pasted in a group chat: ten squares for how the flight went, the landing, the score and
// a link. It gives away nothing about the course or the gear. The day's best flight is kept, so it can be sent later too.
// Also: who won yesterday among your friends, and starting on the daily when a daily link was opened. Listens to News only.
globalThis.DailyCard = (() => {
  if (!globalThis.document) return {};                         // the checks load the rules without a page
  const $ = id => document.getElementById(id), KEY = 'sendit-daily-card', PARTS = 10, num = n => Math.round(n).toLocaleString('en-US');
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, save = c => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch {} };
  const today = () => { const c = load(); return c.day === Daily.today() && c.squares ? c : null; };
  const arrived = globalThis.Invite?.arrived?.level === 'daily' || new URLSearchParams(location.search).has('daily');   // from someone's daily link

  // ---- The squares. The yellow diamonds are split into ten equal parts in flying order, so every square covers as many.
  const PINK = '🟪', MOST = '🟩', HALF = '🟨', FEW = '🟥', NOT = '⬛', ENDS = { butter: '🧈', landed: '🪂', thump: '🍑', crash: '🤕' };
  const MEANS = `${PINK} nearly all, and a pink ${MOST} nearly all the diamonds ${HALF} about half ${FEW} few. At the end: ${ENDS.butter} butter ${ENDS.landed} good ${ENDS.thump} hard landing`;
  const after = (d, leg, s) => (d.leg || 0) > leg || (d.leg || 0) === leg && d.s > s;
  // got: the diamonds hit. at: { leg, s } where the flight ended in a crash, or null when it reached the finish.
  const squares = (course, got, at) => {
    const order = (a, b) => (a.leg || 0) - (b.leg || 0) || a.s - b.s, all = [...course.gems].sort(order), part = i => Math.min(PARTS - 1, Math.floor(i * PARTS / all.length));
    const parts = Array.from({ length: PARTS }, () => ({ all: 0, hit: 0, pink: false }));
    all.forEach((d, i) => { const p = parts[part(i)]; p.all++; if (got.has(d)) p.hit++; });
    for (const d of course.wingGems) if (got.has(d)) { const i = all.findIndex(g => after(g, d.leg || 0, d.s)); parts[part(i < 0 ? all.length - 1 : i)].pink = true; }
    const stop = at ? (i => i < 0 ? PARTS - 1 : part(i))(all.findIndex(d => after(d, at.leg, at.s))) : PARTS;
    return parts.map((p, i) => i > stop ? NOT : i === stop ? '💥' : p.hit >= p.all * 0.8 ? p.pink ? PINK : MOST : p.hit >= p.all * 0.4 ? HALF : FEW).join('');
  };

  // ---- Watching a flight
  let got = null, at = null, far = 0, end = '';
  News.on('start', o => { got = o.daily && !o.restarted ? new Set() : null; at = null; end = ''; });
  News.on('gem', o => { if (o.at) got?.add(o.at); });
  News.on('crash', () => { if (!got || at || end || done) return; at = { leg: sendIt.leg, s: sendIt.input.guide?.s || 0 }; far = Math.min(99, Math.floor(sendIt.progress() * 100)); });
  let done = false; News.on('start', () => { done = false; }); News.on('finish', () => { done = true; });
  News.on('landing', o => { end = ENDS[o.how] || ''; });
  News.on('result', r => {
    draw($('dailyResult'), null); $('crash').classList.toggle('daily', !!r.daily); if (!r.daily) return;
    let c = load(); if (c.day !== r.daily) c = { day: r.daily, tries: 0 }; if (r.score > 0) c.tries++;
    const better = !c.squares || (r.finished !== c.finished ? r.finished : r.score > c.score);
    if (got && r.score > 0 && better) Object.assign(c, { squares: squares(sendIt.course, got, r.finished ? null : at || { leg: 0, s: 0 }), end: r.finished ? end : '', finished: r.finished, score: r.score, time: r.time, far, on: c.tries });
    save(c); if (c.squares) draw($('dailyResult'), c);
  });

  // ---- The text
  const th = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'), clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const named = day => new Date(day + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const home = () => globalThis.Online?.ready ? location.origin + '/' : document.querySelector('meta[property="og:url"]').content;   // the private test page has no address anyone else can open
  const link = day => { const own = globalThis.Friends?.link?.('daily:' + day); return own?.includes('/f/') ? own : home() + '?daily'; };
  const text = c => { const row = Daily.row(c.day); return [`Send It daily, ${named(c.day)}`, c.squares + c.end, c.finished ? `${num(c.score)} points in ${clock(c.time)}, ${th(c.on)} try` : `${num(c.score)} points, crashed ${c.far}% of the way`, row > 1 ? `🔥 ${row} days in a row` : '', crown ? '👑 Won yesterday' : '', link(c.day)].filter(Boolean).join('\n'); };
  // The phone's own share sheet where there is one, then the clipboard, then a box to copy from
  const send = async (c, b) => {
    const words = text(c), say = t => { const was = b.dataset.was ||= b.textContent; b.textContent = t; b.setAttribute('aria-label', t); clearTimeout(b.wait); b.wait = setTimeout(() => { b.textContent = was; b.setAttribute('aria-label', 'Send your squares to a chat'); }, 2500); };
    if (navigator.share && matchMedia('(pointer:coarse)').matches) try { await navigator.share({ text: words }); return; } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(words); say('Copied!'); } catch { box.querySelector('textarea').value = words; box.showModal(); box.querySelector('textarea').select(); }
  };
  const box = document.createElement('dialog'); box.id = 'dailyText'; box.setAttribute('aria-labelledby', 'dailyTextT'); box.innerHTML = '<h2 id="dailyTextT">Copy your result</h2><textarea readonly rows="6" aria-label="Your result"></textarea><button>Close</button>'; box.querySelector('button').onclick = () => box.close(); document.body.append(box);
  const draw = (spot, c) => {
    if (!spot) return; spot.textContent = ''; if (!c) return;
    const strip = document.createElement('button'), go = document.createElement('button'), means = document.createElement('p'); strip.className = 'strip'; strip.textContent = c.squares + c.end; strip.setAttribute('aria-label', 'What the squares mean'); strip.setAttribute('aria-expanded', false);
    go.className = 'send'; go.textContent = 'Send'; go.setAttribute('aria-label', 'Send your squares to a chat'); go.onclick = () => send(c, go); means.className = 'means'; means.textContent = MEANS; means.hidden = true;
    strip.onclick = () => { means.hidden = !means.hidden; strip.setAttribute('aria-expanded', !means.hidden); }; spot.append(strip, go, means);
  };

  // ---- On the menu, under the daily's note: yesterday's winner, and today's squares to send again
  const before = () => { const [y, m, d] = Daily.today().split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10); };
  let shown = null, crown = false, turn = 0;
  const winner = async () => {
    const mine = ++turn; crown = false; if (!globalThis.Online?.ready || !Online.user) return '';
    const b = await Online.board('daily:' + before(), null, false, null, true).catch(() => null), first = b?.rows?.[0]; if (mine !== turn || !first || b.players < 2) return '';   // nobody to beat isn't a win
    crown = !!first.me; return first.me ? `You won yesterday with ${num(first.score)}.` : `${first.name} won yesterday with ${num(first.score)}.`;
  };
  const menu = async () => {
    const spot = $('dailyLine'), on = shown === 'daily'; if (!spot) return; draw(spot, on ? today() : null); if (!on) return;
    const line = await winner(); if (!line || shown !== 'daily') return; spot.querySelector('.won')?.remove(); const p = document.createElement('p'); p.className = 'won'; p.textContent = line; today() ? spot.append(p) : spot.prepend(p);   // before flying, the one to beat; afterwards, your own squares first
  };
  News.on('level', o => { shown = o.id; menu(); }); News.on('account', () => { if (sendIt?.mode === 'menu') menu(); else winner(); });
  return { arrived, squares, text, today };
})();
