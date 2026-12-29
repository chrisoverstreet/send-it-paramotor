// Which pilot names are allowed. This is the one list: rooms.js uses it for group flights, and database/make-names.js turns it into
// names.sql for everything else (leaderboards, friends, share links, ghosts). The two must always agree: names-check.js in game-tests/online compares them.
// To block or free a word, change it here, run make-names.js, run names.sql on the database, then publish.

// Blocked anywhere in a word, however it's spaced out
export const PART = `fuck fucc fukk phuck motherf cunt nigger nigga niggr niglet faggot fagget retard libtard tranny whore bitch
asshole arsehole asswipe assfuck assmunch butthole dickhead dickface dickless suckmydick suckmycock suckmyballs bigdick smalldick mydick yourdick dicksuck cocksuck cockhead suckcock bigcock mycock
bullshit shithead shitface shithole shitbag shitstain shitty shitter shitlord dipshit batshit apeshit horseshit eatshit slutty
pornhub pornstar pornsite pornograph blowjob handjob rimjob footjob cumshot cumdump cumslut jizz dildo masturbat ejaculat gangbang deepthroat buttplug buttsex analsex phonesex bukkake creampie fleshlight upskirt fellatio
cunnilingus clitoris orgasm nympho vagina vulva pussy penises mypenis bigpenis titties bigtits mytits nicetits poontang schlong splooge fingerbang circlejerk jerkoff jackoff carpetmunch fudgepack muffdiv goldenshower doggystyle
hitler himmler goebbels siegheil heilhit neonazi swastika whitepower killjews gasthejews binladen kukluxklan holocaust
wetback raghead towelhead sandnig jigaboo jiggaboo porchmonkey beaner zipperhead pickaninny shemale bulldyke
pedophil paedophil pedobear childmolest molester daterap rapeyou bestiality beastiality necrophil zoophil jailbait nambla
killyourself killurself killyoself hangyourself neckyourself
vaffanculo hurensohn arschloch hijodeputa pendejo maricon gilipollas encule filsdepute caralho wichser`.split(/\s+/);
// Blocked only as a word of its own (or with an s), because it also sits inside real names and words: Akshita, Therapist, Siriporn, Draper
export const WHOLE = `shit sht shite nazi kike pedo paedo fag fagg fck fuk fuq fuc fux btch cnt ngger sshole slut twat wank wanker cock penis dickpic porn porno pron rapist rape raper rapey raping molest incest
tits titty boob anal anus clit cum milf hentai horny orgy sperm felch fisting sodomy sodomize queef sex skank thot spastic cuck incel
spic spick coon gook chink paki nigg nig negroid darkie trannie homo lesbo kkk jihadi kys kms gtfo stfu mofo
puta puto mierda cabron joder chinga pinche culero putain salope connard connasse merde fotze scheisse cazzo stronzo minchia puttana buceta foda kurwa blyat cyka pizda pidor`.split(/\s+/);
// Real words that have a blocked one inside
export const FINE = 'scunthorpe octopussy pussycat pussywillow pussyfoot'.split(' ');

// Letters from other alphabets that look like ours (accents are taken off first), and the digits and letters people swap in
export const LIKE = ['АаВвЕеЗзІіЇїЈјКкМмНнОоРрСсТтУуХхЅѕԁԛԝгпиғһӏΑαΒβΕεΖζΗηΙιΚκΜμΝνΟοΡρΤτΥυΧχωıøØłŁđĐæßþɑɡɩʀѵցսոօհɴ', 'aabbee33iiiijjkkmmhhooppccttyyxxssdqwrnnfhlaabbeezznniikkmmnnooppttuuxxwioollddasbagirvgunohn'];
const SWAP = { a: '[a4]', b: '[b8]', e: '[e3]', g: '[g69]', i: '[i1l]', l: '[l1]', o: '[o0]', s: '[s5]', t: '[t7]', u: '[uv]', z: '[z2]' };

// The rules as one pattern. A letter may be repeated (fuuuck), but in a whole word only three times or more, so Rappe stays fine. A word may be spaced out if it starts and ends where the name's own words do,
// so "fu ck" is caught but "Orbit Chris" isn't; a whole word only letter by letter (s h i t).
export const pattern = (part, whole) => {
  const letters = w => [...w].map(c => (SWAP[c] || c) + '+'), few = w => [...w].map(c => { const s = SWAP[c] || c; return `${s}(?:${s}${s}+)?`; }), any = '[^a-z0-9]*', gap = '[^a-z0-9]+', from = '(?<![a-z0-9])', to = '(?![a-z])';
  return [...part.map(w => letters(w).join('')), ...part.map(w => from + letters(w).join(any) + to), ...whole.map(w => `${from}(?:${few(w).join('')}|${letters(w).join(gap)})[sz5]*${to}`)].join('|');
};
const BAD = new RegExp(pattern(PART, WHOLE)), fine = new RegExp(FINE.join('|'), 'g'), like = new Map([...LIKE[0]].map((c, i) => [c, LIKE[1][i]]));
// A name as the rules read it: plain small letters and digits, OrbitChris as two words, and numbers on their own left out
export const plain = tidy => [...tidy.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')].map(c => like.get(c) ?? c).join('').replace(/(?<=[a-z]{3})(?=[A-Z][a-z]{2})/g, ' ').replace(/[A-Z]/g, c => c.toLowerCase())
  .replace(fine, ' ').replace(/(?<![a-z0-9])[0-9]+(?![a-z0-9])/g, ' ');
export const rude = tidy => BAD.test(plain(tidy)) || /(?<![0-9])14[^a-z0-9]?88(?![0-9])/i.test(tidy);

// Letters, digits, spaces and . _ ' - only, 16 at most. '' for a name that isn't allowed.
export const cleanName = raw => {
  const tidy = String(raw ?? '').slice(0, 80).replace(/[^\p{L}\p{N} ._'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim();
  return /[\p{L}\p{N}]/u.test(tidy) && !rude(tidy) ? tidy : '';
};
