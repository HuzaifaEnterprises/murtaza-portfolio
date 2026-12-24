/* The public office at /office: a visit to Murtaza AI Automation. It reads no database. It saves the visitor's name (sign) and, if they choose, how to reach them (contactSend).
   Visitors only enter their name at the front door. Everything inside is public work, so there is nothing to protect.
   The receptionist greets you by name, asks what brings you in, walks you to a room, and the room shows real, public work (work.js).
   Uses the same 3D world as the private office (../scene.js). */
(function(){
var O=window.OFFICE,ROOMS=window.BRAIN_ROOMS,root=document.getElementById('root'),scene,cur=null,tour=-1,desk=null;
var REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
var SUN='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',MOON='<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>';
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]})}
function $(s,e){return (e||root).querySelector(s)}
function room(id){return ROOMS.filter(function(r){return r.id===id})[0]}
function out(h){return ' href="'+esc(h)+'" target="_blank" rel="noopener"'} /* links open beside the office, so the visit is not lost */
/* the visitor's name, for the greetings and for the owner's visitor book */
var KEY='office-visitor',MAX=30,who='';
/* the character you walk as: model, m or f for the way it moves, and what the picture shows. The first one is chosen until you pick another. Kept in this tab only */
var LOOKS=[['client2','m','Man in a blue shirt'],['client','f','Woman in a dark suit'],['client3','m','Man in a white shirt']],look=0;
function tidy(s){return String(s||'').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,MAX).trim()}
try{who=tidy(sessionStorage.getItem(KEY));look=LOOKS[sessionStorage.getItem(KEY+'-look')]?+sessionStorage.getItem(KEY+'-look'):0}catch(e){}
var phase=(function(h){return h>=5&&h<9?'dawn':h>=9&&h<17?'day':h>=17&&h<20?'dusk':'night'})(new Date().getHours());
function isNight(){return phase==='night'||phase==='dusk'}

/* the 3D files, see index.html. Each one says when it is there, with its share of the bar; 0 = it failed.
   Without them, or when nothing arrives for 20 seconds, the visit goes on with the list of rooms */
var LIB=window.officeFiles={sum:0,bad:false,over:false,cb:null,
  got:function(n){this.sum+=n;if(!n)this.bad=true;if(this.cb){fill('ld',.25*this.sum/100);this.watch()}this.end()},
  end:function(x){if(!this.over&&this.cb&&(x||this.bad||this.sum>=100)){this.over=true;clearTimeout(this.t);this.cb()}},
  watch:function(){var s=this;clearTimeout(s.t);if(!s.over)s.t=setTimeout(function(){s.end(true)},20000)},
  ready:function(cb){this.cb=cb;fill('ld',Math.max(.03,.25*this.sum/100));this.watch();this.end()}};

/* ---------- pictures: fetched only when a room or a project is opened ---------- */
var pics={};
function pic(src){var i=pics[src];if(!i){i=pics[src]=new Image();i.onload=function(){if(scene)scene.repaint()};i.src=src}return i.complete&&i.naturalWidth?i:null}

