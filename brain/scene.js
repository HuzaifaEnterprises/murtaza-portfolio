/* The 3D office (three.js, in vendor/). Gate, walking bot, people at old computers, nine rooms.
   Three views: overview (all rooms), inside a room (walls rise, boards show live data from opt.data), and the computer.
   Wide screens get two rooms per side, tall screens get one per side. Returns null without WebGL. */
window.BrainScene=function(stage,rooms,opt){
var T=window.THREE;if(!T)return null;
var canvas=stage.querySelector('canvas'),R;
try{R=new T.WebGLRenderer({canvas:canvas,antialias:true,powerPreference:'low-power'})}catch(e){return null}
var REDUCED=!!opt.reduced,LIME='#B9F12F',NAVY='#0B3048';
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false;
var quality=0,slow=0,frames=0; /* drops by itself on a slow device, see loop() */
function ratio(){return Math.min(quality?1:1.75,window.devicePixelRatio||1)}
var S,cam=new T.PerspectiveCamera(38,2,.1,200),W=1,H=1,tall=null;
var hemi,sun,people=[],spin=[],hits=[],gate=[],walkers=[],doors=[],bot,glow,lamps,city,glass,seatCeo;
var RW=4.4,RD=3.6,HALL=1.4,CW=5.4,rowsN=2,front=0,edge=0;
var time=0,raf=0,running=false,last=0,mode='hold',tween=null,over=null,ptr={x:0,y:0},hover=null,phase='night';
var FOV=38,cf=FOV,inRoom=null,shell=null,hots=[],late={},shift=0,shiftTo=0;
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
  var legs=[-1,1].map(function(s){var l=new T.Group();l.position.set(s*.1,stand?.5:.5,stand?0:-.2);g.add(l);mesh(gL,pants,0,stand?-.2:0,0,l);if(!stand)l.rotation.x=1.45;return l});
  if(!stand)chair(g,'#263742','#31485A',.5,.55);
  var p={g:g,h:h,a:arms,l:legs,ph:n*1.9,stand:stand,x:x,z:z,ry:ry};people.push(p);return p}
var gB=new T.BoxGeometry(1,1,1);
function part(g,x,y,z,w,h,d,c){var m=mesh(gB,lam(c),x,y+h/2,z,g);m.scale.set(w,h,d);return m}
function chair(g,seat,back,w,h){part(g,0,.4,0,w,.08,w,seat);part(g,0,.5,w*.52,w*.94,h,.07,back);part(g,0,.02,0,.08,.4,.08,'#10202B');part(g,0,0,0,w*.9,.04,w*.9,'#10202B')}
function plant(x,z){box(x,0,z,.34,.36,.34,'#B4643F');ball(x,.68,z,.3,'#3E9A62',1.25);ball(x+.14,.9,z+.06,.2,'#57B478',1.2)}

