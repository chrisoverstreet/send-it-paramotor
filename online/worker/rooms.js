// Live group flights: up to six friends in one room, seeing each other fly. /g/CODE is the page a friend opens (with its own
// chat preview) and /live/CODE is the socket the game talks to. The game's side is game/group/, since a file under /live/ would be taken for a room.
//
// Each room is one Cloudflare Durable Object, which the free plan includes. It passes messages along and never holds a
// timer, so it is only billed while a message is being handled. A code can't be guessed, rooms are listed nowhere, and everything about
// a room is deleted once it has been empty for a while. Nothing a player sends is trusted: every message is sized, counted,
// checked field by field and rebuilt here before anyone else gets it. There is no free text except the player's name.
import { DurableObject } from 'cloudflare:workers';
import { cleanName } from './names.js';
// The database, both public, the same as in game/account/config.js
export const DATA = 'https://sogpumxzrjnruessqwyw.supabase.co', KEY = 'sb_publishable_EV6IJSMB8s3qZ0JwqGDAjw_logF9dp7';
export { cleanName };

const SEATS = 6, LEAD_IN = 6000, AWAY = 90e3, EMPTY = 15 * 60e3, CODE = /^[a-hjkmnp-z2-9]{10}$/, CALLS = 8;
const PAGE = /^\/g\/([a-hjkmnp-z2-9]{10})(?:\/([a-z0-9-]{1,40}))?\/?$/, SOCKET = /^\/live\/([a-hjkmnp-z2-9]{10})$/;
const LENGTH = /^(short|classic|long|daily-\d{4}-\d\d-\d\d)$/, ID = /^[a-z0-9]{1,16}$/, HEX = /^#[0-9a-f]{6}$/i;

// ---- Cleaning what players send
const pick = (rule, v, or) => typeof v === 'string' && rule.test(v) ? v : or, whole = (v, most) => Number.isFinite(v) ? Math.max(0, Math.min(most, Math.round(v))) : 0;
const looks = o => ({
  name: cleanName(o.name), avatar: pick(ID, o.avatar, 'gus'), helmet: pick(HEX, o.helmet, '#f2b632'), suit: pick(HEX, o.suit, '#2f8f94'), wing: pick(ID, o.wing, 'pudding'), motor: pick(ID, o.motor, 'leafblower'),
  paint: o.paint && pick(ID, o.paint.pattern) && Array.isArray(o.paint.colors) && o.paint.colors.length === 4 && o.paint.colors.every(c => pick(HEX, c)) ? { pattern: o.paint.pattern, colors: [...o.paint.colors] } : null
});
// Where someone is, as a list to keep it small: ms, leg, x, y, z, heading, bank, swing, pitch, climbAngle, left, right, throttle,
// foldL, foldR, rise, speed, flags, score, progress. [least, most, decimals] for each.
const FIELDS = [[0, 1e13, 0], [0, 9, 0], [-2e4, 2e4, 2], [-500, 3000, 2], [-2e4, 2e4, 2], [-1e3, 1e3, 3], [-4, 4, 3], [-4, 4, 3], [-4, 4, 3], [-2, 2, 3], [0, 1, 2], [0, 1, 2], [0, 1, 2], [0, 1, 2], [0, 1, 2], [-0.5, 1.5, 2], [0, 60, 1], [0, 1023, 0], [0, 1e7, 0], [0, 1, 3]];
export const place = m => m.length === FIELDS.length + 1 && FIELDS.every((_, i) => Number.isFinite(m[i + 1])) ? FIELDS.map(([a, b, d], i) => +Math.max(a, Math.min(b, m[i + 1])).toFixed(d)) : null;

// Each phone keeps a secret pass from one group to the next. Others get only this print of it, so they can block or report the same phone
// again later, and nobody can pretend to be someone else. It says nothing about who they are. Older games send no pass, and then it lasts for one group.
const print = async secret => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('send it ' + secret))).slice(0, 8), b => b.toString(16).padStart(2, '0')).join('');
// Whether Chris has kept this phone out (online/database/safety.sql). When the database can't say, they may come in.
const welcome = async (id, env) => {
  try {
    const r = await fetch((env.DATA || DATA) + '/rest/v1/rpc/may_group', { method: 'POST', signal: AbortSignal.timeout(1500), headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_phone: id }) });
    return !r.ok || await r.json() !== false;
  } catch { return true; }
};

