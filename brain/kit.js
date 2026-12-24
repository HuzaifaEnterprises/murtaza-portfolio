/* Building kit for the 3D office: materials drawn in code, furniture, and a batcher that joins everything still into a few draw calls.
   Measures are metres. y is the underside of a thing. */
window.BrainKit=function(T,maxAniso){
var K={},mats=K.mats={};

/* ---- textures: drawn once on canvases, tiled by the metre ---- */
var N=256,perm=[];(function(){var s=7;for(var i=0;i<512;i++){s=(s*16807)%2147483647;perm.push((s%1000)/1000)}})();
function vn(x,y,p){var xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);xi%=p;yi%=p;var xj=xi+1===p?0:xi+1,yj=yi+1===p?0:yi+1;
  var a=perm[(xi*57+yi*131+xi*yi*7)&511],b=perm[(xj*57+yi*131+xj*yi*7)&511],c=perm[(xi*57+yj*131+xi*yj*7)&511],d=perm[(xj*57+yj*131+xj*yj*7)&511];return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy}
function fbm(u,v,p,o){var s=0,a=.5,t=0;for(var i=0;i<(o||4);i++){s+=a*vn(u*p,v*p,p);t+=a;a*=.5;p*=2}return s/t}
/* f(u,v) gives [r,g,b,height] with values 0 to 1. The surface starts in one plain colour and is painted a few rows at a time, so the page never freezes; K.painted resolves when all are done */
var jobs=[],allDone;K.painted=new Promise(function(r){allDone=r});
function work(){if(K.dead)return;var t=performance.now();while(jobs.length&&performance.now()-t<12)if(jobs[0]())jobs.shift();if(jobs.length)setTimeout(work,0);else allDone()}
setTimeout(work,0);
function make(size,metres,f,bump){
  function surface(flat,srgb){var c=document.createElement('canvas');c.width=c.height=size;var g=c.getContext('2d');g.fillStyle='rgb('+flat+')';g.fillRect(0,0,size,size);
    var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1/metres,1/metres);t.anisotropy=maxAniso;if(srgb)t.colorSpace=T.SRGBColorSpace;return {t:t,g:g,im:g.createImageData(size,size)}}
  function show(s){s.g.putImageData(s.im,0,0);s.im=null;s.t.needsUpdate=true}
  var a=surface(f(.31,.37).slice(0,3).map(function(x){return Math.round(x*255)}),true),n=bump?surface([128,128,255]):null,H=new Float32Array(size*size),i=0,y=0,k=0,l=0;
  jobs.push(function(){
    var x,d;
    if(y<size){d=a.im.data;for(x=0;x<size;x++,i++){var q=f(x/size,y/size);d[i*4]=q[0]*255;d[i*4+1]=q[1]*255;d[i*4+2]=q[2]*255;d[i*4+3]=255;H[i]=q[3]}if(++y===size)show(a);return y===size&&!n}
    d=n.im.data;for(x=0;x<size;x++,k++){var dx=(H[l*size+(x+1)%size]-H[l*size+(x+size-1)%size])*bump,dy=(H[((l+1)%size)*size+x]-H[((l+size-1)%size)*size+x])*bump,r=Math.sqrt(dx*dx+dy*dy+1);
      d[k*4]=(-dx/r*.5+.5)*255;d[k*4+1]=(dy/r*.5+.5)*255;d[k*4+2]=(1/r*.5+.5)*255;d[k*4+3]=255}
    if(++l===size)show(n);return l===size});
  var out={map:a.t};if(n)out.normalMap=n.t;return out}
