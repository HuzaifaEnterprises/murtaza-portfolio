/* Makes the pictures of the rooms for still.js from the real 3D office, with empty screens, and spots.json with the places of the screens.
   Run it again when a room looks different, and raise V in still.js: node make.cjs <harness> <out folder>, where the harness opens /brain with sample data (see README, "Without 3D"). */
const h=require(process.argv[2]),fs=require('fs'),out=process.argv[3],SIZE={wide:[1500,680],mid:[1200,880],tall:[600,1230]};
const part=process.argv[4];
(async()=>{const s=part,[w,hh]=SIZE[s],p=await h.open(w,hh+52,{hour:10,q:'?full',dpr:1}),spots={};
await p.evaluate(()=>brainScene.ready.then(()=>0));
await p.evaluate(()=>{const e=(c,w,h)=>{c.fillStyle='#F2F0E9';c.fillRect(0,0,w,h)};for(const k in HUB.draw)HUB.draw[k]=e});
await p.addStyleTag({content:'.rcard,.hot,.say,.veil3{display:none!important}.stage.cut canvas{animation:none!important}'});
for(const id of await p.evaluate(()=>BRAIN_ROOMS.map(r=>r.id))){
  await p.evaluate(id=>{brainScene.pause();brainScene.enter(id,()=>{});brainScene.fetch(id)},id);await p.step(30);
  for(let i=0;i<40&&await p.evaluate(id=>brainScene.loading(id)<1,id);i++)await p.waitForTimeout(150);
  await p.step(100);spots[id]=await p.evaluate(()=>brainScene.spots().map(s=>({k:s.k,q:s.q.map(p=>p.map(n=>+n.toFixed(4)))})));
  await (await p.$('#sc')).screenshot({path:out+'/'+id+'-'+s+'.png'})}
fs.writeFileSync(out+'/spots-'+s+'.json',JSON.stringify({size:SIZE[s],spots}));console.log(s,p.errs.slice(0,2));await p.end()})().catch(e=>{console.log(e);process.exit(1)});
