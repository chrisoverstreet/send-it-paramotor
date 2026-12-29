// Cancels a player's Apple sign-in when they delete their account. Apple requires this of apps, and it takes a private key, so it can't happen in the game itself.
//   { do: 'keep', code, app }  after an Apple sign-in: swaps Apple's one-time code for the key that can cancel it later
//   { do: 'delete' }           cancels at Apple, then deletes the player. Answers { apple: 'none' | 'done' | 'hand' }; hand: the player has to cancel it in their Apple settings
// Secret, set in Supabase and nowhere else: APPLE_KEY, the whole .p8 file. A new key needs its KEY_ID below too. Without it everything still works, and delete answers 'hand'.
const env = (k: string) => Deno.env.get(k) || '', APPLE = env('APPLE_URL') || 'https://appleid.apple.com', TEAM = '8NLC4286K4', WEB = 'com.chrisoverstreet.sendit.web', APP = 'com.chrisoverstreet.sendit';
const SITES = ['https://senditppg.com', 'https://send-it.coverstreet.workers.dev', ...(env('APPLE_URL') ? ['http://localhost:8100'] : [])];   // the addresses Apple knows
const b64 = (b: string | ArrayBuffer) => btoa(typeof b === 'string' ? b : String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const KEY_ID = 'CZA296HDDZ', ready = () => !!env('APPLE_KEY');   // which key it is, not a secret

// Apple wants every request signed. Made fresh each time, so nothing has to be renewed.
const signed = async (client: string) => {
  const raw = Uint8Array.from(atob(env('APPLE_KEY').replace(/-----[A-Z ]+-----/g, '').replace(/\\n|\s/g, '')), c => c.charCodeAt(0)), now = Math.floor(Date.now() / 1000);
  const key = await crypto.subtle.importKey('pkcs8', raw, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const text = b64(JSON.stringify({ alg: 'ES256', kid: KEY_ID })) + '.' + b64(JSON.stringify({ iss: TEAM, iat: now, exp: now + 300, aud: 'https://appleid.apple.com', sub: client }));
  return text + '.' + b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(text)));
};
const apple = async (path: string, client: string, more: Record<string, string>) => fetch(APPLE + path, { method: 'POST', signal: AbortSignal.timeout(4000), body: new URLSearchParams({ client_id: client, client_secret: await signed(client), ...more }) });

// Our own database, as the server or as the player
const base = () => env('SUPABASE_URL'), secret = () => { try { return JSON.parse(env('SUPABASE_SECRET_KEYS')).default; } catch { return env('SUPABASE_SERVICE_ROLE_KEY'); } };
const rpc = async (name: string, args: unknown, player?: string) => {
  const key = secret(), auth = player || (key.startsWith('ey') ? 'Bearer ' + key : '');
  const r = await fetch(base() + '/rest/v1/rpc/' + name, { method: 'POST', headers: { apikey: key, 'content-type': 'application/json', ...(auth && { authorization: auth }) }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error(name + ' ' + r.status); return r.status === 204 ? null : r.json();
};

const keep = async (user: any, body: any, origin: string) => {
  const mine = user.identities?.find((i: any) => i.provider === 'apple'), client = body.app ? APP : WEB;
  if (!mine || !ready() || typeof body.code !== 'string' || !body.code || body.code.length > 2000) return { kept: false };
  const r = await apple('/auth/token', client, { grant_type: 'authorization_code', code: body.code, ...(!body.app && { redirect_uri: origin + '/' }) }), d = await r.json().catch(() => null);
  if (!r.ok || !d?.refresh_token || !d.id_token) { console.warn('Apple refused the code:', r.status, d?.error); return { kept: false }; }
  const sub = JSON.parse(atob(d.id_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub;   // straight from Apple, so its signature needs no check
  if (sub !== (mine.identity_data?.sub || mine.id)) return { kept: false };                             // someone else's code
  await rpc('apple_keep', { p_player: user.id, p_client: client, p_key: d.refresh_token }); return { kept: true };
};

const remove = async (user: any, player: string) => {
  const has = user.identities?.some((i: any) => i.provider === 'apple'); let keys: { client: string; key: string }[] = [], done = false;
  try {
    keys = await rpc('apple_kept', { p_player: user.id });
    if (keys.length && ready()) done = (await Promise.all(keys.map(k => apple('/auth/revoke', k.client, { token: k.key, token_type_hint: 'refresh_token' }).then(async r => { if (!r.ok) console.warn('Apple refused to cancel:', r.status, (await r.text()).slice(0, 100)); return r.ok; })))).every(Boolean);
  } catch (e) { console.warn('Apple cancel failed:', String(e)); }
  await rpc('delete_me', {}, player);          // whatever Apple said, the account goes
  return { apple: done ? 'done' : has || keys.length ? 'hand' : 'none' };
};

Deno.serve(async (q: Request) => {
  const origin = q.headers.get('origin') || '', ours = SITES.includes(origin) ? origin : SITES[0];
  const head = { 'access-control-allow-origin': ours, 'access-control-allow-headers': 'authorization, apikey, content-type', 'access-control-allow-methods': 'POST', vary: 'origin', 'content-type': 'application/json', 'cache-control': 'no-store' };
  const say = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: head });
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: head }); if (q.method !== 'POST') return say({ message: 'POST only' }, 405);
  try {
    const player = q.headers.get('authorization') || '', who = await fetch(base() + '/auth/v1/user', { headers: { apikey: q.headers.get('apikey') || secret(), authorization: player } });
    if (!who.ok) return say({ message: 'signed out' }, 401); const user = await who.json(), body = await q.json().catch(() => ({}));
    if (body?.do === 'keep') return say(await keep(user, body, ours)); if (body?.do === 'delete') return say(await remove(user, player));
    return say({ message: 'unknown' }, 400);
  } catch (e) { console.error(String(e)); return say({ message: 'Something went wrong' }, 500); }
});
