// Thumbs, keys, the speed bar button and the double tap. Fills in input.left, input.right and input.bar.
globalThis.makeControls = ({ $, input, flying, say, pause, resume, paused }) => {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), keys = {};

  // Each thumb works from wherever it lands. Down pulls that toggle, and lifting lets go. The motor runs itself.
  const thumbs = {};
  const area = $('touch');
  const pull = () => ($('padL').clientHeight - 48) * (flying()?.wing.reach ?? 1);   // knobs track the thumb one to one
  area.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') Keyboard.touch(); if (!flying() || TiltOnly.on) return;
    const side = e.clientX < innerWidth / 2 ? 'left' : 'right'; if (thumbs[side]) return;
    thumbs[side] = { id: e.pointerId, y: e.clientY }; try { area.setPointerCapture(e.pointerId); } catch {}
  });
  area.addEventListener('pointermove', e => {
    for (const side in thumbs) {
      const t = thumbs[side]; if (t?.id !== e.pointerId) continue;
      if (e.clientY < t.y) t.y = e.clientY;                       // sliding up past the start re-centers the toggle
      t.y = Math.max(t.y, e.clientY - 5 - pull());                // and so does going past the bottom, so letting up works right away
      input[side] = clamp((e.clientY - t.y - 5) / pull(), 0, 1);
    }
  });
  const lift = e => { for (const side in thumbs) if (thumbs[side]?.id === e.pointerId) { delete thumbs[side]; input[side] = 0; } };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(n, lift);
  for (const n of ['touchstart', 'touchmove']) area.addEventListener(n, e => e.preventDefault(), { passive: false });
  addEventListener('contextmenu', e => { if (e.target.id !== 'shareImg') e.preventDefault(); });   // the share picture can be pressed to save it
  addEventListener('keydown', e => {
    if (e.target.matches?.('input,button')) return;
    if (flying()) Keyboard.key(e.code); if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) paused() ? resume() : pause(); keys[e.code] = true; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  // Speed bar: tap on, tap off. It won't go on with a brake pulled.
  const setBar = on => { input.bar = on; $('bar').setAttribute('aria-pressed', on); $('hud').classList.toggle('fast', on); };
  const tapBar = () => {
    const s = flying(); if (!s || s.crashed || $('bar').hidden) return;
    if (!input.bar && s.ground) return say('Get airborne first');
    if (!input.bar && Math.max(input.left, input.right) > Flight.BAR_BRAKE * 0.8) return say('Hands up first');
    if (!input.bar && s.foldL + s.foldR > 0) return;
    setBar(!input.bar); if (input.bar) say('Speed bar on. Stay off the brakes!', 1.8);
  };
  // It works on the way up. A thumb that lands here and slides down meant the brake, so it gets the brake.
  let press = null; const drop = () => { press = null; };
  $('bar').addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); press = { id: e.pointerId, y: e.clientY }; });
  $('bar').addEventListener('pointermove', e => { if (press?.id !== e.pointerId || e.clientY - press.y < 12) return; if (!thumbs.right && flying()) { thumbs.right = { id: e.pointerId, y: press.y }; try { area.setPointerCapture(e.pointerId); } catch {} } drop(); });
  $('bar').addEventListener('pointerup', e => { if (press?.id === e.pointerId) tapBar(); drop(); }); $('bar').addEventListener('pointercancel', drop);
  $('bar').addEventListener('click', e => { if (!e.detail) tapBar(); });   // keyboard and screen readers
  const letGo = () => { for (const k in thumbs) delete thumbs[k]; for (const k in keys) keys[k] = false; input.left = input.right = 0; globalThis.Ears?.letGo(); };
  addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { letGo(); if (document.hidden) pause(); });
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) $('keys').hidden = false;

  // Double tap with one finger pauses, and again to carry on. Only two clean taps count: quick, still, close together, and
  // with no other finger down, so tugging a toggle twice never does it.
  const TAP = 220, GAP = 300, STILL = 9, NEAR = 45, down = new Map(); let last = null, crowded = false;
  const watch = el => {
    el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; down.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp, still: true }); crowded = down.size > 1; if (crowded) last = null; });
    el.addEventListener('pointermove', e => { const d = down.get(e.pointerId); if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > STILL) d.still = false; });
    el.addEventListener('pointercancel', e => { down.delete(e.pointerId); last = null; });
    el.addEventListener('pointerup', e => {
      const d = down.get(e.pointerId); down.delete(e.pointerId); if (!d) return;
      if (crowded || !d.still || e.timeStamp - d.t > TAP) { last = null; if (!down.size) crowded = false; return; }
      const second = last && d.t - last.t < GAP && Math.hypot(d.x - last.x, d.y - last.y) < NEAR; last = second ? null : { x: d.x, y: d.y, t: e.timeStamp };
      if (second) paused() ? resume() : pause();
    });
  };
  watch(area); watch($('paused'));
  return { thumbs, keys, setBar, letGo };
};