/* ---------- the boards on the wall ---------- */
var FD='"Schibsted Grotesk",sans-serif',FB='"Source Sans 3",sans-serif';
function lines(c,t,w){var o=[],l='';String(t).split(' ').forEach(function(x){var n=l?l+' '+x:x;if(l&&c.measureText(n).width>w){o.push(l);l=x}else l=n});o.push(l);return o}
/* the largest size at which the words fit the box */
function fit(c,t,x,y,w,h,max,face){for(var s=max;s>14;s-=2){c.font=face.replace('#',s);var l=lines(c,t,w);if(l.length*s*1.2<=h&&l.every(function(q){return c.measureText(q).width<=w}))break}l.forEach(function(q,i){c.fillText(q,x,y+s+i*s*1.2)});return y+l.length*s*1.2}
var BOARDS={
  tasks:function(c,w,h,d){var p=d.work;c.fillStyle='#F2F0E9';c.fillRect(0,0,w,h);
    if(p.sign){c.fillStyle='#0B3048';c.fillRect(0,0,w,h);c.fillStyle='#B9F12F';c.beginPath();c.arc(60,70,22,0,7);c.fill();c.fillStyle='#F2F0E9';fit(c,O.company,36,h*.32,w-72,h*.6,84,'700 #px '+FD);return}
    var i=p.wall&&pic(p.wall[0]);if(i){var s=Math.max(w/i.width,h/i.height),iw=i.width*s,ih=i.height*s;c.drawImage(i,(w-iw)/2,(h-ih)*.25,iw,ih);return}
    c.fillStyle='#0B3048';fit(c,p.title,34,h*.22,w-68,h*.6,64,'700 #px '+FD)},
  priority:function(c,w,h,d){var p=d.work,t=p.wallText;c.fillStyle='#FBFBF8';c.fillRect(0,0,w,h);c.fillStyle='#0B3048';c.font='700 36px '+FD;c.fillText(t?t[0]:p.problemTitle||'The problem',32,58);c.fillStyle='#B9F12F';c.fillRect(32,72,120,7);c.fillStyle='#17455F';
    if(t){var y=88;t.slice(1).forEach(function(x,i){y=fit(c,(i+1)+'. '+x,32,y,w-64,(h-110)/3,31,'600 #px '+FB)+10})}else fit(c,p.problem,32,86,w-64,h-108,34,'600 #px '+FB)},
  goal:function(c,w,h,d){var s=d.work.stats;c.fillStyle='#0B3048';c.fillRect(0,0,w,h);c.fillStyle='#B9F12F';var y=fit(c,s[0][0],32,18,w-64,h*.42,120,'700 #px '+FD);c.fillStyle='#F2F0E9';y=fit(c,s[0][1],32,y+6,w-64,h*.24,36,'600 #px '+FB);
    if(s[1]&&y<h-70){c.fillStyle='#304F62';c.fillRect(32,y+18,w-64,2);c.fillStyle='#F2F0E9';fit(c,s[1][0]+' '+s[1][1],32,y+22,w-64,h-y-40,30,'500 #px '+FB)}},
  review:function(c,w,h){c.fillStyle='#B9F12F';c.fillRect(0,0,w,h);c.fillStyle='#0B3048';c.textAlign='center';c.font='700 74px '+FD;c.fillText('FREE',w/2,h*.27);c.font='700 120px '+FD;c.fillText('20',w/2,h*.62);c.font='600 38px '+FB;c.fillText('minute call',w/2,h*.8);c.textAlign='left'}
};
function boardData(id){var p=room(id).shows[0];return {work:p,labels:{tasks:p.plain?'About this room':room(id).ceo?'Meet Murtaza':'See the project',priority:p.wallText?'How it works':p.problemTitle||'The problem',goal:p.plain?'About this room':p.wallText?'Results':'The result',review:'Free call',note:'Get in touch',computer:'Open computer'}}}

/* ---------- the page ---------- */
function shell(){
  document.body.classList.add('brain','visit');
  root.innerHTML='<div class="office"><header class="bn"><a class="brand" href="/"><span class="dot"></span>'+esc(O.company)+'</a><button class="btn" id="fd">Front desk</button><button class="icon-btn" id="th" aria-label="Switch day and night">'+(isNight()?SUN:MOON)+'</button><button class="btn cta" id="bk">Book a call</button></header>'+
    '<div class="stage"><canvas id="sc" aria-hidden="true"></canvas><div class="veil3'+(isNight()?' dark':'')+'" id="ve"></div>'+bar('ld','Opening the gate for '+who)+bar('rl','')+'<div class="tip" id="tip" role="status" hidden></div><section class="rcard" id="rc" aria-label="This room" hidden></section></div>'+
    '<nav class="rbar" aria-label="Rooms">'+ROOMS.map(function(r){return '<button class="rb'+(r.ceo?' ceo':'')+'" data-r="'+r.id+'" style="--c:'+r.color+'"><i></i>'+esc(r.name)+'</button>'}).join('')+'</nav></div>';
  $('#th').onclick=function(){phase=isNight()?'day':'night';this.innerHTML=isNight()?SUN:MOON;if(scene)scene.setPhase(phase)};
  $('#bk').onclick=contact;$('#fd').onclick=function(){frontDesk()};
  root.querySelectorAll('.rb').forEach(function(b){b.onclick=function(){tour=-1;go(b.dataset.r,true)}});
  /* no buttons in the top bar until you stand at the reception: the arrival plays to the end */
  $('.office').classList.add('arriving');fill('ld',.03);LIB.ready(begin)}
