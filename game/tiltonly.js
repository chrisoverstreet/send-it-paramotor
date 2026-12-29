// Tilt only: the phone's tilt does all the flying. Left and right lean the pilot and pull that brake, back (the top edge
// toward you) pulls both, forward (the top edge away) is the speed bar. Thumbs do nothing except the double tap that pauses.
// Thumbs take over again whenever tilt stops arriving, so nobody is ever left without controls.
globalThis.TiltOnly = (() => {
  // Degrees away from level. SIDE: start and full pull of one brake. LEAN: the same for weight shift. BACK: both brakes.
  // BAR: where the speed bar goes on, and where it comes off again.
  const SIDE = [2.5, 26], LEAN = [1.5, 22], BACK = [6, 24], BAR = [12, 7];
  const DRIFT = 10, SLOWLY = 12;   // arms sink during a flight, so level follows the phone by itself: only this near to level, over this many seconds
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), part = (x, [from, full]) => clamp((x - from) / (full - from), 0, 1);
  let want = false, zero = null, settle = 0, side = 0, back = 0, bar = false, pull = 0;
  // Everyone with a tilt sensor starts this way, unless they turned it off, or had already turned tilt itself off
  try { want = JSON.parse(localStorage.getItem('sendit-tilt-only')) ?? localStorage.getItem('sendit-tilt') !== 'false'; } catch { want = true; }
  // However the phone is held over the next moment becomes level. Nothing is pulled meanwhile.
  const level = (secs = 0.6) => { zero = null; settle = secs; side = back = pull = 0; bar = false; };
  addEventListener('blur', () => level()); addEventListener('orientationchange', () => level());
  News.on('start', () => level(1)); News.on('resume', () => level());

  // On takeoff the brakes have to come up slowly. An arm is not that exact, so any calm return to level counts, and only
  // snapping the phone back (this many degrees a second) drops them.
  const SNAP = 55, CALM = 0.75;

  // Fills in the brakes, the lean and the speed bar. dt is real time, so slow motion doesn't slow the hands.
  const read = (s, input, dt, setBar) => {
    const now = Lean.angles; zero ||= { ...now };
    if (settle > 0) { settle -= dt; const k = 1 - Math.exp(-6 * dt); zero.roll += (now.roll - zero.roll) * k; zero.pitch += (now.pitch - zero.pitch) * k; }
    const was = back, quick = 1 - Math.exp(-16 * dt), calm = settle <= 0; side += ((calm ? now.roll - zero.roll : 0) - side) * quick; back += ((calm ? now.pitch - zero.pitch : 0) - back) * quick; const fall = (was - back) / Math.max(dt, 0.001);
    if (calm && !bar && Math.abs(back) < DRIFT && Math.abs(side) < DRIFT) zero.pitch += back * dt / SLOWLY;
    const lean = Math.abs(side), slack = 0.2 * lean;   // a hard lean tips a phone a little forward or back too
    bar = !s.ground && !s.crashed && !s.stalled && s.foldL + s.foldR === 0 && !input.guide?.final && -back - slack > BAR[bar ? 1 : 0];
    // Real pilots steer with their weight on the speed bar, since a brake would fold the wing. So the brakes wait until it's off.
    const off = bar || s.bar > 0.35, both = off ? 0 : s.primed && fall < SNAP ? Math.max(part(back - slack, BACK), pull - CALM * dt) : part(back - slack, BACK), one = off ? 0 : part(lean, SIDE); pull = both;
    input.left = clamp(both + (side < 0 ? one : 0), 0, 1); input.right = clamp(both + (side > 0 ? one : 0), 0, 1); input.shift = Math.sign(side) * part(lean, LEAN);
    const on = bar && Math.max(s.left, s.right) < 0.2; if (on !== input.bar) setBar(on);
  };

  const on = within => want && Lean.tilting(within) && !Keyboard.on;
  return { read, level, get on() { return on(); }, get words() { return on(10000); }, get want() { return want; }, set want(v) { want = v; try { localStorage.setItem('sendit-tilt-only', JSON.stringify(v)); } catch {} if (v) level(); } };
})();
