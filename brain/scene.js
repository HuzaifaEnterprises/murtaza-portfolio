/* The 3D office (three.js, in vendor/). Gate, walking bot, people at old computers, nine rooms.
   Wide screens get two rooms per side, tall screens get one per side. Returns null without WebGL. */
window.BrainScene=function(stage,rooms,opt){
var T=window.THREE;if(!T)return null;
var canvas=stage.querySelector('canvas'),R;
try{R=new T.WebGLRenderer({canvas:canvas,antialias:true,powerPreference:'low-power'})}catch(e){return null}
var REDUCED=!!opt.reduced,LIME='#B9F12F',NAVY='#0B3048';
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;
var S,cam=new T.PerspectiveCamera(38,2,.1,200),W=1,H=1,tall=null;
var hemi,sun,screens=[],people=[],spin=[],hits=[],gate=[],bot,glow;
var RW=4.4,RD=3.6,HALL=1.4,CW=5.4,rowsN=2,front=0,edge=0;
var time=0,raf=0,running=false,last=0,mode='hold',tween=null,over=null,ptr={x:0,y:0},hover=null,night=true;
function V(x,y,z){return new T.Vector3(x,y,z)}
function lam(c,o){return new T.MeshLambertMaterial(Object.assign({color:c},o||{}))}
function byId(id){return rooms.filter(function(r){return r.id===id})[0]}
var ceo=rooms.filter(function(r){return r.ceo})[0];

/* ---- building blocks: every still box is one instance, so the whole office is one draw call ---- */
var boxes,balls;
function box(x,y,z,w,h,d,c,ry){boxes.push([x,y+h/2,z,w,h,d,c,ry||0])}
function ball(x,y,z,r,c,sy){balls.push([x,y,z,r,r*(sy||1),r,c,0])}
function flush(list,geo){
  var m=new T.InstancedMesh(geo,lam('#ffffff'),list.length),o=new T.Object3D(),c=new T.Color();
  list.forEach(function(b,i){o.position.set(b[0],b[1],b[2]);o.rotation.set(0,b[7],0);o.scale.set(b[3],b[4],b[5]);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set(b[6]))});
  m.castShadow=m.receiveShadow=true;m.frustumCulled=false;S.add(m)}
function mesh(geo,mat,x,y,z,parent){var m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;(parent||S).add(m);return m}
function board(w,h,draw,x,y,z){var c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);draw(c.getContext('2d'),c.width,c.height);
  var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}),x,y,z)}
/* green phosphor text shared by all computers */
var sc=document.createElement('canvas');sc.width=96;sc.height=72;var sx=sc.getContext('2d'),lines=[];for(var i=0;i<9;i++)lines.push(.2+Math.random()*.7);
var stex=new T.CanvasTexture(sc);stex.magFilter=T.NearestFilter;stex.colorSpace=T.SRGBColorSpace;
function paintScreen(){sx.fillStyle='#07231d';sx.fillRect(0,0,96,72);sx.fillStyle=LIME;lines.push(.2+Math.random()*.7);lines.shift();lines.forEach(function(l,i){sx.fillRect(7+(i%3===1?6:0),6+i*7,l*76,3)});stex.needsUpdate=true}
var smat=new T.MeshBasicMaterial({map:stex}),sgeo=new T.PlaneGeometry(.58,.42);
function crt(x,y,z){ /* beige monitor on its case, screen to the front */
  box(x,y,z,.95,.16,.72,'#C9C1A8');box(x+.28,y+.05,z+.365,.24,.03,.02,'#5B5748');
  box(x,y+.16,z,.82,.66,.42,'#DDD6BF');box(x,y+.22,z-.32,.6,.5,.34,'#C4BCA2');box(x,y+.22,z+.205,.68,.52,.03,'#8B8672');
  mesh(sgeo,smat,x,y+.48,z+.226).castShadow=false;
  box(x,y,z+.62,.8,.05,.26,'#D3CBB4');box(x,y+.05,z+.61,.7,.02,.17,'#F0EBDA');box(x+.56,y,z+.62,.12,.05,.18,'#D3CBB4')}
