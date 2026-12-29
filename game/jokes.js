// Every joke in one place. Lines come up at random, and none repeats until its whole list has been told. Levels and obstacles add their own:
// Jokes.line('camel', 'Hello') says Hello the first time, then the rest of the list.
// Jokes.crashes('camel', [['Title', 'A line, then a real tip.'], ...]) and Jokes.lines('camel', ['Bubble text', ...]).
globalThis.Jokes = (() => {
  const crashes = {}, lines = {};
  // Every line gets its turn before any comes back, even across flights and visits: what's been told is kept on the device
  // as short codes, one list per subject. `recent` keeps the same words from coming up twice under two subjects.
  let told = {}, recent = []; try { told = JSON.parse(localStorage.getItem('sendit-told')) || {}; } catch {}
  const code = text => { let h = 7; for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h % 1679616).toString(36); }, words = x => Array.isArray(x) ? x[0] : x;
  const pick = (key, list, first) => {
    if (!list?.length && !first) return null; const all = first ? [first, ...(list || [])] : list, used = told[key] || [], fresh = all.filter(x => !used.includes(code(words(x)))), last = used.at(-1);
    const from = fresh.length ? fresh : all.filter(x => all.length < 2 || code(words(x)) !== last), quiet = from.filter(x => !recent.includes(words(x))), some = quiet.length ? quiet : from;
    const x = first && fresh.includes(first) ? first : some[Math.floor(Math.random() * some.length)]; told[key] = fresh.length ? [...used, code(words(x))] : [code(words(x))];
    recent = [...recent, words(x)].slice(-14); try { localStorage.setItem('sendit-told', JSON.stringify(told)); } catch {} return x;
  };
  const add = into => (key, list) => { (into[key] ||= []).push(...list); };
  // A tip has to fit what happened, so a stall right over an alligator still teaches the stall
  return { crashes: add(crashes), lines: add(lines), crash: why => pick('crash ' + why, crashes[why]), line: (key, first) => pick(key, lines[key], first), has: key => !!lines[key]?.length };
})();

Jokes.crashes('stall', [
  ['The wing quit', 'It gave no notice. You held both toggles too long. Hands up sooner.'],
  ['Now a bedsheet', 'A wing needs airflow. Holding both toggles down takes it away. Hands up sooner.'],
  ['Elevator, going down', 'Both toggles held too long. Pull, count to one, let go.']
]);
Jokes.crashes('collapse', [
  ['Laundry day', 'The wing folded and ran out of sky. Hands up, let it reopen, then steer.'],
  ['Origami', 'Lovely swan. Next time put your hands up and let the wing unfold before you steer.'],
  ['Some folding required', 'Never brake on speed bar. The wing takes it personally.']
]);
Jokes.crashes('bank', [
  ['Lawn dart', 'You were still turning when the ground arrived.'],
  ['Low turns, high bills', 'Level out before you get near the ground.'],
  ['Sideways is a direction', 'Just not one with a landing in it. Level out sooner.']
]);
Jokes.crashes('hard', [
  ['That left a dent', 'Too steep. Level out, then pull both toggles just before touchdown.'],
  ['Any landing you can walk away from', 'This was not that. Pull both toggles just before touchdown.'],
  ['Your knees have resigned', 'Flare! Pull both toggles just before touchdown.']
]);
Jokes.crashes('fast', [
  ['Faceplant', 'Your legs top out well below that speed. Pull both toggles to slow down first.'],
  ['Outrun by your own shoes', 'Pull both toggles to slow down before you land.']
]);
Jokes.crashes('splash', [
  ['Swim lesson', 'Motors don\'t float. Stay level near the water and your feet drag on their own.'],
  ['The motor is a boat now', 'It\'s a bad boat. Stay level near the water.'],
  ['Fish: 1, you: 0', 'Hands off near the water. Your feet drag on their own.'],
  ['Leafblower, now a fishblower', 'Stay level near the water and your feet drag on their own.']
]);
// After the finish line, when only the landing goes wrong. The level still counts.
Jokes.crashes('landing', [
  ['Sent it. Then dented it.', 'Pull both toggles just before touchdown and hold them.'],
  ['The flight was lovely', 'The landing was a separate event. Flare: pull both, just before touchdown.'],
  ['Grass-stained winner', 'Pull both toggles just before your feet touch, and keep holding.'],
  ['Nobody saw that', 'Everybody saw that. Pull both toggles just before touchdown.']
]);
Jokes.crashes('pylon', [
  ['Hugged a pylon', 'The pylon is fine. Thanks for asking.'],
  ['It was bright orange', 'And four stories tall. Follow the diamonds around it.'],
  ['Slalom means around', 'Common mistake. Follow the diamonds.']
]);
Jokes.crashes('rock', [
  ['Rock 1, you 0', 'It has been there ten thousand years. Follow the diamonds around it.'],
  ['Rock beats paper wing', 'Follow the diamonds around it.'],
  ['Met a local', 'Doesn\'t talk much. Follow the diamonds around it.']
]);
Jokes.crashes('bridge', [
  ['Bridge, meet face', 'Pull both toggles early, then let go fast to dive under it.'],
  ['The toll was you', 'Pull both toggles early, then let go fast to dive under it.'],
  ['Clearance: not you', 'Pull both early, then let go fast. The dive comes from letting go.']
]);
Jokes.crashes('wire', [
  ['Local power cut', 'Pull both toggles about a second before the wire to hop over it.'],
  ['Nine hundred toasters just stopped', 'Pull both toggles about a second before the wire to hop over it.'],
  ['You are the laundry', 'Pull both toggles about a second before the wire to hop over it.']
]);

