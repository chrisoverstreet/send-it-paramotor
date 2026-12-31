// Asks Apple whether the App Store Connect key works, before a Mac is used. Says which of the three secrets looks wrong, and never prints one.
const crypto = require('crypto'), get = n => (process.env[n] || '').trim(), key = get('ASC_KEY'), id = get('ASC_KEY_ID'), issuer = get('ASC_ISSUER_ID');
const stop = why => { console.log('KEY PROBLEM: ' + why); process.exit(1); };
if (!/^[A-Z0-9]{10}$/.test(id)) stop(/^[0-9a-f-]{36}$/i.test(id) ? 'ASC_KEY_ID holds an issuer ID' : 'ASC_KEY_ID isn\'t 10 capital letters and digits');
if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(issuer)) stop('ASC_ISSUER_ID isn\'t in the form of an issuer ID (36 characters with dashes)');
let signer; try { signer = crypto.createPrivateKey(key); } catch { stop('ASC_KEY isn\'t a whole key file, from the BEGIN line to the END line'); }
const part = o => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000);
const text = part({ alg: 'ES256', kid: id, typ: 'JWT' }) + '.' + part({ iss: issuer, iat: now - 30, exp: now + 300, aud: 'appstoreconnect-v1' });
const token = text + '.' + crypto.sign('sha256', Buffer.from(text), { key: signer, dsaEncoding: 'ieee-p1363' }).toString('base64url');
fetch('https://api.appstoreconnect.apple.com/v1/apps?limit=1', { headers: { Authorization: 'Bearer ' + token } }).then(r => r.ok ? console.log('Apple accepts the key') : stop('all three secrets look right, but Apple answers ' + r.status + ', so they don\'t belong together or the key was revoked'));
