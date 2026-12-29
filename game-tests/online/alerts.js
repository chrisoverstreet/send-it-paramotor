// The email to Chris about player reports: online/worker/alerts.js against the real database function, with a pretend mail service.
// Run after up.sh and gate.js.   node alerts.js
require('module').registerHooks({ resolve: (s, c, next) => s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject {}', shortCircuit: true } : next(s, c) });
const { execSync } = require('child_process'); let bad = 0; const ok = (n, c, x) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); };
const sql = q => execSync(`PGPASSWORD=pw psql -h localhost -p 54322 -U postgres -d postgres -qAt`, { input: q }).toString().trim(), ago = m => `now() - interval '${m} minutes'`;
const add = (m, settled = 'null') => sql(`insert into send_it.reports (phone, name, reason, at, settled) values ('ab12cd34ef567890', 'Rude <Name>', 'name', ${ago(m)}, ${settled})`), wipe = () => sql('delete from send_it.reports');
(async () => {
  const { alerts } = await import('file://' + require('path').resolve(__dirname, '../../online/worker/alerts.js')); let sent = []; const env = { DATA: 'http://localhost:8100', EMAIL: { send: async m => { sent.push(m); } } };
  const run = async (at = Date.now()) => { sent = []; return alerts(at, env); };
  const morning = Date.UTC(2030, 0, 1, 14), noon = Date.UTC(2030, 0, 1, 16);
  wipe(); ok('no reports, no email', await run() === null && !sent.length); ok('nor in the morning', await run(morning) === null && !sent.length);
  add(5); ok('a new report sends one', await run() === 'new' && sent.length === 1, sent); const m = sent[0]; ok('to the public address only', m.to === 'hello@senditppg.com' && /\/stats\/$/m.test(m.text), m); ok('no names in it', !/Rude|ab12/.test(JSON.stringify(m)), m);
  ok('the run before didn\'t see it', await run(Date.now() - 10 * 60e3) === null); wipe(); add(20); ok('nor does the next one', await run() === null && !sent.length, sent);
  add(5); ok('another soon after is quiet', await run() === null, sent); wipe(); add(20, 'now()'); add(5); ok('unless the first is settled', await run() === 'new'); wipe(); add(240); add(5); ok('or hours old', await run() === 'new');
  wipe(); add(300); ok('waiting: reminder in the morning', await run(morning) === 'waiting' && /waiting/.test(sent[0].subject), sent); ok('and only then', await run(noon) === null && await run(morning + 15 * 60e3) === null); wipe(); add(300, 'now()'); ok('settled: none', await run(morning) === null);
  // Every report falls in exactly one run, wherever it lands
  let twice = 0; for (const s of [0, 1, 7, 14.99, 15]) { wipe(); add(20 + s); let n = 0; for (let k = 0; k < 4; k++) if (await run(Date.now() - k * 15 * 60e3) === 'new') n++; if (n !== 1) twice++; } ok('one email for each report', !twice, twice);
  const ask = async b => (await fetch('http://localhost:8100/rest/v1/rpc/report_alert', { method: 'POST', headers: { 'content-type': 'application/json', apikey: 'x' }, body: JSON.stringify(b) })).json(); wipe(); add(500); ok('says nothing about long ago', await ask({ p_to: new Date(Date.now() - 495 * 60e3).toISOString() }) === 'waiting'); ok('nor about never', await ask({ p_to: null }) === 'waiting');
  let threw = false; try { await alerts(Date.now(), { ...env, DATA: 'http://localhost:1' }); } catch { threw = true; } ok('a database that is down is an error in the log', threw);
  wipe(); console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
})();
