// Big ears: the wingtips fold under and the wing drops fast without turning or speeding up much, the way real pilots lose
// height. It works on levels whose course has `drops`: places where gold rings lead steeply down, well below the route.
// Held, not tapped: a button for thumbs, E on a keyboard, both thumbs on the screen when flying by tilt.
// flight.js does the flying (s.ears, 0 to 1), course.js lays out the rings, wing.js folds the tips. This is the rest.
globalThis.Ears = (() => {
  const PAY = 100, SWEEP = 250, HOLD = 0.12;   // points for a gold ring, for getting every one in a drop, and how long two thumbs must rest before it counts
  const $ = id => globalThis.document?.getElementById(id);
  let button = null, both = 0, learned = 0, got = new Set(), said = null;
  try { learned = +localStorage.getItem('sendit-ears') || 0; } catch {}
  const touches = new Set();
  const letGo = () => { button = null; both = 0; touches.clear(); $('ears')?.setAttribute('aria-pressed', false); };

  // Whether the player is asking for big ears right now
  const held = (course, keys, dt) => {
    if (!course.drops?.length) return false; both = touches.size > 1 ? both + dt : 0;
    return !!keys.KeyE || button !== null || TiltOnly.on && both > HOLD;
  };
  // The button is there for thumbs on a level with a drop, and glows when it's time
  const show = (s, course, call) => {
    const b = $('ears'); if (!b) return; const hide = !course.drops?.length || TiltOnly.on || Keyboard.on || s.ground || s.crashed; if (b.hidden !== hide) b.hidden = hide;
    b.classList.toggle('now', call.startsWith('Big ears NOW')); b.setAttribute('aria-pressed', s.ears > 0.1);
  };
  // What to say on the way to a drop and through it. Quiet when there's none near.
  const call = (s, course, leg, here, v) => {
    const d = course.drops?.find(d => d.leg === leg && here > d.s - v * 7 && here < d.last + v * 1.6); if (!d) return '';
    const left = (d.s - here) / v, any = d.rings.some(r => got.has(r));
    if (here > d.last + 2) return s.ears > 0.3 ? 'Open up! Let go of the button' : '';
    if (left > 1) return learned < 2 ? 'Gold rings below! Get ready for big ears' : 'Gold rings below';
    if (s.ears > 0.5) return any ? '' : 'Tips folded! Keep holding'; return here < d.last - 25 && !any ? 'Big ears NOW! Hold the button' : '';
  };
  // A gold ring was flown through. n: how many of this drop's so far
  const ring = (r, course, { add, say }) => {
    got.add(r); const d = course.drops.find(d => d.rings.includes(r)), n = d.rings.filter(x => got.has(x)).length, all = n === d.rings.length;
    add(r.pay + (all ? SWEEP : 0)); say(all ? `All ${n} gold rings! +${r.pay + SWEEP}` : `Gold ring ${n} of ${d.rings.length}! +${r.pay}`, all ? 2 : 0.9); if (all) after(); return { gold: true, n, all };
  };
  const after = () => { learned++; try { localStorage.setItem('sendit-ears', learned); } catch {} };
  const most = course => (course.drops || []).reduce((sum, d) => sum + d.rings.length * PAY + SWEEP, 0);   // the most a flight can earn, for the leaderboard's limits

  News.on('start', () => { got = new Set(); said = null; });
  const area = $('touch');
  if (area) {
    area.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touches.add(e.pointerId); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(n, e => touches.delete(e.pointerId));
    const b = $('ears');
    b.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); button = e.pointerId; try { b.setPointerCapture(e.pointerId); } catch {} });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, e => { if (e.pointerId === button) button = null; });
    // The tips fold with a rustle and pop open again
    let was = 0; News.on('tick', ({ s }) => { if (s.ears > 0.15 && was <= 0.15) Sound.play('earsIn'); if (s.ears < 0.8 && was >= 0.8) Sound.play('earsOut'); was = s.ears; });
    addEventListener('DOMContentLoaded', () => {
      Sound.add('earsIn', (n, t) => { n.hiss(t, 0.4, 2600, 700, { vol: 0.3, attack: 0.05 }); for (let i = 0; i < 4; i++) n.hiss(t + i * 0.07, 0.05, 1500, 900, { vol: 0.2 }); });
      Sound.add('earsOut', (n, t) => { n.hiss(t, 0.28, 700, 2800, { vol: 0.28, attack: 0.03 }); n.hiss(t + 0.24, 0.09, 1100, 600, { vol: 0.4 }); });
    });
  }
  return { PAY, SWEEP, held, show, call, ring, letGo, most, get learned() { return learned; } };
})();
