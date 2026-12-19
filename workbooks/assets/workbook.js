(function(){
var sheets=[].slice.call(document.querySelectorAll('.sheet')),N=sheets.length;
var spreads=[[1]];for(var i=2;i<=N;i+=2)spreads.push(i+1<=N?[i,i+1]:[i]);
var cur=0,sp=document.getElementById('spread'),st=document.getElementById('stage');
var read=matchMedia('(max-width:820px)').matches;
var prev=document.getElementById('prev'),next=document.getElementById('next'),vb=document.getElementById('vb'),vr=document.getElementById('vr'),status=document.getElementById('status');
function setMode(r){var was=read;read=r;document.body.classList.toggle('read',r);vb.setAttribute('aria-pressed',!r);vr.setAttribute('aria-pressed',r);if(!r)show(cur,true);else{sheets.forEach(function(s){s.classList.add('on')});sp.style.transform='';if(was===false)sheets[spreads[cur][0]-1].scrollIntoView({block:'start'})}document.dispatchEvent(new CustomEvent('wb:mode',{detail:{read:r}}))}
var pane=document.getElementById('pane')||st,sizer=document.getElementById('sizer'),zoom=1;
function fit(){if(read)return;var w=sp.offsetWidth||816,cw=pane.clientWidth,ch=pane.clientHeight,k=Math.min((cw-36)/w,(ch-28)/1056,1.4)*zoom,W=w*k,H=1056*k,big=zoom>1&&(W>cw-8||H>ch-8);st.classList.toggle('zoomed',big);
 if(!big){sp.style.left='50%';sp.style.top='50%';sp.style.transformOrigin='center center';sp.style.transform='translate(-50%,-50%) scale('+k+')';if(sizer)sizer.style.width=sizer.style.height='0'}
 else{var L=Math.max(18,(cw-W)/2),T=Math.max(14,(ch-H)/2);sp.style.transformOrigin='0 0';sp.style.left=L+'px';sp.style.top=T+'px';sp.style.transform='scale('+k+')';if(sizer){sizer.style.width=(W+2*L)+'px';sizer.style.height=(H+2*T)+'px'}}}
function setZoom(z){var cx=(pane.scrollLeft+pane.clientWidth/2)/(pane.scrollWidth||1),cy=(pane.scrollTop+pane.clientHeight/2)/(pane.scrollHeight||1);zoom=Math.max(.5,Math.min(3,z));fit();pane.scrollLeft=cx*pane.scrollWidth-pane.clientWidth/2;pane.scrollTop=cy*pane.scrollHeight-pane.clientHeight/2}
var still=matchMedia('(prefers-reduced-motion: reduce)');
function show(i,instant,dir){var to=Math.max(0,Math.min(spreads.length-1,i));if(dir===undefined)dir=to>cur?'next':to<cur?'prev':'jump';if(Math.abs(to-cur)>1&&dir!=='jump'&&!instant&&arguments.length<3)dir='jump';cur=to;
 var go=function(){sheets.forEach(function(s){s.classList.remove('on','out-next','out-prev','out-jump')});spreads[cur].forEach(function(n){var s=sheets[n-1];s.classList.add('on');if(!instant&&!read){s.classList.add('in-'+dir);setTimeout(function(){s.classList.remove('in-'+dir)},420)}});status.textContent=spreads[cur].join(' – ')+' / '+N;if(!instant){pane.scrollTop=0;pane.scrollLeft=0}prev.disabled=cur==0;next.disabled=cur==spreads.length-1;fit();
  document.dispatchEvent(new CustomEvent('wb:show',{detail:{pages:spreads[cur].slice(),read:read}}))};
 if(instant||read||still.matches)go();else{sheets.forEach(function(s){if(s.classList.contains('on'))s.classList.add('out-'+dir)});setTimeout(go,150)}}
/* small API for the reader tools (contents, search, bookmarks) */
window.WB={N:N,sheets:sheets,spreads:spreads,isRead:function(){return read},pages:function(){return spreads[cur].slice()},
 go:function(n,dir){n=Math.max(1,Math.min(N,n|0));if(read){var s=sheets[n-1];while(s&&getComputedStyle(s).display=='none'&&n>1)s=sheets[--n-1];if(s)s.scrollIntoView({behavior:still.matches?'auto':'smooth',block:'start'});document.dispatchEvent(new CustomEvent('wb:show',{detail:{pages:[n],read:true}}));return}
  for(var j=0;j<spreads.length;j++)if(spreads[j].indexOf(n)>-1){if(j!==cur)show(j,false,dir||'jump');return}},
 step:function(d){if(read){window.scrollBy({top:d*innerHeight*.85,behavior:still.matches?'auto':'smooth'});return}show(cur+d)},
 setMode:function(r){setMode(r)},fit:fit,setZoom:setZoom,zoom:function(){return zoom},zoomed:function(){return st.classList.contains('zoomed')}};
prev.onclick=function(){show(cur-1)};next.onclick=function(){show(cur+1)};
vb.onclick=function(){setMode(false)};vr.onclick=function(){setMode(true)};
document.addEventListener('keydown',function(e){if(e.target.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.altKey||e.ctrlKey||e.metaKey||read)return;if(e.key=='ArrowRight'||e.key=='PageDown')show(cur+1);if(e.key=='ArrowLeft'||e.key=='PageUp')show(cur-1)});
var tx=null;st.addEventListener('touchstart',function(e){tx=e.touches[0].clientX},{passive:true});
st.addEventListener('touchend',function(e){if(read||tx===null||st.classList.contains('zoomed')||e.changedTouches.length>1)return;var d=e.changedTouches[0].clientX-tx;if(Math.abs(d)>50)show(cur+(d<0?1:-1));tx=null},{passive:true});
addEventListener('resize',fit);document.addEventListener('wb:layout',function(){setTimeout(fit,0);setTimeout(fit,300)});
var bw=document.getElementById('bw');bw.onclick=function(){var on=document.body.classList.toggle('bw');bw.setAttribute('aria-pressed',on)};
document.getElementById('pdf').onclick=function(){sheets.forEach(function(s){s.classList.add('on')});window.print()};
addEventListener('afterprint',function(){if(!read)show(cur,true)});
/* answers: saved in this browser */
var slug=document.body.dataset.slug||'workbook';
document.querySelectorAll('.fill,.cellfill').forEach(function(f){var k=slug+':'+f.dataset.k;try{var v=localStorage.getItem(k);if(v)f.textContent=v}catch(e){}f.addEventListener('input',function(){try{localStorage.setItem(k,f.innerText)}catch(e){}})});
var h=parseInt((location.hash||'').slice(1));if(/read/.test(location.hash))read=true;
setMode(read);
if(!read&&h)for(var j=0;j<spreads.length;j++)if(spreads[j].indexOf(h)>-1){show(j,true);break}
})();
