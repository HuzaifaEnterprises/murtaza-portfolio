/* The office without 3D. Some browsers give no 3D graphics (graphics acceleration off, a driver that crashed, too little memory).
   This shows the same rooms as pictures, with the live screens and the computer on them, and offers the same functions as scene.js, so brain.js does not need to know.
   It looks for 3D again by itself and calls opt.again() when the browser can do it.
   Pictures and the places of the screens: assets/still/ (made from the real 3D rooms by assets/still/make.cjs, screens empty). */
window.BrainStill=function(stage,rooms,opt){
var SPOTS=null,pic=null,all=null,cur=null,badge={},late={},dead=false,timers=[],paused=false,V='?v=1';
stage.classList.add('still');
function make(tag,cls,html){var e=document.createElement(tag);e.className=cls;if(html)e.innerHTML=html;return e}
function byId(id){return rooms.filter(function(r){return r.id===id})[0]}
function shape(){var a=stage.clientWidth/Math.max(1,stage.clientHeight);return a<1?'tall':a<1.75?'mid':'wide'}
function src(id,s){return '/brain/assets/still/'+id+'-'+s+'.webp'+V}

var say=make('div','st-say','<details><summary>Showing pictures. Your browser did not start the 3D.</summary><p>To get the 3D back: close every window of the browser and open it again. If that does not help, open its Settings, then System, and turn on graphics acceleration.</p></details><button type="button">Try 3D again</button>');
say.querySelector('button').onclick=function(){opt.again()};stage.appendChild(say);

/* can this browser do 3D now? Asked a few times after the start and when you come back to the page */
function works(){if(!window.THREE||!window.BrainScene)return false;try{var g=document.createElement('canvas').getContext('webgl2'),ok=!!g&&!g.isContextLost(),x=g&&g.getExtension('WEBGL_lose_context');if(x)x.loseContext();return ok}catch(e){return false}}
function check(){if(!dead&&!paused&&!document.hidden&&works()){say.querySelector('summary').textContent='3D is back.';opt.again()}}
if(window.BrainScene)timers=[2e3,6e3,15e3].map(function(t){return setTimeout(check,t)});
function vis(){if(!document.hidden&&window.BrainScene)timers.push(setTimeout(check,600))}document.addEventListener('visibilitychange',vis);

/* bend a flat screen onto its four corners in the picture */
function bend(w,h,q){
  var a=q[0],b=q[1],c=q[2],d=q[3],dx1=b[0]-c[0],dx2=d[0]-c[0],sx=a[0]-b[0]+c[0]-d[0],dy1=b[1]-c[1],dy2=d[1]-c[1],sy=a[1]-b[1]+c[1]-d[1],n=dx1*dy2-dx2*dy1,g=(sx*dy2-dx2*sy)/n,k=(dx1*sy-sx*dy1)/n;
  return 'matrix3d('+[(b[0]-a[0]+g*b[0])/w,(b[1]-a[1]+g*b[1])/w,0,g/w,(d[0]-a[0]+k*d[0])/h,(d[1]-a[1]+k*d[1])/h,0,k/h,0,0,1,0,a[0],a[1],0,1].join(',')+')'}
var SHARP={today:[880,550],planner:[880,550],clients:[880,550],board:[1240,562],playbook:[760,588],computer:[1024,415]};
function paint(){
  if(!cur||!SPOTS)return;var s=shape(),r=byId(cur),W=stage.clientWidth,H=stage.clientHeight,m=SPOTS[cur]&&SPOTS[cur][s];if(!m||!W||!H)return;
  if(pic)pic.remove();pic=make('div','st-pic');
  /* fill the stage, but never cut off a screen */
  var A=SPOTS.size[s][0]/SPOTS.size[s][1],far=Math.max.apply(0,[].concat.apply([],m.map(function(q){return q.q.map(function(p){return Math.abs(p[0]-.5)})}))),w=Math.max(W,Math.min(H*A,W/2/Math.min(.5,far+.005))),h=w/A;pic.style.width=w+'px';pic.style.height=h+'px';
  var im=new Image();im.alt=r.name;im.src=src(cur,s);pic.appendChild(im);var d=opt.data(cur);
  m.forEach(function(q){
    var z=SHARP[q.k],b=make('button','','<canvas width="'+z[0]+'" height="'+z[1]+'"></canvas>');b.type='button';b.setAttribute('aria-label',q.k==='computer'?opt.computer:'Open '+q.k);b.style.width=z[0]+'px';b.style.height=z[1]+'px';
    b.style.transform=bend(z[0],z[1],q.q.map(function(p){return [p[0]*w,p[1]*h]}));opt.draw[q.k](b.firstChild.getContext('2d'),z[0],z[1],d,r);b.onclick=function(){opt.onHot(q.k)};pic.appendChild(b)});
  stage.insertBefore(pic,stage.firstChild);stage.style.setProperty('--c',r.color)}
function list(){
  if(all)all.remove();if(cur){all=null;return}all=make('div','st-all');
  rooms.forEach(function(r){var b=make('button','','<img alt="" loading="lazy" src="'+src(r.id,'mid')+'"><span></span>'+(badge[r.id]?'<b class="'+(late[r.id]?'late':'')+'">'+badge[r.id]+'</b>':''));b.type='button';b.querySelector('span').textContent=r.name;b.onclick=function(){opt.onPick(r.id)};all.appendChild(b)});
  stage.insertBefore(all,stage.firstChild)}
function enter(id,cb){cur=id;list();paint();if(cb)cb()}
fetch('/brain/assets/still/spots.json'+V).then(function(r){return r.json()}).then(function(j){SPOTS=j;if(!dead)paint()}).catch(function(){if(!dead&&cur){cur=null;list()}});
var ro=new ResizeObserver(function(){paint()});ro.observe(stage);
return {still:true,start:function(){},stop:function(){},enter:enter,
  leave:function(){cur=null;if(pic)pic.remove();pic=null;list()},
  look:function(k,cb){cb()},back:function(cb){paused=false;if(cb)cb()},pause:function(){paused=true},resume:function(){paused=false},
  isBusy:function(){return false},inside:function(){return cur},repaint:paint,setPhase:function(){},
  setBadges:function(b,l){badge=b;late=l;list()},info:function(){return {mode:cur?'room':'overview',still:true}},
  destroy:function(){dead=true;timers.forEach(clearTimeout);ro.disconnect();document.removeEventListener('visibilitychange',vis);stage.classList.remove('still')}};
};
