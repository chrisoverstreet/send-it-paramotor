// Flies the mountain drop on every wing: ears held from `late` seconds after the call until the last ring.
require('./load.js')(process.argv[2]);
const C=COURSES.mountains(),d=C.drops[0];console.log('drop',d.s|0,d.end|0,d.rings.map(r=>[r.z|0,r.y.toFixed(0)].join(':')).join(' '),'base rings',C.rings.length);
for(const w of Object.values(GEAR.wings))for(const m of [Object.values(GEAR.motors)[0],Object.values(GEAR.motors)[2]])for(const late of [-1,0,.5,1,1.6,99])for(const steer of [1,0]){
 const p=C.points.find(p=>p.s>d.s-80),s=Flight.create(w,m,{x:p.x,y:p.y,z:p.z,heading:p.heading});s.air=10;let at=C.points.indexOf(p),got=[],back=0,min=99,maxsink=0,t0=null,vmin=99,vmax=0,ev=[];
 for(let t=0;t<40;t+=1/120){const g=C.follow(s.x,s.z,at);at=g.at;const v=s.speed;if(t0==null&&g.s>d.s-v*1)t0=t;const ears=t0!=null&&t>t0+1+late&&g.s<d.last+2;
  g.y=Math.max(g.y,C.surface(s.x,s.z)+8);g.assist=C.assist(g.s,v);g.ears=C.earsAt(g.s);
  const to=C.points[Math.min(C.points.length-1,at+2)];let e=Math.atan2(to.x-s.x,s.z-to.z)-s.heading;e=Math.atan2(Math.sin(e),Math.cos(e));e=steer*(Math.max(-.6,Math.min(.6,e*1.2))-s.bank-s.bankRate*.4);
  const o=Flight.pilot(s);Flight.step(s,{left:Math.max(0,-e),right:Math.max(0,e),shift:0,throttle:Flight.autoThrottle(s,g.y,g.slope),guide:g,ears},1/120,C.surface,C.wet);const me=Flight.pilot(s);if(s.event)ev.push(s.event);
  for(const r of d.rings){const f=q=>(q.x-r.x)*Math.sin(r.a)-(q.z-r.z)*Math.cos(r.a);if(f(o)<=0&&f(me)>0)got.push(Math.hypot(me.x-r.x,me.y-r.y,me.z-r.z).toFixed(1));}
  min=Math.min(min,s.y-C.surface(s.x,s.z));maxsink=Math.max(maxsink,s.sink);vmin=Math.min(vmin,v);vmax=Math.max(vmax,v);if(!back&&g.s>d.last+5&&Math.abs(s.y-g.y)<2)back=g.s;if(s.crashed||g.s>d.end+60)break;}
 console.log(w.name.padEnd(13),m.torque,'late',late,steer?'steer':'hands off','| ring misses',got.join(' '),'| lowest',min.toFixed(0),'sink',maxsink.toFixed(1),'speed',vmin.toFixed(0)+'-'+vmax.toFixed(0),'back on line +'+(back-d.last|0),s.crashed?'CRASH '+s.why:'',ev.join());}