var SHIRT=['#E58BA8','#4FB6D8','#E8944A','#7C8BF2','#58BE8C','#A67BE6','#DDB944','#E8604F'],HAIR=['#2A1B14','#5B3A22','#8A5B2E','#1B1B22'],SKIN=['#F1C9A5','#D9A07A','#A86F4B','#7A4B32'];
var gT=new T.CapsuleGeometry(.2,.32,4,10),gH=new T.SphereGeometry(.17,16,12),gHair=new T.SphereGeometry(.185,16,10,0,6.3,0,1.75),gA=new T.CapsuleGeometry(.055,.34,3,6),gL=new T.CapsuleGeometry(.075,.32,3,6);
function person(x,z,ry,n,stand){
  var g=new T.Group();g.position.set(x,stand?.12:0,z);g.rotation.y=ry;S.add(g);
  var shirt=lam(SHIRT[n%8]),skin=lam(SKIN[(n*3)%4]),hair=lam(HAIR[(n*5+1)%4]),pants=lam('#2B3A4A');
  mesh(gT,shirt,0,.86,0,g);var h=mesh(gH,skin,0,1.36,0,g);mesh(gHair,hair,0,.03,.015,h);
  var arms=[-1,1].map(function(s){var a=new T.Group();a.position.set(s*.24,1.02,0);g.add(a);mesh(gA,shirt,0,-.17,0,a);a.rotation.x=stand?-.5:1.15;return a});
  [-1,1].forEach(function(s){var l=mesh(gL,pants,s*.1,stand?.3:.5,stand?0:-.2,g);if(!stand)l.rotation.x=1.45});
  if(!stand){box(x,.4,z,.5,.08,.5,'#263742',ry);box(x+Math.sin(ry)*.26,.5,z+Math.cos(ry)*.26,.46,.55,.07,'#31485A',ry);box(x,0,z,.08,.4,.08,'#10202B')}
  people.push({g:g,h:h,a:arms,ph:n*1.9,stand:stand})}
function plant(x,z){box(x,0,z,.34,.36,.34,'#B4643F');ball(x,.68,z,.3,'#3E9A62',1.25);ball(x+.14,.9,z+.06,.2,'#57B478',1.2)}

