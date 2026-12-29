// node features.js level mode=normal|polite|engine wing [dir]: the robot, with the engine quitting at every possible spot in turn, or hopping over the neighbors
(async()=>{const [level,mode,wing,dir='/tmp/t/all',flare='good',step='4']=process.argv.slice(2);const {page,errors,close}=await require('./browser.js')(dir);
const r=await page.evaluate(([l,w,mode,flare,step])=>{window.__hold=1;window.__nodraw=1;Progress.merge({finished:{river:1}});const key=(code,d)=>document.body.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code,bubbles:true})),out=[];
let ev=[];News.on('closecall',o=>ev.push('close'+o.chain));News.on('neighbor',o=>ev.push(o.nice?'NICE':'buzzed'));News.on('engine out',()=>ev.push('out@'+Math.round(sendIt.input.guide.s)));News.on('engine landing',o=>ev.push(o.how));News.on('engine back',()=>ev.push('back@'+Math.round(sendIt.input.guide.s)));News.on('crash',o=>ev.push('CRASH '+o.why));
const R=Math.random;
const fly=(pick,to)=>{ev=[];Engine.always=mode==='engine';Math.random=R;if(pick!=null)Math.random=()=>pick;sendIt.play(l,w);const C=sendIt.course,said=[];let at=null,s=sendIt.state;sendIt.advance(1/60);
if(pick!=null){Math.random=R;const sp=C.points.reduce((a,b)=>Math.abs(b.s-(Engine.spot-70))<Math.abs(a.s-(Engine.spot-70))?b:a);Object.assign(s,{ground:false,up:true,rise:1,x:sp.x,y:sp.y,z:sp.z,heading:sp.heading,speed:s.wing.speed,air:20,climbAngle:0})}
const start=Engine.spot;let backAt=null,line=null;
for(let i=0;i<260*30&&sendIt.mode==='fly';i++){const m=document.getElementById('msg').textContent;const G=C.follow(s.x,s.z,at);at=G.at;const nb=mode==='polite'&&C.obstacles.find(o=>o.type==='neighbor'&&!o.met&&o.s-G.s>0&&o.s-G.s<s.speed*1.5);said.push(m);
let both=said[Math.max(0,said.length-12)].startsWith('NOW');if(s.out)both=flare==='none'?false:both&&s.out.act!=='climb'||(s.out.act==='down');if(nb)both=nb.s-G.s>s.speed*.35;
const to2=C.gems.find(d=>d.s>G.s+14)||C.points.find(p=>p.s>G.s+14)||C.points.at(-1);let e=Math.atan2(to2.x-s.x,-(to2.z-s.z))-s.heading;e=Math.atan2(Math.sin(e),Math.cos(e));e=Math.max(-.6,Math.min(.6,e*1.2))-s.bank-s.bankRate*.45;
key('KeyA',both||e<-.1);key('KeyD',both||e>.1);const a=s.out?.act;sendIt.advance(1/30);if(a==='climb'&&!s.out)line=(G.y-s.y).toFixed(1);if(s.crashed||pick!=null&&start!=null&&G.s>start+300)break}
return (pick!=null?Math.round(start)+' ':'')+ev.join(' ')+(line?' below '+line:'')+' | '+document.getElementById('score').textContent};
if(mode==='engine'){sendIt.play(l,w);const n=Engine.spots(sendIt.course,sendIt.state.wing).length;out.push('spots '+n);for(let i=0;i<n;i+=+step)out.push(fly((i+.5)/n))}else out.push(fly());return out},[level,wing,mode,flare,step]);
console.log('== '+[level,mode,wing,flare].join(' ')+'\n'+r.join('\n'));if(errors.length)console.log(errors.slice(0,3).join('\n'));await close()})()