/* ---- things that say which department this is ---- */
var PROP={
  crochet:function(x,z){box(x,0,z,1.1,.5,.7,'#B98A5E');[['#E58BA8',-.3,0],['#F6D06F',.05,.12],['#7CC4E0',.32,-.05],['#F2F0E9',0,-.15]].forEach(function(b){ball(x+b[1],.66,z+b[2],.18,b[0])})},
  bbb:function(x,z){box(x,0,z,1.3,.5,.75,'#F7F7F2');box(x,.44,z,1.1,.08,.56,'#8FDCF2');[[-.3,.62,0,.13],[0,.7,.05,.18],[.3,.62,-.05,.12]].forEach(function(b){ball(x+b[0],b[1],z+b[2],b[3],'#FFFFFF')});
    for(var i=0;i<4;i++){var m=mesh(gH,new T.MeshLambertMaterial({color:'#BDEBFA',transparent:true,opacity:.55}),x-.4+i*.27,1,z,S);m.castShadow=false;m.scale.setScalar(.4+i*.13);spin.push({m:m,k:'rise',ph:i*.7,y:.8})}},
  tiktok:function(x,z){box(x,0,z,.06,1.5,.06,'#222B33');mesh(new T.TorusGeometry(.33,.05,8,24),new T.MeshBasicMaterial({color:'#FFF6E0'}),x,1.75,z).castShadow=false;box(x,1.58,z,.17,.34,.03,'#11181E');box(x+.65,0,z,.5,.5,.5,'#C79A66');box(x+.65,.5,z,.38,.36,.38,'#D8AE7C')},
  huzaifa:function(x,z){[[0,0],[.55,0],[.27,.5]].forEach(function(b,i){box(x+b[0]-.2,b[1],z,.5,.48,.5,i%2?'#D8AE7C':'#C79A66');box(x+b[0]-.2,b[1]+.48,z,.1,.012,.5,'#F2E3C4')})},
  tarot:function(x,z){mesh(new T.CylinderGeometry(.5,.62,.62,20),lam('#5B3A8E'),x,.31,z);mesh(new T.SphereGeometry(.22,20,14),new T.MeshLambertMaterial({color:'#D9C2FF',emissive:'#7A4FD0',emissiveIntensity:.7}),x,.86,z);
    [-1,0,1].forEach(function(i){var m=mesh(new T.BoxGeometry(.24,.38,.02),lam('#F2D98A'),x+i*.27,1.26,z);m.scale.setScalar(.75);m.rotation.z=-i*.18;spin.push({m:m,k:'float',ph:i,y:1.26})})},
  chiro:function(x,z){box(x,.5,z,1.5,.16,.55,'#6FD1A0');box(x-.62,.66,z,.24,.08,.4,'#F2F0E9');box(x-.5,0,z,.1,.5,.4,'#54646E');box(x+.5,0,z,.1,.5,.4,'#54646E')},
  linkedin:function(x,z){box(x,0,z,1.2,.55,.5,'#3F7FC0');box(x-.3,.55,z,.34,.04,.28,'#F2F0E9',.3);box(x+.15,.55,z,.34,.04,.28,'#F2F0E9',-.2);ball(x+.45,.68,z,.11,'#F2F0E9')},
  library:function(x,z){box(x,0,z,1.2,.5,.7,'#8A5A3C');['#E58BA8','#5CC8E8','#E8C95C'].forEach(function(c,i){box(x+.1,.5+i*.09,z,.5,.09,.36,c,i*.25)})}
};
PROP.imports=PROP.huzaifa;PROP.marketing=PROP.tarletta; /* the demo at /office uses neutral ids */
function buildRoom(r,i){
  var w=r.ceo?CW:RW,x=r.cx,z=r.z0,wall='#EFECE0',wh=r.ceo?1.75:1.35;
  box(x,0,z+RD/2,w,.12,RD,r.ceo?'#8A6242':'#D9D3C0');box(x,.12,z+RD*.66,w-1,.02,1.5,r.color); /* floor, rug */
  box(x,.12,z+.08,w,wh,.16,wall);box(x-w/2+.08,.12,z+RD/2,.16,wh*.8,RD,wall);box(x+w/2-.08,.12,z+RD/2,.16,wh*.8,RD,wall);
  box(x,.12+wh,z+.08,w,.09,.2,r.color);
  [-1,1].forEach(function(s){box(x+s*(w/2-.08),.12,z+RD-.06,.2,wh*.8+.08,.2,r.color)});
  var dx=r.ceo?-.7:-.95,dz=z+.85;
  function desk(ox,oz,c,dw){box(ox,.8,oz,dw,.09,1.05,c);[-1,1].forEach(function(s){box(ox+s*(dw/2-.07),.12,oz,.08,.68,.9,'#5B4230')});box(ox+dw/2-.32,.32,oz,.44,.48,.8,'#6F5038')}
  desk(x+dx,dz,r.ceo?'#5A3825':'#B0824F',r.ceo?2.5:1.75);crt(x+dx,.89,dz-.12);
  r.scr=V(x+dx,1.37,dz+.1);r.door=V(x,0,z+RD+HALL/2);r.seat=V(x+(r.ceo?.98:.5),0,z+(r.ceo?1.35:1.25));
  if(r.ceo){
    /* the boss chair is empty: it is yours */
    seatCeo=new T.Group();seatCeo.position.set(x-.7,.12,z+1.95);S.add(seatCeo);chair(seatCeo,'#17212A','#22303B',.74,1.05);seatCeo.userData={x:x-.7,z:z+1.95};
    box(x-1.62,.89,z+.95,.3,.05,.36,'#F2F0E9',.2);box(x+.32,.89,z+1.1,.4,.1,.1,'#D9B64A');
    r.sign=board(1.7,.8,function(c,w,h){c.fillStyle=NAVY;c.fillRect(0,0,w,h);c.strokeStyle=LIME;c.lineWidth=14;c.strokeRect(7,7,w-14,h-14);c.fillStyle=LIME;c.textAlign='center';c.font='700 130px "Schibsted Grotesk",sans-serif';c.fillText('2027',w/2,h*.62);c.fillStyle='#F2F0E9';c.font='500 30px "IBM Plex Mono",monospace';c.fillText('GOALS · PRIORITIES',w/2,h*.84)},x+1.5,1.3,z+.18);
    mesh(new T.CylinderGeometry(.55,.55,.08,24),lam('#7A5636'),x+1.75,.78,z+1.55);box(x+1.75,.12,z+1.55,.12,.66,.12,'#4A3423');box(x+1.65,.82,z+1.5,.3,.02,.22,'#F2F0E9',.4);
    plant(x-2.3,z+.5);plant(x+2.3,z+3);
  }else{
    var p=person(x+dx,z+1.95,0,i,false);p.g.position.y=.12;p.room=r.id;
    box(x+w/2-.5,.12,z+.45,.55,1.05,.5,r.color);[.2,.53,.86].forEach(function(y){box(x+w/2-.5,.12+y,z+.71,.2,.04,.02,'#F2F0E9')});
    if(r.lib){for(var s=0;s<2;s++){box(x+.55+s*0,.3+s*.6,z+.32,1.5,.05,.3,'#8A5A3C');for(var b=0;b<9;b++)box(x-.1+b*.16,.35+s*.6,z+.32,.11,.36+(b*7%3)*.05,.22,SHIRT[(b*3+s)%8])}}
    (PROP[r.id]||function(){})(x+1.15,z+2.35);
    if(i%2)person(x-1.55,z+2.9,2.6,i+4,true).guest=r.id;else plant(x-1.75,z+3.1);
  }
  /* glass front: two fixed panes and two that slide open when the bot comes */
  var side=(w-.44-1.6)/2;doors.push({id:r.id,x:x,z:z+RD-.06,side:side,k:0,was:-1});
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
  S=new T.Scene();shell=null;hots=[];people=[];walkers=[];doors=[];spin=[];hits=[];gate=[];boxes=[];balls=[];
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
  box(-1.75,0,RD+HALL+1.4,.8,.95,1.9,'#24536E');box(-1.75,.95,RD+HALL+1.4,.95,.08,2.05,'#EFECE0');var desk=person(-2.35,RD+HALL+1.4,-1.57,7,true);desk.greet=true;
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
  /* a few colleagues on the move, one per hall */
  for(k=0;k<Math.min(2,rowsN);k++){var wk=person(0,0,1.57,k?3:9,true);wk.walk=true;wk.dir=k?-1:1;wk.g.position.set((k?.4:-.5)*edge,.02,k*(RD+HALL)+RD+HALL/2+.36);part(wk.g,.02,.86,-.3,.34,.03,.26,'#F2F0E9');walkers.push(wk)}
  /* path lamps */
  LAMPS(gz).forEach(function(q){box(q[0],0,q[1],.08,1.5,.08,'#24465A');box(q[0],1.72,q[1],.34,.05,.34,NAVY)});
  skyline(gz);glowPools(gz);glassWalls();
  flush(boxes,gB);flush(balls,new T.SphereGeometry(1,18,14));
  glow=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:LIME,transparent:true,opacity:.2,depthWrite:false}));glow.visible=false;S.add(glow);
  buildBot();S.userData.gz=gz;light();paintScreen();
}
/* city behind the office: one draw call, windows light up in the evening */
function skyline(gz){
  var c=document.createElement('canvas');c.width=64;c.height=128;var g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,64,128);
  for(var y=0;y<12;y++)for(var x=0;x<5;x++)if((x*7+y*11+x*y)%5<2){g.fillStyle=(x+y)%3?'#FFD98A':'#BFE3FF';g.fillRect(6+x*11,8+y*10,6,5)}
  var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;var list=[],n=0;
  function put(x,z,w,h,d){list.push([x,h/2-.15,z,w,h,d,['#6E8CA3','#7F9AAE','#5F7E97','#8AA3B4'][n++%4]])}
  for(var i=-9;i<=9;i++){var h=3+((i*i*7+i*13+90)%11)*.55;put(i*3.6+(i%2),-11-((i+9)*5%7),2.5+(i+9)%3*.4,h,2.4)}
  for(i=0;i<5;i++)[-1,1].forEach(function(s){put(s*(edge+9+i%2*2.4),i*4.6-4,2.6,2.6+(i*5%4)*.8+(s>0?.5:0),2.6)});
  city=new T.InstancedMesh(gB,new T.MeshLambertMaterial({color:'#fff',emissive:'#fff',emissiveMap:t}),list.length);
  var o=new T.Object3D(),q=new T.Color();list.forEach(function(b,i){o.position.set(b[0],b[1],b[2]);o.scale.set(b[3],b[4],b[5]);o.updateMatrix();city.setMatrixAt(i,o.matrix);city.setColorAt(i,q.set(b[6]))});city.frustumCulled=false;S.add(city)}
