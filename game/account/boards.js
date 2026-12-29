// The Leaderboard and Sign in buttons, their two panels, and what shows after a finished flight. Talks to Online for everything.
{
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), num = n => Number(n || 0).toLocaleString('en-US');
  const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, th = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const levels = () => Object.values(LEVELS).filter(l => !l.free).sort((a, b) => a.order - b.order);
  const face = p => `<img alt="" src="${globalThis.Avatar?.picture ? Avatar.picture(p, 40) : helmet(p)}">`;
  const helmet = p => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M5 25a15 15 0 0 1 30 0v7H5z" fill="${/^#[0-9a-f]{6}$/i.test(p.helmet) ? p.helmet : '#d9573f'}" stroke="#22304a" stroke-width="3"/><path d="M14 20h21v8H18z" fill="#86c8d6" stroke="#22304a" stroke-width="3"/></svg>`);
  const panel = (id, title) => {
    const d = document.createElement('dialog'); d.id = id; d.className = 'panel'; d.setAttribute('aria-labelledby', id + 'T');
    d.innerHTML = `<header><h2 id="${id}T">${title}</h2><button class="shut" aria-label="Close">&times;</button></header><div class="body"></div>`;
    d.querySelector('.shut').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); };
    document.body.append(d); return { d, title: d.querySelector('h2'), body: d.querySelector('.body'), open: () => { if (!d.open) d.showModal(); } };
  };
  const board = panel('boards', 'Leaderboard'), door = panel('signin', 'Sign in');

  // ---- Leaderboard
  const filters = document.createElement('div'); filters.className = 'filters'; board.title.after(filters);
  const everyone = document.createElement('div'); everyone.className = 'everyone'; everyone.setAttribute('role', 'group'); everyone.setAttribute('aria-label', 'Who'); everyone.hidden = !Online.ready; board.title.after(everyone); board.title.classList.toggle('sr', Online.ready); let friends = false;
  let level = null, wing = null, motor = null, length = 'classic', day = 0, week = true, turn = 0;
  const lengths = () => globalThis.LENGTHS || [], isDaily = () => level === 'daily', at = () => Online.boardOf(level, length, isDaily() && date());
  const date = (back = day) => { const [y, m, d] = Daily.today().split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - back)).toISOString().slice(0, 10); };   // day: 0 is today, 1 yesterday
  const called = id => { if (/^daily:/.test(id)) return globalThis.Daily && id.slice(6) === date(0) ? 'today\'s flight' : 'the daily flight'; const [l, n] = String(id).split('-'), len = n && lengths().find(x => x.id === n); return (LEVELS[l]?.name || 'the course') + (len ? `, ${len.name.toLowerCase()}` : ''); };
  // Anyone on the board can be asked to be a friend
  const tie = r => globalThis.Ghosts?.mark(r, at()) || (!r.tag || friends ? '' : r.tie === 'friends' ? '<span class="pal">Friend</span>' : r.tie === 'asked' ? '<span class="pal">Asked</span>' : `<button class="add" data-tag="${esc(r.tag)}" aria-label="${r.tie ? 'Accept' : 'Add'} ${esc(r.name)} as a friend">+</button>`);
  const row = r => `<li class="${r.me ? 'me' : ''} r${r.rank}"><b class="rank">${r.rank}</b>${face(r)}<span class="who"><b>${esc(r.name)}</b><span>${r.wing ? time(r.seconds) + ', ' + esc((GEAR.wings[r.wing]?.name || r.wing) + (r.motor ? ' + ' + (GEAR.motors[r.motor]?.name || r.motor).replace(/^The /, '') : '')) : r.levels + (r.levels === 1 ? ' level' : ' levels')}</span></span>${tie(r)}${r.me || !Online.ready ? '' : Safety.more(r, at())}<b class="pts">${num(r.score)}</b></li>`;
  const empty = () => friends ? Online.user ? 'None of your friends have flown this one yet. Add more with the Friends button on the menu.' : 'Sign in to see how you rank against your friends.' : Online.ready ? isDaily() ? day ? 'Nobody finished yesterday\'s flight.' : 'Nobody has finished today\'s flight yet. Go be first.' : week ? 'Nobody has posted here this week. The top spot is yours for the taking.' : 'Nobody has posted here yet. Go be first.' : 'No finished flights here yet. Land one and it shows up.';
  const fill = async () => {
    const mine = ++turn, list = board.body.querySelector('.list'), foot = board.body.querySelector('.foot');
    dress(); list.setAttribute('aria-busy', true); let data, trouble = false;
    if (friends && !Online.user) data = { rows: [], me: null }; else if (Online.ready) try { data = await Online.board(at(), wing, week, motor, friends); } catch { trouble = true; }
    if (mine !== turn) return;                                  // another tab was picked meanwhile
    data ||= Online.local(at(), wing, motor); list.removeAttribute('aria-busy');
    list.innerHTML = data.rows.length ? `<ol>${data.rows.map(row).join('')}</ol>` : `<p class="none">${empty()}</p>`; list.scrollTop = 0;
    const out = data.me && !data.rows.some(r => r.me);
    foot.innerHTML = (out ? `<ol>${row(data.me)}</ol>` : '') + (trouble ? '<p>Can\'t reach the leaderboard. These are this phone\'s flights. <button class="plain" data-do="retry">Try again</button></p>'
      : !Online.ready ? '<p>Your best flights on this phone.</p>'
      : !Online.user ? `<p>${Online.waiting ? `You have ${Online.waiting === 1 ? 'a score' : Online.waiting + ' scores'} ready to post.` : 'Sign in to get on the board.'} <button class="plain" data-do="signin">Sign in</button></p>` : '');
  };
  // Everyone flies the same course and gear in the daily flight, so its board has days instead of filters
  const dress = () => {
    const d = isDaily(), row = board.body.querySelector('.lengths'), o = d && Daily.of(date()); filters.style.visibility = d ? 'hidden' : ''; everyone.innerHTML = pick('who', '', 'Everyone', !friends) + pick('who', 1, 'Friends', friends); row.hidden = d ? false : !level || !lengths().length;
    row.innerHTML = d ? pick('day', 0, 'Today', !day) + pick('day', 1, 'Yesterday', day) + `<span>${esc(`${called(Online.boardOf(o.level, o.length))}, ${GEAR.wings[o.wing].name} + ${GEAR.motors[o.motor].name.replace(/^The /, '')}`)}</span>` : lengths().map(l => pick('length', l.id, l.name, length === l.id)).join('');
  };
  const pick = (what, id, text, on) => `<button data-${what}="${esc(id)}" aria-pressed="${!!on}">${esc(text)}</button>`;
  const draw = () => {
    board.body.innerHTML = `<div class="tabs" role="group" aria-label="Level">${pick('level', '', 'Overall', !level)}${globalThis.Daily ? pick('level', 'daily', 'Daily flight', isDaily()) : ''}${levels().map(l => pick('level', l.id, l.name, level === l.id)).join('')}</div>
      <div class="main"><div class="two lengths" role="group" aria-label="Which course" hidden></div><div class="list" tabindex="0" aria-live="polite"></div><div class="foot"></div></div>`;
    const choose = (label, any, from, now) => `<select aria-label="${label}">${[['', any], ...Object.entries(from).map(([id, g]) => [id, g.name])].map(([id, n]) => `<option value="${esc(id)}"${(now || '') === id ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    filters.innerHTML = `<div class="two" role="group" aria-label="When"${Online.ready ? '' : ' hidden'}>${pick('week', 1, 'This week', week)}${pick('week', '', 'All time', !week)}</div>
      ${choose('Wing', 'Any wing', GEAR.wings, wing)}${choose('Motor', 'Any motor', GEAR.motors, motor)}`;
    filters.onchange = e => { const v = e.target.value || null; e.target.ariaLabel === 'Wing' ? wing = v : motor = v; fill(); };
  };
  board.body.onclick = filters.onclick = everyone.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { level: l, week: w, length: n, day: y, who, tag } = b.dataset;
    if (tag) { b.disabled = true; Friends.ask(tag).then(t => { const s = document.createElement('span'); s.className = 'pal'; s.textContent = t === 'friends' ? 'Friend' : 'Asked'; b.replaceWith(s); }, err => { b.disabled = false; Friends.tell(Friends.why(err)); }); return; }
    if (b.dataset.do === 'signin') return openDoor(); if (b.dataset.do === 'retry') return fill();
    if (l != null) level = l || null; if (w != null) week = !!w; if (n != null) length = n; if (y != null) day = +y; if (who != null) friends = !!who;
    for (const o of b.parentElement.children) o.setAttribute('aria-pressed', o === b); fill();
  };
  const openBoard = (l = level, n = length) => { level = l; length = n || 'classic'; day = 0; draw(); board.open(); board.body.querySelector('.tabs [aria-pressed=true]').scrollIntoView({ block: 'center', inline: 'center' }); fill(); };   // with many levels the list scrolls
  globalThis.Leaderboard = { open: openBoard }; globalThis.Panels = { esc, num, face, panel, called, signIn: () => openDoor() };   // Leaderboard.open('daily') from anywhere

  // ---- Sign in, and the account once you're in
  const G = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  const A = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M17.05 12.54c-.03-2.9 2.37-4.29 2.48-4.36-1.35-1.97-3.45-2.24-4.2-2.27-1.79-.18-3.49 1.05-4.4 1.05-.9 0-2.3-1.03-3.79-1-1.95.03-3.74 1.13-4.75 2.88-2.02 3.51-.52 8.71 1.45 11.56.97 1.39 2.12 2.96 3.63 2.9 1.46-.06 2.01-.94 3.77-.94s2.26.94 3.8.91c1.57-.03 2.56-1.42 3.52-2.82 1.11-1.62 1.57-3.19 1.59-3.27-.03-.01-3.05-1.17-3.1-4.64zM14.15 4.03c.8-.97 1.34-2.32 1.19-3.67-1.15.05-2.55.77-3.38 1.74-.74.86-1.39 2.23-1.22 3.55 1.29.1 2.6-.65 3.41-1.62z"/></svg>';
  let address = '', step = 'start', saving = null;   // saving: the finished flight it was opened for
  const note = (text, bad) => { const n = door.body.querySelector('.note'); if (n) { n.textContent = text; n.classList.toggle('bad', !!bad); } };
  // Runs a button's work once at a time, and shows what went wrong in plain words
  const busy = async (button, work) => {
    if (button.disabled) return; button.disabled = true; note('');
    try { await work(); } catch (e) {
      note(e.say ? e.say : e.status === 0 ? 'No connection. Check your signal and try again.' : e.status === 429 ? 'Too many tries. Wait a minute, then try again.' : /otp|token|expired/i.test(e.code + e.message) ? 'That code didn\'t work. Check it, or send a new one.'
        : /email/i.test(e.code + e.message) ? 'That email address didn\'t work. Check the spelling.' : 'Something went wrong. Try again.', true);
    } finally { button.disabled = false; }
  };
  // Under the account: connect Apple, so either sign-in opens this pilot. other: Apple already had a pilot with something in it, so it asks before joining them.
  let other = null;
  const drawAlso = () => {
    const box = door.body.querySelector('.also'), d = Online.apple?.doors; if (!box) return; if (!d) other = null;
    const n = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`;
    box.innerHTML = !d ? '' : other ? `<p>Your Apple sign-in already has a pilot, <b>${esc(other.name)}</b>, with ${[other.scores && n(other.scores, 'course score'), other.friends && n(other.friends, 'friend')].filter(Boolean).join(' and ')}. Join it into <b>${esc(globalThis.Player?.get().name)}</b>? The best scores, progress and friends of both are kept. The name ${esc(other.name)} goes away, and this can't be undone.</p>
        <div class="row"><button data-do="join">Join them</button><button class="plain" data-do="apart">Keep them apart</button></div>`
      : !d.apple ? `<button class="apple" data-do="connect">${A} Connect Apple</button><p class="small">Then Apple opens this same pilot too.</p>`
      : d.other ? '<p class="small">Apple is connected. Every way you sign in opens this pilot.</p>' : '<p class="small">Also have a pilot from Google? Sign in with Google, then connect Apple there to join the two.</p>';
  };
  const drawDoor = () => {
    const user = Online.user, b = door.body; door.title.textContent = user ? 'Your account' : step === 'code' ? 'Check your email' : step === 'gone' ? 'Account deleted' : saving ? 'Save your score?' : 'Sign in';
    if (user) {
      b.innerHTML = `<form><label>Pilot name<input name="name" maxlength="16" autocomplete="nickname" required value="${esc(globalThis.Player?.get().name)}"></label><button>Save</button></form>
        <p>${/@privaterelay\.appleid\.com$/.test(user.email) ? 'Signed in with Apple, with your email hidden.' : `Signed in as ${esc(user.email)}. Only you can see this.`}</p><div class="also"></div><p class="note" role="status"></p>
        <div class="row"><button data-do="out">Sign out</button><button class="plain" data-do="remove">Delete my account</button></div>`;
      drawAlso(); b.querySelector('form').hidden = !globalThis.Player;
      b.querySelector('form').onsubmit = e => { e.preventDefault(); Player.set({ name: e.target.name.value.trim() }); note('Saved.'); };
    } else if (step === 'gone') {
      b.innerHTML = `<p>Your account and scores are gone. One step is left, and only you can do it: telling Apple to forget your sign-in.</p><p>On your iPhone, open <b>Settings</b>, tap your name, then <b>Sign in with Apple</b>. Choose <b>Send It</b>, then <b>Delete</b>.</p>
        <div class="row"><button data-do="no">Done</button></div>`;
    } else if (step === 'code') {
      b.innerHTML = `<p>We sent a code to <b>${esc(address)}</b>. Type it here, or tap the link in the email.</p>
        <form><label>Code<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,12}" maxlength="12" required></label><button class="go">Sign in</button></form><p class="note" role="status"></p>
        <div class="row"><button class="plain" data-do="resend">Send a new code</button><button class="plain" data-do="back">Use another email</button></div>`;
      b.querySelector('form').onsubmit = e => { e.preventDefault(); busy(e.submitter || b.querySelector('.go'), () => Online.code(address, e.target.code.value.replace(/\D/g, ''))); };
    } else {
      b.innerHTML = `<p>${saving ? `Sign in to save your <b>${num(saving.score)}</b> on ${esc(called(Online.boardOf(saving.level, saving.length, saving.daily)))} to the leaderboard.` : 'Put your scores on the leaderboard, and keep your progress on every phone you play on.'}${globalThis.Invite?.who ? ` You and <b>${esc(Invite.who)}</b> become friends too.` : ''}</p>
        <button class="google" data-do="google">${G} Continue with Google</button>${Online.apple ? `
        <button class="apple" data-do="apple">${A} Continue with Apple</button><p class="small">Been here before with Google? In Apple's window, choose <b>Share My Email</b>, so the same address opens the same pilot.</p>` : ''}
        ${ONLINE.email ? `<form><label>Or use your email<input name="email" type="email" autocomplete="email" placeholder="you@example.com" required value="${esc(address)}"></label><button>Send me a code</button></form>` : ''}<p class="note" role="status"></p>
        <p class="small">For ages 13 and up. Your pilot name and scores are public. Your email never is. <a href="account/privacy.html" target="_blank" rel="noopener">Privacy</a></p>${saving ? '<div class="row"><button class="plain" data-do="no">Not now</button></div>' : ''}`;
      if (ONLINE.email) b.querySelector('form').onsubmit = e => { e.preventDefault(); address = e.target.email.value.trim(); busy(e.submitter || b.querySelector('form button'), async () => { await Online.email(address); step = 'code'; drawDoor(); b.querySelector('input').focus(); }); };
    }
  };
  door.body.onclick = e => {
    const b = e.target.closest('button[data-do]'); if (!b) return;
    ({ google: () => busy(b, () => Online.google()), apple: () => busy(b, () => Online.apple.signIn()), no: () => door.d.close(), out: () => busy(b, Online.signOut), back: () => { step = 'start'; drawDoor(); },
      resend: () => busy(b, async () => { await Online.email(address); note('Sent. Check your spam folder too.'); }),
      connect: () => busy(b, async () => { other = await Online.apple.connect(); drawAlso(); if (Online.apple.doors?.apple) note('All set.'); }),
      join: () => busy(b, async () => { await Online.apple.join(other); other = null; drawAlso(); note('Joined.'); }),
      apart: () => { Online.apple.leave(other); other = null; drawAlso(); note('Nothing changed.'); },
      // Asks once more in place, since this can't be undone
      remove: () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Yes, delete it for good'; b.classList.add('bad'); return note('This deletes your sign-in, your name and every posted score. It can\'t be undone.', true); } busy(b, async () => { if (await Online.remove()) { step = 'gone'; drawDoor(); } else door.d.close(); }); } })[b.dataset.do]?.();
  };
  const openDoor = (flight = null) => { saving = flight; if (!Online.user && step !== 'code') step = 'start'; other = null; Online.apple?.prepare(); if (Online.user) Online.apple?.look().then(drawAlso, () => {}); drawDoor(); door.open(); };

  // "You're signed in", for a few seconds at the top. A new player gets a made-up name, so it offers to change that.
  const hi = document.createElement('div'); hi.id = 'hello'; hi.setAttribute('role', 'status'); hi.hidden = true; document.body.append(hi); let saved = null, bye, refused = false;   // refused: the server turned their name down
  const drawHello = () => { const name = globalThis.Player?.get().name || ''; hi.innerHTML = `<p>${refused ? `That name isn't allowed, so you're <b>${esc(name)}</b> for now.` : `You're signed in${name ? ` as <b>${esc(name)}</b>` : ''}.${saved ? ` Your ${num(saved.score)} on ${esc(called(saved.level))} is saved.` : ''}`}</p>${/^Pilot \d+$/.test(name) ? '<button class="plain">Change name</button>' : ''}`; };
  const hello = up => { refused = false; saved = up.at(-1) || (hi.hidden ? null : saved); hi.hidden = false; drawHello(); clearTimeout(bye); bye = setTimeout(() => { hi.hidden = true; }, 6000); };
  hi.onclick = e => { hi.hidden = true; if (e.target.closest('button')) openDoor(); };
  News.on('name refused', ({ name }) => {
    const box = door.d.open && door.body.querySelector('input[name=name]'); if (box) { box.value = name; return note('That name isn\'t allowed. Try another.', true); }
    refused = true; hi.hidden = sendIt.mode === 'fly'; drawHello(); clearTimeout(bye); bye = setTimeout(() => { hi.hidden = true; }, 8000);
  });
  News.on('player', () => { if (!hi.hidden) drawHello(); }); News.on('start', () => { hi.hidden = true; });

  // ---- Sign in or out: beside the name on the Pilot tab, and in the top corner of the home screen
  const line = document.createElement('div'), label = document.getElementById('nameBox').parentElement, inOut = document.createElement('button'); line.id = 'nameLine'; inOut.hidden = !Online.ready; label.before(line); line.append(label, inOut);
  const corner = document.createElement('button'); corner.id = 'homeSign'; corner.hidden = !Online.ready; document.querySelector('#start header').after(corner);
  const drawLine = () => { for (const b of [inOut, corner]) { b.textContent = Online.user ? 'Sign out' : 'Sign in'; b.disabled = false; } };
  inOut.onclick = corner.onclick = () => { if (!Online.user) return openDoor(); inOut.disabled = corner.disabled = true; Online.signOut(); };

  // ---- Menu buttons
  const spot = document.getElementById('account') || document.getElementById('player').appendChild(document.createElement('div'));
  const buttons = () => {
    const user = Online.user; drawLine();
    spot.classList.add('accountBtns'); spot.innerHTML = `<button data-do="boards">Leaderboard</button>${Online.ready ? `<button data-do="friends">Friends</button><button data-do="signin">${user ? 'Account' : 'Sign in'}</button>` : ''}<button data-do="safety">Help and safety</button>`;
  };
  spot.onclick = e => { const b = e.target.closest('button'); if (b) b.dataset.do === 'boards' ? openBoard() : b.dataset.do === 'friends' ? Friends.open() : b.dataset.do === 'safety' ? Safety.open() : openDoor(); };

  // ---- After a flight. Only finished flights go on the board.
  const after = document.getElementById('afterFlight'); let flight = 0, last = null, asked = false, tapped = false;   // asked: this visit. tapped: a button on these results
  const place = (d, when) => `<b>${th(d.me.rank)}</b> of ${num(d.players)} ${when}`;
  const standing = r => {
    const w = r.week, gap = w.next && w.next.score - w.me.score;
    return `You're ${r.daily ? place(w, 'today') : `${place(w, 'this week')}, ${place(r.all, 'all time')}`}.${w.next ? gap > 0 ? ` ${num(gap)} more to pass ${esc(w.next.name)}.` : ` Tied with ${esc(w.next.name)}, who was faster.` : ' Nobody is above you.'}`;
  };
  const LATER = 'Couldn\'t post your score right now. It\'s saved, and will go up when you\'re back online.';
  const show = text => { after.innerHTML = `<p>${text} <button class="plain" data-do="boards">Leaderboard</button></p>`; };   // one line, so the big buttons stay on a short screen
  const invite = () => { after.innerHTML = '<p>Sign in to save this score to the leaderboard. <button class="plain" data-do="signin">Sign in</button></p>';
    // The window opens by itself once a visit, and only for someone who is just looking: the joke, the score and Share come first
    const it = last; setTimeout(() => { if (!asked && !tapped && last === it && !Online.user && after.offsetParent && !document.querySelector('dialog[open]')) { asked = true; openDoor(it); } }, 6000); };
  document.getElementById('crash').addEventListener('click', e => { if (e.target.closest('button, a')) tapped = true; }, true);
  News.on('result', async r => {
    const n = ++flight; tapped = false; after.innerHTML = ''; last = null; if (!r.finished || r.restarted || LEVELS[r.level]?.free) return;
    last = r; const sent = Online.finished(r).catch(e => e); if (!Online.ready) return show(''); if (!Online.user) return r.score ? invite() : show('');
    show('Posting your score...'); const back = await sent; if (n !== flight) return;
    show(back?.week ? standing({ ...back, daily: r.daily }) : back?.code === '22023' ? 'The leaderboard didn\'t accept this score.' : LATER);
  });
  after.onclick = e => { const b = e.target.closest('button'); if (!b) return; b.dataset.do === 'boards' ? openBoard(last?.daily ? 'daily' : last?.level, last?.length) : openDoor(last); };

  // ---- Keep everything in step with signing in and out
  News.on('menu', buttons); News.on('player', buttons); News.on('blocked', () => { if (board.d.open) fill(); });
  News.on('account', async () => {
    buttons(); if (board.d.open) fill(); const notice = Online.takeNotice(), fresh = Online.takeFresh(), user = Online.user, up = Online.takePosted();
    // Just signed in: the window gets out of the way, and a short line says it worked
    if (fresh && user) { door.d.close(); step = 'start'; saving = null; hello(up); } else if (up.length && !hi.hidden) hello(up);
    if (door.d.open || notice) { if (!(user && door.d.contains(document.activeElement) && document.activeElement.name === 'name')) drawDoor(); door.open(); if (notice) note(notice, true); }
    if (user && last && after.querySelector('[data-do=signin]')) { const l = last, id = Online.boardOf(l.level, l.length, l.daily); show('Posting your score...');   // said first: syncing brings more of this same news, and each round would start another
      await Online.sync().catch(() => {}); const [w, a] = await Promise.all([Online.board(id, null, true), Online.board(id, null, false)]).catch(() => []); if (last === l) show(w?.me && a?.me ? standing({ week: w, all: a, daily: l.daily }) : LATER); }
  });
  buttons();
}
