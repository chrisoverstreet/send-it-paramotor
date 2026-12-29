// The first flight flown by clumsy hands: every line should end 'ok'. node first-clumsy.js [gameFolder]
(async()=>{const {page,errors,close}=await require('./browser.js')(process.argv[2]);
const r=await page.evaluate(()=>{window.__hold=1;window.__nodraw=1;const key=(c,d)=>document.body.dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c,bubbles:true}));
const P={hands_off:()=>[0,0],left_held:()=>[1,0],right_held:()=>[0,1],slow_swap:t=>Math.sin(t*1.1)>0?[1,0]:[0,1],fast_swap:t=>Math.sin(t*3)>0?[1,0]:[0,1],taps:t=>t%4<.7?[1,0]:t%4>2&&t%4<2.7?[0,1]:[0,0],long_taps:t=>t%6<1.6?[1,0]:t%6>3&&t%6<4.6?[0,1]:[0,0],both_held:()=>[1,1],both_pump:t=>t%3<1?[1,1]:[0,0]};
const out=[];for(const [n,f] of Object.entries(P)){sendIt.play('river','pudding','leafblower','first');let t=0;while(sendIt.mode==='fly'&&t<200){t+=1/30;const [a,b]=f(t);key('KeyA',a);key('KeyD',b);sendIt.advance(1/30)}key('KeyA',0);key('KeyD',0);const s=sendIt.state;out.push([n,t.toFixed(0)+'s',s.crashed?'crash '+s.why:'ok',Math.round(s.z),document.getElementById('score').textContent].join(' '))}return out});
console.log(r.join('\n'),errors.join('\n'));await close()})()
