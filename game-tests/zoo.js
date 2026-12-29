// Photographs obstacles up close, as the player sees them. node zoo.js <level> <gameFolder> <out> [type,...]
(async()=>{const [level,dir,out,only]=process.argv.slice(2),{page,errors,close}=await require('./browser.js')(dir,{width:560,height:315});
const n=await page.evaluate(l=>{window.__hold=1;window.__nodraw=1;sendIt.play(l);return sendIt.course.obstacles.map(o=>o.type)},level);let shots=[];
for(let i=0;i<n.length;i++){if(only&&!only.split(',').includes(n[i]))continue;const f=`${out}/zoo-${i}-${n[i]}.jpg`;
const d=await page.evaluate(i=>{const C=sendIt.course,o=C.obstacles[i],s=sendIt.state,h=o.heading;sendIt.world.stage.reset();const secs=o.kind||o.type==='pilot'?1.6:1.3;let t=.2;const v=10;for(let d=v*9;d>v*secs;d-=v/60){t+=1/60;const p=C.points.reduce((a,b)=>Math.abs(b.s-(o.s-d))<Math.abs(a.s-(o.s-d))?b:a);Object.assign(s,{ground:false,up:true,rise:1,x:p.x,y:p.y,z:p.z,heading:p.heading,speed:v,time:t,bank:0});sendIt.world.stage.move(t);Comic.animate(1/60,{position:{x:s.x,y:s.y,z:s.z}})}
window.__nodraw=0;sendIt.world.draw(s,.001,true);const r=document.getElementById('view').toDataURL('image/jpeg',.85);window.__nodraw=1;return r},i);require('fs').writeFileSync(f,Buffer.from(d.split(',')[1],'base64'));shots.push(f)}
console.log(shots.join('\n'),errors.slice(0,4).join('\n')||'no errors');await close()})()
