// The game's coaching and crash tips are written for thumbs on toggles. Here they are put into words for tilt or for keys.
// Whole lines first, then phrases. `node wording.js` in game-tests lists any line that still talks about the wrong controls.
globalThis.Wording = (() => {
  const TILT = { lines: {
    'Big ears NOW! Hold the button': 'Big ears NOW! Hold both thumbs on the screen', 'Tips folded! Keep holding': 'Tips folded! Keep both thumbs down', 'Open up! Let go of the button': 'Open up! Lift your thumbs',
    'Here comes the wing. Hands off for now': 'Get comfortable. This is level',
    'Slide one thumb down to turn that way': 'Tilt left or right to turn',
    'New: speed bar. Tap it to go faster, but don\'t pull': 'New: speed bar. Tilt forward to go faster',
    'Speed bar off!': 'Speed bar off! Back to level',
    'Finally! Next time, pull both and slowly let up': 'Finally! Next time, tilt back, then slowly level',
    'Hands up! Let the wing rise': 'Phone level! Let the wing rise',
    'Both toggles all the way down is a parking brake. Hands up sooner.': 'All the way back is a parking brake. Level out sooner.',
    'It got through. Don\'t hold both toggles. Pull, count to one, let go.': 'It got through. Don\'t stay tilted back. Tilt, count to one, level out.',
    'You held both toggles too long and it stopped flying. Hands up sooner.': 'You tilted back too long and it stopped flying. Level out sooner.',
    'Slowly let up...': 'Slowly back to level...', 'Let go! Dive!': 'Back to level! Dive!', 'Up you go! Ease up': 'Up you go! Level out',
    'Poof! Pull both, then let go sooner': 'Poof! Tilt back, then level sooner',
    'It gave no notice. You held both toggles too long. Hands up sooner.': 'It gave no notice. You tilted back too long. Level out sooner.',
    'A wing needs airflow. Holding both toggles down takes it away. Hands up sooner.': 'A wing needs airflow. Tilting back for long takes it away. Level out sooner.',
    'Both toggles held too long. Pull, count to one, let go.': 'Tilted back too long. Tilt back, count to one, level out.'
  }, phrases: [
    [/slide both thumbs down|pull both(?: toggles)?(?: down)?(?: together)?/gi, 'tilt back'],
    [/pull right a little/gi, 'tilt right a little'], [/let go fast/gi, 'level out fast'], [/let both up/gi, 'back to level'], [/put your hands up/gi, 'level out'], [/hands off near/gi, 'stay level near'], [/hands (up|off)(?! the)/gi, 'level out'],
    [/letting go/gi, 'leveling out'], [/don't let go/gi, 'hold it there'], [/small pulls/gi, 'small tilts'], [/keep your hands even/gi, 'stay level'], [/hold them/gi, 'hold it']
  ] };
  const KEYS = { lines: {
    'Big ears NOW! Hold the button': 'Big ears NOW! Hold E', 'Tips folded! Keep holding': 'Tips folded! Keep holding E', 'Open up! Let go of the button': 'Open up! Let go of E',
    'Slide one thumb down to turn that way': 'Hold A or D to turn',
    'New: speed bar. Tap it to go faster, but don\'t pull': 'New: speed bar. Hold W to go faster, but don\'t brake',
    'Speed bar off!': 'Speed bar off! Let go of W',
    'Finally! Next time, pull both and slowly let up': 'Finally! Next time, hold S, then let go',
    'NOW! Slide both thumbs down': 'NOW! Hold S', 'NOW! Pull both toggles': 'NOW! Hold S', 'NOW! Pull both': 'NOW! Hold S', 'Wing folded! Never pull on speed bar': 'Wing folded! No S on speed bar',
    'Both toggles all the way down is a parking brake. Hands up sooner.': 'S all the way down is a parking brake. Let go sooner.',
    'It got through. Don\'t hold both toggles. Pull, count to one, let go.': 'It got through. Don\'t lean on S. Press, count to one, let go.',
    'You held both toggles too long and it stopped flying. Hands up sooner.': 'You held S too long and it stopped flying. Let go sooner.',
    'Slowly let up...': 'Now let go of S...', 'Up you go! Ease up': 'Up you go! Let go of S',
    'It gave no notice. You held both toggles too long. Hands up sooner.': 'It gave no notice. You held S too long. Let go sooner.',
    'A wing needs airflow. Holding both toggles down takes it away. Hands up sooner.': 'A wing needs airflow. Holding S takes it away. Let go sooner.',
    'Both toggles held too long. Pull, count to one, let go.': 'You held S too long. Press it, count to one, let go.'
  }, phrases: [
    [/slide both thumbs down|pull both(?: toggles)?(?: down)?(?: together)?/gi, 'press S'],
    [/pull right a little/gi, 'tap D a little'], [/let both up/gi, 'let go of S'], [/put your hands up/gi, 'let go'], [/hands up(?! the)/gi, 'let go'], [/hold them/gi, 'hold it']
  ] };
  const put = (text, { lines, phrases }) => lines[text] || phrases.reduce((t, [from, to]) => t.replace(from, m => /^[A-Z]/.test(m) ? to[0].toUpperCase() + to.slice(1) : to), text);
  // Building a level can hold up the phone's readings for a few seconds, so `words` is more patient than `on`
  const mode = () => TiltOnly.words ? 'tilt' : Keyboard.on ? 'keys' : 'thumbs';
  return { of: (text, how = mode()) => !text || how === 'thumbs' ? text : put(text, how === 'tilt' ? TILT : KEYS), get mode() { return mode(); } };
})();