/* ---- things that say which department this is ---- */
var PROP={
  crochet:function(x,z){box(x,0,z,1.1,.5,.7,'#B98A5E');[['#E58BA8',-.3,0],['#F6D06F',.05,.12],['#7CC4E0',.32,-.05],['#F2F0E9',0,-.15]].forEach(function(b){ball(x+b[1],.66,z+b[2],.18,b[0])})},
  bbb:function(x,z){box(x,0,z,1.3,.5,.75,'#F7F7F2');box(x,.44,z,1.1,.08,.56,'#8FDCF2');[[-.3,.62,0,.13],[0,.7,.05,.18],[.3,.62,-.05,.12]].forEach(function(b){ball(x+b[0],b[1],z+b[2],b[3],'#FFFFFF')});
    for(var i=0;i<4;i++){var m=mesh(gH,new T.MeshLambertMaterial({color:'#BDEBFA',transparent:true,opacity:.55}),x-.4+i*.27,1,z,S);m.castShadow=false;m.scale.setScalar(.4+i*.13);spin.push({m:m,k:'rise',ph:i*.7,y:.8})}},
  tiktok:function(x,z){box(x,0,z,.06,1.5,.06,'#222B33');mesh(new T.TorusGeometry(.33,.05,8,24),new T.MeshBasicMaterial({color:'#FFF6E0'}),x,1.75,z).castShadow=false;box(x,1.58,z,.17,.34,.03,'#11181E');box(x+.65,0,z,.5,.5,.5,'#C79A66');box(x+.65,.5,z,.38,.36,.38,'#D8AE7C')},
  huzaifa:function(x,z){[[0,0],[.55,0],[.27,.5]].forEach(function(b,i){box(x+b[0]-.2,b[1],z,.5,.48,.5,i%2?'#D8AE7C':'#C79A66');box(x+b[0]-.2,b[1]+.48,z,.1,.012,.5,'#F2E3C4')})},
  tarot:function(x,z){mesh(new T.CylinderGeometry(.5,.62,.62,20),lam('#5B3A8E'),x,.31,z);mesh(new T.SphereGeometry(.22,20,14),new T.MeshLambertMaterial({color:'#D9C2FF',emissive:'#7A4FD0',emissiveIntensity:.7}),x,.86,z);
    [-1,0,1].forEach(function(i){var m=mesh(new T.BoxGeometry(.24,.38,.02),lam('#F2D98A'),x+i*.34,1.45,z);m.rotation.z=-i*.18;spin.push({m:m,k:'float',ph:i,y:1.45})})},
  chiro:function(x,z){box(x,.5,z,1.5,.16,.55,'#6FD1A0');box(x-.62,.66,z,.24,.08,.4,'#F2F0E9');box(x-.5,0,z,.1,.5,.4,'#54646E');box(x+.5,0,z,.1,.5,.4,'#54646E')},
  linkedin:function(x,z){box(x,0,z,1.2,.55,.5,'#3F7FC0');box(x-.3,.55,z,.34,.04,.28,'#F2F0E9',.3);box(x+.15,.55,z,.34,.04,.28,'#F2F0E9',-.2);ball(x+.45,.68,z,.11,'#F2F0E9')},
  library:function(x,z){box(x,0,z,1.2,.5,.7,'#8A5A3C');['#E58BA8','#5CC8E8','#E8C95C'].forEach(function(c,i){box(x+.1,.5+i*.09,z,.5,.09,.36,c,i*.25)})}
};
function buildRoom(r,i){
  var w=r.ceo?CW:RW,x=r.cx,z=r.z0,wall='#EFECE0',wh=r.ceo?1.75:1.35;
  box(x,0,z+RD/2,w,.12,RD,r.ceo?'#8A6242':'#D9D3C0');box(x,.12,z+RD*.66,w-1,.02,1.5,r.color); /* floor, rug */
  box(x,.12,z+.08,w,wh,.16,wall);box(x-w/2+.08,.12,z+RD/2,.16,wh*.8,RD,wall);box(x+w/2-.08,.12,z+RD/2,.16,wh*.8,RD,wall);
  box(x,.12+wh,z+.08,w,.09,.2,r.color);
  [-1,1].forEach(function(s){box(x+s*(w/2-.08),.12,z+RD-.06,.2,wh*.8+.08,.2,r.color)});
  var dx=r.ceo?-.7:-.95,dz=z+.85;
  function desk(ox,oz,c,dw){box(ox,.8,oz,dw,.09,1.05,c);[-1,1].forEach(function(s){box(ox+s*(dw/2-.07),.12,oz,.08,.68,.9,'#5B4230')});box(ox+dw/2-.32,.32,oz,.44,.48,.8,'#6F5038')}
  desk(x+dx,dz,r.ceo?'#5A3825':'#B0824F',r.ceo?2.5:1.75);crt(x+dx,.89,dz-.12);
  r.scr=V(x+dx,1.37,dz+.1);r.door=V(x,0,z+RD+HALL/2);r.seat=V(x+(r.ceo?.95:.35),0,z+RD-(r.ceo?1.35:.95));
  if(r.ceo){
    /* the boss chair is empty: it is yours */
    box(x-.7,.5,z+1.95,.72,.12,.66,'#17212A');box(x-.7,.62,z+2.26,.72,.95,.13,'#17212A');box(x-.7,1.5,z+2.26,.5,.2,.12,'#22303B');box(x-.7,.12,z+1.95,.1,.4,.1,'#8D979C');
    box(x-1.62,.89,z+.95,.3,.05,.36,'#F2F0E9',.2);box(x+.32,.89,z+1.1,.4,.1,.1,'#D9B64A');
    board(1.7,.8,function(c,w,h){c.fillStyle=NAVY;c.fillRect(0,0,w,h);c.strokeStyle=LIME;c.lineWidth=14;c.strokeRect(7,7,w-14,h-14);c.fillStyle=LIME;c.textAlign='center';c.font='700 130px "Schibsted Grotesk",sans-serif';c.fillText('2027',w/2,h*.62);c.fillStyle='#F2F0E9';c.font='500 30px "IBM Plex Mono",monospace';c.fillText('GOALS · PRIORITIES',w/2,h*.84)},x+1.5,1.3,z+.18);
    mesh(new T.CylinderGeometry(.55,.55,.08,24),lam('#7A5636'),x+1.75,.78,z+1.55);box(x+1.75,.12,z+1.55,.12,.66,.12,'#4A3423');box(x+1.65,.82,z+1.5,.3,.02,.22,'#F2F0E9',.4);
    plant(x-2.3,z+.5);plant(x+2.3,z+3);
  }else{
    person(x+dx,z+1.95,0,i,false);
    box(x+w/2-.5,.12,z+.45,.55,1.05,.5,r.color);[.2,.53,.86].forEach(function(y){box(x+w/2-.5,.12+y,z+.71,.2,.04,.02,'#F2F0E9')});
    if(r.lib){for(var s=0;s<2;s++){box(x+.55+s*0,.3+s*.6,z+.32,1.5,.05,.3,'#8A5A3C');for(var b=0;b<9;b++)box(x-.1+b*.16,.35+s*.6,z+.32,.11,.36+(b*7%3)*.05,.22,SHIRT[(b*3+s)%8])}}
    (PROP[r.id]||function(){})(x+1.15,z+2.35);
    if(i%2)person(x-1.55,z+2.9,2.6,i+4,true);else plant(x-1.75,z+3.1);
  }
  var hit=new T.Mesh(new T.BoxGeometry(w,1.7,RD),new T.MeshBasicMaterial({visible:false}));hit.position.set(x,.85,z+RD/2);hit.userData.id=r.id;S.add(hit);hits.push(hit);
}
function buildBot(){
  var g=new T.Group(),white=lam('#F4F2EA'),navy=lam('#16455F'),lime=new T.MeshBasicMaterial({color:LIME});g.scale.setScalar(1.15);S.add(g);
  mesh(new T.CapsuleGeometry(.24,.2,6,16),white,0,.62,0,g);mesh(new T.CylinderGeometry(.1,.1,.03,16),lime,0,.68,.235,g).rotation.x=1.57;
  var head=new T.Group();head.position.y=1.16;g.add(head);
  mesh(new T.BoxGeometry(.54,.42,.42),white,0,0,0,head);mesh(new T.BoxGeometry(.44,.26,.03),navy,0,0,.21,head);
  var eyes=[-.1,.1].map(function(x){return mesh(new T.SphereGeometry(.045,10,8),lime,x,.01,.235,head)});
  mesh(new T.CylinderGeometry(.015,.015,.18,6),navy,0,.29,0,head);mesh(new T.SphereGeometry(.05,10,8),lime,0,.4,0,head);
  mesh(new T.BoxGeometry(.3,.3,.14),navy,0,.66,-.25,g);mesh(new T.BoxGeometry(.16,.05,.02),lime,0,.7,-.33,g);mesh(new T.BoxGeometry(.34,.05,.02),navy,0,.06,-.215,head);mesh(new T.BoxGeometry(.34,.05,.02),navy,0,-.05,-.215,head);
  [-1,1].forEach(function(s){mesh(new T.CylinderGeometry(.09,.09,.06,14),lime,s*.29,0,0,head).rotation.z=1.57});
  function limb(x,y,len,r){var p=new T.Group();p.position.set(x,y,0);g.add(p);mesh(new T.CapsuleGeometry(r,len,3,8),navy,0,-len/2-r*.4,0,p);return p}
  bot={g:g,head:head,eyes:eyes,arms:[limb(-.31,.8,.24,.055),limb(.31,.8,.24,.055)],legs:[limb(-.12,.38,.18,.075),limb(.12,.38,.18,.075)],path:[],cb:null,at:null,yaw:Math.PI}}

