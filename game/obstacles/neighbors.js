// Good neighbor spots: somebody's quiet afternoon, right under the route. Pull both toggles and hop over it for points and
// a wave. Fly straight over at the usual height and you get no points, just a furious landowner.
// { type: 'neighbor', z: -1560, who: 'nap' }   who: nap (floats by itself on water), house, horses, camp
// Put it where the route is less than about 14 m up, 60 m clear of gates and 45 m clear of anything solid.
{
  const HIGH = 2.8;   // meters above the line that count as polite
  const WHO = { nap: 'Nap in progress', house: 'Quiet house ahead', horses: 'Nervous horses ahead', camp: 'Campers sleeping in' };
  OBSTACLES.neighbor = {
    size: { h: 0, r: 0 }, far: 260, bake: false, dodge: false, PAY: 50, HIGH,
    build: (kit, o, at) => {
      const { T, course, WHITE, INK } = kit, C = Cast(kit), { ball, box, tube, cone, ring, model, person } = C, wet = course.wet(o.x, o.z), who = o.who ||= 'nap', WOOD = 0xa9744a, ROOF = o.roof || 0xd8584a; at.rotation.y = -o.heading;
      o.lineY = course.near(o.x, o.z).y; const pose = { house: [3.6, 0], horses: [4.4, 1], camp: [3.4, 2], nap: [2.6, 0] }[who], all = [];
      if (who === 'house') all.push([box(5.6, 3.2, 4.4), o.wall || WHITE, -1.6, 1.6, 0], ...[-1, 1].map(d => [box(4.1, 0.3, 5.4), ROOF, -1.6 + d * 1.65, 4.1, 0, 0, 0, -d * 0.6]), [new T.CylinderGeometry(1.9, 1.9, 4.3, 3, 1), o.wall || WHITE, -1.6, 3.7, 0, Math.PI / 2, 0, 0], [box(1, 2, 0.1), 0x4f8f86, -1.6, 1, 2.25], ...[-3.4, 0.2].map(x => [box(1, 0.9, 0.1), 0x8fd0de, x, 1.9, 2.25]), [box(0.7, 1.6, 0.7), WOOD, -3, 5, -0.8]);
      if (who === 'horses') for (const [x, z, a, c] of [[-2.6, 0, 0.5, 0x9a5f3f], [0.4, -2.6, -0.6, 0xe0b070]]) {
        const cs = Math.cos(a), sn = Math.sin(a), part = (geo, color, px, py, pz, rx = 0) => [geo, color, x + px * cs + pz * sn, py, z - px * sn + pz * cs, rx, a, 0];
        all.push(part(ball(0.8, 0.8, 0.85, 1.5), c, 0, 2, 0), part(tube(0.32, 0.5, 1.5), c, 0, 2.9, 1.2, 0.6), part(ball(0.4, 0.75, 0.8, 1.5), c, 0, 3.6, 1.8, 0.4), part(ball(0.32, 0.5, 1.9, 0.8), 0x4b3a3a, 0, 3.2, 0.9, 0.6), part(cone(0.22, 1.4), 0x4b3a3a, 0, 1.9, -1.4, 0.4), ...[-0.4, 0.4].flatMap(px => [-0.8, 0.8].map(pz => part(tube(0.16, 0.13, 1.6, 5), c, px, 0.8, pz))));
      }
      if (who === 'camp') all.push([new T.ConeGeometry(2.6, 3, 4, 1), ROOF, -1.4, 1.5, 0, 0, 0.785, 0], [box(0.9, 1.6, 0.1), INK, -1.4, 0.8, 1.15, -0.5, 0, 0], ...[0, 1, 2].map(i => [tube(0.13, 0.13, 1.5, 6), WOOD, 1.4, 0.25, 2.4, Math.PI / 2, i * 1.05, 0]), [cone(0.4, 1, 6), 0xf59a3a, 1.4, 0.8, 2.4]);
      if (who === 'nap') all.push(...(wet ? [[box(4.4, 0.5, 3.6), WOOD, 0, 0.3, 0], ...[-1.7, 1.7].map(z => [tube(0.45, 0.45, 4.6, 9), 0x4f8f86, 0, 0.05, z, 0, 0, Math.PI / 2])] : [[box(2.6, 0.12, 3.4), 0x4f9fb0, -0.8, 0.12, 0]]), [tube(0.08, 0.08, 4, 6), WHITE, -1.5, 2.4, -0.8], [new T.ConeGeometry(2, 0.9, 8, 1), ROOF, -1.5, 4.4, -0.8], [ball(0.2), WHITE, -1.5, 4.95, -0.8], [ball(0.55, 1, 0.55, 2.2), 0xf2b632, -0.8, wet ? 0.85 : 0.45, 0.2], [ball(0.34), 0xe0a878, -0.8, wet ? 1 : 0.6, 1.5], [box(0.7, 0.6, 0.5), 0x3f8fb0, 0.8, wet ? 0.85 : 0.35, -1]);
      model(at, all); at.scale.setScalar(1.35);
      // The landowner: arms down until they've had enough
      const cs = Math.cos(o.heading), sn = Math.sin(o.heading), low = wet ? 0 : (kit.height(o.x + 1.35 * (pose[0] * cs - pose[1] * sn), o.z + 1.35 * (pose[0] * sn + pose[1] * cs)) - o.base) / 1.35;   // feet on the slope
      const f = o.boss = model(at, [...person({ shirt: 0xc8503f, legs: 0x4a5f86, hat: 0xd9b45a, hands: [[-0.6, 1.5, 0.2], [0.6, 1.35, 0.3]] }), [tube(0.05, 0.05, 2.4, 5), WOOD, 0.62, 1.4, 0.35], ...[-0.16, 0, 0.16].map(x => [cone(0.05, 0.5, 4), 0x7d8890, 0.62 + x, 2.75, 0.35])], pose[0], (wet ? 0.55 : low) + 0.36, pose[1]); f.scale.setScalar(1.35); o.floor = f.position.y;
    },
    touches: (o, me) => !o.met && Math.abs((me.x - o.x) * Math.sin(o.heading) - (me.z - o.z) * Math.cos(o.heading)) < 1.5 && Math.hypot(me.x - o.x, me.z - o.z) < 16,
    bump: (o, { s, me, say, add, tell }) => {
      o.met = s.time; if (s.fire || s.out) return; o.nice = me.y - o.lineY > HIGH; const at = () => ({ x: o.x, y: o.base + 6.5, z: o.z }), pay = OBSTACLES.neighbor.PAY;
      if (o.nice) { add(pay); say(`Good neighbor! +${pay}`, 1.6); Comic.bubble(Jokes.line('neighbor nice'), at, 2.4); } else { Comic.bubble(Jokes.line('neighbor mad ' + o.who), at, 2.8); say(Jokes.line('neighbor buzzed', 'No points for buzzing people'), 1.8); }
      tell('neighbor', { nice: o.nice, points: o.nice ? pay : 0 });
    },
    move: (o, t) => {
      if (t < 0.05 || t < (o.met || 0)) o.met = o.nice = undefined; if (!o.boss) return; const k = o.met === undefined ? -1 : t - o.met, mad = k >= 0 && !o.nice;
      o.boss.position.y = o.floor + (mad ? Math.abs(Math.sin(k * 9)) * 0.7 : k >= 0 ? Math.abs(Math.sin(k * 5)) * 0.2 : 0); o.boss.rotation.z = mad ? Math.sin(k * 18) * 0.25 : k >= 0 ? Math.sin(k * 6) * 0.15 : 0;
      const d = Cast.ahead(o); if (o.met === undefined && d > 38 && d < 95 && !(o.asked <= t && t - o.asked < 20) && !Cast.player()?.out && globalThis.sendIt.quip(`${WHO[o.who]}. Pull both, go high!`, 2.2)) o.asked = t;
    }
  };
  Jokes.lines('neighbor nice', ['Now THAT\'S manners', 'Thank you! Come again! Higher!', 'What a lovely, distant noise', 'You\'re welcome at the barbecue', 'See? They CAN be nice', 'I\'ll bake you something', 'Best one all week', 'Still asleep. Perfect.', 'Tell your friends to do that!']);
  Jokes.lines('neighbor buzzed', ['No points for buzzing people', 'Someone\'s writing a letter', 'You\'re off the barbecue list', 'Go high next time. Go high.', 'That\'ll be on the town page', 'Good pilots go over. Way over.']);
  Jokes.lines('neighbor mad nap', ['I JUST fell asleep!', 'My ice cream! My EARS!', 'I came here for QUIET!', 'Forty minutes! FORTY!', 'My hat was RIGHT here!', 'I burn easily AND I\'m awake!']);
  Jokes.lines('neighbor mad house', ['The baby was ASLEEP!', 'My soufflé!', 'I know your mother!', 'The pictures fell off the WALL!', 'I\'m calling somebody! I don\'t know who!', 'That was my GOOD chimney!']);
  Jokes.lines('neighbor mad horses', ['You scared Princess!', 'They\'ll be weird for a WEEK!', 'He was finally calm!', 'Do YOU want to catch them?', 'That horse has anxiety!', 'Horses remember faces, pal!']);
  Jokes.lines('neighbor mad camp', ['It\'s six in the MORNING!', 'We hiked nine miles for this quiet!', 'My marshmallow!', 'The brochure said PEACEFUL!', 'You woke the bear!', 'I\'m reviewing this place!']);
}