function begin(){
  scene=window.BrainScene&&BrainScene($('.stage'),ROOMS,{reduced:REDUCED,phase:phase,arrive:{progress:function(f){fill('ld',.25+f*.75)},done:arrived},demo:true,visitor:LOOKS[look],draw:BOARDS,data:boardData,desk:reception,greet:O.greet.replace('{name}',function(){return who}),onHot:hot,onPick:function(id){tour=-1;go(id)}});
  if(!scene){arrived(true);$('.office').classList.remove('arriving');$('.office').classList.add('flat');$('#fd').hidden=true;return}
  window.brainScene=scene;
  scene.start();
  /* a link such as /office#huzaifa goes on to that room after the arrival */
  var id=location.hash.slice(1);if(!room(id))id='';
  scene.intro(function(){$('.office').classList.remove('arriving');if(id)go(id,true);else scene.say('Hi '+who+', how can I help?',5000)})}

/* ---------- loading: the 3D files come in while you are at the door, everything else after it. The bar shows how much is really there ---------- */
function bar(id,t){return '<div class="load4" id="'+id+'" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Loading" hidden><b>'+esc(t)+'</b><i><u></u></i></div>'}
function fill(id,f,t){var e=$('#'+id);if(!e)return;var p=Math.round(Math.min(1,f)*100);e.hidden=false;if(t)e.firstChild.textContent=t;e.setAttribute('aria-valuenow',p);$('u',e).style.transform='scaleX('+p/100+')'}
/* clear = the 3D picture is ready to be seen, so the photo of the gate can go too */
function arrived(clear){var l=$('#ld'),e=$('#ve');if(l)l.hidden=true;if(clear&&e){e.classList.add('off');setTimeout(function(){e.remove()},500)}}
/* a room whose person or picture is still on the way. The card already works, so nobody has to wait for this. Then calls next */
function settle(id,next){
  var n=0,w=room(id).shows[0].wall;clearInterval(settle.t);$('#rl').hidden=true;
  function step(){if(cur!==id){clearInterval(settle.t);$('#rl').hidden=true;return}
    var f=scene.loading(id);if(w&&!pic(w[0]))f=pics[w[0]].complete?f:f*.7;
    if(f>=1||++n>100){clearInterval(settle.t);if(n>4)fill('rl',1);setTimeout(function(){if(cur===id){$('#rl').hidden=true;next()}},n>4?350:0);return true}
    if(n>3)fill('rl',f,'Getting '+room(id).name+' ready')}
  if(!step())settle.t=setInterval(step,100)}

/* the receptionist. The scene shows and hides this panel; we fill it */
function reception(el){
  if(el.querySelector('.does'))return;
  el.classList.add('greet');
  /* three choices. The list of needs opens on the second one */
  function first(){
    el.innerHTML='<h2>Welcome, '+esc(who)+'</h2><p class="does">'+esc(O.does[0])+' <span>'+esc(O.does[1])+'</span></p><button class="btn go" data-tour>Show me the best work<small>A guided walk through '+O.tour.length+' rooms</small></button><button class="btn alt" data-needs>I need help with something</button><button class="btn alt" data-all>Look around on my own</button>';
    $('[data-tour]',el).onclick=function(){tour=0;go(O.tour[0])};$('[data-needs]',el).onclick=function(){needs();$('.opts button',el).focus({preventScroll:true})};$('[data-all]',el).onclick=overview}
  function needs(){
    el.innerHTML='<h2>What brings you in?</h2><div class="opts does">'+O.needs.map(function(n){return '<button data-r="'+n[1]+'" style="--c:'+room(n[1]).color+'"><i></i><span>'+esc(n[0])+'</span></button>'}).join('')+'</div><button class="all3">Back</button>';
    el.querySelectorAll('[data-r]').forEach(function(b){b.onclick=function(){tour=-1;go(b.dataset.r)}});$('.all3',el).onclick=first}
  first()}