/* warm pools of light on the floor: looks like lamps, costs one draw call */
function glowPools(gz){
  var c=document.createElement('canvas');c.width=c.height=64;var g=c.getContext('2d'),q=g.createRadialGradient(32,32,2,32,32,32);q.addColorStop(0,'rgba(255,214,150,1)');q.addColorStop(.5,'rgba(255,190,110,.4)');q.addColorStop(1,'rgba(255,170,90,0)');g.fillStyle=q;g.fillRect(0,0,64,64);
  var list=rooms.map(function(r){return [r.cx,.155,r.z0+RD*.55,(r.ceo?CW:RW)*1.15,RD*1.25]});
  LAMPS(gz).forEach(function(p){list.push([p[0],.01,p[1],3.4,3.4]);var b=mesh(gH,S.userData.bulb||(S.userData.bulb=new T.MeshBasicMaterial({color:'#FFE3A8'})),p[0],1.6,p[1]);b.scale.setScalar(.8);b.castShadow=false});
  list.push([0,.05,front-1,5,5]);
  lamps=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,blending:2,depthWrite:false}),list.length);
  var o=new T.Object3D();list.forEach(function(b,i){o.position.set(b[0],b[1],b[2]);o.rotation.set(-1.5708,0,0);o.scale.set(b[3],b[4],1);o.updateMatrix();lamps.setMatrixAt(i,o.matrix)});lamps.frustumCulled=false;S.add(lamps)}
function LAMPS(gz){return [[-2.7,gz+1.9],[2.7,gz+1.9],[-3,gz+5.4],[5.2,gz+4.6]]}
var gO=new T.Object3D();
function glassWalls(){glass=new T.InstancedMesh(gB,new T.MeshLambertMaterial({color:'#CFF1FF',transparent:true,opacity:.24,depthWrite:false}),doors.length*4);glass.frustumCulled=false;S.add(glass)}
function moveDoors(dt){
  var dirty=false,b=bot.g.position;
  doors.forEach(function(d,i){
    var want=inRoom===d.id||(Math.abs(b.x-d.x)<1.5&&Math.abs(b.z-d.z)<1.5)?1:0,hide=inRoom===d.id;
    d.k+=(want-d.k)*Math.min(1,dt*7);var v=hide?-2:Math.round(d.k*200);if(v===d.was)return;d.was=v;dirty=true;
    [[-1,0],[1,0],[-1,1],[1,1]].forEach(function(q,j){
      gO.position.set(d.x+q[0]*(q[1]?.4+d.k*.8:.8+d.side/2),.12+.55,d.z+(q[1]?.05:0));gO.scale.set(hide?0:q[1]?.78:d.side,1.1,.03);gO.updateMatrix();glass.setMatrixAt(i*4+j,gO.matrix)})});
  if(dirty)glass.instanceMatrix.needsUpdate=true}