function mix(a,b,k){return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]}
function rgb(h){var c=new T.Color(h).convertLinearToSRGB();return [c.r,c.g,c.b]}
function woodTex(light,dark,planks,metres){var A=rgb(light),B=rgb(dark);return make(512,metres,function(u,v){
  var pu=planks?Math.floor(u*planks):0,fu=u*(planks||1)%1,off=perm[pu*13%512],jv=planks?(v+off)%1:v,seam=planks&&(fu<.012||fu>.988||jv<.0022);
  var g=fbm(u*1.0+off,v*.06+off,64,3),ring=.5+.5*Math.sin((u*(planks?26:14)+fbm(u,v*.5,4,3)*5+off*9)*6.28),tone=planks?perm[(pu*29+Math.floor(v+off)*7)%512]*.45:0;
  var k=Math.min(1,Math.max(0,.25*ring+.55*g+tone-.12)),c=mix(A,B,k);if(seam)c=mix(c,[.12,.08,.05],.75);return [c[0],c[1],c[2],seam?0:.7+g*.12]},planks?5:.7)}
/* one simple kind of material for everything. The rich kind (reflections, bumps) needs many large shaders, and some laptops take a minute or more to prepare those */
K.mat=function(o){o=Object.assign({},o);var m=o.metalness||0;delete o.roughness;delete o.metalness;delete o.normalMap;delete o.envMapIntensity;var x=new T.MeshLambertMaterial(o);if(m>.5)x.color.multiplyScalar(.82);return x};
function std(o){return K.mat(Object.assign({vertexColors:true,roughness:.8,metalness:0},o))}
function def(name,o,metre){var m=std(o);m.name=name;m.userData.metre=metre!==false;mats[name]=m;return m}

def('oak',Object.assign({roughness:.5},woodTex('#CDA673','#93683C',8,1.6)));
def('walnut',Object.assign({roughness:.42},woodTex('#7D5538','#553722',0,1.1)));
def('ash',Object.assign({roughness:.5},woodTex('#D9BC90','#B28B5C',0,1.1)));
def('wall',Object.assign({roughness:.93},make(256,1.2,function(u,v){var n=fbm(u,v,24,4),c=.97+n*.03;return [c,c,c,n]})));
def('carpet',Object.assign({roughness:1},make(256,.5,function(u,v){var n=vn(u*96,v*96,96),m=fbm(u,v,8,3),c=.70+n*.24+m*.06;return [c,c,c,n]},2.4)));
def('fabric',Object.assign({roughness:.95},make(128,.1,function(u,v){var a=.5+.5*Math.sin(u*6.283*16),b=.5+.5*Math.sin(v*6.283*16),n=Math.max(a,b*.9);return [.72+n*.28,.72+n*.28,.72+n*.28,n]},1.6)));
def('tile',Object.assign({roughness:.24},make(512,2,function(u,v){var gx=u*2%1,gy=v*2%1,s=gx<.005||gx>.995||gy<.005||gy>.995,n=fbm(u,v,5,5),ve=Math.pow(1-Math.abs(fbm(u+.3,v,4,5)-.5)*2,18),c=.74+n*.12-ve*.1;return s?[.5,.49,.47,0]:[c,c*.985,c*.955,.8]},1.2)));
def('stone',Object.assign({roughness:.3},make(256,1.4,function(u,v){var ve=Math.pow(1-Math.abs(fbm(u,v,3,5)-.5)*2,14),n=fbm(u,v,12,3),c=.93+n*.05-ve*.3;return [c,c,c*1.01,1]})));
def('concrete',Object.assign({roughness:.9},make(256,2.4,function(u,v){var n=fbm(u,v,14,4),c=.84+n*.12;return [c,c,c*.985,n]},.5)));
def('paving',Object.assign({roughness:.88},make(512,2.4,function(u,v){var r=Math.floor(v*6),gx=(u*4+(r%2)*.5)%1,gy=v*6%1,s=gx<.02||gx>.98||gy<.03||gy>.97,n=fbm(u,v,24,3),t=perm[(Math.floor(u*4+(r%2)*.5)%4*17+r*31)%512]*.12,c=.5+n*.18+t;return s?[.3,.35,.33,0]:[c,c*.98,c*.94,.7+n*.2]},2.5)));
def('grass',Object.assign({roughness:1},make(512,3.5,function(u,v){var n=vn(u*180,v*180,180),m=fbm(u,v,6,4),k=n*.55+m*.6,c=mix([.20,.26,.13],[.42,.48,.26],Math.min(1,k));return [c[0],c[1],c[2],n]},3)));
def('metal',{roughness:.38,metalness:.85},false);def('dark',{roughness:.5,metalness:.25},false);
def('plastic',{roughness:.46},false);def('gloss',{roughness:.13,metalness:.05},false);def('leather',Object.assign({roughness:.48},make(256,.35,function(u,v){var n=fbm(u,v,34,2);return [.9+n*.1,.9+n*.1,.9+n*.1,n]},.6)));
def('card',Object.assign({roughness:.92},make(128,.8,function(u,v){var n=fbm(u,v,30,2),l=.5+.5*Math.sin(v*6.283*60);var c=.86+n*.1+l*.04;return [c,c,c,1]})));
def('matte',{roughness:.95},false);
mats.glow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
mats.lamp=new T.MeshBasicMaterial({color:'#FFF4DE',toneMapped:false}); /* ceiling lights: brightness set by the scene */
mats.glass=K.mat({color:'#DCEBEE',roughness:.05,metalness:.1,transparent:true,opacity:.16,depthWrite:false,envMapIntensity:1.6});

