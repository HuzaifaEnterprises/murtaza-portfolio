/* The Kutlerri page's own copy of /brain/scene.js, with one extra room: Kutlerri, with an empty chair (r.empty), a catering table (PROP.kutlerri) and a name plate.
   A copy on purpose, so changes to the private office never touch this page. */
/* The 3D office (three.js, in vendor/). This file is the world and the camera; kit.js holds materials and furniture, people.js the staff.
   Views: arrival (gate, lobby, receptionist), walking behind the CEO, inside a room (boards show live data from opt.data), the computer, and the overview from above.
   Wide screens get two rooms per side, tall screens one. Rows grow with the rooms in rooms.js. Returns null without WebGL. */
window.BrainScene=function(stage,rooms,opt){
var T=window.THREE;if(!T||!window.BrainKit||!window.BrainPeople)return null;
var canvas=stage.querySelector('canvas'),R;
/* is there a graphics chip at work? Without one (graphics acceleration off, old drivers) the processor paints every dot, and the office must ask for much less */
var GPU=(function(){try{var x=document.createElement('canvas').getContext('webgl2'),i=x.getExtension('WEBGL_debug_renderer_info'),s=String(x.getParameter(i?i.UNMASKED_RENDERER_WEBGL:x.RENDERER));x=x.getExtension('WEBGL_lose_context');if(x)x.loseContext();return s}catch(e){return ''}})();
var SOFT=/swiftshader|basic render|llvmpipe|softpipe|software/i.test(GPU)&&!/[?&]full\b/.test(location.search);
try{R=new T.WebGLRenderer({canvas:canvas,antialias:!SOFT,powerPreference:'high-performance'})}catch(e){return null}
var REDUCED=!!opt.reduced||SOFT,LITE=!!opt.lite,LIME='#B9F12F',NAVY='#0B3048',COMPANY='Murtaza AI Automation';
var SMALL=window.BrainPeople.small;
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.shadowMap.autoUpdate=false;R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=.86;R.outputColorSpace=T.SRGBColorSpace;
/* How it stays fast: the whole office is only drawn while you move. When you stand still, that picture and its depth are kept,
   and only the people near you, the second hand and the air conditioning are drawn on top (see rest()). Shadows of the building are drawn once per light.
   While you move the picture is a little less sharp, and gets less sharp by itself on a slow device (see pace()). */
/* LITE (/brain, the owner's own office): simpler rooms with hub screens on the walls, no garden or city, small people, no walking, fewer dots. The visit at /office does not use it */
var MOVE=[1.25,1,.75,.55],quality=SMALL?1:0,pr=0;
function saved(v){try{if(v)localStorage.setItem('office-speed',JSON.stringify({q:v,t:Date.now()}));else{var o=JSON.parse(localStorage.getItem('office-speed')||'null');return o&&Date.now()-o.t<2592e5?o.q:0}}catch(e){return 0}}
(function(){var q=saved();if(q>3){quality=3;REDUCED=true}else if(q)quality=Math.max(quality,q)})();
function sharp(r){r=Math.min(r,window.devicePixelRatio||1);if(SOFT)r=Math.min(1,Math.sqrt(420e3/(W*H)));if(r===pr)return;pr=r;R.setPixelRatio(r);R.setSize(W,H,false)}
var S=new T.Scene(),cam=new T.PerspectiveCamera(38,2,.08,260),W=1,H=1,tall=null;
var K=window.BrainKit(T,Math.min(SMALL?2:8,R.capabilities.getMaxAnisotropy())),M=K.mats,P=window.BrainPeople(T,K.mat);
var world=null,tops=null,caps=null,folk=new T.Group(),hits=[],gate=[],doors=[],glow,sky,city,leaf,dyn=[],clocks=[],plants=[],chairsAt=[],sofas=[];S.add(folk);
var RW=4.8,RD=4.4,HALL=2,CW=6.4,WH=2.9,CUT=1.45,per=0,rowsN=2,front=0,edge=0,ends=[],zL=0,LX=1.15;
var time=0,raf=0,running=false,last=0,mode='hold',tween=null,over=null,hover=null,phase=opt.phase||'night',eye=false,dead=false;
var FOV=34,cf=FOV,inRoom=null,shell=null,hots=[],late={},counts={},shift=0,shiftTo=0;
function V(x,y,z){return new T.Vector3(x,y,z)}
function byId(id){return rooms.filter(function(r){return r.id===id})[0]}
var ceo=byId('ceo')||rooms.filter(function(r){return r.ceo})[0];
function soft(c,k){return '#'+new T.Color(c).lerp(new T.Color('#8E8A82'),k).getHexString()}
function plane(w,h,draw,px){var c=document.createElement('canvas');c.width=px||512;c.height=Math.round(c.width*h/w);draw(c.getContext('2d'),c.width,c.height);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  var m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,toneMapped:false}));m.userData.c=c;return m}
function put(m,x,y,z,ry,g){m.position.set(x,y,z);m.rotation.y=ry||0;(g||world).add(m);return m}

/* green text on every old computer */
var sc=document.createElement('canvas');sc.width=192;sc.height=144;var sx=sc.getContext('2d'),lines=[];for(var i=0;i<10;i++)lines.push(.2+Math.random()*.7);
var stex=new T.CanvasTexture(sc);stex.colorSpace=T.SRGBColorSpace;
function paintScreen(){var g=sx.createRadialGradient(96,70,10,96,72,130);g.addColorStop(0,'#0d3b2c');g.addColorStop(1,'#041510');sx.fillStyle=g;sx.fillRect(0,0,192,144);sx.fillStyle=LIME;sx.shadowColor=LIME;sx.shadowBlur=4;lines.push(.2+Math.random()*.7);lines.shift();lines.forEach(function(l,i){for(var x=0,k=i;x<l;k++){var w=.05+(k*7%5)*.03;sx.fillRect(16+(i%3===1?12:0)+x*150,14+i*12,Math.min(w,l-x)*150,4);x+=w+.025}});sx.shadowBlur=0;sx.fillStyle='rgba(0,0,0,.22)';for(i=0;i<144;i+=3)sx.fillRect(0,i,192,1);stex.needsUpdate=true}
paintScreen();
var smat=new T.MeshBasicMaterial({map:stex,toneMapped:false}),sgeo=new T.PlaneGeometry(K.SCREEN[0],K.SCREEN[1]);

/* ---- walls: the part above CUT is lifted off in the overview, like an architect's model ---- */
var B,U,C;
function vbox(mat,x,z,w,d,y0,y1,col){var h;if(y0<CUT){h=Math.min(y1,CUT)-y0;B.box(mat,x,y0,z,w,h,d,col)}if(y1>CUT){h=y1-Math.max(y0,CUT);U.box(mat,x,Math.max(y0,CUT),z,w,h,d,col);if(y0<CUT&&mat!=='glass')C.box('matte',x,CUT-.004,z,w+.004,.008,d+.004,'#2B3036')}}
/* straight wall along x or z with window holes [from,to,sill,head] */
function wall(ax,a,b,at,th,col,wins){wins=wins||[];var p=a;function seg(s,e,y0,y1){if(e-s<.01||y1-y0<.01)return;var m=(s+e)/2;ax==='x'?vbox('wall',m,at,e-s,th,y0,y1,col):vbox('wall',at,m,th,e-s,y0,y1,col)}
  wins.forEach(function(w){seg(p,w[0],0,WH);seg(w[0],w[1],0,w[2]);seg(w[0],w[1],w[3],WH);p=w[1];
    var m=(w[0]+w[1])/2,L=w[1]-w[0],n=Math.max(1,Math.round(L/.9));function bar(u,y0,y1,t){ax==='x'?vbox('dark',u,at,t,.07,y0,y1,'#1E2225'):vbox('dark',at,u,.07,t,y0,y1,'#1E2225')}
    for(var i=0;i<=n;i++)bar(w[0]+L*i/n,w[2],w[3],.045);bar(m,w[2],w[2]+.045,L);bar(m,w[3]-.045,w[3],L);
    ax==='x'?vbox('glass',m,at,L,.015,w[2],w[3]):vbox('glass',at,m,.015,L,w[2],w[3]);
    if(w[2]>.2)ax==='x'?B.box('stone',m,w[2]-.03,at,L+.08,.03,th+.12,'#EDEAE4'):B.box('stone',at,w[2]-.03,m,th+.12,.03,L+.08,'#EDEAE4')});seg(p,b,0,WH)}
function glassFront(x,z,w,open){ /* black steel, clear glass, a gap for the sliding doors */
  var hw=w/2,h=2.25;[-hw+.03,-open/2-.03,open/2+.03,hw-.03].forEach(function(o){vbox('dark',x+o,z,.06,.07,0,h,'#1E2225')});
  [-1,1].forEach(function(s){var L=hw-open/2-.09,m=x+s*(open/2+.06+L/2);vbox('glass',m,z,L,.014,.05,h);vbox('dark',m,z,L,.06,0,.05,'#1E2225');vbox('dark',m,z,L,.03,1.02,1.05,'#1E2225');if(L>1.3)vbox('dark',m,z,.035,.05,.05,h,'#1E2225')});
  U.box('dark',x,h,z,w,.07,.08,'#1E2225');U.box('wall',x,h+.07,z,w,WH-h-.07,.1,'#F1EEE7')}
/* soft dark edges where things stand on the floor. Cheap, and it is what makes furniture look heavy */
var shades;
function shade(x,z,w,d,a){shades.push([x,z,w,d,a==null?.55:a])}
function flushShades(){var c=document.createElement('canvas');c.width=c.height=64;var g=c.getContext('2d'),im=g.createImageData(64,64);for(var y=0;y<64;y++)for(var x=0;x<64;x++){var e=function(t){t=Math.min(t,63-t)/20;t=Math.min(1,t);return t*t*(3-2*t)},i=(y*64+x)*4;im.data[i+3]=255*e(x)*e(y)}g.putImageData(im,0,0);
  [.3,.55].forEach(function(a){var l=shades.filter(function(s){return (s[4]>.4)===(a>.4)});if(!l.length)return;var m=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:a,color:'#0b0a08',depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),l.length),o=new T.Object3D();
    l.forEach(function(s,i){o.position.set(s[0],.022,s[1]);o.rotation.set(-Math.PI/2,0,0);o.scale.set(s[2]*1.5,s[3]*1.5,1);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.frustumCulled=false;m.renderOrder=1;world.add(m)})}
function acUnit(x,y,z,ry,g){if(LITE)return {}; /* the moving parts: the flap, the display and the ribbons in the air stream */
  var a=new T.Group();a.position.set(x,y,z);a.rotation.y=ry;(g||tops).add(a);
  var f=new T.Mesh(new T.BoxGeometry(.78,.012,.07),K.mat({color:'#F2F4F4',roughness:.5}));f.position.set(0,.03,.215);a.add(f);
  var d=plane(.13,.05,function(c,w,h){c.fillStyle='#10181C';c.fillRect(0,0,w,h);c.fillStyle='#9FF3E4';c.font='600 '+h*.8+'px "IBM Plex Mono",monospace';c.textAlign='center';c.textBaseline='middle';c.fillText('22°',w/2,h*.54)},128);d.position.set(.32,.15,.2075);a.add(d);
  var rb=[-.24,.02,.27].map(function(o,i){var p=new T.Group();p.position.set(o,.035,.22);var m=new T.Mesh(new T.PlaneGeometry(.009,.13),new T.MeshBasicMaterial({color:'#F4F7F8',transparent:true,opacity:.75,side:T.DoubleSide}));m.position.y=-.065;p.add(m);a.add(p);return p});
  var it={up:function(){f.rotation.x=.5+Math.sin(time*.7+x)*.45;rb.forEach(function(p,i){p.rotation.x=-.75-Math.sin(time*9+i*2)*.13-Math.sin(time*5.3+i)*.1;p.rotation.z=Math.sin(time*7+i*1.7)*.12})},g:a};dyn.push(it);return it}
function wallClock(x,y,z,ry,g,r){
  r=r||.19;var a=new T.Group();a.position.set(x,y,z);a.rotation.y=ry||0;(g||tops).add(a);
  var rim=new T.Mesh(new T.CylinderGeometry(r,r,.035,40),K.mat({color:'#1B1E20',roughness:.35,metalness:.5}));rim.rotation.x=Math.PI/2;a.add(rim);
  var f=plane(r*1.86,r*1.86,function(c,w){c.translate(w/2,w/2);c.fillStyle='#FBFAF5';c.beginPath();c.arc(0,0,w/2,0,7);c.fill();c.fillStyle='#1B1E20';for(var i=0;i<60;i++){c.save();c.rotate(i*Math.PI/30);c.fillRect(i%5?-1:-3.5,-w*.47,i%5?2:7,i%5?w*.025:w*.065);c.restore()}c.font='600 '+w*.115+'px "Schibsted Grotesk",sans-serif';c.textAlign='center';c.textBaseline='middle';for(i=1;i<13;i++)c.fillText(i,Math.sin(i*.5236)*w*.345,-Math.cos(i*.5236)*w*.345)},256);f.position.z=.0185;a.add(f);
  function hand(l,w,c,z){var p=new T.Group();p.position.z=z;var m=new T.Mesh(new T.PlaneGeometry(w,l),new T.MeshBasicMaterial({color:c}));m.position.y=l*.4;p.add(m);a.add(p);return p}
  var q={h:hand(r*.62,.014,'#1B1E20',.022),m:hand(r*.92,.01,'#1B1E20',.024),s:hand(r*.98,.004,'#D9485F',.026),g:a};clocks.push(q);return q}