var SKY={ /* top, horizon, hemisphere, its strength, sun, its strength, grass, lamps 0 to 1 */
  dawn:['#6FA6D6','#FFD7AE','#FFE9D6',1.6,'#FFD2A0',2,'#7DB884',.25],
  day:['#5FAEE6','#DDF0F5','#ffffff',2,'#FFF6E2',2.4,'#8CC08F',0],
  dusk:['#2C3E78','#F3A07A','#DCE0F2',1.5,'#FFC48E',1.7,'#4E8468',.65],
  night:['#06182A','#24557A','#A9C8E8',1.2,'#C9DCFF',1.15,'#2D6350',1]};
function light(){
  var k=SKY[phase],c=document.createElement('canvas');c.height=512;c.width=Math.round(Math.min(1600,Math.max(260,512*W/H)));var g=c.getContext('2d'),cw=c.width,q=g.createLinearGradient(0,0,0,300);
  q.addColorStop(0,k[0]);q.addColorStop(1,k[1]);g.fillStyle=q;g.fillRect(0,0,cw,512);
  if(phase==='night')for(var i=0;i<90;i++){g.fillStyle='rgba(255,255,255,'+(.3+(i%7)/10)+')';g.fillRect((i*397)%cw,(i*i*31)%230,i%9?1.5:2.5,i%9?1.5:2.5)}
  g.fillStyle=phase==='night'?'#F4F1DC':'#FFF6D8';g.beginPath();g.arc(cw*.62,phase==='day'?60:phase==='night'?70:120,phase==='night'?17:21,0,7);g.fill();
  if(S.background&&S.background.dispose)S.background.dispose();
  var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;S.background=t;if(S.fog)S.fog.color.set(k[1]);else S.fog=new T.Fog(k[1],34,75);
  if(winMat){winMat.map=t;winMat.needsUpdate=true}
  indoor();sun.color.set(k[4]);sun.intensity=k[5];S.userData.ground.material.color.set(k[6]);
  lamps.material.opacity=k[7]*.5;lamps.visible=k[7]>0;city.material.emissiveIntensity=k[7];S.userData.bulb.color.set(k[7]?'#FFE3A8':'#F2F0E9')}

/* the ceiling lights are on when you are inside */
function indoor(){var k=SKY[phase];hemi.color.set(inRoom?'#FFF6E6':k[2]);hemi.intensity=inRoom?Math.max(k[3],2.1):k[3]}

/* ---- inside a room: walls rise around you and the boards show what is really there ---- */
var HW=3.05,winMat=null;
function wrap(c,t,w,max){var out=[],l='';String(t).split(/\s+/).forEach(function(x){var n=l?l+' '+x:x;if(c.measureText(n).width>w&&l){out.push(l);l=x}else l=n});out.push(l);
  if(out.length>max){out.length=max;out[max-1]=out[max-1].replace(/.{2}$/,'')+'…'}
  return out.map(function(x){while(c.measureText(x).width>w&&x.length>3)x=x.slice(0,-2)+'…';return x})}
var FF='"Source Sans 3","Schibsted Grotesk",system-ui,sans-serif';
var DRAW={
  tasks:function(c,w,h,d){ /* cork board with sticky notes, late ones in pink */
    c.fillStyle='#C08E5C';c.fillRect(0,0,w,h);for(var i=0;i<260;i++){c.fillStyle=i%2?'rgba(90,55,25,.22)':'rgba(255,230,190,.2)';c.fillRect(i*71%w,i*i*13%h,4,4)}
    c.strokeStyle='#6F4A2A';c.lineWidth=16;c.strokeRect(8,8,w-16,h-16);
    if(!d.tasks.length){note(c,w/2-120,h/2-75,240,150,'#D8F5A0',d.tasksEmpty,-.03,32);return}
    d.tasks.slice(0,4).forEach(function(t,i){note(c,34+(i%2)*(w/2-24),34+(i>>1)*(h/2-22),w/2-46,h/2-48,t.late?'#FFB3C1':i%2?'#BFE8F7':'#FFF0A0',t.t,(i%2?.02:-.025),27,t.due)})},
  priority:function(c,w,h,d){
    c.fillStyle='#FBFBF8';c.fillRect(0,0,w,h);c.strokeStyle='#A9B4B4';c.lineWidth=16;c.strokeRect(8,8,w-16,h-16);
    c.fillStyle='#0B3048';c.font='700 40px '+FF;c.fillText('Priorities',36,66);c.fillStyle=LIME;c.fillRect(36,80,170,7);
    c.font='600 32px '+FF;c.fillStyle='#17455F';var y=130;(d.pri.length?d.pri.slice(0,4):['Nothing here yet. What matters most?']).forEach(function(t,i){wrap(c,(d.pri.length?(i+1)+'. ':'')+t,w-72,2).forEach(function(l,j){if(y<h-24)c.fillText(l,j?64:36,y);y+=36});y+=10})},
  goal:function(c,w,h,d){
    var n=d.goals.length,done=d.goals.filter(function(g){return g.done}).length;
    c.fillStyle=NAVY;c.fillRect(0,0,w,h);c.strokeStyle=LIME;c.lineWidth=12;c.strokeRect(6,6,w-12,h-12);
    c.fillStyle=LIME;c.font='700 66px '+FF;c.fillText('2027',34,80);c.textAlign='right';c.fillStyle='#F2F0E9';c.font='600 30px '+FF;c.fillText(n?done+' of '+n+' goals':'No goals yet',w-34,74);c.textAlign='left';
    c.fillStyle='#1F4D68';c.fillRect(34,102,w-68,20);c.fillStyle=LIME;if(n)c.fillRect(34,102,(w-68)*done/n,20);
    c.font='500 31px '+FF;var y=172;(n?d.goals.slice().sort(function(a,b){return a.done-b.done}).slice(0,Math.floor((h-190)/46)+1):[{t:'Click to add the first goal'}]).forEach(function(g){c.fillStyle=g.done?LIME:'#F2F0E9';c.fillText(wrap(c,(g.done?'✓ ':n?'○ ':'')+g.t,w-72,1)[0],34,y);y+=46})},
  review:function(c,w,h,d){
    c.fillStyle='#FBFBF8';c.fillRect(0,0,w,h);c.fillStyle='#D9485F';c.fillRect(0,0,w,h*.26);c.textAlign='center';c.fillStyle='#fff';c.font='700 64px '+FF;c.fillText('REVIEW',w/2,h*.19);
    c.fillStyle='#0B3048';c.font='700 190px '+FF;c.fillText(d.review==null?'–':d.review,w/2,h*.7);c.font='600 52px '+FF;c.fillText(d.review==null?'none yet':d.review===1?'day ago':'days ago',w/2,h*.9);c.textAlign='left'}
};
function note(c,x,y,w,h,col,t,rot,fs,foot){c.save();c.translate(x+w/2,y+h/2);c.rotate(rot);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(-w/2+6,-h/2+7,w,h);c.fillStyle=col;c.fillRect(-w/2,-h/2,w,h);c.fillStyle='#D9485F';c.beginPath();c.arc(0,-h/2+12,8,0,7);c.fill();
  c.fillStyle='#22303B';c.font='600 '+fs+'px '+FF;wrap(c,t,w-28,Math.max(1,Math.min(3,Math.floor((h-(foot?44:30))/(fs+3))))).forEach(function(l,i){c.fillText(l,-w/2+14,-h/2+40+i*(fs+3))});if(foot){c.font='500 21px '+FF;c.fillStyle='#5B4A50';c.fillText(foot,-w/2+14,h/2-9)}c.restore()}
