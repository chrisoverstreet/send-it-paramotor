// Remembers the whole flight, 30 times a second, for anything that wants to look back at it: clips.js films replays from it,
// and a ghost can be made from it. It only copies numbers into lists set aside beforehand, so flying stays smooth.
// FlightLog.at(t, into): fills `into` with the flight as it was t seconds in, smoothed between samples. `into` can start out as a copy of the state.
// FlightLog.now: seconds so far. Stops while paused, keeps going after a crash (the flight's own s.time doesn't).
// FlightLog.pack(6, ['time', 'x', 'y', 'z']): one list per moment, so many a second. Until the next flight starts, the last one stays readable.
globalThis.FlightLog = (() => {
  const RATE = 30, BLOCK = RATE * 30, ANGLES = new Set(['bank', 'heading']);   // half a minute at a time
  let fields = [], flags = [], spots = {}, blocks = [], count = 0, t = 0, was = 0, live = null;
  const start = s => {
    if (!fields.length) { for (const k in s) if (typeof s[k] === 'number') fields.push(k); else if (typeof s[k] === 'boolean') flags.push(k); fields = ['t', ...fields]; flags.push('fire', 'out'); fields.push('along', 'leg', ...flags); fields.forEach((k, i) => { spots[k] = i; }); }
    count = t = 0; was = s.time; live = s;
  };
  const now = () => t + (live && !live.crashed ? Math.max(0, live.time - was) : 0);
  const tick = (s, dt, along = 0, leg = 0) => {
    if (s !== live) start(s); t = s.crashed ? t + dt : now(); was = s.time;
    if (count && t - value(count - 1, 0) < 1 / RATE - 0.004) return;
    const b = blocks[count / BLOCK | 0] ||= new Float32Array(BLOCK * fields.length), k = count % BLOCK * fields.length, plain = fields.length - flags.length - 2; b[k] = t;
    for (let i = 1; i < plain; i++) b[k + i] = s[fields[i]]; b[k + plain] = along; b[k + plain + 1] = leg; for (let i = 0; i < flags.length; i++) b[k + plain + 2 + i] = s[flags[i]] ? 1 : 0; count++;
  };
  const value = (i, f) => blocks[i / BLOCK | 0][i % BLOCK * fields.length + f];
  // The last sample at or before time x
  const find = x => { let a = 0, b = count - 1; while (a < b) { const m = a + b + 1 >> 1; if (value(m, 0) <= x) a = m; else b = m - 1; } return a; };
  const at = (x, into = {}) => {
    if (!count) return into; const i = find(x), j = Math.min(count - 1, i + 1), gap = value(j, 0) - value(i, 0), k = gap > 0 ? Math.max(0, Math.min(1, (x - value(i, 0)) / gap)) : 0, cut = value(i, spots.leg) !== value(j, spots.leg), first = fields.length - flags.length;
    for (let f = 1; f < fields.length; f++) { const a = value(i, f); let d = value(j, f) - a; const name = fields[f]; if (f >= first) { into[name] = a > 0; continue; } if (ANGLES.has(name)) d = Math.atan2(Math.sin(d), Math.cos(d)); into[name] = cut || name === 'leg' ? a : a + d * k; }
    return into;
  };
  const pack = (rate, names) => { const out = [], o = {}, end = count ? value(count - 1, 0) : 0; for (let i = 0; i / rate <= end; i++) { at(i / rate, o); out.push(names.map(n => +(+o[n]).toFixed(3))); } return out; };
  News.on('start', () => { const s = globalThis.sendIt?.state; if (s) start(s); });
  const take = b => tick(b.s, b.dt, b.at, b.leg); News.on('tick', take);
  return { tick: take, at, pack, get now() { return now(); }, get count() { return count; }, get length() { return count ? value(count - 1, 0) : 0; }, get fields() { return fields; } };
})();