/* ---- things that say which department this is. x,z = middle of a 1.4 by 1.2 space ---- */
var BALL=null;
var PROP={
  /* a catering order, ready to go: trays, a silver cloche, bags, and tickets on a rail */
  kutlerri:function(b){b.box('ash',0,.72,0,1.3,.04,.62);[[-1,-1],[-1,1],[1,-1],[1,1]].forEach(function(s){b.box('dark',s[0]*.6,0,s[1]*.26,.045,.72,.045,'#24282B')});b.box('ash',0,.26,0,1.2,.025,.54);
    [['#D9793B',-.4],['#8FB35A',-.12]].forEach(function(q){b.box('metal',q[1],.76,.12,.25,.05,.3,'#D5D8DA',{r:.01});b.box('matte',q[1],.808,.12,.21,.012,.26,q[0])});
    b.cyl('metal',.28,.76,.06,.19,.19,.018,'#D5D8DA',{n:32});b.put('metal',new T.SphereGeometry(.165,28,12,0,6.3,0,1.57),.28,.778,.06,'#E4E6E8');b.ball('metal',.28,.955,.06,.02,'#C9A35A');
    [[-.38,'#C79A66'],[-.08,'#9B7BF0'],[.24,'#C79A66']].forEach(function(q,i){b.box('card',q[0],.285,.02,.24,.3,.17,q[1],{ry:(i-1)*.12});b.put('dark',new T.TorusGeometry(.045,.006,6,16,3.14),q[0],.585,.02,'#3A2A1A')});
    b.box('metal',0,1.22,-.27,1.2,.03,.03,'#C9CDD0');[-.58,.58].forEach(function(x){b.box('metal',x,.76,-.27,.02,.47,.02,'#C9CDD0')});for(var i=0;i<6;i++)b.box('matte',-.45+i*.18,1.02,-.25,.12,.2,.003,i<1?'#9B7BF0':i<4?'#E3D8FF':'#F6F4EE',{ry:(i%2?.06:-.05)})},
  /* own reels: a phone on a tripod between a ring light and a softbox */
  content:function(b){function legs(x,z){[0,2.09,4.19].forEach(function(a){b.put('dark',new T.CylinderGeometry(.011,.011,.72,8),x+Math.cos(a)*.18,.33,z+Math.sin(a)*.18,'#16181A',Math.sin(a)*-.5,0,Math.cos(a)*.5)})}
    legs(0,0);b.cyl('dark',0,.55,0,.014,.014,.62,'#16181A',{n:10});b.box('gloss',0,1.16,.01,.085,.175,.01,'#0F1112',{r:.004});b.box('glow',0,1.17,.016,.075,.155,.002,'#2C6C93');b.put('glow',new T.TorusGeometry(.2,.02,10,40),0,1.25,-.02,'#FFF6E6');b.put('dark',new T.TorusGeometry(.202,.028,8,40),0,1.25,-.036,'#1B1D1F');
    legs(.55,-.3);b.cyl('dark',.55,.55,-.3,.014,.014,.95,'#16181A',{n:10});b.put('dark',new T.BoxGeometry(.52,.52,.16),.5,1.62,-.27,'#1B1D1F',.12,-.5);b.put('glow',new T.BoxGeometry(.47,.47,.01),.462,1.61,-.19,'#FFF8EA',.12,-.5);
    b.box('ash',-.5,0,.1,.42,.46,.36);b.box('dark',-.5,.46,.1,.2,.09,.12,'#1B1D1F',{r:.012});b.cyl('gloss',-.5,.505,.2,.034,.034,.05,'#101112',{rx:1.5708})},
  /* the sea: a model sailing boat and a chart on a table */
  gwadar:function(b){b.box('walnut',0,.7,0,1.2,.04,.62);[[-1,-1],[-1,1],[1,-1],[1,1]].forEach(function(s){b.box('walnut',s[0]*.54,0,s[1]*.26,.05,.7,.05)});b.box('matte',.18,.741,.08,.66,.003,.42,'#EADFC2',{ry:.12});b.box('matte',.1,.7445,.06,.3,.002,.36,'#7FB6C4',{ry:.12});[[.3,.02],[.38,.12],[.26,.18]].forEach(function(q){b.cyl('matte',q[0],.744,q[1],.012,.012,.006,'#D9485F',{n:10})});
    b.box('walnut',-.3,.74,-.08,.3,.03,.12);b.put('gloss',new T.CylinderGeometry(.075,.03,.42,16,1).scale(1,1,.42),-.3,.83,-.08,'#22455C',0,0,1.5708);b.cyl('ash',-.3,.84,-.08,.006,.006,.52,'#B28B5C',{n:8});[[-.2,.34],[-.41,.26]].forEach(function(q,i){var g=new T.CylinderGeometry(0,.14-i*.04,q[1]+.06,3);g.scale(1,1,.08);b.put('matte',g,q[0]-.0,1.08-i*.03,-.08,'#FBF8EF')})},
  crochet:function(b){b.cyl('fabric',0,0,0,.34,.27,.3,'#B58A5A');[['#C9738D',-.13,.3,.05,.12],['#D9B45C',.12,.31,.09,.11],['#6FA6B8',.05,.32,-.12,.12],['#EFE9DC',-.08,.4,-.03,.1]].forEach(function(q){b.put('fabric',new T.SphereGeometry(q[4],18,14),q[1],q[2]+.05,q[3],q[0],q[1]*9,q[3]*20,1)});b.box('fabric',.46,0,-.3,.5,.42,.4,'#D9CBB4',{r:.06});['#C9738D','#EFE9DC','#8FA98B'].forEach(function(c,i){b.box('fabric',.46,.42+i*.05,-.3,.42,.05,.32,c,{r:.022})});b.cyl('metal',-.05,.42,.02,.005,.005,.3,'#C9CDD0',{rz:.5,n:8})},
  bbb:function(b){b.box('ash',0,.72,0,1.15,.035,.5);b.box('ash',0,.32,0,1.1,.025,.46);[-1,1].forEach(function(s){b.box('dark',s*.53,0,0,.035,.72,.44,'#24282B')});['#E9A9BC','#9FD4DC','#F1DFA6','#C5B2DD','#B9D9B0'].forEach(function(c,i){b.ball('matte',-.42+i*.12,.8,.12,.05,c);b.box('matte',-.4+i*.17,.345,.05,.13,.05,.09,c,{r:.012})});for(var i=0;i<4;i++){b.cyl('gloss',.12+i*.12,.755,-.08,.032,.034,.17,['#F6F3EC','#BFE3EA','#F3D3DC','#F6F3EC'][i]);b.cyl('plastic',.12+i*.12,.925,-.08,.012,.014,.05,'#2A2E31')}},
  tiktok:function(b){[0,2.09,4.19].forEach(function(a){b.put('dark',new T.CylinderGeometry(.011,.011,.72,8),Math.cos(a)*.2,.3,Math.sin(a)*.2,'#16181A',Math.sin(a)*-.58,0,Math.cos(a)*.58)});b.cyl('dark',0,.5,0,.013,.013,.95,'#16181A',{n:10});b.put('glow',new T.TorusGeometry(.21,.022,10,40),0,1.62,0,'#FFF6E6');b.put('dark',new T.TorusGeometry(.212,.03,8,40),0,1.62,-.018,'#1B1D1F');b.box('gloss',0,1.53,.01,.078,.16,.009,'#111315',{r:.004});[[.6,.34,.34],[.62,.26,.28]].forEach(function(q,i){b.box('card',.42,i*.34,0,q[0]*.75,q[1],q[2]+.1,i?'#C79A66':'#B98B58',{ry:i*.2});b.box('gloss',.42,i*.34+q[1],0,.05,.002,q[2]+.1,'#D9C39A',{ry:i*.2})})},
  huzaifa:function(b){[[-.25,0,0,.1],[.33,0,.05,-.08],[.02,.4,0,.18],[-.28,.4,-.02,.02]].forEach(function(q,i){b.box('card',q[0],q[1],q[2],.52,.39,.44,i%2?'#C99C69':'#B98B58',{ry:q[3]});b.box('gloss',q[0],q[1]+.39,q[2],.06,.002,.44,'#DCC79F',{ry:q[3]});b.box('matte',q[0]+.1,q[1]+.14,q[2]+.222,.14,.1,.002,'#F6F4EE',{ry:q[3]})})},
  tarot:function(b){b.cyl('fabric',0,0,0,.52,.6,.72,'#4A3266',{n:36});b.cyl('fabric',0,.72,0,.535,.52,.012,'#5A3E7C',{n:36});b.cyl('walnut',0,.732,0,.07,.09,.05);b.put('gloss',new T.SphereGeometry(.12,28,20),0,.89,0,'#C9BCE6');for(var i=0;i<7;i++)b.box('matte',-.24+i*.08,.734+i*.001,.29-Math.abs(i-3)*.012,.085,.002,.14,i===3?'#F4EFE2':'#2E2150',{ry:-(i-3)*.14});[-.32,.33].forEach(function(x){b.cyl('matte',x,.732,-.2,.032,.034,.13,'#EFE6D2');b.ball('glow',x,.875,-.2,.011,'#FFD27A')})},
  chiro:function(b){b.box('leather',-.1,.6,0,1.45,.09,.56,'#3F6E68',{r:.04,s:3});b.box('leather',-.65,.69,0,.3,.07,.4,'#4E837C',{r:.03,s:3});[-1,1].forEach(function(s){b.box('metal',-.1+s*.55,0,0,.05,.6,.46,'#B9BEC1');});b.box('metal',-.1,.2,0,1.1,.04,.05,'#B9BEC1');b.box('matte',.36,.69,0,.42,.012,.5,'#F4F6F5')},
  linkedin:function(b){b.box('ash',0,.42,0,1.05,.035,.55);[-1,1].forEach(function(s){b.box('dark',s*.46,0,0,.035,.42,.48,'#24282B')});for(var i=0;i<3;i++)b.box('matte',-.25,.455+i*.012,0,.22,.012,.3,['#2F5E86','#EDE9E0','#9A4A3A'][i],{ry:i*.12});b.box('gloss',.2,.455,.02,.12,.07,.06,'#1B1D1F',{r:.012});b.cyl('gloss',.2,.49,.05,.03,.032,.06,'#101112',{rx:1.5708});b.box('metal',.22,0,-.5,.6,.05,.12,'#C5CACD');b.box('matte',.22,.05,-.5,.58,1.55,.01,'#28506F');b.box('matte',.22,1.1,-.493,.4,.05,.004,'#F4F2EC');b.box('matte',.13,1,-.493,.22,.03,.004,'#A9C4D6')},
  library:function(b){b.at(.05,0,-.35,0,function(){K.shelf(b,1.2,1.4,4,true)});b.box('walnut',-.35,0,.3,.5,.4,.36);for(var i=0;i<5;i++)b.box('leather',-.35,.4+i*.034,.3,.26,.034,.19,['#7E2F33','#2C4C6B','#C6A15B','#3F5C48','#22303C'][i],{ry:i*.17})},
  /* marketing: a screen on a stand with a campaign chart, and a megaphone */
  tarletta:function(b){b.box('dark',0,.62,-.15,1.25,.74,.045,'#121416',{r:.012});b.box('matte',0,.655,-.126,1.19,.67,.004,'#13344A');[.16,.24,.2,.34,.42,.52].forEach(function(h,i){b.box('glow',-.45+i*.13,.7,-.122,.08,h,.004,i===5?LIME:'#5FA9C9')});b.box('glow',.44,1.12,-.122,.2,.1,.004,'#F2A65A');b.box('dark',0,0,-.15,.06,.62,.05,'#24282B');b.box('dark',0,0,-.1,.7,.03,.4,'#24282B',{r:.01});
    b.box('ash',.35,0,.45,.42,.42,.36);b.put('gloss',new T.CylinderGeometry(.035,.12,.26,24,1,true),.35,.54,.45,'#D9485F',0,.6,1.5708);b.cyl('plastic',.27,.42,.45,.018,.018,.1,'#F4F2EC')},
  /* research: a server rack with small lights and a drawing of connected systems on an easel */
  trent:function(b){b.box('dark',-.35,0,0,.56,1.5,.6,'#1B1F23',{r:.012});for(var i=0;i<8;i++){b.box('metal',-.35,.12+i*.165,.302,.48,.13,.008,'#39424A');for(var k=0;k<3;k++)b.box('glow',-.53+k*.045,.175+i*.165,.308,.016,.016,.004,(i*3+k*5)%4?LIME:'#5FA9C9')}
    b.box('ash',.45,.62,-.05,.86,.66,.03);b.box('matte',.45,.65,-.032,.8,.6,.004,'#F6F3EA');[[.2,1.08],[.45,1.08],[.7,1.08],[.32,.8],[.58,.8]].forEach(function(q,i){b.box('matte',q[0],q[1]-.045,-.028,.15,.09,.004,['#2F5E86','#C9A35A','#2F7A4C','#28506F','#D9485F'][i])});b.box('matte',.45,.955,-.028,.52,.008,.004,'#39424A');[.2,.45,.7].forEach(function(x){b.box('matte',x,.955,-.028,.008,.08,.004,'#39424A')});[.32,.58].forEach(function(x){b.box('matte',x,.89,-.028,.008,.07,.004,'#39424A')});[-1,1].forEach(function(s){b.box('ash',.45+s*.34,0,-.02,.035,.64,.035)})},
  /* gaming: a big screen with a sunset drive, a console and two controllers. Drawn here, no artwork from any game */
  gta:function(b){b.box('walnut',0,0,-.1,1.45,.42,.42);b.box('dark',0,.5,-.18,1.35,.8,.05,'#101214',{r:.012});b.box('dark',0,.42,-.18,.3,.08,.16,'#101214');['#3B1F5C','#6D2E78','#B8447F','#EE6C6A','#F7A35C'].forEach(function(c,i){b.box('glow',0,1.146-i*.09,-.152,1.27,.092,.004,c)});b.box('glow',0,.54,-.152,1.27,.25,.004,'#241238');b.put('glow',new T.CircleGeometry(.13,28,0,Math.PI),.12,.79,-.146,'#FFE3A0');
    for(var i=0;i<4;i++)b.box('glow',0,.56+i*.062,-.146,.03-i*.006,.035,.004,'#F7E7B0');[-.42,.44].forEach(function(x,j){b.box('glow',x,.79,-.145,.014,.24,.004,'#160A22');for(var k=0;k<5;k++)b.box('glow',x+(k-2)*.045,1.01-Math.abs(k-2)*.022,-.144,.055,.018,.004,'#160A22')});
    b.box('gloss',-.45,.42,-.02,.3,.06,.22,'#F1F2F3',{r:.01});b.box('glow',-.45,.448,.092,.22,.006,.004,'#B58CF0');[[.3,.06,'#F1F2F3'],[.56,.02,'#1B1D1F']].forEach(function(q){b.box('plastic',q[0],.42,q[1],.12,.035,.06,q[2],{r:.014});[-1,1].forEach(function(s){b.ball('plastic',q[0]+s*.055,.437,q[1]+.03,.024,q[2])})})},
  /* a games table to play at. The sofa stands next to it, see buildRoom */
  lounge:function(b){b.box('walnut',0,.74,0,1.35,.1,.74,'#ffffff',{r:.02});b.box('fabric',0,.835,0,1.2,.012,.6,'#2F6B4B');[[-1,-1],[-1,1],[1,-1],[1,1]].forEach(function(s){b.box('walnut',s[0]*.6,0,s[1]*.3,.08,.74,.08)});for(var i=0;i<9;i++)b.ball('gloss',-.35+(i*37%70)/100,.872,-.2+(i*53%40)/100,.026,['#D9B43C','#2C4C9B','#C23B34','#5B2C83','#E07B2C','#2F7A4C','#7E2F33','#141414','#F6F3EA'][i]);b.put('ash',new T.CylinderGeometry(.006,.013,1.2,10),.1,.9,.2,'#ffffff',0,.35,1.52)}
};

