# Send It: how the code is split

Plain scripts, no build step. `index.html` loads them in order; everything adds itself to a list in `registry.js`.

## Who owns what

| Work | Files to create or change |
| --- | --- |
| A level | `levels/<name>.js`, one per level. Its colors go in the same file. |
| Obstacles, animals | `obstacles/<theme>.js`, one per theme. Shared by all levels: `cast.js`, `animals.js`, `traffic.js` |
| Wings, motors | `gear/wings.js`, `gear/motors.js`; how a wing is drawn: `wing.js` |
| Wing painting | `gear/paint.js`, `gear/paint.css`. Anything that draws a player's wing asks `Paint.look(wing)` for its colors and `panels` |
| Pilots | who they are, faces and lines: `player/avatars.js`; the 3D body and motor: `pilot.js` |
| Name, colors, points, unlocks | `player/player.js` (`Player`, `Progress`) |
| Sign-in, leaderboard | `account/*.js`. After adding or changing a level, wing or motor, run `node ../online/database/make-levels.js`, or its scores can't be posted |
| Friends, share links, link previews | `account/friends.js`, `account/friends.css`, `account/invite.js`; pictures and level names in `links/`, made by `node ../online/worker/make-previews.js`. **Run it after adding a level**, or its links show the plain picture |
| Sound and music | `sound.js`; a level's own tune goes in its level file |
| Jokes, crash lines, bubbles | `jokes.js`, `comic.js`, `tumble.js`; an obstacle's own lines go next to the obstacle |
| Menu, pause panel, results | `screens.js`, `style.css`. The home screen (`#start.home`) is only the title, the pilot, the Fly button, four small buttons and Sign in/out in the top corner (`#homeSign`, account/boards.js, which Chris asked for). Chris found it cluttered before, so put new things on a page. A small dot on a button (class `dot`) says something is waiting there |
| Rules, scoring, coaching | `game.js` |
| Flying | `flight.js` |
| Thumbs, double tap | `controls.js`; reading the phone's tilt: `lean.js` |
| Tilt only, keys, the words for each, and choosing between them | `tiltonly.js`, `keyboard.js`, `wording.js`, `modes.js` |
| Drawing kit, land, water, plants, camera | `look.js`, `world.js` |
| The pilot's selfies | `selfie.js`, `selfie.css` |
| The App Store invite on an iPhone's browser, above Fly on the home screen | `getapp.js`, `getapp.css`. `LIVE` in `getapp.js` turns it off. Check: `getapp.js` in game-tests |
| Opening shot, title card, speed lines, wingtip ribbons, diamond pops, confetti, crash jolt, specks in the air | `polish.js`, `polish.css` |
| A new player's very first flight | `first.js` |
| Course layout from a level's data | `course.js` |
| Big ears: the control, the calls, gold ring points | `ears.js`, `ears.css`; the drop's flying is in `flight.js`, its path and rings in `course.js` |
| Three small goals: the list, the menu card, the strip in flight | `goals.js`, `goals.css` |
| Logbook, patches, hidden ducks and surprises | `logbook.js`, `logbook.css`, `patches.js` (the pictures), `secrets.js` (what's hidden where) |
| Short and cross-country versions of every level, the length switch | `lengths.js`, `lengths.css` |
| Clips: the notes a flight takes, filming it again, the video file, the Clip half of the Share window | `flightlog.js`, `clips.js`, `mp4.js`, `clippanel.js`, `clips.css` |
| The daily flight, and its result to paste in a chat | `daily.js`, `dailycard.js`, `daily.css`; its board is in `account/` |
| Group flights: the live connection, the lobby, friends in the air, radio calls | `group/live.js`, `group/group.js`, `group/live.css`; the room itself is `../online/worker/rooms.js` |
| Racing a ghost: recording, the picker, the line in flight. Drawing any other pilot | `ghosts.js`, `ghosts.css`; drawing: `flyers.js` |

Shared by everyone: `index.html` (one script line per new file, in the middle group) and `registry.js`. Read them again right
before you change them, and change only your line. Bring your own stylesheet instead of growing `style.css`.
If you need a change in a file someone else owns, ask that thread.

## Lists

`GEAR.wings`, `GEAR.motors`, `OBSTACLES`, `GATES`, and `addLevel(id, level)`. The menu shows every level, wing and motor by itself.
Copy the closest existing entry; `levels/river.js` is the best start for a level.

**Level**: `name`, `blurb` (one line in the menu), `picture` (optional SVG shapes on a 160 x 90 card; otherwise drawn from the colors, with `dry: true` for no river),
 `order` in the menu, `fly` (button text), `ending` (as in "Down the river in 3:20"), `colors` (same keys as
`COLORS.meadow`), `pose(point, i)` (where the pilot hovers behind the menu), `course(kit)`, and optionally:
- `landing: { from: 75, to: 330, half: 16, top: 3 }` in the course: the field after the finish. The motor cuts `from` meters past the finish; the ground is leveled at height `top`, `half` meters to each side. Every level with a finish gets one, so keep the line about 9 m above it and scenery off it. News 'landing' { how, points } says how it went
- `target: 54, spot: [[4.2, 100], [7.6, 60], [11, 30]]` inside `landing`: how far past the motor cut the target lies, and extra points by meters from its middle (the fly-in uses both)
- `finishBase: 40` in the course: how high the finish banner stands, for a finish on high ground (the canyon ends on a mesa)
- `paint(color, x, height, z, steepness)` changes the ground color at a spot
- `plants: false` leaves out trees, grass and flowers
- `dress(kit)` adds scenery. Add shapes to `kit.group`. `kit.show(object, near, far)` hides them outside those distances.

`course` returns `loop`, `fine` (the ideal line as [x, y, z]), `height(x, z)`, `bend(z)`, `water`, `waterFrom` (z where water begins),
`start`, `finish`, `firstGem`, `par` (seconds), and lists of `gates`, `rings`, `wingRows` (pinks) and `obstacles`. -z is ahead.
Place an obstacle with `z` plus `side` (meters off the line; the yellows weave around it on their own) or `x` and `z`, and `up` (meters above the ground).
Each level draws in its own fresh world, so colors never leak from one to another.

**Obstacle**: `size {h, r}`, `crash: [title, text]`, `build(kit, o, at)`: add shapes to `at`, with y = 0 at its base. Optional:
- `move(o, time, at)` sets `o.x`, `o.z`, `o.base` from the flight's clock. Never use real time, or pausing breaks it.
- `touches(o, me, s)` decides a hit its own way; returning `'crash'` crashes even when the type has a `bump`. `roomy: true` keeps the clouds of the other lengths 95 m away. In `bump`, `save(name, s)` saves a restart point
- `bump(o, { s, me, say, add, splash, sparkle, tell })` makes a hit something other than a crash. Set `o.gone = true` to hit it once.
- `bake: false` when parts must move separately (otherwise they're merged into one shape for speed)

**Gate**: `kind: 'hop' | 'dive'`, `edge` (height against the line), `ahead` (text), `crash`, `easy: true` (soft, no crash), `deep: true`,
`build(kit, gate, at)` with `kit.box` and `kit.post`.

**kit**: `T` (Three.js), `mat(color)`, `toon({...})`, `join([[shape, color, x, y, z, rx, ry, rz], ...])`, `lump`, `art.scatter`, `rnd`, and the level's colors `L`.

**News**: `News.on(name, f)` for `menu`, `start`, `gem`, `ring`, `crash`, `finish`, `pause`, `resume`, `trick`, `result`.

**Scoring rules**: nothing scores until the player steers (one toggle more than the other, a lean, a pull in the air, or a proper takeoff): `steered` in `game.js`. Tricks pay less each time in a flight (`TRICKS` in `game.js`; `trick` carries `{ name, points, times }`) and nothing after the finish. Clearing a gate saves a checkpoint; "Try that again" after a crash calls `begin(from)`. Those flights have `restarted: true` in `start` and `result`: never a best score, never on the leaderboard, and only the new points count toward gear.

**First flight**: `lessons()` in `game.js` teaches one thing at a time: take off, turn, hop, dive, then pink diamonds, and the speed bar button appears last. What a player knows is saved in `sendit-learned`. Use plain words in any message a new player can see.

**The very first flight** (`first.js`): someone who has never flown gets one short flight that starts in the air and ends with a landing, with nothing solid to hit. `First.due()` says whether it's still waiting; finishing it uses it up, a crash doesn't. It is `COURSES.river('first')`, so `course.trip` and the news' `length` can be 'first'. `start` and `result` say `restarted: true` for it, so it has no best score, leaderboard or next level, but its points count toward gear (`again` in `start` is the real "carried on after a crash"). `First.steady` eases off big pulls on this flight only. Check: `first.js` in game-tests; tests that open the game fresh should set `sendit-first` to 'done'.

**Diamonds over the pilot**: `clear: true` in `look.js` punches a fine mesh of holes in diamonds between the camera and the pilot.

**Stalls**: holding both toggles past a wing's `stallAt` runs a clock, faster the deeper the pull. At 60% of `stallTime` the wing shudders (News `flight` with event `shudder`), then it stalls and sinks until both come up. Landings are exempt (`guide.landing`, `guide.final`). Check: `stall.js` in game-tests.

**Streaks**: `streak.js` counts diamonds hit in a row. Letting a yellow go by ends it, except around a hop or a dive, with the engine out, or on fire. Skipping pinks is fine. Every tenth pays 20, 40, 60, 80, then 100. News: `gem` carries `streak`, `streak` has `{ streak, points }`, `streak lost` has `{ streak }` (5 or more), and `result` has the flight's longest as `streak`. `Streak.most(diamonds)` is the most a flight can earn. Check: `streak.js` in game-tests.

**Big ears** (`ears.js`): held, the wingtips fold in and the wing drops fast to gold rings below the route. A button for thumbs, E on a keyboard, both thumbs on the screen when flying by tilt. It only works on levels with a drop, and never right before a hop or dive. To add one: `drops: [{ z: -385, to: -590, slope: 0.75, low: 57, rings: [22, 44, 66, 96, 126] }]` in the course, where the route is at least 40 m up: `low` is the height of the bottom stretch, `rings` are meters past `z`. Keep 45 m free of gates at the end. `state.ears` is 0 to 1. A gold ring pays 100 and all of them 250 more; News `ring` then carries `{ gold: true, n, all }`. `Ears.most(course)` is the most a flight can earn. Checks: `big-ears.js` (a whole flight by each control), `ears-edges.js` and `ears-sim.js` in game-tests.

**Share picture**: `share.js` draws a comic panel after a finish and a postcard after a crash. The postcard's place name comes from the level's `fly` text ("Fly the river"), and its tip from the crash's second line, so make that line useful. `Share.snap()` keeps the view as it is now, and the last snap before the results is used.
`result` carries `{ level, wing, motor, score, record, finished, time }`. `player` and `progress` tell when those change. `tick` comes every frame of a flight, after the physics and before the picture: `{ s, dt, clock, leg, score, at, done }`, the same object each time, so copy what you keep. `drawn` comes right after each picture, while the canvas can still be read. `sendIt.world` has `scene`, `camera` and `kit` for extra things in the air. Put your own page parts in `#account` (top of the More page), `#extras` (full-width rows under the goals on More), `#moments` (one short line on the results) and `#afterFlight` (results).

**Unlocks**: levels open in `order`, each by finishing the one before. A level with `free: true` is always open and earns nothing. A wing or motor with
`opensAt` opens at that many career points; points are never spent. 
**`preview/`** is left out of the public version, along with every `index.html` line that names it, so the game must work without it. `open-all.js`: seven quick taps on the menu title open everything on that device.

**Hands and torque**: `world.pilot.reach(i, pull)` puts a hand on its toggle, 0 up at the pulley to 1 down at the hip (`pilot.js`). `torque()` in `game.js` tips the motor meter left through the CSS variable `--twist`.

**Foot on the water**: `footOut` in `world.js` puts one leg out to the side while a foot drags, throws the spray and shows a bigger boot (`P.wade` in `pilot.js`). It is only drawn: points and handling are in `footDrag` in `game.js`. Checks: `feet.js` (every pilot) and `drag.js` (a real drag) in game-tests.

**Sponsors**: CamMac and the Darkside wing belong to a real sponsor, who approved both. `gear/darkside.js` holds their logos as shapes; don't redraw them. A wing with `logo` draws those shapes in place of its name, and `fixed: true` keeps it out of the paint shop. A pilot with `outfit` always wears those colors, `outfit.shirt` prints a logo on the chest (the player's own pilot only, not other flyers), and `cap` (flat) and `shell` (3D) replace the helmet.

**Pilot**: `Avatar.CAST` has all nine. `Avatar.picture(player, size, mood)` is the face as an image address (moods: calm, crash, win) and
`Avatar.says(id, mood)` a line. In 3D, `world.pilot` is rebuilt in place by `dress(player, motor)`, so read its parts when you use them.

## Short and cross-country

Every level comes in three lengths, made from its one normal course: `COURSES.river()` (classic), `COURSES.river('short')`, `COURSES.river('long')`. Names are in `LENGTHS`; news with a `level` also carries `length`: 'short', 'classic' or 'long'.
The others are flown in legs with a cloud between them. Short is the takeoff, then the last stretch. Long goes most of the way, turns around, comes back past the same gates with the slalom swapped, turns again and flies the ending, with later light each time.

- `course.trip` is the length's id (`course.length` is meters). Every point, gate, ring, diamond and obstacle has a `leg`, and only the current leg's things show, move and count. `course.gap` is meters in `finishS` that nobody flies. `sendIt.progress()` is 0 to 1 for the whole flight.
- Clouds go in calm spots found by themselves; anything too close to one is left out. To choose: `lengths: { short: [[null, -330], [-1700, null]], long: [[null, -1700], [-1700, -700], [-1700, null]] }` in the course, z from and to, null for the start or end.
- **Obstacles can be met from either end.** Use `o.heading` and `Cast.ahead(o)`, never world z. One that only works one way gets `oneWay: true` on its type and stays out of the way back.
- Checks: `node lengths.js`; `play.js river pudding length=long shots=55%,70%`; and `LENGTH=long` in front of `traps.js`, `lazy.js`, `gates.js` and `speed.js`.

## Changing conditions

`conditions.js`: clear, sunset, windy, night and fog on every level. Only the picture changes, never handling, points or obstacles, so all of them share a leaderboard.
- Which one: clear until a level is finished once, then the next in the list after each finish. The daily and group flights go by the date, the same for everyone. `first` and practice are always clear. The buttons on the Settings page (`#skies`) fix one for good; "Mix it up" is this rotation.
- `look.js` draws sky, haze, water and light from the numbers in `art.mood`, so changing them needs no new shaders. `world.sky('night')` sets one; `world.late(k)`, 0 to 1, lets the light get later along a flight.
- Every material gets the light and haze by itself, custom ShaderMaterials too. Something that shines at night: `material.glows = true` on a ShaderMaterial, or `material.defines = { GLOWS: 1 }` on a `toon` one. A shader that uses `art.water`'s code must multiply its own fixed colors by `mdLight`.
- `Conditions.force = 'fog'` for testing. Check: `node conditions.js <level>` in game-tests flies the same flight under all five and compares the scores.

## Three small goals

`goals.js` keeps three goals at a time. A finished one is replaced when the flight ends. They pay career points (gear), never flight score.
To add one, add a line to `ALL`, or to `SPOTS` for something on one level (pick a thing that is on all three lengths). A goal listens to one News event, so if yours has no event yet, `tell` one. Only offer what is open: `open` and `pick` decide.
Practice never counts. On a daily flight, goals marked `own: true` wait. `Goals.set([['soft', 1], ['wing', 0, 'pudding']], 12)` puts goals up for testing. Check: `node goals.js` in game-tests.

## Logbook, patches and secrets
`logbook.js` listens to `News` and never adds points, so scores and leaderboard limits don't change. It opens from its row on the More page. New patches show in the goals strip in flight and in `#moments` on the results.

- **A new patch**: a picture in `ART` in `patches.js`, a line in `PATCHES`, and a `give('id')` where it's earned. The comment on top of `logbook.js` lists the fields. Secrets have a `clue` in place of the rule until they're earned.
- **A new level**: a line in `PLACES` in `secrets.js` (one duck and one surprise, with a type in `KINDS`), and its id in `PLACES` and a place patch in `logbook.js`. Something hidden needs about 45 m free after it, and tells `secret { id, level }`.
- **Saved**: `sendit-logbook` (follows a signed-in player, through `Logbook.all()` and `merge()`) and `sendit-flights` (the last 20, this device only). Each device adds only to its own block of counts, so merging never doubles or loses any. Never let `all()` go over 3,500 characters: too much makes the whole save fail.
- **Sharing any picture**: `Share.show({ title, words, make, link })`, where `make()` gives a JPEG blob.
- `Logbook.give('ufo', 'river')` earns patches for testing. Check: `node logbook.js` in game-tests.

## The daily flight

One course and one set of loaned gear for everyone, new each day at the player's own midnight. The date decides it all: `Daily.of('2026-12-28')` gives `{ day, level, wing, motor, length }`, and `COURSES[level](length)` its course. The length is called 'daily-2026-12-28' and is cut from the level like the short and long ones: the takeoff, a piece of the middle (sometimes flown back), and the ending, often with the near obstacles on the other side.

- **After adding a level, wing or motor**, add a line to `DRAW` in `daily.js` that starts a few days ahead. Never edit an old line: past days must stay as they were, or their leaderboards name the wrong course. Changing a level's layout also changes that day's daily, so avoid publishing one on the day it's up.
- `start`, `finish` and `result` news carry `daily: '2026-12-28'`, or null on other flights. A daily earns points toward gear but doesn't open the next level.
- Luck stays out of it: no wingtip visitor, and the engine never quits. Anything new that happens by chance should check `Daily.on(course.trip)`.
- Checks: `node daily.js days=14` flies the coming days by robot; `node daily-menu.js` checks the card, the results and that your own gear comes back.

**The result to paste** (`dailycard.js`): ten squares, one per tenth of the yellow diamonds in flying order (🟩 80% or more, 🟪 the same plus a pink, 🟨 40% or more, 🟥 fewer, 💥 the crash, ⬛ not reached), then the landing, score, tries, days in a row and a daily link. It never names the course or the gear. The day's best full flight is kept on the phone (`sendit-daily-card`); flights restarted partway don't count. It fills `#dailyResult` on the results and `#dailyLine` on the Fly tab, where yesterday's winner among friends shows too. It needs News `gem { at }` and `level { id }`. A guest's link ends in `?daily`. Check: `game-tests/daily-card.js`.

## Humor and sound

The humor is slapstick plus paramotor in-jokes, for teens and adults, clean enough for any sponsor. Every crash line ends with a real tip.

- **Ready to use on any level**: `pilot` (an oncoming paramotor pilot; `look: 0-3`, `says: 'text'`), `geese` (fly into them for points), `gator` (`leap: 9` jumps to your height), `deer` (`perch: 7` puts it on a rock, `shades: true`), `boat` (`kind: 'sail'` or `'fishing'`), `sparrows`.
- **Wingtip pilot**: `{ type: 'wingtip', z: -410, side: -1 }`. Someone slides in on that side, touches wingtips for 50 points, and veers off when the player turns. Put one or two spots on a level: each flight uses one at most, and about a third of flights use none. Choose a calm stretch: nothing solid within 16 m of the route on that side for 80 m, and no hop or dive for 60 m. `OBSTACLES.wingtip.always = true` brings one every flight, for testing.
- **Electric rides** (`obstacles/rides.js`): `{ type: 'ride', on: 'board', z: -470, side: 13, go: 6.5, says: 'ride board' }`, also `wheel`, `scooter`, `bike`, and `rideRack`. Scenery only, never points or hits, and they don't move any diamonds, so leaderboards, dailies and ghosts stay valid. Options are at the top of the file. No brand names in the lines. Check: `rides.js` in game-tests looks for riders in water or running into things.
- **Fire hose**: `{ type: 'hose', z: -712, from: -1 }`. An arc of water across the route at the player's height, from a pump on that side (`from: 1` is the right). It floats by itself on water. `side: 4.5` moves it off the route so they have to steer for it. There is only one in the whole game, in the dunes, because Chris asked for that: don't add more. The same goes for tornadoes and anything that looks like one: only the farm has one. Worth 25, or 100 when it puts out a burning wing. Nothing else within 14 m, and 50 m before a hop or dive.
- **Fire**: put `burns: true` on any obstacle or gate and hitting it lights the wing instead of crashing. After 3.2 seconds the pilot drops and the reserve opens. A hose 30 m further on can save them; more than 34 m is too far for the slowest wing. While it burns, `state.fire` is set and nobody can finish or save a restart point.
- **No repeats**: `Jokes.line('camel')` works through its whole list before anything comes back, even across flights, so longer lists are better. `Jokes.line('camel', 'Hello')` says Hello the first time. `Jokes.lines('quiet farm', [...])`, with the level's id, are thoughts that only come up on that level.
- **Good neighbor spots** (`obstacles/neighbors.js`): `{ type: 'neighbor', z: -1384, who: 'nap' }`, also `'house'`, `'horses'`, `'camp'`; `roof` and `wall` take colors. Hopping over pays 50, passing at the usual height brings a furious landowner and nothing else. `nap` floats on water by itself. Two a level. Put them where the route is 4 to 14 m up, 70 m before and 55 m after any gate, 27 m from anything solid, and off the pinks.
- **Close calls** (`closecalls.js`): skimming past a rock, tree, tower, wire, low bridge or the water pays 10, 20, 30, 40, then 50 each while they come within 8 seconds of each other. A new solid type or gate counts once it has `closeCall: true` (or is in the lists there). Never people, animals or other pilots.
- **Engine quits** (`engine.js`): in half of flights, once at most, for players who have finished a level. The spots are worked out from the course: a clear stretch between gates, at most 15 m up. Landing pays 200, 120 or 60, then the motor catches. Leave a stretch of 160 m or so without gates if you want it on your level, and list places nobody could land, such as tall corn, on the course as `noEngine: [[-690, -855]]` (z from and to). `state.out` is set meanwhile. Test with `Engine.always = true` and `Engine.spots(course, wing)`.
- **Turn smoke** (thick and white, from the exhaust, after 1.5 seconds of hard turning) and wing fire are in `effects.js`: one draw each, and only while they show.
- **Placing**: `side` makes the yellows lead around it; `dodge: false` turns that off. `line: 0` puts it at the route's height, `up` is above ground. Keep things about 45 m apart, 60 m before a bridge or wire, and off the pinks. On the type, `meet: 18` means it comes toward you and is met that much sooner, and `far` is how far away it's drawn.
- **Rollercoaster loop** (`obstacles/coaster.js`): `{ type: 'loopCoaster', z: -1410, sign: 'Grays Dominion' }` stands across the route and is flown through: 100 clean, 50 if the wing scraped it, a crash if the pilot meets the track. It needs the route 9 to 13 m up, 88 m of room on the left (water is fine) and 56 m on the right. It moves no diamonds. Check: `coaster.js` in game-tests.
- **Party games** (`obstacles/flyin.js`, fit any level): `beanBag` (`what: 'bin'`, `'pool'` or `'toilet'`; drops by itself, 50 or 25 points), `noodle` (five in a row on water, foot height), `shirtCannon` (`stand: 13`, +40), `drone` (+20), `tubeDancer`, `kiter`.
- **Building one**: `const { ball, box, tube, cone, ring, eyes, person, model } = Cast(kit)`. `model(parent, parts)` makes one inked shape; give each moving part its own, and set `bake: false`. Face them toward +z with `at.rotation.y = -o.heading`. Make them about 1.4 times life size, or they're lost on a phone. `obstacles/river.js` has examples.
- **Timing**: in `move(o, t)`, `Cast.cue(o, t, 2.5)` gives the seconds since the player came within 2.5 seconds of it, or -1 before. `Cast.once(o, t, 'name', when)` is true once per flight. `Cast.look(o)` turns a head toward the player.
- **Words**: `Comic.burst('HONK!', at)` and `Comic.bubble('Nice legs.', at)`. `Jokes.crashes('camel', [['Title', 'Line. Real tip.']])`, `Jokes.lines('camel', ['Bubble', ...])`, then `Jokes.line('camel')`. `bang: 'SPLAT!'` on a type is the burst when you hit it. `Jokes.lines('clear bridge', [...])` is said when a gate of that type is cleared; without one, the general hop or dive lines are used, so keep those fit for any gate.
- **Crashes** play themselves. `held(o, t)` on a type grabs the pilot instead (see the alligator).
- **Sound**: `Sound.play('honk')`. There are also `moo`, `gator`, `deer`, `tweet`, `horn`, `hello`, `monster`, `whomp`, `fire`, `engine`, `bonk`, `sploosh`, `ring`, `fanfare`, `unlock`. Your own: `Sound.add('camel', (n, t) => n.tone(t, [[0, 200], [0.4, 120]], { type: 'sawtooth', vol: 0.2, low: 700 }))`, or `n.hiss`, `n.pluck`, `n.struck`, `n.knock` (rocks, jaws, drums), `n.splash`, and `n.voice` for anything with a mouth. A phone speaker plays almost nothing under 400 Hz, so every sound needs something above that. Chris's listening page is in /mnt/project-files/sound-check/. `sound.js` loads after the levels, so call it from inside `move`, `bump` or a `News` listener, or load your sound file after it.
- **Music**: on the level, `music: { bpm, chords: 'G G C D ...', lead: 'b4 - d5 - ... | ...', pluck: 'banjo' | 'guitar' | 'oud', voice: 'square' | 'sine' | 'triangle', drums, up }`. One chord a bar, 16 steps a bar in `lead`, `-` holds. A level without music gets the river's.
- **Diamond sounds**: four kinds in `GEMS` in sound.js (`wood`, `bubble`, `bell`, `clip`); `gemKind` is the one in use. Notes come from the chord the music is on, and layers join at 10, 25 and 50 in a row. The length comes from News: `gem` `{ wing, streak }`, `streak` `{ streak, points }`, `streak lost` `{ streak }`. The listening page is in /mnt/project-files/diamond-sounds/.
- Any button with `data-sound` turns sound on and off.
- **iPhone silent switch**: `loud()` in `sound.js` loops a silent `<audio>` clip so sound plays with the switch on. Anything that stops the audio must call `loud(false)`, and anything that starts it `loud(true)`.
- **Tilt**: call `Lean.ask()` straight from a tap, with no `await` before it, or an iPhone won't ask. `Lean.status` and `Lean.note` say why tilt is off. Check: `tilt.js` in game-tests.

## Three ways to fly

Tilt only is the default wherever tilt readings really arrive (`tiltonly.js`), keys take over as soon as one is pressed (`keyboard.js`), and thumbs are for everyone else. `Wording.mode` says which is in charge: 'tilt', 'keys' or 'thumbs'.

- **Write every message and crash tip for thumbs**, in the usual phrases ("pull both", "let go fast", "hands up"). `wording.js` turns them into tilt or key words when shown. `node wording.js` lists lines it can't turn. Comic bubbles are not translated.
- Tilt: left and right lean and pull that brake, back (top edge toward the player) pulls both, forward is the speed bar. Level is how the phone is held in the first second of a flight or after a pause, and follows sinking arms slowly. On takeoff any calm return to level counts as a slow release; only a snap drops the brakes.
- Keys: A/D or arrows turn, S/down/Space pulls both, W/up is the speed bar while held. The pull builds the longer a key is held, faster on twitchy wings.
- With tilt or keys, turning on the speed bar only leans, so it can't fold the wing. S on the speed bar still does.
- **One Controls choice** (`modes.js`): Tilt, Thumbs and tilt, Thumbs, Keyboard. It's on the Settings page, the pause screen, and `#modeBtn` until takeoff. Any `.modes` box fills itself with what the device can do, and everything hides when there is one way to fly. A new choice at the start restarts the level. The page's Settings tab isn't on the home screen; it shows once any page is open.
- The first Fly tap shows `#tiltAsk` once if the browser has a motion question. If the phone says no, thumbs become the choice.
- The weight shift bar always shows. It says "Auto weight shift" when the game leans the pilot.
- Checks: `node tilt-only.js ../game river,farm pudding` (a robot with shaky hands), `node start-modes.js` (who starts with what), `node pump.js` (tricks), `node play.js` (keys).

## Friends and share links

- `/f/CODE` and `/f/CODE/river` are share links. `online/worker/worker.js` serves the game there with a preview naming the sender and their best posted score. `invite.js` runs before sign-in, keeps the code on the phone and moves the page to `/`. After sign-in, `friends.js` uses the code and both are friends.
- `Friends.link('river')` gives the player's own link (the plain address for a guest) and `Friends.share(text, url)` opens the phone's share sheet or copies it. Both are missing on Claude's private link, where sign-in is off: check `Friends?.share` first.
- News: `synced` comes once a signed-in player's saved progress is in.
- Keep the two `link preview` comments in `index.html`: the worker swaps what's between them.
- Checks: `online/friends-api.js` and `online/friends-ui.js` in game-tests.

## Group flights

Up to six friends open `/g/CODE`, meet in a lobby, launch at the same moment and see each other fly. `group/live.js` is the connection, `group/group.js` everything on screen, `flyers.js` draws the other pilots, and the room is `online/worker/rooms.js`.

- **Off switch**: `ON` at the top of `group/live.js`. It's also off wherever sign-in is, such as Claude's private link. The way in is the button at the top of the Friends window.
- The folder can't be called `live/`: the worker takes every address under `/live/` for a room.
- **What friends send is only drawn.** Never let it reach `sendIt.state`, `add`, or a hit. `live-ui.js safe` flies the same flight with and without a hostile friend and compares them.
- Everyone flies the same line, so a friend within about 30 m is drawn a wingspan to the side (`LANE`). Only the nearest is drawn in full, the rest with `simple`.
- Places go out 5 times a second and are drawn about a third of a second late, gliding between them. After 3 seconds of silence a friend fades out, and the flight goes on alone.
- Radio calls are a fixed list (`CALLS`). Changing how many means changing `CALLS` in `rooms.js` too. No free text: players can be 13.
- News: `live room`, `live go`, `live call`, `live state`, `live place`.
- Checks in game-tests/online: `rooms.js` (the room's rules), `live-ui.js` (real browsers), `live-six.js` (six in the air).  `live-drop.js` covers a dead server and the off switch. They need `npx wrangler dev`, see the top of `rooms.js`.

## Ghosts

Every finished flight is recorded (`ghosts.js`): positions four a second, packed into 4 to 11 KB. The best on each course stays on the device under `sendit-ghost-<board>`, and goes to `send_it.runs` (`online/database/ghosts.sql`) after its score is posted. Friends read each other's; anyone with a share link reads that player's.

- **Positions, not inputs**, so a change in handling never breaks an old ghost. If a course's line changes a lot, old flights stray from it and are quietly refused.
- **A flight can come from anyone, so nothing in it is trusted.** `unpack` checks every number. A ghost is only drawn: it never reaches scoring or hits.
- Points decide a race. The time gap in flight is by distance along the course.
- A link to a course sends News `dare`, which turns the big home button into "Race <name>" (`screens.js`) and opens that level even if it's locked. Everything else is behind the button on the Levels page, the Friends window and the leaderboard rows.
- No ghost in practice, in a group flight, or after a restart partway for the recording. If the server can't be reached, the flight starts without one.
- `Ghosts.at(clock)` is the ghost's state at a moment, `Ghosts.film(clock, dt, leg)` draws it there.
- **Another pilot in the air**: `const f = sendIt.world.flyers.add({ name, avatar, helmet, suit, wing, motor, paint, ghost, tag })`, then `f.show(state, dt)` each frame, `f.hide()`, `f.say(text)`, `f.remove()`. About 10 draws and 15k triangles close up, 4 draws far away or with `simple`.
- Checks: `node ghosts.js [gameFolder] [level] [length] [wing] [out=folder]`; in online/, `ghosts-api.js` (rules) and `ghosts-ui.js` (a friend's link from start to finish).

## Clips

After a flight, the Share window opens on a video of its best moment (`clippanel.js`), with up to three to choose from. **Nothing is filmed while flying.** `flightlog.js` copies the flight's numbers 30 times a second and `clips.js` notes what happened. When the player opens Share, that moment is flown again on the same canvas with better cameras, 720 x 1280, frame by frame, and packed by the phone's own encoder (WebCodecs, iPhones from iOS 16.4; with sound from iOS 26). It stays on the phone until it's shared. With no encoder, a broken one, or one that would take over 30 seconds, the picture shows instead.

- **A new kind of moment**: tell News about it, then add a line to `SEEN` (how good it is, 0 to 100), `KINDS` (seconds before and after, cameras) and `Jokes.lines('clip <kind>', [...])`.
- **For a new effect or obstacle to show up in clips**: move it by the flight's clock in `move()`, or draw it from `world.draw(s, dt)`. `bump()` is called again in the replay with everything muted. Anything told through `News`, `Sound.play`, `Comic`, `world.splash` or `world.sparkle` is noted and muted by itself. `Clips.filming` is true meanwhile, and `sendIt.state` is then the replay's state (`sendIt.truth` is always the real one).
- `Clips.busy` stays true until the next flight or the menu: `advance()` does nothing, and a still covers the canvas.
- `FlightLog.at(t, into)` and `FlightLog.pack(rate, fields)` are there for anyone. `Sound.film({ cues, flow, secs, hz, music })` makes sound in one go.
- Checks: `node clips.js river make=crash type=gator few=1 out=/tmp` (video and a sheet of stills; without `few=1` it's the full video, about a minute), `clip-panel.js` (the window on three screens), `clip-cost.js` (cost while flying, fallbacks), `clip-sound.js` (sound and the MP4 packer).

## Selfies

Every 3 to 5 flights the pilot lets go of one toggle, holds out a selfie stick and takes a picture, which drops in at the left for three seconds. Chris asked for it to be rare, so don't raise `EVERY`.

- It's only for show: no points, and it never touches the flying. Pulling both brakes cancels it, and it tries again later. Never in practice or on the daily flight.
- It waits for a calm stretch: `clear(course)` for the route, `easy(s, at)` for the pilot. Anything new that keeps the hands busy or needs the player's full attention belongs in one of those.
- The picture is one small extra drawing in one frame, from the phone's side. Things it should leave out go in the list `world.js` passes to `shoot`.
- News: `selfie { level }`. Captions are `Jokes.lines('selfie', [...])`, short enough for two lines.
- `Selfie.always = true` takes one every flight. Checks: `selfie.js`, `selfie-edge.js`, `selfie-real.js`; `selfie-film.js` films one.

## Polish

`polish.js` only listens to News and moves the camera after `world.js` has placed it. It never touches rules, scores or handling, and all its camera moves are off when a phone asks for reduced motion.

- **Opening**: the camera starts on the pilot's face (`OPENINGS`, three that take turns) and is back behind before anything has to be pressed. It runs on `SWING`, seconds since the pilot started walking, so a held start just waits. Keep about 10 m around `start` clear, or scenery gets in the way.
- **A new level** gets its title card and opening by itself. For specks in the air (fluff, petals, fireflies) add a line to `AIR`; leave it out if the level has weather. For cloud shadows, put `drift: true` on the ground's `toon`.
- **Ribbons** turn gold at 10 diamonds in a row, pink at 25 and rainbow at 50 (`RIBBONS`).
- After a good landing the camera turns to the pilot, and `Share.snap()` is taken from there.
- `kick` widens the lens and draws speed lines for a moment, `jolt` shakes. To use them for something new, add a News line at the top.

## Notes about flights and errors

`notes.js` (loaded before everything else) sends one short note per visit, per flight and per error to `send_it` in the database. Chris reads them at `/stats/` (`stats/`), which only answers accounts in `send_it.watchers`.

- **Nobody is identified.** Never add a name, player id, sign-in, or anything that links visits or flights to each other. Anything new it sends must be listed in `account/privacy.html` first.
- It listens to `start`, `tick`, `drawn`, `crash`, `finish`, `landing`, `result` and `menu`. A crash is filed under its `why`, so give each obstacle and gate a type name that reads well.
- `Notes.wrong('What went wrong')` reports a problem you caught yourself. Errors nobody catches, and any `Error` passed to `console.error`, are reported already.
- Silent on test copies, on Claude's private link, and when the browser asks not to be tracked. After adding a wing or a way to fly, add its name in `stats/stats.js`.
- Check: `node notes.js [folder for pictures]` in game-tests/online.

## Rules that must hold

- Text on screen goes near the top, clear of thumbs. Diamonds vanish only on a real hit. No yellows beside pinks.
- Handling comes only from the wing and motor. Gear names are made up and appear only in `gear/`.
- Smooth on phones: about 180k triangles and 220 draws at the worst spot. Use `join` for one-off shapes, `art.scatter` for many.

## Checks (in ../game-tests/, about a minute each, fine to run together)

- `many.js`: the level picker with up to nine levels plus practice. Levels open in the order of their `order` number.
- `scoring.js`: hands-off flights, tricks, restarts, share picture. `small.js`: results and share panel on three screen sizes.

- `node play.js river pudding`: a robot flies the level. Add `shots=-60,-900 out=/tmp` for pictures. Fly every level with every wing.
- `node gates.js <level>`: how forgiving each hop and dive is
- `node speed.js <level>`: how much there is to draw
- `node journey.js [gameFolder] [out=folder]`: a new player's whole session, all four levels from the results buttons, with load times and pictures (about 2 minutes)
- `node lines.js [gameFolder]`: every level has a tune and picture, every crash has a joke, every sound exists, nothing on opposite sides is too close
- `node traps.js [gameFolder]`: finds solid things in the way of someone who just swung out for the pinks. Put pinks on the side away from what comes next
- `node diamonds.js [gameFolder]`: both colors count for the pilot, the wing and its lines, and near misses don't
- `node lazy.js [gameFolder]`: no gate can be passed by ignoring it
- `node landings.js [gameFolder] [level]`: lands on every level with every wing, flaring well, late, early and not at all. `node land.js` does the same with numbers only
- `node results.js [gameFolder]`: every button on the results stays in view on six screen sizes
- `node menu.js size=667x331`: pictures of every menu tab and the results, and anything that doesn't fit
- `node paint.js [gameFolder] [outFolder] [844x390]`: the paint shop, and every pattern up close. `node paint-sync.js`: paint follows a signed-in player
- `node pilots.js ../game out.jpg face`: all eight pilots in 3D (or `hero`, `wing`, `motor`)
- `node taps.js`: the double tap
- `node zoo.js <level> <gameFolder> <outFolder> [type,type]`: photographs every obstacle as the player sees it
- `node crashes.js <level> <gameFolder> <outFolder> type,type`: film strips of crashes
- `node hunter.js`: the farm's hunter hits someone who flies straight on, and misses someone who follows the diamonds
- `node ears.js`: how loud each sound comes out
- `node phone.js`: tilt and sound with an iPhone's permission rules imitated, on the public site, in Safari on claude.ai and in the Claude app
- `node kit.js`: a throwaway level that uses the optional parts above

## Report and block

`account/safety.js`. Any list that shows another player puts `Safety.more(p)` in the row: the three dots that open Report and Block. `p` needs a `name` and either `tag` (an account) or `phone` (someone in a group flight). After a block or an unblock it tells News `blocked`, and the list should draw itself again. Someone blocked in a group flight comes through `fit` in group.js with `blocked: true`: no name, not drawn in the air, no radio calls. A new place that shows other people's names needs the dots too, since Apple requires it.