function clearShell(){if(!shell)return;S.remove(shell);shell.traverse(function(m){if(m.isMesh){if(m.material.map&&m.material.map!==S.background)m.material.map.dispose();m.material.dispose();if(m.geometry!==gB)m.geometry.dispose()}});shell=null;winMat=null;hots.forEach(function(q){q.el.remove()});hots=[]}
function buildShell(r){
  clearShell();var g=shell=new T.Group(),w=r.ceo?CW:RW,wh=r.ceo?1.75:1.35,low=.12+wh*.8,back=.21+wh,len=RD+HALL-.12;g.position.set(r.cx,0,r.z0);S.add(g);
  var tint='#'+new T.Color('#F1EDE1').lerp(new T.Color(r.color),.16).getHexString();
  function b(x,y,z,bw,bh,bd,c,m){var q=mesh(gB,m||lam(c),x,y+bh/2,z,g);q.scale.set(bw,bh,bd);q.castShadow=false;return q}
  winMat=new T.MeshBasicMaterial({map:S.background});
  b(0,back,.08,w,HW-back,.16,tint);
  [-1,1].forEach(function(s){b(s*(w/2-.08),low,RD/2,.16,HW-low,RD,tint);b(s*(w/2-.08),0,RD+HALL/2-.06,.16,HW,HALL-.12,tint);
    b(s*(w/2-.17),low-.02,len/2,.05,.07,len,r.color);
    /* window with the sky outside */
    b(s*(w/2-.18),1.72,2.15,.05,1,1.7,'#FBFBF8');b(s*(w/2-.2),1.79,2.15,.05,.86,1.56,0,winMat);b(s*(w/2-.22),1.79,2.15,.05,.86,.05,'#FBFBF8')});
  b(0,HW,len/2,w,.08,len,'#F6F3EA');[1.2,3].forEach(function(z){b(0,HW-.05,z,w*.5,.05,.3,0,new T.MeshBasicMaterial({color:'#FFF8E3'}))});
  var bw=(w-.56)/3,by=back+.07+(HW-back-.2)/2,bh=Math.min(bw*.72,HW-back-.2);
  function pinup(k,x,y,z,pw,ph){var c=document.createElement('canvas');c.width=k==='review'?320:560;c.height=Math.round(c.width*ph/pw);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
    b(x,y-ph/2-.03,z-.02,pw+.06,ph+.06,.03,'#5B4230');var m=mesh(new T.PlaneGeometry(pw,ph),new T.MeshBasicMaterial({map:t}),x,y,z,g);m.castShadow=false;m.userData.hot=k;m.userData.c=c;hot(k,m,x,y-ph/2-(k==='review'?.16:.13),z);return m}
  function zone(k,x,y,z,zw,zh,zd,py){var m=mesh(gB,new T.MeshBasicMaterial({visible:false}),x,y,z,g);m.scale.set(zw,zh,zd);m.castShadow=false;m.userData.hot=k;hot(k,m,x,py,z+zd/2)}
  function hot(k,m,x,y,z){var e=document.createElement('button');e.className='hot';e.style.setProperty('--c',r.color);e.onclick=function(){opt.onHot(k)};stage.appendChild(e);hots.push({k:k,m:m,el:e,x:r.cx+x,y:y,z:r.z0+z})}
  ['tasks','priority','goal'].forEach(function(k,i){pinup(k,(i-1)*(bw+.06),by,.2,bw,bh)});
  var dx=r.ceo?-.7:-.95;zone('computer',dx,1.35,.75,.95,.95,.8,.93);
  if(r.ceo){pinup('review',2.1,1.42,.205,.44,.5);zone('note',1.75,.86,1.55,.7,.3,.7,.72)}
  else{pinup('review',w/2-.5,1.36,.74,.36,.38);zone('note',w/2-.5,.65,.45,.6,1.1,.56,.42)}
  if(r.sign)r.sign.visible=false;
  paintBoards();g.scale.y=REDUCED?1:.02}