/* what stands on the curved screen of the private office, and the framed quote */
function curved(c,w,h){c.fillStyle='#0B3048';c.fillRect(0,0,w,h);c.fillStyle='#F2F0E9';c.fillRect(w*.02,h*.05,w*.3,h*.9);c.fillStyle='#14425F';c.fillRect(w*.34,h*.05,w*.42,h*.9);c.fillStyle='#F2F0E9';c.fillRect(w*.78,h*.05,w*.2,h*.9);
  for(var i=0;i<7;i++){c.fillStyle=i===1?LIME:'#D8D5C9';c.fillRect(w*.04,h*(.14+i*.11),w*(.14+.1*((i*5)%7)/7),h*.05);c.fillStyle=i%3?'#5FA9C9':LIME;c.fillRect(w*(.37+(i%3)*.02),h*(.13+i*.105),w*(.12+.2*((i*3)%5)/5),h*.026);c.fillStyle=i===5?LIME:'#3E5A6B';c.fillRect(w*(.8+i*.024),h*(.86-.09*(i+1)),w*.016,h*.09*(i+1))}}
function quote(c,w,h){c.fillStyle='#F6F3EA';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.fillRect(w*.05,h*.075,w*.9,h*.85);c.fillStyle=LIME;c.fillRect(w*.12,h*.18,w*.09,h*.022);c.fillStyle=NAVY;c.font='700 66px '+FF;var l=wrap(c,opt.quote[0],w*.76,5);l.forEach(function(t,i){c.fillText(t,w*.12,h*.34+i*76)});c.font='500 36px '+FF;c.fillStyle='#3E5A6B';c.fillText(opt.quote[1],w*.12,h*.87)}
/* ---- one room ---- */
function buildRoom(r,n){
  var w=r.ceo?CW:RW,x=r.cx,z=r.z0,hw=w/2,outer=r.ceo?0:(Math.abs(x)+hw>ends[r.row][x<0?0:1]-.3?Math.sign(x):0),tint=r.ceo?'#D9D2C4':soft(r.color,.72),side='#EFECE5';
  B.box(r.ceo?'oak':'carpet',x,-.04,z+RD/2,w,.055,RD,r.ceo?'#ffffff':'#8D9196');
  B.box('carpet',x+(r.ceo?.5:0),.012,z+(r.ceo?2.35:2.55),r.ceo?3.6:3,.014,r.ceo?2.5:2,r.ceo?'#4C5560':soft(r.color,.55),{r:.006});
  if(r.ceo)wall('x',x-hw,x+hw,z+.05,.1,tint,LITE?null:[[x-hw+.12,x-hw+1.02,.35,2.55]]);else{wall('x',x-hw,x+hw,z+.04,.08,'#E9E5DC');wall('x',x-hw+.09,x+hw-.09,z+.092,.02,tint)}
  [-1,1].forEach(function(s){wall('z',z+.1,z+RD,x+s*(hw-.05),.1,side,s===outer?[[z+1.5,z+3.6,.85,2.4]]:null);
    B.box('plastic',x+s*(hw-.11),0,z+RD/2,.02,.09,RD-.1,'#F7F5F0');shade(x+s*(hw-.12),z+RD/2,.35,RD*.72,.3)});
  B.box('plastic',x,0,z+.11,w-.2,.09,.02,'#F7F5F0');shade(x,z+.2,w*.72,.5,.3);
  glassFront(x,z+RD,w,1.5);doors.push({id:r.id,x:x,z:z+RD,k:0,was:-1,o:1.5});
  U.box('wall',x,WH,z+RD/2,w,.08,RD,'#F6F4EF');[[-w/4,1.3],[w/4,1.3],[-w/4,3.2],[w/4,3.2]].forEach(function(q){U.box('dark',x+q[0],WH-.012,z+q[1],1.24,.02,.34,'#D9DBDC');U.box('lamp',x+q[0],WH-.02,z+q[1],1.18,.012,.28)});
  if(!LITE)U.at(x-hw+.1,2.36,z+(r.ceo?1.9:1.7),Math.PI/2,function(){K.ac(U)});
  var name=put(plane(1.9,.24,function(c,W1,H1){c.fillStyle='#22282C';c.font='600 '+H1*.62+'px "Schibsted Grotesk",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(r.name,W1/2,H1*.54,W1-10)},640),x,2.56,z+RD+.056,0,tops);name.material.toneMapped=true;
  r.door=V(x,0,z+RD+HALL*.5);
  function desk(ox,oz){K.wide(B,ox,.74,oz);var m=plane(1.16,.47,curved,1024);m.geometry.dispose();m.geometry=K.curve(1.16,.47,1.5);put(m,ox,1.16,oz-.028);r.scr=V(ox,1.16,oz+.03);B.box('plastic',ox,.74,oz+.24,.44,.016,.13,'#D9DBDC',{r:.005});B.box('plastic',ox+.33,.74,oz+.24,.065,.02,.1,'#D9DBDC',{r:.009})}
  function deskTop(ox,oz){K.paper(B,ox-.55,.74,oz+.1,.2,4);K.mug(B,ox+.52,.74,oz+.02,r.ceo?'#22282C':soft(r.color,.15));K.lamp(B,ox-.62,.74,oz-.22)}
  if(r.ceo){
    /* credenza with the old computer against the wall, the big desk in front of it */
    B.box('walnut',x-1.55,0,z+.42,2.3,.7,.6);B.box('walnut',x-1.55,.7,z+.42,2.36,.04,.66);[-1,0,1].forEach(function(k){B.box('dark',x-1.55+k*.76,.6,z+.725,.3,.012,.012,'#B08A4A')});shade(x-1.55,z+.5,2.3,.8);
    if(LITE){desk(x-1.75,z+.42);K.laptop(B,x-.82,.74,z+.52,-.25);
      K.snake(B,x-hw+.42,z+1.35,1.15);shade(x-hw+.42,z+1.35,.6,.6);K.snake(B,x+hw-.4,z+.42,1,'#2B3A44');shade(x+hw-.4,z+.42,.55,.55);
      if(opt.quote){var qt=put(plane(1.2,.8,quote,900),x+hw-.128,2.05,z+.86,-Math.PI/2,tops);qt.material.toneMapped=true;U.box('dark',x+hw-.115,1.62,z+.86,.02,.86,1.26,'#1F2326')}}
    else{B.at(x-1.55,0,z+.38,0,function(){K.crt(B)});r.scr=V(x-1.55,1.098,z+.38+.136);put(new T.Mesh(sgeo,smat),r.scr.x,r.scr.y,r.scr.z)}K.paper(B,x-2.35,.74,z+.45,.1,5);
    var dx=x+.75,dz=z+2.15;B.box('walnut',dx,.7,dz,2.2,.055,.95,'#ffffff',{r:.012});[-1,1].forEach(function(s){B.box('walnut',dx+s*.85,.02,dz-.02,.42,.68,.8);[.06,.28,.5].forEach(function(y){B.box('walnut',dx+s*.85,y,dz-.43,.37,.18,.02,'#E8D9CB');B.box('metal',dx+s*.85,y+.08,dz-.445,.12,.014,.014,'#C9A35A')})});B.box('walnut',dx,.12,dz+.36,1.4,.56,.03,'#E8D9CB');shade(dx,dz,2.3,1.1);
    K.paper(B,dx-.45,.756,dz+.02,Math.PI+.12,5);K.lamp(B,dx+.88,.756,dz-.12);K.mug(B,dx+.5,.756,dz-.2,'#0B3048');B.box('leather',dx+.02,.756,dz-.22,.62,.006,.42,'#2A2320');B.cyl('metal',dx-.85,.756,dz+.2,.035,.035,.11,'#2A2E31');[0,1,2].forEach(function(k){B.put('plastic',new T.CylinderGeometry(.004,.004,.16,6),dx-.85+(k-1)*.013,.87,dz+.2,['#C23B34','#2C4C6B','#D9B45C'][k],k*.2-.2,0,(k-1)*.16)});
    var np=put(plane(.36,.075,function(c,a,b){c.fillStyle='#14110D';c.fillRect(0,0,a,b);c.strokeStyle='#C9A35A';c.lineWidth=5;c.strokeRect(5,5,a-10,b-10);c.fillStyle='#E6C98C';c.font='600 '+b*.5+'px "Schibsted Grotesk",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(opt.plate||'C E O',a/2,b*.54)}),dx,.805,dz+.43);np.rotation.x=-.25;B.box('dark',dx,.756,dz+.41,.38,.03,.05,'#14110D');
    r.desk=V(dx,0,z+1.38);chairsAt.push([x+.2,z+3.55,Math.PI-.25],[x+1.35,z+3.6,Math.PI+.25]);shade(x+.2,z+3.55,.6,.5);shade(x+1.35,z+3.6,.6,.5);
    B.at(x+hw-.27,0,z+1.15,-Math.PI/2,function(){K.shelf(B,1.5,1.4,4)});shade(x+hw-.3,z+1.15,.4,1.5);plants.push([x-hw+.55,z+2.7,1.7],[x+hw-.5,z+2.45,1.35]);
    /* a framed print between the boards and the calendar */
    if(!LITE){var art=put(plane(.46,.6,function(c,a,b){c.fillStyle='#F3EFE6';c.fillRect(0,0,a,b);[['#0B3048',.5,.62,.3],['#B9F12F',.62,.4,.15],['#C9A35A',.34,.36,.1]].forEach(function(q){c.fillStyle=q[0];c.beginPath();c.arc(a*q[1],b*q[2],a*q[3],0,7);c.fill()});c.fillStyle='#0B3048';c.fillRect(a*.2,b*.86,a*.6,b*.014)},256),x+2.32,1.66,z+.134,0,tops);art.material.toneMapped=true;U.box('dark',x+2.32,1.33,z+.115,.52,.66,.03,'#1F2326')}
    r.seat=V(x+2.2,0,z+2.9);
  }else{
    var ox=x-.95,oz=z+.62,wood=n%2?'ash':'walnut';B.at(ox,0,oz,0,function(){K.desk(B,1.75,.92,wood,{ped:1})});if(!LITE)B.at(ox,0,oz-.02,0,function(){K.crt(B)});shade(ox,oz,1.8,1);deskTop(ox,oz);
    if(LITE)desk(ox,oz-.1);else{r.scr=V(ox,1.098,oz-.02+.136);put(new T.Mesh(sgeo,smat),r.scr.x,r.scr.y,r.scr.z)}r.work=[ox,z+1.5];if(r.empty){var pl=put(plane(.52,.1,function(c,a,b){c.fillStyle='#170A2D';c.fillRect(0,0,a,b);c.strokeStyle='#9B7BF0';c.lineWidth=6;c.strokeRect(5,5,a-10,b-10);c.fillStyle='#FAF6EE';c.font='700 '+b*.5+'px "Bricolage Grotesque",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('Chief of Staff',a/2,b*.55)}),ox+.42,.81,oz+.4);pl.rotation.x=-.25;B.box('dark',ox+.42,.74,oz+.385,.54,.03,.05,'#170A2D')}
    B.at(x+hw-.38,0,z+.42,0,function(){K.cabinet(B,soft(r.color,.6))});shade(x+hw-.38,z+.42,.55,.65);
    B.at(x+.98,0,z+.27,0,function(){K.shelf(B,1.25,.82,2)});shade(x+.98,z+.28,1.3,.4);K.mug(B,x+.7,.82,z+.27,'#EFE9DC');
    if(r.id==='lounge')sofas.push([x-1.75,z+3.1,Math.PI/2]);else if(LITE){K.snake(B,x-hw+.42,z+1.9,1.05,soft(r.color,.5));shade(x-hw+.42,z+1.9,.55,.55)}else if(n%2)plants.push([x-hw+.45,z+3.75,1.45]);else{chairsAt.push([x-1.6,z+3.35,Math.PI*.78]);shade(x-1.6,z+3.35,.65,.55)}
    var f=PROP[r.id];if(f){B.at(x+1.62,0,z+1.6,-.2,function(){f(B)});shade(x+1.62,z+1.6,1.3,.8)}
    r.seat=tall?V(x+1.35,0,z+1.35):V(x+1.62,0,z+2.72);
    /* a picture on the side wall, in the colours of the room */
    var s=outer===1?-1:1;if(outer!==s){var pic=put(plane(.8,.58,function(c,a,b){c.fillStyle='#F3EFE6';c.fillRect(0,0,a,b);[r.color,'#2B3A44','#D9B45C',soft(r.color,.5)].forEach(function(k,i){c.fillStyle=k;c.globalAlpha=.85;c.beginPath();c.ellipse(a*(.28+i*.16),b*(.62-i*.09*(i%2?1:-1)),a*(.2-.02*i),b*(.3-.03*i),i*.7,0,7);c.fill()})},256),x+s*(hw-.128),1.72,z+2.7,-s*Math.PI/2,tops);pic.material.toneMapped=true;U.box('dark',x+s*(hw-.115),1.4,z+2.7,.02,.64,.86,'#1F2326')}
  }
}

/* ---- lobby: stone floor, slatted wall, the desk ---- */
function buildLobby(){
  var z=zL,dx=-1.35,dz=z+1.95;
  wall('x',-CW/2,.35,z+.05,.1,'#E9E4DA');for(var i=0;i<30;i++)vbox('walnut',-2.95+i*.108,z+.125,.055,.045,.02,WH-.02,'#ffffff');
  var logo=put(plane(2.95,.4,function(c,w,h){c.fillStyle='#F6F1E6';c.font='700 '+h*.62+'px "Schibsted Grotesk",sans-serif';c.textAlign='center';c.textBaseline='middle';c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=12;c.shadowOffsetY=5;c.fillText(COMPANY,w/2,h*.55,w-20)},1024),dx,2.28,z+.16,0,tops);
  U.box('glow',dx,WH-.05,z+.2,3.1,.02,.04,'#FFE9C4');
  B.box('walnut',dx,0,dz,2.6,1.0,.62);for(i=0;i<43;i++)B.box('walnut',dx-1.27+i*.0605,.1,dz+.325,.034,.88,.03,'#EAD8C8');B.box('dark',dx,0,dz+.33,2.6,.09,.02,'#14171A');B.box('glow',dx,.965,dz+.352,2.56,.014,.012,'#FFE3B0');
  B.box('stone',dx,1,dz,2.76,.045,.78,'#ffffff',{r:.008});B.box('stone',dx,.72,dz-.42,2.5,.03,.5,'#ffffff');shade(dx,dz,2.8,1);
  B.at(dx+.75,-.02,dz-.42,Math.PI,function(){B.box('plastic',0,.75,.1,.42,.02,.16,'#D8CFB6')});
  K.mug(B,dx-.95,1.045,dz+.08,'#F1ECDD');K.paper(B,dx+.85,1.045,dz+.02,.25,5);B.cyl('gloss',dx-.55,1.045,dz-.05,.05,.04,.2,'#C9D8D4');[0,1,2,3,4].forEach(function(k){B.cyl('matte',dx-.55+(k-2)*.02,1.2,dz-.05+(k%2)*.02,.003,.003,.24,'#4E7A45',{rz:(2-k)*.17,n:6});B.ball('matte',dx-.55+(k-2)*.065,1.44+(k%2)*.03,dz-.05+(k%2)*.02,.034,['#E9A9BC','#F6F1E6','#D9728B','#F6F1E6','#E9A9BC'][k])});
  /* brass bell */B.cyl('dark',dx+.3,1.045,dz+.16,.045,.05,.012,'#1B1D1F');B.put('metal',new T.SphereGeometry(.04,18,10,0,6.3,0,1.6),dx+.3,1.057,dz+.16,'#D9B45C');
  U.at(1.95,WH-.62,z-HALL+.02,0,function(){});
  sofas.push([2.55,z+3.3,-Math.PI/2]);plants.push([2.75,z+4.75,1.7],[2.75,z+1.75,1.7],[-2.75,z+3.2,1.35]);
  B.box('walnut',1.55,.34,z+3.3,.5,.035,.9,'#ffffff',{r:.01});B.box('dark',1.55,0,z+3.3,.3,.34,.6,'#24282B');K.paper(B,1.55,.375,z+3.2,.3,3);shade(1.55,z+3.3,.55,1);
  if(!LITE)U.at(-CW/2+.1,2.36,z+3.4,Math.PI/2,function(){K.ac(U)});acUnit(-CW/2+.1,2.36,z+3.4,Math.PI/2);
  wallClock(CW/2-.12,2.05,z+3.3,-Math.PI/2,tops,.26);
}

/* ---- outside ---- */
function leafTex(){var c=document.createElement('canvas');c.width=c.height=256;var g=c.getContext('2d'),s=5;function rn(){s=(s*16807)%2147483647;return s/2147483647}
  for(var i=0;i<230;i++){var a=rn()*6.28,r=Math.sqrt(rn())*100,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r,l=9+rn()*9;g.save();g.translate(x,y);g.rotate(rn()*6.28);var v=.35+rn()*.65;g.fillStyle='rgb('+(70*v+22|0)+','+(118*v+20|0)+','+(42*v+10|0)+')';g.beginPath();g.ellipse(0,0,l,l*.42,0,0,7);g.fill();g.strokeStyle='rgba(210,230,160,.25)';g.beginPath();g.moveTo(-l,0);g.lineTo(l,0);g.stroke();g.restore()}
  var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function greens(trees,hedges){
  if(!leaf)leaf=K.mat({map:leafTex(),alphaTest:.45,side:T.DoubleSide,roughness:.9});
  function clump(n,f){var l=[],s=11;function rn(){s=(s*16807)%2147483647;return s/2147483647}for(var i=0;i<n;i++){var q=f(rn),g=new T.PlaneGeometry(q[3],q[3]);g.rotateX(rn()*6.28);g.rotateY(rn()*6.28);g.translate(q[0],q[1],q[2]);var p=g.attributes.position,m=g.attributes.normal;for(var k=0;k<4;k++){var v=V(p.getX(k)-q[4],p.getY(k)-q[5],p.getZ(k)-q[6]).normalize();m.setXYZ(k,v.x,v.y*.8+.35,v.z)}l.push(g)}return T.mergeGeometries(l)}
  function many(geo,list,sh){if(!list.length)return;var m=new T.InstancedMesh(geo,leaf,list.length),o=new T.Object3D();list.forEach(function(t,i){o.position.set(t[0],0,t[1]);o.rotation.y=t[3]!=null?t[3]:i*1.9;o.scale.setScalar(t[2]);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.castShadow=sh;m.receiveShadow=true;m.frustumCulled=false;m.renderOrder=1;crowd(m,4);world.add(m)}
  many(clump(SMALL?60:110,function(r){var a=r()*6.28,b=Math.acos(2*r()-1),d=.55+r()*.45;return [Math.sin(b)*Math.cos(a)*1.25*d,3.3+Math.cos(b)*1.2*d,Math.sin(b)*Math.sin(a)*1.25*d,1.15,0,3.1,0]}),trees,true);
  trees.forEach(function(t){B.cyl('walnut',t[0],-.05,t[1],.05*t[2],.1*t[2],2.7*t[2],'#8C7B6A',{n:9});shade(t[0],t[1],1.4,1.4)});
  many(clump(SMALL?26:44,function(r){return [(r()-.5)*1.5,.1+r()*.62,(r()-.5)*.5,.5,0,.2,0]}),hedges,true)}
function skyline(gz){
  if(!city){var c=document.createElement('canvas');c.width=256;c.height=512;var g=c.getContext('2d');function win(f){for(var y=0;y<20;y++)for(var x=0;x<8;x++)f(x*32+5,y*25+5,22,16,(x*37+y*61+x*y*13)%17)}
    g.fillStyle='#B9BCBC';g.fillRect(0,0,256,512);win(function(x,y,w,h,k){var q=g.createLinearGradient(0,y,0,y+h);q.addColorStop(0,'#8FB0C6');q.addColorStop(1,'#4F6B7E');g.fillStyle=q;g.fillRect(x,y,w,h);if(k%5===0){g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x,y,w,h*.4)}});
    var day=new T.CanvasTexture(c);day.colorSpace=T.SRGBColorSpace;day.anisotropy=4;var e=document.createElement('canvas');e.width=256;e.height=512;g=e.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,256,512);win(function(x,y,w,h,k){if(k<7){g.fillStyle=k%3?'#FFD48A':'#CFE6FF';g.globalAlpha=.55+k*.06;g.fillRect(x,y,w,h)}});var nt=new T.CanvasTexture(e);nt.colorSpace=T.SRGBColorSpace;
    city=new T.MeshLambertMaterial({map:day,emissive:'#ffffff',emissiveMap:nt})}
  var list=[],s=3;function rn(){s=(s*16807)%2147483647;return s/2147483647}
  for(var i=0;i<64;i++){var a=i/64*6.283+rn()*.05,d=52+rn()*48,h=9+Math.pow(rn(),2.2)*34;list.push([Math.sin(a)*d*1.25,front/2+Math.cos(a)*d,7+rn()*7,h,7+rn()*7])}
  var m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),city,list.length),o=new T.Object3D(),q=new T.Color();list.forEach(function(b,i){o.position.set(b[0],b[3]/2-.2,b[1]);o.scale.set(b[2],b[3],b[4]);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,q.set(['#EDE6DA','#C9D2D6','#D8C6B2','#B5BEC4','#A08A7A'][i%5]))});m.frustumCulled=false;m.renderOrder=1;world.add(m)}
function buildSky(){sky=new T.Mesh(new T.SphereGeometry(200,40,24),new T.MeshBasicMaterial({side:T.BackSide,fog:false,toneMapped:false,depthWrite:false}));sky.renderOrder=2;S.add(sky)}
var SKY={ /* top, middle, horizon, sun colour, sun strength, daylight outside 0 to 1, tint of the world outside, haze */
  dawn:['#5E8FC4','#BFD0DE','#FFD3A3','#FFCF9E',2.1,.8,'#FFE8D2','#E9D6C6'],
  day:['#2F78C4','#8FBEE4','#DCEAF0','#FFF3DE',2.7,1,'#FFFFFF','#D5E2E8'],
  dusk:['#22305F','#8A6C93','#F5A26C','#FFB57E',1.7,.5,'#F0C6B4','#B78C88'],
  kutlerri:['#170A2D','#3A2466','#9B7BF0','#FFC79A',1.7,.45,'#C9B4F0','#170A2D'], /* the colours of this page */
  night:['#040C1A','#0B2038','#1F3F5A','#9FBCE8',.75,.17,'#A9C4F0','#14283A']};
function light(){
  var k=SKY[phase],c=document.createElement('canvas');c.width=1024;c.height=512;var g=c.getContext('2d'),q=g.createLinearGradient(0,0,0,270),i;q.addColorStop(0,k[0]);q.addColorStop(.62,k[1]);q.addColorStop(1,k[2]);g.fillStyle=q;g.fillRect(0,0,1024,512);
  if(phase==='night')for(i=0;i<240;i++){g.fillStyle='rgba(255,255,255,'+(.25+(i%7)/9)+')';g.fillRect((i*397)%1024,(i*i*31)%225,i%11?1:1.8,i%11?1:1.8)}
  /* a few soft clouds */
  for(i=0;i<(phase==='night'?6:15);i++){var x=(i*263+90)%1024,y=95+(i*61)%115,w=50+(i*37)%90;for(var j=0;j<16;j++){var px=x+((j*53)%100/50-1)*w,r=9+(j*29)%20*(1-Math.abs(px-x)/w*.6),py=y-((j*17)%10),z=g.createRadialGradient(px,py,0,px,py,r);z.addColorStop(0,phase==='night'?'rgba(120,150,185,.05)':phase==='dusk'?'rgba(255,190,160,.12)':'rgba(255,255,255,.17)');z.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=z;g.fillRect(px-r,py-r,2*r,2*r)}}
  if(sky.material.map)sky.material.map.dispose();var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;sky.material.map=t;sky.material.needsUpdate=true;
  if(!S.fog)S.fog=new T.Fog(k[7],40,170);S.fog.color.set(k[7]);
  ['grass','paving'].forEach(function(n){M[n].color.set(k[6]).multiplyScalar(k[5])});if(leaf)leaf.color.set(k[6]).multiplyScalar(k[5]);if(city){city.color.set(k[6]).multiplyScalar(.35+k[5]*.65);city.emissiveIntensity=k[5]>.75?0:1.15-k[5]}
  M.road.color.set(k[6]).multiplyScalar(k[5]);if(phase==='kutlerri'){M.grass.color.setRGB(.24,.12,1.2);M.paving.color.setRGB(.55,.42,.95);M.road.color.setRGB(.4,.3,.75);if(leaf)leaf.color.setRGB(.62,.3,1.5)}if(lampPools){lampPools.visible=k[5]<.75;lampPools.material.opacity=.75*(1-k[5])}indoor()}
var lampPools=null,hemi=new T.HemisphereLight('#FFFFFF','#8A7F70',1),sun=new T.DirectionalLight('#fff',2);S.add(hemi);S.add(sun);S.add(sun.target);sun.castShadow=true;sun.shadow.mapSize.setScalar(LITE?1024:2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;
/* daylight from the side when you look at the building, ceiling light when you are in it */
var lit='',lk='',shadows=true,focus=V(0,0,0);
function indoor(){
  var k=SKY[phase],inside=eye&&mode!=='gate'&&!(focus.z>front);lit=inside?'in':eye?'out':'over';var c=sun.shadow.camera,q,mid=front/2,t=sun.target.position,key=lit+phase+per;if(key===lk)return;lk=key;shadows=true;
  if(lit==='in'){sun.color.set('#FFF1DC');sun.intensity=1.25;hemi.color.set('#FFF8EC');hemi.groundColor.set('#9C8B76');hemi.intensity=1.05;q=Math.hypot(edge,mid)+1;c.near=1;c.far=80;sun.shadow.radius=1.6;t.set(0,0,mid);sun.position.set(-8,37.5,mid+12)}
  else{var d=lit==='over';sun.color.set(k[3]);sun.intensity=d?Math.max(1.5,k[4]):k[4];hemi.color.set(d?'#FFF4E4':k[1]);hemi.groundColor.set('#8A7F70');hemi.intensity=d?.75:.35+k[5]*.5;q=d?Math.max(edge,mid)+3:11;c.near=1;c.far=90;sun.shadow.radius=2;
    if(d){t.set(0,0,mid);sun.position.set(-16,30,mid+14)}else{t.set(0,0,front+4);sun.position.set(-18,32,front+26)}}
  /* light from all around, mixed into the sky light: the simple materials have no reflections to bring it */
  {var A=lit==='in'?2.7:4.6*(lit==='over'?.42:.2+k[5]*.42);[hemi.color,hemi.groundColor].forEach(function(o){o.multiplyScalar(hemi.intensity);o.r+=A;o.g+=A;o.b+=A});hemi.intensity=1}
  c.left=-q;c.right=q;c.top=q;c.bottom=-q;c.updateProjectionMatrix();sun.target.updateMatrixWorld()}
function setEye(v){eye=v;tops.visible=v;caps.visible=!v;doors.forEach(function(d){d.was=-1});indoor()}

/* ---- the whole world, laid out for this screen shape ---- */
M.road=M.concrete.clone();M.road.userData={metre:true};M.road.name='road';
function clearWorld(){if(!world)return;clearShell();S.remove(world);crowds=[];world.traverse(function(m){if(m.isMesh||m.isInstancedMesh){if(!m.userData.keep&&m.geometry!==sgeo)m.geometry.dispose();if(m.material.map&&m.userData.c)m.material.map.dispose()}});world=null}
var furnished=null;
function build(){
  clearWorld();world=new T.Group();tops=new T.Group();caps=new T.Group();S.add(world);world.add(tops);world.add(caps);
  B=new K.Batch();U=new K.Batch();C=new K.Batch();shades=[];hits=[];gate=[];doors=[];dyn=[];clocks=[];plants=[];chairsAt=[];sofas=[];
  rowsN=1;rooms.forEach(function(r){if(r.ceo){r.row=0;r.cx=0;r.z0=0}else{r.row=Math.floor(r.spot/per);r.cx=r.side*(CW/2+RW/2+(r.spot%per)*RW);r.z0=r.row*(RD+HALL);rowsN=Math.max(rowsN,r.row+1)}});rowsN=Math.max(rowsN,2);
  ends=[];for(var k=0;k<rowsN;k++)ends.push([CW/2,CW/2]);rooms.forEach(function(r){if(r.ceo)return;var s=r.side<0?0:1;ends[r.row][s]=Math.max(ends[r.row][s],Math.abs(r.cx)+RW/2)});
  edge=Math.max.apply(0,ends.map(function(e){return Math.max(e[0],e[1])}));front=rowsN*(RD+HALL);zL=(rowsN-1)*(RD+HALL);var gz=front+6.5;world.userData.gz=gz;
  /* ground, path, road */
  B.box('grass',0,-.3,front/2,170,.2,170);B.box('paving',0,-.2,front+3.4,4.4,.16,7.2);B.box('road',0,-.24,gz+7.2,170,.16,7,'#6B6E70');B.box('paving',0,-.22,gz+1.9,170,.18,3.2);for(k=-12;k<13;k++)B.box('matte',k*3.4,-.079,gz+7.2,1.5,.003,.12,'#E8E4D8');
  for(k=0;k<rowsN;k++){var e=ends[k],z=k*(RD+HALL),hz=z+RD+HALL/2;B.box('concrete',(e[1]-e[0])/2,-.24,z+(RD+HALL)/2,e[0]+e[1]+.3,.2,RD+HALL+.3,'#D6D3CB');
    B.box('tile',(e[1]-e[0])/2,-.04,hz,e[0]+e[1],.05,HALL);U.box('wall',(e[1]-e[0])/2,WH,hz,e[0]+e[1],.08,HALL,'#F6F4EF');for(var x=-e[0]+1.6;x<e[1]-.8;x+=2.4){U.cyl('dark',x,WH-.02,hz,.1,.1,.02,'#D9DBDC');U.cyl('lamp',x,WH-.028,hz,.075,.075,.01)}
    [0,1].forEach(function(s){var sg=s?1:-1;wall('z',z+RD,z+RD+HALL,sg*(e[s]-.05),.1,'#E4E0D7',[[z+RD+.35,z+RD+HALL-.35,.35,2.5]]);
      var nx=k<rowsN-1?ends[k+1][s]:CW/2;if(k<rowsN-1&&nx<e[s]-.1)wall('x',Math.min(sg*nx,sg*e[s]),Math.max(sg*nx,sg*e[s]),z+RD+HALL-.05,.1,'#E4E0D7',(function(){var o=[],a=Math.min(sg*nx,sg*e[s])+.3,b=Math.max(sg*nx,sg*e[s])-.3;for(var q=a;q<b-1;q+=2.4)o.push([q,Math.min(b,q+2.1),.35,2.5]);return o})());
      if(k===rowsN-1&&e[s]>CW/2)wall('x',sg<0?-e[s]:CW/2,sg<0?-CW/2:e[s],front-.05,.1,'#E4E0D7',(function(){var o=[],a=sg<0?-e[s]+.3:CW/2+.3,b=sg<0?-CW/2-.3:e[s]-.3;for(var q=a;q<b-1;q+=2.4)o.push([q,Math.min(b,q+2.1),.35,2.5]);return o})())})}
  /* the middle: a passage to the CEO office, lounge corners on the way, the lobby in front */
  for(k=1;k<rowsN;k++){z=k*(RD+HALL);B.box('tile',0,-.04,z+RD/2,CW,.05,RD);U.box('wall',0,WH,z+RD/2,CW,.08,RD,'#F6F4EF');[[-1.6,1.2],[1.6,1.2],[-1.6,3.2],[1.6,3.2]].forEach(function(q){U.box('lamp',q[0],WH-.02,z+q[1],.9,.012,.9)});
    if(k<rowsN-1){B.box('carpet',-1.5,.012,z+2.2,2.6,.014,2.6,'#59636B',{r:.006});B.cyl('walnut',-1.5,.4,z+2.2,.42,.42,.03);B.cyl('dark',-1.5,0,z+2.2,.03,.16,.4,'#24282B');shade(-1.5,z+2.2,.9,.9);chairsAt.push([-2.4,z+2.2,Math.PI/2],[-1.5,z+1.25,0]);plants.push([-2.8,z+.5,1.6],[2.8,z+3.8,1.5])}}
  B.box('carpet',LX-.05,.012,(RD+front)/2-1,1.5,.012,front-RD-2.2,'#3C4A54',{r:.005});
  buildLobby();rooms.forEach(buildRoom);
  /* the glass front of the building, with doors that open for you */
  glassFront(0,front-.05,CW,1.9);doors.push({id:'entry',x:0,z:front-.05,k:0,was:-1,o:1.9});U.box('concrete',0,WH+.08,front-.1,ends[rowsN-1][0]+ends[rowsN-1][1]+.4,.75,.5,'#C9C5BB');B.box('stone',0,-.06,front+.55,3.4,.06,1.1,'#D8D5CE');
  var sg=put(plane(3.6,.45,function(c,w,h){c.fillStyle='#FFF7E4';c.shadowColor='#FFDFA0';c.shadowBlur=18;c.font='700 '+h*.7+'px "Schibsted Grotesk",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(COMPANY,w/2,h*.54,w-30)},1024),0,WH+.46,front+.17,0,tops);
  /* fence and gate */
  function rail(a,b){for(var x=a;x<b-.01;x+=.17)B.box('dark',x,-.05,gz,.022,1.55,.022,'#1E2326');[.12,1.38].forEach(function(y){B.box('dark',(a+b)/2,y,gz,b-a,.04,.04,'#1E2326')})}
  rail(-edge-4,-2.25);rail(2.25,edge+4);
  [-1,1].forEach(function(s){B.box('concrete',s*2.05,-.1,gz,.5,2.45,.5,'#D9D5CC');B.box('stone',s*2.05,2.35,gz,.6,.07,.6);B.box('glow',s*2.05,1.75,gz+.26,.1,.26,.02,'#FFE3AE');
    var d=new T.Group();d.position.set(s*1.8,0,gz);world.add(d);var g=new K.Batch();g.box('dark',-s*.88,.1,0,1.74,.06,.05,'#1E2326');g.box('dark',-s*.88,1.9,0,1.74,.06,.05,'#1E2326');g.box('dark',-s*.88,1.0,0,1.74,.05,.045,'#1E2326');for(var i=0;i<13;i++)g.box('dark',-s*(.03+i*.142),.1,0,.028,1.85,.028,'#1E2326');g.box('metal',-s*1.62,1.0,.04,.03,.3,.05,'#C9A35A');g.flush(d);gate.push({g:d,s:s});
    [1.2,3.6].forEach(function(o){B.cyl('dark',s*2.7,-.1,front+o,.045,.06,1.0,'#1E2326');B.cyl('glow',s*2.7,.78,front+o,.05,.05,.12,'#FFE3AE');B.cyl('dark',s*2.7,.9,front+o,.08,.08,.025,'#1E2326')})});
  var tr=[],he=[];[-1,1].forEach(function(s){for(var i=0;i<5;i++)tr.push([s*(4.6+i*4.1),front+3.4+(i%2)*1.3,.85+(i%3)*.16]);for(i=0;i<4;i++)tr.push([s*(edge+2.6+(i%2)*1.8),i*5-1,1+(i%3)*.14]);for(i=0;i<Math.ceil((edge+1)/1.4);i++)he.push([s*(3.3+i*1.4),gz-.55,1,0]);
    if(ends[rowsN-1][s<0?0:1]<edge-1)tr.push([s*(edge-2.4),zL+1.9,.9],[s*(edge-3.4),zL+4.6,.8])});
  if(!LITE){greens(tr,he);skyline(gz)}
  /* light under the garden lamps */
  var c=document.createElement('canvas');c.width=c.height=64;var g=c.getContext('2d'),q=g.createRadialGradient(32,32,1,32,32,32);q.addColorStop(0,'rgba(255,214,150,1)');q.addColorStop(.4,'rgba(255,190,110,.35)');q.addColorStop(1,'rgba(255,170,90,0)');g.fillStyle=q;g.fillRect(0,0,64,64);
  var lp=[];[-1,1].forEach(function(s){[1.2,3.6].forEach(function(o){lp.push([s*2.7,front+o,4])});lp.push([s*2.05,gz+.9,3.6])});lp.push([0,front+1.6,8]);
  lampPools=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,blending:T.AdditiveBlending,depthWrite:false}),lp.length);var o=new T.Object3D();lp.forEach(function(b,i){o.position.set(b[0],.0+i*.001,b[1]);o.rotation.set(-Math.PI/2,0,0);o.scale.set(b[2],b[2],1);o.updateMatrix();lampPools.setMatrixAt(i,o.matrix)});lampPools.frustumCulled=false;world.add(lampPools);
  doorMesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),M.glass,doors.length*2);doorMesh.frustumCulled=false;doorMesh.renderOrder=3;world.add(doorMesh);
  doorBar=new T.InstancedMesh(new T.BoxGeometry(1,1,1),K.mat({color:'#C9CDD0',metalness:.8,roughness:.3}),doors.length*2);doorBar.frustumCulled=false;world.add(doorBar);
  flushShades();B.flush(world);U.flush(tops).forEach(function(m){m.castShadow=false});C.flush(caps).forEach(function(m){m.castShadow=false});
  rooms.forEach(function(r){var w=r.ceo?CW:RW,hit=new T.Mesh(new T.BoxGeometry(w,1.7,RD),new T.MeshBasicMaterial({visible:false}));hit.position.set(r.cx,.85,r.z0+RD/2);hit.userData.id=r.id;world.add(hit);hits.push(hit)});
  var hl=new T.Mesh(new T.BoxGeometry(CW,1.7,RD),new T.MeshBasicMaterial({visible:false}));hl.position.set(0,.85,zL+RD/2);hl.userData.id='desk';world.add(hl);hits.push(hl);
  glow=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:LIME,transparent:true,opacity:.16,depthWrite:false,toneMapped:false}));glow.visible=false;world.add(glow);
  furnished=props();seatAll();lk='';light();setEye(eye);dirty++}
var doorMesh,doorBar,gO=new T.Object3D();
function moveDoors(dt){var turned=false,b=me.g.position,h=eye?2.2:CUT-.02;
  doors.forEach(function(d,i){var want=inRoom===d.id||Math.abs(b.x-d.x)<1.2&&Math.abs(b.z-d.z)<1.5?1:0;d.k+=(want-d.k)*Math.min(1,dt*6);var v=Math.round(d.k*200);if(v===d.was)return;d.was=v;turned=true;moving=time+.12;
    [-1,1].forEach(function(s,j){var w=d.o/2;gO.position.set(d.x+s*(w/2+d.k*w*.94),h/2+.02,d.z+.045);gO.scale.set(w,h,.014);gO.updateMatrix();doorMesh.setMatrixAt(i*2+j,gO.matrix);gO.position.set(d.x+s*(.07+d.k*w*.94),1.02,d.z+.07);gO.scale.set(.02,.42,.025);gO.updateMatrix();doorBar.setMatrixAt(i*2+j,gO.matrix)})});
  if(turned){doorMesh.instanceMatrix.needsUpdate=true;doorBar.instanceMatrix.needsUpdate=true}}
/* models that come from files: armchair, sofa, plant */
var files={};
/* ---- only draw what the camera or a shadow can show ---- */
var crowds=[],sv=V(0,0,0);
function crowd(m,r){var n=m.count,at=[],all=m.instanceMatrix.array.slice();for(var i=0;i<n;i++)at.push([all[i*16+12],all[i*16+14]]);crowds.push({m:m,r:r,at:at,all:all,key:''})}
/* is a ball in the picture? Distance to the four sides, straight from the projection */
function inView(x,y,z,r){sv.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);if(sv.z>r)return false;var e=cam.projectionMatrix.elements;
  function out(a,b,v){return a*v+b*sv.z>r*Math.sqrt(a*a+b*b)}
  return !(out(e[0],1+e[8],sv.x)||out(-e[0],1-e[8],sv.x)||out(e[5],1+e[9],sv.y)||out(-e[5],1-e[9],sv.y))}
/* in the CEO Office Murtaza speaks to the visitor behind the screen, so their character does not stand in front of the boards.
   In the light office you look through your own eyes in every room but your own */
function aside(){return LITE?!!inRoom&&inRoom!==ceo.id:!!boss&&mode==='room'&&inRoom===ceo.id}
function cull(all){ /* all = for the shadows of the building, drawn once */
  P.all.forEach(function(p){var g=p.g.position,v=p!==me&&!all&&(!inRoom||p===me&&!aside()||p.room===inRoom)&&inView(g.x,.95,g.z,1.35);p.off=!v;p.g.visible=v;if(p.chair)p.chair.visible=v});
  crowds.forEach(function(c){var key='',n=0,a=c.m.instanceMatrix.array;c.at.forEach(function(q,i){if(all||inView(q[0],c.r*.5,q[1],c.r))key+=i+','});if(key===c.key)return;c.key=key;
    key.split(',').forEach(function(i){if(i!==''){a.set(c.all.subarray(i*16,i*16+16),n*16);n++}});c.m.count=n;c.m.visible=n>0;c.m.instanceMatrix.needsUpdate=true})}
/* ---- standing still: keep the picture of the office and its depth, and draw only what lives on top ---- */
var dirty=0,held=null,kept=null,moving=0;
function live(p){return mode!=='overview'&&(p===me&&!aside()||(mode==='desk'?p===host:p.room===inRoom))}
function restKey(){ /* empty while anything big moves */
  if(tween||!core||time<moving||mode!=='desk'&&mode!=='room'&&mode!=='overview')return '';
  return [mode,inRoom,hover,dirty,W,H,phase,Math.round(shift),mode==='overview'?0:Math.floor(Date.now()/6e4)].join()}
function keep(){
  var w=canvas.width,h=canvas.height;
  if(!kept||kept.w!==w||kept.h!==h){if(kept){kept.c.dispose();kept.d.dispose();kept.m.material.dispose();kept.m.geometry.dispose()}
    var c=new T.FramebufferTexture(w,h),d=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h),colorSpace:T.SRGBColorSpace}),m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{c:{value:c},d:{value:d.depthTexture}},depthFunc:T.AlwaysDepth,
      vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D c;uniform highp sampler2D d;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(c,u).rgb,1.);gl_FragDepth=texture2D(d,u).r;}'}));d.isXRRenderTarget=true; /* three.js then uses the shaders it already has for the screen, not a second set */
    m.frustumCulled=false;m.renderOrder=-99;m.visible=false;S.add(m);kept={w:w,h:h,c:c,d:d,m:m}}
  cull();P.all.forEach(function(p){if(live(p)){p.g.visible=false;if(p.chair)p.chair.visible=false}});if(alive)alive.visible=false;
  R.render(S,cam);R.copyFramebufferToTexture(kept.c);R.setRenderTarget(kept.d);R.render(S,cam);R.setRenderTarget(null);if(alive)alive.visible=true}
