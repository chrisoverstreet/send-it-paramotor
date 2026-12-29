// The lists that everything else adds itself to. Loaded first. See README.md for what goes in each.
globalThis.GEAR = { wings: {}, motors: {} };
globalThis.OBSTACLES = {};   // things to steer around, bump into or chase
globalThis.GATES = {};       // things to hop over or dive under
globalThis.LEVELS = {};
globalThis.COURSES = {};     // COURSES.river() builds the river's course, once; COURSES.river('short') or ('long') its other lengths
// Add a level. colors, plants and dress are for how it looks; course(kit) lays it out.
globalThis.addLevel = (id, level) => { LEVELS[id] = { id, ...level }; const built = {}; COURSES[id] = (length = 'classic') => built[length] ||= level.free || length === 'classic' ? Course.build({ id, trip: 'classic', ...level.course(Course) }) : Course.build(Legs.cut({ id, ...level.course(Course) }, length), COURSES[id]()); };
// News from the game, so sound, accounts and the like can listen without touching game.js.
// Events: start, crash, finish, result, pause, resume, gem, ring, menu, clear (a hop or dive),
// flight (stall, collapse, barrel, takeoff...). Each carries an object with the details.
globalThis.News = (() => { const list = {}; return { on: (name, f) => { (list[name] ||= []).push(f); }, tell: (name, o = {}) => { for (const f of list[name] || []) try { f(o); } catch (err) { console.error(err); } } }; })();
