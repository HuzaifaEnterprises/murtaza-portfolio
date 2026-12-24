/* The recording studio of the Content room: the next reel script, large next to the lens, with the camera of this phone or laptop.
   Scripts come from reels_scripts and posts go to reels_posts (both owner only). A video never leaves the device: it is only saved or shared from here by hand. */
window.STUDIO=(function(){
var esc=MM.esc,ctx=null,scripts=[],posts=[],failed=false,open=null;
function init(c){ctx=c}
async function load(sb){var r=await Promise.all([sb.from('reels_scripts').select('*').order('n'),sb.from('reels_posts').select('*')]);failed=!!(r[0].error||r[1].error);if(!failed){scripts=r[0].data||[];posts=r[1].data||[]}}
function by(s){return scripts.filter(function(x){return x.status===s})}
/* the ones you said yes to come first */
function queue(){return by('approved').concat(by('idea'))}
function find(id){return scripts.filter(function(s){return String(s.id)===String(id)})[0]}
function card(H){
  if(failed)return '<section class="hc"><div class="ht"><h2>Record a reel</h2></div><p class="he">The scripts did not load. Reload the page to try again.</p></section>';
  if(!scripts.length)return '';
  var q=queue(),s=q[0],rec=by('recorded'),n=rec.length+by('posted').length;
  return '<section class="sdc"><div><h2>'+(s?'Next reel to record':'Every script is recorded')+'</h2>'+(s?'<p class="sdh">'+esc(s.hook)+'</p><p>'+esc(s.title)+', '+(s.secs||25)+' seconds. '+(s.screen2?'Second screen: '+esc(s.screen2):'')+'</p>':'')+'<small>'+n+' of '+scripts.filter(function(x){return x.status!=='rejected'}).length+' recorded, '+by('posted').length+' posted</small></div>'+
    '<div class="fpb">'+(s?'<button class="fb lit" data-sd="go:'+s.id+'">Record it now</button><button class="fb" data-sd="skip:'+s.id+'">Not this one</button>':'')+'<a class="fl2" href="/reels-automation">All scripts</a></div>'+
    (rec.length?'<ul class="sdr">'+rec.map(function(x){return '<li><span><b>'+esc(x.title)+'</b><small>Recorded, not posted yet</small></span><button class="fgo" data-sd="post:'+x.id+'">I posted it</button></li>'}).join('')+'</ul>':'')+'</section>'}
async function status(id,v){var r=await ctx.sb().from('reels_scripts').update({status:v}).eq('id',+id);if(r.error){MM.toast('Could not save. Try again.');return false}find(id).status=v;return true}
async function skip(id){var was=find(id).status;if(!await status(id,'rejected'))return;ctx.paint();MM.toast('Put aside <button class="undo" id="un">Undo</button>',6000);var u=document.getElementById('un');if(u)u.onclick=async function(){if(await status(id,was)){ctx.paint();MM.toast('Back in the list')}}}
function posted(id){var s=find(id);MM.dialog('Posted: '+esc(s.title),MM.field('Link to the post (optional)','<input name="u" type="url" inputmode="url" placeholder="https://www.linkedin.com/...">','It also counts as a post in your week.'),{onsave:async function(v){
  if(v.u&&!/^https:\/\/\S+$/.test(v.u))return 'The address starts with https://';
  var r=await ctx.sb().from('reels_posts').insert({script_id:s.id,platform:'linkedin',url:v.u||null,posted_at:new Date().toISOString()});if(r.error)return 'Could not save. Try again.';
  if(!await status(id,'posted'))return 'The post is saved, but the script is not marked. Try again on the All scripts page.';await FLOW.count('post');ctx.paint();MM.bigLove('Posted!')}})}

/* "3-10s Send a test email" gives a start, an end and what to do */
function parts(s){
  var at=0,l=(s.beats||[]).map(function(b){var m=String(b).match(/^\s*(\d+)\s*[-–]\s*(\d+)\s*s\.?\s*(.*)$/),o=m?{a:+m[1],b:+m[2],t:m[3]}:{a:at,b:at+6,t:String(b)};at=o.b;return o});
  if(!l.length)l=[{a:0,b:s.secs||25,t:''}];return l}
function type(){if(!window.MediaRecorder)return null;return ['video/mp4','video/webm;codecs=vp9,opus','video/webm'].filter(function(t){return MediaRecorder.isTypeSupported(t)})[0]||''}
function go(id){
  var s=find(id);if(!s||open)return;var l=parts(s),end=l[l.length-1].b,d=document.createElement('dialog');open=d;d.className='sd';d.setAttribute('aria-label','Record: '+s.title);
  d.innerHTML='<video playsinline muted autoplay></video><div class="sdt"><div class="sdb"><i></i></div><small></small><p></p><em></em></div><b class="sdn" hidden></b><div class="sdk"></div><button class="sdx" aria-label="Close">✕</button>';
  document.body.appendChild(d);
  var v=d.querySelector('video'),k=d.querySelector('.sdk'),big=d.querySelector('.sdt p'),lab=d.querySelector('.sdt small'),em=d.querySelector('.sdt em'),fill=d.querySelector('.sdb i'),num=d.querySelector('.sdn');
  var cam=null,rec=null,bits=[],t0=0,run=0,at=-1,url='',file=null,gone=false;
  function step(i){if(i===at)return;at=i;var o=l[i];lab.textContent=(i+1)+' of '+l.length+', '+o.a+' to '+o.b+' seconds';big.textContent=i===0&&s.hook?s.hook:o.t;em.textContent=i===0?o.t:i===l.length-1?[s.loop_line,s.cta?'Ask: '+s.cta:''].filter(Boolean).join(' '):'Next: '+l[i+1].t}
  function tick(){if(!t0)return;var x=(performance.now()-t0)/1e3,i=0;l.forEach(function(o,j){if(x>=o.a)i=j});step(i);fill.style.width=Math.min(100,x/end*100)+'%';if(x>end)d.classList.add('over')}
  function idle(){clearInterval(run);t0=0;at=-1;d.classList.remove('over','done');fill.style.width=0;step(0);
    k.innerHTML='<button class="fb lit" data-a="rec">'+(cam?'Start recording':'Start the text')+'</button>'+(cam?matchMedia('(pointer:coarse)').matches?'':'<small class="sdw">This camera films wide. For a tall reel, open this page on your phone.</small>':'<small>'+(cam===false?'No camera here. Film with your phone and read from this screen.':'Starting the camera...')+'</small>')}
  function count(n){k.innerHTML='';num.hidden=false;num.textContent=n;setTimeout(function(){if(gone)return;if(n>1)return count(n-1);num.hidden=true;begin()},800)}
  function begin(){
    bits=[];file=null;if(cam&&window.MediaRecorder){var ty=type();try{rec=new MediaRecorder(cam,Object.assign({videoBitsPerSecond:8e6},ty?{mimeType:ty}:{}))}catch(e){rec=null}
      if(rec){rec.ondataavailable=function(e){if(e.data.size)bits.push(e.data)};rec.onstop=review;rec.start(1000)}}
    t0=performance.now();run=setInterval(tick,100);tick();k.innerHTML='<button class="fb stop" data-a="stop">Stop</button>'}
  function stop(){clearInterval(run);t0=0;if(rec&&rec.state!=='inactive')rec.stop();else review()}
  function review(){
    if(gone)return;d.classList.add('done');
    if(bits.length){var ty=(rec.mimeType||'video/mp4').split(';')[0],ext=/mp4/.test(ty)?'mp4':'webm';file=new File([new Blob(bits,{type:ty})],'reel-'+s.n+'-'+s.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,40)+'.'+ext,{type:ty});if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file);v.srcObject=null;v.src=url;v.muted=false;v.controls=true;v.loop=true;v.play().catch(function(){})}
    k.innerHTML=(file?'<button class="fb lit" data-a="save">Save the video</button>':'')+'<button class="fb'+(file?'':' lit')+'" data-a="keep">'+(file?'Done, next script':'It is filmed, next script')+'</button><button class="fb" data-a="again">Again</button>'}
  function live(){if(cam){v.controls=false;v.removeAttribute('src');v.srcObject=cam;v.muted=true;v.loop=false;v.play().catch(function(){})}}
  async function save(){
    try{if(matchMedia('(pointer:coarse)').matches&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});file.kept=true;return}}catch(e){if(e.name==='AbortError')return}
    var a=document.createElement('a');a.href=url;a.download=file.name;a.click();file.kept=true}
  async function keep(b){
    if(file&&!file.kept&&!b.dataset.sure){b.dataset.sure=1;b.textContent='Not saved. Tap again to go on';return}
    b.disabled=true;if(!await status(s.id,'recorded')){b.disabled=false;b.textContent='Could not save. Try again';return}
    var n=queue().filter(function(x){return x.id!==s.id})[0];d.close();open=null;ctx.paint();if(n)go(n.id);else MM.toast('That was the last script')}
  k.onclick=function(e){var b=e.target.closest('button');if(!b)return;var a=b.dataset.a;if(a==='rec')count(3);else if(a==='stop')stop();else if(a==='save')save();else if(a==='keep')keep(b);else{live();idle()}};
  var x=d.querySelector('.sdx');x.onclick=function(){if((t0&&rec||file&&!file.kept)&&!x.dataset.sure){x.dataset.sure=1;x.textContent='Video not saved. Tap again to close';clearTimeout(x._t);x._t=setTimeout(function(){delete x.dataset.sure;x.textContent='✕'},5000);return}d.close()};
  /* Escape must not throw away a video by accident */
  d.addEventListener('cancel',function(e){if(t0||file&&!file.kept)e.preventDefault()});
  d.addEventListener('close',function(){gone=true;clearInterval(run);if(rec&&rec.state!=='inactive'){rec.onstop=null;rec.stop()}if(cam)cam.getTracks().forEach(function(t){t.stop()});if(url)URL.revokeObjectURL(url);d.remove();if(open===d)open=null});
  d.showModal();idle();
  var ask=navigator.mediaDevices&&navigator.mediaDevices.getUserMedia?navigator.mediaDevices.getUserMedia({audio:true,video:{facingMode:'user',width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30}}}):Promise.reject();
  ask.then(function(c){if(gone)return c.getTracks().forEach(function(t){t.stop()});cam=c;d.classList.add('cam');live();if(!t0)idle()}).catch(function(){if(!gone){cam=false;if(!t0)idle()}})}
function click(a){var p=a.split(':');if(p[0]==='go')go(p[1]);else if(p[0]==='skip')skip(p[1]);else if(p[0]==='post')posted(p[1])}
return {init:init,load:load,card:card,click:click};
})();