function onTop(){
  world.visible=sky.visible=bossChair.visible=false;kept.m.visible=true;P.all.forEach(function(p){p.g.visible=p!==me&&live(p);p.off=!p.g.visible;if(p.chair)p.chair.visible=p.g.visible});
  R.render(S,cam);world.visible=sky.visible=bossChair.visible=true;kept.m.visible=false}
function draw(){
  if(shadows){shadows=false;cull(true);R.shadowMap.needsUpdate=true}
  var k=restKey();
  if(!k){held='';sharp(MOVE[quality]);cull();R.render(S,cam);return}
  if(k!==held){sharp(LITE?1.25:SMALL?2:1.75);keep();held=k}else if(mode==='overview')return;
  onTop()}
/* how far everything is that the arrival needs: name: [weight, 0 to 1]. Only counted when the page shows a loading bar (opt.arrive) */
var loads={me:[250,0],host:[330,0],moves:[300,0],chair:[190,0],sofa:[40,0],plant:[230,0],paint:[400,0],ready:[260,0]},told=0;
function got(k,f){if(!opt.arrive||!loads[k])return;loads[k][1]=Math.max(loads[k][1],f);var a=0,b=0;for(var i in loads){a+=loads[i][0]*loads[i][1];b+=loads[i][0]}if(a/b>told){told=a/b;opt.arrive.progress(told)}}
function props(){if(LITE)return Promise.resolve();var all=Promise.all([['chair',function(){return chairsAt}],['sofa',function(){return sofas}],['plant',function(){return plants}]].map(function(q){
  return (files[q[0]]=files[q[0]]||P.model(q[0]+'.glb',function(f){got(q[0],f)})).then(function(g){P.plain(g.scene);if(dead||!world)return;var list=q[1]();if(!list.length)return;g.scene.updateMatrixWorld(true);
    g.scene.traverse(function(n){if(!n.isMesh)return;var m=new T.InstancedMesh(n.geometry,n.material,list.length),o=new T.Object3D();if(n.material.alphaTest||n.material.transparent){n.material.transparent=false;n.material.alphaTest=.5;n.material.side=T.DoubleSide}if(/fabric_navy/.test(n.material.name))n.material.color.set('#28598F');if(/Mango/.test(n.material.name))n.material.color.set('#A8502E')
      list.forEach(function(p,i){var pl=q[0]==='plant';o.position.set(p[0],.01,p[1]);o.rotation.y=pl?i*2.1:p[2];o.scale.setScalar(pl?p[2]:q[0]==='chair'?1.12:1);o.updateMatrix();m.setMatrixAt(i,o.matrix.clone().multiply(n.matrixWorld))});m.userData.keep=true;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;crowd(m,1.8);world.add(m);shadows=true;dirty++})}).catch(function(e){console.warn('Model not loaded: '+q[0])}).then(function(){got(q[0],1)})}));
  plants.forEach(function(p){shade(p[0],p[1],.6*p[2]/1.4,.6*p[2]/1.4)});return all}