/* ---- the whole world, laid out for this screen shape ---- */
function build(){
  S=new T.Scene();screens=[];people=[];spin=[];hits=[];gate=[];boxes=[];balls=[];
  var per=tall?1:2;rowsN=Math.ceil((rooms.reduce(function(m,r){return Math.max(m,r.spot||0)},0)+1)/per);
  rooms.forEach(function(r){if(r.ceo){r.cx=0;r.z0=0}else{var c=r.spot%per,row=Math.floor(r.spot/per);r.cx=r.side*(CW/2+.3+RW/2+c*(RW+.3));r.z0=row*(RD+HALL)}});
  front=rowsN*(RD+HALL);edge=CW/2+.3+per*(RW+.3);var gz=front+2.2;
  hemi=new T.HemisphereLight('#ffffff','#6b7f8c',1.5);S.add(hemi);
  sun=new T.DirectionalLight('#fff2d8',2);sun.position.set(-9,17,front+7);sun.target.position.set(0,0,front/2);S.add(sun);S.add(sun.target);
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);var c=sun.shadow.camera,q=Math.max(edge,front)+3;c.left=-q;c.right=q;c.top=q;c.bottom=-q;c.near=1;c.far=60;sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;
  var ground=mesh(new T.CircleGeometry(90,48),lam('#5E9A6C'),0,-.13,front/2);ground.rotation.x=-1.5708;ground.castShadow=false;ground.receiveShadow=true;S.userData.ground=ground;
  box(0,-.12,front/2-.2,edge*2+.8,.12,front+.8,'#A9B4B4'); /* slab */
  box(0,-.115,gz+4,3,.12,14-1,'#C8C3B2'); /* path */
  for(var k=0;k<rowsN;k++)box(0,0,k*(RD+HALL)+RD+HALL/2,edge*2,.02,HALL-.3,'#8FA0A3');
  box(0,.005,front/2+RD/2,2.2,.03,front-RD+.4,'#24536E'); /* carpet to the CEO office */
  /* reception */
  box(-1.75,0,RD+HALL+1.4,.8,.95,1.9,'#24536E');box(-1.75,.95,RD+HALL+1.4,.95,.08,2.05,'#EFECE0');person(-2.35,RD+HALL+1.4,1.57,7,true);
  box(1.95,0,RD+HALL+1.4,.8,.42,1.9,'#3C6E88');box(2.3,.42,RD+HALL+1.4,.2,.45,1.9,'#3C6E88');plant(1.9,RD+HALL+3);
  rooms.forEach(buildRoom);
  /* fence and gate */
  function rail(x1,x2){for(var x=x1;x<x2-.01;x+=.45)box(x+.2,0,gz,.08,.95,.08,'#24465A');box((x1+x2)/2,.75,gz,x2-x1,.08,.05,'#24465A');box((x1+x2)/2,.25,gz,x2-x1,.06,.05,'#24465A')}
  rail(-edge-1.2,-1.75);rail(1.75,edge+1.2);
  [-1,1].forEach(function(s){box(s*1.72,0,gz,.42,2.7,.42,'#EFECE0');box(s*1.72,2.7,gz,.54,.12,.54,NAVY);ball(s*1.72,2.98,gz,.17,LIME);
    for(var z=-.5;z<gz-.3;z+=.9)box(s*(edge+1.2),0,z,.6,.75,.8,'#3F8257');
    [2.7,5.6,8.4].forEach(function(o,i){var tx=s*(o+edge*.45);box(tx,0,gz+1.4+i*.9,.22,.9,.22,'#7A5636');ball(tx,1.55,gz+1.4+i*.9,.75,'#4C9A62',1.15)});
    var d=new T.Group();d.position.set(s*1.5,0,gz);S.add(d);var mat=lam('#2F6480'),lm=lam(LIME);
    mesh(new T.BoxGeometry(1.46,.1,.09),lm,-s*.74,1.75,0,d);mesh(new T.BoxGeometry(1.46,.1,.09),mat,-s*.74,.18,0,d);
    for(var b=0;b<6;b++)mesh(new T.BoxGeometry(.09,1.6,.07),mat,-s*(.08+b*.265),.97,0,d);gate.push({g:d,s:s})});
  board(3.2,.62,function(c,w,h){c.fillStyle=NAVY;c.fillRect(0,0,w,h);c.fillStyle=LIME;c.textAlign='center';c.textBaseline='middle';c.font='700 66px "Schibsted Grotesk",sans-serif';c.fillText('THE BRAIN',w/2,h/2+4)},0,2.72,gz+.12);
  box(0,2.36,gz,3.3,.72,.2,NAVY);
  flush(boxes,new T.BoxGeometry(1,1,1));flush(balls,new T.SphereGeometry(1,18,14));
  glow=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:LIME,transparent:true,opacity:.2,depthWrite:false}));glow.visible=false;S.add(glow);
  buildBot();S.userData.gz=gz;light();paintScreen();
}
function light(){
  var bg=night?'#0A2A40':'#CFE3EA';S.background=new T.Color(bg);if(S.fog)S.fog.color.set(bg);else S.fog=new T.Fog(bg,34,75);
  hemi.intensity=night?1.05:2;hemi.color.set(night?'#A9C8E8':'#ffffff');sun.intensity=night?1.5:2.4;sun.color.set(night?'#FFE2B0':'#FFF6E2');
  S.userData.ground.material.color.set(night?'#2D6350':'#8CC08F')}

