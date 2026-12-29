// The one Controls choice: tilt, thumbs and tilt, thumbs, or keyboard. It's on the Settings page, on the pause screen, and on a
// button at the start of a level. Only what this device can do is offered, and with one way to fly there's nothing to show.
globalThis.makeModes = game => {
  const { $ } = game, MODES = {
    tilt: ['Tilt', 'Left, right, back to brake, forward for speed.'],
    both: ['Thumbs and tilt', 'Thumbs pull the brakes. Tilting leans the pilot.'],
    thumbs: ['Thumbs', 'Thumbs pull the brakes. The pilot leans alone.'],
    keys: ['Keyboard', 'A and D turn, S brakes, W is the speed bar.']
  };
  const finger = navigator.maxTouchPoints > 0 || matchMedia('(any-pointer:coarse)').matches, lacking = () => ['app', 'silent'].includes(Lean.status);
  const list = () => { const all = [...(Lean.touch && !lacking() ? ['tilt', 'both'] : []), ...(finger ? ['thumbs'] : []), ...(Keyboard.known ? ['keys'] : [])]; return all.length ? all : ['keys']; };
  const now = () => { const all = list(), id = Keyboard.on ? 'keys' : !Lean.tilt || Lean.status === 'refused' ? 'thumbs' : TiltOnly.want ? 'tilt' : 'both'; return all.includes(id) ? id : all.includes('thumbs') ? 'thumbs' : all[0]; };
  const set = id => { Keyboard.use(id === 'keys'); if (id === 'keys') return; TiltOnly.want = id === 'tilt'; Lean.tilt = id !== 'thumbs'; game.save('sendit-tilt', Lean.tilt); };
  // Straight from the tap, with nothing awaited before Lean.ask, or an iPhone won't ask. True if it worked; otherwise thumbs it is.
  let note = '';
  const choose = async id => {
    note = ''; set(id); if (id !== 'tilt' && id !== 'both') return true; const asked = Lean.ask(); draw(); await asked; if (Lean.status === 'on') return true;
    note = { app: 'Tilt doesn\'t work inside this app. To tilt, play in your phone\'s web browser.', refused: 'Your phone said no to tilt. To change that, close this page, open it again and choose Allow.', silent: 'No tilt is coming from this phone.' }[Lean.status] || 'Your phone hasn\'t allowed tilt yet. Tap it once more.';
    set('thumbs'); return false;
  };
  const draw = () => {
    const all = list(), id = now(), some = all.length > 1;
    for (const box of document.querySelectorAll('.modes')) {
      if (box.dataset.has !== all.join()) { box.dataset.has = all.join(); box.innerHTML = all.map(m => `<button role="radio" data-mode="${m}"><b>${MODES[m][0]}</b><span>${MODES[m][1]}</span></button>`).join(''); }
      for (const b of box.children) b.setAttribute('aria-checked', b.dataset.mode === id); box.hidden = !some;
    }
    for (const b of document.querySelectorAll('[data-modes]')) b.textContent = 'Controls: ' + MODES[id][0]; $('pauseMode').hidden = !some; $('controlsT').hidden = !some; $('tiltHelp').hidden = !all.includes('tilt');
    const why = note || (Lean.touch && lacking() ? Lean.note : ''); for (const n of document.querySelectorAll('.modeNote')) { n.textContent = why; n.hidden = !why; }
  };
  // The picker over the game. At the start of a level a new choice starts the level again, so its lessons fit. On the pause screen it goes back there.
  let from = '', was = '';
  const open = where => { from = where; was = now(); note = ''; if (where === 'start') game.pause(); draw(); $('paused').hidden = true; $('modePick').hidden = false; $('modePick').querySelector('[aria-checked=true]')?.focus({ preventScroll: true }); };
  const shut = () => { $('modePick').hidden = true; if (game.mode !== 'paused') return; if (from === 'pause') $('paused').hidden = false; else if (now() !== was) game.again(); else game.resume(); };
  for (const box of document.querySelectorAll('.modes')) {
    box.onclick = async e => { const b = e.target.closest('[data-mode]'); if (!b) return; const ok = await choose(b.dataset.mode); draw(); if (ok && box.closest('#modePick')) shut(); };
    box.onkeydown = e => { const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], all = [...box.children]; if (by) { e.preventDefault(); all[(all.indexOf(e.target) + by + all.length) % all.length].focus(); } };
  }
  $('modeBtn').onclick = () => open('start'); $('pauseMode').onclick = () => open('pause'); $('modeDone').onclick = shut;
  let turned = false; for (const n of ['start', 'resume']) News.on(n, () => { $('modePick').hidden = true; if (n === 'resume' && turned) Lean.level(); turned = false; draw(); }); News.on('pause', () => { turned = true; draw(); }); News.on('menu', () => { note = ''; $('modePick').hidden = true; draw(); });
  // Before the first flight that needs it, a short note says why the phone will ask about motion. After a no, thumbs stay the choice.
  let told = false; try { told = !!localStorage.getItem('sendit-tilt-told'); } catch {}
  const ready = async then => {
    const go = async () => { await Lean.ask(); if (Lean.status === 'refused') set('thumbs'); draw(); return then(); }; if (!Lean.asks || !TiltOnly.want || told) return go();
    const answer = yes => { told = true; game.save('sendit-tilt-told', true); $('tiltAsk').hidden = true; if (!yes) set('thumbs'); return go(); };
    $('tiltAsk').hidden = false; $('tiltYes').onclick = () => answer(true); $('tiltNo').onclick = () => answer(false); $('tiltYes').focus();
  };
  draw();
  return { draw, ready, get some() { return list().length > 1; } };
};
