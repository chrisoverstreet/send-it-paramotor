// Emails Chris when a player report comes in. Cloudflare runs this every 15 minutes (see "triggers" in wrangler.jsonc).
// No key is needed: Cloudflare sends for free to an address that has been verified in the account, and the "send_email" part of
// wrangler.jsonc allows no other. The email says nothing about who or what: that stays on /stats/, behind a sign-in.
// Nothing is remembered here. The database answers for the 15 minutes up to a given time, so each report falls in exactly one run.
// If a run is missed, the morning reminder catches it: it goes out at 14:00 UTC (9 or 10 in New York) while any report is waiting.
import { DATA, KEY } from './rooms.js';
const TO = 'hello@senditppg.com', FROM = { email: 'send-it@coverstreet.workers.dev', name: 'Send It reports' }, PAGE = 'https://senditppg.com/stats/', MORNING = 14;

export const alerts = async (at, env) => {
  const r = await fetch((env.DATA || DATA) + '/rest/v1/rpc/report_alert', { method: 'POST', signal: AbortSignal.timeout(10e3), headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_to: new Date(at - 60e3).toISOString() }) });   // a minute back, so nothing is still being saved
  if (!r.ok) throw new Error('report_alert ' + r.status);
  const what = await r.json(), when = new Date(at), morning = when.getUTCHours() === MORNING && when.getUTCMinutes() === 0;
  if (what !== 'new' && !(what === 'waiting' && morning)) return null;
  const mail = what === 'new' ? { subject: 'New player report in Send It', text: `A player reported someone. See it and decide what to do:\n${PAGE}\n\nIf more come in soon after, you won't get an email for each one.` }
    : { subject: 'Player reports are waiting in Send It', text: `At least one player report is waiting for you:\n${PAGE}\n\nThis reminder comes once a day until they're settled.` };
  await env.EMAIL.send({ from: FROM, to: TO, ...mail });
  return what;
};
