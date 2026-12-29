// Friends: the panel behind the Friends button, the welcome someone gets from a share link, and adding people from the leaderboard.
// Talks to Online for everything. The rules (who may ask whom) are in online/database/schema.sql.
globalThis.Friends = (() => {
  if (!Online.ready) return { share: null };                    // Claude's private preview can't reach the server
  const { esc, num, face, panel, signIn } = Panels, NONE = { code: null, findable: true, friends: [], asking: [], asked: [] };
  let mine = NONE, loaded = false, at = 0, query = '', found = null, trouble = '', turn = 0, typing;
  const ui = panel('friends', 'Friends'), $ = s => ui.body.querySelector(s);

  // ---- A line that slides in over anything, even an open panel
  const toast = document.createElement('div'); toast.id = 'toast'; toast.setAttribute('role', 'status'); toast.setAttribute('popover', 'manual'); document.body.append(toast); let gone;
  const tell = text => { toast.textContent = text; const note = document.getElementById('hello'); toast.style.top = note && !note.hidden ? note.getBoundingClientRect().bottom + 8 + 'px' : ''; toast.classList.add('on'); try { toast.hidePopover(); } catch {} try { toast.showPopover(); } catch {} clearTimeout(gone); gone = setTimeout(() => { toast.classList.remove('on'); try { toast.hidePopover(); } catch {} }, 4500); };
  const why = e => e.status === 0 ? 'No connection. Check your signal and try again.' : e.code === '53400' ? 'That\'s a lot of tries. Take a break and come back in an hour.' : 'Something went wrong. Try again.';

  // ---- Sharing: the phone's own share sheet where there is one, otherwise the link is copied
  const share = async (text, url) => {
    if (navigator.share && matchMedia('(pointer:coarse)').matches) try { await navigator.share({ text, url }); return ''; } catch (e) { if (e.name === 'AbortError') return ''; }
    try { await navigator.clipboard.writeText(url); return 'Link copied. Paste it anywhere.'; } catch { return url; }
  };
  const link = board => Invite.link(Online.user && mine.code, board);

  // ---- The list
  const load = async (force) => {
    if (!Online.user) return; if (!force && Date.now() - at < 30000) return; at = Date.now(); const who = Online.user.id;
    try { const d = await Online.friends.mine(); if (Online.user?.id !== who || !d) return; mine = d; loaded = true; trouble = ''; } catch (e) { at = 0; trouble = why(e); }
    badge(); draw();
  };
  let told = 0;   // News 'friends' says when the number of people waiting for an answer changes
  const badge = () => { const b = document.querySelector('.accountBtns [data-do=friends]'), n = mine.asking.length; if (b) b.innerHTML = 'Friends' + (n ? ` <i class="count" aria-label="${n} waiting">${n}</i>` : ''); if (n !== told) News.tell('friends', { waiting: told = n }); };
  const BUTTONS = { friends: p => `${globalThis.Ghosts?.friend(p) || ''}<button data-do="drop" data-tag="${p.tag}" class="plain">Remove</button>`, asked: p => `<span class="asked">Asked</span><button data-do="drop" data-tag="${p.tag}" class="plain" aria-label="Take back the ask to ${esc(p.name)}">Undo</button>`,
    asking: p => `<button data-do="ask" data-tag="${p.tag}" class="yes">Accept</button><button data-do="drop" data-tag="${p.tag}" class="plain">No thanks</button>`, none: p => `<button data-do="ask" data-tag="${p.tag}">Add</button>` };
  const row = p => `<li>${face(p)}<span class="who"><b>${esc(p.name)}</b><span>${p.levels ? `${num(p.score)} over ${p.levels} level${p.levels === 1 ? '' : 's'}` : 'No finished flights yet'}</span></span><span class="do">${(BUTTONS[p.tie] || BUTTONS.none)(p)}${Safety.more(p)}</span></li>`;
  const group = (title, list) => list.length ? `<h3>${title}</h3><ul>${list.map(row).join('')}</ul>` : '';
  const people = () => {
    if (query.length >= 2) return found ? found.length ? `<ul>${found.map(row).join('')}</ul>` : `<p class="none">No pilot found with "${esc(query)}" in the name. Send them your link instead.</p>` : '<p class="none">Looking...</p>';
    const all = group('Wants to be friends', mine.asking) + group(`Friends (${mine.friends.length})`, mine.friends) + group('Waiting for an answer', mine.asked);
    return all || `<p class="none">${loaded ? 'No friends here yet. Send your link to the group chat, and everyone who signs in from it lands on this list.' : trouble ? '' : 'Loading...'}</p>`;
  };
  const draw = () => {
    if (!ui.d.open) return; const user = Online.user; ui.d.classList.toggle('guest', !user);
    const together = globalThis.Live?.ready ? '<button class="go" data-do="live">Fly together now</button>' : '';   // live/live.js; guests can use it too
    if (!$('.people') || !!$('.mineLink') !== !!user) ui.body.innerHTML = user
      ? `<div class="mineLink">${together}<button class="go" data-do="share">Send your link</button><button data-do="copy">Copy link</button><p>Whoever signs in from your link becomes your friend right away.</p>
          <label class="findMe"><input type="checkbox" name="findable"> Others can find me by name</label><button class="plain" data-do="renew">Make a new link</button></div>
         <div class="find"><input type="search" name="q" maxlength="16" placeholder="Find a pilot by name" aria-label="Find a pilot by name" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><p class="note" role="status"></p><div class="people" aria-live="polite"></div></div>`
      : `<div class="people">${together}<p>${Invite.who ? `Sign in, and you and <b>${esc(Invite.who)}</b> are friends.` : 'Sign in to add friends and see how you rank against them.'}</p><div class="row"><button class="go" data-do="signin">Sign in</button><button data-do="share">Share the game</button></div><p class="note" role="status"></p></div>`;
    if (!user) return; $('[name=findable]').checked = mine.findable; $('.people').innerHTML = people(); $('.note').textContent = trouble; for (const b of ui.body.querySelectorAll('.mineLink button:not([data-do=live])')) b.disabled = !mine.code;
  };
  const search = async () => {
    const n = ++turn, q = query; if (q.length < 2) { found = null; return draw(); }
    try { const d = await Online.friends.find(q); if (n !== turn) return; found = d || []; trouble = ''; } catch (e) { if (n !== turn) return; found = []; trouble = why(e); } draw();
  };
  ui.body.oninput = e => { if (e.target.name !== 'q') return; query = e.target.value.trim(); found = null; turn++; clearTimeout(typing); typing = setTimeout(search, 350); draw(); };
  ui.body.onkeydown = e => { if (e.key === 'Enter' && e.target.name === 'q') e.target.blur(); };
  ui.body.onchange = async e => { if (e.target.name !== 'findable') return; const on = e.target.checked; mine.findable = on; try { await Online.friends.findable(on); } catch (err) { mine.findable = !on; trouble = why(err); draw(); } };
  // Changes someone's standing everywhere it shows: this list, a search, and the leaderboard
  const ask = async tag => { const tie = await Online.friends.ask(tag); for (const p of found || []) if (p.tag === tag) p.tie = tie; await load(true); return tie; };
  const drop = async tag => { await Online.friends.drop(tag); for (const p of found || []) if (p.tag === tag) p.tie = null; await load(true); };
  ui.body.onclick = async e => {
    const b = e.target.closest('button[data-do]'); if (!b || b.disabled) return; const { do: what, tag } = b.dataset, note = t => { const n = $('.note'); if (n) n.textContent = t; };
    if (what === 'signin') { ui.d.close(); return signIn(); }
    if (what === 'live') { ui.d.close(); return Live.open(); }
    if (what === 'share') return note(await share('Come fly with me in Send It.', link()));
    if (what === 'copy') { try { await navigator.clipboard.writeText(link()); b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy link'; }, 1600); } catch { note(link()); } return; }
    // Ending a friendship and changing the link ask once more in place
    const sure = what === 'renew' ? 'Yes, stop the old link' : what === 'drop' && mine.friends.some(p => p.tag === tag) ? 'Remove?' : '';
    if (sure && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = sure; b.classList.add('bad'); return; }
    b.disabled = true;
    try { if (what === 'ask') await ask(tag); if (what === 'drop') await drop(tag); if (what === 'renew') { mine.code = await Online.friends.renew(); delete b.dataset.sure; b.classList.remove('bad'); b.textContent = 'Make a new link'; draw(); note('Done. Only your new link works now.'); } }
    catch (err) { trouble = why(err); draw(); b.disabled = false; }
  };
  const open = () => { query = ''; found = null; trouble = ''; ui.body.innerHTML = ''; ui.open(); draw(); load(true); };

  // ---- Arriving from someone's link
  const hi = panel('invited', 'You\'re invited'); hi.body.onclick = e => { const b = e.target.closest('button'); if (!b) return; hi.d.close(); if (b.dataset.do === 'signin') signIn(); else if (b.dataset.do === 'play') globalThis.Ghosts?.start(); };
  const calm = () => globalThis.sendIt?.mode === 'menu' && !document.querySelector('dialog[open]');
  const welcome = (p, text, guest) => {
    if (!calm()) return; greeted = true; const l = Invite.arrived; hi.title.textContent = guest ? 'You\'re invited' : 'Friends!';
    const board = l?.level && (l.day ? 'daily:' + l.day : l.level), dare = p.dare && board ? `<p><b>${esc(p.name)}</b> scored <b>${num(p.dare)}</b> on ${esc(Panels.called(board))}. Beat that.</p>` : '';
    hi.body.innerHTML = `<div class="from">${face(p)}<div>${dare}<p>${text}</p></div></div><div class="row"><button class="go" data-do="play" autofocus>${globalThis.Ghosts?.dared ? 'Race ' + esc(p.name) : 'Let\'s fly'}</button>${guest ? '<button data-do="signin">Sign in</button>' : ''}</div>`; hi.open();
  };
  let card = null, greeted = false;
  const look = Invite.arrived || Invite.code ? Online.friends.invite(Invite.code, Invite.arrived?.level, Invite.arrived?.day).catch(() => null) : Promise.resolve(null);
  look.then(p => { if (!p) return; card = p; Invite.who = Invite.code && p.name; draw(); });
  const greet = async () => { const p = await look; await globalThis.Ghosts?.arriving; if (p && !Online.user && Invite.arrived) welcome({ ...p, dare: p.score }, `Sign in any time and you and ${esc(p.name)} become friends. You can play without it too.`, true); };
  addEventListener('load', () => setTimeout(greet, 700));       // after a returning player's sign-in has been read

  let joining = false;
  const join = async () => {
    const code = Invite.code; if (!code || joining) return; joining = true;
    try {
      const p = await Online.friends.join(code); await look; await globalThis.Ghosts?.arriving; const from = Invite.arrived; Invite.done(); if (p?.me) return;
      if (!p) { if (from) tell('That friend link doesn\'t work any more. Ask for a new one.'); return; }
      const text = p.tie !== 'friends' ? 'That link can\'t add you as a friend.' : p.fresh ? `You and ${p.name} are friends now.` : `You and ${p.name} are already friends.`; if (p.tie !== 'friends' && !from) return;
      await load(true); if (from && p.tie === 'friends' && calm() && !greeted) welcome({ ...p, dare: card?.score }, esc(text)); else if (p.fresh || from) tell(text);
    } catch (e) { if (e.code === '53400') Invite.done(); } finally { joining = false; }   // no signal: the code stays, and the next start tries again
  };
  News.on('blocked', () => { if (ui.d.open && query.length >= 2) search(); load(true); });
  News.on('synced', () => { join().then(() => load()); });
  News.on('menu', () => { badge(); load(); }); News.on('player', badge);
  News.on('account', () => { if (!Online.user) { mine = NONE; loaded = false; at = 0; found = null; } badge(); draw(); });
  return { open, ask, share, link, tell, why, get code() { return mine.code; }, get waiting() { return mine.asking.length; } };
})();