Jokes.lines('hop', ['Nice hop!', 'Boing!', 'Cleared it. Shoelaces: untied.', 'Your shoelaces felt that', 'Hop approved']);
Jokes.lines('dive', ['Nice dive!', 'Mind the paint!', 'Smooth as pudding', 'Under and out!', 'Limbo champion']);
// Some things deserve their own line when you clear them: 'clear ' and the gate's name
for (const [gate, list] of Object.entries({
  bridge: ['Nice dive!', 'The bridge blinked first', 'Mind the paint!', 'Under and out!'], wire: ['Nice hop!', 'Lights still on!', 'Cleared it. Dignity: pending.'],
  ropeBridge: ['The goat is impressed', 'Nice dive!'], cableway: ['Skipped the lift queue', 'Nice hop!'], yetiLegs: ['Don\'t look up', 'Never speak of this'], iceArch: ['Cool.', 'Nice dive!'], laundry: ['Clean getaway', 'Borrowed nothing!'],
  train: ['Missed your train. Good.', 'Nice hop!'], fireArch: ['Medium rare', 'Lightly toasted'], fireLine: ['Eyebrows: mostly intact', 'Nice hop!'], worm: ['Not today, worm', 'Nice dive!'],
  pier: ['No fishing permit needed', 'Nice hop!'], planeBanner: ['Nice dive!', 'Love is in the way'], coaster: ['You must be this low to ride', 'Nice dive!'], whale: ['The whale felt nothing', 'Whale, hello there']
})) Jokes.lines('clear ' + gate, list);
Jokes.lines('butter', ['Butter!', 'Like stepping off a curb', 'Did we even land?']);
Jokes.lines('landed', ['Nice landing!', 'Knees: still original', 'Walked it off like a pro']);
Jokes.lines('thump', ['Ow, my knees', 'That was a landing, technically', 'The ground says hi']);
Jokes.lines('finish', ['You sent it!', 'Certified sender', 'Sent. Delivered.', 'Down in one piece', 'Tell everyone']);
// In-flight chatter for quiet stretches: what every paramotor pilot has said or heard
Jokes.lines('quiet', [
  'Is it supposed to rattle like that?', 'Fuel check: some', 'You left the garage open', 'A neighbor is filming this', 'Forecast said light winds. It lies.',
  '"It\'s basically a lawn chair," you told them', 'You packed snacks. They\'re in the car.', 'Somewhere, a hang glider is judging you', 'New noise. Ignore it.', 'Five more minutes, you told your family',
  'This is cheaper than therapy. It isn\'t.', 'Your strobe is on. It\'s noon.', 'No, it doesn\'t have a cup holder', 'Ground crew: one confused dog',
  // Waiting on wind
  'You waited five hours for this wind', 'Calm at home. Calm at the field. Calm until you unpacked.', 'The windsock lies. The other windsock also lies.', 'Three weather apps, three different winds', 'Best wind all week was during your meeting',
  // Racing sunset
  'Twenty minutes of light left. Allegedly.', 'You said "one more lap" two laps ago', 'The sun is winning', 'Golden hour. Everyone back home is eating dinner.', 'You told them you\'d be home for dinner. Which dinner?',
  // Garage repairs
  'There was one bolt left over. It\'s probably fine.', 'You own three motors. This is the one that works.', 'Held together by zip ties and optimism', 'It ran great in the garage', 'That rattle is new. The old rattle is gone. Even trade.', 'The carburetor has been forgiven', 'New spark plug. New you.',
  // Secondhand bargains, and the neighbors with runways
  '"Barely used," said the ad', '"Only one owner." He was very tired.', 'You called the airport. They asked, "On a what?"', 'Yes, ma\'am, it is a real aircraft', 'You sold the boat for this'
]);
Jokes.lines('quiet', [
  'You brought a snack. You cannot reach the snack.', 'Your nose itches. Both hands are busy.', 'That bug was load-bearing', 'Bug count: 3. Flavor: gnat.', 'You left the truck unlocked', 'You left the truck running', 'Somebody down there just said "what is THAT"',
  'You have been humming for ten minutes', 'The motor heard you call it reliable', 'Dogs for miles are losing their minds', 'A cow looked up. That\'s the whole report.', 'Your shoelace is untied. Good luck.', 'You are now the weird neighbor of aviation', 'Technically, you are a pilot',
  'The birds have a group chat about you', 'No seatbelt sign. No seat, really.', 'In the event of a water landing: wet', 'Your tray table is a myth', 'We know you have no choice of airlines today', 'Altitude: enough. Attitude: plenty.', 'Your helmet cam has been off this whole time',
  'Your helmet cam is recording your chin', 'Memory card full', 'That was going to be the good video', 'You\'ll describe this badly at work on Monday', 'Nobody at work believes you do this', 'Your lawn hasn\'t been cut since you bought this', 'The fuel can is in the kitchen again',
  'The garage smells like two-stroke. So does dinner.', 'Everything you own smells like two-stroke', 'Zip ties used: 41. Zip ties packed: 0.', 'Is that oil? It\'s probably your oil.', 'The prop is fine. It has always had that chip.', 'You checked the bolts. You checked them twice. Didn\'t you?',
  'It took nine pulls to start. Nobody counted. Everyone counted.', 'The motor only quits when people watch', 'Your forward launch was graceful. The six before it were not.', 'You kited for three hours to fly for one', 'Your wing still has grass in it from spring', 'You packed the wing wrong. It will tell you later.',
  'Someone asked if you need a license. You talked for an hour.', 'Someone asked how much it cost. You said "less than a boat."', 'Your family has stopped waving', 'They asked you to pick up milk', 'You could land at the store. You could. Don\'t.', 'That parking lot looks landable. Everything looks landable.',
  'You see fields differently now', 'You judge every windsock you drive past', 'Flags are just windsocks with opinions', 'You check the wind before you check your messages', 'It was gusting 5 to 6. You called it "sporty."', 'Tomorrow looks better. It always does.',
  'One more flight, then you\'ll fix the thing', 'Your knees would like a word before landing', 'You practiced this in the backyard. The neighbors filmed that, too.', 'You\'re out of radio range of good advice', 'Radio check. Nobody\'s there. Perfect.', 'Push to talk. Push to regret.',
  'This harness was adjusted by someone taller', 'One leg strap is judging you', 'You are sitting on your phone', 'The phone in your pocket just called your boss', 'You smell pancakes. You are 400 feet up.', 'Landing out builds character. And blisters.', 'You\'d wave, but your hands are full of string',
  'All this, to avoid traffic', 'Lawn chair, leafblower, bedsheet. Aviation.', 'Leonardo drew this. He did not test it.'
]);
// Only on one level: 'quiet ' and the level's name
Jokes.lines('quiet river', ['The river bends. You could, too.', 'Fish are looking up for once', 'The alligators have met. They discussed you.', 'Somebody\'s dock has a nicer chair than you', 'Smells like bait down here', 'Water\'s warm. Don\'t check.', 'A canoe just gave you right of way', 'The river goes to town. You go through it.']);
Jokes.lines('quiet mountains', ['Snacks freeze up here. So do you.', 'Yodel. Nobody\'s stopping you.', 'The goats have seen worse launches', 'Air\'s thin. So is your plan.', 'That echo sounds worried', 'You dressed for the parking lot', 'Ski lift: forty dollars. This: don\'t ask.', 'Your mustache has icicles. You have no mustache.']);
Jokes.lines('quiet dunes', ['There\'s sand in the carburetor. And your sandwich.', 'Every direction is that way', 'Nice beach. Where\'s the ocean?', 'You have sunscreen on one ear', 'The camel posted a review of you', 'Your shadow is having a better day', 'It\'s a dry heat. So is an oven.', 'Sand gets everywhere. It just got there.']);
Jokes.lines('quiet beach', ['Smells like sunscreen and bad ideas', 'A gull is following you. For the snack.', 'That umbrella has better glide than you', 'Lifeguard is on duty. Lifeguard is confused.', 'Somebody is building you in sand', 'Even the seaweed looks relaxed. You don\'t.', 'Tide\'s out. So is your good sense.', 'You came to relax']);
Jokes.lines('quiet iceland', ['The sheep outnumber you', 'Four seasons so far. It\'s been ten minutes.', 'The ground here is only partly finished', 'You can\'t pronounce where you are', 'That steam is the ground\'s, not yours', 'The elves filed a noise complaint', 'Smells like eggs. It\'s the planet.', 'Forecast: yes']);
Jokes.lines('quiet farm', ['The tractor has right of way. And opinions.', 'The corn is as high as your altimeter', 'A scarecrow just flinched', 'The chickens will be talking about this', 'Every fence here is electric. Probably.', 'Somebody\'s hay is now airborne', 'The rooster thinks you\'re the sun', 'Do not land in the beans']);
// What you just did, and what it says about you
Jokes.lines('phew', ['That noise was you', 'Nobody saw that. The dog saw that.', 'Totally on purpose', 'Heart rate: also sporty', 'You can breathe now', 'And THAT is why we have height', 'New underwear: added to the list', 'The wing says sorry. You should, too.']);
Jokes.lines('showoff', ['Your lunch did one, too', 'Your instructor just sat up in bed', 'The change left your pockets', 'Somebody down there clapped. Once.', 'Do not tell your mother', 'The horizon is over there now', 'That\'ll buff out']);
Jokes.lines('streak', ['Vacuum cleaner mode', 'Leave some for the birds', 'Somebody\'s been practicing', 'The line fears you', 'Smooth. Suspiciously smooth.', 'Is someone else steering?', 'Butter with a motor on it']);
Jokes.lines('missed', ['The diamonds are the shiny ones', 'Taking the scenic route', 'Avoiding all of them is also a skill', 'You\'re allowed to touch them', 'The line is more of a suggestion, sure', 'They\'re over there. No, there.']);
Jokes.lines('fast', ['Late for something?', 'Cheeks: flapping', 'You\'ll get to the crash sooner', 'The bugs hit harder now', 'Speed bar: also a personality', 'Hold on to your eyebrows']);
Jokes.lines('feet', ['Shoes: rinsed', 'Socks: gone from this story', 'You\'ll squelch all the way home', 'Water skiing, minus the skis', 'Toe temperature: refreshing', 'Those were your good boots']);
Jokes.lines('again', ['The ground is winning on points', 'Back for more', 'Same plan, but better this time', 'We don\'t talk about the last one', 'The dog has seen this one', 'New wing, new you. Same wing.', 'The crash was a rehearsal', 'Second place goes to the pilot']);
Jokes.lines('reserve', ['PLAN B!', 'POOMF!', 'NICE THROW!', 'SURPRISE!', 'HELLO, RESERVE!']);
Jokes.lines('under reserve', ['Well. It works.', 'So that\'s what it looks like', 'I packed that myself. Phew.', 'Best money I ever spent', 'Anybody got marshmallows?', 'I\'ll be needing a new wing', 'Not how I planned to land', 'This is fine.', 'I\'ve always wondered about that handle', 'Seven out of ten. Too warm.']);
// More of everything that comes up on every flight
Jokes.lines('hop', ['Up and over!', 'Cleared it with room for a sandwich', 'Hop, skipped, didn\'t jump', 'The gap was free. You took it.', 'Kangaroo certified', 'Tucked your toes. Smart.', 'That was taller last week', 'Airborne. More airborne.', 'Stairs are for other people', 'And the crowd goes mild!']);
Jokes.lines('dive', ['Ducked it!', 'Your hat had an inch to spare', 'Low, slow, let\'s go', 'Threaded it', 'How low? That low.', 'Submarine mode', 'Your chin brushed something', 'Haircut: free', 'Sneaky', 'Nobody look up']);
Jokes.lines('clear bridge', ['Say hi to the troll', 'The bridge has seen better hats', 'No toll. No receipt.', 'Pigeons: startled', 'Height limit: you', 'You owe the bridge an apology']); Jokes.lines('clear wire', ['The birds up there scooted over', 'Somebody\'s toast is safe', 'Not today, electricity', 'Shoes stay on your feet, not the wire', 'Hop first, sweat later']);
Jokes.lines('clear ropeBridge', ['The goat gave you a six', 'Creaky, but standing', 'Don\'t cut the rope']); Jokes.lines('clear cableway', ['Everyone in there waved', 'No lift pass, no problem', 'Best view of the queue']); Jokes.lines('clear yetiLegs', ['He\'ll remember that', 'He blushed', 'Personal space: violated']); Jokes.lines('clear iceArch', ['Don\'t sneeze', 'Ice one.', 'Brain freeze']); Jokes.lines('clear laundry', ['Fresh linen scent', 'You owe them one sock', 'Spin cycle avoided']);
Jokes.lines('clear train', ['The conductor saluted', 'Ticket? What ticket?', 'All not aboard']); Jokes.lines('clear fireArch', ['Eyebrows: still two', 'Smells like barbecue. It isn\'t you.', 'Toasty on top']); Jokes.lines('clear fireLine', ['Socks: warm', 'Hop now, sizzle never', 'Crispy edges only']); Jokes.lines('clear worm', ['He wasn\'t even hungry', 'Smells like worm in here', 'Bad breath, big heart']);
Jokes.lines('clear pier', ['Fishing lines: dodged', 'Somebody dropped an ice cream', 'The pelican ducked']); Jokes.lines('clear planeBanner', ['Read it later', 'Romance: dodged', 'The pilot spilled coffee']); Jokes.lines('clear coaster', ['No photo at the end', 'Arms up! Not you.', 'Somebody\'s hat went the other way']); Jokes.lines('clear whale', ['Blowhole: avoided', 'Biggest speed bump yet', 'He\'s smiling. Probably.']);
Jokes.lines('butter', ['Smoother than your launch', 'The grass didn\'t even bend', 'Your knees sent flowers', 'Somebody got that on video, right?', 'Textbook. Which textbook?', 'Soft as a biscuit', 'An egg would have survived']);
Jokes.lines('landed', ['Both feet, same zip code', 'Upright counts double', 'Close to the truck, even', 'Ran it out like you meant it', 'Good enough for the logbook', 'Only one knee has notes', 'A landing with witnesses']);
Jokes.lines('thump', ['You\'re an inch shorter', 'Your spine wants the manual', 'The windsock looked away', 'That\'s one way to stop', 'Somewhere a seismograph twitched', 'Arrived. Let\'s say arrived.', 'Ice first, then stories']);
Jokes.lines('finish', ['Put it in the logbook. Twice.', 'Pancakes are on you', 'Legend, by local standards', 'You flew. The bugs didn\'t make it.', 'Same time tomorrow, wind permitting', 'Everyone clapped. The dog clapped.', 'Mission: technically accomplished', 'Now pack it all up again', 'Delivered. Slightly dented.', 'Home by dark. Barely.']);
Jokes.lines('pilot', ['Is my wing on backwards?', 'Seen a field around here?', 'Tell my dog I love him', 'My prop is new! It was!', 'You\'ve got a bug right there', 'Don\'t follow me, I\'m lost', 'I only came out to test it', 'Radio\'s dead. HELLO!', 'I\'ve got sandwiches!', 'Did you hear a clunk?', 'Pancakes at nine!', 'Which way is down again?', 'My strobe cost more than my car', 'First flight! Is this bad?', 'I packed for winter! It\'s hot!', 'Nice helmet! Same store!', 'I thought YOU had the map', 'Back in ten minutes, I said. Yesterday.']);
Jokes.lines('gator', ['Lunch just left', 'I only wanted a photo', 'You dropped something. Come get it.', 'I\'m a log. Come closer.', 'Two drumsticks, no waiting', 'Low-fat? Pass.', 'You\'ll be back']);
Jokes.lines('deer', ['I liked it better before Tuesday', 'Is that one okay?', 'Quick, look natural', 'We talked about this, Kevin', 'I\'m telling the herd', 'That\'s not a bird, Linda', 'Headlights I can handle']);
Jokes.lines('geese', ['Who invited the loud one?', 'It\'s drafting us!', 'Same formation, more cardio', 'That\'s the biggest duck I\'ve seen', 'Honk if you\'re lost', 'Are we there yet?', 'New guy brought a leafblower']);
Jokes.lines('cow', ['This is my me-time', 'Sunscreen, please. The nose.', 'I have a pasture at home', 'You didn\'t see a cow', 'Do you mind? Bubble bath.', 'Udderly relaxed']); Jokes.lines('monster', ['No photos', 'It\'s always foggy when I try to leave', 'My agent said lie low', 'You\'re not real either', 'Do I have something in my teeth?']);
Jokes.lines('fishing', ['It was THIS big before you came', 'That was my lucky cast!', 'You owe me a trout', 'I told my wife it\'d be quiet', 'Caught a boot! Is it yours?', 'Could you go be loud upstream?']); Jokes.lines('sailing', ['You\'re stealing my wind!', 'Do you have a snorkel for that?', 'Ahoy! Whatever you are!', 'I call that cheating', 'My other sail has no motor!', 'Red right returning! Or left!']);
Jokes.lines('dog butter', ['I fetched you a stick. You earned it.', 'Tail status: maximum', 'You may live here now']); Jokes.lines('dog landed', ['You smell like gasoline. I like it.', 'I waited the WHOLE time', 'Is it dinner? It\'s dinner.', 'Did you bring me a goose?']); Jokes.lines('dog thump', ['I have done that off the couch', 'I heard a clunk. Was it you?', 'Do you want my blanket?']); Jokes.lines('dog crash', ['I can lick that better', 'Again! Do it again!', 'I will get help. After this nap.', 'Is that a toy now?']);
Jokes.crashes('stall', [['Forgot the flying part', 'Both toggles all the way down is a parking brake. Hands up sooner.'], ['Gravity called', 'It got through. Don\'t hold both toggles. Pull, count to one, let go.'], ['You squeezed too hard', 'Wings are like cats. Hands up sooner.'], ['Paused in midair', 'There is no pause in midair. Hands up before the wing stops flying.']]);
Jokes.crashes('collapse', [['Fitted sheet', 'Nobody can fold one, except your wing, just now. Hands up and let it reopen.'], ['Taco night', 'The wing did the shell. Hands up, then steer once it\'s round again.'], ['Wing took a nap', 'Ease off and it wakes up. Hands up, count to one, then steer.'], ['Umbrella in a storm', 'Swing with the turn, not against it, and stay off the brakes on speed bar.']]);
Jokes.crashes('bank', [['Wingtip first', 'Bold. Save the steep turns for up high.'], ['The horizon was right there', 'It goes sideways when you\'re about to crash. Level out sooner.'], ['Parallel parking', 'Level the wing before you get near the ground.'], ['Gardening', 'You\'ve turned the soil nicely. Next time, stop turning sooner.']]);
Jokes.crashes('hard', [['Shorter by an inch', 'Pull both toggles just before touchdown to soften it.'], ['Express elevator', 'It stops at every floor, including this one. Level out before you land.'], ['You found the ground', 'It was where you left it. Come down gently and flare.'], ['Crater, party of one', 'Come out of the dive higher up, then flare.']]);
Jokes.crashes('fast', [['Legs: not found', 'They\'re back there. Pull both toggles to slow down first.'], ['Speed limit: jogging', 'Pull both toggles before you land, and your feet can keep up.'], ['Chin landing', 'Technically three points. Pull both to slow down before your feet touch.']]);
Jokes.crashes('splash', [['Certified submarine', 'Stay level near the water and your feet drag on their own.'], ['Man overboard. Board overboard.', 'Hands off near the water, and don\'t turn low.'], ['The rice bag won\'t fit a motor', 'Stay level near the water. Electronics prefer it.'], ['Took the scenic way down', 'Come in shallow and level, and you\'ll skim it.'], ['A duck looked away', 'Even ducks flare. Stay level near the water.']]);
Jokes.crashes('landing', [['You were SO close', 'You were done! Pull both toggles just before your feet touch.'], ['Style: 10. Landing: no.', 'Pull both just before touchdown, and hold.'], ['The dog has questions', 'So do your knees. Pull both just before touchdown, and hold.'], ['The onlookers lost a bet', 'Pull both toggles just before touchdown and don\'t let go.']]);
Jokes.crashes('pylon', [['Cone of silence', 'It heard you coming. Follow the diamonds around it.'], ['Traffic school', 'Lesson one: go around the orange thing. The diamonds show you how.'], ['Air race, minus the air', 'Follow the diamonds, and start each turn sooner.'], ['It never even moved', 'You did. Follow the diamonds around it.']]);
Jokes.crashes('rock', [['Rock concert', 'One night only. Follow the diamonds around it.'], ['Rock, paper, scissors, you', 'The diamonds go around for a reason.'], ['Skipped like a stone', 'Into a stone. Follow the diamonds around it.']]);
Jokes.crashes('bridge', [['Rush hour', 'You\'re blocking both lanes. Pull both early, then let go fast to dive under.'], ['Built 1931. Dented today.', 'Pull both early, then let go fast to dive under it.'], ['Under. The word was under.', 'Pull both early, then let go fast. Letting go is the dive.']]);
Jokes.crashes('wire', [['Your hair looks great', 'Pull both toggles about a second before the wire to hop over it.'], ['Bird seat, taken', 'Pull both about a second before the wire to hop over it.'], ['Shocking', 'We had to. Pull both about a second before the wire.']]);
Jokes.crashes('snag', [['Hello, squirrel', 'It\'s his house. Follow the diamonds around the trees.'], ['Leaf it alone', 'Follow the diamonds around the trees.']]); Jokes.crashes('monster', [['It says you hit IT', 'Its lawyer is a duck. Follow the diamonds around it.'], ['Proof at last', 'It\'s stuck to your wing. Follow the diamonds around it.']]);
Jokes.crashes('pilot', [['Now you\'re best friends', 'Tied together, in fact. Give other wings plenty of room.'], ['Right of way? Wrong of way.', 'Follow the diamonds around other pilots.'], ['Two wings, zero flying', 'Follow the diamonds around other pilots.']]);
Jokes.crashes('gator', [['Snack time', 'Yours was better than his. Follow the diamonds around him.'], ['He just wanted to talk', 'With his mouth full. Follow the diamonds around him.']]);
Jokes.crashes('flamethrower', [['Your reserve says hi', 'It works! The wing doesn\'t. Follow the diamonds around the fire.'], ['Wing: medium. You: rare.', 'Fires rest between bursts. Follow the diamonds around them.'], ['Warranty: void', 'Fires rest between bursts. Follow the diamonds around them.']]);
Jokes.crashes('fireArch', [['New wing smell. Burnt.', 'Pull both early, then let go fast to dive under. Water puts a fire out, if you can reach it.'], ['Smells like bacon', 'It\'s nylon. Pull both early, then let go fast to dive under the flames.'], ['Reserve: tested', 'Pull both early, then let go fast to dive under the flames.']]);
Jokes.crashes('fireLine', [['Campfire story', 'You\'re the scary part. Pull both about a second before the flames.'], ['It was a short barbecue', 'Pull both about a second before the fire to hop over it.'], ['The reserve got its big day', 'Pull both about a second before the flames to hop over them.']]);