function frontDesk(){tour=-1;close();leave();scene.desk();scene.say('Where to next?',6000)}
function overview(){tour=-1;close();leave();scene.say('');scene.leave();tip('map','This is the whole office. Pick a room to walk in.')}
function leave(){cur=null;card();mark();hash()}
/* direct = straight in, else you are walked there */
function go(id,direct){
  if(!scene){cur=id;project(0);return}
  close();if(!direct&&scene.isBusy())return;
  cur=null;card();tip();scene.say('');
  scene[direct?'enter':'visit'](id,function(){cur=id;card();mark();hash();settle(id,function(){if(!room(id).ceo)tip('room','You can also tap the boards and the computer.')})})}
function hash(){history.replaceState(null,'',cur?'#'+cur:location.pathname)}
function mark(){root.querySelectorAll('.rb').forEach(function(b){var on=b.dataset.r===cur;b.classList.toggle('on',on);if(on)b.parentNode.scrollTo({left:b.offsetLeft-(innerWidth-b.offsetWidth)/2,behavior:REDUCED?'auto':'smooth'})})}

/* one short hint the first time you reach each place */
var seen={};
function tip(k,t){var e=$('#tip');if(!e)return;if(!k||seen[k]){e.hidden=true;return}seen[k]=1;e.classList.toggle('low',k==='map');e.textContent=t;e.hidden=false;clearTimeout(tip.t);tip.t=setTimeout(function(){e.hidden=true},5000)}

/* the card in a room */
function card(){
  $('.office').classList.toggle('in',!!cur);var el=$('#rc');el.hidden=!cur;if(!cur){el.innerHTML='';return}
  var r=room(cur),p=r.shows[0],on=tour>-1,last=on&&tour===O.tour.length-1;el.style.setProperty('--c',r.color);
  el.innerHTML='<h2>'+esc(r.name)+(on?'<small>Stop '+(tour+1)+' of '+O.tour.length+'</small>':'')+'</h2><p class="ab">'+esc(r.about)+'</p>'+
    '<button class="btn full" id="see">'+(p.plain?'About this room':r.ceo?'Meet Murtaza':'See the project')+'</button><div class="go">'+(on?'<button class="btn ghost" id="nx">'+(last?'Finish':'Next room →')+'</button>':'')+'<button class="btn ghost" id="ov">All rooms</button></div>';
  $('#see').onclick=function(){hot('computer')};$('#ov').onclick=overview;
  if(on)$('#nx').onclick=function(){if(last){overview();contact(true);return}tour++;go(O.tour[tour])}}
function hot(k){tip();if(k==='review'||k==='note')return contact();
  if(k==='computer')scene.computer(function(){project(0);scene.pause()});else project(0)}

/* ---------- a project, on the computer screen ---------- */
function layer(cls,label,html,done){
  close(true);var e=document.createElement('div');e.className='pane '+cls;e.id='pane';e.setAttribute('role','dialog');e.setAttribute('aria-modal','true');e.setAttribute('aria-label',label);e.tabIndex=-1;e.innerHTML=html;e.done=done;e.from=document.activeElement;
  document.body.appendChild(e);e.onclick=function(x){if(x.target===e)close()};e.querySelectorAll('[data-x]').forEach(function(b){b.onclick=function(){close()}});e.focus({preventScroll:true});return e}