function paintBoards(){
  if(!shell||!opt.data)return;var d=opt.data(inRoom);
  hots.forEach(function(q){var c=q.m.userData.c;if(c){var x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);DRAW[q.k](x,c.width,c.height,d);q.m.material.map.needsUpdate=true}q.el.innerHTML='<span></span>';q.el.firstChild.textContent=d.labels[q.k];q.w=q.el.offsetWidth/2+6})}
function roomCam(r){
  var a=W/H,w=r.ceo?CW:RW,z=RD+(a<1.15?1.25:1.3),f=2*Math.atan(Math.max(Math.tan(.34),(w/2-.12)/(z-.2)/a))*57.2958;
  return {p:V(r.cx,2.05,r.z0+z),l:V(r.cx,a<1.15?.95:1.42,r.z0+.2),f:Math.min(84,f)}}
function toRoom(id,cb,from,now){
  var r=byId(id),c;inRoom=id;setHover(null);buildShell(r);indoor();c=roomCam(r);
  if(from){cp.set(r.cx,2.6,r.z0+RD+HALL+1.6);cl.copy(c.l);cf=c.f}
  people.forEach(function(p){if(p.guest===id||p.walk)p.g.visible=false});
  fly(c.p,c.l,now?0:from?.75:1.1,function(){mode='room';if(cb)cb()},c.f)}
function leaveRoom(){inRoom=null;indoor();if(ceo.sign)ceo.sign.visible=true;clearShell();people.forEach(function(p){p.g.visible=true})}

/* ---- camera ---- */
function frameAll(){ /* closest camera, at a fixed angle, that still sees every room */
  cam.fov=FOV;cam.clearViewOffset();cam.updateProjectionMatrix();var x1=.97-2*Math.abs(shiftTo)/W,pitch=tall?.98:.8,look=V(0,.4,front/2-.1),dir=V(0,Math.sin(pitch),Math.cos(pitch)),pts=[],lo=6,hi=90;
  [-1,1].forEach(function(s){[0,front-.6].forEach(function(z){[0,2.1].forEach(function(y){pts.push(V(s*(edge+.1),y,z))})})});
  function ok(d){cam.position.copy(look).addScaledVector(dir,d);cam.lookAt(look);cam.updateMatrixWorld();return pts.every(function(p){var q=p.clone().project(cam);return Math.abs(q.x)<x1&&q.y<(tall?.9:.86)&&q.y>-.97})}
  for(var i=0;i<22;i++){var m=(lo+hi)/2;ok(m)?hi=m:lo=m}
  over={p:look.clone().addScaledVector(dir,hi),l:look};S.fog.near=hi+14;S.fog.far=hi+60}
var cp=V(0,5,20),cl=V(0,0,0);
function fly(p,l,dur,cb,f){f=f||FOV;if(REDUCED||!dur){cp.copy(p);cl.copy(l);cf=f;tween=null;mode='hold';if(cb)cb();return}tween={p0:cp.clone(),l0:cl.clone(),f0:cf,p:p,l:l,f:f,t:0,d:dur,cb:cb};mode='tween'}
function toOverview(d){if(inRoom)leaveRoom();fly(over.p,over.l,d,function(){mode='overview'})}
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
  else if(pending){var p=pending;pending=null;put(p.id);tween=null;toRoom(p.id,p.cb,true)}}
function intro(cb){
  introDone=cb;if(REDUCED){put(ceo.id);gateT=1;toOverview(0);finishIntro();return}
  stage.classList.add('intro');var gz=S.userData.gz;bot.g.position.set(0,0,gz+4.6);bot.at=null;
  cp.set(tall?.8:2.6,1.75,gz+(tall?11.5:9.8));cl.set(0,tall?2.2:2.05,gz);mode='gate'}
function visit(id,cb){if(inRoom)leaveRoom();if(REDUCED||bot.at===id){put(id);toRoom(id,cb);return}pending={id:id,cb:cb};mode='follow';goTo(id,function(){if(!pending)return;pending=null;toRoom(id,cb)})}
function enter(id,cb){if(introDone)finishIntro();pending=null;if(inRoom)leaveRoom();put(id);
  stage.classList.remove('cut');void stage.offsetWidth;stage.classList.add('cut');toRoom(id,cb,true)}
function computer(cb){if(inRoom)toScreen(byId(inRoom),cb)}

