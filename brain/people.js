/* The people in the office: Microsoft Rocketbox avatars (MIT, made-up faces) with motion-captured moves.
   Files: assets/people/m (laptop) and assets/people/s (phone), assets/moves.bin. How they were made: assets/CREDITS.md. */
(function(){
var BASE='/brain/assets/',VER='?v=3'; /* raise VER when a file in assets/ changes: browsers keep them for a year */
/* phones get the small models: half the texture size, a quarter of the memory. So does /brain, where speed matters more than looks */
var VISIT=/office|demo/.test(location.pathname),SMALL=!VISIT||Math.min(screen.width,screen.height)<600||(navigator.deviceMemory||8)<4;
/* the people you meet first and the moves start downloading while you are still at the door. A visitor's own character waits until it is chosen */
(VISIT?['people/'+(SMALL?'s':'m')+'/reception.glb']:['people/s/ceo.glb']).concat('moves.bin').forEach(function(u){fetch(BASE+u+VER).catch(function(){})});
window.BrainPeople=function(T,mat){
var base=BASE,small=SMALL;
var P={all:[]},ld=new T.GLTFLoader(),clips=null,B='Bip01_';ld.setMeshoptDecoder(T.MeshoptDecoder);
var q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),v1=new T.Vector3();
/* on = how far the download is, 0 to 1. kb is used when the server does not tell the size */
P.model=function(u,on,kb){return ld.loadAsync(base+u+VER,on&&function(e){on(Math.min(1,e.loaded/(e.lengthComputable&&e.total>=e.loaded?e.total:(kb||250)*1024)))})};
P.moves=function(){return clips||(clips=fetch(base+'moves.bin'+VER).then(function(r){if(!r.ok)throw new Error('moves');return r.arrayBuffer()}).then(function(b){
  var n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o=4+n,out={};
  h.forEach(function(c){var tm=Float32Array.from({length:c.k},function(_,i){return i/c.fps}),dur=(c.k-1)/c.fps,tr=c.tr.map(function(t){var a=new Int16Array(b,o+t[2],t[1]*4);return new T.QuaternionKeyframeTrack((t[0]==='Bip01'?'Bip01':B+t[0])+'.quaternion',t[1]>1?tm:[0],Float32Array.from(a,function(x){return x/32767}))});
    var p=new Int16Array(b,o+c.p,c.k*3);tr.push(new T.VectorKeyframeTrack('Bip01.position',tm,Float32Array.from(p,function(x){return x/100})));
    var a=out[c.n]=new T.AnimationClip(c.n,dur,tr);a.once=c.once;a.speed=c.speed;
    /* a wave for someone who is sitting: only the arm that waves */
    if(/_wave$/.test(c.n))out[c.n+'Arm']=Object.assign(new T.AnimationClip(c.n+'Arm',dur,tr.filter(function(t){return /_R_(Clavicle|UpperArm|Forearm|Hand|Finger)/.test(t.name)})),{once:c.once})});return out}))};

/* models come with rich materials: swap them for the simple kind the office uses */
P.plain=function(o){o.traverse(function(n){if(!n.isMesh)return;var a=n.material,m=a.plain||(a.plain=mat({name:a.name,map:a.map,color:a.color,metalness:a.metalness,vertexColors:a.vertexColors,alphaTest:a.alphaTest,transparent:a.transparent,side:a.side}));if(a.normalMap){a.normalMap.dispose();a.normalMap=null}n.material=m})};

/* one person. file = model name, sex = m or f (their skeletons move differently) */
P.add=function(parent,file,sex,o){
  var p=Object.assign({g:new T.Group(),sex:sex,acts:{},cur:null,mix:null,ready:false,x:0,z:0,ry:0,seed:P.all.length*1.7+1,want:'idle',talkT:0,lookW:0},o||{});
  parent.add(p.g);P.all.push(p);
  p.load=function(){return p.done=p.done||Promise.all([P.model('people/'+(small?'s/':'m/')+file+'.glb',function(f){p.got=f;if(p.onload)p.onload(f)}),P.moves()]).then(function(r){
    if(P.dead)return;var root=r[0].scene;P.plain(root);p.b={};root.traverse(function(n){if(n.isBone||/^Bip01/.test(n.name))p.b[n.name.replace(B,'')]=n;if(n.isMesh){n.receiveShadow=true;n.frustumCulled=false;if(n.material.map)n.material.map.anisotropy=4;}});
    p.root=root;p.g.add(root);p.clips=r[1];p.mix=new T.AnimationMixer(root);p.ready=true;P.play(p,p.want,0);p.mix.update((p.seed*3.1)%6);if(p.onready)p.onready(p)}).catch(function(e){p.failed=true;console.warn('Person not loaded: '+file,e&&e.message)})};
  if(!p.wait)p.load();
  return p};
P.play=function(p,name,fade,speed){p.want=name;if(!p.ready)return;var c=p.clips[p.sex+'_'+name];if(!c)return;var a=p.acts[name]||(p.acts[name]=p.mix.clipAction(c));
  a.setEffectiveTimeScale(speed||1);if(p.cur===a)return;a.reset();if(c.once){a.setLoop(T.LoopOnce);a.clampWhenFinished=true}a.setEffectiveWeight(1).play();
  if(p.cur){if(fade===0)p.cur.stop();else p.cur.crossFadeTo(a,fade||.35,false)}p.cur=a};
/* lay the waving arm over whatever the body does. on: keep it up until it is turned off */
P.wave=function(p,on){if(!p.ready){p.waveLater=on;return}var a=p.wv||(p.wv=p.mix.clipAction(p.clips[p.sex+'_waveArm']));
  if(on&&!p.waving){p.waving=true;a.reset().setLoop(T.LoopRepeat).setEffectiveWeight(12).setEffectiveTimeScale(p.sex==='f'?1.15:.8).fadeIn(.35).play()}else if(!on&&p.waving){p.waving=false;a.fadeOut(.35)}};
P.place=function(p,x,z,ry,y){p.x=x;p.z=z;p.ry=ry;p.g.position.set(x,y||0,z);p.g.rotation.y=ry};

/* turn a bone in world space */
function turn(b,q){b.parent.getWorldQuaternion(q1);b.getWorldQuaternion(q2);q2.premultiply(q);b.quaternion.copy(q1.invert().multiply(q2));b.updateMatrixWorld(true)}
/* head follows a point, never further than a neck goes */
var Y=new T.Vector3(0,1,0),X=new T.Vector3();
P.look=function(p,at,w){var h=p.b.Head,n=p.b.Neck;if(!h||w<.01)return;h.getWorldPosition(v1);var dx=at.x-v1.x,dz=at.z-v1.z,yaw=Math.atan2(dx,dz)-p.g.rotation.y,pit=Math.atan2(v1.y+.08-at.y,Math.hypot(dx,dz));yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
  yaw=Math.max(-1.05,Math.min(1.05,yaw))*w;pit=Math.max(-.35,Math.min(.35,pit))*w;X.set(Math.cos(p.g.rotation.y+yaw),0,-Math.sin(p.g.rotation.y+yaw));
  [[n,.4],[h,.6]].forEach(function(q){q3.setFromAxisAngle(Y,yaw*q[1]);turn(q[0],q3.clone());q3.setFromAxisAngle(X,pit*q[1]);turn(q[0],q3.clone())})};
var FING=['Finger1','Finger2','Finger3','Finger4'];
P.update=function(dt,time,eye){P.all.forEach(function(p){
  if(!p.ready||!p.g.visible||p.off)return;if(p.waveLater){p.waveLater=false;P.wave(p,true)}p.mix.update(dt);
  /* eyelids and jaw: small, but a face without them looks frozen */
  var b=p.b,bl=(time*.9+p.seed*2.3)%(3.2+p.seed%1.7)<.12?1:0;
  ['LEyeBlinkTop','REyeBlinkTop'].forEach(function(n){var e=b[n];if(!e)return;if(e.r0===undefined)e.r0=e.position.y;if(e.p0===undefined)e.p0=e.position.x;e.position.x=e.p0-bl*.95});
  var j=b.MJaw;if(j){if(!j.q0)j.q0=j.quaternion.clone();var o=p.talkT>time?Math.max(0,Math.sin(time*13+p.seed))*Math.max(.2,Math.sin(time*3.1))*.09:0;j.quaternion.copy(j.q0);if(o){q3.setFromAxisAngle(v1.set(0,0,1),o);j.quaternion.multiply(q3)}}
  if(p.smile)['LMouthCorner','RMouthCorner'].forEach(function(n){var e=b[n];if(!e)return;if(e.x0===undefined)e.x0=e.position.x;e.position.x=e.x0+p.smile*.32});
  if(p.typing)['L','R'].forEach(function(s,i){FING.forEach(function(f,k){var n=b[s+'_'+f];if(n){q3.setFromAxisAngle(v1.set(0,0,1),Math.max(0,Math.sin(time*(9+k*1.3)+k*2.1+i*1.4+p.seed))*-.28);n.quaternion.multiply(q3)}})});
  if(p.lookAt||p.lookW>.01){p.g.updateMatrixWorld(true);p.lookW+=((p.lookAt?1:0)-p.lookW)*Math.min(1,dt*3);if(p.lookAt)p.eye=p.lookAt===true?eye:p.lookAt;if(p.eye)P.look(p,p.eye,p.lookW)}})};
P.dispose=function(){P.dead=true;P.all.forEach(function(p){if(p.root)p.root.traverse(function(n){if(n.isMesh){n.geometry.dispose();for(var k in n.material)if(n.material[k]&&n.material[k].isTexture)n.material[k].dispose();n.material.dispose()}})});P.all=[]};
return P};
window.BrainPeople.small=SMALL;
})();