// ---- The room
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.env = env; this.known = new Set(); this.pace = new Map(); this.AWAY = +env.ROOM_AWAY || AWAY; this.EMPTY = +env.ROOM_EMPTY || EMPTY;   // shorter in tests
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => { this.room = await ctx.storage.get('room') || null; });
  }

  // room: { maker, level, length, order, people: { key: person }, last }. key is a secret only that player's phone knows, so a
  // phone that comes back after a dropped connection gets its own seat again. Others only ever see the seat number.
  // person: looks, plus seat, order, ready, away (since when), fly ('no', 'up' or 'done'), on (which course), score, time, end
  save() { return this.ctx.storage.put('room', this.room); }
  who(ws) { return ws.deserializeAttachment()?.key || null; }
  sockets() { return this.ctx.getWebSockets().filter(ws => ws.readyState === WebSocket.OPEN); }
  send(ws, m) { try { ws.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch {} }
  others(ws, m) { const text = JSON.stringify(m); for (const o of this.sockets()) if (o !== ws && this.who(o)) this.send(o, text); }
  people() { return Object.values(this.room.people).sort((a, b) => a.order - b.order); }
  // Whoever made the room leads it while they're here, and otherwise whoever has been here longest
  lead() { const maker = this.room.people[this.room.maker], here = this.people().filter(p => !p.away); return (maker && !maker.away ? maker : here[0])?.seat ?? 0; }
  tell() {
    const { level, length, last } = this.room, people = this.people().map(({ order, away, ...p }) => ({ ...p, here: !away })), m = { t: 'room', lead: this.lead(), level, length, people, last };
    for (const ws of this.sockets()) { const p = this.room.people[this.who(ws)]; if (p) this.send(ws, { ...m, you: p.seat }); }
  }
  // Drops people who have been gone too long, and ends the flight when nobody is up any more
  tidy() {
    const now = Date.now(), r = this.room; if (!r) return;
    for (const [k, p] of Object.entries(r.people)) if (p.away && now - p.away >= this.AWAY) { if (p.fly === 'up') Object.assign(p, { fly: 'done', end: 'lost' }); if (!r.group?.includes(p.seat)) delete r.people[k]; else p.gone = true; }
    if (r.group && !Object.values(r.people).some(p => p.fly === 'up')) {
      r.last = this.people().filter(p => p.fly === 'done' && r.group.includes(p.seat)).sort((a, b) => b.score - a.score || (a.time || 1e9) - (b.time || 1e9)).map(({ seat, id, name, avatar, helmet, suit, wing, motor, score, time, end }) => ({ seat, id, name, avatar, helmet, suit, wing, motor, score, time, end }));
      r.group = null; for (const [k, p] of Object.entries(r.people)) if (p.gone) delete r.people[k]; else Object.assign(p, { fly: 'no', ready: false });
    }
  }
  async wake() {   // the next time something needs tidying
    const away = Object.values(this.room.people).filter(p => p.away && !p.gone).map(p => p.away + this.AWAY), none = !this.sockets().some(ws => this.who(ws));
    const at = away.length ? Math.min(...away) : none ? Date.now() + this.EMPTY : null; if (at) await this.ctx.storage.setAlarm(at + 500); else await this.ctx.storage.deleteAlarm();
  }
  async alarm() {
    if (!this.room) return;
    const none = !this.sockets().some(ws => this.who(ws)); this.tidy();
    if (none && !Object.keys(this.room.people).length && Date.now() - (this.room.left || 0) >= this.EMPTY) { this.room = null; return this.ctx.storage.deleteAll(); }
    await this.save(); this.tell(); await this.wake();
  }

  async fetch() {
    if (this.sockets().length >= SEATS * 2 + 4) return new Response('Busy', { status: 503 });
    const { 0: client, 1: server } = new WebSocketPair(); this.ctx.acceptWebSocket(server); server.serializeAttachment({ key: null });
    return new Response(null, { status: 101, webSocket: client });
  }

  // How much one phone may send: places at about 5 a second, everything else a few a second. Extra is ignored, a flood hangs up.
  allowed(ws, small) {
    const now = Date.now(), p = this.pace.get(ws) || this.pace.set(ws, { at: now, all: 60, moves: 12, words: 12 }).get(ws), gone = Math.min(10, (now - p.at) / 1000); p.at = now;
    p.all = Math.min(60, p.all + gone * 20) - 1; p.moves = Math.min(12, p.moves + gone * 8); p.words = Math.min(12, p.words + gone * 2);
    if (p.all < 0) { ws.close(4008, 'too fast'); return false; }
    const k = small ? 'moves' : 'words'; if (p[k] < 1) return false; p[k]--; return true;
  }

  async webSocketMessage(ws, text) {
    if (typeof text !== 'string' || text.length > 1500) return ws.close(4009, 'too big');
    if (ws.readyState !== WebSocket.OPEN || !this.allowed(ws, text[0] === '[')) return;
    let m; try { m = JSON.parse(text); } catch { return; } if (!m || typeof m !== 'object') return;
    const key = this.who(ws), me = key && this.room?.people[key];
    if (Array.isArray(m)) { const at = me && me.fly !== 'no' && m[0] === 'p' && place(m); if (at) this.others(ws, ['p', me.seat, ...at]); return; }
    if (m.t === 'hi') return me ? undefined : this.enter(ws, m);
    if (!me) return;
    if (m.t === 'call') { const now = Date.now(); if (Number.isInteger(m.n) && m.n >= 0 && m.n < CALLS && now - (this.pace.get(ws).call || 0) > 700) { this.pace.get(ws).call = now; this.others(ws, { t: 'call', seat: me.seat, n: m.n }); } return; }
    const leads = this.lead() === me.seat, r = this.room;
    if (m.t === 'look') Object.assign(me, looks(m));
    else if (m.t === 'ready') me.ready = !!m.on;
    else if (m.t === 'set' && leads && pick(ID, m.level) && pick(LENGTH, m.length)) Object.assign(r, { level: m.level, length: m.length });
    // Everyone who isn't in the air already goes at the same moment. Phones get a few seconds to build the level first.
    else if (m.t === 'go' && leads) { const off = Object.entries(r.people).filter(([, p]) => !p.away && p.fly !== 'up').map(([k, p]) => (this.launch(p), k)); if (!off.length) return; r.last = null; for (const o of this.sockets()) if (off.includes(this.who(o))) this.send(o, { t: 'go', in: LEAD_IN, level: r.level, length: r.length }); }
    // Someone who turned up while the others were in the air can take off after them
    else if (m.t === 'late' && r.group && me.fly !== 'up') { this.launch(me); this.send(ws, { t: 'go', in: 2500, level: r.level, length: r.length }); }
    else if (m.t === 'again' && r.group && me.fly === 'done') Object.assign(me, { fly: 'up', end: null });
    else if (m.t === 'end' && me.fly === 'up') Object.assign(me, { fly: 'done', score: whole(m.score, 1e7), time: whole(m.time, 36e3), end: m.end === 'finished' ? 'finished' : m.end === 'crashed' ? 'crashed' : 'left' });
    else return;
    this.tidy(); await this.save(); this.tell();
  }
  launch(p) { const r = this.room; Object.assign(p, { fly: 'up', ready: true, on: r.level + '/' + r.length, score: 0, time: 0, end: null }); r.group = [...new Set([...(r.group || []), p.seat])]; }

  async enter(ws, m) {
    const key = pick(/^[0-9a-f]{32}$/, m.key); if (!key) return ws.close(4000, 'who?');
    const id = await print(pick(/^[0-9a-f]{32}$/, m.pass) || key);
    if (!this.known.has(id)) { if (!await welcome(id, this.env)) return ws.close(4003, 'kept out'); this.known.add(id); if (ws.readyState !== WebSocket.OPEN) return; }
    const r = this.room ||= { maker: key, level: pick(ID, m.level, 'river'), length: pick(LENGTH, m.length, 'classic'), order: 0, people: {}, group: null, last: null }; let p = r.people[key];
    if (!p) {
      const all = this.people(); if (all.length >= SEATS) { const old = all.filter(o => o.away && o.fly !== 'up').sort((a, b) => a.away - b.away)[0]; if (!old) return ws.close(4001, 'full'); delete r.people[Object.keys(r.people).find(k => r.people[k] === old)]; }
      const taken = this.people().map(o => o.seat); p = r.people[key] = { seat: [0, 1, 2, 3, 4, 5].find(n => !taken.includes(n)), order: r.order++, ready: false, fly: 'no', on: null, score: 0, time: 0, end: null };
    }
    for (const o of this.sockets()) if (o !== ws && this.who(o) === key) { o.serializeAttachment({ key: null }); o.close(4002, 'moved'); }   // the same phone again, on a fresh connection
    Object.assign(p, looks(m), { id, away: 0, gone: false }); ws.serializeAttachment({ key }); this.send(ws, { t: 'in', seat: p.seat }); this.tidy(); await this.save(); this.tell(); await this.wake();
  }

  async left(ws) {
    const key = this.who(ws), p = key && this.room?.people[key]; this.pace.delete(ws); if (!p || this.sockets().some(o => o !== ws && this.who(o) === key)) return;
    p.away = this.room.left = Date.now(); ws.serializeAttachment({ key: null }); this.tidy(); await this.save(); this.tell(); await this.wake();
  }
  // 4100: someone chose to leave, so their seat is free at once
  async webSocketClose(ws, code) { const p = code === 4100 && this.room?.people[this.who(ws)]; await this.left(ws); if (p) { p.away = 1; this.tidy(); await this.save(); this.tell(); await this.wake(); } }
  async webSocketError(ws) { await this.left(ws); }
}

