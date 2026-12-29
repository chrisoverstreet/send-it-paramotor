// Can't listen, so measure: how loud every sound and the music come out (0 to 1), and that mute and pause go silent.
(async()=>{const {page,errors,close}=await require('./browser.js')(process.argv[2]);await page.evaluate(()=>{window.__nodraw=1});await page.mouse.click(400,30);await page.waitForTimeout(300);
const r=await page.evaluate(async()=>{const ac=Sound.ac,wait=ms=>new Promise(k=>setTimeout(k,ms));if(!ac)return'no audio';const out={state:ac.state};
// tap everything that reaches the speakers
const an=ac.createAnalyser();an.fftSize=2048;const link=AudioNode.prototype.connect;const buf=new Float32Array(2048);out.library={};
for(const name in Sound.library){const oc=new OfflineAudioContext(1,44100*2.6,44100),nb=oc.createBuffer(1,88200,44100),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;out.library[name]=0}
// Real-time: play each in turn and record the peak through a tapped destination
return out});console.log(r.state||r);
const res=await page.evaluate(async()=>{const wait=ms=>new Promise(k=>setTimeout(k,ms)),ac=Sound.ac,an=ac.createAnalyser();an.fftSize=4096;Sound.n.tone;const b=new Float32Array(4096),o=[];
const peak=async ms=>{let p=0;const end=performance.now()+ms;while(performance.now()<end){an.getFloatTimeDomainData(b);for(const x of b)p=Math.max(p,Math.abs(x));await wait(25)}return +p.toFixed(2)};window.__tap.connect(an);
o.push('music '+await peak(2500));for(const n in Sound.library){Sound.play(n);o.push(n+' '+await peak(420))}
sendIt.play('river');o.push('takeoff run '+await peak(2500));document.body.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyP',bubbles:true}));await wait(150);o.push('paused:'+ac.state);document.getElementById('resume').click();await wait(200);o.push('resumed:'+ac.state);Sound.set(false);await wait(100);o.push('muted:'+ac.state);Sound.set(true);await wait(150);o.push('on:'+ac.state);return o.join(' | ')});
console.log(res,errors.join('\n')||'no errors');await close()})()
