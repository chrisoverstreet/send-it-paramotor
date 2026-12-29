// The flight model: a point mass with lift, drag and thrust, a roll spring for the wing,
// and a pilot who swings underneath. No drawing code, so it can be tested on its own.
globalThis.Flight = (() => {
  const G = 9.81, RAD = Math.PI / 180, FEET = 0.95, BAR_BRAKE = 0.25, LONG_RUN = 95, PULL = 0.35, EASE = 1.5, SHAKE = 0.6, LIFTOFF = 6.7;   // LIFTOFF is 15 mph
  const HOP = 8, DIP = 4.2;   // how far a hop over something and a dive under something take you off the line
  const LINES = 7, PIVOT = 3.4;   // line length, and how far above the pilot the whole rig swings from
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const toward = (x, t, step) => x + clamp(t - x, -step, step);

  // A heavier motor loads the wing: faster, and slower to respond. The same pair always gives back the same object.
  const pairs = new Map(), tuned = (w, { heft = 0 }) => { if (!heft) return w; const all = pairs.get(w) || pairs.set(w, {}).get(w); return all[heft] ||= { ...w, speed: w.speed * (1 + 0.06 * heft), quick: w.quick * (1 - 0.07 * heft) }; };

  function create(wing, motor, at = {}) {
    wing = tuned(wing, motor);
    return {
      wing, motor,
      x: at.x || 0, y: at.y ?? 60, z: at.z || 0, heading: at.heading || 0,
      speed: wing.speed, climbAngle: -1 / wing.glide,
      bank: 0, bankRate: 0, swing: 0, swingRate: 0, pitch: 0, pitchRate: 0,
      left: 0, right: 0, shift: 0, throttle: 0.35, stallClock: 0, stalled: false, shudder: 0,
      accel: 0, surge: 0, ground: false, crashed: false, event: null, sink: 0,
      foldL: 0, foldR: 0, spiral: 0, spiralClock: 0, slide: 0, boost: 0, trend: 0, loose: 0, air: 10, load: 1, slackClock: 0, spinClock: 0, settled: 0, armed: 0, pop: 0, bar: 0, barClock: 0, perch: 0, dip: 0, up: true, rise: 1, riseRate: 0, push: 0, fresh: 0, run: 0, primed: false, spent: false, peak: 0, ease: 0, hover: 0, over: 0, path: 0, skim: false, flare: 0, ears: 0, time: 0
    };
  }

  // input: {left, right, throttle}, each 0..1, and shift, the pilot's lean, -1 (left) to 1.
  // input.guide: {y, heading, off} from the course. It holds the pilot near the line: nothing much close in,
  // then a pull that grows until it beats any steering.
  // input.guide.assist: 'hop' or 'dive' close to something to hop or dive, which makes that move bigger and more forgiving.
  // input.bar: speed bar pushed. Faster, but any real brake on it folds the wing.
  // land(x, z) gives the ground or water height, and wet(x, z) says whether that's water.
  function step(s, input, dt, land, wet = () => false) {
    if (s.crashed) return s;
    const w = s.wing;
    s.event = null; s.time += dt;
    // Big ears: the wingtips are folded in for as long as they're held. Never near something to hop or dive, so they can't stand in for either.
    const tuck = !!input.ears && !s.ground && !s.stalled && !!input.guide && !input.guide.final && !input.guide.landing && !input.guide.assist && s.foldL + s.foldR < 0.1 && Math.abs(s.bank) < 1.2;
    s.ears = toward(s.ears, tuck ? 1 : 0, 2.6 * dt); const grip = 1 - 0.5 * s.ears;   // half the brake travel is gone with the tips folded
    s.left = toward(s.left, input.left * grip, 6 * dt);
    s.right = toward(s.right, input.right * grip, 6 * dt);
    s.throttle = toward(s.throttle, s.up ? input.throttle : 0, (s.ground ? 0.8 : 2.5) * dt);   // power comes in smoothly on the run
    s.shift = clamp(input.shift || 0, -1, 1);
    const both = (s.left + s.right) / 2, held = Math.min(s.left, s.right), diff = s.right - s.left;
    s.bar = toward(s.bar, input.bar && !s.ground ? 1 : 0, (input.bar ? 1.6 : 3) * dt);
    const trim = w.speed * (1 + w.bar * s.bar), assist = input.guide && input.guide.assist;

    // Holding both toggles for too long stalls the wing: the deeper, the sooner. It shudders first, then falls back and
    // drops until both hands come up. Coming in to land is the one place to hold them. stallClock counts seconds at full pull.
    const final = !s.ground && !!input.guide?.final;   // gliding in to land, motor off
    if (!s.ground && !final && !input.guide?.landing && held > w.stallAt) s.stallClock += dt * (0.4 + 0.6 * (held - w.stallAt) / (1 - w.stallAt));
    else if (!s.stalled) s.stallClock = Math.max(0, s.stallClock - 2 * dt);
    const shaking = s.shudder; s.shudder = s.stalled ? 1 : clamp((s.stallClock / w.stallTime - SHAKE) / (1 - SHAKE), 0, 1); if (s.shudder && !shaking) s.event = 'shudder';
    if (!s.stalled && s.stallClock > w.stallTime) { s.stalled = true; s.event = 'stall'; }
    if (s.stalled && both < 0.35) { s.stalled = false; s.stallClock = 0; s.pitchRate -= 1.2; s.event = 'recovered'; }

    // Course hold
    const g = !s.ground && input.guide; let steer = 0, slide = 0, raise = 0;
    s.air = s.ground ? 0 : s.air + dt;
    if (g) {
      const d = Math.abs(g.off), far = clamp((d - 9) / 26, 0, 1), below = g.y - s.y;
      const err = wrap(g.heading - clamp(g.off * 0.035, -1.2, 1.2) - s.heading);
      s.fresh = Math.max(0, s.fresh - dt); const straight = Math.min(1, s.fresh / 2);   // a clean takeoff goes straight up the line
      steer = clamp((0.22 + 0.7 * s.ears + 1.7 * far) * err, -1.7, 1.7) * (1 - 0.6 * s.spiral * (1 - far));
      slide = -Math.sign(g.off) * Math.min(11, Math.max(0, d - 11) * 0.45) - clamp(g.off, -3, 3) * 0.8 * straight;
      // Match the line's own climb or descent, judged over a few seconds so hops and dives still happen
      const match = clamp((g.slope || 0) * s.speed - s.trend, -6, 6) * (1 - s.spiral);
      if (!g.landing) raise = match * clamp(s.air / 10, 0, 1) + (below > 0 ? Math.min(24, Math.max(0, below - 0.5) * 0.3 + Math.max(0, below - 18) * 0.7) : -Math.min(7, Math.max(0, -below - 0.5) * 0.3)) * clamp(s.air / 10, 0, 1) * (below > 0 ? 1 - 0.7 * s.spiral : 1);
    }
    // Ordinary flying is locked to the line's height. A hop, dive, spiral, roll, stall or collapse breaks the lock
    // for a moment, and it takes hold again once things calm down.
    const upset = Math.min(1, Math.max(Math.abs(s.pop) * 5 - 0.25, s.spiral * 3, (Math.abs(s.bank) - 1.15) * 4, (s.foldL + s.foldR) * 2, s.stalled ? 1 : 0, 0));
    s.loose = Math.max(upset, s.loose - dt / 1.6);
    const locked = g && !g.landing ? (1 - Math.min(1, s.loose * 1.5)) * clamp(s.air / 10, 0, 1) : 0;
    if (locked) {
      const flat = s.speed * Math.cos(s.climbAngle), hard = (g.slope || 0) * flat * Math.cos(wrap(g.heading - s.heading)) + clamp((g.y - s.y) * 1.4, -4, 5) - s.speed * Math.sin(s.climbAngle);
      raise += (hard - raise) * locked;
    }
    // In front of something to hop, even a quick tug carries you up and keeps you there for a couple of seconds
    s.perch = assist !== 'hop' || s.stalled ? 0 : s.pop > 0.12 ? 2.2 : Math.max(0, s.perch - dt);
    if (s.perch) { s.loose = 1; raise = Math.max(raise, clamp((g.y + HOP - s.y) * 1.6, -7, 6.5) - s.speed * Math.sin(s.climbAngle)); }
    // In front of something to dive under, letting go swoops you down to a set depth and holds it until you're through
    s.dip = assist !== 'dive' || s.stalled ? 0 : s.pop < -0.12 ? 1.9 : Math.max(0, s.dip - dt);
    if (s.dip) { s.loose = 1; raise = clamp((g.y - DIP - s.y) * 1.3, -4.5, 4) - s.speed * Math.sin(s.climbAngle); }
    // Anywhere else on the course: a hop gets a real lift while the pull is fresh, and a dive stays a swoop, not a plunge
    if (g && !g.landing && !s.stalled && !s.perch && !s.dip && Math.abs(s.bank) < 0.9) {
      const climb = s.speed * Math.sin(s.climbAngle);
      if (s.pop > 0.12 && assist !== 'dive') raise = Math.max(raise, clamp((g.y + 6 - s.y) * 1.6, -7, 5.5) - climb);
      else if (s.loose > 0.3 && s.spiral < 0.1 && s.foldL + s.foldR < 0.1) raise = Math.max(raise, clamp((g.y - 5 - s.y) * 1.3, -4.5, 4) - climb);
    }
    // Big ears sink to where the course says (the gold rings' path over a drop, a little under the route anywhere else), at a steep but steady slope
    const sinking = s.ears > 0.25 && g && !g.landing && !s.stalled;
    if (sinking) { const to = g.ears || { y: g.y - 2.5, slope: g.slope || 0 }; s.loose = 1; raise = clamp((to.y - s.y) * 1.4 + to.slope * s.speed, -1.05 * s.speed, 3) - s.speed * Math.sin(s.climbAngle); }
    // Air cushion: a dive bottoms out just above the ground. Spirals, stalls and landings get no such help.
    if (g && !g.landing && !s.stalled && s.spiral < 0.1 && Math.abs(s.bank) < 0.9) {
      const gap = s.y - FEET - land(s.x, s.z), stop = wet(s.x, s.z) ? 0.5 : 3.2;   // over water, low enough to get your feet wet
      if (gap < stop + 1.8) raise = Math.max(raise, (stop - gap) * 2.5 - s.speed * Math.sin(s.climbAngle) * clamp((stop + 1.8 - gap) / 2, 0, 1));
      if (gap < stop + 1.8) s.boost += (raise - s.boost) * Math.min(1, 10 * dt);
    }
    // The landing. Hands up it comes down steadily. Pulling both flares it: the sink melts away the closer the ground gets,
    // for two or three seconds, and then the wing has nothing left. Letting go again just drops you.
    if (final && !s.stalled && s.foldL + s.foldR < 0.5) {
      const gap = s.y - FEET - land(s.x, s.z), pulled = held > PULL; if (pulled) { s.flare += dt; s.speed = toward(s.speed, 6, 5.5 * dt); }
      raise = (s.flare && !pulled ? -3.3 : s.flare > 2.5 ? -Math.min(3.3, 0.8 + (s.flare - 2.5) * 3) : s.flare ? -clamp(gap * 0.9, 0.5, 1.7) : gap > 5 ? -1.7 : -2.6) - s.speed * Math.sin(s.climbAngle); s.boost += (raise - s.boost) * Math.min(1, 12 * dt);
    }
    if (s.stalled) raise = -6.5 - s.speed * Math.sin(s.climbAngle);   // nothing holds up a stalled wing
    s.slide += (slide - s.slide) * Math.min(1, 3 * dt); s.boost += (raise - s.boost) * Math.min(1, (s.perch || s.dip || sinking ? 6 : 2.5 + 14 * locked) * dt);
    if (s.ground) s.slide = s.boost = s.trend = 0;
    else s.trend += (s.speed * Math.sin(s.climbAngle) - s.trend) * dt / 2.5;

    // Roll: the pilot is a pendulum under the wing. Each toggle pull adds energy, so pulls timed
    // with the swing build it up, and enough of it carries you over the top.
    const wobble = s.stalled ? Math.sin(s.time * 7) * 0.25 : 0;
    const airflow = clamp(s.speed / trim, 0, 1.15), fold = s.foldR - s.foldL, shut = Math.max(s.foldL, s.foldR);
    const bite = Math.max(0, 1 - Math.abs(s.bankRate) / (w.quick * 2.6)) * (1 - 0.8 * shut);   // toggles do less in a fast roll or with a folded wing
    const push = s.ground ? 0 : ((diff * Math.sin(w.bank * RAD) + s.shift * Math.sin(w.lean * (1 + 1.2 * s.bar) * RAD)) * bite - s.throttle * s.motor.torque * RAD * (1 - Math.min(1, s.fresh / 2))) * airflow + wobble + fold * 0.6 + steer * 0.14;
    const q = w.quick, damp = w.damp * (s.ground ? 3 : 1 - 0.45 * Math.abs(diff) + 1.5 * shut);
    s.bankRate += (q * q * (push - Math.sin(s.bank)) - 2 * damp * q * s.bankRate) * dt;
    s.bankRate = clamp(s.bankRate, -9, 9);
    s.bank += s.bankRate * dt;
    if (Math.abs(s.bank) > Math.PI) { s.over += Math.sign(s.bank); s.bank -= Math.sign(s.bank) * 2 * Math.PI; }
    if (s.over && Math.abs(s.bank) < 0.6) { s.over = 0; s.event = 'barrel'; }

    // Collapse: slack lines, or one toggle buried when slow
    if (!s.ground) {
      s.load = Math.cos(s.bank) + s.bankRate * s.bankRate * LINES / G;
      s.slackClock = s.load < 0.12 ? s.slackClock + dt : Math.max(0, s.slackClock - 2 * dt);
      const deep = Math.max(s.left, s.right), buried = deep > 0.85 && held < 0.4 && s.speed < trim * w.spinBelow && s.spiral < 0.3;
      s.spinClock = buried ? s.spinClock + dt : Math.max(0, s.spinClock - 2 * dt);
      s.barClock = s.bar > 0.4 && deep > BAR_BRAKE ? s.barClock + dt : 0;
      const open = s.foldL + s.foldR < 0.15;
      if (open && !s.stalled) {
        if (s.slackClock > w.slack) collapse(s, s.bank > 0 ? 0.95 : 0.45, s.bank > 0 ? 0.45 : 0.95, 'slack');
        else if (s.barClock > 0.12) collapse(s, s.left >= s.right ? 0.95 : 0.6, s.right >= s.left ? 0.95 : 0.6, 'bar');
        else if (s.spinClock > 0.5) collapse(s, s.left > s.right ? 0.9 : 0, s.left > s.right ? 0 : 0.9, 'spin');
      }
      // Hands up reopens it. A gentle pump on the folded side is quicker. A buried toggle keeps it shut.
      const reopen = pull => (pull > 0.85 ? 0 : pull > 0.2 && pull < 0.7 ? 1.8 : 1) / w.refill * dt * (s.load < 0.12 ? 0.3 : 1);
      const was = s.foldL + s.foldR;
      s.foldL = Math.max(0, s.foldL - reopen(s.left)); s.foldR = Math.max(0, s.foldR - reopen(s.right));
      if (was > 0 && s.foldL + s.foldR === 0) s.event = 'reopened';
    } else s.foldL = s.foldR = s.slackClock = s.spinClock = 0;

    // Holding a turn winds up into a spiral: the wing sheds lift, speeds up and drops
    const winding = !s.ground && Math.abs(diff) > 0.6 && diff * s.bank > 0 && Math.abs(s.bank) > 0.25;
    s.spiralClock = clamp(s.spiralClock + (winding ? dt : -2.5 * dt), 0, 2.6);
    const wind = clamp((s.spiralClock - 0.9) / 1.7, 0, 1) * (g && !g.landing ? clamp(1 - (g.y - s.y - 12) / 22, 0, 1) : 1); s.spiral = wind * wind * (3 - 2 * wind);

    // Lift and drag, per unit mass
    const V = Math.max(s.speed, 0.1), lift0 = G / (trim * trim);
    const thrust = s.throttle * G * (1 / w.glide + s.motor.climb / trim);
    let lift = lift0 * V * V * (1 + w.slow * both);
    let drag = lift0 * V * V / w.glide * (1 + 1.2 * both + 1.5 * both * both);
    // Both toggles down: a hop that fades as the wing settles into flying slowly. Both up fast: the wing
    // surges ahead and dives until it settles again. Even a quick tug arms a dive.
    s.settled += (held - s.settled) * Math.min(1, dt / (held > s.settled ? (assist === 'hop' ? 2 : 1.2) : 0.9));
    s.armed += (held - s.armed) * Math.min(1, dt / (held > s.armed ? 0.3 : assist === 'dive' ? 1.5 : 1));
    const fall = held - s.armed; s.pop = s.ground ? 0 : fall < -0.2 ? fall * (assist === 'hop' ? 0.15 : 1) : Math.max(0, held - s.settled) * (assist === 'dive' ? 0.25 : 1);
    lift *= 1 + (s.pop > 0 ? w.hop * Math.min(s.pop, 0.4) : -w.drop * Math.min(0.75, -s.pop * 1.7));   // even a half pull gives a proper dive
    drag *= (1 + 0.5 * s.settled) * (1 + 0.25 * s.bar);
    if (s.stalled) { lift *= 0.3; drag *= 3; }
    const cb = Math.cos(s.bank);
    lift *= 1 + w.holdUp * (1 / Math.max(cb, 0.3) - 1) * clamp(cb / 0.3, 0, 1);
    lift *= 1 - w.dive * s.spiral; drag *= 1 + 0.4 * s.spiral;
    const folded = (s.foldL + s.foldR) / 2; lift *= 1 - 0.75 * folded; drag *= 1 + 1.5 * folded;
    lift *= 1 + clamp(w.pitchDamp * s.surge / G, -0.5, 0.5);

    // Speed change with toggle drag left out, so damping the porpoising doesn't dull a flare
    s.surge = thrust - lift0 * V * V / w.glide - G * Math.sin(s.climbAngle);

    if (s.ground) {
      s.climbAngle = 0;
      // The launch, as pilots do it. The wing starts laid out behind. Walking forward tightens the lines and swings it up
      // overhead; brakes would hold it down. Then comes full power and an upright run. Past LIFTOFF a pull on both toggles
      // floats you off your feet, and easing them up over about EASE seconds climbs you away. Drop them and you settle
      // back to a run, so you have to pull again. Without the pull you run a long way before it lifts by itself.
      if (!s.up) {
        s.accel = 0; s.speed = toward(s.speed, input.throttle > 0 ? 2.3 : 0, 2.2 * dt); s.run = 0;
        s.riseRate += (((held > 0.3 ? 0.45 : 1) - s.rise) * (s.speed > 0.8 ? 3.6 : 0) - 2.6 * s.riseRate) * dt; s.rise += s.riseRate * dt;
        if (s.rise > 0.95) { s.up = true; s.event = 'up'; }
      } else {
        s.riseRate += ((1 - s.rise) * 14 - 4 * s.riseRate) * dt; s.rise += s.riseRate * dt;   // a small surge past overhead, then steady
        const power = s.throttle > 0.3, legs = 1.2 + (s.throttle < 0.05 ? 3 : 0) + (power ? Math.max(0, V - 7.5) * 0.9 : 3 * both);   // legs only go so fast
        s.accel = thrust - (power ? lift0 * V * V / w.glide : drag) * 0.6 - legs;
        s.speed = Math.max(0, V + s.accel * dt);
        if (s.speed < 0.15 && s.accel < 0) s.speed = 0;
        s.heading += (diff * 0.7 + s.shift * 0.2) * clamp(s.speed / 4, 0, 1) * dt;
        s.run = power ? s.run + s.speed * dt : 0;
        const fast = power && canLaunch(s); let popped = false;
        if (held < 0.1) s.spent = false;   // after a dropped release, hands go all the way up before the next try
        if (!fast) s.primed = false;
        else if (held > PULL && !s.primed && !s.spent) { s.primed = true; s.peak = held; s.ease = 0; }
        if (s.primed) {
          s.peak = Math.max(s.peak, held); s.ease = held < s.peak * 0.92 ? s.ease + dt : 0;
          const quick = EASE * 0.5, dumped = held < s.peak * (0.7 - s.ease / quick);   // well ahead of even a quick release
          if (dumped || held < s.peak * 0.2) { s.primed = false; popped = !dumped && s.ease > quick; if (!popped) { s.event = 'dropped'; s.spent = held >= 0.1; } }
        }
        s.hover = s.primed || popped ? s.hover + ((1.2 + s.peak) - s.hover) * Math.min(1, 2.2 * dt) : Math.max(0, s.hover - 2.5 * dt);
        if (popped || s.run > (s.primed ? 2 : 1) * LONG_RUN) {
          s.ground = s.primed = false; s.how = popped ? 'pop' : 'run'; s.event = 'takeoff'; s.run = s.armed = s.settled = 0; s.push = 2; s.fresh = 7;
          s.air = popped ? 10 : 5; s.climbAngle = popped ? 0.1 : 0.05; if (popped) s.boost = 2;
        }
      }
    } else {
      s.push = Math.max(0, s.push - dt);
      s.accel = thrust - drag - G * Math.sin(s.climbAngle) + (s.push ? Math.max(0, trim * 0.97 - V) * 2 : 0);   // full power gets you up to speed after liftoff
      s.speed = clamp(V + (s.accel + (g ? clamp(-g.slope, 0, 0.4) * G * 0.7 : 0)) * dt, 2, 45);   // the line running downhill builds speed
      s.climbAngle = clamp(s.climbAngle + (lift * Math.cos(s.bank) - G * Math.cos(s.climbAngle)) / Math.max(V, 4) * dt, -1.45, g ? 0.45 : 1);   // on the course a hop never stands the wing on its tail
      s.heading += lift * Math.sin(s.bank) / (Math.max(V, 4) * Math.max(Math.cos(s.climbAngle), 0.3)) * (1 + 0.8 * s.spiral) * dt;
    }

    // Pilot swing: sideways when the wing rolls, fore and aft with thrust and braking
    const p = 2.6, pd = 0.28;
    s.swingRate += (-p * p * (s.swing + clamp(s.bankRate * 0.16, -0.45, 0.45)) - 2 * pd * p * s.swingRate) * dt;
    s.swing += s.swingRate * dt;
    s.pitchRate += (-p * p * (s.pitch - thrust * 0.045 + s.accel * 0.05) - 2 * pd * p * s.pitchRate) * dt;
    s.pitch += s.pitchRate * dt;

    s.heading += steer * dt;
    const flat = s.speed * Math.cos(s.climbAngle), up = s.speed * Math.sin(s.climbAngle) + s.boost;
    const oldX = s.x, oldZ = s.z;
    s.x += (Math.sin(s.heading) * flat + (g ? Math.cos(g.heading) * s.slide : 0)) * dt;
    s.z += (-Math.cos(s.heading) * flat + (g ? Math.sin(g.heading) * s.slide : 0)) * dt;
    s.sink = -up; s.path += (Math.atan2(up, Math.max(flat, 3)) - s.path) * Math.min(1, dt / 0.3); s.skim = false;
    if (s.ground) { s.y = land(s.x, s.z) + FEET + s.hover; return s; }
    const before = land(oldX, oldZ);
    s.y += up * dt;
    const floor = land(s.x, s.z) + FEET;
    if (s.y <= floor) {
      const hit = -up + (floor - FEET - before) / dt;   // closing speed with the slope
      s.y = floor; s.hit = hit; s.hitSpeed = s.speed;
      // Water: a level pilot skims it feet first. Anything else is a swim.
      if (wet(s.x, s.z)) {
        if (hit > 7 || Math.abs(s.bank) > 0.75 || (hit > 2.6 && (s.stalled || s.foldL + s.foldR > 0.5))) { s.crashed = true; s.why = 'splash'; s.event = 'crash'; } else { s.skim = true; s.climbAngle = Math.max(s.climbAngle, -0.03); s.boost = Math.max(s.boost, 0); }
        return s;
      }
      const why = s.foldL + s.foldR > 0.5 && hit > 2.6 ? 'collapse' : s.stalled && hit > 2.6 ? 'stall' : Math.abs(s.bank) > 0.6 ? 'bank' : hit > 4.2 ? 'hard' : s.speed > 13 ? 'fast' : null;
      if (why) { s.crashed = true; s.why = why; s.event = 'crash'; }
      else { s.ground = true; s.hover = 0; s.stallClock = 0; s.event = hit < 1.05 ? 'butter' : hit < 2.4 ? 'landed' : 'thump'; }
    }
    return s;
  }
  function collapse(s, left, right, how) { s.foldL = left; s.foldR = right; s.slackClock = s.spinClock = 0; s.how = how; s.event = 'collapse'; }
  // The motor runs itself: more power the further below the route, none when well above it or in a spiral
  const canLaunch = s => s.speed > LIFTOFF;
  const autoThrottle = (s, routeY, slope = 0) => {
    if (s.ground) return s.up ? 1 : 0.01;   // full power for the run, and just ticking over while the wing comes up
    const level = 1 / (1 + s.motor.climb * s.wing.glide / s.wing.speed);   // power that holds height
    return clamp(level + slope * s.speed / s.motor.climb * (1 - level) + (routeY - s.y) / 22 + s.sink * 0.05, 0, 1) * (1 - s.spiral) * (1 - s.ears * clamp(s.sink / 4, 0, 1));   // off while big ears are taking you down
  };
  // Where the pilot is: swung out to the side, and up and over in a roll
  const pilot = s => {
    const out = -PIVOT * Math.sin(s.bank);
    return { x: s.x + Math.cos(s.heading) * out, y: s.y + PIVOT * (1 - Math.cos(s.bank)), z: s.z + Math.sin(s.heading) * out };
  };
  // How far a point is from the fabric of the wing, which arcs over the pilot and leans with the bank
  const LIFT = 5.6, ARC = 1.02, wingRadius = w => w.span / 2 / ARC * 1.12;
  const wingGap = (s, p) => {
    const me = pilot(s), dx = p.x - me.x, dz = p.z - me.z, h = p.y - me.y, c = Math.cos(s.bank), n = Math.sin(s.bank), rad = wingRadius(s.wing);
    const right = dx * Math.cos(s.heading) + dz * Math.sin(s.heading), ahead = dx * Math.sin(s.heading) - dz * Math.cos(s.heading);
    const x = right * c - h * n, y = right * n + h * c - LIFT + rad, a = clamp(Math.atan2(x, y), -ARC, ARC);
    return Math.hypot(x - Math.sin(a) * rad, y - Math.cos(a) * rad, Math.max(0, Math.abs(ahead) - s.wing.chord / 2));
  };
  // Whether a point runs into the pilot, the wing or the lines between them
  const BODY = 1.7, FABRIC = 1.3;
  const touches = (s, p) => {
    const me = pilot(s), dx = p.x - me.x, dz = p.z - me.z, h = p.y - me.y; if (Math.hypot(dx, h - 0.3, dz) < BODY) return true;
    if (s.ground) return false; if (wingGap(s, p) < FABRIC) return true;
    const c = Math.cos(s.bank), n = Math.sin(s.bank), right = dx * Math.cos(s.heading) + dz * Math.sin(s.heading), ahead = dx * Math.sin(s.heading) - dz * Math.cos(s.heading), x = right * c - h * n, y = right * n + h * c, rad = wingRadius(s.wing);
    return y > 0 && Math.abs(ahead) < 1.3 && Math.abs(x) < y / (LIFT - rad + Math.cos(ARC) * rad) * Math.sin(ARC) * rad && Math.hypot(x, y - LIFT + rad) < rad;
  };
  return { create, step, pilot, touches, wingGap, wingRadius, LIFT, autoThrottle, FEET, BAR_BRAKE, EASE, PULL, canLaunch };
})();