// ---- The addresses. Gives a Response for /g/ and /live/, and null for anything else, which worker.js carries on with.
export const rooms = async (request, env) => {
  const url = new URL(request.url);
  if (url.pathname.startsWith('/live/')) {
    const m = SOCKET.exec(url.pathname); let from = null; try { from = new URL(request.headers.get('Origin')).host; } catch {}
    if (!m || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return new Response('Not found', { status: 404 });
    if (from !== url.host) return new Response('Not from here', { status: 403 });
    if (!env.ROOMS) return new Response('Off', { status: 503 });
    try { return await env.ROOMS.getByName(m[1]).fetch(request); } catch { return new Response('Busy', { status: 503 }); }   // out of free requests for the day, most likely
  }
  if (!url.pathname.startsWith('/g/')) return null;
  const m = PAGE.exec(url.pathname); if (!m) return Response.redirect(url.origin + '/', 302);
  const file = path => env.ASSETS.fetch(new URL(path, url.origin)), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), level = (m[2] || '').replace(/-(short|long)$/, '');
  const [page, names] = await Promise.all([file('/').then(r => r.text()), file('/links/levels.json').then(r => r.json()).catch(() => ({}))]), name = Object.hasOwn(names, level) ? names[level] : null;
  const tags = { 'og:type': 'website', 'og:site_name': 'Send It', 'og:title': name ? `Group flight on ${name}! Meet me at the launch` : 'Group flight! Meet me at the launch', 'og:description': 'Open this and we take off together. Up to six paramotors, live, in your phone\'s browser. No download.', 'og:url': url.origin + url.pathname, 'og:image': `${url.origin}/links/${name ? level : 'game'}.jpg`, 'og:image:type': 'image/jpeg', 'og:image:width': 1200, 'og:image:height': 630, 'og:image:alt': 'A cartoon pilot under a striped wing, flying a paramotor' };
  const head = Object.entries(tags).map(([k, v]) => `<meta property="${k}" content="${esc(v)}">`).join('\n') + '\n<meta name="twitter:card" content="summary_large_image">\n<meta name="robots" content="noindex">';
  const html = page.replace('<head>', '<head><base href="/">').replace(/<!-- link preview:[\s\S]*?<!-- \/link preview -->/, () => head);
  return new Response(request.method === 'HEAD' ? null : html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'strict-origin-when-cross-origin' } });
};
