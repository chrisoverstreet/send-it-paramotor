// Runs once the game is ready: vibration, a safe copy of progress, a screen that stays awake, and Sign in with Apple.
// Everything here listens to the game's News, so no game file has to know about the app.
(() => {
  const tell = APP.tell, KEY = 'sendit-buzz'; let buzz = true; try { buzz = localStorage.getItem(KEY) !== 'false'; } catch {}

  // ---- Vibration. The kinds are in Haptics.swift.
  const feel = kind => { if (buzz) tell('feel', { kind }); };
  News.on('gem', o => feel(o.wing ? 'pink' : 'gem')); News.on('ring', () => feel('pink')); News.on('streak', () => feel('good')); News.on('trick', () => feel('trick'));
  News.on('crash', () => feel('crash')); News.on('splash', () => feel('thud')); News.on('reserve', () => feel('thud'));
  News.on('landing', ({ how }) => { if (how !== 'crash') feel('thud'); }); News.on('finish', () => feel('good')); News.on('engine out', () => feel('warn')); News.on('engine back', () => feel('trick'));
  News.on('flight', ({ event }) => { const kind = { shudder: 'shudder', stall: 'warn', collapse: 'warn', takeoff: 'trick' }[event]; if (kind) feel(kind); });
  const title = document.createElement('h2'), row = document.createElement('div'), button = document.createElement('button'); title.textContent = 'Vibration'; row.className = 'row'; row.append(button);
  const label = () => { button.textContent = 'Vibration: ' + (buzz ? 'on' : 'off'); button.setAttribute('aria-pressed', buzz); };
  button.onclick = () => { buzz = !buzz; try { localStorage.setItem(KEY, buzz); } catch {} label(); feel('good'); }; label(); document.getElementById('page-settings').append(title, row);

  // ---- Notes about flights and errors: asked once, after the first flight, with a switch in Settings. before.js holds them back until there's a yes.
  const NOTES = 'sendit-notes', notes = () => { try { return localStorage.getItem(NOTES); } catch { return 'no'; } };
  const head = document.createElement('h2'), line = document.createElement('div'), flip = document.createElement('button'), about = document.createElement('p'); head.textContent = 'Play and error notes'; line.className = 'row'; line.append(flip);
  about.textContent = 'They show us which parts are too hard and what breaks. No name, account or email.';
  const mark = () => { const on = notes() === 'yes'; flip.textContent = 'Send notes: ' + (on ? 'on' : 'off'); flip.setAttribute('aria-pressed', on); }, choose = yes => { try { localStorage.setItem(NOTES, yes ? 'yes' : 'no'); } catch {} mark(); };
  flip.onclick = () => choose(notes() !== 'yes'); mark(); document.getElementById('page-settings').append(head, about, line);
  let flown = false; News.on('start', () => { flown = true; });
  News.on('menu', () => { if (flown && !notes()) setTimeout(() => {
    if (notes() || document.querySelector('dialog[open]') || sendIt.mode !== 'menu') return;
    const d = document.createElement('dialog'); d.id = 'ask'; d.setAttribute('aria-labelledby', 'askT');
    d.innerHTML = '<h2 id="askT" tabindex="-1" autofocus>Can the game send us notes?</h2><p>Short notes about how flights go and what breaks help us fix it. They hold no name, account or email. You can change this in Settings. <a href="/account/privacy.html" target="_blank">Privacy</a></p><div class="row"><button data-a="no">No thanks</button><button data-a="yes">Yes, send them</button></div>';
    d.onclick = e => { const a = e.target.dataset.a; if (a) { choose(a === 'yes'); d.close(); } }; d.oncancel = () => choose(false); d.onclose = () => { d.remove(); keep(); }; document.body.append(d); d.showModal();
  }, 700); });

  // ---- Flying by tilt has no touches, so the phone would dim and lock by itself in the middle of a flight
  for (const [name, on] of [['start', true], ['resume', true], ['pause', false], ['result', false], ['menu', false]]) News.on(name, () => tell('awake', { on }));

  // ---- A copy of progress outside the page, without anything that signs someone in
  const PRIVATE = ['sendit-session', 'sendit-verifier']; let timer;
  const keep = () => { clearTimeout(timer); timer = 0; try { tell('keep', { saved: Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('sendit-') && !PRIVATE.includes(k)).map(k => [k, localStorage.getItem(k)])) }); } catch {} };
  for (const name of ['menu', 'result', 'player', 'progress', 'paint', 'synced']) News.on(name, () => { timer ||= setTimeout(keep, 1500); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });

  // ---- Sign in with Apple, above Google. The phone asks, then Supabase turns Apple's answer into the same session Google gives.
  const LOGO = '<span style="font:20px -apple-system" aria-hidden="true">\uf8ff</span>';   // Apple's own logo, in every iPhone's system font
  const door = document.querySelector('#signin .body'); let nonce = '', waiting = null;
  const say = text => { const n = door.querySelector('.note'); if (n) { n.textContent = text; n.classList.add('bad'); } };
  const ask = hash => new Promise(ok => { waiting?.({ token: null }); waiting = ok; tell('apple', { nonce: hash }); });
  const add = () => {
    const google = door.querySelector('.google'); if (!google || door.querySelector('.apple')) return;
    const b = document.createElement('button'); b.className = 'apple'; b.innerHTML = LOGO + ' Continue with Apple'; google.before(b);
    b.onclick = async () => {
      b.disabled = true; say(''); nonce = Array.from(crypto.getRandomValues(new Uint8Array(24)), x => x.toString(16).padStart(2, '0')).join('');
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce))), x => x.toString(16).padStart(2, '0')).join('');
      const { token, code } = await ask(hash); b.disabled = false;
      if (!token) return; if (token === 'failed') return say('Apple sign-in didn\'t work. Try again.');
      try {
        const r = await fetch(ONLINE.url + '/auth/v1/token?grant_type=id_token', { method: 'POST', headers: { apikey: ONLINE.key, 'content-type': 'application/json' }, body: JSON.stringify({ provider: 'apple', id_token: token, nonce }) }), d = await r.json();
        if (!r.ok) { console.warn('Apple sign-in', d); return say('Something went wrong. Try again.'); }
        // The server swaps this for what it needs to cancel the sign-in if the player deletes their account. online.js sends it after the reload.
        try { if (code) sessionStorage.setItem('sendit-apple-code', code); } catch {}
        // online.js finishes a sign-in from the address, as it does for the emailed link
        location.href = location.origin + '/#' + new URLSearchParams({ access_token: d.access_token, refresh_token: d.refresh_token, expires_in: d.expires_in }); location.reload();
      } catch { say('No connection. Check your signal and try again.'); }
    };
  };
  APP.appleAnswer = (token, code) => { waiting?.({ token, code }); waiting = null; };   // token: null when the player closed Apple's window
  new MutationObserver(add).observe(door, { childList: true }); add();

  tell('ready');
})();
