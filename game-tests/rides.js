// every rider, slow and fast player: dry ground, clear of standing things
(async()=>{await Promise.all(['flyin','beach','farm','canyon'].map(async l=>{const {page,errors,close}=await require('./browser.js')(process.argv[2]);
console.log(l,await page.evaluate(l=>{window.__hold=1;window.__nodraw=1;const bad={};let n=0;for(const len of ['classic','short','long'])for(const v of [7,10,15]){sendIt.play(l,undefined,undefined,len);const C=sendIt.course,s=sendIt.state,R=C.obstacles.filter(o=>o.type==='ride');
for(const o of R){n++;sendIt.world.stage.reset();sendIt.world.stage.leg(o.leg||0);let t=.2;for(let d=o.s-100;d<o.s+110;d+=v/15){t+=1/15;const p=C.points.reduce((a,b)=>Math.abs(b.s-d)<Math.abs(a.s-d)?b:a);Object.assign(s,{ground:false,up:true,x:p.x,y:p.y,z:p.z,heading:p.heading,speed:v,time:t});sendIt.world.stage.move(t);
const ahead=d-o.s;const tag=len+' '+o.on+o.home.z.toFixed(0)+' ';if(!isFinite(o.x+o.z+o.base+o.yaw))bad[tag+'NaN']=1;if(C.wet(o.x,o.z)||o.base<1)bad[tag+'wet '+o.base.toFixed(1)]=1;
for(const q of C.obstacles)if(!/^ride$/.test(q.type)&&(q.leg||0)===(o.leg||0)&&q.r>0&&Math.abs(q.base-C.height(q.x,q.z))<3&&Math.hypot(q.x-o.x,q.z-o.z)<q.r+1.5)bad[tag+q.type]=1;
for(const g of C.gates)if((g.leg||0)===(o.leg||0)&&Math.hypot(g.x-o.x,g.z-o.z)<9)bad[tag+'gate '+g.name]=1;}}}return n+' '+JSON.stringify(Object.keys(bad))},l),errors.join('\n'));await close()}))})()
