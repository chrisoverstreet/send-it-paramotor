// Short notes about how flights go and what breaks, for the page at stats/. Loaded first, so it also hears about scripts that fail.
// Nobody is identified: no name, player id, sign-in, or number that could link one visit or flight to another. Each flight gets a random
// number of its own, so its start and its end land in one row. If you send anything new, say so in account/privacy.html.
// Never sent from test copies, from Claude's private link, or when the browser asks not to be tracked.
globalThis.Notes = (() => {
  const VERSION = '2026-12-30 23:30';   // sync.sh writes the release here
  const local = /^(localhost|127\.|192\.168\.|10\.|\[?::1)/.test(location.hostname);
  const on = () => { const url = globalThis.ONLINE?.url; return !!url && (!local || /localhost/.test(url)) && (!navigator.webdriver || local) && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1'; };
  const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const ua = navigator.userAgent, touch = navigator.maxTouchPoints > 1, whole = n => Number.isFinite(n) ? Math.round(n) : null;
  const device = /iPhone|iPod/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && touch) ? 'iPad' : /Android/.test(ua) ? /Mobile/.test(ua) ? 'Android phone' : 'Android tablet' : /Windows/.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'Mac' : /CrOS/.test(ua) ? 'Chromebook' : /Linux/.test(ua) ? 'Linux' : 'Other';
  const [, brand = '', release = ''] = /(CriOS|FxiOS|EdgiOS|EdgA?|SamsungBrowser|Firefox|OPR|Chrome)\/(\d+)/.exec(ua) || (/Version\/(\d+).*Safari/.test(ua) ? [0, 'Safari', RegExp.$1] : []);
  const browser = ({ CriOS: 'Chrome', FxiOS: 'Firefox', EdgiOS: 'Edge', Edg: 'Edge', EdgA: 'Edge', OPR: 'Opera', SamsungBrowser: 'Samsung' }[brand] || brand || 'Other') + (release && ' ' + release);
  const from = /^\/f\//.test(location.pathname) ? 'friend' : /^\/g\//.test(location.pathname) ? 'group' : /^\?daily/.test(location.search) ? 'daily' : 'direct';
  const about = () => ({ version: VERSION, device, app: !!globalThis.APP, own: !!load('sendit-own') });

  // A note is never worth a hiccup: it goes out quietly, and one that fails is simply lost. keepalive lets it finish after the page closes.
  const send = note => { try { if (on()) fetch(ONLINE.url + '/rest/v1/rpc/note', { method: 'POST', keepalive: true, headers: { apikey: ONLINE.key, 'content-type': 'application/json' }, body: JSON.stringify({ p: { ...about(), ...note } }) }).catch(() => {}); } catch {} };

  // ---- What breaks. Share codes, sign-in codes and email addresses never leave in a message.
  const clean = t => String(t ?? '').replace(/(https?:\/\/[^\s)?#]*)[?#][^\s):]*/g, '$1').replace(/https?:\/\/[^/\s)]+/g, '').replace(/\/(f|g|live)\/[\w-]+/g, '/$1/…').replace(/[^\s@/]+@[^\s@/]+\.\w+/g, '…').replace(/\b[\w-]{24,}(\.[\w-]+)*/g, '…');
  const seen = new Set(); let ready = false;
  const wrong = (what, stack = '') => {
    if (/(chrome|moz|safari-web|safari)-extension:/.test(stack + what) || /^Script error\.?$/.test(what) || /^ResizeObserver loop/.test(what)) return;   // someone's browser add-on, or nothing at all
    const text = clean(what).slice(0, 200), lines = clean(stack).split('\n').map(l => l.trim()).filter(l => l && !text.includes(l) && !l.startsWith(text)).slice(0, 6).join('\n').slice(0, 700);
    const key = text + lines.split('\n')[0]; if (!text || seen.has(key) || seen.size >= 10) return; seen.add(key);   // each once a visit, ten at most
    const g = globalThis.sendIt; let where = 'loading'; try { if (g) where = g.mode === 'menu' ? 'menu' : `${g.mode} ${g.course?.id || ''}`.trim(); } catch {}
    send({ kind: 'error', what: text, stack: lines, where, browser });
  };
  const told = e => e instanceof Error ? wrong(`${e.name}: ${e.message}`, e.stack) : e?.status === undefined && wrong(String(e?.message || e));   // { status } is a failed request, already dealt with
  addEventListener('error', e => { const t = e.target; if (t && t !== window && t.tagName) { if (t.tagName === 'SCRIPT') wrong('Could not load ' + (t.getAttribute('src') || 'a script')); return; } e.error instanceof Error ? told(e.error) : wrong(e.message, `${e.filename}:${e.lineno}`); }, true);
  addEventListener('unhandledrejection', e => { if (!/^(AbortError|NotAllowedError)$/.test(e.reason?.name)) told(e.reason); });   // a closed share sheet, or sound before the first tap
  // The game catches some of its own errors and writes them to the console
  const print = console.error; console.error = (...a) => { print.apply(console, a); try { const e = a.find(x => x instanceof Error); if (e) told(e); else if (a[0] === 0) wrong('The 3D library did not load'); } catch {} };
  document.addEventListener('webglcontextlost', e => { if (e.target.isConnected && e.target.id === 'view') wrong('The phone took the 3D view away'); }, true);

  // ---- How flights go
  let flight = null, flown = 0, last = 0;
  const uuid = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; return [...b].map((v, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + v.toString(16).padStart(2, '0')).join(''); };
  const row = () => { const f = flight; return { kind: 'flight', id: f.id, level: f.level, length: f.length, daily: f.daily, wing: f.wing, motor: f.motor, restarted: f.restarted, group: f.group, before: f.before, nth: f.nth, controls: globalThis.Wording?.mode || null, ended: f.ended, why: f.why, at: f.at, seconds: whole(f.seconds), score: whole(f.score), landing: f.landing, fps: f.time > 2 ? whole(f.frames / f.time) : null, slow: f.time > 2 ? whole(f.slow / f.frames * 1000) / 10 : null }; };
  const post = () => { const now = JSON.stringify(row()); if (now !== flight.sent) { flight.sent = now; send({ ...row(), step: ++flight.step }); } };
  const close = how => { if (!flight) return; if (flight.ended === 'flying' || flight.ended === 'left') flight.ended = how; post(); flight = null; };
  const begin = ({ level, length, daily, wing, motor, restarted, again = restarted }) => {
    close('quit'); flown++; last = 0;
    flight = { id: uuid(), level, length: daily ? 'daily' : length, daily: !!daily, wing, motor, restarted: !!again, group: globalThis.Live?.state === 'in', before: globalThis.Progress?.get().flights || 0, nth: flown, ended: 'flying', why: null, at: 0, seconds: 0, score: 0, landing: null, frames: 0, slow: 0, time: 0, step: 0 }; post();
  };
  const listen = () => {
    if (!globalThis.News) return;
    News.on('start', begin);
    News.on('tick', b => { if (flight && !b.done) { flight.seconds = b.clock; } if (flight) flight.score = b.score; });
    // How smoothly it runs, from the real clock. Gaps over a second are pauses.
    News.on('drawn', () => { const f = flight; if (!f || globalThis.sendIt?.mode !== 'fly') { last = 0; return; } const now = performance.now(), gap = now - last; if (last && gap < 1000) { f.frames++; f.time += gap / 1000; if (gap > 50) f.slow++; } last = now; });
    const place = () => { const p = globalThis.sendIt?.progress?.(); return Number.isFinite(p) ? Math.max(0, Math.min(100, Math.round(p * 100))) : null; };
    News.on('crash', ({ why }) => { if (!flight || flight.ended === 'finished') return; flight.ended = 'crashed'; flight.why = String(why || 'unknown').slice(0, 24); flight.at = place(); post(); });
    News.on('finish', ({ time, score }) => { if (!flight) return; Object.assign(flight, { ended: 'finished', at: 100, seconds: time, score }); post(); });
    News.on('landing', ({ how }) => { if (flight) flight.landing = how; });
    News.on('result', ({ score }) => { if (!flight) return; flight.score = score; close('quit'); });
    News.on('menu', () => { if (flight?.ended === 'flying') flight.at = place(); close('quit'); });
    // Phones often close a hidden page without a word, so say where the flight stands now. If the player comes back, the next note replaces this one.
    const away = () => { if (!flight) return; if (flight.ended === 'flying') { flight.ended = 'left'; flight.at = place(); } post(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) away(); else if (flight?.ended === 'left') { flight.ended = 'flying'; post(); } }); addEventListener('pagehide', away);
  };
  addEventListener('DOMContentLoaded', () => {
    listen(); ready = !!globalThis.sendIt; const flights = globalThis.Progress?.get().flights || 0;
    if (ready) send({ kind: 'visit', from, fresh: !flights, ms: whole(performance.now()), browser });
  });
  setTimeout(() => { if (!ready && !globalThis.sendIt) wrong('The game had not started after 25 seconds'); }, 25000);
  return { version: VERSION, wrong, get flight() { return flight && row(); } };
})();
