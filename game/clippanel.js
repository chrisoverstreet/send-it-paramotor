// The Clip half of the Share window: which moment, watching it being filmed, then the video. The sending and saving buttons are share.js's.
// Only there after a flight, on phones that can make a video (see Clips.ready). Everywhere else the window is just the picture.
globalThis.ClipPanel = (() => {
  if (!globalThis.document) return null;   // the checks load the rules without a browser
  const $ = id => document.getElementById(id), d = $('share'), GOOD = 50, PATIENCE = 30; let can = null, list = [], films = new Map(), now = null, turn = 0, wants = null;
  try { wants = localStorage.getItem('sendit-share-as'); } catch {}
  const box = document.createElement('div'); box.id = 'clip'; box.hidden = true; box.innerHTML = '<canvas width="720" height="1280" aria-hidden="true"></canvas><video playsinline muted loop hidden></video><i></i><button id="clipSound" aria-pressed="false" hidden>Sound on</button>'; $('shareImg').before(box);
  const row = document.createElement('div'); row.id = 'clipAs'; row.className = 'row'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Share as'); row.innerHTML = '<button data-as="clip">Clip</button><button data-as="picture">Picture</button>'; const which = document.createElement('div'); which.id = 'clipWhich'; which.className = 'row'; which.setAttribute('role', 'group'); which.setAttribute('aria-label', 'Moment'); $('shareNote').after(row, which);
  const canvas = box.querySelector('canvas'), video = box.querySelector('video'), bar = box.querySelector('i'), sound = $('clipSound'), page = canvas.getContext('2d');
  const hush = on => { video.muted = !on; sound.textContent = on ? 'Sound off' : 'Sound on'; sound.setAttribute('aria-pressed', on); Sound.quiet = on; };
  const clear = () => { turn++; Clips.cancel(); video.pause(); hush(false); if (video.src) { URL.revokeObjectURL(video.src); video.removeAttribute('src'); video.load(); } };
  const mark = as => { box.hidden = as !== 'clip'; which.hidden = as !== 'clip' || list.length < 2; $('shareImg').hidden = true; for (const b of row.children) b.setAttribute('aria-pressed', b.dataset.as === as); for (const b of which.children) b.setAttribute('aria-pressed', b.clip === now); d.dataset.as = as; };
  const play = blob => { const src = URL.createObjectURL(blob); video.oncanplay = () => { canvas.hidden = true; video.hidden = false; }; video.src = src; video.play().catch(() => {}); sound.hidden = !can.voice; bar.style.width = 0; Share.use(blob, `send-it-${now.kind}.mp4`); };
  const film = async c => {
    clear(); now = c; const mine = turn; mark('clip'); Share.use(null); video.hidden = true; canvas.hidden = false; sound.hidden = true; $('shareT').textContent = c.name; const old = films.get(c); if (old) { Share.note('Ready to send.'); return play(old); }
    page.fillStyle = '#22304a'; page.fillRect(0, 0, canvas.width, canvas.height); Share.note('Filming it again from a better angle...');
    const began = performance.now(); let slow = false;   // a phone that would take over half a minute gets the picture instead
    try { const blob = await Clips.film(c, { result: Share.last, ...can, say: (k, from) => { page.drawImage(from, 0, 0); bar.style.width = k * 100 + '%'; const secs = (performance.now() - began) / 1000; if (secs > 5 && secs / k > PATIENCE && k < 0.6 && !slow) { slow = true; Clips.cancel(); } } }); if (mine !== turn) return; if (!blob) throw Error('Nothing filmed'); films.set(c, blob); Share.note('Ready to send.'); play(blob); }
    catch (err) { if (mine !== turn) return; console.warn('The clip didn\'t work', err); can = { look: null }; picture(); }
  };
  const picture = () => { clear(); now = null; mark('picture'); row.hidden = !can?.look || !list.length; Share.open(true); };
  const keep = as => { wants = as; try { localStorage.setItem('sendit-share-as', as); } catch {} };
  row.onclick = e => { const as = e.target.dataset?.as; if (!as || as === d.dataset.as) return; keep(as); if (as === 'clip') film(list[0]); else picture(); };
  which.onclick = e => { if (e.target.clip && e.target.clip !== now) film(e.target.clip); };
  sound.onclick = () => { hush(video.muted); if (!video.muted) video.currentTime = 0; video.play().catch(() => {}); };
  d.addEventListener('close', () => { if (d.open) return; clear(); now = null; });
  News.on('start', () => { list = []; films = new Map(); });
  News.on('result', async r => { list = Clips.best(); can ||= await Clips.ready(); row.children[1].textContent = r.finished ? 'Picture' : 'Postcard'; if (can.look && list.length) $('shareBtn').textContent = 'Share'; });
  return {
    // Share.open calls this first. True means the clip has taken over the window. A clip comes up by itself when something good happened, unless the player last chose the picture.
    first: () => {
      const ok = !!(can?.look && list.length); row.hidden = !ok; which.hidden = box.hidden = true; d.dataset.as = 'picture'; if (!ok) return false; which.replaceChildren(...list.map(c => Object.assign(document.createElement('button'), { textContent: c.name, clip: c })));
      if (wants === 'picture' || !wants && list[0].score < GOOD) { mark('picture'); return false; } film(list[0]); return true;
    },
    other: () => { row.hidden = which.hidden = box.hidden = true; d.dataset.as = 'picture'; }
  };
})();