/* ---- camera ---- */
function frameAll(){ /* closest camera, at a fixed angle, that still sees every room */
  var pitch=tall?.98:.8,look=V(0,.4,front/2-.1),dir=V(0,Math.sin(pitch),Math.cos(pitch)),pts=[],lo=6,hi=90;
  [-1,1].forEach(function(s){[0,front-.6].forEach(function(z){[0,2.1].forEach(function(y){pts.push(V(s*(edge+.1),y,z))})})});
  function ok(d){cam.position.copy(look).addScaledVector(dir,d);cam.lookAt(look);cam.updateMatrixWorld();return pts.every(function(p){var q=p.clone().project(cam);return Math.abs(q.x)<.97&&q.y<(tall?.9:.86)&&q.y>-.97})}
  for(var i=0;i<22;i++){var m=(lo+hi)/2;ok(m)?hi=m:lo=m}
  over={p:look.clone().addScaledVector(dir,hi),l:look};S.fog.near=hi+14;S.fog.far=hi+60}
var cp=V(0,5,20),cl=V(0,0,0);
function fly(p,l,dur,cb){if(REDUCED||!dur){cp.copy(p);cl.copy(l);tween=null;mode='hold';if(cb)cb();return}tween={p0:cp.clone(),l0:cl.clone(),p:p,l:l,t:0,d:dur,cb:cb};mode='tween'}
function toOverview(d){fly(over.p,over.l,d,function(){mode='overview'})}
function toScreen(r,cb){var p=r.scr.clone();fly(V(p.x,p.y+.05,p.z+.95),p,1,cb)}

