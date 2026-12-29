// River slalom: run off a meadow, climb over the hill, drop into the river and follow it to the finish
addLevel('river', {
  name: 'River slalom', order: 1, blurb: 'Over the hill, into the river, feet in the water.', colors: COLORS.meadow, ending: 'Down the river', fly: 'Fly the river', pose: p => p.z < -640,
  // A bouncy river tune on the banjo
  music: { bpm: 126, chords: 'G G C G G Em D D G G C G Em C D G', lead: 'b4 - d5 - e5 d5 b4 - g4 - a4 b4 - - a4 - | g4 - e4 - d4 - e4 g4 - - - - - - - - | c5 - e5 - d5 c5 a4 - g4 - a4 c5 - - b4 - | a4 - f#4 - d4 - f#4 a4 - - - - - - - -' },
  dress: kit => { riverJudges(kit); riverUfo(kit); },
  course: ({ smooth }) => {
    const bend = z => smooth(-430, -700, z) * (45 * Math.sin((z + 700) * Math.PI / 170) + 35 * Math.sin((z + 700) * Math.PI / 550));
    const lean = z => 1 / Math.hypot(1, (bend(z + 2) - bend(z - 2)) / 4);
    // Height of the line at each z. The two stretches at 1.3 put your feet in the water.
    const line = [[60, 23], [-35, 24], [-100, 33], [-260, 58], [-330, 58], [-560, 9], [-690, 9], [-735, 1.3], [-810, 1.3], [-850, 9], [-1375, 9], [-1420, 1.3], [-1500, 1.3], [-1540, 9], [-2400, 9]];
    const lineY = z => { let i = 0; while (i < line.length - 2 && z < line[i + 1][0]) i++; const [z0, a] = line[i], [z1, b] = line[i + 1]; return a + (b - a) * smooth(0, 1, (z0 - z) / (z0 - z1)); };
    const hill = (x, z) => (22 + 24 * smooth(-90, -270, z)) * (1 - smooth(-320, -480, z)) + 26 * smooth(50, 260, Math.abs(x)) * (0.7 + 0.3 * Math.sin(z * 0.012 + x * 0.01));
    const valley = (x, z) => {
      const d = Math.abs(x - bend(z)) * lean(z), wide = 20 + 4 * Math.sin(z * 0.013);
      return -3 + 6 * smooth(wide - 5, wide + 9, d) + smooth(wide + 8, 210, d) * (62 + 26 * Math.sin(z * 0.007 + (x > bend(z) ? 2 : 0)) + 12 * Math.sin(x * 0.03 + z * 0.021)) + 60 * smooth(250, 900, d);
    };
    const height = (x, z) => { const t = smooth(-430, -500, z); return t <= 0 ? hill(x, z) : t >= 1 ? valley(x, z) : hill(x, z) * (1 - t) + valley(x, z) * t; };
    const fine = []; for (let z = 40; z > -2350; z -= 1) fine.push([bend(z), lineY(z), z]);
    const row = (z, n, side) => Array.from({ length: n }, (_, i) => ({ type: 'pylon', z: z - i * 46, side: (i % 2 ? 1 : -1) * side, h: 13 }));
    return {
      loop: false, bend, fine, height, water: true, start: { x: 0, z: 0, ground: true }, finish: -2010, landing: { from: 95 }, firstGem: -82, par: 260,
      gates: [{ type: 'hopCloud', name: 'cloud1', z: -300 }, { type: 'diveCloud', name: 'cloud2', z: -625 }, { type: 'bridge', name: 'bridge', z: -1110 }, { type: 'wire', name: 'wire', z: -1320 }, { type: 'bridge', name: 'bridge2', z: -1835, edge: 5.4 }, { type: 'wire', name: 'wire2', z: -1935, edge: -0.4 }],
      rings: [{ z: -200 }, { z: -410 }, { z: -480 }, { z: -680 }, { z: -1055 }, { z: -1270 }, { z: -1375, up: 1 }, { z: -1550, up: 1 }, { z: -1885 }, { z: -1980 }],
      wingRows: [{ z: -172, side: 0 }, { z: -370, side: 6.5 }, { z: -525, side: -8.5 }, { z: -665, side: 8.5 }, { z: -765, side: -6.5 }, { z: -1042, side: -5.5 }, { z: -1260, side: -5 }, { z: -1440, side: 4 }, { z: -1545, side: -6.5 }, { z: -1880, side: 4 }],
      obstacles: [
        ...(OBSTACLES.neighbor ? [{ type: 'neighbor', z: -692, who: 'nap' }, { type: 'neighbor', z: -1384, who: 'nap' }] : []),   // someone's quiet afternoon: hop over it
        // The meadow and the hill: an audience, some geese, and the first pilot coming the other way
        { type: 'deer', side: 14, z: -34, talks: false, dodge: false }, { type: 'deer', side: -15, z: -62, shades: true, talks: false, dodge: false }, { type: 'deer', side: 23, z: -80, talks: false, dodge: false }, { type: 'geese', z: -232, side: 7 }, { type: 'pilot', z: -462, side: 9.5, look: 0 },
        // First foot drag: alligators on both sides, a cow in the middle of her day off
        { type: 'gator', z: -756, side: 6 }, { type: 'gator', z: -806, side: 7 }, { type: 'cow', z: -838, side: 3 },
        ...row(-885, 2, 5.5), { type: 'deer', z: -977, side: -7, perch: 7.4, size: 1.6, r: 3, h: 12, shades: true }, { type: 'gator', z: -1026, side: 6.5, leap: 9 },
        { type: 'rock', z: -1175, side: 7, r: 4.5, h: 9 }, { type: 'snag', z: -1228, side: -7.5 }, { type: 'sparrows', z: -1320, side: 0, line: -0.45 },
        // Second foot drag: a fisherman, and what he's really there for
        { type: 'boat', kind: 'fishing', z: -1424, side: -6.5, h: 3.2, r: 2.4 }, { type: 'gator', z: -1474, side: -7 }, { type: 'geese', z: -1530, side: -8 },
        { type: 'boat', z: -1588, side: 7.5 }, { type: 'pilot', z: -1664, side: -9, look: 1 }, { type: 'monster', z: -1702, side: 7.5 }, { type: 'gator', z: -1752, side: -6.5, leap: 9 }, { type: 'pilot', z: -1990, side: 15, look: 3, dodge: false },
        // Friends: two places another pilot might drop by
        { type: 'wingtip', z: -412, side: -1 }, { type: 'wingtip', z: -1962, side: -1 }
      ]
    };
  }
});