/* ---- who works here ---- */
var CAST={alzo:'extra1:f',crochet:'crochet:f',bbb:'bbb:f',tiktok:'tiktok:m',huzaifa:'huzaifa:m',tarot:'tarot:f',chiro:'chiro:f',linkedin:'linkedin:f',library:'library:m',tarletta:'extra1:f',trent:'library:m',gta:'tiktok:m',lounge:'extra2:m'},
  /* in the private office you are the CEO. In the public visit you are a client, and the CEO sits in his own office */
  me=opt.demo?P.add(folk,opt.visitor[0],opt.visitor[1],{role:'client'}):P.add(folk,(opt.me||'ceo:m').split(':')[0],(opt.me||'ceo:m').split(':')[1],{role:'ceo'}),boss=opt.demo?P.add(folk,'ceo','m',{room:ceo.id,want:'sit',sit:true,wait:true,onready:function(p){dirty++;blob(p,.8)}}):null,host=P.add(folk,'reception','f',{role:'host',smile:1,wait:LITE}),staff=[],bossChair=K.chair(true);
folk.add(bossChair);
var tier=SMALL;
function hire(){ /* everyone has a desk. A person is only downloaded when you go to that room, or on a laptop when you look at the whole office */
  rooms.forEach(function(r,i){if(r.empty){var e=K.chair();e.position.set(r.work[0]+1.32,0,r.work[1]+.3);e.rotation.y=-.38;folk.add(e);still(e);return}if(r.ceo)return;var c=(CAST[r.id]||['extra1:f','extra2:m'][i%2]).split(':');var p=P.add(folk,c[0],c[1],{room:r.id,want:'sit',typing:true,wait:true,onready:function(p){dirty++;blob(p,.95)}});p.chair=K.chair();still(p.chair);folk.add(p.chair);staff.push(p)});seatStaff();if(inRoom)fetchFor(inRoom);if(mode==='overview')fill();dirty++}