/* ---- bot: walks by halls, never through walls ---- */
function goTo(id,cb){
  var r=byId(id),b=bot.g.position,from=bot.at&&byId(bot.at),path=[];
  if(from&&from!==r)path.push(from.door.clone());
  if(from!==r){var hz=from?from.door.z:b.z,x0=from?from.door.x:b.x;
    if(Math.abs(hz-r.door.z)>.1){if(Math.abs(x0)>.1)path.push(V(0,0,hz));path.push(V(0,0,r.door.z))}
    path.push(r.door.clone())}
  path.push(r.seat.clone());var len=0,p=b;path.forEach(function(q){len+=p.distanceTo(q);p=q});
  bot.speed=Math.max(3.2,len/2.6);bot.path=path;bot.cb=function(){bot.at=id;if(cb)cb()}}
function put(id){var r=byId(id);bot.g.position.copy(r.seat);bot.path=[];bot.cb=null;bot.at=id;bot.yaw=0}
var pending=null,introDone=null,gateT=0;
function finishIntro(){var f=introDone;introDone=null;gateT=1;stage.classList.remove('intro');if(f)f()}
function skip(){
  if(introDone){put(ceo.id);toOverview(.7);finishIntro()}
  else if(pending){var p=pending;pending=null;put(p.id);tween=null;toScreen(byId(p.id),p.cb)}}
function intro(cb){
  introDone=cb;if(REDUCED){put(ceo.id);gateT=1;toOverview(0);finishIntro();return}
  stage.classList.add('intro');var gz=S.userData.gz;bot.g.position.set(0,0,gz+4.6);bot.at=null;
  cp.set(tall?.8:2.4,2.1,gz+(tall?11.5:9.6));cl.set(0,1.5,gz);mode='gate'}
function visit(id,cb){pending={id:id,cb:cb};mode='follow';goTo(id,function(){if(!pending)return;pending=null;toScreen(byId(id),cb)})}
function enter(id,cb){if(introDone)finishIntro();pending=null;put(id);toScreen(byId(id),cb)}

