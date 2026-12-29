// What does a glide-in feel like? node land.js [gameFolder]: sink and speed at touchdown per wing, for different flare times
require('./load.js')(process.argv[2]);
const flat = 2, land = () => flat, wet = () => false;
for (const w of Object.values(GEAR.wings)) for (const h0 of [9]) for (const flare of [null, .15, .3, .6, .9, 1.2, 1.6, 2.2]) {
  const s = Flight.create(w, Object.values(GEAR.motors)[1], { x: 0, y: flat + h0, z: 0, heading: 0 }); s.air = 30; let t = 0, at = null, sink0;
  while (!s.ground && !s.crashed && t < 40) { t += 1 / 120; const left = (s.y - .95 - flat) / 2.6; if (at == null && flare != null && t > 1 && left < flare) at = t;
    const b = at != null ? Math.min(1, (t - at) * 5) : 0; Flight.step(s, { left: b, right: b, shift: 0, throttle: 0, guide: { off: 0, heading: 0, y: flat + 9, slope: 0, landing: true, final: true } }, 1 / 120, land, wet); if (at == null) sink0 = s.sink; }
  console.log(w.name.padEnd(13), 'flare', flare, (s.crashed ? 'CRASH ' + s.why : s.event), 'hit', s.hit?.toFixed(2), 'speed', s.hitSpeed?.toFixed(1), 'glide sink', sink0?.toFixed(2), 'time', t.toFixed(1), 'dist', (-s.z).toFixed(0));
}