function still(g){g.traverse(function(m){m.castShadow=false})}
function fetchFor(id){if(boss&&id===ceo.id)boss.load();staff.forEach(function(p){if(p.room===id)p.load()})}
var filling=false;function fill(){ /* the rest, one at a time, while you look at the overview */
  if(filling||tier||dead||mode!=='overview')return;var p=staff.filter(function(q){return !q.done})[0];if(!p)return;filling=true;p.load().then(function(){filling=false;setTimeout(fill,120)})}
/* a soft shadow that goes along with a person */
var spot=null;function blob(p,w){if(!spot){var c=document.createElement('canvas');c.width=c.height=64;var g=c.getContext('2d'),q=g.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'rgba(11,10,8,.62)');q.addColorStop(.5,'rgba(11,10,8,.34)');q.addColorStop(1,'rgba(11,10,8,0)');g.fillStyle=q;g.fillRect(0,0,64,64);
    spot=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false})}
  var m=new T.Mesh(new T.PlaneGeometry(w,w),spot);m.rotation.x=-Math.PI/2;m.position.set(0,.034,.04);p.g.add(m)}
me.onload=function(f){got('me',f)};host.onload=function(f){got('host',f)};
host.onready=function(p){dirty++;blob(p,.8)};
me.onready=function(){dirty++;me.g.visible=false;if(opt.demo)return; /* the phone in your hand */
  var h=me.b.R_Hand,p=new T.Group(),a=new T.Mesh(new T.RoundedBoxGeometry(7.4,15,.9,2,.4),K.mat({color:'#101214',roughness:.2,metalness:.5})),s=new T.Mesh(new T.PlaneGeometry(6.7,14),new T.MeshBasicMaterial({color:'#BFE6FF',toneMapped:false}));s.position.z=.48;p.add(a);p.add(s);p.position.set(10.5,-3.2,-1);p.rotation.set(.1,1.45,1.5);h.add(p);me.phone=p};
/* where everybody is, for this layout */
function seatAll(){
  bossChair.position.set(ceo.desk.x,0,ceo.desk.z);bossChair.rotation.y=.12;if(boss)P.place(boss,ceo.desk.x,ceo.desk.z+.02,0);
  seatStaff();P.place(host,-1.35,zL+1.2,0)}
function seatStaff(){staff.forEach(function(p){var r=byId(p.room);p.hx=r.work[0];p.hz=r.work[1];P.place(p,p.hx,p.hz,Math.PI);p.turn=0})}
function turnTo(p,y,k){p.g.rotation.y+=Math.atan2(Math.sin(y-p.g.rotation.y),Math.cos(y-p.g.rotation.y))*k}
/* a place beside the furniture, moved in from the edge of the picture when the screen is narrow */
function standAt(r){var c=roomCam(r),q=new T.PerspectiveCamera(c.f,W/H,.1,50),x=r.seat.x;q.position.copy(c.p);q.lookAt(c.l);q.updateMatrixWorld();
  for(var i=0;i<14&&V(x+.34,1.5,r.seat.z).project(q).x>.97;i++)x-=.06;return x}
/* the CEO: standing with the phone, sitting at the desk, or on the way */
function pose(id){me.at=id;me.path=[];me.cb=null;var r=byId(id);
  if(r&&r.ceo&&!boss){P.place(me,r.desk.x,r.desk.z+.02,0);P.play(me,'sit',0);me.sit=true}else{me.sit=false;if(r)P.place(me,standAt(r),r.seat.z,-.75);else P.place(me,.62,zL+3.0,-2.45);P.play(me,r&&!boss?'text':'idle',0)}}
function peopleTick(dt){
  var ease=Math.min(1,dt*5),b=me.g.position;
  if(me.phone)me.phone.visible=me.want==='text';
  me.lookAt=me.sit&&mode==='room'||mode==='desk'?(mode==='desk'?hp2.copy(host.g.position).setY(1.55):true):null;
  host.lookAt=mode==='desk'?true:mode==='walkin'||mode==='follow'?me2.copy(b).setY(1.6):null;
  if(host.act&&time>host.act){host.act=0;P.play(host,'idle')}
  if(boss){boss.lookAt=inRoom===ceo.id?true:null;P.wave(boss,inRoom===ceo.id&&time<(boss.hello||0));if(mode==='room'&&inRoom===ceo.id&&!boss.met&&boss.ready){boss.met=true;boss.hello=time+3;boss.talkT=time+4;if(opt.greet)say(opt.greet,7000,boss)}}
  staff.forEach(function(p){var here=p.room===inRoom,k=here?1:0;p.turn+=(k-p.turn)*Math.min(1,dt*2.6);var e=p.turn*p.turn*(3-2*p.turn);
    p.g.position.set(p.hx+.98*e,0,p.hz+.12*e);p.g.rotation.y=Math.PI*(1-e)-e*.12;p.typing=!here;p.lookAt=here?true:null;
    P.play(p,here?'sitc':'sit',.6);P.wave(p,here&&time<(p.hello||0)||!here&&!!late[p.room]&&mode==='overview');
    p.chair.position.set(p.g.position.x+Math.sin(p.g.rotation.y)*.04,0,p.g.position.z+Math.cos(p.g.rotation.y)*.04);p.chair.rotation.y=p.g.rotation.y});}
var hp2=V(0,0,0),me2=V(0,0,0);

/* ---- inside a room: the boards show what is really there ---- */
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
    c.fillStyle='#0B3048';c.font='700 190px '+FF;c.fillText(d.review==null?'0':d.review,w/2,h*.7);c.font='600 52px '+FF;c.fillText(d.review==null?'none yet':d.review===1?'day ago':'days ago',w/2,h*.9);c.textAlign='left'}
};
function note(c,x,y,w,h,col,t,rot,fs,foot){c.save();c.translate(x+w/2,y+h/2);c.rotate(rot);c.fillStyle='rgba(0,0,0,.25)';c.fillRect(-w/2+6,-h/2+7,w,h);c.fillStyle=col;c.fillRect(-w/2,-h/2,w,h);c.fillStyle='#D9485F';c.beginPath();c.arc(0,-h/2+12,8,0,7);c.fill();
  c.fillStyle='#22303B';c.font='600 '+fs+'px '+FF;wrap(c,t,w-28,Math.max(1,Math.min(3,Math.floor((h-(foot?44:30))/(fs+3))))).forEach(function(l,i){c.fillText(l,-w/2+14,-h/2+40+i*(fs+3))});if(foot){c.font='500 21px '+FF;c.fillStyle='#5B4A50';c.fillText(foot,-w/2+14,h/2-9)}c.restore()}
function openHot(k){opt.onHot(k)}
var alive=null; /* the second hand and the air conditioning of the room you are in */
function clearShell(){if(!shell)return;world.remove(shell);S.remove(alive);shell.add(alive);alive=null;shell.traverse(function(m){if(m.isMesh){if(m.material.map)m.material.map.dispose();m.material.dispose();m.geometry.dispose()}});dyn=dyn.filter(function(d){return !d.shell});clocks=clocks.filter(function(d){return !d.shell});shell=null;hots.forEach(function(q){q.el.remove()});hots=[]}
function buildShell(r){
  clearShell();var g=shell=new T.Group(),w=r.ceo?CW:RW,ox=r.ceo?-.02:-.12;g.position.set(r.cx,0,r.z0);world.add(g);alive=new T.Group();alive.position.copy(g.position);S.add(alive);
  var bw=r.ceo?1.24:1.22,bh=.88,by=1.99;
  function hot(k,m,x,y,z){m.userData.hot=k;var e=document.createElement('button');e.className='hot';e.style.setProperty('--c',r.color);e.onclick=function(){openHot(k)};stage.appendChild(e);hots.push({k:k,m:m,el:e,x:r.cx+x,y:y,z:r.z0+z})}
  function pinup(k,x,y,z,pw,ph,wide,name){var c=document.createElement('canvas');c.width=wide||560;c.height=Math.round(c.width*ph/pw);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
    var f=new T.Mesh(new T.RoundedBoxGeometry(pw+.05,ph+.05,.035,2,.008),K.mat({color:'#23282B',roughness:.4,metalness:.2}));f.position.set(x,y,z);g.add(f);
    var m=new T.Mesh(new T.PlaneGeometry(pw,ph),new T.MeshBasicMaterial({map:t,toneMapped:false,color:'#F4F1EC'}));m.position.set(x,y,z+.019);m.userData.c=c;m.userData.name=name;g.add(m);hot(k,m,x,y-ph/2-.12,z);return m}
  function zone(k,x,y,z,zw,zh,zd,py){var m=new T.Mesh(new T.BoxGeometry(zw,zh,zd),new T.MeshBasicMaterial({visible:false}));m.position.set(x,y,z);g.add(m);hot(k,m,x,py,z+zd/2)}
  if(opt.screens){opt.screens(r.id,tall).forEach(function(s){pinup(s.k,s.x,s.y,.125,s.w,s.h,s.px,s.label)});r.ceo?zone('computer',-1.55,1,.42,.75,.75,.7,.82):zone('computer',-.95,1.02,.62,.75,.75,.8,.74);paintBoards();return}
  ['tasks','priority','goal'].forEach(function(k,i){pinup(k,ox+(i-1)*(bw+.08),by,.125,bw,bh)});
  var n0=clocks.length;wallClock(r.ceo?2.62:2.13,r.ceo?2.3:2.32,.12,0,g,r.ceo?.2:.17);clocks[n0].shell=true;var sec=clocks[n0].s;sec.position.add(clocks[n0].g.position);alive.add(sec);
  if(r.ceo){pinup('review',2.95,1.62,.125,.36,.42,320);zone('computer',-1.55,1,.42,.75,.75,.7,.82);zone('note',.42,.8,2.15,.7,.12,.6,.78)}
  else{pinup('review',2.13,1.86,.125,.32,.38,320);zone('computer',-.95,1.02,.62,.75,.75,.8,.74);zone('note',1.72,.68,.45,.52,1.35,.64,.62)}
  var a=acUnit(-w/2+.1,2.36,r.ceo?1.9:1.7,Math.PI/2,alive);a.shell=true;
  paintBoards()}
function paintBoards(){
  if(!shell||!opt.data)return;var d=opt.data(inRoom);
  hots.forEach(function(q){var c=q.m.userData.c;if(c){var x=c.getContext('2d');x.setTransform(1,0,0,1,0,0);(opt.draw&&opt.draw[q.k]||DRAW[q.k])(x,c.width,c.height,d,byId(inRoom));q.m.material.map.needsUpdate=true}dirty++;q.el.innerHTML='<span></span>';q.el.firstChild.textContent=q.m.userData.name||(d.labels?d.labels[q.k]:'Projects');q.w=q.el.offsetWidth/2+6})}
function roomCam(r){ /* eye height, just inside the door */
  var a=W/H,w=r.ceo?CW:RW,z=RD-.12,half=r.ceo?2.95:2.42,f=2*Math.atan(Math.max(Math.tan(.41),half/(z-.1)/a))*57.2958;
  var t=LITE&&a<1.15,x=r.ceo?t?-.12:.1:.05; /* tall phones look a bit lower, so the screens and the desk fill the picture and not the ceiling */
  return {p:V(r.cx+x,1.66,r.z0+z),l:V(r.cx+(r.ceo?x:-.02),t?.8:1.36,r.z0),f:Math.min(t&&r.ceo?93:86,f)}}
function toRoom(id,cb,from){
  fetchFor(id);  var r=byId(id),c;inRoom=id;setHover(null);buildShell(r);pose(id);focus.set(r.cx,0,r.z0+RD/2);setEye(true);staff.forEach(function(p){if(p.room===id){p.hello=time+4.2;p.talkT=0}});c=roomCam(r);
  if(from){cp.copy(c.p).add(V(0,.02,1.15));cl.copy(c.l);cf=c.f}
  fly(c.p,c.l,from?.75:0,function(){mode='room';if(cb)cb()},c.f)}
function leaveRoom(){inRoom=null;if(boss)boss.met=false;clearShell();staff.forEach(function(p){p.turn=0})}