/* swap = another layer follows at once, so stay where you are */
function close(swap){var e=document.getElementById('pane');if(!e)return;e.remove();if(swap)return;if(e.done)e.done();if(e.from&&e.from.isConnected)e.from.focus({preventScroll:true})}
function project(n){
  var r=room(cur),p=r.shows[n];
  function list(t,l){return l&&l.length?'<section><h3>'+esc(t)+'</h3><ul>'+l.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></section>':''}
  function par(t,x){return x?'<section><h3>'+esc(t)+'</h3><p>'+esc(x)+'</p></section>':''}
  var e=layer('case',p.title,'<article class="doc"><header><span>'+esc(r.name)+'</span><button data-x>'+(scene?'Back to the room':'Back to the rooms')+'</button></header><div class="in">'+
    (r.shows.length>1?'<div class="tabs">'+r.shows.map(function(w,i){return '<button data-n="'+i+'"'+(i===n?' aria-current="true"':'')+'>'+esc(w.title)+'</button>'}).join('')+'</div>':'')+
    '<p class="kind">'+esc(p.kind)+'</p><h2>'+esc(p.title)+'</h2>'+
    (p.lead?'<div class="lead">'+p.lead.map(function(x){return '<p>'+esc(x)+'</p>'}).join('')+'</div><section><h3>What we build</h3><ul class="build">'+p.build.map(function(x){return '<li><b>'+esc(x[0])+'</b> '+esc(x[1])+'</li>'}).join('')+'</ul></section>'+
      '<section><h3>Selected work</h3><div class="work">'+p.work.map(function(x){var w=room(x[0]);return '<button data-go="'+x[0]+'" style="--c:'+w.color+'"><b>'+esc(w.name)+'</b><span>'+esc(x[1])+'</span></button>'}).join('')+'</div></section>':'')+
    (p.plain?'':'<dl>'+p.stats.map(function(s){return '<div><dt>'+esc(s[0])+'</dt><dd>'+esc(s[1])+'</dd></div>'}).join('')+'</dl>')+
    (p.video?'<figure><video controls playsinline preload="none" poster="'+p.video[1]+'" src="'+p.video[0]+'"></video><figcaption>'+esc(p.video[2])+'</figcaption></figure>':'')+
    (p.problem||p.built?'<div class="cols">'+par(p.problemTitle||'The problem',p.problem)+list(p.builtTitle||'What he built',p.built)+'</div>':'')+par(p.resultTitle||'The result',p.result)+
    (p.pics?'<div class="shots">'+p.pics.map(function(x){return '<figure><img src="'+x[0]+'" alt="'+esc(x[1])+'" loading="lazy" decoding="async"><figcaption>'+esc(x[1])+'</figcaption></figure>'}).join('')+'</div>':'')+
    (p.quote?'<blockquote><p>'+esc(p.quote[0])+'</p><footer>'+esc(p.quote[1])+'</footer></blockquote>':'')+
    (p.links.length?'<p class="lks">'+p.links.map(function(l){return '<a class="btn ghost"'+out(l[1])+'>'+esc(l[0])+'</a>'}).join('')+'</p>':'')+
    '</div><footer class="end"><b>'+esc(p.ask||'Have a process like this?')+'</b><button class="btn spark" id="ct">Get in touch</button></footer></article>',
    function(){if(scene)scene.back(card);else cur=null});
  e.querySelectorAll('[data-n]').forEach(function(b){b.onclick=function(){project(+b.dataset.n)}});
  /* straight to the room of that project */
  e.querySelectorAll('[data-go]').forEach(function(b){b.onclick=function(){tour=-1;go(b.dataset.go,true)}});
  e.querySelector('#ct').onclick=function(){contact()}}

/* ---------- get in touch: from the top bar, any room, any project, and at the end of the tour ---------- */
function contact(end){
  end=end===true;var c=O.contact,b=c[0],on=document.getElementById('pane'),back=on&&on.done;
  layer('touch','Get in touch','<div class="box"><h2>'+(end?'Thanks for visiting. Which process should we fix first?':'Pick one process. Murtaza will map it for free.')+'</h2><p>'+esc(b[2])+' It is yours to keep, whether you work together or not.</p><a class="btn spark full"'+out(b[1])+'>'+esc(b[0])+'</a><div class="two">'+
    c.slice(1).map(function(x){return '<a class="btn ghost"'+out(x[1])+'>'+esc(x[0])+'</a>'}).join('')+'</div><p class="sm">Calls are 7am to 2pm US Central Time, Monday to Friday. Replies within 24 hours.</p>'+contactBox()+'<button class="lk2" data-x>Keep looking around</button></div>',back);contactSend()}
/* the optional contact box: for a visitor who would rather be written to. Saved through office_contact, which can add a line but never read one */
var left=false;
function contactBox(){return left?'<p class="ok4">Thank you, '+esc(who)+'. Murtaza has your details and will write to you.</p>':
  '<form class="lv" id="lv" novalidate><h3>Rather have Murtaza write to you?</h3><label for="lc">Your email or LinkedIn link</label><input id="lc" name="contact" maxlength="200" autocapitalize="none" spellcheck="false" enterkeyhint="next" aria-describedby="le ln"><label for="lp">Which process should Murtaza map? <small>Optional</small></label><input id="lp" name="process" maxlength="300" enterkeyhint="send"><p class="er" id="le" role="alert"></p><button class="btn ghost full">Send to Murtaza</button><p class="sm" id="ln">Only Murtaza sees this, and only to reply to you.</p></form>'}
function contactSend(){
  var f=document.getElementById('lv');if(!f)return;var c=f.elements.contact,b=f.querySelector('button'),er=document.getElementById('le');
  f.onsubmit=function(e){e.preventDefault();var v=c.value.trim();
    if(!/[^ @]+@[^ @]+\.[^ @]+/.test(v)&&!/linkedin\.com\/.+/i.test(v)){er.textContent='Write an email address, or a link to your LinkedIn profile.';c.focus();return}
    er.textContent='';b.disabled=true;b.textContent='Sending';
    call('office_contact',{p_name:who,p_contact:v,p_process:f.elements.process.value.trim()||null}).then(function(r){return r.ok?r.json():false}).catch(function(){return false}).then(function(ok){
      if(!ok){b.disabled=false;b.textContent='Send to Murtaza';er.textContent='That did not go through. Try again, or use WhatsApp above.';return}
      left=true;f.outerHTML=contactBox()})}}

document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;if(document.getElementById('pane'))close();else if(cur&&scene&&!scene.isBusy())overview()});
addEventListener('hashchange',function(){var id=location.hash.slice(1);if(room(id)&&id!==cur&&!$('.arriving')){tour=-1;go(id,true)}});