/* ---- batcher ---- */
var tmpC=new T.Color(),UP=new T.Vector3(0,1,0);
K.Batch=function(){this.l={};this.st=[new T.Matrix4()];this.seed=1};
K.Batch.prototype={
  at:function(x,y,z,ry,fn){var m=new T.Matrix4().makeRotationY(ry||0);m.setPosition(x,y,z);this.st.push(this.st[this.st.length-1].clone().multiply(m));fn(this);this.st.pop()},
  put:function(mat,geo,x,y,z,col,rx,ry,rz){
    var g=geo,n=g.attributes.position.count,i,p=g.attributes.position,nr=g.attributes.normal;
    for(var k in g.attributes)if(!/^(position|normal|uv)$/.test(k))g.deleteAttribute(k);g.morphAttributes={};if(!g.index){var ix=new (n>65535?Uint32Array:Uint16Array)(n);for(i=0;i<n;i++)ix[i]=i;g.setIndex(new T.BufferAttribute(ix,1))}
    if(mats[mat]&&mats[mat].userData.metre){var u=new Float32Array(n*2),o=(this.seed=(this.seed*73+11)%97)/9;for(i=0;i<n;i++){var ax=Math.abs(nr.getX(i)),ay=Math.abs(nr.getY(i)),az=Math.abs(nr.getZ(i)),X=p.getX(i),Y=p.getY(i),Z=p.getZ(i);
      if(ay>=ax&&ay>=az){u[i*2]=X+o;u[i*2+1]=Z+o}else if(ax>=az){u[i*2]=Y+o;u[i*2+1]=Z+o}else{u[i*2]=Y+o;u[i*2+1]=X+o}}g.setAttribute('uv',new T.BufferAttribute(u,2))}
    else if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2));
    var c=new Float32Array(n*3);tmpC.set(col||'#ffffff');for(i=0;i<n;i++){c[i*3]=tmpC.r;c[i*3+1]=tmpC.g;c[i*3+2]=tmpC.b}g.setAttribute('color',new T.BufferAttribute(c,3));
    var m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx||0,ry||0,rz||0));m.setPosition(x,y,z);g.applyMatrix4(m.premultiply(this.st[this.st.length-1]));
    (this.l[mat]=this.l[mat]||[]).push(g);return this},
  box:function(mat,x,y,z,w,h,d,col,o){o=o||{};var r=o.r||0,g=r?new T.RoundedBoxGeometry(w,h,d,Math.min(2,o.s||(r<.02?1:2)),Math.min(r,w/2,h/2,d/2)):new T.BoxGeometry(w,h,d);return this.put(mat,g,x,y+h/2,z,col,o.rx,o.ry,o.rz)},
  cyl:function(mat,x,y,z,r1,r2,h,col,o){o=o||{};return this.put(mat,new T.CylinderGeometry(r1,r2,h,o.n||20),x,y+h/2,z,col,o.rx,o.ry,o.rz)},
  ball:function(mat,x,y,z,r,col){return this.put(mat,new T.SphereGeometry(r,18,12),x,y,z,col)},
  flush:function(parent){var out=[];for(var k in this.l){var g=T.mergeGeometries(this.l[k],false);this.l[k].forEach(function(x){x.dispose()});var m=new T.Mesh(g,mats[k]);m.name=k;m.castShadow=k!=='glass'&&k!=='glow'&&k!=='lamp'&&k!=='grass';m.receiveShadow=k!=='glow'&&k!=='lamp'&&k!=='glass';if(k==='glass')m.renderOrder=3;if(/^(grass|paving|road)$/.test(k))m.renderOrder=1; /* the garden is mostly hidden behind the building: draw it after */parent.add(m);out.push(m)}this.l={};return out}
};

