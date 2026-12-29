// Group flights, the connection: joins a room by its code, keeps the socket alive, and hands out what it hears. No screens here:
// those are in group.js. The room itself is online/worker/rooms.js, and its rules win over anything decided here.
// Loaded before online.js, which reads the page's address, so a /g/ link is tidied away first.
// A dropped connection never touches the flight. It's tried again quietly, and the same phone gets its own seat back.
globalThis.Live = (() => {
  const ON = true;   // <- false turns the whole feature off: no button, no socket, and /g/ links just open the game
  const KEY = 'sendit-group', LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789', random = (n, all) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => all[b % all.length]).join('');
  const m = /^\/g\/([a-hjkmnp-z2-9]{10})(?:\/([a-z0-9-]{1,40}))?\/?$/.exec(globalThis.location?.pathname || '');
  if (globalThis.location?.pathname?.startsWith('/g/')) history.replaceState(null, '', '/' + location.search + location.hash);
  // Kept while this tab lives, so sharing the link, a reload or signing in with Google all come back to the same seat
  let group = null; try { group = JSON.parse(sessionStorage.getItem(KEY)); } catch {} if (group && Date.now() - group.at > 60 * 60e3) group = null;
  const keep = () => { try { group ? sessionStorage.setItem(KEY, JSON.stringify(group)) : sessionStorage.removeItem(KEY); } catch {} };
  const split = id => { const p = /^([a-z0-9]+?)(?:-(short|long|daily-\d{4}-\d\d-\d\d))?$/.exec(id || ''); return { level: p?.[1] || 'river', length: p?.[2] || 'classic' }; };
  if (m && group?.code !== m[1]) group = { code: m[1], key: random(32, '0123456789abcdef'), at: Date.now(), ...split(m[2]) };
  const ready = ON && !!(globalThis.ONLINE?.url && ONLINE.key) && typeof document === 'object' && typeof WebSocket === 'function'; if (!ready) group = null; keep();

  // The same from one group to the next, so someone who blocked this phone doesn't meet it again. The room shows others only a print of it.
  let pass = null; try { pass = localStorage.getItem('sendit-pass'); if (ready && !/^[0-9a-f]{32}$/.test(pass || '')) localStorage.setItem('sendit-pass', pass = random(32, '0123456789abcdef')); } catch {}

  const TRIES = [400, 1000, 2000, 4000, 8000, 15000]; let ws = null, tries = 0, timer, checking, heard = 0, room = null, state = 'off', hello = () => ({});
  const tell = (name, o) => News.tell('live ' + name, o), be = s => { if (state !== s) { state = s; tell('state', { state }); } };
  // state: off, joining, in, lost (trying again), or why it stopped: full, elsewhere, out, failed
  const send = o => { if (ws?.readyState !== 1 || state !== 'in') return false; try { ws.send(JSON.stringify(o)); return true; } catch { return false; } };
  const drop = () => { clearTimeout(timer); clearTimeout(checking); const old = ws; ws = null; if (old) { old.onopen = old.onmessage = old.onclose = old.onerror = null; try { old.close(); } catch {} } };
  const again = () => {
    drop(); if (!group) return; if (tries >= 4 && !room) return be('failed'); be(room ? 'lost' : 'joining');
    timer = setTimeout(connect, TRIES[Math.min(tries++, TRIES.length - 1)] * (0.8 + Math.random() * 0.4));
  };
  const connect = () => {
    drop(); if (!group) return; let mine; try { mine = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/live/${group.code}`); } catch { return again(); }
    checking = setTimeout(() => { if (ws === mine && state !== 'in') again(); }, 10000);
    mine.onopen = () => { try { mine.send(JSON.stringify({ t: 'hi', key: group.key, pass, level: group.level, length: group.length, ...hello() })); } catch {} };
    mine.onmessage = e => {
      heard = performance.now(); let d; if (e.data === 'pong' || typeof e.data !== 'string' || e.data.length > 20000) return; try { d = JSON.parse(e.data); } catch { return; } if (!d) return;
      if (Array.isArray(d)) { if (d[0] === 'p' && d.length === 22 && d.every((v, i) => !i || Number.isFinite(v))) tell('place', d); return; }
      if (d.t === 'in') { clearTimeout(checking); tries = 0; group.at = Date.now(); keep(); be('in'); tell('joined', {}); }
      else if (d.t === 'room' && Array.isArray(d.people)) { room = d; group.level = d.level; group.length = d.length; keep(); tell('room', room); }
      else if (d.t === 'go' || d.t === 'call') tell(d.t, d);
    };
    mine.onclose = e => { if (ws !== mine) return; const end = { 4001: 'full', 4002: 'elsewhere', 4003: 'out' }[e.code]; if (end) { drop(); group = room = null; keep(); return be(end); } again(); };
  };
  // Phones freeze a page that's in the background. On coming back, check the line right away instead of waiting for it to time out.
  const check = () => {
    if (!group || state === 'off') return; if (ws?.readyState !== 1) { tries = 0; return connect(); }
    const at = performance.now(); try { ws.send('ping'); } catch {} clearTimeout(checking); const it = ws; checking = setTimeout(() => { if (ws === it && heard < at) { tries = 0; connect(); } }, 3000);
  };
  if (ready) { setInterval(() => { if (state === 'in' && !document.hidden) check(); }, 20000); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); addEventListener('online', check); addEventListener('pageshow', e => { if (e.persisted) check(); }); }

  return {
    ready, arrived: ready && !!m, get waiting() { return !!group && state === 'off'; },   // waiting: a room to go back to
    get state() { return state; }, get room() { return room; }, get code() { return group?.code || null; },
    // who: a function that gives this player's name and looks, asked for on every connection
    join: (who, level, length) => { hello = who; group ||= { code: random(10, LETTERS), key: random(32, '0123456789abcdef'), at: Date.now(), level, length }; keep(); tries = 0; be('joining'); connect(); },
    leave: () => { const old = ws; if (old) { old.onclose = old.onmessage = old.onerror = null; try { old.close(4100, 'bye'); } catch {} ws = null; } drop(); group = room = null; keep(); be('off'); },
    link: () => `${location.origin}/g/${group.code}/${group.level}${group.length === 'classic' || group.length.startsWith('daily') ? '' : '-' + group.length}`,
    send, place: a => { if (ws && ws.bufferedAmount < 2000) send(['p', ...a]); }, open: () => {}   // open is filled in by group.js
  };
})();
