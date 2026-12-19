(function(){
var sheets=[].slice.call(document.querySelectorAll('.sheet')),N=sheets.length;
/* three views: book (two pages side by side, scaled), pages (one real page at a time, text reflowed: phones), scroll (one long column) */
var two=[[1]];for(var i=2;i<=N;i+=2)two.push(i+1<=N?[i,i+1]:[i]);
var one=sheets.map(function(s,i){return[i+1]});
var spreads=two,cur=0,sp=document.getElementById('spread'),st=document.getElementById('stage');
var narrow=matchMedia('(max-width:820px)'),read=false,paged=false,view='book';
var prev=document.getElementById('prev'),next=document.getElementById('next'),vb=document.getElementById('vb'),vr=document.getElementById('vr'),status=document.getElementById('status');
var slugKey=(document.body.dataset.slug||'workbook')+':ui:view';
function scrolling(){return read&&!paged}
function setView(v,quiet){var first=(spreads[cur]||[1])[0],was=view;
 view=v;read=v!=='book';paged=v==='pages';spreads=v==='book'?two:one;
 for(var j=0;j<spreads.length;j++)if(spreads[j].indexOf(first)>-1){cur=j;break}
 var b=document.body;b.classList.toggle('read',read);b.classList.toggle('paged',paged);
 vb.setAttribute('aria-pressed',v!=='scroll');vr.setAttribute('aria-pressed',v==='scroll');
 [].forEach.call(document.querySelectorAll('[data-view]'),function(x){x.setAttribute('aria-pressed',x.dataset.view===v)});
 try{localStorage.setItem(slugKey,JSON.stringify({v:v,narrow:narrow.matches}))}catch(e){}
 if(scrolling()){sheets.forEach(function(s){s.classList.add('on')});sp.style.transform='';if(was!=='scroll')requestAnimationFrame(function(){sheets[first-1].scrollIntoView({block:'start'})})}
 else{show(cur,true);if(paged)window.scrollTo(0,0)}
 document.dispatchEvent(new CustomEvent('wb:mode',{detail:{read:scrolling(),paged:paged,view:v}}))}
function setMode(r){setView(r?'scroll':(narrow.matches?'pages':'book'))}
var pane=document.getElementById('pane')||st,sizer=document.getElementById('sizer'),zoom=1;
function fit(){if(read)return;var w=sp.offsetWidth||816,cw=pane.clientWidth,ch=pane.clientHeight,k=Math.min((cw-36)/w,(ch-28)/1056,1.4)*zoom,W=w*k,H=1056*k,big=zoom>1&&(W>cw-8||H>ch-8);st.classList.toggle('zoomed',big);
 if(!big){sp.style.left='50%';sp.style.top='50%';sp.style.transformOrigin='center center';sp.style.transform='translate(-50%,-50%) scale('+k+')';if(sizer)sizer.style.width=sizer.style.height='0'}
 else{var L=Math.max(18,(cw-W)/2),T=Math.max(14,(ch-H)/2);sp.style.transformOrigin='0 0';sp.style.left=L+'px';sp.style.top=T+'px';sp.style.transform='scale('+k+')';if(sizer){sizer.style.width=(W+2*L)+'px';sizer.style.height=(H+2*T)+'px'}}}
function setZoom(z){var cx=(pane.scrollLeft+pane.clientWidth/2)/(pane.scrollWidth||1),cy=(pane.scrollTop+pane.clientHeight/2)/(pane.scrollHeight||1);zoom=Math.max(.5,Math.min(3,z));fit();pane.scrollLeft=cx*pane.scrollWidth-pane.clientWidth/2;pane.scrollTop=cy*pane.scrollHeight-pane.clientHeight/2}
var still=matchMedia('(prefers-reduced-motion: reduce)');
function show(i,instant,dir){var to=Math.max(0,Math.min(spreads.length-1,i));if(dir===undefined)dir=to>cur?'next':to<cur?'prev':'jump';if(Math.abs(to-cur)>1&&dir!=='jump'&&!instant&&arguments.length<3)dir='jump';cur=to;
 var anim=!instant&&!scrolling()&&!still.matches;
 var go=function(){sheets.forEach(function(s){s.classList.remove('on','out-next','out-prev','out-jump')});spreads[cur].forEach(function(n){var s=sheets[n-1];s.classList.add('on');if(anim){s.classList.add('in-'+dir);setTimeout(function(){s.classList.remove('in-'+dir)},420)}});
  status.textContent=paged?'page '+spreads[cur][0]+' of '+N:spreads[cur].join(' – ')+' / '+N;
  if(!instant){pane.scrollTop=0;pane.scrollLeft=0;if(paged)window.scrollTo(0,0)}prev.disabled=cur==0;next.disabled=cur==spreads.length-1;fit();
  document.dispatchEvent(new CustomEvent('wb:show',{detail:{pages:spreads[cur].slice(),read:scrolling()}}))};
 if(scrolling()){go();return}
 if(!anim)go();else{sheets.forEach(function(s){if(s.classList.contains('on'))s.classList.add('out-'+dir)});setTimeout(go,150)}}
/* small API for the reader tools (contents, search, bookmarks) */
window.WB={N:N,sheets:sheets,isRead:scrolling,isPaged:function(){return paged},view:function(){return view},pages:function(){return spreads[cur].slice()},
 go:function(n,dir){n=Math.max(1,Math.min(N,n|0));if(scrolling()){var s=sheets[n-1];while(s&&getComputedStyle(s).display=='none'&&n>1)s=sheets[--n-1];if(s)s.scrollIntoView({behavior:still.matches?'auto':'smooth',block:'start'});document.dispatchEvent(new CustomEvent('wb:show',{detail:{pages:[n],read:true}}));return}
  for(var j=0;j<spreads.length;j++)if(spreads[j].indexOf(n)>-1){if(j!==cur)show(j,false,dir||'jump');return}},
 step:function(d){if(scrolling()){window.scrollBy({top:d*innerHeight*.85,behavior:still.matches?'auto':'smooth'});return}show(cur+d)},
 setMode:setMode,setView:setView,fit:fit,setZoom:setZoom,zoom:function(){return zoom},zoomed:function(){return st.classList.contains('zoomed')}};
prev.onclick=function(){show(cur-1)};next.onclick=function(){show(cur+1)};
vb.onclick=function(){setMode(false)};vr.onclick=function(){setMode(true)};
document.addEventListener('keydown',function(e){if(e.target.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.altKey||e.ctrlKey||e.metaKey||scrolling())return;if(e.key=='ArrowRight'||e.key=='PageDown')show(cur+1);if(e.key=='ArrowLeft'||e.key=='PageUp')show(cur-1)});
/* swipe to turn pages (book and pages views) */
var tx=null,ty=0;st.addEventListener('touchstart',function(e){if(e.touches.length>1){tx=null;return}tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
st.addEventListener('touchend',function(e){if(scrolling()||tx===null||st.classList.contains('zoomed'))return;var t=e.target,dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;tx=null;
 if(t.isContentEditable&&document.activeElement===t&&getSelection&&String(getSelection()).length)return;
 if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6)show(cur+(dx<0?1:-1))},{passive:true});
addEventListener('resize',fit);document.addEventListener('wb:layout',function(){setTimeout(fit,0);setTimeout(fit,300)});
narrow.addEventListener('change',function(){if(narrow.matches&&view==='book')setView('pages');else if(!narrow.matches&&view==='pages')setView('book')});
var bw=document.getElementById('bw');bw.onclick=function(){var on=document.body.classList.toggle('bw');bw.setAttribute('aria-pressed',on)};
document.getElementById('pdf').onclick=function(){sheets.forEach(function(s){s.classList.add('on')});window.print()};
addEventListener('afterprint',function(){if(!scrolling())show(cur,true)});
/* answers: saved in this browser */
var slug=document.body.dataset.slug||'workbook';
document.querySelectorAll('.fill,.cellfill').forEach(function(f){var k=slug+':'+f.dataset.k;try{var v=localStorage.getItem(k);if(v)f.textContent=v}catch(e){}f.addEventListener('input',function(){try{localStorage.setItem(k,f.innerText)}catch(e){}})});
var h=parseInt((location.hash||'').slice(1)),saved=null;try{saved=JSON.parse(localStorage.getItem(slugKey)||'null')}catch(e){}
var start=narrow.matches?'pages':'book';if(saved&&saved.narrow===narrow.matches&&/^(book|pages|scroll)$/.test(saved.v))start=saved.v;if(/read/.test(location.hash))start='scroll';
setView(start);
if(h&&!scrolling())for(var j=0;j<spreads.length;j++)if(spreads[j].indexOf(h)>-1){show(j,true);break}
})();
