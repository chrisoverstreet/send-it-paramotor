// The wings. To add one, add an entry. All wing names live here, so a sponsor's names can be swapped in later.
// speed: hands-up airspeed (m/s). glide: glide ratio. bank: how hard one full toggle rolls it (degrees it would hold).
// bar: extra speed on the speed bar, as a share of normal speed.
// dive: how much lift a held spiral sheds (more = faster drop).
// lean: extra roll from a full weight shift, in the same degrees.
// quick: how fast it swings. damp: how fast swinging dies out (1 = no overshoot).
// slack: seconds the lines can go loose before it collapses. spinBelow: share of normal speed below which
// one deep toggle collapses that side.
// reach: thumb travel for a full toggle pull, as a share of the pad.
// refill: seconds a collapsed wing takes to reopen.
// hop: brief lift from pulling both toggles. drop: the dive when both are let up fast.
// slow: extra lift from both toggles, which lets it fly slower. stallAt: how deep both toggles can be held forever. stallTime: seconds at a full pull before it stalls.
// cells: how many air cells across. colors: body, main color, second color, dark. panels: the sail's color layout on the right
// half, painted in order and mirrored. Each is [color number, corners...], a corner being [out from the middle, back from
// the front edge], both 0 to 1. lines: suspension line, brake line. lettering: the color number of the name.
// logo: the sponsor's own artwork, drawn instead of the lettered name: [picture, out from the middle, back from the front edge, height as a
// share of the sail], and `under` the same for the underside. fixed: its looks belong to the sponsor, so it can't be painted.
// opensAt: career points that open it (leave out for open from the start).
Object.assign(GEAR.wings, {
  pudding: {
    name: 'Pudding', level: 'Beginner', blurb: 'Big, slow and forgiving. It wants you to live.',
    speed: 10.5, glide: 7.5, bar: 0.4, bank: 46, lean: 7.5, dive: 0.58, quick: 1.9, damp: 0.22, slow: 1.4, hop: 4.2, drop: 0.8, stallAt: 0.6, stallTime: 2.8,
    reach: 1, slack: 1.1, spinBelow: 0.6, refill: 1.4,
    pitchDamp: 1.5, holdUp: 0.6, span: 10.5, chord: 2.9, cells: 40, lettering: 3, colors: ['#fdf6e4', '#d9482f', '#f29a2e', '#22304a'], lines: ['#4a5670', '#d9482f'],
    panels: [[2, [0.42, 0], [0.62, 0], [0.98, 1], [0.78, 1]], [1, [0.6, 0], [1, 0], [1, 1], [0.96, 1]], [3, [0.9, 0], [1, 0], [1, 1], [0.985, 1]], [1, [0, 0.7], [0.16, 1], [0, 1]]]
  },
  noodle: {
    name: 'Spicy Noodle', level: 'Advanced', blurb: 'Small, fast and twitchy. It has other plans.',
    speed: 15, glide: 6.4, bar: 0.45, bank: 50, lean: 10.5, dive: 0.5, quick: 2.7, damp: 0.2, slow: 1.5, hop: 3, drop: 0.7, stallAt: 0.5, stallTime: 2.4,
    reach: 1, slack: 0.55, spinBelow: 0.7, refill: 2.4,
    pitchDamp: 0.8, holdUp: 0.35, span: 8.6, chord: 1.9, cells: 60, lettering: 2, colors: ['#2ba6a6', '#ffcf3a', '#fdf6e4', '#1b2a44'], lines: ['#4a5670', '#f7a531'],
    panels: [[3, [0.5, 0], [1, 0], [1, 1], [0.2, 1]], [2, [0.44, 0], [0.5, 0], [0.2, 1], [0.12, 1]], [1, [0.62, 0], [0.72, 0], [0.5, 1], [0.36, 1]], [0, [0.78, 0], [0.84, 0], [0.7, 1], [0.6, 1]], [1, [0.93, 0], [1, 0], [1, 1], [0.88, 1]]]
  },
  weekend: {
    name: 'Long Weekend', level: 'Cruiser', blurb: 'Glides forever and hates to turn. Pack snacks.', opensAt: 5000,
    speed: 12.6, glide: 9.2, bar: 0.62, bank: 43, lean: 7, dive: 0.5, quick: 1.75, damp: 0.27, slow: 1.3, hop: 3.4, drop: 0.7, stallAt: 0.55, stallTime: 2.6,
    reach: 1, slack: 0.95, spinBelow: 0.52, refill: 1.9,
    pitchDamp: 1.4, holdUp: 0.5, span: 11.8, chord: 2.3, cells: 56, lettering: 0, colors: ['#fdf6e4', '#3f6f9f', '#8fc9d4', '#22304a'], lines: ['#4a5670', '#3f6f9f'],
    panels: [[1, [0, 0], [0.5, 0], [0.36, 1], [0, 1]], [2, [0.5, 0], [0.58, 0], [0.44, 1], [0.36, 1]], [2, [0.66, 0], [0.7, 0], [0.56, 1], [0.52, 1]], [1, [0.84, 0], [1, 0], [1, 1], [0.76, 1]], [2, [0.8, 0], [0.84, 0], [0.76, 1], [0.72, 1]]]
  },
  badidea: {
    name: 'Bad Idea', level: 'Expert', blurb: 'The smallest wing you can legally regret.', opensAt: 25000,
    speed: 16.2, glide: 5.7, bar: 0.4, bank: 55, lean: 12, dive: 0.6, quick: 3.3, damp: 0.17, slow: 1.6, hop: 3.2, drop: 0.8, stallAt: 0.45, stallTime: 2.2,
    reach: 1, slack: 0.42, spinBelow: 0.75, refill: 3,
    pitchDamp: 0.7, holdUp: 0.3, span: 7.5, chord: 1.75, cells: 48, lettering: 2, colors: ['#2b3350', '#e4572e', '#fdf6e4', '#22304a'], lines: ['#4a5670', '#e4572e'],
    panels: [[1, [0.3, 0], [0.52, 0], [0.4, 0.45], [0.5, 0.45], [0.26, 1], [0.32, 0.6], [0.22, 0.6]], [2, [0.56, 0], [0.62, 0], [0.5, 0.45], [0.6, 0.45], [0.36, 1], [0.42, 0.55], [0.44, 0.55]], [1, [0.72, 0], [1, 0], [1, 1], [0.62, 1]], [2, [0.72, 0], [0.76, 0], [0.66, 1], [0.62, 1]]]
  },
  darkside: {
    name: 'Darkside', level: 'Sport', blurb: 'Quick, honest and all black. By Darkside Para/motorworks.',
    speed: 13.4, glide: 7, bar: 0.45, bank: 48, lean: 9, dive: 0.54, quick: 2.3, damp: 0.21, slow: 1.45, hop: 3.6, drop: 0.75, stallAt: 0.55, stallTime: 2.6,
    reach: 1, slack: 0.8, spinBelow: 0.65, refill: 1.9,
    pitchDamp: 1.1, holdUp: 0.48, span: 9.6, chord: 2.3, cells: 52, lettering: 2, colors: ['#1c1d22', '#2a2c33', '#f4f3ee', '#101115'], lines: ['#2a2c33', '#f4f3ee'], panels: [],
    logo: [['word', 0, 0.55, 0.76]], fixed: true
  }
});