/* ---- camera ---- */
var foot=0;
function frameAll(){ /* closest camera, at a fixed angle, that still sees every room */
  cam.fov=FOV;cam.clearViewOffset();cam.updateProjectionMatrix();var x1=.97-2*Math.abs(shiftTo)/W,pitch=tall?1.02:.86,look=V(0,.3,front/2),dir=V(0,Math.sin(pitch),Math.cos(pitch)),pts=[],lo=8,hi=130;
  ends.forEach(function(e,k){[0,1].forEach(function(s){[k*(RD+HALL),(k+1)*(RD+HALL)].forEach(function(z){[0,1.8].forEach(function(y){pts.push(V((s?1:-1)*e[s],y,z))})})})});
  function ok(d){cam.position.copy(look).addScaledVector(dir,d);cam.lookAt(look);cam.updateMatrixWorld();return pts.every(function(p){var q=p.clone().project(cam);var y=q.y+foot/H;return Math.abs(q.x)<x1&&y<(tall?.93:.84)&&y>-.97+2*foot/H})}
  for(var i=0;i<22;i++){var m=(lo+hi)/2;ok(m)?hi=m:lo=m}
  over={p:look.clone().addScaledVector(dir,hi),l:look};if(S.fog){S.fog.near=Math.max(40,hi+20);S.fog.far=hi+150}}
var cp=V(0,5,20),cl=V(0,0,0);
function fly(p,l,dur,cb,f){f=f||FOV;if(REDUCED||!dur){cp.copy(p);cl.copy(l);cf=f;tween=null;mode='hold';if(cb)cb();return}tween={p0:cp.clone(),l0:cl.clone(),f0:cf,p:p,l:l,f:f,t:0,d:dur,cb:cb};mode='tween'}
function cut(){stage.classList.remove('cut');void stage.offsetWidth;stage.classList.add('cut')}
function toOverview(d){if(inRoom)leaveRoom();if(eye)cut();if(me.at===null||!me.at)pose('desk');setEye(false);cp.copy(over.p).lerp(over.l,.16);cl.copy(over.l);cf=FOV;fly(over.p,over.l,d,function(){mode='overview';fill()})}
/* right in front of one of the wall screens, or the computer */
function look(k,cb){var q=hots.filter(function(h){return h.k===k})[0];if(!q||!warm||mode!=='room'&&mode!=='tween'){cb();return}if(k==='computer'){toScreen(byId(inRoom),cb);return}
  var p=q.m.getWorldPosition(V(0,0,0)),g=q.m.geometry.parameters,t=Math.tan(FOV*Math.PI/360),d=Math.min(RD-.35,Math.max(g.height/2/t,g.width/2/t/(W/H)));fly(V(p.x,p.y,p.z+d),p,.4,cb,2*Math.atan(Math.max(g.height/2/d,g.width/2/d/(W/H)))*57.2958)}
function toScreen(r,cb){var p=r.scr;fly(V(p.x,p.y+.02,p.z+.62),V(p.x,p.y,p.z),.6,cb,34)}
/* at the desk: slide the picture so that both you and the receptionist stay clear of the panel */
var deskAt=0;function deskShift(){var c=deskCam(),q=new T.PerspectiveCamera(c.f,W/H,.1,50);q.position.copy(c.p);q.lookAt(c.l);q.updateMatrixWorld();q.updateProjectionMatrix();
  function px(x,z){return (V(x,1.5,z).project(q).x+1)/2*W}
  var side=W>700,right=side?W-(opt.demo?380:330)-28:W-4,left=side&&!opt.demo?330:side?80:62;
  deskAt=Math.max(Math.min(side?-44:0,right-px(.62+.3,zL+3)),Math.min(0,left-px(-1.35,zL+1.2)))}
function deskCam(){var a=W/H;return a<1.15?{p:V(.75,1.62,zL+5.5),l:V(-.75,1.2,zL+1.2),f:58}:{p:V(-.55,1.62,zL+4.95),l:V(-.35,1.36,zL+1.2),f:44}}

/* ---- walking: by the halls, never through walls. The camera follows in your own footsteps ---- */
var trail=[],tl=0,pending=null,introDone=null,gateT=0;
function walkTo(pts,speed,cb){me.sit=false;me.path=pts;me.speed=speed;me.cb=cb;P.play(me,'walk',.25,speed/(me.sex==='f'?1.45:1.21))}
function route(id){
  var r=byId(id),pts=[],from=me.at&&byId(me.at),x=me.g.position.x;
  if(from&&from!==r){P.place(me,from.door.x,from.z0+RD+.25,me.ry);x=from.door.x;pts.push(from.door.clone())}
  var hz=from?from.door.z:zL+RD+HALL*.35,tz=r.door.z;
  if(Math.abs(hz-tz)>.1||!from){if(!from&&tz<zL+RD)pts.push(V(LX,0,zL+2.4));else if(!from)pts.push(V(0,0,tz));if(from)pts.push(V(LX,0,hz));if(Math.abs(hz-tz)>.1)pts.push(V(LX,0,tz))}
  pts.push(r.door.clone());pts.push(V(r.cx,0,r.z0+RD-.5));return pts}
function startTrail(){var b=me.g.position,n=me.path[0],d=V(b.x-n.x,0,b.z-n.z).normalize(),L=ends[Math.max(0,Math.min(rowsN-1,Math.floor(b.z/(RD+HALL))))],a=b.clone().addScaledVector(d,2.3);a.x=Math.max(-L[0]+.4,Math.min(L[1]-.4,a.x));trail=[a,b.clone()]}
function behind(dist){var b=me.g.position,l=trail[trail.length-1];if(l.distanceTo(b)>.06)trail.push(b.clone());if(trail.length>400)trail.splice(0,100);var p=b,s=0;for(var i=trail.length-1;i>=0;i--){var q=trail[i],d=p.distanceTo(q);if(s+d>=dist)return p.clone().lerp(q,(dist-s)/d);s+=d;p=q}return p.clone()}
function finishIntro(){var f=introDone;introDone=null;gateT=1;stage.classList.remove("intro");if(f)f();paintAsk()}
function atDesk(dur){if(LITE)host.load();mode='desk';me.at='desk';focus.set(-.2,0,zL+2.8);setEye(true);P.play(host,'talk',.4);host.act=time+5;host.talkT=time+3.4;var c=deskCam();fly(c.p,c.l,dur,function(){mode='desk';paintAsk()},c.f)}
function skip(){
  if(introDone){pose('desk');cut();atDesk(0);finishIntro()}
  else if(pending){var p=pending;pending=null;me.path=[];tween=null;cut();toRoom(p.id,p.cb,true)}}
function gateCam(){var gz=world.userData.gz;focus.set(0,0,gz);cp.set(tall?.9:1.6,1.75,gz+(tall?5.6:4.7));cl.set(tall?0:-.1,tall?1.55:1.5,gz-3);cf=tall?58:46}
function atGate(){me.at=null;me.path=[];P.place(me,.15,world.userData.gz+1.5,Math.PI);P.play(me,'idle',0);setEye(true);gateCam();mode='gate';intro.t0=null}
/* with opt.arrive the arrival waits until everything it needs is there, always plays to the end, and cannot be clicked away.
   go = everything is ready. late = loading failed or stands still: then straight to the receptionist */
var go=false;
function endWait(late){if(go||dead)return;go=true;opt.arrive.done(warm);if(!introDone)return;if(late||opt.reduced||me.failed||!me.ready){skip();return}intro.n=0;intro.play=0}
function intro(cb){
  introDone=cb;intro.r0=performance.now();intro.n=0;intro.play=0;
  if(opt.arrive){stage.classList.add('intro');atGate();return}
  if(opt.reduced){pose('desk');atDesk(0);finishIntro();return}
  stage.classList.add('intro');atGate()}
function visit(id,cb){
  if(id==='desk'){desk();return}var was=mode;if(inRoom)leaveRoom();if(REDUCED||me.at===id){pose(id);cut();toRoom(id,cb,true);return}
  pending={id:id,cb:cb};var pts=route(id);if(was==='desk'){P.play(host,'point',.3);host.act=time+3;host.talkT=time+1.2;say('Right this way. '+byId(id).name+'.',2600,host)}else cut();
  var len=0,p=me.g.position,first=p.clone();pts.forEach(function(q){len+=p.distanceTo(q);p=q});fetchFor(id);
  function end(){if(!pending)return;pending=null;cut();toRoom(id,cb,true)}
  if(len<5.5)walkTo(pts,1.9,end);else{var t=tail([first].concat(pts),2.9),d=pts[0].clone().sub(first),L=d.length();walkTo([first.clone().addScaledVector(d,Math.min(1,1.5/L))],1.9,function(){if(!pending)return;
    var b=t.at.clone().sub(t.pts[0]).normalize().multiplyScalar(2.4).add(t.at);jump(t.at,b);walkTo(t.pts,1.9,end)})}
  startTrail();mode='follow';follow.t=0;focus.copy(me.g.position);setEye(true);if(was!=='desk'){cp.copy(behind(2.3)).setY(1.74);cl.copy(me.g.position).setY(1.4)}cf=tall?62:50}
/* skip the dull middle of a walk: put you further on, with the camera behind you */
function jump(to,back){cut();P.place(me,to.x,to.z,Math.atan2(to.x-back.x,to.z-back.z));trail=[back,to.clone()];var c=behind(2.35),h=me.g.rotation.y;cp.set(c.x,1.76,c.z);cl.set(to.x+Math.sin(h)*.9,1.36,to.z+Math.cos(h)*.9);focus.copy(to);indoor()}
/* the point this far before the end of a path, and what is left to walk */
function tail(pts,d){var l=pts.slice(),i=l.length-1,left=[l[i]];for(;i>0;i--){var s=l[i].distanceTo(l[i-1]);if(s>=d)return {at:l[i].clone().lerp(l[i-1],d/s),from:l[i-1],pts:left};d-=s;left.unshift(l[i-1])}return {at:l[0].clone(),from:l[0],pts:left}}
function follow(dt){follow.t+=dt;var c=behind(2.35),a=1-Math.exp(-dt*5);cp.lerp(V(c.x,1.76,c.z),a);var h=me.g.rotation.y;cl.lerp(V(me.g.position.x+Math.sin(h)*.9,1.36,me.g.position.z+Math.cos(h)*.9),a);focus.copy(me.g.position);
  if(mode==='follow'&&follow.t>5.2)skip()}
function enter(id,cb){if(id==='desk'){desk();return}if(introDone){introDone=null;finishIntro()}pending=null;me.path=[];if(inRoom)leaveRoom();cut();toRoom(id,cb,true)}
function desk(){if(introDone){if(!opt.arrive)skip();return}pending=null;tween=null;if(inRoom)leaveRoom();cut();pose('desk');atDesk(0)}
function computer(cb){if(inRoom)toScreen(byId(inRoom),cb)}

/* ---- labels, speech and the receptionist's question are HTML so they stay sharp and tappable ---- */
var tags={},sayEl=document.createElement('div');sayEl.className='say';sayEl.hidden=true;stage.appendChild(sayEl);var sayT=0,sayW=0,sayH=0,sayBy=null;
rooms.concat([{id:'desk',name:'Reception',color:'#F2F0E9'}]).forEach(function(r){var b=document.createElement('button');b.type='button';b.className='tag3'+(r.ceo?' ceo':'');b.style.setProperty('--c',r.color);b.innerHTML='<span></span><b hidden></b>';b.firstChild.textContent=r.name;b.onclick=function(){r.id==='desk'?desk():opt.onPick(r.id)};b.onpointerenter=function(){setHover(r.id)};b.onpointerleave=function(){setHover(null)};stage.appendChild(b);tags[r.id]=b});
var ask=document.createElement('section');ask.className='ask3';ask.setAttribute('aria-label','Reception');ask.hidden=true;stage.appendChild(ask);
function paintAsk(){
  if(mode!=='desk'||introDone){ask.hidden=true;return}
  if(opt.desk){opt.desk(ask);ask.hidden=false;return} /* the public visit brings its own welcome */
  /* the four rooms that need you most, the others are one tap further */
  var l=rooms.slice().sort(function(a,b){return !!late[b.id]-!!late[a.id]||!!b.ceo-!!a.ceo||(counts[b.id]||0)-(counts[a.id]||0)}).slice(0,4);
  ask.innerHTML='<h2>Where would you like to go?</h2><div class="opts"></div><button class="all3">See all '+rooms.length+' rooms</button>';
  l.forEach(function(r){ask.querySelector('.opts').appendChild(roomButton(r))});
  ask.querySelector('.all3').onclick=function(){sayEl.hidden=true;toOverview(.6)};ask.hidden=false}
function roomButton(r){var b=document.createElement('button');b.style.setProperty('--c',r.color);b.innerHTML='<i></i><span></span>'+(counts[r.id]?'<b class="'+(late[r.id]?'late':'')+'">'+counts[r.id]+'</b>':'');b.querySelector('span').textContent=r.name;b.onclick=function(){r.id==='desk'?desk():opt.onPick(r.id)};return b}
/* phones: the names do not fit on the map, so they are a list under it */
var list=document.createElement('nav');list.className='list3';list.setAttribute('aria-label','Rooms');stage.appendChild(list);
function paintList(){list.innerHTML='';[{id:'desk',name:'Reception',color:'#F2F0E9'}].concat(rooms).forEach(function(r){list.appendChild(roomButton(r))})}
paintList();
var pv=V(0,0,0);
function pin(el,x,y,z,m,top){pv.set(x,y,z).project(cam);var off=pv.z>1||Math.abs(pv.x)>1.25;m=m||-1e4;el.style.visibility=off?'hidden':'';el.style.transform='translate(-50%,-100%) translate('+Math.max(m,Math.min(W-m,(pv.x+1)/2*W)).toFixed(1)+'px,'+Math.min(H-6,Math.max(top||-1e4,(1-pv.y)/2*H)).toFixed(1)+'px)'}
function zWall(p){return p===boss?ceo.z0+.12:zL+.2}
function beside(el,p){pv.set(p.g.position.x+.34,p.sit?1.2:1.52,p.g.position.z).project(cam);el.style.visibility=pv.z>1?'hidden':'';el.style.transform='translate('+Math.min(W-2*sayW,(pv.x+1)/2*W).toFixed(1)+'px,'+((1-pv.y)/2*H-sayH/2).toFixed(1)+'px)'}
function setHover(id){if(id===hover)return;hover=id;canvas.style.cursor=id?'pointer':'default';if(!glow)return;glow.visible=!!id&&mode==='overview';if(id){var r=byId(id),w=!r||r.ceo?CW:RW;glow.scale.set(w-.1,1.5,RD-.1);glow.position.set(r?r.cx:0,.78,(r?r.z0:zL)+RD/2)}}
function say(t,ms,by){sayEl.hidden=!t;sayEl.textContent=t||'';sayT=time+(ms||6000)/1e3;sayW=t?sayEl.offsetWidth/2+8:0;sayH=t?sayEl.offsetHeight+6:0;sayBy=by||(inRoom?me:host)}

