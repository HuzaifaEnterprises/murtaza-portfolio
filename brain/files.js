/* Files of a room, full screen, one after the other (#files-<room>). Code only: this repository is public.
   The files themselves are in room-files/<room>/ and are locked (AES-GCM). The key is in the table office_room_files, which only the owner's login can read, so without signing in nobody can open them.
   room-files/pack.py makes and replaces them. Kinds: "slides" and "pages" are pictures, "text" is Markdown, "page" is a whole HTML page in a closed frame. */
window.FILES=(function(){
var esc=MM.esc,ctx,sets={},cur=null,run=0,full=false;
function rid(v){return /^files-/.test(v||'')?v.slice(6):''}
function valid(v){var id=rid(v);return !!id&&window.BRAIN_ROOMS.some(function(r){return r.id===id&&r.files})}
function el(q){return cur.el.querySelector(q)}

/* ---- reading locked files ---- */
async function unlock(set,name,fresh){
  var r=await fetch('/brain/room-files/'+set.room+'/'+name+'.bin',fresh?{cache:'no-cache'}:{});if(!r.ok)throw new Error('file '+r.status);
  var b=await r.arrayBuffer();return crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(b,0,12)},set.key,new Uint8Array(b,12))}
async function open(room){
  if(sets[room])return sets[room];
  var r=await ctx.sb().from('office_room_files').select('key').eq('room',room).maybeSingle();if(r.error||!r.data)throw new Error('no key');
  var raw=Uint8Array.from(atob(r.data.key),function(c){return c.charCodeAt(0)});
  var set={room:room,key:await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt'])};
  set.docs=JSON.parse(new TextDecoder().decode(await unlock(set,'index',true))).docs;return sets[room]=set}
async function text(set,name){return new TextDecoder().decode(await unlock(set,name))}
async function blob(set,name,type){return URL.createObjectURL(new Blob([await unlock(set,name)],{type:type}))}

/* ---- where you stopped, on this device ---- */
function place(room,v){var k='office-files:'+room;try{if(v)localStorage.setItem(k,JSON.stringify(v));else return JSON.parse(localStorage.getItem(k))||{}}catch(e){}return {}}

/* ---- the screen ---- */
async function mount(e,v){
  leave();var room=rid(v),me=cur={el:e,room:room,urls:[],d:0,p:0};
  e.className='hubs fv';
  e.innerHTML='<header class="fvt"><button data-close aria-label="Close">✕</button><select aria-label="Choose a file"><option>Opening…</option></select><button data-save hidden>Save file</button></header><div class="fvs" tabindex="0"><p class="fvm">Opening…</p></div><footer class="fvb"><button data-step="-1">← Back</button><span aria-live="polite"></span><button data-step="1">Next →</button></footer>';
  el('select').onchange=function(){doc(+this.value,0)};
  el('.fvs').addEventListener('scroll',function(){if(cur===me)count()},{passive:true});
  me.click=function(x){var b=x.target.closest('[data-step],[data-save],[data-again]'),f=x.target.closest('.fvp');
    if(b){if(b.dataset.step)step(+b.dataset.step);else if('save' in b.dataset)save(b);else mount(e,v)}
    else if(f&&narrow())zoom(f,x)};
  e.addEventListener('click',me.click);
  document.addEventListener('keydown',keys);addEventListener('resize',size);
  try{var set=await open(room);if(cur!==me)return;me.set=set;
    el('select').innerHTML=set.docs.map(function(d,i){return '<option value="'+i+'">'+(i+1)+' of '+set.docs.length+': '+esc(d.title)+'</option>'}).join('');
    var at=place(room),i=set.docs.findIndex(function(d){return d.id===at.id});doc(Math.max(0,i),i<0?0:at.p||0)}
  catch(x){if(cur===me)fail()}}
function fail(){el('.fvs').innerHTML='<p class="fvm">Could not open the files. Check your connection.<br><button data-again>Try again</button></p>'}
function clean(){if(cur.eye)cur.eye.disconnect();cur.eye=null;cur.urls.forEach(URL.revokeObjectURL);cur.urls=[]}
async function doc(i,p){
  clean();var me=cur,my=++run,d=me.set.docs[i],s=el('.fvs');me.d=i;me.p=p;me.kind=d.kind;
  el('select').value=i;el('[data-save]').hidden=!d.file;s.className='fvs '+d.kind;s.scrollTop=0;
  if(d.pages){
    s.innerHTML=d.pages.map(function(q,n){return '<figure class="fvp" data-n="'+n+'"><div><img alt="'+esc(d.title)+', page '+(n+1)+'" width="'+q.w+'" height="'+q.h+'"></div>'+(q.note?'<figcaption>'+esc(q.note)+'</figcaption>':'')+'</figure>'}).join('');
    /* a page is loaded when you come near it */
    me.eye=new IntersectionObserver(function(l){l.forEach(function(x){if(!x.isIntersecting)return;me.eye.unobserve(x.target);picture(me,my,d.pages[+x.target.dataset.n].f,x.target)})},{root:s,rootMargin:'200% 0px'});
    s.querySelectorAll('.fvp').forEach(function(f){me.eye.observe(f)});to(p)}
  else{
    s.innerHTML='<p class="fvm">Opening…</p>';
    try{var t=await text(me.set,d.body);if(cur!==me||my!==run)return;
      if(d.kind==='page'){s.innerHTML='<iframe sandbox="allow-scripts"></iframe>';var f=s.firstChild;f.title=d.title;f.srcdoc=t}
      else s.innerHTML='<article>'+window.brainMd(t)+'</article>'}
    catch(x){if(cur===me&&my===run)fail();return}}
  count()}
async function picture(me,my,name,f){
  try{var u=await blob(me.set,name,'image/webp');if(cur!==me||my!==run)return URL.revokeObjectURL(u);me.urls.push(u);f.querySelector('img').src=u}
  catch(x){if(cur===me&&my===run){f.classList.add('bad');me.eye.observe(f)}}}
function narrow(){return innerWidth<=760&&innerHeight>innerWidth}
function pages(){return el('.fvs').querySelectorAll('.fvp')}
function to(n){var s=el('.fvs'),f=pages()[n];if(f)s.scrollTop=f.offsetTop;count()}
function atEnd(){var s=el('.fvs');return s.scrollTop+s.clientHeight>=s.scrollHeight-40}
function count(){
  if(!cur.set)return;var l=pages(),s=el('.fvs'),d=cur.set.docs[cur.d],end=atEnd(),n=0;
  l.forEach(function(f,i){if(f.offsetTop<=s.scrollTop+s.clientHeight*.25)n=i});if(end&&l.length)n=l.length-1;
  cur.p=n;place(cur.room,{id:d.id,p:n});
  el('footer span').textContent=l.length?(n+1)+' / '+l.length:'';
  el('[data-step="1"]').textContent=end||d.kind==='page'?cur.d<cur.set.docs.length-1?'Next file →':'Finish ✓':'Next →';
  el('[data-step="-1"]').disabled=!cur.d&&s.scrollTop<4}
/* on a phone the words under a slide can be longer than the screen: read them before the next slide */
function more(s,f){return f.offsetTop+f.offsetHeight-s.scrollTop-s.clientHeight>40}
/* one button goes through everything: the pages of a file, then the next file */
function step(by){
  if(!cur||!cur.set)return;var s=el('.fvs'),l=pages(),last=cur.set.docs.length-1;
  if(by>0?atEnd()||cur.kind==='page':s.scrollTop<4){
    if(by>0){if(cur.d<last)doc(cur.d+1,0);else{place(cur.room,{id:cur.set.docs[0].id,p:0});ctx.close()}}
    else if(cur.d){var q=cur.set.docs[cur.d-1];doc(cur.d-1,q.pages?q.pages.length-1:0)}}
  else if(cur.kind==='slides'&&!(by>0&&more(s,l[cur.p])))to(Math.max(0,Math.min(l.length-1,cur.p+by)));
  else{s.scrollTop+=by*s.clientHeight*.88;count()}}
function keys(e){
  if(!cur||e.ctrlKey||e.metaKey||e.altKey||/SELECT|INPUT/.test(e.target.tagName))return;
  var k=e.key,b=e.target.tagName==='BUTTON';if(k===' '&&b)return;
  var by=k==='ArrowRight'||k==='PageDown'||k===' '?1:k==='ArrowLeft'||k==='PageUp'?-1:cur.kind==='slides'?k==='ArrowDown'?1:k==='ArrowUp'?-1:0:0;
  if(by){e.preventDefault();step(by)}}
/* turning the phone keeps the page */
function size(){if(cur&&cur.set&&pages().length)to(cur.p)}
/* a tap on a phone makes the page bigger around the finger, another tap makes it small again */
function zoom(f,x){var b=f.firstChild,r=b.getBoundingClientRect(),px=(x.clientX-r.left)/r.width,py=(x.clientY-r.top)/r.height,s=el('.fvs'),on=f.classList.toggle('zoom');
  if(on){b.scrollLeft=px*b.scrollWidth-b.clientWidth/2;s.scrollTop=f.offsetTop+py*b.clientHeight-s.clientHeight/2}else s.scrollTop=f.offsetTop}
async function save(b){
  var d=cur.set.docs[cur.d];b.disabled=true;
  try{var u=await blob(cur.set,d.file,d.type),a=document.createElement('a');a.href=u;a.download=d.name;a.click();setTimeout(function(){URL.revokeObjectURL(u)},6e4)}catch(x){MM.toast('Could not save the file. Try again.')}
  b.disabled=false}
/* real full screen where the browser allows it. It must be asked for during a tap; iPhones do not have it */
function expand(){var h=document.documentElement;if(document.fullscreenElement||!h.requestFullscreen)return;h.requestFullscreen().then(function(){full=true;if(!cur)shrink()}).catch(function(){})}
function shrink(){if(full&&document.fullscreenElement)document.exitFullscreen().catch(function(){});full=false}
function leave(){if(!cur)return;clean();run++;cur.el.className='hubs';cur.el.removeEventListener('click',cur.click);document.removeEventListener('keydown',keys);removeEventListener('resize',size);cur=null}
function card(r){return '<section class="hc"><div class="ht"><h2>Files</h2></div><button class="hb" data-files="'+r.id+'">Open the files, full screen</button></section>'}
return {init:function(c){ctx=c},valid:valid,room:rid,mount:mount,leave:function(){leave();shrink()},expand:expand,card:card};
})();