/* ---- labels and speech are HTML so they stay sharp and tappable ---- */
var tags={},sayEl=document.createElement('div');sayEl.className='say';sayEl.hidden=true;stage.appendChild(sayEl);var sayT=0;
rooms.forEach(function(r){var b=document.createElement('button');b.type='button';b.className='tag3'+(r.ceo?' ceo':'');b.tabIndex=-1;b.style.setProperty('--c',r.color);b.innerHTML='<span></span><b hidden></b>';b.firstChild.textContent=r.name;b.onclick=function(){opt.onPick(r.id)};b.onpointerenter=function(){setHover(r.id)};b.onpointerleave=function(){setHover(null)};stage.appendChild(b);tags[r.id]=b});
var pv=V(0,0,0);
function pin(el,x,y,z,m){pv.set(x,y,z).project(cam);m=m||-1e4;el.style.transform='translate(-50%,-100%) translate('+Math.max(m,Math.min(W-m,(pv.x+1)/2*W)).toFixed(1)+'px,'+((1-pv.y)/2*H).toFixed(1)+'px)'}
function setHover(id){hover=id;canvas.style.cursor=id?'pointer':'default';if(!glow)return;glow.visible=!!id&&mode==='overview';if(id){var r=byId(id),w=r.ceo?CW:RW;glow.scale.set(w+.05,1.5,RD+.05);glow.position.set(r.cx,.85,r.z0+RD/2)}}

/* ---- every frame ---- */
function tick(dt,noDraw){
  time+=dt;
  if(mode==='gate'){gateT=Math.min(1,Math.max(gateT,(time-(intro.t0||(intro.t0=time))-.7)/1.5));
    if(gateT>=1){mode='walkin';bot.speed=(bot.g.position.z-ceo.door.z)/3.4;bot.path=[V(0,0,ceo.door.z),ceo.seat.clone()];bot.cb=function(){bot.at=ceo.id;toOverview(1.5);finishIntro()}}}
  var e=1-Math.pow(1-gateT,3);gate.forEach(function(d){d.g.rotation.y=d.s*e*1.75});
  /* bot */
  moveDoors(dt);if(shell&&shell.scale.y<1)shell.scale.y=Math.min(1,shell.scale.y+dt*2.2);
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
  var ease=Math.min(1,dt*6);
  people.forEach(function(p){
    if(p.walk){var q=p.g.position,sw=Math.sin(time*8+p.ph);q.x+=p.dir*dt*.85;if(Math.abs(q.x)>edge-.7){q.x=Math.sign(q.x)*(edge-.7);p.dir=-Math.sign(q.x)}
      var ty=p.dir>0?-1.57:1.57;p.g.rotation.y+=Math.atan2(Math.sin(ty-p.g.rotation.y),Math.cos(ty-p.g.rotation.y))*ease;p.l[0].rotation.x=sw*.5;p.l[1].rotation.x=-sw*.5;p.a.forEach(function(a){a.rotation.x=.95});return}
    p.h.rotation.y=Math.sin(time*.7+p.ph)*.35;
    /* you came in: roll the chair aside, turn round and wave */
    var here=p.room&&p.room===inRoom,hi=here||(p.greet&&mode==='walkin');
    if(p.room){p.g.position.x+=((here?p.x-.72:p.x)-p.g.position.x)*ease;p.g.position.z+=((here?p.z-.1:p.z)-p.g.position.z)*ease;p.g.rotation.y+=((here?3.6:0)-p.g.rotation.y)*ease}
    if(p.stand)p.a[1].rotation.x=hi?2.7+Math.sin(time*9)*.3:-.9+Math.sin(time*1.6+p.ph)*.5;
    else{p.a.forEach(function(a,i){a.rotation.x=1.15+Math.sin(time*11+p.ph+i*2.2)*.12});
      if(here||late[p.room])p.a[here?0:1].rotation.x=2.75+Math.sin(time*(here?8:3)+p.ph)*.25}}); /* a raised hand means something is late here */
  if(seatCeo){var sc0=seatCeo.userData,ci=inRoom===ceo.id;seatCeo.position.x+=((ci?sc0.x-1.15:sc0.x)-seatCeo.position.x)*ease;seatCeo.position.z+=((ci?sc0.z-.2:sc0.z)-seatCeo.position.z)*ease;seatCeo.rotation.y+=((ci?-.9:0)-seatCeo.rotation.y)*ease}
  spin.forEach(function(q){if(q.k==='rise'){var f=(time*.35+q.ph)%1.6;q.m.position.y=q.y+f;q.m.material.opacity=.6*(1-f/1.6)}else q.m.position.y=q.y+Math.sin(time*1.4+q.ph)*.07});
  if(time-(tick.s||0)>.45){tick.s=time;paintScreen()}
  /* camera */
  if(tween){tween.t+=dt/tween.d;var k=Math.min(1,tween.t);k=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;cp.lerpVectors(tween.p0,tween.p,k);cl.lerpVectors(tween.l0,tween.l,k);cf=tween.f0+(tween.f-tween.f0)*k;if(tween.t>=1){var c=tween.cb;tween=null;if(c)c()}}
  else if(mode==='walkin'||mode==='follow'){var b=g.position,a=1-Math.exp(-dt*(mode==='follow'?4:2.6));cp.lerp(pv.set(b.x*(tall?.9:.85),tall?6.5:5,mode==='follow'?Math.min(b.z+(tall?8.5:7),S.userData.gz-.7):b.z+(tall?8.5:7)),a);cl.lerp(pv.set(b.x,.9,b.z-(mode==='follow'?.1:1)),a)}
  cam.position.copy(cp);if(mode==='overview'&&!REDUCED){cam.position.x+=ptr.x*1.6;cam.position.y+=ptr.y*-.5}
  if(mode==='room'&&!REDUCED){cam.position.x+=ptr.x*.35;cam.position.y+=ptr.y*-.12}
  shift+=((mode==='overview'||mode==='tween'&&!inRoom?shiftTo:0)-shift)*Math.min(1,REDUCED?1:dt*4);
  cam.fov=cf;if(Math.abs(shift)>.5)cam.setViewOffset(W,H,-shift,0,W,H);else cam.clearViewOffset();cam.updateProjectionMatrix();
  cam.lookAt(cl);cam.updateMatrixWorld();
  if(glow.visible&&mode!=='overview')glow.visible=false;
  stage.classList.toggle('over',mode==='overview');stage.classList.toggle('inroom',mode==='room');
  if(mode==='room')hots.forEach(function(q){pin(q.el,q.x,q.y,q.z,q.w)});
  rooms.forEach(function(r){pin(tags[r.id],r.cx,r.ceo?2.35:1.85,r.z0+.1)});
  if(!sayEl.hidden){pin(sayEl,g.position.x,1.98,g.position.z);if(time>sayT)sayEl.hidden=true}
  if(!noDraw){if(quality<2&&frames++%2===0||frames<3)R.shadowMap.needsUpdate=true;R.render(S,cam)}}