// Now and then, when nothing else is going on: something about what you just did, something about this place, or just a thought
{
  let next = 14, was = null, due = null, run = 0, got = 0, spare = null, bar = 0, feet = 0, old = 0, crashed = false, level = '';
  const soon = (key, wait = 1.2, chance = 1) => { if (was && Math.random() < chance) due = { key, at: was.time + wait, until: was.time + wait + 5 }; };
  const COOL = {}, once = key => { if (was.time < (COOL[key] || 0)) return false; COOL[key] = was.time + 45; return true; };
  News.on('start', () => { due = null; run = got = bar = feet = 0; spare = null; for (const k in COOL) delete COOL[k]; });
  News.on('crash', () => { crashed = true; }); News.on('menu', () => { crashed = false; });
  News.on('gem', () => { run++; if (was) got = was.time; if (run >= 26 && was && once('streak')) { run = 0; soon('streak', 0.8); } });
  News.on('flight', ({ event }) => { if (!was || was.ground) return; if ((event === 'recovered' || event === 'reopened') && once('phew')) soon('phew'); if (event === 'barrel' && once('showoff')) soon('showoff', 2); });
  Jokes.tick = s => {
    if (s !== was) { was = s; old = s.time; next = s.time + 17 + Math.random() * 6; level = globalThis.sendIt?.course?.id || ''; if (crashed) { crashed = false; due = { key: 'again', at: s.time + 6, until: s.time + 30 }; } }
    const dt = Math.max(0, Math.min(0.1, s.time - old)); old = s.time; if (s.ground || s.fire || s.out) return;
    bar = s.bar > 0.5 ? bar + dt : 0; if (bar > 5 && once('fast')) soon('fast', 0); feet = s.skim ? feet + dt : 0; if (feet > 2.5 && once('feet')) soon('feet', 0.5);
    const C = globalThis.sendIt?.course, at = globalThis.sendIt?.input?.guide?.s; if (C && at && s.time - got > 10) { let gone = 0; for (const g of C.gems) if (g.s < at && g.s > at - 90) gone++; if (gone > 6 && once('missed')) { got = s.time; soon('missed', 0); } }
    if (due && s.time > due.until) due = null;
    if (due && s.time > due.at) { if (sendIt.quip(due.now ||= Jokes.line(due.key), 2.4)) { due = null; next = Math.max(next, s.time + 9); } return; }
    if (s.time > next) { const here = 'quiet ' + level; spare ||= Jokes.line(Jokes.has(here) && Math.random() < 0.35 ? here : 'quiet'); if (sendIt.quip(spare, 2.6)) { spare = null; next = s.time + 17 + Math.random() * 11; } else next = s.time + 0.8; }
  };
}