/* ---- every frame ---- */
function tick(dt,noDraw){
  if(dead)return;time+=dt;
  var full=!!opt.arrive;
  if(mode==='gate'&&(full?go:warm&&(core||performance.now()-intro.r0>2600))){if(intro.t0==null)intro.t0=time;gateT=Math.min(1,Math.max(gateT,full?(time-intro.t0-.4)/1.5:(time-intro.t0-.15)/.9));
    intro.n++;if(gateT>=1&&(full?intro.n<8:REDUCED||intro.n<9)){skip();return} /* too slow to walk: straight to the receptionist */
    if(full?gateT>=1:gateT>=.6&&!REDUCED&&intro.n>=9){var gz=world.userData.gz;mode='walkin';trail=[V(cp.x,0,cp.z),me.g.position.clone()];walkTo([V(0,0,gz-1.7)],2,function(){ /* from the gate straight to the front door */
      jump(V(0,0,front+.5),V(0,0,front+2.8));walkTo([V(.1,0,front-1.1),V(.62,0,zL+3.0)],2,function(){pose('desk');P.play(me,'idle',.3);atDesk(.8);finishIntro()})})}}
  if(mode==='walkin'&&gateT<1)gateT=Math.min(1,gateT+dt*.6);
  var e=gateT*gateT*(3-2*gateT);gate.forEach(function(d){d.g.rotation.y=d.s*e*1.62});
  /* you */
  var g=me.g;
  if(me.path&&me.path.length){var t=me.path[0],dx=t.x-g.position.x,dz=t.z-g.position.z,d=Math.hypot(dx,dz),s=me.speed*dt;if(d>.01)turnTo(me,Math.atan2(dx,dz),Math.min(1,dt*7));
    if(d<=s+.02){g.position.set(t.x,0,t.z);me.path.shift();if(!me.path.length){var cb=me.cb;me.cb=null;P.play(me,'idle',.3);if(cb)cb()}}else{g.position.x+=dx/d*s;g.position.z+=dz/d*s}}
  if(mode==='walkin'){var in1=lit==='in',now=g.position.z<front-.2;if(in1!==now){focus.copy(g.position);indoor()}}
  peopleTick(dt);P.update(dt,time,cam.position);me.g.visible=false;moveDoors(dt);
  dyn.forEach(function(q){q.up()});
  if(time-(tick.c||0)>.2||!tick.c){tick.c=time;var n=new Date(),sec=n.getSeconds()+n.getMilliseconds()/1e3;clocks.forEach(function(q){q.s.rotation.z=-Math.floor(sec)*Math.PI/30;q.m.rotation.z=-(n.getMinutes()+sec/60)*Math.PI/30;q.h.rotation.z=-(n.getHours()%12+n.getMinutes()/60)*Math.PI/6})}
  /* camera */
  if(tween){tween.t+=dt/tween.d;var k=Math.min(1,tween.t);k=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;cp.lerpVectors(tween.p0,tween.p,k);cl.lerpVectors(tween.l0,tween.l,k);cf=tween.f0+(tween.f-tween.f0)*k;if(tween.t>=1){var c=tween.cb;tween=null;if(c)c()}}
  else if(mode==='walkin'||mode==='follow')follow(dt);
  cam.position.copy(cp);
  shift+=((mode==='desk'||eye&&mode==='tween'&&!inRoom?deskAt:mode==='overview'||mode==='tween'&&!inRoom?shiftTo:0)-shift)*Math.min(1,REDUCED?1:dt*9);
  cam.fov=cf;var up=mode==='overview'||mode==='tween'&&!eye?foot/2:inRoom&&W<=700?H*.09:W<=700&&(mode==='desk'||mode==='tween'&&eye)&&!inRoom?H*.08:0;if(Math.abs(shift)>.5||up)cam.setViewOffset(W,H,-shift,up,W,H);else cam.clearViewOffset();cam.updateProjectionMatrix();
  cam.lookAt(cl);cam.updateMatrixWorld();if(mode==='follow'||mode==='walkin'||mode==='gate'||tween)moving=time+.05;sky.position.copy(cam.position);
  if(glow.visible&&mode!=='overview')glow.visible=false;
  stage.classList.toggle('over',mode==='overview');stage.classList.toggle('inroom',mode==='room');if(mode!=='desk'&&!ask.hidden)ask.hidden=true;stage.classList.toggle('atdesk',mode==='desk');
  if(mode==='room')hots.forEach(function(q){pin(q.el,q.x,q.y,q.z,q.w,30);});
  if(mode==='overview'){rooms.forEach(function(r){pin(tags[r.id],r.cx,1.75,r.z0+.1)});pin(tags.desk,-1.35,1.75,zL+.1)}
  if(!sayEl.hidden){var by=sayBy||me;var still=(by===boss&&mode==='room')||(by===host&&mode==='desk');
    /* someone at a desk speaks beside the head, or on a narrow screen above the wall signs, so that those stay readable */
    if(still&&W>700)beside(sayEl,by);else pin(sayEl,by.g.position.x,still?(by===boss?2.52:2.62):by.sit?1.5:1.98,still?zWall(by):by.g.position.z,sayW,sayH);if(time>sayT)sayEl.hidden=true}
  if(!noDraw)draw()}
var gaps=[],was=0,fixed=false,stats={g:[],r:[]};
function loop(now){if(!running)return;raf=requestAnimationFrame(loop);var gap=now-last,rest=!!held;
  if(rest&&gap<(SOFT?90:quality>1?48:31))return; /* standing still needs fewer pictures */
  last=now;var c=performance.now();tick(Math.min(introDone?.3:.1,gap/1e3),!warm||opt.arrive&&!go);
  if(introDone&&(opt.arrive?go&&(intro.play+=Math.min(gap,1e3))>16e3:c-intro.r0>(warm?8500:4500)))skip(); /* never keep anyone waiting at the gate */
  if(rest&&held)stats.r.push(performance.now()-c);else if(!rest&&core&&warm&&gap<2000){stats.g.push(gap);if(!fixed&&!SOFT)pace(gap)}
  if(meter)meter()}
/* keep walking smooth. When the usual frame is slower than 42 a second, draw a step less sharp, and remember it for next time.
   If the lowest step is still too slow, skip the walking: the office then changes with a cut */
function pace(gap){
  gaps.push(gap);if(gaps.length<14)return;var m=gaps.sort(function(a,b){return a-b})[7];gaps=[];
  if(was&&m>was*.94&&m<45){fixed=true;return} /* sharpness is not what holds it back */
  if(m<24){was=0;return}was=m;
  if(quality<3){quality=Math.min(3,quality+(m>45?2:1));saved(quality)}else if(m>70){REDUCED=fixed=true;saved(4)}}
function start(){if(running||document.hidden)return;running=true;last=performance.now();raf=requestAnimationFrame(loop)}
function stop(){running=false;cancelAnimationFrame(raf)}
var paused=false;
/* add ?speed to the address to see how fast this device draws the office. Made to be read from a screenshot */
var meter=null,opened=0;(function(){var on=/[?&]speed\b/.test(location.search);try{if(on)sessionStorage.setItem('office-meter','1');else on=sessionStorage.getItem('office-meter')==='1'}catch(e){}if(!on)return;
  var e=document.createElement('div'),t=0,gpu=(SOFT?'NO GRAPHICS CHIP: ':'')+GPU.replace(/^ANGLE \(|\)$/g,'').slice(0,70);e.className='meter3';stage.appendChild(e);
  function mid(a){return a.length?a.slice().sort(function(p,q){return p-q})[a.length>>1]:0}
  meter=function(){var n=performance.now();if(n-t<700)return;t=n;var g=stats.g.slice(-240),m=mid(g),r=mid(stats.r.slice(-90));
    e.innerHTML='';['Walking: '+(m?Math.round(1e3/m)+' pictures a second':'walk to a room first'),'Slowest moment: '+(g.length?Math.round(Math.max.apply(0,g)):0)+' ms','Standing still: '+r.toFixed(1)+' ms each','Opened in '+(opened/1e3).toFixed(1)+' s, level '+(REDUCED?'cut':quality),Math.round(W)+' x '+Math.round(H)+' at '+(window.devicePixelRatio||1).toFixed(2),gpu].forEach(function(l){var d=document.createElement('div');d.textContent=l;e.appendChild(d)})}})();
function resize(){
  var b=stage.getBoundingClientRect();if(b.width<2||b.height<2)return;W=b.width;H=b.height;
  pr=0;held='';sharp(MOVE[quality]);cam.aspect=W/H;cam.updateProjectionMatrix();
  var n=2;tall=W/H<1.15;
  if(n!==per){per=n;var was=inRoom||(pending&&pending.id),cb=pending?pending.cb:inRoom&&tween?tween.cb:null,m=mode,early=!!introDone;leaveRoom();build();frameAll();
    if(was){pending=null;tween=null;toRoom(was,cb,false)}else if(early&&opt.arrive&&mode==='gate')atGate();else if(early){pose('desk');atDesk(0);finishIntro()}else if(m==='desk'){pose('desk');atDesk(0)}else if(me.at){pose(me.at);tween=null;setEye(false);mode='overview'}}
  foot=0;deskShift();frameAll();if(inRoom){var rc=roomCam(byId(inRoom));if(mode==='room'){cp.copy(rc.p);cl.copy(rc.l);cf=rc.f}else if(tween){tween.p=rc.p;tween.l=rc.l;tween.f=rc.f}}
  else if(mode==='desk'){var dc=deskCam();cp.copy(dc.p);cl.copy(dc.l);cf=dc.f}
  else if(mode==='gate')gateCam();
  if(mode==='overview'){cf=FOV;cp.copy(over.p);cl.copy(over.l)}
  if(!running)tick(0,opt.arrive&&!go)}
var ray=new T.Raycaster(),v2=new T.Vector2();
function pick(e){var b=canvas.getBoundingClientRect();v2.set((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2);ray.setFromCamera(v2,cam);var h=ray.intersectObjects(hits)[0];return h?h.object.userData.id:null}
function pickHot(e){pick(e);var h=ray.intersectObjects(hots.map(function(q){return q.m}))[0];return h?h.object.userData.hot:null}
canvas.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;if(mode==='room'){var k=pickHot(e);canvas.style.cursor=k?'pointer':'default';hots.forEach(function(q){q.el.classList.toggle('on',q.k===k)});return}
  setHover(mode==='overview'?pick(e):null)});
canvas.addEventListener('pointerleave',function(){setHover(null)});
canvas.addEventListener('click',function(e){if(introDone||pending){if(!opt.arrive)skip();return}if(mode==='room'){var k=pickHot(e);if(k)openHot(k);return}
  if(mode!=='overview')return;var id=pick(e);if(id==='desk')desk();else if(id)opt.onPick(id)});
var ro=new ResizeObserver(resize);
function vis(){if(document.hidden)stop();else if(!paused)start()}
document.addEventListener('visibilitychange',vis);
buildSky();light();
/* a short wait at the gate while the first people are fetched */
var core=false,load=document.createElement('div');load.className='load3';load.innerHTML='<b>Opening the office</b><i></i>';
/* a photo of the gate stands in until the graphics chip has prepared everything. That happens in the background, so buttons keep working */
var veil=document.createElement('div');veil.className='veil3'+(phase==='night'||phase==='dusk'?' dark':'');veil.appendChild(load);if(!opt.arrive)canvas.after(veil); /* with opt.arrive the page has its own picture and loading bar */
var warm=false;function prepare(o){return R.compileAsync(o,cam,S).catch(function(){})}
K.painted.then(function(){dirty++});
resize();ro.observe(stage);
var painted=prepare(S).then(function(){warm=true;got('paint',1);opened=performance.now();if(dead)return;veil.classList.add('off');setTimeout(function(){veil.remove()},500);if(opt.arrive&&go)opt.arrive.done(true);if(!running)tick(0,opt.arrive&&!go)});
var ready=Promise.all([me.done,host.done]).then(function(){return prepare(folk)}).then(function(){core=true;dirty++;if(dead)return;hire()});
if(opt.arrive)(function(){
  P.moves().then(function(){got('moves',1)}).catch(function(){});me.done.then(function(){got('me',1)});host.done.then(function(){got('host',1)});
  /* all there: draw the lobby and the gate once behind the picture, so that the walk does not stop to fetch them */
  Promise.all([painted,ready,furnished]).then(function(){return prepare(S)}).then(function(){
    if(dead||go)return;if(introDone&&!opt.reduced){pose('desk');atDesk(0);tick(0);atGate();tick(0)}got('ready',1);setTimeout(function(){endWait(false)},300)});
  /* nothing new for 12 seconds, or 40 seconds in all: do not wait any longer. Time in a hidden tab does not count */
  var seen=-1,idle=0,all=0,t=setInterval(function(){if(go||dead){clearInterval(t);return}if(document.hidden)return;all+=.5;idle=told>seen?0:idle+.5;seen=told;if(idle>=12||all>=40)endWait(true)},500)})();
return {start:start,stop:stop,tick:tick,intro:intro,skip:skip,visit:visit,enter:enter,desk:desk,ready:ready,
  isBusy:function(){return !!(introDone||pending||tween)},
  pause:function(){paused=true;stop()},
  leave:function(){paused=false;start();toOverview(.6)}, /* back to the overview */
  computer:computer,look:look,resume:function(){paused=false;start()},
  back:function(cb){paused=false;start();var c=roomCam(byId(inRoom));fly(c.p,c.l,.45,function(){mode='room';if(cb)cb()},c.f)}, /* from the computer back into the room */
  inside:function(){return inRoom},
  /* how far the person who works in this room is, 0 to 1 */
  loading:function(id){var p=staff.concat(boss||[]).filter(function(q){return q.room===id})[0];return !p||p.ready||p.failed?1:Math.min(.95,p.got||0)},
  fetch:fetchFor,repaint:function(){paintBoards();paintAsk()},
  setShift:function(px){shiftTo=px;frameAll();if(tween&&!inRoom&&!eye){tween.p=over.p;tween.l=over.l}else if(mode==='overview'){cp.copy(over.p);cl.copy(over.l)}},
  info:function(){return {soft:SOFT,warm:warm,core:core,opened:opened,calls:R.info.render.calls,tris:R.info.render.triangles,textures:R.info.memory.textures,mode:mode,quality:quality,programs:R.info.programs.length,held:held,people:P.all.filter(function(p){return p.ready}).length}},
  setPhase:function(p){phase=p;light();if(!running)tick(0)},
  setBadges:function(b,l){late=l||{};counts=b||{};rooms.forEach(function(r){var e=tags[r.id].lastChild;e.className=late[r.id]?'late':'';e.hidden=!b[r.id];e.textContent=b[r.id]||''});paintAsk();paintList()},
  say:function(t,ms){say(t,ms)},
  destroy:function(){dead=K.dead=true;stop();ro.disconnect();clearWorld();P.dispose();document.removeEventListener('visibilitychange',vis);R.dispose()}};
};
