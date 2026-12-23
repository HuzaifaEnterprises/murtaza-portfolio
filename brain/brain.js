/* Brain office page. Public code only: every private word (playbooks, goals, notes, reviews) is read from Supabase after login. */
(function(){
var OWNER='ac4a171c-c653-4a58-841b-c81679b52209';
var DEMO=window.BRAIN_DEMO||null; /* the visitor demo, see demo/demo.js */
var ROOMS=window.BRAIN_ROOMS,esc=MM.esc,root=MM.root,toast=MM.toast;
var sb,scene,docs=[],pbs=[],tasks=[],doneTasks=[],visits=[],cur=null,reopen=null,round=null;
function room(id){return ROOMS.filter(function(r){return r.id===id})[0]}
var IC={
  doc:'<svg viewBox="0 0 48 48"><path d="M12 5h16l9 9v29H12z"/><path d="M28 5v9h9M18 24h14M18 31h14M18 38h9"/></svg>',
  check:'<svg viewBox="0 0 48 48"><rect x="8" y="8" width="32" height="32" rx="4"/><path d="m16 25 6 6 11-13"/></svg>',
  star:'<svg viewBox="0 0 48 48"><path d="m24 6 5.6 11.5 12.4 1.8-9 8.7 2.1 12.4L24 34.6 12.9 40.4 15 28l-9-8.7 12.4-1.8z"/></svg>',
  flag:'<svg viewBox="0 0 48 48"><path d="M12 42V7M12 9h24l-6 9 6 9H12"/></svg>',
  note:'<svg viewBox="0 0 48 48"><path d="M8 8h32v26l-8 8H8z"/><path d="M32 42v-8h8M15 17h18M15 25h18"/></svg>',
  clock:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="17"/><path d="M24 13v12l8 5"/></svg>',
  plus:'<svg viewBox="0 0 48 48"><path d="M12 5h16l9 9v29H12z"/><path d="M24 22v14M17 29h14"/></svg>',
  book:'<svg viewBox="0 0 48 48"><path d="M10 7h25a3 3 0 0 1 3 3v31H13a3 3 0 0 1-3-3z"/><circle cx="24" cy="19" r="4"/><path d="M16 31c1-5 4-7 8-7s7 2 8 7M10 35h28"/></svg>',
  sun:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="8"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M11 37l4-4M33 15l4-4"/></svg>'
};
var KIND={
  goal:{label:'Goals 2027',one:'goal',ic:'star',due:true,check:true,ph:'A goal for 2027, in one line',empty:'No goals yet. Add the 2027 goals for this room.'},
  priority:{label:'Priorities now',one:'priority',ic:'flag',due:true,check:true,ph:'What matters most right now',empty:'No priorities yet.'},
  note:{label:'Notes',one:'note',ic:'note',ph:'Title',empty:'No notes yet.'},
  review:{label:'Reviews',one:'review',ic:'clock',ph:'Review title',empty:'No review yet. Plan one every 7 to 10 days.'}
};
var ALLROOMS={ceo:['goal','priority','review']}; /* the CEO office sees these across every room */

var md=window.brainMd; /* markdown.js */

/* ---------- data ---------- */
async function load(){
  var r=await Promise.all([
    sb.from('brain_docs').select('*').order('created_at'),
    sb.from('brain_playbooks').select('id,room,version,title,body,is_current,source,created_at').order('version'),
    sb.from('todo_tasks').select('id,title,list_name,due_date,status,priority,progress,tracked_seconds,timer_started_at').neq('status','done'),
    sb.from('todo_tasks').select('id,title,list_name,status,completed_at').eq('status','done').gte('completed_at',new Date(Date.now()-60*864e5).toISOString()).order('completed_at',{ascending:false}),
    readVisits()]);
  if(r[0].error||r[1].error||r[2].error||r[3].error){toast('Could not load the office data. Reload the page.');return false}
  docs=r[0].data||[];pbs=r[1].data||[];tasks=r[2].data||[];doneTasks=r[3].data||[];return true}
/* who came in through the public office at /office. The database only answers the owner */
function readVisits(){return sb.from('office_visits').select('id,name,room,visited_at').order('visited_at',{ascending:false}).limit(500).then(function(r){if(!r.error)visits=r.data||[];return r})}
function visitsSince(days){var t=Date.now()-days*864e5;return visits.filter(function(v){return new Date(v.visited_at)>t}).length}
function inRoom(r,l){var set=r.lists.map(function(x){return x.toLowerCase()});return l.filter(function(t){return set.indexOf(String(t.list_name).toLowerCase())>-1})}
function byDue(a,b){return String(a.due_date||'9999').localeCompare(String(b.due_date||'9999'))||MM.az(a.title,b.title)}
function roomTasks(r){return inRoom(r,tasks).sort(byDue)}
function isLate(t){return !!t.due_date&&t.due_date<MM.today()}
function isDue(t){return t.status==='doing'||(!!t.due_date&&t.due_date<=MM.today())}
function dueTasks(){return tasks.filter(isDue).sort(byDue)}
/* rooms that need you today, the most late work first */
function needy(){return ROOMS.map(function(r){var l=roomTasks(r).filter(isDue);return {r:r,due:l.length,late:l.filter(isLate).length}}).filter(function(x){return x.due}).sort(function(a,b){return b.late-a.late||b.due-a.due})}
function doneSince(days,r){var t=Date.now()-days*864e5,l=doneTasks.filter(function(x){return x.completed_at&&new Date(x.completed_at)>t});return r&&!r.ceo?inRoom(r,l):l}
function plural(n,w){return n+' '+w+(n===1?'':'s')}
function curPb(id){return pbs.filter(function(p){return p.room===id&&p.is_current})[0]}
function badges(){var b={},l={};ROOMS.forEach(function(r){b[r.id]=r.ceo?dueTasks().length:roomTasks(r).length;l[r.id]=roomTasks(r).some(isLate)});if(scene)scene.setBadges(b,l);b.late=l;return b}
function lastReviewDays(id){var rv=docs.filter(function(d){return d.kind==='review'&&(!id||id==='ceo'||d.room===id)});if(!rv.length)return null;var m=rv.reduce(function(a,d){return d.created_at>a?d.created_at:a},'');return Math.floor((Date.now()-new Date(m))/864e5)}

/* ---------- app shell ---------- */
function shell(){
  document.body.classList.add('brain');
  var d=new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'});
  root.innerHTML='<div class="office"><header class="bn"><a class="brand" href="'+(DEMO?DEMO.home:'/FMMM')+'"><span class="dot"></span>Murtaza AI Automation</a>'+(DEMO?'':'<span class="sub">'+esc(d)+'</span>')+
    '<details class="menu"><summary>Menu</summary><div><button id="pr">'+(DEMO?'Take the tour':'Playbook prompt')+'</button><button id="vb">Visitors</button><button id="th">'+(isNight()?'Switch to day':'Switch to night')+'</button><button id="so">Sign out</button></div></details></header>'+
    '<div class="stage"><canvas id="sc" aria-hidden="true"></canvas><button class="btn skip" id="sk">Skip</button><section class="day" id="day" aria-label="Your day"></section><section class="rcard" id="rc" aria-label="This room" hidden></section></div>'+
    '<nav class="rbar" aria-label="Rooms">'+ROOMS.map(function(r){return '<button class="rb'+(r.ceo?' ceo':'')+'" data-r="'+r.id+'" style="--c:'+r.color+'"><i></i>'+esc(r.name)+'<b hidden></b></button>'}).join('')+'</nav></div>';
  document.getElementById('so').onclick=async function(){await sb.auth.signOut();MM.loginView()};
  document.getElementById('th').onclick=function(){phase=isNight()?'day':'night';var t=isNight()?'dark':'light';document.documentElement.setAttribute('data-theme',t);try{localStorage.setItem('theme',t)}catch(e){}this.textContent=isNight()?'Switch to day':'Switch to night';if(scene)scene.setPhase(phase)};
  document.getElementById('vb').onclick=visitorsWin;
  document.getElementById('pr').onclick=DEMO?tour:promptDialog;
  var mn=root.querySelector('.menu');document.addEventListener('click',function(e){if(mn.open&&!mn.querySelector('summary').contains(e.target))mn.open=false});
  root.querySelectorAll('.rb').forEach(function(c){c.onclick=function(){go(c.dataset.r,true)}});
  var stage=root.querySelector('.stage');
  scene=window.BrainScene&&BrainScene(stage,ROOMS,{reduced:MM.REDUCED,phase:phase,demo:!!DEMO,onPick:function(id){go(id,false)},onHot:openHot,data:boardData});
  paintChips(badges());
  if(!scene){root.querySelector('.office').classList.add('flat');return}
  window.brainScene=scene;
  document.getElementById('sk').onclick=function(){scene.skip()};
  scene.start();scene.intro(arrive);
}
/* the sky follows the real clock when you arrive; the sun and moon button changes it */
var phase=(function(h){return h>=5&&h<9?'dawn':h>=9&&h<17?'day':h>=17&&h<20?'dusk':'night'})(new Date().getHours());
function isNight(){return phase==='night'||phase==='dusk'}
/* direct = from the room buttons: no walk, straight in */
function go(id,direct){
  if(!scene){openRoom(id);return}
  if(!direct&&scene.isBusy()){scene.skip();return}
  closeSheet();cur=null;paintCard();scene.say('');document.getElementById('day').hidden=true;scene.setShift(0);
  scene[direct?'enter':'visit'](id,function(){cur=id;paintCard();mark()})}
/* visitors: walk through every room, the CEO office first */
function tour(){if(document.getElementById('room'))closeRoom();round={tour:true,list:ROOMS.slice().sort(function(a,b){return (b.ceo?1:0)-(a.ceo?1:0)}).map(function(r){return r.id}),i:0};go(round.list[0],true)}
function mark(){root.querySelectorAll('.rb').forEach(function(c){var on=c.dataset.r===cur;c.classList.toggle('on',on);if(on)c.parentNode.scrollTo({left:c.offsetLeft-(innerWidth-c.offsetWidth)/2,behavior:MM.REDUCED?'auto':'smooth'})})}
function toOffice(){closeSheet();cur=null;round=null;paintCard();mark();if(scene){scene.say('');scene.leave()}paintDay(wide())}
function wide(){return innerWidth>900}

/* ---------- your day: the card you see when you arrive ---------- */
function paintDay(open){
  var el=document.getElementById('day');if(!el||!scene)return;el.hidden=!!cur;if(cur)return;
  var due=dueTasks(),lt=due.filter(isLate).length,n=needy(),goals=docs.filter(function(d){return d.kind==='goal'}),gd=goals.filter(function(d){return d.status==='done'}).length,days=lastReviewDays();
  el.classList.toggle('open',!!open);
  el.innerHTML='<button class="dayh" aria-expanded="'+!!open+'"><b>'+(due.length?due.length+' to do today':'Nothing due today')+'</b>'+(lt?'<em>'+lt+' late</em>':'')+'<i aria-hidden="true"></i></button><div class="dayb">'+(DEMO?'<p>'+esc(DEMO.intro)+'</p><button class="btn full" id="to">Take the tour of '+ROOMS.length+' rooms</button>':'')+
    (n.length?'<ul>'+n.slice(0,4).map(function(x){return '<li><button data-r="'+x.r.id+'" style="--c:'+x.r.color+'"><i></i>'+esc(x.r.name)+'<span>'+(x.late?x.late+' late':x.due+' due')+'</span></button></li>'}).join('')+'</ul>'+(DEMO?'':'<button class="btn full" id="rd">'+(n.length>1?'Walk through these '+n.length+' rooms':'Go to that room')+'</button>'):'')+
    '<dl><div><dt>Done in 7 days</dt><dd>'+doneSince(7).length+'</dd></div><div><dt>Visitors in 7 days</dt><dd>'+visitsSince(7)+'</dd></div><div><dt>2027 goals</dt><dd>'+(goals.length?gd+' of '+goals.length:'none yet')+'</dd></div></dl>'+
    (days===null||days>=7?'<button class="lk" id="rv">'+(days===null?'Write your first review':'Last review was '+days+' days ago. Write one')+'</button>':'<p>Last review '+(days?plural(days,'day')+' ago':'today')+'</p>')+'</div>';
  scene.setShift(open&&wide()?96:0);
  el.querySelector('.dayh').onclick=function(){paintDay(!open)};
  el.querySelectorAll('[data-r]').forEach(function(b){b.onclick=function(){go(b.dataset.r,false)}});
  var q=el.querySelector('#rd');if(q)q.onclick=function(){round={list:n.map(function(x){return x.r.id}),i:0};go(round.list[0],false)};
  q=el.querySelector('#to');if(q)q.onclick=tour;
  q=el.querySelector('#rv');if(q)q.onclick=function(){docDialog('review',null,'*')}}

/* ---------- inside a room ---------- */
function boardData(id){
  var r=room(id),all=ALLROOMS[id]||[],l=r.ceo?dueTasks():roomTasks(r);
  function of(k){return docs.filter(function(d){return d.kind===k&&(all.indexOf(k)>-1||d.room===id)})}
  var pr=of('priority').filter(function(d){return d.status!=='done'}),g=of('goal'),nn=of('note').length;
  return {tasks:l.map(function(t){return {t:t.title,late:isLate(t),due:t.due_date?(isLate(t)?'late: ':'')+MM.fmt(t.due_date):t.status==='doing'?'in progress':''}}),tasksEmpty:r.ceo?'Nothing due today':'No open tasks',
    pri:pr.map(function(d){return d.title}),goals:g.map(function(d){return {t:d.title,done:d.status==='done'}}),review:lastReviewDays(id),
    labels:{tasks:(r.ceo?'Today':'Tasks')+(l.length?' '+l.length:''),priority:'Priorities',goal:'Goals 2027',review:'Reviews',note:'Notes'+(nn?' '+nn:''),computer:curPb(id)?'Computer: playbook':'Computer: add playbook'}}}
function openHot(k){
  if(!cur)return;scene.say('');
  if(k==='computer'){scene.computer(function(){openRoom(cur);scene.pause()});return}
  var all=ALLROOMS[cur]||[];if(k==='tasks')tasksWin(!!room(cur).ceo);else listWin(k,all.indexOf(k)>-1?'*':cur)}
/* the card in a room: next tasks you can tick off, and the way on */
function paintCard(){
  var el=document.getElementById('rc');if(!el)return;el.hidden=!cur;if(!cur){el.innerHTML='';return}
  var r=room(cur),l=r.ceo?dueTasks():roomTasks(r),nx=round&&round.list[round.i+1];
  el.style.setProperty('--c',r.color);
  el.innerHTML='<h2>'+esc(r.name)+(round?'<small>Room '+(round.i+1)+' of '+round.list.length+'</small>':'')+'</h2>'+(r.about?'<p class="ab">'+esc(r.about)+'</p>':'')+
    '<p>'+(l.length?plural(l.length,r.ceo?'task':'open task')+(r.ceo?' for today':'')+(l.some(isLate)?', '+l.filter(isLate).length+' late':'')+'. Next: '+esc(l[0].title):r.ceo?'Nothing due today.':'No open tasks here.')+'</p>'+
    /* three buttons at most. Everything else is on the computer, or by clicking the boards */
    (round?'<button class="btn full" id="nx">'+(nx?'Next room →':'Finish')+'</button>':'<button class="btn full" id="co">Open computer</button>')+'<div class="go"><button class="btn ghost" id="mo">Tasks</button><button class="btn ghost" id="of">All rooms</button></div>';
  el.querySelector('#of').onclick=toOffice;el.querySelector('#mo').onclick=function(){openHot('tasks')};
  var q=el.querySelector('#co');if(q)q.onclick=function(){openHot('computer')};
  q=el.querySelector('#nx');if(q)q.onclick=function(){if(!nx){toOffice();if(scene)scene.say(round_end,7000);return}round.i++;go(nx,true)}}
var round_end='Round done. You have seen every room that needs you today.';
async function finish(id,b){
  var t=tasks.filter(function(x){return x.id===id})[0];if(!t)return;b.disabled=true;
  var q=b.getBoundingClientRect(),was={status:t.status,completed_at:null,progress:t.progress||0,tracked_seconds:t.tracked_seconds||0,timer_started_at:t.timer_started_at};
  var x=await sb.from('todo_tasks').update(Object.assign({status:'done',completed_at:new Date().toISOString(),progress:0},MM.stopPatch(t))).eq('id',id);
  if(x.error){b.disabled=false;return toast('Could not save. Try again.')}
  MM.burst(q.left+13,q.top+13);await refresh();
  toast('Done: '+esc(t.title)+' <button class="undo" id="un">Undo</button>',7000);
  var u=document.getElementById('un');if(u)u.onclick=async function(){u.disabled=true;var y=await sb.from('todo_tasks').update(was).eq('id',id);if(y.error)return toast('Could not undo. Change it on the task board.');await refresh();toast('Back on the list')}}
function paintChips(b){root.querySelectorAll('.rb').forEach(function(c){var n=b[c.dataset.r],e=c.querySelector('b');if(n){e.hidden=false;e.textContent=n;e.className=b.late[c.dataset.r]?'late':''}else e.hidden=true})}
function arrive(){
  paintDay(wide());
  var have=ROOMS.filter(function(r){return curPb(r.id)}).length;
  if(DEMO){if(scene)scene.say(DEMO.hello,9000);return}
  if(scene)scene.say(MM.greet()+', Murtaza. '+(needy().length?'Some rooms need you today.':have<ROOMS.length?have+' of '+ROOMS.length+' rooms have a playbook.':'Everything is calm.'),8000)}

/* ---------- room screen ---------- */
function openRoom(id){
  var r=room(id);closeRoom(true);closeSheet();cur=id;
  var el=document.createElement('div');el.className='room';el.id='room';
  el.innerHTML='<section class="crt" aria-label="'+esc(r.name)+'"><div class="top"><button class="back">'+(scene?'← Back to the room':'← Rooms')+'</button><h2>'+esc(r.name)+'</h2></div><div class="body"><div class="desk" id="desk"></div><aside class="glance" id="gl"></aside></div><div class="status" id="st"></div></section><div class="table3" aria-hidden="true"><i class="kb"></i><i class="ms"></i></div>';
  document.body.appendChild(el);
  el.querySelector('.back').onclick=function(){closeRoom()};
  renderDesk();
  var f=el.querySelector('.fi');if(f&&matchMedia('(hover:hover)').matches)f.focus({preventScroll:true});
}
function closeRoom(silent){var e=document.getElementById('room');if(e)e.remove();reopen=null;if(!silent&&e){if(scene){scene.back();paintCard()}else cur=null}}
function file(ic,label,n,fn,cls,sub){var b=document.createElement('button');b.className='fi '+(cls||'');b.innerHTML=IC[ic]+'<span>'+esc(label)+'</span>'+(sub?'<small>'+esc(sub)+'</small>':'')+(n?'<span class="n">'+n+'</span>':'');b.onclick=fn;return b}
function renderDesk(){
  var r=room(cur),desk=document.getElementById('desk');if(!desk)return;desk.innerHTML='';
  var pb=curPb(cur),all=ALLROOMS[cur]||[];
  if(r.ceo){desk.appendChild(file('sun','Today',dueTasks().length,function(){tasksWin(true)}));desk.appendChild(file('book','Visitors',visits.length,visitorsWin))}
  desk.appendChild(pb?file('doc',pb.title||'Playbook',0,function(){playbookWin()},'','v'+pb.version):file('plus','Add playbook',0,function(){playbookDialog()},'new'));
  desk.appendChild(file('check','Tasks',roomTasks(r).length,function(){tasksWin(false)}));
  ['priority','goal','review','note'].forEach(function(k){
    var scope=all.indexOf(k)>-1?'*':cur;var n=docs.filter(function(d){return d.kind===k&&(scope==='*'||d.room===cur)&&d.status!=='done'}).length;
    desk.appendChild(file(KIND[k].ic,KIND[k].label+(scope==='*'?' (all)':''),n,function(){listWin(k,scope)}))});
  /* what matters in this room, without opening anything */
  function pick(k){return docs.filter(function(d){return d.kind===k&&d.status!=='done'&&(all.indexOf(k)>-1||d.room===cur)}).map(function(d){return d.title})}
  function sec(t,l){return '<h3>'+t+'</h3>'+(l.length?'<ul>'+l.slice(0,4).map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>'+(l.length>4?'<p>and '+(l.length-4)+' more</p>':''):'<p>Nothing yet.</p>')}
  document.getElementById('gl').innerHTML=sec('Priorities',pick('priority'))+sec(r.ceo?'Today':'Next tasks',(r.ceo?dueTasks():roomTasks(r)).map(function(t){return t.title}))+sec('Goals 2027',pick('goal'));
  var have=pbs.filter(function(p){return p.room===cur}).length;
  document.getElementById('st').innerHTML=(DEMO?'<span>Sample data, not real work</span>':'')+'<span>'+(pb?'Playbook v'+pb.version+', saved '+MM.ago(pb.created_at):'No playbook yet')+'</span><span>'+roomTasks(r).length+' open task'+(roomTasks(r).length===1?'':'s')+'</span>'+(have>1?'<span>'+have+' versions kept</span>':'')+(r.ceo?'':'<span>Task categories shown here: '+esc(r.lists.slice(0,2).join(', '))+'</span>')}

/* ---------- windows ---------- */
function win(title,html,tools){
  /* on the computer screen if it is open, else as a big page held up in the room */
  var crt=document.querySelector('#room .crt');
  if(!crt){crt=document.getElementById('sheet');if(!crt){crt=document.createElement('div');crt.id='sheet';crt.className='sheet';crt.onclick=function(e){if(e.target===crt)closeSheet()};root.querySelector('.stage').appendChild(crt)}}
var old=crt.querySelector('.win');if(old)old.remove();
  var w=document.createElement('div');w.className='win';w.setAttribute('role','dialog');w.setAttribute('aria-label',title);
  w.innerHTML='<div class="tb"><span>'+esc(title)+'</span><button data-x>Close ✕</button></div><div class="wb">'+(tools||'')+html+'</div>';
  crt.appendChild(w);w.querySelector('[data-x]').onclick=function(){if(crt.id==='sheet')closeSheet();else{w.remove();reopen=null}};w.querySelector('.wb').scrollTop=0;return w}
function closeSheet(){var e=document.getElementById('sheet');if(e){e.remove();reopen=null}}
function tasksWin(today){
  reopen=function(){tasksWin(today)};
  var r=room(cur),list=today?dueTasks():roomTasks(r);
  var w=win(today?'Today: due or in progress':r.name+': open tasks',
    (list.length?'<ul class="items">'+list.map(function(t){return '<li><button class="ck" data-t="'+t.id+'" aria-label="Mark done: '+esc(t.title)+'"><svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></button><div class="it"><b>'+esc(t.title)+'</b><small>'+(isLate(t)?'<em class="lt">late</em> ':'')+esc(t.list_name)+(t.due_date?' · '+esc(MM.fmt(t.due_date)):'')+(t.status==='doing'?' · in progress':'')+'</small></div></li>'}).join('')+'</ul>':
    '<p class="empty">'+(today?'Nothing due today.':'No open tasks here. This room shows the task categories named '+esc(r.lists.join(', '))+'. Add tasks to one of them on the task page.')+'</p>'),
    DEMO?'':'<div class="wtools"><a class="btn" href="/FMMM/tasks">Open the task board</a></div>');
  w.querySelectorAll('[data-t]').forEach(function(b){b.onclick=function(){finish(b.dataset.t,b)}})}
/* the visitor book, newest first */
async function visitorsWin(){
  reopen=visitorsWin;await readVisits().then(function(r){if(r.error)toast('Could not load the visitors. Try again.')});if(reopen!==visitorsWin)return;
  win('Visitors'+(visits.length?': '+(visits.length>499?'last 500':visits.length):''),visits.length?'<ul class="items">'+visits.map(function(v){var r=v.room&&room(v.room);return '<li><div class="it"><b>'+esc(v.name)+'</b><small>'+esc(new Date(v.visited_at).toLocaleString(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}))+(r?' · came straight to '+esc(r.name):'')+'</small></div></li>'}).join('')+'</ul>':
    '<p class="empty">No visitors yet. Everyone who enters their name at murtazamustafa.vercel.app/office appears here.</p>')}
function playbookWin(ver){
  reopen=function(){playbookWin(ver)};
  var all=pbs.filter(function(p){return p.room===cur}).sort(function(a,b){return b.version-a.version});
  var p=ver?all.filter(function(x){return x.version===ver})[0]:all[0];if(!p){return playbookDialog()}
  var w=win((p.title||'Playbook')+' · v'+p.version+(p.is_current?' (current)':' (older)'),md(p.body),
    '<div class="wtools"><button class="btn" id="pn">Replace with new text</button><button class="btn ghost" id="pe">Edit this text</button>'+
    (all.length>1?'<select class="btn ghost" id="pv" aria-label="Version">'+all.map(function(x){return '<option value="'+x.version+'"'+(x.version===p.version?' selected':'')+'>v'+x.version+' · '+esc(MM.ago(x.created_at))+(x.is_current?' · current':'')+'</option>'}).join('')+'</select>':'')+'</div>');
  w.querySelector('#pn').onclick=function(){playbookDialog()};
  w.querySelector('#pe').onclick=function(){playbookDialog(p)};
  var s=w.querySelector('#pv');if(s)s.onchange=function(){playbookWin(+s.value)}}
function listWin(kind,scope){
  reopen=function(){listWin(kind,scope)};
  var cfg=KIND[kind],all=scope==='*';
  var list=docs.filter(function(d){return d.kind===kind&&(all||d.room===scope)}).sort(function(a,b){return (a.status==='done')-(b.status==='done')||String(a.due_date||'9999').localeCompare(String(b.due_date||'9999'))||a.created_at.localeCompare(b.created_at)});
  if(kind==='review'||kind==='note')list.sort(function(a,b){return b.created_at.localeCompare(a.created_at)});
  var w=win(cfg.label+(all?' · all rooms':''),
    (list.length?'<ul class="items">'+list.map(function(d){return '<li class="'+(d.status==='done'?'done':'')+'">'+(cfg.check?'<button class="ck'+(d.status==='done'?' on':'')+'" data-k="'+d.id+'" aria-label="Mark done">'+'<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></button>':'')+
      '<div class="it"><b>'+esc(d.title||'(no title)')+'</b><small>'+(all?esc(room(d.room)?room(d.room).name:d.room)+' · ':'')+esc(d.due_date?'due '+MM.fmt(d.due_date):new Date(d.created_at).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}))+'</small>'+(d.body?'<div class="md-wrap">'+md(d.body)+'</div>':'')+'</div><button class="ed" data-e="'+d.id+'">Edit</button></li>'}).join('')+'</ul>':'<p class="empty">'+esc(cfg.empty)+'</p>'),
    '<div class="wtools"><button class="btn" id="ad">+ Add</button></div>');
  w.querySelector('#ad').onclick=function(){docDialog(kind,null,scope)};
  w.querySelectorAll('[data-e]').forEach(function(b){b.onclick=function(){docDialog(kind,docs.filter(function(d){return d.id===b.dataset.e})[0],scope)}});
  w.querySelectorAll('[data-k]').forEach(function(b){b.onclick=async function(){var d=docs.filter(function(x){return x.id===b.dataset.k})[0],ns=d.status==='done'?'open':'done';
    var r=await sb.from('brain_docs').update({status:ns}).eq('id',d.id);if(r.error)return toast('Could not save. Try again.');d.status=ns;if(ns==='done'&&!MM.REDUCED){var q=b.getBoundingClientRect();MM.burst(q.left+13,q.top+13)}refresh()}})}

/* ---------- dialogs ---------- */
async function refresh(){if(!await load())return;paintChips(badges());paintDay(document.getElementById('day').classList.contains('open'));if(scene)scene.repaint();if(cur){paintCard();renderDesk();if(reopen)reopen()}}
/* a review starts from the facts: what was finished since the last one */
function reviewDraft(id){
  var r=room(id),last=lastReviewDays(id),days=last===null?10:Math.max(1,last+1),l=doneSince(days,r),g=docs.filter(function(d){return d.kind==='goal'&&(r.ceo||d.room===id)}),gd=g.filter(function(d){return d.status==='done'}).length,lt=(r.ceo?tasks:roomTasks(r)).filter(isLate).length;
  return '**The last '+plural(days,'day')+'**\n- '+plural(l.length,'task')+' done, '+lt+' late now\n- 2027 goals: '+(g.length?gd+' of '+g.length+' done':'none written yet')+'\n'+
    (l.length?'\n**Finished**\n'+l.slice(0,12).map(function(t){return '- '+t.title}).join('\n')+(l.length>12?'\n- and '+(l.length-12)+' more':'')+'\n':'')+
    '\n**Went well**\n- \n\n**To improve**\n- \n\n**Next 7 to 10 days**\n- '}
function docDialog(kind,d,scope){
  var cfg=KIND[kind],all=scope==='*',rid=d?d.room:(all?'ceo':scope);
  var inner=MM.field('Title','<input name="title" maxlength="200" placeholder="'+esc(cfg.ph)+'" value="'+esc(d?d.title:kind==='review'?'Review '+MM.today():'')+'">')+
    MM.field(kind==='review'?'What went well, what to improve, next focus':'Details (optional, Markdown works)','<textarea name="body" rows="'+(kind==='review'?12:5)+'">'+esc(d?d.body:kind==='review'?reviewDraft(rid):'')+'</textarea>')+
    (cfg.due?MM.field('Due date (optional)','<input type="date" name="due" value="'+esc(d&&d.due_date||'')+'">'):'')+
    (all&&!d?MM.field('Room','<select name="room">'+ROOMS.map(function(r){return '<option value="'+r.id+'"'+(r.id===rid?' selected':'')+'>'+esc(r.name)+'</option>'}).join('')+'</select>'):'')+
    (d&&cfg.check?'<label class="fl" style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="done" style="width:auto;min-height:0"'+(d.status==='done'?' checked':'')+'> Done</label>':'');
  MM.dialog((d?'Edit ':'Add ')+cfg.one,inner,{cls:kind==='review'?'wide':'',
    onsave:async function(v){
      if(!v.title&&!v.body)return 'Give it a title.';
      var p={title:v.title||'',body:v.body||'',due_date:v.due||null};if(d&&cfg.check)p.status=v.done?'done':'open';
      var r=d?await sb.from('brain_docs').update(p).eq('id',d.id):await sb.from('brain_docs').insert(Object.assign(p,{room:v.room||rid,kind:kind}));
      if(r.error)return 'Could not save. Try again.';await refresh();toast('Saved')},
    remove:d?'Delete':null,onremove:async function(){var r=await sb.from('brain_docs').delete().eq('id',d.id);if(r.error)return 'Could not delete.';await refresh();toast('Deleted')}})}
function playbookDialog(p){
  var r=room(cur);
  var inner=MM.field('Title','<input name="title" maxlength="200" value="'+esc(p?p.title:r.name+' playbook')+'">')+
    MM.field('Playbook (Markdown)','<textarea name="body" class="bigtext" rows="12" placeholder="Paste the playbook your Claude project wrote, or choose a file below.">'+esc(p?p.body:'')+'</textarea>','Saving keeps the older version. You can open it again from the version menu.')+
    MM.field('Or upload a file (.md or .txt)','<input type="file" id="pf" accept=".md,.markdown,.txt,text/plain,text/markdown">');
  var d=MM.dialog(p?'Edit playbook':'Add playbook',inner,{cls:'wide',save:'Save as new version',
    onsave:async function(v){
      if(!v.body||v.body.length<20)return 'Paste or upload the playbook first.';
      var x=await sb.rpc('brain_save_playbook',{p_room:cur,p_title:v.title,p_body:v.body,p_source:'web'});
      if(x.error)return 'Could not save the playbook. Try again.';reopen=function(){playbookWin()};await refresh();toast('Playbook saved')}});
  d.querySelector('#pf').onchange=function(e){var f=e.target.files[0];if(!f)return;if(f.size>2e6)return toast('That file is too big.');f.text().then(function(t){d.querySelector('[name=body]').value=t;var ti=d.querySelector('[name=title]');var h=t.match(/^#\s+(.+)$/m);if(h)ti.value=h[1].slice(0,200)})}}
async function promptDialog(){
  var t='';try{t=await (await fetch('/brain/playbook-prompt.md')).text()}catch(e){}
  if(!t){toast('Could not load the prompt.');return}
  var d=MM.dialog('Playbook prompt','<p class="hint">Paste this into each of your other Claude projects. It writes the playbook and saves it here.</p><textarea class="promptbox" readonly>'+esc(t)+'</textarea><p><button type="button" class="btn" id="cp">Copy the prompt</button></p>',{cls:'wide',save:false});
  d.querySelector('#cp').onclick=async function(){try{await navigator.clipboard.writeText(t);toast('Copied')}catch(e){var a=d.querySelector('textarea');a.select();document.execCommand('copy');toast('Copied')}}}

document.addEventListener('keydown',function(e){
  if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;
  var w=document.querySelector('#room .win');
  if(w){w.remove();reopen=null}else if(document.getElementById('room'))closeRoom();else if(document.getElementById('sheet'))closeSheet();else if(cur&&scene&&!scene.isBusy())toOffice()});

/* ---------- start ---------- */
MM.init({
  login:DEMO?DEMO.login:{label:'Murtaza\'s office',title:'Murtaza AI Automation',text:'Every project in one 3D office. Sign in to walk in.',note:'<p class="lnote">Visiting? <a href="/office">Take the demo tour</a>.</p>'},
  /* the old visitor login, handed out before visitors only had to give a name, still leads to the demo */
  guest:function(u,p){if(DEMO||u!=='demo'||p!=='126')return false;location.href='/office';return true},
  leave:function(){document.body.classList.remove('brain');closeRoom(true);cur=null;round=null;if(scene)scene.destroy();scene=null},
  ready:async function(){
    sb=MM.sb;
    if(!DEMO&&MM.me.user_id!==OWNER){root.innerHTML='<div class="login"><div class="lcard"><h1>Private</h1><p>This office is only for Murtaza.</p><a class="btn full" href="/FMMM">Back to FMMM</a></div></div>';return}
    if(scene)scene.destroy();scene=null;
    await load();shell()}
});
})();
