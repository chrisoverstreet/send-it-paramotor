// Holding both toggles: every wing shudders, then stalls, then recovers if both come up, and crashes if they never do. A light hold is safe.
// node stall.js [gameFolder]
require('./load.js')(process.argv[2]); let bad = 0; const DT = 1 / 120, HIGH = 9, m = GEAR.motors.leafblower;
const fly = (w, depth, react = 0.5, more = {}) => {
  const s = Flight.create(w, m, { y: HIGH + 0.95 }), at = {}, input = { left: 0, right: 0, shift: 0, throttle: 0.35, guide: { y: HIGH + 0.95, heading: 0, off: 0, slope: 0, ...more } }; s.air = 20; let low = HIGH;
  for (let t = -1; t < 14 && !s.crashed && !s.ground; t += DT) { const up = at.stall === undefined ? 0 : Math.max(0, t - at.stall - react) / 0.3; input.throttle = Math.max(0, Math.min(1, 0.35 + (HIGH + 0.95 - s.y) * 0.1)); input.left = input.right = t < 0 ? 0 : depth * Math.max(0, 1 - up); Flight.step(s, input, DT, () => 0); if (s.event) at[s.event] ??= +t.toFixed(1); low = Math.min(low, s.y - 0.95); }
  return { at, low, crashed: s.crashed && s.why };
};
for (const [id, w] of Object.entries(GEAR.wings)) {
  const full = fly(w, 1), slow = fly(w, 1, 1.2), never = fly(w, 1, 99), light = fly(w, 0.4), land = fly(w, 1, 99, { landing: true, final: true });
  const ok = full.at.stall - full.at.shudder > 0.7 && !full.crashed && !slow.crashed && never.crashed === 'stall' && light.at.shudder === undefined && land.at.stall === undefined; if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', id.padEnd(9), `full pull: shudders at ${full.at.shudder} s, stalls at ${full.at.stall} s, drops to ${full.low.toFixed(1)} m from ${HIGH}; late to react: ${slow.crashed || 'saved'}; never lets up: ${never.crashed}; light hold: ${light.at.shudder ?? 'fine'}; landing: ${land.at.stall ?? 'no stall'}`);
}
process.exit(bad ? 1 : 0);