/* ---- furniture ---- */
var BEIGE='#D8CFB6',BEIGE2='#C3B99D';
var seat=null;
K.chair=function(boss){if(!boss&&seat)return seat.clone();var b=new K.Batch(),g=new T.Group(),m=boss?'leather':'fabric',c=boss?'#2A2320':'#39434A',w=boss?.56:.5,h=boss?.78:.56;
  for(var i=0;i<5;i++){var a=i*1.2566+.3;b.put('metal',new T.BoxGeometry(.3,.035,.05),Math.cos(a)*.16,.085,Math.sin(a)*.16,boss?'#D8D8D8':'#3A3F43',0,-a,0);b.ball('dark',Math.cos(a)*.3,.035,Math.sin(a)*.3,.035,'#16181A')}
  b.cyl('metal',0,.08,0,.028,.035,.32,'#9BA1A5');b.box('dark',0,.37,0,.24,.05,.26,'#1D2124');
  b.box(m,0,.41,0,w,.1,.5,c,{r:.045,s:3});b.box(m,0,.53,-.25,w*.94,h,.09,c,{r:.045,s:3,rx:-.1});
  if(boss){b.box(m,0,1.12,-.3,.36,.17,.09,c,{r:.045,s:3,rx:-.1});[.62,.8,.98].forEach(function(y,k){b.box('dark',0,y,-.2-k*.018,w*.8,.006,.02,'#15110F')})}
  [-1,1].forEach(function(s){b.box('dark',s*(w/2+.035),.43,-.03,.03,.22,.05,'#22272A');b.box(boss?m:'dark',s*(w/2+.035),.64,0,.065,.035,.27,boss?c:'#22272A',{r:.016})});
  b.flush(g);if(!boss)seat=g.clone();return g};
K.desk=function(b,w,d,top,o){o=o||{};var t=top||'ash';b.box(t,0,.705,0,w,.035,d,o.c||'#ffffff',{r:.008});
  [-1,1].forEach(function(s){if(o.ped===s){b.box('plastic',s*(w/2-.24),.04,-.02,.42,.655,d-.12,'#E4E2DC',{r:.01});[.07,.28,.49].forEach(function(y){b.box('plastic',s*(w/2-.24),y,d/2-.075,.4,.195,.012,'#F1EFEA',{r:.004});b.box('metal',s*(w/2-.24),y+.15,d/2-.06,.13,.012,.012,'#B9BEC1')})}
    else{[-1,1].forEach(function(e){b.box('dark',s*(w/2-.05),0,e*(d/2-.06),.045,.705,.045,'#24282B')});b.box('dark',s*(w/2-.05),.02,0,.045,.03,d-.12,'#24282B')}});
  b.box('dark',0,.665,0,w-.1,.04,.04,'#24282B')};
