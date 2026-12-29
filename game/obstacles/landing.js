// The landing field after every finish line: a target, a windsock, the ground crew and one confused dog.
// Where it is comes from course.landing (see README.md). The dog has an opinion about every landing.
Jokes.lines('dog butter', ['Good human.', '10 out of 10. Would sniff.', 'Do it again! Again!']);
Jokes.lines('dog landed', ['Acceptable.', 'I have seen worse. Today.', 'You may pet me.']);
Jokes.lines('dog thump', ['I felt that.', 'My ball lands softer.', 'Knees are optional?']);
Jokes.lines('dog crash', ['...is that a digging breed?', 'I will bury this.', 'I saw nothing.']);
globalThis.landingField = kit => {
  const { T, group, course, mat, bake, show, surface, WHITE, MAIN, TRIM, INK } = kit, { ball, box, tube, cone, model, person } = Cast(kit), { landing } = course;
  // A spot on the field: meters past where the motor cuts, and meters to the right
  const spot = (along, side) => { const p = course.points.reduce((a, b) => Math.abs(b.s - landing.s - along) < Math.abs(a.s - landing.s - along) ? b : a), x = p.x + Math.cos(p.heading) * side, z = p.z + Math.sin(p.heading) * side, at = new T.Group(); at.position.set(x, surface(x, z), z); at.rotation.y = -p.heading; group.add(at); return at; };
  const target = spot(landing.target ?? 62, 0);
  [[11, WHITE], [7.6, MAIN], [4.2, WHITE]].forEach(([r, color], i) => { const o = new T.Mesh(new T.CircleGeometry(r, 36).rotateX(-Math.PI / 2), mat(color)); o.position.y = 0.06 + i * 0.03; o.receiveShadow = true; target.add(o); });
  const sock = spot(74, 13);
  model(sock, [[tube(0.09, 0.12, 6.5), WHITE, 0, 3.25, 0], ...[0, 1, 2, 3].map(i => [tube(0.52 - i * 0.09, 0.43 - i * 0.09, 0.9, 9), i % 2 ? WHITE : MAIN, 0.5 + i * 0.88, 6.2 - i * 0.07, 0, 0, 0, Math.PI / 2 - 0.08])]);
  const crew = spot(84, -11), chair = x => [[box(0.7, 0.08, 0.6), TRIM, x, 0.32, 0], [box(0.7, 0.75, 0.08), TRIM, x, 0.7, -0.32]]; crew.scale.setScalar(1.5);
  model(crew, [...chair(-0.8), ...chair(0.8), ...person({ shirt: 0x3a9bb0, hat: MAIN, hands: [[-0.5, 1.5, 0.2], [0.5, 1.5, 0.2]], x: -0.8, y: 0.35 }), ...person({ shirt: 0xe0637c, hat: 0x3f5f8f, face: 0x8a5a3c, x: 0.8, y: 0.35 }), [box(0.7, 0.45, 0.45), 0x3a9bb0, 1.9, 0.23, 0.1], [box(0.74, 0.12, 0.49), WHITE, 1.9, 0.5, 0.1]]);
  const dog = spot(88, 8), fur = 0xc98a4e, dark = 0x7a4a2c; dog.scale.setScalar(1.7);
  model(dog, [[ball(0.36, 0.9, 1.25, 0.9), fur, 0, 0.45, -0.08], [ball(0.22, 0.9, 1.2, 0.6), WHITE, 0, 0.45, 0.2], [ball(0.3), fur, 0, 1.08, 0.1], [ball(0.15, 1, 0.8, 1.4), WHITE, 0, 1, 0.38], [ball(0.065), INK, 0, 1.06, 0.58],
    [ball(0.13, 0.6, 1.7, 0.8), dark, -0.3, 1.05, 0.06, 0, 0, -0.35], [ball(0.13, 0.6, 1.2, 0.8), dark, 0.3, 1.32, 0.06, 0, 0, -0.7], ...[-0.11, 0.11].flatMap(x => [[ball(0.055), INK, x, 1.16, 0.36], [tube(0.08, 0.09, 0.5, 6), fur, x * 1.4, 0.24, 0.24], [ball(0.11, 1, 0.6, 1.4), WHITE, x * 1.4, 0.06, 0.3]]), [tube(0.27, 0.27, 0.07, 10), MAIN, 0, 0.82, 0.06], [cone(0.07, 0.5), dark, 0.3, 0.35, -0.4, 0.6, 0, -0.9]]);
  bake(target); for (const o of [target, sock, crew, dog]) show(o, -1e9, 460);
  landingField.dog = { x: dog.position.x, y: dog.position.y + 2.6, z: dog.position.z };
};
{
  const bark = how => { const at = landingField.dog, line = Jokes.line('dog ' + how); if (at && line && globalThis.Comic) Comic.bubble(line, at, 2.6); };
  News.on('landing', ({ how }) => bark(how));
}
