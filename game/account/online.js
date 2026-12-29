// Sign-in, posting scores and reading leaderboards. No screens here: those are in boards.js.
// Talks straight to Supabase's web addresses, so there is no library to download. The rules are in online/database/schema.sql.
globalThis.Online = (() => {
  const { url, key } = ONLINE, ready = !!(url && key), here = location.origin + location.pathname;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const boardOf = (level, length, daily) => daily ? 'daily:' + daily : level && length && length !== 'classic' ? level + '-' + length : level;   // short and long courses have boards of their own, and so does each day's daily flight (daily:2026-12-28)
  let session = ready ? load('sendit-session', null) : null, notice = '', fresh = false, posted = [];
  const changed = () => News.tell('account');

  // Every request: gives up after 12 seconds, and turns failures into { message, status, code }
  const ask = async (path, body, token, method = 'POST') => {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 12000);
    let r, data;
    try {
      r = await fetch(url + path, { method, signal: stop.signal, headers: { apikey: key, 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) });
      data = await r.json().catch(() => null);
    } catch { throw { message: 'No connection', status: 0 }; } finally { clearTimeout(timer); }
    if (!r.ok) throw { message: data?.msg || data?.message || data?.error_description || 'Something went wrong', status: r.status, code: data?.error_code || data?.code };
    return data;
  };

  // The session: a token that lasts an hour, and a second one that fetches the next
  const keep = d => { session = { token: d.access_token, refresh: d.refresh_token, until: Date.now() + (d.expires_in - 60) * 1000, user: { id: d.user.id, email: d.user.email } }; save('sendit-session', session); };
  const forget = () => { session = null; save('sendit-session', null); changed(); };
  let renewing;
  const token = async () => {
    if (!session) throw { message: 'Signed out', status: 401 };
    if (Date.now() < session.until) return session.token;
    return renewing ||= ask('/auth/v1/token?grant_type=refresh_token', { refresh_token: session.refresh })
      .then(d => { if (!session) throw { message: 'Signed out', status: 401 }; keep(d); return session.token; }, e => { if (e.status === 400 || e.status === 401 || e.status === 403) forget(); throw e; })
      .finally(() => { renewing = null; });
  };
  const call = async (name, args = {}) => ask('/rest/v1/rpc/' + name, args, await token());

  // The player's name, pilot and progress follow them to any phone
  let quiet = false, saveTimer, synced = false;
  const quietly = f => { quiet = true; try { f(); } finally { quiet = false; } };
  const mergeProgress = p => { globalThis.Progress?.merge(p || {}); globalThis.Paint?.merge(p?.paint); globalThis.Goals?.merge(p?.goals); globalThis.Logbook?.merge(p?.logbook); };
  const pushPlayer = async () => {
    const p = globalThis.Player?.get() || {}, sent = p.name || '';
    const back = await call('save_player', { p_name: sent, p_avatar: p.avatar || '', p_helmet: p.helmet || '', p_suit: p.suit || '', p_progress: { ...globalThis.Progress?.get(), paint: globalThis.Paint?.all(), goals: globalThis.Goals?.all(), logbook: globalThis.Logbook?.all() } });
    const ours = back && back.name !== sent && (globalThis.Player?.get().name || '') === sent; if (ours) quietly(() => Player.set({ name: back.name }));
    boards.clear(); changed();
    if (ours && /[\p{L}\p{N}]/u.test(sent) && /^Pilot \d{4}$/.test(back.name)) News.tell('name refused', { name: back.name });   // last, because the news above redraws the account window
  };
  const sync = async () => {
    const theirs = await call('my_player');
    if (theirs) quietly(() => { const { name, avatar, helmet, suit } = theirs; globalThis.Player?.set(Object.fromEntries(Object.entries({ name, avatar, helmet, suit }).filter(([, v]) => v))); mergeProgress(theirs.progress); });
    synced = true; await pushPlayer(); News.tell('synced'); await flush();
  };
  const later = () => { if (quiet || !session || !synced) return; clearTimeout(saveTimer); saveTimer = setTimeout(() => pushPlayer().catch(() => {}), 1200); };
  News.on('player', later); News.on('progress', later); News.on('paint', later); News.on('goals', later); News.on('logbook', later);

  // Finished flights. The best on each level, wing and motor is kept on this phone, and waits its turn until it's posted.
  const mine = load('sendit-finishes', {}), waiting = load('sendit-unsent', {}), slot = f => f.level + '|' + f.wing + '|' + f.motor, beats = (a, b) => !b || a.score > b.score || (a.score === b.score && a.seconds < b.seconds);
  const hold = f => { const k = slot(f); if (beats(f, waiting[k])) { waiting[k] = f; save('sendit-unsent', waiting); } };
  const named = id => { const [p_level, day] = (id || '').split(':'); return { p_level: p_level || null, ...(day && { p_day: day }) }; };
  const post = async f => {
    const r = await call('post_score', { ...named(f.level), p_wing: f.wing, p_motor: f.motor, p_score: f.score, p_seconds: f.seconds }); boards.clear(); globalThis.Ghosts?.posted(); return r;
  };
  // A score the server turns down for good is dropped, and anything else is tried again later
  const hopeless = e => e.code === '22023';
  let flushing;
  const flush = () => flushing ||= (async () => {
    for (const [k, f] of Object.entries(waiting)) {
      if (f.who && f.who !== session?.user.id) continue;       // someone else's flight on a shared phone
      try { await post(f); posted.push(f); } catch (e) { if (!hopeless(e)) throw e; }
      if (waiting[k] === f) { delete waiting[k]; save('sendit-unsent', waiting); }
    }
  })().finally(() => { flushing = null; changed(); });
  const finished = async ({ level, length, daily, wing, motor, score, time }) => {
    const f = { level: boardOf(level, length, daily), wing, motor, score, seconds: Math.round(time * 100) / 100, who: session?.user.id };
    if (daily) for (const [k, o] of Object.entries(mine)) if (/^daily:/.test(k) && o.level.slice(6) < new Date(Date.now() - 6e8).toISOString().slice(0, 10)) delete mine[k];   // last week's dailies
    if (beats(f, mine[slot(f)])) { mine[slot(f)] = f; save('sendit-finishes', mine); }
    if (!ready) return null; if (!session) { hold(f); return null; }
    try { return await post(f); } catch (e) { if (!hopeless(e)) hold(f); throw e; }
  };

  // Boards are remembered for 20 seconds, so flipping between tabs is instant
  const boards = new Map();
  const board = async (level, wing, week, motor = null, friends = false) => {
    const k = [level, wing, week, motor, friends].join('|'), old = boards.get(k); if (old && Date.now() - old.at < 20000) return old.data;
    const data = await ask('/rest/v1/rpc/board', { ...named(level), p_wing: wing, p_week: week, p_motor: motor, ...(friends && { p_friends: true }) }, session ? await token().catch(() => null) : null);
    boards.set(k, { at: Date.now(), data }); return data;
  };
  // The same shape, from this phone's own flights
  const local = (level, wing, motor) => {
    const best = {}; for (const f of Object.values(mine)) if ((level ? f.level === level : LEVELS[f.level]) && (!motor || f.motor === motor) && (!wing || f.wing === wing) && beats(f, best[f.level])) best[f.level] = f;
    const all = Object.values(best), p = globalThis.Player?.get() || {}; if (!all.length) return { players: 0, rows: [], me: null };
    const me = { rank: 1, ...p, name: p.name || 'You', score: all.reduce((n, f) => n + f.score, 0), seconds: all.reduce((n, f) => n + f.seconds, 0), wing: level ? all[0].wing : null, motor: level ? all[0].motor : null, levels: all.length, me: true };
    return { players: 1, rows: [me], me };
  };

  // Friends (friends.js). Changing who is a friend changes the boards too.
  const tied = async (name, args) => { const d = await call(name, args); boards.clear(); return d; };
  const friends = {
    mine: () => call('my_friends'), find: name => call('find_players', { p_name: name }), ask: tag => tied('ask_friend', { p_tag: tag }), drop: tag => tied('drop_friend', { p_tag: tag }),
    join: code => tied('join_friend', { p_code: code }), renew: () => call('new_link'), findable: on => call('set_findable', { p_on: on }),
    invite: (code, level, day) => ask('/rest/v1/rpc/invite', { p_code: code, p_level: level || null, p_day: day || null })   // who a link is from; works signed out
  };

  // Reporting and blocking (safety.js, online/database/safety.sql). Blocking changes the boards too.
  const safety = {
    block: tag => tied('block_player', { p_tag: tag }), unblock: tag => tied('unblock_player', { p_tag: tag }), blocks: () => call('my_blocks'),
    report: (tag, reason, note, place) => call('report_player', { p_tag: tag, p_reason: reason, p_note: note, p_place: place }),
    reportGroup: async (phone, name, reason, note) => ask('/rest/v1/rpc/report_group', { p_phone: phone, p_name: name, p_reason: reason, p_note: note }, session ? await token().catch(() => null) : null)   // guests can too
  };

  // Flights to race against (ghosts.js, online/database/ghosts.sql)
  const runs = {
    list: () => call('friend_runs'), of: (tag, level, day) => call('friend_run', { p_tag: tag, p_level: level, p_day: day }), link: (code, level, day) => ask('/rest/v1/rpc/link_run', { p_code: code, p_level: level, p_day: day }),
    post: r => call('post_run', { p_level: r.board, p_day: r.day, p_wing: r.wing, p_motor: r.motor, p_score: r.score, p_seconds: r.seconds, p_paint: r.paint, p_track: r.track })
  };

  // Google: leaves for Google's page and comes back with ?code=, which only this browser can swap for a session
  const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const google = async (provider = 'google') => {
    const secret = b64(crypto.getRandomValues(new Uint8Array(48))), hash = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))));
    save('sendit-verifier', secret);
    location.href = `${url}/auth/v1/authorize?provider=${provider}&redirect_to=${encodeURIComponent(here)}&code_challenge=${hash}&code_challenge_method=s256`;
  };
  // Apple: its own small script opens Apple's window over the game, or Face ID's on an iPhone, and hands back a signed note that Supabase checks.
  // This way needs no secret key, so nothing expires. ONLINE.apple is the website's Services ID in Chris's Apple developer account, which also lists
  // the addresses it may be used from. The iPhone app has its own button (ios/web/after.js), so this one stays out of the way there.
  // Apple's one-time code from a sign-in goes to our server, which needs it to cancel that sign-in if the player ever deletes their account (online/functions/apple).
  // The iPhone app leaves its code in sessionStorage under sendit-apple-code before it reloads. Never in the way: without it, deleting still works.
  const keepCode = (code, app = false) => { if (code && session) token().then(t => ask('/functions/v1/apple', { do: 'keep', code, app }, t)).catch(() => {}); };
  const apple = !ready || !ONLINE.apple || globalThis.APP ? null : (() => {
    let script, nonce = '', set = false, code = ''; const hex = bytes => Array.from(bytes, x => x.toString(16).padStart(2, '0')).join('');
    // Everything slow happens before the tap: browsers only allow a window that opens right away
    const prepare = () => (script ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js'; s.onload = ok; s.onerror = () => { script = null; s.remove(); no({ message: 'No connection', status: 0 }); }; document.head.append(s); })).then(async () => {
      if (set) return; const n = hex(crypto.getRandomValues(new Uint8Array(24))), hash = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(n)))); if (set) return;
      AppleID.auth.init({ clientId: ONLINE.apple, scope: 'email', redirectURI: location.origin + '/', nonce: hash, usePopup: true }); nonce = n; set = true;
    });
    // Apple's window, then Supabase's answer to it. Nothing back means the player closed the window.
    const show = async () => {
      if (!set) await prepare(); let d; const used = nonce;
      try { d = await AppleID.auth.signIn(); } catch (e) {
        const why = e?.error || ''; if (/closed|cancel/.test(why)) return; if (/block/.test(why)) throw { say: 'Your browser blocked Apple\'s window. Allow pop-ups for this site, or sign in another way.' }; throw { say: 'Apple sign-in didn\'t work. Try again, or sign in another way.' };
      }
      set = false; code = d.authorization.code || ''; return ask('/auth/v1/token?grant_type=id_token', { provider: 'apple', id_token: d.authorization.id_token, nonce: used }).catch(e => { prepare().catch(() => {}); throw e.status === 0 || e.status === 429 ? e : { say: 'Apple sign-in didn\'t work. Try again, or sign in another way.' }; });
    };
    const signIn = async () => { const d = await show(); if (!d) return; keep(d); keepCode(code); fresh = true; changed(); await sync().catch(() => {}); };

    // Connecting Apple to the pilot that's signed in. Apple's answer always opens some pilot: this one already (same email), a brand new one, or an older one.
    // Any other pilot is joined into this one (online/database/join.sql). If it has scores or friends, connect() returns it, so the player can say yes to join() first.
    let doors = null;   // { who, apple, other }: which sign-ins open the pilot that's signed in now
    const look = async () => { const who = session?.user.id; if (!who || doors?.who === who) return; const all = (await ask('/auth/v1/user', null, await token(), 'GET')).identities || []; doors = { who, apple: all.some(i => i.provider === 'apple'), other: all.some(i => i.provider !== 'apple') }; };
    const connect = async () => {
      const who = session?.user.id, d = await show(); if (!d) return null; if (!who || session?.user.id !== who) throw { say: 'You\'re signed out. Sign in and try again.' };
      if (d.user.id === who) { keepCode(code); doors = { who, apple: true, other: true }; return null; }
      const other = { who, token: d.access_token }, has = await ask('/rest/v1/rpc/join_ask', {}, other.token); Object.assign(other, { name: has.name, scores: has.scores, friends: has.friends });
      if (has.scores || has.friends) return other; await join(other); return null;
    };
    const join = async other => {
      if (session?.user.id !== other.who) throw { say: 'You\'re signed out. Sign in and try again.' };
      const { code: hand } = await ask('/rest/v1/rpc/join_ask', {}, other.token), theirs = await ask('/rest/v1/rpc/my_player', {}, other.token);
      if (theirs) quietly(() => mergeProgress(theirs.progress));   // before the join, so nothing is lost if the signal drops halfway
      await call('join_take', { p_code: hand }); keepCode(code); doors = { who: other.who, apple: true, other: true }; boards.clear(); await sync().catch(() => {});
    };
    const leave = other => { prepare().catch(() => {}); return ask('/auth/v1/logout?scope=local', {}, other.token).catch(() => {}); };
    return { prepare: () => prepare().catch(() => {}), signIn, look, connect, join, leave, get doors() { return session && doors?.who === session.user.id ? doors : null; } };
  })();
  // Email: sends a code to type in and a link to tap. Either one works.
  const email = address => ask('/auth/v1/otp?redirect_to=' + encodeURIComponent(here), { email: address, create_user: true });
  const code = async (address, digits) => { keep(await ask('/auth/v1/verify', { type: 'email', email: address, token: digits })); fresh = true; changed(); await sync().catch(() => {}); };
  const signOut = async () => { const t = session?.token; clearTimeout(saveTimer); synced = false; boards.clear(); forget(); if (t) await ask('/auth/v1/logout?scope=local', {}, t).catch(() => {}); };
  // Returns true when the player still has to cancel their Apple sign-in themselves
  const remove = async () => {
    const t = await token(); let hand = false;
    try { hand = (await ask('/functions/v1/apple', { do: 'delete' }, t)).apple === 'hand'; }
    catch { hand = await ask('/auth/v1/user', null, t, 'GET').then(u => (u.identities || []).some(i => i.provider === 'apple'), () => !!apple?.doors?.apple); await call('delete_me'); }
    synced = false; clearTimeout(saveTimer); for (const [k, f] of Object.entries(waiting)) if (f.who === session?.user.id) delete waiting[k]; save('sendit-unsent', waiting); boards.clear(); forget(); return hand;
  };

  // Coming back from Google or from the emailed link
  const arrive = async () => {
    const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1)), wrong = q.get('error_description') || h.get('error_description'), back = q.get('code'), secret = load('sendit-verifier', null);
    if (wrong || back || h.get('access_token')) history.replaceState(null, '', here);
    if (wrong) { notice = /expired|invalid/i.test(wrong) ? 'That link has expired or was already used. Send yourself a new one.' : 'Sign-in was canceled.'; return changed(); }
    try {
      if (back && secret) { save('sendit-verifier', null); keep(await ask('/auth/v1/token?grant_type=pkce', { auth_code: back, code_verifier: secret })); fresh = true; }
      else if (h.get('access_token')) { const t = h.get('access_token'); keep({ access_token: t, refresh_token: h.get('refresh_token'), expires_in: +h.get('expires_in') || 3600, user: await ask('/auth/v1/user', null, t, 'GET') }); fresh = true; }
    } catch { notice = 'Sign-in didn\'t go through. Try again.'; }
    try { const c = sessionStorage.getItem('sendit-apple-code'); if (c) { sessionStorage.removeItem('sendit-apple-code'); keepCode(c, true); } } catch {}
    changed(); if (session) await sync().catch(() => {});
  };
  // Anything a bad connection held up gets another go when the signal returns, and each time the menu opens
  const catchUp = () => { if (session && settled && (!synced || Object.keys(waiting).length)) (synced ? flush() : sync()).catch(() => {}); };
  let settled = false;
  // Signed in or out in another tab, such as by the emailed link
  addEventListener('storage', e => {
    if (!ready || e.key !== 'sendit-session') return; const had = session; session = load('sendit-session', null);
    if (session && !had) { fresh = true; changed(); sync().catch(() => {}); } else if (had && !session) { synced = false; clearTimeout(saveTimer); boards.clear(); changed(); }
  });
  if (ready) { addEventListener('load', () => arrive().finally(() => { settled = true; })); addEventListener('online', catchUp); News.on('menu', catchUp); }

  return {
    ready, google, apple, email, code, signOut, remove, board, boardOf, local, finished, sync, friends, safety, runs: ready ? runs : null,
    get user() { return session?.user || null; }, get waiting() { return Object.values(waiting).filter(f => !f.who || f.who === session?.user.id).length; },
    takeNotice: () => { const n = notice; notice = ''; return n; }, takeFresh: () => { const f = fresh; fresh = false; return f; },
    takePosted: () => { const p = posted; posted = []; return p; }   // held-up scores that went up since the last ask
  };
})();
