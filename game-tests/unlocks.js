// Points, unlocks, saving and the picker, end to end. node unlocks.js [gameFolder]
(async()=>{const {page,errors,close}=await require('./browser.js')(process.argv[2]);const ok=(n,v)=>console.log(v?'ok  ':'FAIL',n);
const r=await page.evaluate(async()=>{const o={},$=i=>document.getElementById(i),hit=q=>document.querySelector(q).click();window.__nodraw=1;window.__hold=1;const news=[];News.on('player',()=>news.push('player'));News.on('progress',()=>news.push('progress'));
if(!LEVELS.mountains)addLevel('mountains',{...LEVELS.river,id:'mountains',name:'Test peak',order:2,fly:'Fly the peak',course:LEVELS.river.course});
o['the menu opens on the home screen']=$('start').classList.contains('home')&&$('page-pilot').hidden&&$('page-fly').hidden;
hit('#tab-pilot');hit('#faces [data-id=gerald]');hit('#helmets [data-id="#ee7fa4"]');$('nameBox').value='  Captain <b>Honkington the Third';$('nameBox').oninput();
const p=Player.get();o['pilot, color and a tidy 16-letter name are kept']=p.avatar==='gerald'&&p.helmet==='#ee7fa4'&&p.name==='Captain bHonking'&&sendIt.world.pilot.who.name==='Gerald';
hit('#tab-fly');o['second level starts locked']=!Progress.levelOpen('mountains')&&$('levels').querySelector('[data-id=mountains]').className==='shut';hit('#levels [data-id=mountains]');o['a locked level cannot be flown']=$('fly').textContent==='Fly the river';
hit('#tab-gear');hit('#wings [data-id=weekend]');o['a locked wing can only be looked at']=sendIt.state.wing.name==='Long Weekend'&&JSON.parse(localStorage.getItem('sendit-wing'))!=='weekend'&&/Opens in/.test($('specs').textContent);hit('#tab-fly');o['leaving puts your own wing back']=sendIt.state.wing.name==='Pudding';
const a=Progress.land({level:'river',score:4990,finished:false});o['a crash still earns points']=a.gear.length===0&&!a.level&&Progress.get().points===4990;
const b=Progress.land({level:'practice',score:9999,finished:true});o['practice earns nothing']=!b.counts&&Progress.get().points===4990;
sendIt.play('river','pudding','leafblower');const s=sendIt.state,e=sendIt.course.points.find(p=>p.s>=sendIt.course.finishS-5);Object.assign(s,{ground:false,up:true,x:e.x,y:e.y,z:e.z,heading:e.heading,speed:10});const key=(c,d)=>document.body.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,bubbles:true}));key('KeyA',1);for(let i=0;i<3;i++)sendIt.advance(.05);key('KeyA',0);for(let i=0;i<900&&sendIt.mode==='fly';i++)sendIt.advance(.05);
o['finishing opens the next level and a wing']=sendIt.mode==='crash'&&/Test peak|Mountain pass/.test($('unlocked').textContent)&&/Long Weekend/.test($('unlocked').textContent)&&!$('onward').hidden&&Progress.gearOpen('weekend');
$('onward').click();for(let k=0;k<300&&sendIt.mode!=='fly';k++)await new Promise(q=>setTimeout(q,10));o['the next level starts from the results']=sendIt.course.id==='mountains'&&sendIt.mode==='fly';$('toMenu').click();
o['the leaderboard hears about changes']=news.includes('player')&&news.includes('progress');
const m=Progress.merge({points:100,finished:{dunes:1},gear:['badidea'],flights:1});o['merging keeps the best of both']=m.points>=5000&&m.finished.dunes&&m.finished.river&&m.gear.includes('badidea')&&m.gear.includes('weekend');
for(let i=0;i<7;i++)document.querySelector('#start h1').click();o['seven taps on the title open everything']=Progress.gearOpen('complaint');return o});
for(const k in r)ok(k,r[k]);await page.reload();await page.waitForFunction(()=>window.sendIt);ok('it is all there after a reload',await page.evaluate(()=>Player.get().avatar==='gerald'&&Progress.get().finished.river===1&&!Player.isNew&&document.getElementById('start').classList.contains('home')));
console.log(errors.length?errors.join('\n'):'no page errors');await close()})()
