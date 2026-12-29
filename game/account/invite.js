// Share links: https://.../f/CODE, or /f/CODE/river to show off a score there (daily-2026-12-28 for a daily flight).
// This runs before sign-in loads. It keeps the code on the phone and moves the page to /, so signing in comes back to the right place.
// The link's preview in a chat is made by online/worker/. What happens with a code is in friends.js.
globalThis.Invite = (() => {
  const KEY = 'sendit-invite', load = () => { try { const i = JSON.parse(localStorage.getItem(KEY)); return i && Date.now() - i.at < 30 * 864e5 ? i : null; } catch { return null; } };
  const m = /^\/f\/([0-9a-f]{12})(?:\/([a-z0-9-]{1,40}))?\/?$/.exec(location.pathname);
  let held = load();
  if (m) { held = { code: m[1], at: Date.now() }; try { localStorage.setItem(KEY, JSON.stringify(held)); } catch {} }
  if (location.pathname.startsWith('/f/')) history.replaceState(null, '', '/' + location.search + location.hash);
  const [, level, day] = /^(.*?)(?:-(\d{4}-\d\d-\d\d))?$/.exec(m?.[2] || '');
  return {
    arrived: m ? { code: m[1], level: level || null, day: day || null } : null,   // only on the page the link opened
    get code() { return held?.code || null; }, who: null,                        // who: their name, once it's known
    done: () => { held = null; Invite.who = null; try { localStorage.removeItem(KEY); } catch {} },
    // board: a board's name as Online.boardOf gives it. Without a code (a guest), the plain address.
    link: (code, board) => location.origin + (code ? `/f/${code}${board ? '/' + board.replace(':', '-') : ''}` : location.pathname)
  };
})();
