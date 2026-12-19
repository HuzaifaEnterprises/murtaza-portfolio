(function(){
var sheets=[].slice.call(document.querySelectorAll('.sheet')),N=sheets.length;
var spreads=[[1]];for(var i=2;i<=N;i+=2)spreads.push(i+1<=N?[i,i+1]:[i]);
var cur=0,sp=document.getElementById('spread'),st=document.getElementById('stage');
var read=matchMedia('(max-width:820px)').matches;
var prev=document.getElementById('prev'),next=document.getElementById('next'),vb=document.getElementById('vb'),vr=document.getElementById('vr'),status=document.getElementById('status');
function setMode(r){read=r;document.body.classList.toggle('read',r);vb.setAttribute('aria-pressed',!r);vr.setAttribute('aria-pressed',r);if(!r)show(cur,true);else{sheets.forEach(function(s){s.classList.add('on')});sp.style.transform=''}}
function fit(){if(read)return;var w=sp.offsetWidth||816,k=Math.min((innerWidth-30)/w,(innerHeight-60-34)/1056,1.4);sp.style.transform='translate(-50%,-50%) scale('+k+')';sp.style.marginTop='30px'}
function show(i,instant){cur=Math.max(0,Math.min(spreads.length-1,i));var go=function(){sheets.forEach(function(s){s.classList.remove('on')});spreads[cur].forEach(function(n){sheets[n-1].classList.add('on')});status.textContent=spreads[cur].join(' – ')+' / '+N;prev.disabled=cur==0;next.disabled=cur==spreads.length-1;fit();sp.classList.remove('out')};
 if(instant||read)go();else{sp.classList.add('out');setTimeout(go,160)}}
prev.onclick=function(){show(cur-1)};next.onclick=function(){show(cur+1)};
vb.onclick=function(){setMode(false)};vr.onclick=function(){setMode(true)};
document.addEventListener('keydown',function(e){if(e.target.isContentEditable)return;if(e.key=='ArrowRight'||e.key=='PageDown')show(cur+1);if(e.key=='ArrowLeft'||e.key=='PageUp')show(cur-1)});
var tx=null;st.addEventListener('touchstart',function(e){tx=e.touches[0].clientX},{passive:true});
st.addEventListener('touchend',function(e){if(read||tx===null)return;var d=e.changedTouches[0].clientX-tx;if(Math.abs(d)>50)show(cur+(d<0?1:-1));tx=null},{passive:true});
addEventListener('resize',fit);
var bw=document.getElementById('bw');bw.onclick=function(){var on=document.body.classList.toggle('bw');bw.setAttribute('aria-pressed',on)};
document.getElementById('pdf').onclick=function(){sheets.forEach(function(s){s.classList.add('on')});window.print()};
addEventListener('afterprint',function(){if(!read)show(cur,true)});
/* answers: saved in this browser */
var slug=document.body.dataset.slug||'workbook';
document.querySelectorAll('.fill').forEach(function(f){var k=slug+':'+f.dataset.k;try{var v=localStorage.getItem(k);if(v)f.textContent=v}catch(e){}f.addEventListener('input',function(){try{localStorage.setItem(k,f.innerText)}catch(e){}})});
var h=parseInt((location.hash||'').slice(1));if(/read/.test(location.hash))read=true;
setMode(read);
if(!read&&h)for(var j=0;j<spreads.length;j++)if(spreads[j].indexOf(h)>-1){show(j,true);break}
})();
