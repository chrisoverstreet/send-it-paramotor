// Share links: /f/CODE and /f/CODE/river. Serves the game itself, with a link preview that says who it's from and their best score there.
// Group flights (/g/... and /live/...) are answered by rooms.js. Everything else is a plain file and never comes through here (see wrangler.jsonc).
import { Room, rooms, DATA, KEY } from './rooms.js';
import { alerts } from './alerts.js';
export { Room };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const sender = async (code, level, day, env) => {
  try {
    const r = await fetch((env.DATA || DATA) + '/rest/v1/rpc/invite', { method: 'POST', signal: AbortSignal.timeout(2500), headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_code: code, p_level: level || null, p_day: day || null }) });
    return r.ok ? await r.json() : null;
  } catch { return null; }                                      // chats give up on slow links, so a plain preview beats a late one
};

export default {
  async scheduled(event, env) { await alerts(event.scheduledTime, env); },       // the email about player reports
  async fetch(request, env) {
    const live = await rooms(request, env); if (live) return live;
    const url = new URL(request.url), file = path => env.ASSETS.fetch(new URL(path, url.origin));
    const m = /^\/f\/([0-9a-f]{12})(?:\/([a-z0-9-]{1,40}))?\/?$/.exec(url.pathname);
    if (!m) return url.pathname.startsWith('/f/') ? Response.redirect(url.origin + '/', 302) : new Response('Not found', { status: 404 });
    const [, board = '', day] = /^(.*?)(?:-(\d{4}-\d\d-\d\d))?$/.exec(m[2] || ''), level = board.replace(/-(short|long)$/, '');
    const [page, from, names] = await Promise.all([file('/').then(r => r.text()), sender(m[1], board, day, env), file('/links/levels.json').then(r => r.json()).catch(() => ({}))]);
    const place = day ? 'the daily flight' : names[level], known = !!names[level] && !day, name = from?.name;
    const title = !name ? 'Come fly with me in Send It' : from.score && place ? `${name} scored ${Number(from.score).toLocaleString('en-US')} on ${place}. Beat that.` : `${name} wants to fly with you in Send It`;
    const text = 'A free paramotor game in your phone\'s browser. ' + (name ? `Sign in and you and ${name} are friends.` : 'No download.');
    const tags = { 'og:type': 'website', 'og:site_name': 'Send It', 'og:title': title, 'og:description': text, 'og:url': url.origin + url.pathname, 'og:image': `${url.origin}/links/${known ? level : 'game'}.jpg`, 'og:image:type': 'image/jpeg', 'og:image:width': 1200, 'og:image:height': 630, 'og:image:alt': 'A cartoon pilot under a striped wing, flying a paramotor' };
    const head = Object.entries(tags).map(([k, v]) => `<meta property="${k}" content="${esc(v)}">`).join('\n') + '\n<meta name="twitter:card" content="summary_large_image">\n<meta name="robots" content="noindex">';
    const html = page.replace('<head>', '<head><base href="/">').replace(/<!-- link preview:[\s\S]*?<!-- \/link preview -->/, () => head);
    return new Response(request.method === 'HEAD' ? null : html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'strict-origin-when-cross-origin' } });
  }
};