function loop(now){if(!running)return;raf=requestAnimationFrame(loop);var gap=now-last,dt=Math.min(.1,gap/1e3);last=now;tick(dt);
  if(quality<2&&gap<400){slow+=gap>36?1:-1;if(slow<0)slow=0;if(slow>70){slow=0;quality++;R.setPixelRatio(ratio());R.setSize(W,H,false)}}}
function start(){if(running||document.hidden)return;running=true;last=performance.now();raf=requestAnimationFrame(loop)}
function stop(){running=false;cancelAnimationFrame(raf)}
var paused=false;
function resize(){
  var b=stage.getBoundingClientRect();if(b.width<2||b.height<2)return;W=b.width;H=b.height;
  R.setPixelRatio(ratio());R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();
  var t=W/H<1.15;
  if(t!==tall){tall=t;var at=bot&&(bot.at||ceo.id),was=inRoom||(pending&&pending.id),cb=pending?pending.cb:inRoom&&tween?tween.cb:null;clearShell();inRoom=null;build();
    if(was){pending=null;tween=null;gateT=1;put(was);toRoom(was,cb,false,true)}else if(at){if(introDone)finishIntro();put(at);pending=null;gateT=1;tween=null;mode='overview'}}
  light();frameAll();if(inRoom){var rc=roomCam(byId(inRoom));if(mode==='room'){cp.copy(rc.p);cl.copy(rc.l);cf=rc.f}else if(tween){tween.p=rc.p;tween.l=rc.l;tween.f=rc.f}}
  if(mode==='overview'){cf=FOV;cp.copy(over.p);cl.copy(over.l)}
  if(!running)tick(0)}
var ray=new T.Raycaster(),v2=new T.Vector2();
function pick(e){var b=canvas.getBoundingClientRect();v2.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(v2,cam);var h=ray.intersectObjects(hits)[0];return h?h.object.userData.id:null}
function pickHot(e){pick(e);var h=ray.intersectObjects(hots.map(function(q){return q.m}))[0];return h?h.object.userData.hot:null}
canvas.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;var b=canvas.getBoundingClientRect();ptr.x=(e.clientX-b.left)/b.width*2-1;ptr.y=(e.clientY-b.top)/b.height*2-1;if(mode==='room'){var k=pickHot(e);canvas.style.cursor=k?'pointer':'default';hots.forEach(function(q){q.el.classList.toggle('on',q.k===k)});return}
  setHover(mode==='overview'?pick(e):null)});
canvas.addEventListener('pointerleave',function(){setHover(null)});
canvas.addEventListener('click',function(e){if(introDone||pending){skip();return}if(mode==='room'){var k=pickHot(e);if(k)opt.onHot(k);return}
  if(mode!=='overview')return;var id=pick(e);if(id)opt.onPick(id)});
var ro=new ResizeObserver(resize);ro.observe(stage);
function vis(){if(document.hidden)stop();else if(!paused)start()}
document.addEventListener('visibilitychange',vis);
phase=opt.phase||'night';resize();
return {start:start,stop:stop,tick:tick,intro:intro,skip:skip,visit:visit,enter:enter,
  isBusy:function(){return !!(introDone||pending||tween)},
  pause:function(){paused=true;stop()},
  leave:function(){paused=false;start();toOverview(.9)}, /* back to the overview */
  computer:computer,
  back:function(cb){paused=false;start();var c=roomCam(byId(inRoom));fly(c.p,c.l,.7,function(){mode='room';if(cb)cb()},c.f)}, /* from the computer back into the room */
  inside:function(){return inRoom},repaint:paintBoards,
  setShift:function(px){shiftTo=px;frameAll();if(tween&&!inRoom){tween.p=over.p;tween.l=over.l}else if(mode==='overview'){cp.copy(over.p);cl.copy(over.l)}},
  info:function(){return {calls:R.info.render.calls,tris:R.info.render.triangles,mode:mode,quality:quality}},
  setPhase:function(p){phase=p;light();if(!running)tick(0)},
  setBadges:function(b,l){late=l||{};rooms.forEach(function(r){var e=tags[r.id].lastChild;e.className=late[r.id]?'late':'';e.hidden=!b[r.id];e.textContent=b[r.id]||''})},
  say:function(t,ms){sayEl.hidden=!t;sayEl.textContent=t||'';sayT=time+(ms||6000)/1e3},
  destroy:function(){stop();clearShell();ro.disconnect();document.removeEventListener('visibilitychange',vis);R.dispose()}};
};
