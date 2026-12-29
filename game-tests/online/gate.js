// Local stand-in for the public site: the game, plus /auth/v1 and /rest/v1 like Supabase serves them, plus a pretend Google
// The worker's rooms only run on Cloudflare (or in wrangler dev), so here their base class is an empty stand-in
require('module').registerHooks({ resolve: (s, c, next) => s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject {}', shortCircuit: true } : next(s, c) });
const http = require('http'), fs = require('fs'), dir = process.argv[2] || __dirname + '/../../game';
const T = { js: 'text/javascript', html: 'text/html', css: 'text/css' };
let down = false;
const crypto = require('crypto'), pair = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }), word = o => Buffer.from(JSON.stringify(o)).toString('base64url'), jwt = word({ alg: 'HS256', typ: 'JWT' }) + '.' + word({ role: 'service_role', exp: 4e9 });
let handler, hasKey = true, sick = false, fnDown = false, asked = []; const secrets = { APPLE_URL: 'http://localhost:8100/__apple', APPLE_KEY: pair.privateKey.export({ type: 'pkcs8', format: 'pem' }).replace(/\n/g, ' '), APPLE_KEY_ID: 'TESTKEY123', SUPABASE_URL: 'http://localhost:8100', SUPABASE_SERVICE_ROLE_KEY: jwt + '.' + crypto.createHmac('sha256', 'super-secret-jwt-token-with-at-least-32-characters-long').update(jwt).digest('base64url') };
globalThis.Deno = { env: { get: k => k.startsWith('APPLE_KEY') && !hasKey ? undefined : secrets[k] }, serve: h => { handler = h; } }; const loaded = import('file://' + require('path').resolve(__dirname, '../../online/functions/apple/index.ts'));
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://localhost:8100'), send = (d, t = 'application/json', c = 200) => { r.writeHead(c, { 'content-type': t }); r.end(d); };
  if (u.pathname === '/__down') { down = u.search === '?1'; return send('{}'); }
  if (u.pathname === '/__email') return send(fs.readFileSync(__dirname + '/../../online/email/sign-in-email.html'), 'text/html');
  if (u.pathname.startsWith('/kc/')) {
    if (u.pathname.endsWith('/auth')) { r.writeHead(302, { location: u.searchParams.get('redirect_uri') + '?code=abc&state=' + encodeURIComponent(u.searchParams.get('state')) }); return r.end(); }
    if (u.pathname.endsWith('/token')) return send('{"access_token":"t","token_type":"bearer","expires_in":300}');
    return send(JSON.stringify({ sub: 'g1', name: 'Real Name', email: 'googler@example.com', email_verified: true }));
  }
  // The Supabase function that cancels Apple sign-ins, with a pretend Apple that checks the signature. A code is 'code-<Apple's id for the player>'.
  if (u.pathname === '/__apple') { const o = Object.fromEntries(u.searchParams); if (o.key) hasKey = o.key === '1'; if (o.sick) sick = o.sick === '1'; if (o.fn) fnDown = o.fn === '0'; const l = asked; asked = []; return send(JSON.stringify(l)); }
  if (u.pathname.startsWith('/__apple/')) { let b = ''; q.on('data', c => b += c); return q.on('end', () => {
    const p = Object.fromEntries(new URLSearchParams(b)), [h, c, g] = p.client_secret.split('.'), claims = JSON.parse(Buffer.from(c, 'base64url')), good = crypto.verify('sha256', h + '.' + c, { key: pair.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(g, 'base64url')) && claims.sub === p.client_id && claims.iss === '8NLC4286K4' && claims.exp > Date.now() / 1000;
    asked.push({ path: u.pathname.slice(8), good, client: p.client_id, token: p.token, code: p.code, back: p.redirect_uri }); if (!good || sick) return send('{"error":"invalid_client"}', undefined, 400);
    if (u.pathname.endsWith('/revoke')) return send(''); if (!/^code-/.test(p.code)) return send('{"error":"invalid_grant"}', undefined, 400);
    send(JSON.stringify({ refresh_token: 'key-' + p.client_id.split('.').pop() + '-' + p.code.slice(5), id_token: 'x.' + Buffer.from(JSON.stringify({ sub: p.code.slice(5) })).toString('base64url') + '.y' })); }); }
  if (u.pathname === '/functions/v1/apple') { if (down || fnDown) return q.socket.destroy(); let b = ''; q.on('data', c => b += c); return q.on('end', async () => { await loaded; const a = await handler(new Request(u, { method: q.method, headers: q.headers, ...(b && { body: b }) })); r.writeHead(a.status, Object.fromEntries(a.headers)); r.end(await a.text()); }); }
  const m = u.pathname.match(/^\/(auth|rest)\/v1(\/.*)/);
  if (m) {
    if (down) return q.socket.destroy();
    const p = http.request({ port: m[1] === 'auth' ? 9999 : 3000, path: m[2] + u.search, method: q.method, headers: { ...q.headers, host: 'localhost' } }, a => { r.writeHead(a.statusCode, a.headers); a.pipe(r); }); p.on('error', () => send('{}', undefined, 502)); return q.pipe(p);
  }
  // Share links go through the real worker, with this server standing in for Cloudflare's files
  if (u.pathname.startsWith('/f/')) return import('file://' + require('path').resolve(__dirname, '../../online/worker/worker.js')).then(async w => { const a = await w.default.fetch(new Request(u, { method: q.method }), { DATA: 'http://localhost:8100', ASSETS: { fetch: x => fetch(x) } }); r.writeHead(a.status, Object.fromEntries(a.headers)); r.end(await a.text()); });
  if (u.pathname === '/account/config.js') return send("globalThis.ONLINE={url:'http://localhost:8100',key:'sb_publishable_test',email:true};globalThis.CONTACT='hello@senditppg.com'", 'text/javascript');
  try { const f = u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname; let d = fs.readFileSync(dir + f); if (f.includes('three')) d += ';{const W=THREE.WebGLRenderer;THREE.WebGLRenderer=function(o){const r=new W(o),f=r.render;r.render=(...a)=>{if(!window.__nodraw)f.apply(r,a)};return r}}'; send(d, T[f.split('.').pop()] || 'application/octet-stream'); } catch { send('', 'text/plain', 404); }
}).listen(8100, '0.0.0.0');
