// The Share button on the results. A finish makes a comic panel: the moment, the pilot's face, what they said, and the score.
// A crash makes a postcard: greetings from wherever it was, and on the back a tip on what went wrong and the pilot on a stamp. Share.snap() keeps the view as it is right now; the last one before the results is used.
globalThis.Share = (() => {
  const INK = '#22304a', PAPER = '#fbf0d9', W = 1080, H = 1080, SCENE = 660, $ = id => document.getElementById(id), num = n => Math.round(n).toLocaleString('en-US');
  let shot = null, last = null, far = null, blob = null, turn = 0;

  // The view is drawn and copied in one go, because a phone clears it straight afterwards
  const snap = () => {
    const g = globalThis.sendIt; if (!g?.state || g.mode !== 'fly') return; try {
      g.world.draw(g.state, 0); const v = $('view'), wide = W / SCENE, w = Math.min(v.width, v.height * wide), h = w / wide, c = document.createElement('canvas'); c.width = Math.min(W, Math.round(w)); c.height = Math.round(c.width / wide);
      c.getContext('2d').drawImage(v, (v.width - w) / 2, (v.height - h) * 0.42, w, h, 0, 0, c.width, c.height); shot = c;
    } catch (err) { console.warn('No picture this time', err); }
  };
  const soon = ms => { const mine = globalThis.sendIt?.state; setTimeout(() => { if (globalThis.sendIt?.state === mine) snap(); }, ms); };
  News.on('start', () => { shot = far = null; }); News.on('crash', () => { const g = globalThis.sendIt, c = g?.course; far = g?.progress || c?.finishS && !c.loop && g.input.guide ? Math.max(0, Math.min(99, Math.floor((g.progress ? g.progress() : g.input.guide.s / c.finishS) * 100))) : null; soon(650); }); News.on('finish', () => soon(500));
  News.on('result', r => { last = r; const p = Player.get(); last.who = p.name || Avatar.get(p.avatar).name; last.player = p; $('shareBtn').textContent = r.finished ? 'Share' : 'Postcard'; });

  // Breaks words into lines that fit, shrinking the letters if there are too many lines
  const fit = (g, text, font, size, width, most) => {
    for (; ; size -= 2) { g.font = font.replace('SIZE', size + 'px'); const lines = ['']; for (const word of text.split(/\s+/)) { const next = (lines.at(-1) + ' ' + word).trim(); if (g.measureText(next).width > width && lines.at(-1)) lines.push(word); else lines[lines.length - 1] = next; }
      if (size <= 22 || (lines.length <= most && lines.every(l => g.measureText(l).width <= width))) return { lines: lines.slice(0, most), size }; }
  };
  const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const BIG = '400 SIZE "Bowlby One", Impact, sans-serif', TEXT = '700 SIZE Figtree, system-ui, sans-serif';
  const place = () => { const l = LEVELS[last.level], m = /^Fly (.+)$/.exec(l.fly || ''); return m ? m[1] : 'the ' + l.name.toLowerCase(); };
  const postcard = async g => {
    const M = 26, top = 628, set = (font, size, fill = INK) => { g.font = font.replace('SIZE', size + 'px'); g.fillStyle = fill; }, inked = (text, x, y, wide) => { g.lineWidth = wide; g.strokeStyle = INK; g.strokeText(text, x, y); g.fillText(text, x, y); };
    // The front: the crash, with greetings
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.roundRect(M, M, W - M * 2, top - M, 14); g.clip(); if (shot) { const w = W - M * 2, h = w * SCENE / W; g.drawImage(shot, M, M + (top - M - h) / 2, w, h); } else { g.fillStyle = '#86c8d6'; g.fillRect(M, M, W - M * 2, top - M); } g.restore();
    g.beginPath(); g.roundRect(M, M, W - M * 2, top - M, 14); g.lineWidth = 8; g.strokeStyle = INK; g.stroke();
    g.save(); const name = fit(g, place().toUpperCase(), BIG, 104, 940, 1); g.translate(60, top - 44 - name.size * 0.86); g.rotate(-0.03); set(TEXT, 44, '#fff'); inked('Greetings from', 4, 0, 14); set(BIG, name.size, '#ffc83a'); inked(name.lines[0], 0, name.size * 0.98, 26); g.restore();
    g.save(); set(BIG, 46, '#fff'); inked('Send It', 58, 92, 16); g.restore();
    // The back, on the left: what happened, how not to do it again, and who from
    const L = 56, room = 590; g.textBaseline = 'alphabetic'; let y = top + 72;
    const lines = (text, font, size, most, fill, gap) => { const f = fit(g, text, font, size, room, most); set(font, f.size, fill); for (const l of f.lines) { g.fillText(l, L, y); y += f.size * 1.2; } y += gap; };
    lines($('crashT').textContent, BIG, 50, 2, '#c8452f', 2); lines('Tip: ' + $('crashP').textContent, TEXT, 33, 3, INK, 8); lines('\u201c' + $('quip').textContent + '\u201d', TEXT, 33, 2, '#4a6fa5', 0);
    set(TEXT, 33); g.fillText('Love, ' + last.who, L, H - 52, room);
    g.fillStyle = INK; g.fillRect(676, top + 36, 4, H - top - 80);
    // On the right: the pilot on a stamp, cancelled on arrival, and the address
    const SX = 838, SY = top + 34, SW = 180, SH = 196; g.save(); g.translate(SX + SW / 2, SY + SH / 2); g.rotate(0.04); g.translate(-SW / 2, -SH / 2); g.fillStyle = INK; g.fillRect(-5, -5, SW + 10, SH + 10); g.fillStyle = '#fff'; g.fillRect(0, 0, SW, SH);
    g.fillStyle = '#fffaf0'; for (let i = 0; i <= 9; i++) for (const [x, y] of [[i * SW / 9, -5], [i * SW / 9, SH + 5], [-5, i * SH / 9], [SW + 5, i * SH / 9]]) { g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.fill(); }
    g.drawImage(await picture(Avatar.picture(last.player, 320, 'crash')), 14, 14, SW - 28, SW - 28); set(BIG, 21); g.textAlign = 'center'; g.fillText('AIR MAIL', SW / 2, SH - 9, SW - 20); g.restore();
    g.save(); g.translate(786, SY + 92); g.rotate(-0.2); g.globalAlpha = 0.8; g.strokeStyle = g.fillStyle = '#c8452f'; g.lineWidth = 5; for (const r of [76, 50]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
    g.textAlign = 'center'; g.font = TEXT.replace('SIZE', '17px'); [...(far === null ? 'CRASHED ON ARRIVAL' : 'CRASHED ON THE WAY')].forEach((c, i, all) => { g.save(); g.rotate((i - (all.length - 1) / 2) * 0.235); g.fillText(c, 0, -57); g.restore(); }); g.font = BIG.replace('SIZE', far === null ? '24px' : '34px'); g.fillText(far === null ? 'OUCH' : far + '%', 0, far === null ? 9 : 6); if (far !== null) { g.font = TEXT.replace('SIZE', '17px'); g.fillText('there', 0, 26); } g.restore();
    [['To', 'the group chat'], ['Score', num(last.score)], ['Wing', GEAR.wings[last.wing].name]].forEach(([a, b], i) => { const at = top + 298 + i * 52; g.fillStyle = INK; g.globalAlpha = 0.35; g.fillRect(712, at + 11, W - 56 - 712, 3); g.globalAlpha = 1; set(TEXT, 26, '#7a7f8c'); g.fillText(a, 712, at); set(TEXT, 33); g.fillText(b, 800, at, W - 56 - 800); });
  };
  const make = async () => {
    await Promise.all([document.fonts?.load('400 40px "Bowlby One"'), document.fonts?.load('700 40px Figtree')]).catch(() => {});
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), win = last.finished; g.lineJoin = 'round';
    const box = (x, y, w, h, r, fill, line = 8) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } };
    if (!win) { await postcard(g); return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.9)); }
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
    if (shot) g.drawImage(shot, 0, 0, W, SCENE); else { g.fillStyle = '#86c8d6'; g.fillRect(0, 0, W, SCENE); }
    g.fillStyle = '#f7cf68'; g.fillRect(0, SCENE, W, H - SCENE); g.fillStyle = 'rgba(255,255,255,.3)';
    for (let y = SCENE + 14, k = 0; y < H; y += 20, k++) for (let x = k % 2 * 14; x < W; x += 28) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
    g.fillStyle = INK; g.fillRect(0, SCENE - 5, W, 10);
    // The name of the game, as on the menu
    g.save(); g.translate(44, 112); g.rotate(-0.035); g.font = BIG.replace('SIZE', '92px'); g.lineWidth = 26; g.strokeStyle = INK; g.strokeText('Send It', 0, 0); g.fillStyle = '#fff'; g.fillText('Send It', 0, 0); g.restore();
    // The face, and what it has to say
    const face = await picture(Avatar.picture(last.player, 480, 'win')); box(44, 560, 330, 330, 26, INK, 0); g.save(); g.beginPath(); g.roundRect(52, 568, 314, 314, 20); g.clip(); g.drawImage(face, 52, 568, 314, 314); g.restore();
    const said = $('quip').textContent, q = fit(g, said, TEXT, 44, 560, 2), tall = q.lines.length * q.size * 1.2 + 46, top = 640 - tall; g.font = TEXT.replace('SIZE', q.size + 'px'); const wide = Math.max(...q.lines.map(l => g.measureText(l).width)) + 64;
    box(424, top, wide, tall, 26, '#fff'); g.beginPath(); g.moveTo(428, top + tall - 62); g.lineTo(384, top + tall - 14); g.lineTo(428, top + tall - 28); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 8; g.stroke(); g.fillRect(424, top + tall - 59, 12, 28);
    g.fillStyle = INK; g.textBaseline = 'middle'; q.lines.forEach((l, i) => g.fillText(l, 456, top + 25 + (i + 0.5) * q.size * 1.2));
    // What happened, and what it was worth
    g.textBaseline = 'alphabetic'; const t = fit(g, $('crashT').textContent, BIG, 58, 620, 2); g.font = BIG.replace('SIZE', t.size + 'px'); g.fillStyle = INK; t.lines.forEach((l, i) => g.fillText(l, 412, 738 + i * t.size * 1.1));
    const low = 738 + (t.lines.length - 1) * t.size * 1.1 + 52; g.font = TEXT.replace('SIZE', '34px'); g.fillText(`${last.who}, ${LEVELS[last.level].name}`, 412, Math.min(low, 868), 620);
    box(44, 926, W - 88, 112, 20, INK, 0); g.fillStyle = '#ffc83a'; g.save(); g.translate(104, 982); g.rotate(Math.PI / 4); g.fillRect(-19, -19, 38, 38); g.restore();
    g.fillStyle = PAPER; g.font = BIG.replace('SIZE', '60px'); g.fillText(num(last.score), 150, 1004); const after = 150 + g.measureText(num(last.score)).width + 26; g.font = TEXT.replace('SIZE', '34px');
    g.fillText(GEAR.wings[last.wing].name + ' + ' + GEAR.motors[last.motor].name, after, 996, W - 80 - after);
    return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.9));
  };

  // The panel: the picture, and whichever ways of sending it this phone allows. Pressing and holding the picture works everywhere.
  const d = document.createElement('dialog'); d.id = 'share'; d.setAttribute('aria-label', 'Share this flight');
  d.innerHTML = '<div><img id="shareImg" alt=""><div class="side"><h2 id="shareT"></h2><p id="shareNote" role="status"></p><button class="go" id="shareSend">Send it</button><button id="shareSave">Save picture</button><button id="shareCopy">Copy picture</button><button id="shareLink">Send a link</button><button id="shareShut">Close</button></div></div>';
  document.body.append(d); const note = t => { $('shareNote').textContent = t; }, HOLD = 'Press and hold the picture to save or send it.';
  // A clip takes the picture's place while it's being shown: see clippanel.js
  let clip = null, clipName = ''; const use = (b, name) => { clip = b; clipName = name; for (const id of ['shareSend', 'shareSave', 'shareCopy']) $(id).hidden = true; $('shareSave').textContent = name ? 'Save clip' : 'Save picture'; if (b) ways(); };
  const file = () => clip ? new File([clip], clipName, { type: 'video/mp4' }) : new File([blob], 'send-it.jpg', { type: 'image/jpeg' }), framed = window.top !== window;
  const can = () => { try { return !!navigator.canShare?.({ files: [file()] }); } catch { return false; } };
  let saver = null; globalThis.claude?.use?.('downloads').then(s => { saver = s; if (d.open) ways(); }).catch(() => {});
  const ways = () => { $('shareSend').hidden = !can() || blocked; $('shareSave').hidden = framed && !saver; $('shareCopy').hidden = !!clip || !(globalThis.ClipboardItem && navigator.clipboard?.write) || !$('shareSend').hidden; };
  // The link shows who sent it and their best score on this course in the chat, and makes friends of whoever signs in from it (account/friends.js)
  const link = () => other?.link ? other.link : globalThis.Friends?.link ? Friends.link(!other && last && !LEVELS[last.level].free ? Online.boardOf(last.level, last.length, last.daily) : null) : location.origin + location.pathname;
  $('shareLink').hidden = !globalThis.Friends?.share; $('shareLink').onclick = async () => { const said = await Friends.share(!other && last?.finished && globalThis.Ghosts?.words(last.daily ? 'the daily flight' : LEVELS[last.level].name) || words(), link()); if (said) note(said); };
  let blocked = false, png = null;
  // Other pictures use the same panel: Share.show({ title, words, make, name, link }). make() gives a picture blob, words is
  // the message that goes with it, and link is optional. The logbook's patches and pages do this.
  let other = null; const show = o => { other = o; return open(); };
  const open = async picture => {
    if (!last && !other) return; const mine = ++turn; use(null); d.dataset.kind = other ? 'other' : 'flight'; if (!d.open) d.showModal(); if (other) globalThis.ClipPanel?.other(); else if (picture !== true && globalThis.ClipPanel?.first()) return; if (other) $('shareT').textContent = other.title; else $('shareT').textContent = last.finished ? 'Show the group chat' : 'Wish you were here'; note(other ? 'Drawing it...' : last.finished ? 'Drawing your panel...' : 'Writing your postcard...'); $('shareImg').hidden = true; for (const id of ['shareSend', 'shareSave', 'shareCopy']) $(id).hidden = true;
    try { const b = await (other ? other.make() : make()); if (mine !== turn) return; URL.revokeObjectURL($('shareImg').src); blob = b; png = null; $('shareImg').src = URL.createObjectURL(blob); $('shareImg').alt = other ? other.words : `${last.who} on ${LEVELS[last.level].name}: ${$('crashT').textContent}, ${num(last.score)} points`; $('shareImg').hidden = false; note(HOLD); ways(); }
    catch (err) { console.error(err); note('The picture didn\'t work this time. A screenshot will do.'); }
  };
  const words = () => other ? other.words : `${last.finished ? 'Sent it' : $('crashT').textContent}. ${num(last.score)} points on ${last.daily ? 'the daily flight' : LEVELS[last.level].name} in Send It.${last.daily ? ' Same course for everyone today. Beat that.' : ''}`;
  $('shareSend').onclick = async () => {
    try { await navigator.share({ files: [file()], text: words() + (framed ? '' : ' ' + link()) }); note('Off it goes.'); }
    catch (err) { if (err.name === 'AbortError') return; blocked = true; ways(); note(clip ? 'This page can\'t send videos. Save it instead.' : HOLD); }   // some places that show the game don't allow it
  };
  $('shareSave').onclick = async () => {
    try { if (saver) await saver.save({ filename: file().name, data: clip || blob }); else { const a = document.createElement('a'), src = a.href = URL.createObjectURL(clip || blob); a.download = file().name; a.click(); setTimeout(() => URL.revokeObjectURL(src), 60000); } note('Saved. Now go brag.'); } catch { note(clip ? 'This page can\'t save videos.' : HOLD); }
  };
  $('shareCopy').onclick = async () => {
    // Clipboards only take PNG. It's made inside the promise so the tap still counts on iPhones.
    const asPng = () => png ||= createImageBitmap(blob).then(i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return new Promise(ok => c.toBlob(ok, 'image/png')); });
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': asPng() })]); note('Copied. Paste it in the chat.'); } catch { note(HOLD); }
  };
  $('shareShut').onclick = () => d.close(); d.onclick = e => { if (e.target === d) d.close(); }; d.onclose = () => { if (!d.open) { turn++; other = null; } };
  $('shareBtn').onclick = () => { other = null; open(); };
  return { snap, open, show, make, use, note, get last() { return last; } };
})();
