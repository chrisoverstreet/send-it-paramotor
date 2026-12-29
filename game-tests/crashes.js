// Film strips of each kind of crash. node crashes.js <level> <gameFolder> <out> why,why
(async()=>{const [level,dir,out,whys]=process.argv.slice(2),{page,errors,close}=await require('./browser.js')(dir,{width:420,height:236});
for(const why of whys.split(',')){const pics=await page.evaluate(([l,why])=>{window.__hold=1;window.__nodraw=1;sendIt.play(l);const C=sendIt.course,s=sendIt.state,o=C.obstacles.find(o=>o.type===why)||C.gates.find(g=>g.type===why)||{s:why==='splash'?1000:200,home:{}};
const p=C.points.reduce((a,b)=>Math.abs(b.s-o.s+(o.home&&o.side?14:1))<Math.abs(a.s-o.s+(o.home&&o.side?14:1))?b:a),pics=[];Object.assign(s,{ground:false,up:true,rise:1,x:p.x+(o.side||0)*Math.cos(p.heading),y:o.home?.base!=null?Math.max(2,Math.min(p.y,o.base+3)):p.y,z:p.z,heading:p.heading,speed:10.5,time:1});
if(why==='splash'||why==='hard'){s.y=C.surface(s.x,s.z)+.6;s.crashed=true;s.why=why;}
for(let i=0;i<240&&!s.crashed;i++){sendIt.input.left=sendIt.input.right=0;Object.assign(s,{x:s.x+Math.sin(s.heading)*.2,z:s.z-Math.cos(s.heading)*.2});sendIt.advance(1/60)}
const res=s.why||'none';for(let k=0;k<6;k++){for(let i=0;i<20;i++)sendIt.world.draw(s,1/60);window.__nodraw=0;sendIt.world.draw(s,.0001);pics.push(document.getElementById('view').toDataURL('image/jpeg',.85));window.__nodraw=1}
return [res,...pics]},[level,why]);console.log(why,'->',pics[0]);pics.slice(1).forEach((d,i)=>require('fs').writeFileSync(`${out}/c-${whys.split(',').indexOf(why)}-${i}.jpg`,Buffer.from(d.split(',')[1],'base64')))}
console.log(errors.slice(0,3).join('\n')||'no errors');await close()})()