/* ---- labels and speech are HTML so they stay sharp and tappable ---- */
var tags={},sayEl=document.createElement('div');sayEl.className='say';sayEl.hidden=true;stage.appendChild(sayEl);var sayT=0;
rooms.forEach(function(r){var b=document.createElement('button');b.className='tag3'+(r.ceo?' ceo':'');b.tabIndex=-1;b.style.setProperty('--c',r.color);b.innerHTML='<span></span><b hidden></b>';b.firstChild.textContent=r.name;b.onclick=function(){opt.onPick(r.id)};b.onpointerenter=function(){setHover(r.id)};b.onpointerleave=function(){setHover(null)};stage.appendChild(b);tags[r.id]=b});
var pv=V(0,0,0);
function pin(el,x,y,z){pv.set(x,y,z).project(cam);el.style.transform='translate(-50%,-100%) translate('+((pv.x+1)/2*W).toFixed(1)+'px,'+((1-pv.y)/2*H).toFixed(1)+'px)'}
function setHover(id){hover=id;canvas.style.cursor=id?'pointer':'default';if(!glow)return;glow.visible=!!id&&mode==='overview';if(id){var r=byId(id),w=r.ceo?CW:RW;glow.scale.set(w+.05,1.5,RD+.05);glow.position.set(r.cx,.85,r.z0+RD/2)}}

/* ---- every frame ---- */
function tick(dt,noDraw){
  time+=dt;
  if(mode==='gate'){gateT=Math.min(1,Math.max(gateT,(time-(intro.t0||(intro.t0=time))-.7)/1.5));
    if(gateT>=1){mode='walkin';bot.speed=(bot.g.position.z-ceo.door.z)/3.4;bot.path=[V(0,0,ceo.door.z),ceo.seat.clone()];bot.cb=function(){bot.at=ceo.id;toOverview(1.5);finishIntro()}}}
  var e=1-Math.pow(1-gateT,3);gate.forEach(function(d){d.g.rotation.y=d.s*e*1.75});
  /* bot */
  var g=bot.g,walking=bot.path.length>0;
  if(walking){var t=bot.path[0],dx=t.x-g.position.x,dz=t.z-g.position.z,d=Math.hypot(dx,dz),s=bot.speed*dt;
    if(d>.01)bot.yaw=Math.atan2(dx,dz);
    if(d<=s){g.position.set(t.x,0,t.z);bot.path.shift();if(!bot.path.length){bot.yaw=0;var cb=bot.cb;bot.cb=null;if(cb)cb()}}
    else{g.position.x+=dx/d*s;g.position.z+=dz/d*s}}
  g.position.y=bot.at||g.position.z<front-HALL?.12:.03;
  var dy=bot.yaw-g.rotation.y;dy=Math.atan2(Math.sin(dy),Math.cos(dy));g.rotation.y+=dy*Math.min(1,dt*11);
  var w=walking?Math.sin(time*13):0;bot.legs[0].rotation.x=w*.75;bot.legs[1].rotation.x=-w*.75;bot.arms[0].rotation.x=-w*.7;bot.arms[1].rotation.x=mode==='gate'?0:w*.7;
  bot.arms[1].rotation.z=mode==='gate'||(!sayEl.hidden&&!walking)?2.5+Math.sin(time*9)*.35:.12;bot.arms[0].rotation.z=-.12;
  g.position.y+=walking?Math.abs(w)*.05:0;bot.head.rotation.z=Math.sin(time*1.7)*.05;var bl=time%3.4<.12?.1:1;bot.eyes.forEach(function(q){q.scale.y=bl});
  /* people */
  people.forEach(function(p){p.h.rotation.y=Math.sin(time*.7+p.ph)*.35;if(p.stand)p.a[1].rotation.x=-.9+Math.sin(time*1.6+p.ph)*.5;else p.a.forEach(function(a,i){a.rotation.x=1.15+Math.sin(time*11+p.ph+i*2.2)*.12})});
  spin.forEach(function(q){if(q.k==='rise'){var f=(time*.35+q.ph)%1.6;q.m.position.y=q.y+f;q.m.material.opacity=.6*(1-f/1.6)}else q.m.position.y=q.y+Math.sin(time*1.4+q.ph)*.07});
  if(time-(tick.s||0)>.45){tick.s=time;paintScreen()}
  /* camera */
  if(tween){tween.t+=dt/tween.d;var k=Math.min(1,tween.t);k=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;cp.lerpVectors(tween.p0,tween.p,k);cl.lerpVectors(tween.l0,tween.l,k);if(tween.t>=1){var c=tween.cb;tween=null;if(c)c()}}
  else if(mode==='walkin'||mode==='follow'){var b=g.position,a=1-Math.exp(-dt*(mode==='follow'?4:2.6));cp.lerp(pv.set(b.x*(tall?.9:.85),tall?6.5:5,mode==='follow'?Math.min(b.z+(tall?8.5:7),S.userData.gz-.7):b.z+(tall?8.5:7)),a);cl.lerp(pv.set(b.x,.9,b.z-(mode==='follow'?.1:1)),a)}
  cam.position.copy(cp);if(mode==='overview'&&!REDUCED){cam.position.x+=ptr.x*1.6;cam.position.y+=ptr.y*-.5}
  cam.lookAt(cl);cam.updateMatrixWorld();
  if(glow.visible&&mode!=='overview')glow.visible=false;
  stage.classList.toggle('over',mode==='overview');
  rooms.forEach(function(r){pin(tags[r.id],r.cx,r.ceo?2.35:1.85,r.z0+.1)});
  if(!sayEl.hidden){pin(sayEl,g.position.x,2.15,g.position.z);if(time>sayT)sayEl.hidden=true}
  if(!noDraw)R.render(S,cam)}
