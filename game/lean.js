// Weight shift. Tilting the phone leans the pilot; without tilt the pilot leans into turns alone.
globalThis.Lean = (() => {
  const FULL = 22 * Math.PI / 180, DEAD = 1.5 * Math.PI / 180, AUTO = 0.7;
  const touch = matchMedia('(pointer:coarse)').matches && 'DeviceOrientationEvent' in window;
  let perms = null, motion = '', status = '', busy = null, listening = false, heard = 0, roll = 0, pitch = 0, zero = null, shift = 0, wantTilt = true;
  // Inside Claude the page's own permission comes first. Look it up now: an iPhone only shows its question during the tap
  // itself, and waiting for this answer would use the tap up.
  globalThis.claude?.use?.('permissions').then(async p => { perms = p; motion = await p?.state('motion') || ''; }).catch(() => {});

  addEventListener('blur', () => { zero = null; });
  addEventListener('orientationchange', () => { zero = null; });
  const hear = e => {
    if (e.beta == null || e.gamma == null) return;
    // Which way is down, measured along the screen's own left-right line, however the phone is held
    const r = Math.PI / 180, a = (screen.orientation?.angle ?? window.orientation ?? 0) * r;
    const ux = -Math.cos(e.beta * r) * Math.sin(e.gamma * r), uy = Math.sin(e.beta * r);
    roll = Math.asin(Math.max(-1, Math.min(1, uy * Math.sin(a) - ux * Math.cos(a)))); heard = performance.now();
    pitch = Math.atan2(ux * Math.sin(a) + uy * Math.cos(a), Math.cos(e.beta * r) * Math.cos(e.gamma * r));   // 0 lying flat, 90 degrees standing up facing you
    if (zero === null) zero = roll;                                  // however you hold it at the start counts as level
  };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // status: '' not asked yet, 'on', 'app' (this app or page never passes tilt on), 'refused', or 'silent' (allowed, but nothing arrives)
  const start = async () => {
    if (motion === 'unavailable') return 'app';
    const late = perms && motion !== 'granted';   // the page's own question uses up the tap, so an iPhone may want another one
    if (late) { await perms.request(['motion']); motion = await perms.state('motion'); if (motion !== 'granted') return motion === 'unavailable' ? 'app' : 'refused'; }
    const Kind = [globalThis.DeviceOrientationEvent, globalThis.DeviceMotionEvent].find(K => K?.requestPermission);
    if (Kind) {
      let answer; try { answer = await Kind.requestPermission(); } catch (err) { console.warn('Tilt unavailable', err); return window.top !== window && !late ? 'app' : ''; }
      if (answer === 'denied') return 'refused';
    }
    if (!listening) { listening = true; addEventListener('deviceorientation', hear); }
    for (let i = 0; i < 20 && !heard; i++) await wait(50);
    return heard ? 'on' : 'silent';
  };
  // Call straight from a tap, with nothing awaited before it. Never throws; without tilt the pilot leans alone.
  const ask = async () => {
    if (!touch || !wantTilt || (status && status !== 'silent')) return;
    if (status === 'silent' && heard) { status = 'on'; return; }
    busy ||= start().then(x => { status = x; }, err => { console.warn('Tilt unavailable', err); }).finally(() => { busy = null; });
    await Promise.race([busy, wait(20000)]);
  };
  const NOTES = {
    on: 'Tilt your phone to lean the pilot.',
    app: 'Tilt doesn\'t work inside this app, so the pilot leans into turns alone. To tilt, play in your phone\'s web browser.',
    refused: 'Tilt isn\'t allowed, so the pilot leans into turns alone. To change that, close this page, open it again and choose Allow.',
    silent: 'No tilt is coming from this phone, so the pilot leans into turns alone.'
  };
  const tilting = (within = 1000) => wantTilt && listening && heard > 0 && performance.now() - heard < within;
  const read = (left, right, dt) => {
    let to = (right - left) * AUTO;
    if (tilting()) { const d = roll - (zero ?? roll), m = Math.max(0, Math.abs(d) - DEAD) / (FULL - DEAD); to = Math.sign(d) * Math.min(1, m); }
    return shift += (to - shift) * (1 - Math.exp(-(tilting() ? 14 : 5) * dt));
  };
  const now = () => status === 'silent' && heard ? 'on' : motion === 'unavailable' ? 'app' : status;
  // Whether asking now would bring up a question the player has to answer
  const asks = () => touch && wantTilt && !status && motion !== 'unavailable' && (perms && motion !== 'granted' || [globalThis.DeviceOrientationEvent, globalThis.DeviceMotionEvent].some(K => K?.requestPermission));
  return { touch, ask, get asks() { return asks(); }, read, tilting, level() { zero = null; }, get angles() { return { roll: roll * 180 / Math.PI, pitch: pitch * 180 / Math.PI }; }, get status() { return now(); }, get note() { return wantTilt && NOTES[now()] || ''; }, get tilt() { return wantTilt; }, set tilt(v) { wantTilt = v; if (v && status === 'refused') status = ''; } };
})();