/* the old computer: beige case, tube monitor, real keys. Screen faces +z */
K.crt=function(b){
  b.box('plastic',0,.74,-.02,.46,.125,.42,BEIGE,{r:.012});b.box('dark',.1,.785,.192,.16,.012,.006,'#3A362C');b.box('dark',.1,.82,.192,.16,.012,.006,'#3A362C');b.box('plastic',-.13,.775,.192,.1,.05,.004,BEIGE2);b.box('glow',.2,.765,.193,.012,.012,.004,'#B9F12F');
  for(var i=0;i<6;i++)b.box('dark',-.2+i*.012,.76,.192,.004,.08,.003,'#8A826C');
  b.cyl('plastic',0,.865,-.04,.13,.15,.03,BEIGE2);
  b.box('plastic',0,.89,.05,.46,.41,.16,BEIGE,{r:.022,s:3});b.put('plastic',new T.CylinderGeometry(.19,.31,.27,4,1,false,.7854),0,1.095,-.16,BEIGE2,-1.5708,0,0);
  b.box('dark',0,.945,.126,.385,.305,.012,'#4A4538',{r:.012});b.box('plastic',.16,.905,.131,.05,.018,.006,BEIGE2);b.cyl('dark',.1,.905,.135,.009,.009,.012,'#6B654F',{rx:1.5708,n:12});
  /* keyboard and mouse */
  b.box('plastic',-.02,.74,.36,.46,.022,.17,BEIGE,{r:.008,rx:.06});for(var r=0;r<5;r++)for(var k=0;k<(r===4?6:14);k++)b.box('plastic',r===4?-.2+k*.072:-.22+k*.0305,.761-(r*.0018),.3+r*.029,r===4?(k===2?.13:.04):.026,.011,.024,(k===0||k>12||r===4&&k!==2)?BEIGE2:'#F1ECDD');
  b.box('plastic',.31,.74,.36,.06,.03,.1,BEIGE,{r:.014,s:3});b.box('matte',.31,.74,.36,.2,.004,.23,'#33404A')};
K.SCREEN=[.345,.262,1.098,.134]; /* width, height, y, z of the lit glass */
/* the modern desk of the private office: a wide curved screen, a laptop, and a plant with upright leaves. All of it joins the batch, so it costs no extra draw call */
K.curve=function(w,h,r){var a=w/r,g=new T.CylinderGeometry(r,r,h,28,1,true,Math.PI-a/2,a);g.translate(0,0,r);var i=g.index.array;for(var k=0;k<i.length;k+=3){var t=i[k];i[k]=i[k+1];i[k+1]=t}var n=g.attributes.normal.array;for(k=0;k<n.length;k++)n[k]=-n[k];var u=g.attributes.uv.array;for(k=0;k<u.length;k+=2)u[k]=1-u[k];return g};
K.wide=function(b,x,y,z){b.box('dark',x,y,z,.34,.014,.24,'#1B1E21',{r:.006});b.box('dark',x,y,z-.05,.05,.24,.035,'#1B1E21');b.put('dark',new T.CylinderGeometry(1.52,1.52,.5,28,1,true,Math.PI-.4,.8),x,y+.42,z+1.46,'#15181A');
  b.put('dark',K.curve(1.19,.5,1.5),x,y+.42,z-.032,'#0C0E10')};