/* ---------- the front door ---------- */
function door(){
  document.body.classList.add('visit');
  root.innerHTML='<div class="door"><div class="view"><a class="brand" href="/"><span class="dot"></span>'+esc(O.company)+'</a></div><form class="entry" id="lf" novalidate><h1>Come in and look around</h1><p>A 3D office you can walk through. Meet the receptionist, visit the rooms, and see the work inside each one.</p>'+
    '<label for="vn">Your name</label><input id="vn" name="name" autocomplete="given-name" autocapitalize="words" spellcheck="false" maxlength="'+MAX+'" enterkeyhint="go" aria-describedby="nt er"><p class="sm" id="nt">Murtaza will see your name and when you visited.</p><p class="er" id="er" role="alert"></p><fieldset class="looks"><legend>Your character</legend>'+LOOKS.map(function(l,i){return '<label><input type="radio" name="look" value="'+i+'"'+(i===look?' checked':'')+'><img src="/brain/assets/people/'+l[0]+'.webp?v=1" alt="'+l[2]+'" width="72" height="72"></label>'}).join('')+'</fieldset><button class="btn spark full" id="lb">Open the door</button></form></div>';
  var n=$('#vn');if(matchMedia('(hover:hover)').matches)n.focus({preventScroll:true});
  $('#lf').onsubmit=function(e){e.preventDefault();var t=tidy(n.value);if(!t){$('#er').textContent='Please enter your name, so the receptionist can greet you.';n.focus();return}
    who=t;look=+$('.looks input:checked').value;try{sessionStorage.setItem(KEY,t);sessionStorage.setItem(KEY+'-look',look)}catch(x){}sign(t);shell()}}
/* one line in the visitor book: the name, the time and the room of the link, nothing else. This key can only add a line, never read one. If it fails, the door opens all the same */
function sign(n){try{var r=location.hash.slice(1);call('office_visit',{p_name:n,p_room:room(r)?r:null}).catch(function(){})}catch(e){}}
function call(f,b){return fetch('https://qypzizczwdtrzwgirjns.supabase.co/rest/v1/rpc/'+f,{method:'POST',keepalive:true,headers:{apikey:'sb_publishable_CvdCOw8OMt3FP9TPMSxAGA_eovSaV2q','Content-Type':'application/json'},body:JSON.stringify(b)})}
who?shell():door();
})();
