// Flying with keys: A and D (or left and right) lean and brake that way, S (down, Space) pulls both brakes, W (up) is the
// speed bar while it's held. A key is only up or down, so the pull builds the longer it's held: a tap is a nudge.
globalThis.Keyboard = (() => {
  const LEFT = ['KeyA', 'ArrowLeft'], RIGHT = ['KeyD', 'ArrowRight'], BOTH = ['KeyS', 'ArrowDown', 'Space'], BAR = ['KeyW', 'ArrowUp'], ALL = [...LEFT, ...RIGHT, ...BOTH, ...BAR, 'KeyE'];   // E is big ears (ears.js)
  // Per second. A turn starts gently and speeds up. Twitchy wings answer sooner, so START and EASE_OFF are multiplied by the wing's `quick`.
  const START = 0.5, GROW = 2, EASE_OFF = 2.7, PULL = 2.8, LET_GO = 6, LEAN = 0.7;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), toward = (x, to, step) => x + clamp(to - x, -step, step);
  let on = matchMedia('(hover:hover) and (pointer:fine)').matches, known = on, who = null, turn = 0, both = 0, pushed = false;
  const read = (s, input, dt, { keys, thumbs, setBar }) => {
    if (s !== who) { who = s; turn = both = 0; pushed = false; } const held = list => list.some(k => keys[k]);
    const l = held(LEFT), r = held(RIGHT), down = held(BOTH) || l && r, way = l === r ? 0 : r ? 1 : -1;
    turn = way && turn * way >= 0 ? clamp(turn + way * (START * s.wing.quick + GROW * Math.abs(turn)) * dt, -1, 1) : toward(turn, 0, EASE_OFF * s.wing.quick * dt);
    both = clamp(both + (down ? PULL : s.primed ? -1 / Flight.EASE : -LET_GO) * dt, 0, 1);   // on takeoff the brakes come up at the right pace by themselves
    const push = held(BAR) && !s.ground && !s.crashed && !s.stalled && s.foldL + s.foldR === 0 && !input.guide?.final;
    if (push !== pushed) { pushed = push; if (push !== input.bar) setBar(push); }
    // On the speed bar, turning is only a lean, so it can't fold the wing. S still can. Just after it, the brakes wait a moment.
    const fast = input.bar || s.bar > 0.35, side = fast ? 0 : turn, pull = fast && !input.bar ? 0 : both;
    if (!thumbs.left) input.left = clamp(pull + Math.max(0, -side), 0, 1); if (!thumbs.right) input.right = clamp(pull + Math.max(0, side), 0, 1);   // a mouse can still drag a toggle
    input.shift = turn * LEAN || toward(input.shift || 0, (input.right - input.left) * LEAN, 3 * dt);
  };
  // Whichever was used last is in charge: a flying key, or a finger on the screen
  return { read, key(code) { if (ALL.includes(code)) on = known = true; }, touch() { on = false; }, use(yes) { on = yes; }, get known() { return known; }, get on() { return on; } };
})();