K.laptop=function(b,x,y,z,ry){b.at(x,y,z,ry,function(){b.box('metal',0,0,0,.32,.014,.22,'#C9CDD0',{r:.005});b.box('dark',0,.0142,-.02,.28,.001,.11,'#1C1F22');b.put('metal',new T.BoxGeometry(.32,.21,.008),0,.112,-.135,'#C9CDD0',-.22);b.put('glow',new T.BoxGeometry(.3,.19,.002),0,.112,-.13,'#17425E',-.22);b.put('glow',new T.BoxGeometry(.12,.02,.002),-.07,.15,-.1375,'#B9F12F',-.22);b.put('glow',new T.BoxGeometry(.22,.012,.002),-.02,.11,-.1285,'#5FA9C9',-.22);b.put('glow',new T.BoxGeometry(.17,.012,.002),-.045,.085,-.123,'#5FA9C9',-.22)})};
K.snake=function(b,x,z,s,c){b.cyl('matte',x,0,z,.17*s,.13*s,.3*s,c||'#EDE8DD',{n:24});b.cyl('matte',x,.27*s,z,.155*s,.155*s,.01,'#3A2C20');for(var i=0;i<15;i++){var a=i*2.4,r=.02+.09*(i%5)/5,l=(.55+.42*((i*7)%10)/10)*s,g=new T.CylinderGeometry(0,.045*s,l,5);g.scale(1,1,.28);g.translate(0,l/2,0);b.put('matte',g,x+Math.cos(a)*r*s,.27*s,z+Math.sin(a)*r*s,['#3F6B3C','#55803F','#2F5636'][i%3],Math.sin(a)*.2*(.4+r*6),a,-Math.cos(a)*.2*(.4+r*6))}};
K.paper=function(b,x,y,z,ry,n){for(var i=0;i<(n||3);i++)b.box('matte',x+(i%2)*.008,y+i*.0025,z,.21,.002,.297,i%2?'#F4F2EC':'#FBFAF6',{ry:ry+(i*.37%.12)})};
K.mug=function(b,x,y,z,c){b.cyl('gloss',x,y,z,.04,.036,.095,c);b.cyl('matte',x,y+.088,z,.034,.034,.008,'#3B2414');b.put('gloss',new T.TorusGeometry(.026,.007,6,14),x+.046,y+.048,z,c)};
K.lamp=function(b,x,y,z){b.cyl('metal',x,y,z,.08,.085,.018,'#B08A4A');b.cyl('metal',x,y,z,.008,.008,.34,'#B08A4A');b.cyl('gloss',x,y+.32,z,.07,.13,.12,'#1F5B45');b.cyl('glow',x,y+.315,z,.1,.115,.01,'#FFE7B8')};
K.frame=function(b,x,y,z,w,h,c,d){b.box('dark',x,y-h/2,z,w,h,.03,c||'#1F2326',{r:.004});b.box('matte',x,y-h/2+.03,z+.012,w-.06,h-.06,.01,d||'#F7F5EF')};
K.ac=function(b){b.box('plastic',0,0,.105,.92,.29,.2,'#F6F7F7',{r:.045,s:4});b.box('dark',0,.028,.196,.8,.05,.02,'#2A2F33');b.box('plastic',0,.275,.1,.84,.02,.13,'#E3E6E7');b.box('matte',-.38,.12,.2065,.07,.02,.002,'#8FA3AC')};
K.cabinet=function(b,c){b.box('plastic',0,0,0,.5,1.32,.6,c,{r:.012});[.04,.36,.68,1].forEach(function(y){b.box('plastic',0,y,.302,.46,.295,.014,c,{r:.005});b.box('metal',0,y+.2,.318,.14,.018,.02,'#C5CACD');b.box('matte',0,y+.235,.311,.09,.035,.003,'#FBFAF6')})};
var BOOK=['#7E2F33','#2C4C6B','#C6A15B','#3F5C48','#DCD4C2','#5B4470','#B4622F','#22303C','#8D8B84'];
K.shelf=function(b,w,h,n,full){b.box('walnut',0,0,-.14,w,h,.02);[-1,1].forEach(function(s){b.box('walnut',s*(w/2-.0125),0,0,.025,h,.3)});
  for(var i=0;i<=n;i++){var y=i*(h-.025)/n;b.box('walnut',0,y,0,w-.05,.025,.29);if(i===n)break;
    var x=-w/2+.05,s=i*37+Math.round(w*11);while(x<w/2-.09){s=(s*31+17)%211;var t=.022+(s%5)*.007,bh=Math.min((h/n)-.07,.2+(s%7)*.014);if(!full&&s%9===0){x+=.16;continue}b.box(s%3?'matte':'leather',x+t/2,y+.026,.02,t,bh,.17+(s%3)*.015,BOOK[s%9],s%11===0?{rz:-.12}:null);x+=t+.002}}};
return K};
