// When the "Save your score?" window opens for guests, and when it stays away. Run after up.sh and gate.js.   node ask-ui.js
const { chromium } = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright');
let bad = 0; const ok = (n, c) => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n); }, wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), errors = [];
  const visit = async () => { const c = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => errors.push(e.stack)); await p.addInitScript(() => { window.__nodraw = 1; }); await p.goto('http://localhost:8100/', { waitUntil: 'load' }); await p.waitForFunction(() => window.sendIt); return p; };
  const land = p => p.evaluate(() => { sendIt.play('river'); for (const i of ['start', 'hud', 'paused']) document.getElementById(i).hidden = true; document.getElementById('crash').hidden = false; News.tell('result', { level: 'river', length: 'classic', wing: 'pudding', motor: 'leafblower', score: 4300, record: true, finished: true, time: 200 }); });
  const open = p => p.evaluate(() => document.getElementById('signin').open), line = p => p.evaluate(() => /Sign in to save this score/.test(document.getElementById('afterFlight').textContent)), shut = p => p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  await Promise.all([
    (async () => { const p = await visit(); await land(p); await wait(4500); ok('quiet at first, with the line showing', !await open(p) && await line(p)); await wait(2500); ok('then asks', await open(p)); await shut(p); await land(p); await wait(7000); ok('once a visit, and the line is still there', !await open(p) && await line(p)); await p.click('#afterFlight [data-do=signin]'); ok('the line opens it any time', await open(p)); })(),
    (async () => { const p = await visit(); await land(p); await p.click('#shareBtn'); await wait(1000); await shut(p); await wait(6500); ok('not after Share was tapped, even once closed', !await open(p)); await land(p); await wait(7000); ok('but it may ask after the next flight', await open(p)); })(),
    (async () => { const p = await visit(); await land(p); await p.mouse.click(420, 20); await wait(7000); ok('a stray thumb is not an answer', await open(p)); })(),
    // A guest signs in to save a score, and the server can't take it: say so, and don't keep asking
    (async () => {
      const p = await visit(); let calls = 0; await p.route('**/rpc/post_score', r => r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"down"}' })); p.on('request', r => { if (/rpc\/(my_player|save_player)/.test(r.url())) calls++; });
      await land(p); await p.evaluate(() => Online.email('ask@x.co')); await wait(900); const l = await (await fetch('http://localhost:8025/api/v1/search?query=to:ask@x.co')).json(), m = await (await fetch('http://localhost:8025/api/v1/message/' + l.messages[0].ID)).json(); await p.evaluate(c => Online.code('ask@x.co', c), m.Text.match(/\b\d{6,8}\b/)[0]); await wait(6000);
      ok(`a score that can't go up: few requests (${calls})`, calls > 0 && calls < 12); ok('and it says so', await p.evaluate(() => /Couldn't post your score right now/.test(document.getElementById('afterFlight').textContent)));
    })()
  ]);
  console.log(errors.join('\n') || 'no page errors', bad || errors.length ? '\nPROBLEMS' : '\nALL PASS'); await browser.close(); process.exit(bad ? 1 : 0);
})();