function loop(now){if(!running)return;raf=requestAnimationFrame(loop);var dt=Math.min(.1,(now-last)/1e3);last=now;tick(dt)}
function start(){if(running||document.hidden)return;running=true;last=performance.now();raf=requestAnimationFrame(loop)}
function stop(){running=false;cancelAnimationFrame(raf)}
var paused=false;
function resize(){
  var b=stage.getBoundingClientRect();if(b.width<2||b.height<2)return;W=b.width;H=b.height;
  R.setPixelRatio(Math.min(2,window.devicePixelRatio||1));R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();
  var t=W/H<1.15;
  if(t!==tall){tall=t;var at=bot&&(bot.at||ceo.id);build();if(at){if(introDone)finishIntro();put(at);pending=null;gateT=1;tween=null;mode='overview'}}
  frameAll();if(mode==='overview'){cp.copy(over.p);cl.copy(over.l)}
  if(!running)tick(0)}
var ray=new T.Raycaster(),v2=new T.Vector2();
function pick(e){var b=canvas.getBoundingClientRect();v2.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(v2,cam);var h=ray.intersectObjects(hits)[0];return h?h.object.userData.id:null}
canvas.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;var b=canvas.getBoundingClientRect();ptr.x=(e.clientX-b.left)/b.width*2-1;ptr.y=(e.clientY-b.top)/b.height*2-1;setHover(mode==='overview'?pick(e):null)});
canvas.addEventListener('pointerleave',function(){setHover(null)});
canvas.addEventListener('click',function(e){if(introDone||pending){skip();return}if(mode!=='overview')return;var id=pick(e);if(id)opt.onPick(id)});
var ro=new ResizeObserver(resize);ro.observe(stage);
function vis(){if(document.hidden)stop();else if(!paused)start()}
document.addEventListener('visibilitychange',vis);
night=opt.night!==false;resize();
return {start:start,stop:stop,tick:tick,intro:intro,skip:skip,visit:visit,enter:enter,
  isBusy:function(){return !!(introDone||pending||tween)},
  pause:function(){paused=true;stop()},
  leave:function(){paused=false;start();toOverview(.9)},
  setNight:function(n){night=n;light();if(!running)tick(0)},
  setBadges:function(b){rooms.forEach(function(r){var e=tags[r.id].lastChild;e.hidden=!b[r.id];e.textContent=b[r.id]||''})},
  say:function(t,ms){sayEl.hidden=!t;sayEl.textContent=t||'';sayT=time+(ms||6000)/1e3},
  destroy:function(){stop();ro.disconnect();document.removeEventListener('visibilitychange',vis);R.dispose()}};
};
