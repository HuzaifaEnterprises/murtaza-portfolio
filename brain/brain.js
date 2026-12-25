/* The office page. Public code only: every private word (playbooks, goals, notes, reviews) is read from Supabase after login.
   scene.js draws the rooms (still.js shows them as pictures where the browser has no 3D), hub.js the big screens that open from their walls. The public visit at /office has its own code in demo/. */
(function(){
var OWNER='ac4a171c-c653-4a58-841b-c81679b52209';
var ROOMS=window.BRAIN_ROOMS,HUB=window.HUB,esc=MM.esc,root=MM.root,toast=MM.toast,md=window.brainMd;
var CEO=ROOMS.filter(function(r){return r.ceo})[0];
var sb,scene,docs=[],pbs=[],tasks=[],doneTasks=[],visits=[],notes=[],contacts=[],cur=null,view=null,reopen=null;
function room(id){return ROOMS.filter(function(r){return r.id===id})[0]}
var KIND={
  goal:{label:'Goals 2027',one:'goal',due:true,check:true,ph:'A goal for 2027, in one line',empty:'No goals yet. Add the 2027 goals for this room.'},
  priority:{label:'Priorities now',one:'priority',due:true,check:true,ph:'What matters most right now',empty:'No priorities yet.'},
  note:{label:'Notes',one:'note',ph:'Title',empty:'No notes yet.'},
  review:{label:'Reviews',one:'review',ph:'Review title',empty:'No review yet. Plan one every 7 to 10 days.'}
};

/* ---------- data ---------- */
var loadedAt=0,bodies={};
/* playbooks are long and every old version is kept, so only the text of the current ones is loaded, and only once */
async function readPlaybooks(){
  var none=!Object.keys(bodies).length,r=await Promise.all([sb.from('brain_playbooks').select('id,room,version,title,is_current,source,created_at').order('version'),none?sb.from('brain_playbooks').select('id,body').eq('is_current',true):{data:[]}]);
  if(r[0].error||r[1].error)return {error:r[0].error||r[1].error};keepBodies(r[1].data);
  var miss=r[0].data.filter(function(p){return p.is_current&&bodies[p.id]===undefined}).map(function(p){return p.id});
  if(miss.length){var x=await sb.from('brain_playbooks').select('id,body').in('id',miss);if(x.error)return x;keepBodies(x.data)}
  return {data:r[0].data.map(function(p){return Object.assign({},p,{body:bodies[p.id]})})}}
function keepBodies(l){(l||[]).forEach(function(p){bodies[p.id]=p.body||''})}
async function load(){
  loadedAt=Date.now();
  var r=await Promise.all([
    sb.from('brain_docs').select('*').order('created_at'),
    readPlaybooks(),
    sb.from('todo_tasks').select('id,title,list_name,due_date,status,priority,progress,tracked_seconds,timer_started_at').neq('status','done'),
    sb.from('todo_tasks').select('id,title,list_name,status,completed_at').eq('status','done').gte('completed_at',new Date(Date.now()-60*864e5).toISOString()).order('completed_at',{ascending:false}),
    readVisits(),readNotes(),PLAN.load(sb),FLOW.load(sb),STUDIO.load(sb),readContacts(),PAPERS.load(sb)]);
  if(r[0].error||r[1].error||r[2].error||r[3].error){toast('No connection. You see what was loaded before.');return false}
  docs=r[0].data||[];pbs=r[1].data||[];tasks=r[2].data||[];doneTasks=r[3].data||[];return true}
/* who came in through the public office at /office. The database only answers the owner */
function readVisits(){return sb.from('office_visits').select('id,name,room,visited_at').order('visited_at',{ascending:false}).limit(500).then(function(r){if(!r.error)visits=r.data||[];return r})}
/* visitors who left an email or LinkedIn link, newest first */
function readContacts(){return sb.from('office_contacts').select('id,name,contact,process,created_at').order('created_at',{ascending:false}).limit(200).then(function(r){if(!r.error)contacts=r.data||[];return r})}
/* messages that people with a login wrote in your office, newest first */
function readNotes(){return sb.from('office_notes').select('id,body,created_at,read_at,office_members(name)').order('created_at',{ascending:false}).limit(200).then(function(r){if(!r.error)notes=r.data||[];return r})}
function visitsSince(days){var t=Date.now()-days*864e5;return visits.filter(function(v){return new Date(v.visited_at)>t}).length}
function has(r,name){return r.lists.some(function(x){return x.toLowerCase()===String(name).toLowerCase()})}
function inRoom(r,l){return l.filter(function(t){return has(r,t.list_name)})}
function byDue(a,b){return String(a.due_date||'9999').localeCompare(String(b.due_date||'9999'))||MM.az(a.title,b.title)}
function roomTasks(r){return inRoom(r,tasks).sort(byDue)}
function isLate(t){return !!t.due_date&&t.due_date<MM.today()}
function dueTasks(){return tasks.filter(function(t){return t.status==='doing'||(!!t.due_date&&t.due_date<=MM.today())}).sort(byDue)}
function doneSince(days,r){var t=Date.now()-days*864e5,l=doneTasks.filter(function(x){return x.completed_at&&new Date(x.completed_at)>t});return r&&!r.ceo?inRoom(r,l):l}
var plural=HUB.plural;
function curPb(id){return pbs.filter(function(p){return p.room===id&&p.is_current})[0]}
function lastReviewDays(id){var rv=docs.filter(function(d){return d.kind==='review'&&(!id||id==='ceo'||d.room===id)});if(!rv.length)return null;var m=rv.reduce(function(a,d){return d.created_at>a?d.created_at:a},'');return Math.floor((Date.now()-new Date(m))/864e5)}
/* what hub.js may ask for */
function data(){return {rooms:ROOMS,ceo:CEO,docs:docs,tasks:tasks,room:room,isLate:isLate,due:dueTasks,tasksOf:roomTasks,playbook:curPb,visitors:visitsSince,reviewDays:lastReviewDays,
  roomOf:function(t){return ROOMS.filter(function(r){return has(r,t.list_name)})[0]},done:function(n){return doneSince(n)},doneOf:function(r){return inRoom(r,doneTasks)},plural:plural,late:function(){return tasks.filter(isLate).sort(byDue)},visits:function(){return visits},contacts:function(){return contacts},notes:function(){return notes},tick:HUB.tick,dot:HUB.dot}}

/* the framed quote in the CEO Office, a new one every day */
var QUOTES=[['You do not rise to the level of your goals. You fall to the level of your systems.','James Clear'],['The best way out is always through.','Robert Frost'],['Chance favors only the prepared mind.','Louis Pasteur'],['It is not that we have a short time to live, but that we waste a lot of it.','Seneca'],['What we fear doing most is usually what we most need to do.','Tim Ferriss'],['He who has a why to live for can bear almost any how.','Friedrich Nietzsche']];

/* ---------- the office ---------- */
function shell(){
  document.body.classList.add('brain');
  var d=new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'});
  root.innerHTML='<div class="office"><header class="bn"><a class="brand" href="/FMMM"><span class="dot"></span><em>Murtaza AI Automation</em></a><span class="ses" id="ses" hidden></span><span class="sub">'+esc(d)+'</span><button class="pbt" id="pbt"><span>Go or add</span><kbd>Ctrl K</kbd></button>'+
    '<details class="menu"><summary>Menu</summary><div><button data-go="today">Today</button><button data-go="clients">Clients</button><button data-go="planner">Planner 2027</button><button data-go="projects">Projects</button><button data-go="docs">Documents</button><button id="nb">Messages</button><button id="vb">Visitors</button><button id="rp">Repeating tasks</button><button id="gd">How it works</button><button id="tm">Team</button><button id="pr">Playbook prompt</button><button id="th">'+(isNight()?'Switch to day':'Switch to night')+'</button><button id="so">Sign out</button></div></details></header>'+
    '<div class="stage"><canvas id="sc" aria-hidden="true"></canvas><section class="rcard" id="rc" aria-label="This room" hidden></section></div>'+
    '<nav class="rbar" aria-label="Rooms">'+ROOMS.map(function(r){return '<button class="rb'+(r.ceo?' ceo':'')+'" data-r="'+r.id+'" style="--c:'+r.color+'"><i></i>'+esc(r.name)+'<b hidden></b></button>'}).join('')+'</nav></div>';
  document.getElementById('so').onclick=async function(){await sb.auth.signOut();MM.loginView()};
  document.getElementById('th').onclick=function(){phase=isNight()?'day':'night';var t=isNight()?'dark':'light';document.documentElement.setAttribute('data-theme',t);try{localStorage.setItem('theme',t)}catch(e){}this.textContent=isNight()?'Switch to day':'Switch to night';if(scene)scene.setPhase(phase)};
  document.getElementById('pbt').onclick=FLOW.palette;FLOW.bar();
  document.getElementById('nb').onclick=notesWin;document.getElementById('vb').onclick=visitorsWin;document.getElementById('rp').onclick=FLOW.repeatWin;document.getElementById('gd').onclick=FLOW.guideWin;
  document.getElementById('tm').onclick=function(){TEAM.open({sb:sb,win:win,rooms:ROOMS})};
  document.getElementById('pr').onclick=promptDialog;
  var mn=root.querySelector('.menu');mn.querySelectorAll('[data-go]').forEach(function(b){b.onclick=function(){show(b.dataset.go)}});
  root.querySelectorAll('.rb').forEach(function(c){c.onclick=function(){pick(c.dataset.r)}});
  /* a phone needs a moment to build the 3D office, so a page that was asked for (#today) comes first */
  if(HUB.valid(data(),location.hash.slice(1))){var o=root.querySelector('.office');paintBadges();sync();setTimeout(function(){if(o.isConnected)build()},80)}
  else{build();sync()}
}
/* the 3D office, or the same rooms as pictures when the browser gives no 3D. Never an empty page because of an error in the drawing */
function office(opt){
  var st=root.querySelector('.stage'),s=null;try{s=window.BrainScene&&BrainScene(st,ROOMS,opt)}catch(e){console.error(e)}
  if(s)return s;fresh3D();return window.BrainStill?BrainStill(st,ROOMS,opt):null}
/* a clean stage: a canvas whose graphics were lost cannot be used again */
function fresh3D(){var st=root.querySelector('.stage'),rc=document.getElementById('rc');st.className='stage';st.innerHTML='<canvas id="sc" aria-hidden="true"></canvas>';st.appendChild(rc)}
var losses=[],lostT=0;
/* the graphics stopped while the office was open: build it again where you were. Three times in five minutes and it stays with the pictures, until you ask */
function lost(){
  if(lostT)return;var was=scene;losses=losses.filter(function(t){return Date.now()-t<3e5});losses.push(Date.now());
  lostT=setTimeout(function(){lostT=0;if(scene&&scene===was)again(losses.length>2)},900)}
function again(pictures){
  if(!root.querySelector('.office:not(.member)'))return;if(!window.THREE&&!pictures)return location.reload();
  var id=cur||(scene&&scene.inside())||CEO.id;if(scene)try{scene.destroy()}catch(e){}scene=null;fresh3D();
  if(pictures){var b=window.BrainScene;window.BrainScene=null;build(id);window.BrainScene=b}else build(id);
  if(!view){cur=id;paintCard()}}
function build(at){
  scene=office({lite:true,quote:QUOTES[Math.floor(Date.now()/864e5)%QUOTES.length],reduced:MM.REDUCED,phase:phase,onPick:pick,onHot:openScreen,computer:'Open the computer',screens:screens,draw:HUB.draw,data:data,onLost:lost,again:again});
  window.brainScene=scene;
  paintBadges();
  if(!scene)root.querySelector('.office').classList.add('flat');
  else{scene.start();if(at)scene.enter(at,function(){});else go(CEO.id);if(document.fonts)document.fonts.ready.then(function(){if(scene)scene.repaint()})}
  if(scene&&view)scene.pause();
}
/* the sky follows the real clock when you arrive; the menu changes it */
var phase=(function(h){return h>=5&&h<9?'dawn':h>=9&&h<17?'day':h>=17&&h<20?'dusk':'night'})(new Date().getHours());
function isNight(){return phase==='night'||phase==='dusk'}
function paintBadges(){var b={},l={};ROOMS.forEach(function(r){var t=r.ceo?dueTasks():roomTasks(r);b[r.id]=t.length;l[r.id]=t.some(isLate)});if(scene)scene.setBadges(b,l);
  root.querySelectorAll('.rb').forEach(function(c){var n=b[c.dataset.r],e=c.querySelector('b');e.hidden=!n;e.textContent=n||'';e.className=l[c.dataset.r]?'late':''})}
/* walk into a room. Without 3D the rooms are buttons, and a button opens the screen of that room */
function go(id,then){if(!scene){show(home(id));return}closeSheet();cur=null;paintCard();scene.enter(id,then||function(){});cur=id;paintCard()}
/* a room with files opens them full screen as soon as you are inside. Closing them leaves you in the room */
function pick(id){if(!room(id).files)return go(id);if(!scene)return openFiles(id);FILES.expand();go(id,function(){setTimeout(function(){if(cur===id&&!view)show('files-'+id)},350)})}
function openFiles(id){FILES.expand();show('files-'+id)}
function home(id){return id===CEO.id?'today':'p-'+id}
function toOffice(){closeSheet();cur=null;paintCard();scene.leave()}

/* ---------- inside a room ---------- */
/* the screens on the wall: key, middle, height of the middle, width, height, and how sharp */
function screens(id,tall){var w=tall?1.28:1.76,x=tall?1.35:1.86;return id===CEO.id?[{k:'today',x:-x,label:'Today'},{k:'planner',x:0,label:'Planner 2027'},{k:'clients',x:x,label:'Clients'}].map(function(s){return Object.assign(s,{y:2.1,w:w,h:1.1,px:Math.round(w*500)})}):
  [{k:'board',x:tall?-.86:-.72,y:2.02,w:tall?2.24:2.56,h:1.16,px:tall?1090:1240,label:'Open this project'},{k:'playbook',x:tall?.96:1.42,y:2.02,w:tall?1.28:1.5,h:1.16,px:tall?650:760,label:'Playbook'}]}
function openScreen(k){
  if(!cur||view)return;var id=cur,to=id===CEO.id?(k==='computer'?'today':k):'p-'+id+(k==='board'?'.tasks':k==='playbook'?'.playbook':'');
  scene.look(k,function(){show(to)})}
/* at most three buttons in a room. The screens on the wall can be clicked too */
function paintCard(){
  var el=document.getElementById('rc');if(!el)return;el.hidden=!cur;if(!cur){el.innerHTML='';return}
  var r=room(cur),l=r.ceo?dueTasks():roomTasks(r),n=l.filter(isLate).length,nx=r.ceo&&FLOW.three(data())[0]||l[0],sp=r.ceo?'':FLOW.stopped(r.id);
  el.style.setProperty('--c',r.color);
  el.innerHTML='<h2>'+esc(r.name)+'</h2><p>'+(l.length?plural(l.length,r.ceo?'task':'open task')+(r.ceo?' for today':'')+(n?', '+n+' late':'')+'. '+(sp?'You stopped at: '+esc(sp.length>90?sp.slice(0,88)+'…':sp):'Next: '+esc(nx.title)):r.ceo?'Nothing due today.':'No open tasks here.')+'</p>'+
    '<button class="btn full" data-k="computer">Open the computer</button><div class="go">'+(r.ceo?'<button class="btn ghost" data-k="planner">Planner 2027</button>':r.files?'<button class="btn ghost" data-k="files">Open the files</button>':'<button class="btn ghost" id="sw">Start working</button>')+'<button class="btn ghost" id="of">All rooms</button></div>';
  el.querySelectorAll('[data-k]').forEach(function(b){b.onclick=function(){b.dataset.k==='files'?openFiles(r.id):openScreen(b.dataset.k)}});
  el.querySelector('#of').onclick=toOffice;var c=el.querySelector('#sw');if(c)c.onclick=function(){FLOW.start(r.id)}}

/* ---------- the big screens ----------
   The open page is in the address (#today, #planner, #projects, #docs, #p-bbb, #p-bbb.tasks, #files-gwadar), so the back button closes it and it can be bookmarked */
function show(v){if(view===v)return;if(view)history.replaceState(history.state,'','#'+v);else history.pushState({hub:true},'','#'+v);sync()}
function sync(){
  var v=location.hash.slice(1),H=data();if(!root.querySelector('.office:not(.member)'))return;flush();
  if(HUB.valid(H,v)){if(v!==view)closeSheet();var was=view;view=v;paintHub(v!==was);if(scene)scene.pause();return}
  if(view)shut()}
function closeHub(){if(history.state&&history.state.hub)history.back();else{history.replaceState(null,'',location.pathname+location.search);sync()}}
function shut(){ /* back to the room of the project you were looking at */
  var id=HUB.split(view)?HUB.split(view).id:FILES.room(view)||null,e=document.getElementById('hub');view=null;closeSheet();FILES.leave();if(e)e.remove();PLAN.reset();
  if(!scene)return;scene.resume();if(id&&id!==cur||!scene.inside())go(id||CEO.id);else{scene.back();paintCard()}}
/* the planner lines save when you leave them. The back button and switching apps do not count as leaving, so save them here */
function flush(){var a=document.activeElement;if(a&&a.dataset&&a.dataset.pli&&a.type!=='range'&&a.value!==a.defaultValue){PLAN.change(a);a.defaultValue=a.value}}
/* half-typed text in the add box and the brain dump survives another page, and Android closing the tab */
var DRAFT=['hq','pl-dump'];
function draftKey(q){return 'brain-draft:'+q.id+':'+(q.form&&q.form.dataset.add||'')}
function draft(q){try{if(q.value.trim())sessionStorage.setItem(draftKey(q),q.value);else sessionStorage.removeItem(draftKey(q))}catch(x){}}
function hintNow(q){document.getElementById('hh').innerHTML=FLOW.hint(data(),q.form.dataset.add,q.value)}
function drafts(e,put){DRAFT.forEach(function(k){var q=e.querySelector('#'+k);if(!q)return;if(!put)return draft(q);try{if(!q.value)q.value=sessionStorage.getItem(draftKey(q))||''}catch(x){}if(k==='hq'&&q.value)hintNow(q)})}
function paintHub(fresh){
  var e=document.getElementById('hub');if(!e){e=document.createElement('div');e.className='hubs';e.id='hub';e.onclick=hubClick;e.onsubmit=function(x){x.preventDefault();x.target.dataset.plf?PLAN.submit(x.target):addTask(x)};e.onchange=function(x){if(x.target.dataset.pli)PLAN.change(x.target)};e.onpointerdown=PLAN.down;e.oninput=function(x){if(DRAFT.indexOf(x.target.id)>-1)draft(x.target);if(x.target.id==='hq')hintNow(x.target)};root.querySelector('.office').appendChild(e)}
  /* the files keep their own screen: a refresh of the data does not touch them */
  if(FILES.valid(view)){if(fresh)FILES.mount(e,view);return}FILES.leave();
  var m=e.querySelector('main'),n=e.querySelector('nav'),y=m&&!fresh?m.scrollTop:0,ny=n?n.scrollTop:0,nx=n?n.scrollLeft:0,typed={},f=fresh?null:document.activeElement&&document.activeElement.id,g=e.querySelector('.pgrid'),gy=g?[g.scrollLeft,g.scrollTop]:[0,44];
  if(!fresh)e.querySelectorAll('input[id],textarea[id]').forEach(function(q){if(q.value!==q.defaultValue)typed[q.id]=[q.defaultValue,q.value]});
  drafts(e);e.innerHTML=HUB.page(view,data());e.querySelector('main').scrollTop=y;n=e.querySelector('nav');n.scrollTop=ny;n.scrollLeft=nx;
  /* keep what you were still typing, unless the saved text changed meanwhile */
  Object.keys(typed).forEach(function(k){var q=document.getElementById(k);if(q&&q.type!=='range'&&q.defaultValue===typed[k][0])q.value=typed[k][1]});drafts(e,true);if(f){f=document.getElementById(f);if(f)f.focus({preventScroll:true})}
  g=e.querySelector('.pgrid');if(g){var td=g.querySelector('.pcol.on');g.scrollLeft=fresh&&td?td.offsetLeft-60:gy[0];g.scrollTop=gy[1]}
  if(fresh){var nv=e.querySelector('nav .on'),on=e.querySelector('.rt .on')||nv;if(nv)nv.scrollIntoView({block:'nearest',inline:'nearest'});if(on){on.focus({preventScroll:true});on.scrollIntoView({block:'nearest',inline:'nearest'})}}}
function hubClick(e){
  if(PLAN.spot(e))return;
  /* a link from one document to another page of the office stays in this tab */
  var a=e.target.closest('a[href*="/brain#"]'),to=a&&a.hash.slice(1);if(to&&HUB.valid(data(),to)){e.preventDefault();show(to);return}
  var b=e.target.closest('button');if(!b)return;var d=b.dataset;
  if('close' in d)closeHub();else if(d.files)openFiles(d.files);else if(d.go)show(d.go);else if(d.done)finish(d.done,b);else if('visitors' in d)visitorsWin();else if('notes' in d)notesWin();else if(d.read)readNote(d.read,b);
  else if(d.list)listWin.apply(null,d.list.split(':'));else if(/^link:/.test(d.new||''))linkDialog(d.new.slice(5));else if(d.new)docDialog(d.new.split(':')[0],null,d.new.split(':')[1]);
  else if(d.edit){var x=docs.filter(function(q){return q.id===d.edit})[0];docDialog(x.kind,x,x.room)}
  else if(d.pb)playbookWin(d.pb);else if(d.pbnew)playbookDialog(d.pbnew);
  else if(d.fl)FLOW.click(d.fl);else if(d.sd)STUDIO.click(d.sd);else if(d.pl)PLAN.click(d.pl);else if(d.pp)PAPERS.click(d.pp,b)}
async function addTask(e){
  var f=e.target,s=f.elements.title.value.trim(),b=f.querySelector('button');
  if(!s){f.elements.title.focus();return toast('Write what needs doing first.')}
  if(FLOW.person(s)){FLOW.add(FLOW.person(s));return}
  var o=FLOW.route(data(),s);if(f.dataset.add){o.room=room(f.dataset.add)}if(!o.day&&!o.rule)o.day=MM.today();
  b.disabled=true;await FLOW.quick(o);b.disabled=false}
/* the task goes in this project's own category. If it has none yet, make one */
async function putTask(r,title,due){
  var q=await sb.from('todo_lists').select('name'),have=(q.data||[]).filter(function(l){return has(r,l.name)})[0],name=have?have.name:r.name;
  var x=q.error?q:have?{}:await sb.from('todo_lists').insert({name:name,sort_order:1000+q.data.length});
  if(!x.error)x=await sb.from('todo_tasks').insert({title:title,list_name:name,bucket:!due?'later':due>MM.addDays(1)?'week':'sprint',due_date:due,priority:2});
  return !x.error}
var ctx={home:home,put:putTask,sb:function(){return sb},data:data,show:show,refresh:refresh,paint:function(){if(view)paintHub();if(scene)scene.repaint()},
  task:async function(title,due,quiet){var ok=await putTask(CEO,title,due);if(!quiet){if(ok)await refresh();else toast('Could not save the task. Try again.')}return ok}};PLAN.init(ctx);FLOW.init(ctx);STUDIO.init(ctx);PAPERS.init(ctx);FILES.init(Object.assign({close:closeHub},ctx));
async function finish(id,b){
  var t=tasks.filter(function(x){return x.id===id})[0];if(!t)return;b.disabled=true;
  var q=b.getBoundingClientRect(),was={status:t.status,completed_at:null,progress:t.progress||0,tracked_seconds:t.tracked_seconds||0,timer_started_at:t.timer_started_at};
  var x=await sb.from('todo_tasks').update(Object.assign({status:'done',completed_at:new Date().toISOString(),progress:0},MM.stopPatch(t))).eq('id',id);
  if(x.error){b.disabled=false;return toast('Could not save. Try again.')}
  MM.burst(q.left+13,q.top+13);await refresh();
  toast('Done: '+esc(t.title)+' <button class="undo" id="un">Undo</button>',7000);
  var u=document.getElementById('un');if(u)u.onclick=async function(){u.disabled=true;var y=await sb.from('todo_tasks').update(was).eq('id',id);if(y.error)return toast('Could not undo. Change it on the task board.');await refresh();toast('Back on the list')}}

/* ---------- windows on top ---------- */
function win(title,html,tools){
  closeSheet(true);var s=document.createElement('div');s.id='sheet';s.className='sheet';s.onclick=function(e){if(e.target===s)closeSheet()};
  s.innerHTML='<div class="win" role="dialog" aria-label="'+esc(title)+'"><div class="tb"><span>'+esc(title)+'</span><button data-x>Close ✕</button></div><div class="wb">'+(tools||'')+html+'</div></div>';
  root.querySelector('.office').appendChild(s);s.querySelector('[data-x]').onclick=function(){closeSheet()};return s.firstChild}
function closeSheet(keep){var e=document.getElementById('sheet');if(e)e.remove();if(!keep)reopen=null}
/* messages from people with a login: new ones also stand on Today */
async function readNote(id,b){b.disabled=true;var r=await sb.from('office_notes').update({read_at:new Date().toISOString()}).eq('id',id);if(r.error){b.disabled=false;return toast('Could not save. Try again.')}await readNotes();paintHub();if(reopen===notesWin)notesWin()}
async function notesWin(){
  reopen=notesWin;var r=await readNotes();if(r.error)toast('Could not load the messages. Try again.');if(reopen!==notesWin)return;
  var w=win('Messages',notes.length?'<ul class="items">'+notes.map(function(n){return '<li><div class="it"><b>'+esc(HUB.from(n))+(n.read_at?'':' (new)')+'</b><small>'+esc(MM.ago(n.created_at))+'</small><p class="nbody">'+esc(n.body)+'</p></div>'+(n.read_at?'':'<button class="ed" data-read="'+esc(n.id)+'">Mark read</button>')+'<button class="ed" data-del="'+esc(n.id)+'">Delete</button></li>'}).join('')+'</ul>':'<p class="empty">No messages yet. People you gave a login can write to you when they walk into your office.</p>');
  w.querySelectorAll('[data-read]').forEach(function(b){b.onclick=function(){readNote(b.dataset.read,b)}});
  w.querySelectorAll('[data-del]').forEach(function(b){b.onclick=async function(){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete';return}b.disabled=true;var x=await sb.from('office_notes').delete().eq('id',b.dataset.del);if(x.error){b.disabled=false;return toast('Could not delete.')}notesWin();await readNotes();paintHub()}})}
/* the visitor book, newest first */
async function visitorsWin(){
  reopen=visitorsWin;await Promise.all([readVisits(),readContacts()]).then(function(r){if(r[0].error||r[1].error)toast('Could not load the visitors. Try again.')});if(reopen!==visitorsWin)return;
  win('Visitors'+(visits.length?': '+(visits.length>499?'last 500':visits.length):''),(contacts.length?'<h3>Asked you to write</h3><ul class="items">'+contacts.map(function(q){var u=FLOW.reach(q.contact);return '<li><div class="it"><b>'+esc(q.name)+'</b><small>'+(u?'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(q.contact)+'</a>':esc(q.contact))+(q.process?' · '+esc(q.process):'')+' · '+esc(MM.ago(q.created_at))+'</small></div></li>'}).join('')+'</ul><h3>Everyone who visited</h3>':'')+(visits.length?'<ul class="items">'+visits.map(function(v){var r=v.room&&room(v.room);return '<li><div class="it"><b>'+esc(v.name)+'</b><small>'+esc(new Date(v.visited_at).toLocaleString(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}))+(r?' · came straight to '+esc(r.name):'')+'</small></div></li>'}).join('')+'</ul>':
    '<p class="empty">No visitors yet. Everyone who enters their name at murtazamustafa.vercel.app/office appears here.</p>'))}
async function playbookWin(id,ver){
  var me=reopen=function(){playbookWin(id,ver)};
  var all=pbs.filter(function(p){return p.room===id}).sort(function(a,b){return b.version-a.version});
  var p=ver?all.filter(function(x){return x.version===ver})[0]:all[0];if(!p){return playbookDialog(id)}
  if(p.body===undefined){var o=await sb.from('brain_playbooks').select('id,body').eq('id',p.id);if(reopen!==me)return;if(o.error||!o.data.length){toast('Could not load that version. Try again.');return playbookWin(id)}keepBodies(o.data);p.body=bodies[p.id]}
  var w=win((p.title||'Playbook')+' · v'+p.version+(p.is_current?' (current)':' (older)'),md(p.body),
    '<div class="wtools"><button class="btn" id="pn">Replace with new text</button><button class="btn ghost" id="pe">Edit this text</button>'+
    (all.length>1?'<select class="btn ghost" id="pv" aria-label="Version">'+all.map(function(x){return '<option value="'+x.version+'"'+(x.version===p.version?' selected':'')+'>v'+x.version+' · '+esc(MM.ago(x.created_at))+(x.is_current?' · current':'')+'</option>'}).join('')+'</select>':'')+'</div>');
  w.querySelector('#pn').onclick=function(){playbookDialog(id)};
  w.querySelector('#pe').onclick=function(){playbookDialog(id,p)};
  var s=w.querySelector('#pv');if(s)s.onchange=function(){playbookWin(id,+s.value)}}
function listWin(kind,scope){
  reopen=function(){listWin(kind,scope)};
  var cfg=KIND[kind],all=scope==='*';
  var list=docs.filter(function(d){return d.kind===kind&&(all||d.room===scope)}).sort(function(a,b){return (a.status==='done')-(b.status==='done')||String(a.due_date||'9999').localeCompare(String(b.due_date||'9999'))||a.created_at.localeCompare(b.created_at)});
  if(kind==='review'||kind==='note')list.sort(function(a,b){return b.created_at.localeCompare(a.created_at)});
  var w=win(cfg.label+(all?' · all rooms':''),
    (list.length?'<ul class="items">'+list.map(function(d){return '<li class="'+(d.status==='done'?'done':'')+'">'+(cfg.check?'<button class="ck'+(d.status==='done'?' on':'')+'" data-k="'+d.id+'" aria-label="Mark done"><svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></button>':'')+
      '<div class="it"><b>'+esc(d.title||'(no title)')+'</b><small>'+(all?esc(room(d.room)?room(d.room).name:d.room)+' · ':'')+esc(d.due_date?'due '+MM.fmt(d.due_date):new Date(d.created_at).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}))+'</small>'+(d.body?'<div class="md-wrap">'+md(d.body)+'</div>':'')+'</div><button class="ed" data-e="'+d.id+'">Edit</button></li>'}).join('')+'</ul>':'<p class="empty">'+esc(cfg.empty)+'</p>'),
    '<div class="wtools"><button class="btn" id="ad">+ Add</button></div>');
  w.querySelector('#ad').onclick=function(){docDialog(kind,null,scope)};
  w.querySelectorAll('[data-e]').forEach(function(b){b.onclick=function(){docDialog(kind,docs.filter(function(d){return d.id===b.dataset.e})[0],scope)}});
  w.querySelectorAll('[data-k]').forEach(function(b){b.onclick=async function(){var d=docs.filter(function(x){return x.id===b.dataset.k})[0],ns=d.status==='done'?'open':'done';
    var r=await sb.from('brain_docs').update({status:ns}).eq('id',d.id);if(r.error)return toast('Could not save. Try again.');d.status=ns;if(ns==='done'&&!MM.REDUCED){var q=b.getBoundingClientRect();MM.burst(q.left+13,q.top+13)}refresh()}})}

/* ---------- dialogs ---------- */
async function refresh(){if(!await load())return;var w=root.querySelector('#sheet .wb'),y=w?w.scrollTop:0;paintBadges();if(scene)scene.repaint();if(cur)paintCard();if(view)paintHub();if(reopen){reopen();w=root.querySelector('#sheet .wb');if(w)w.scrollTop=y}}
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
/* a link is a note of that room with only the address in it (hub.js, links) */
function linkDialog(id){
  MM.dialog('Add a link',MM.field('Name','<input name="title" maxlength="80" placeholder="For example: Supplier list">')+MM.field('Address','<input name="url" type="url" inputmode="url" maxlength="2000" placeholder="https://">'),{onsave:async function(v){
    var u=(v.url||'').trim();if(!v.title)return 'Give it a name.';if(!/^https:\/\/\S+$/.test(u))return 'Paste the whole address. It starts with https://';
    var r=await sb.from('brain_docs').insert({room:id,kind:'note',title:v.title,body:u,due_date:null});if(r.error)return 'Could not save. Try again.';await refresh();toast('Saved')}})}
function playbookDialog(id,p){
  var r=room(id);
  var inner=MM.field('Title','<input name="title" maxlength="200" value="'+esc(p?p.title:r.name+' playbook')+'">')+
    MM.field('Playbook (Markdown)','<textarea name="body" class="bigtext" rows="12" placeholder="Paste the playbook your Claude project wrote, or choose a file below.">'+esc(p?p.body:'')+'</textarea>','Saving keeps the older version. You can open it again from the version menu.')+
    MM.field('Or upload a file (.md or .txt)','<input type="file" id="pf" accept=".md,.markdown,.txt,text/plain,text/markdown">');
  var d=MM.dialog(p?'Edit playbook':'Add playbook',inner,{cls:'wide',save:'Save as new version',
    onsave:async function(v){
      if(!v.body||v.body.length<20)return 'Paste or upload the playbook first.';
      var x=await sb.rpc('brain_save_playbook',{p_room:id,p_title:v.title,p_body:v.body,p_source:'web'});
      if(x.error)return 'Could not save the playbook. Try again.';reopen=function(){playbookWin(id)};await refresh();toast('Playbook saved')}});
  d.querySelector('#pf').onchange=function(e){var f=e.target.files[0];if(!f)return;if(f.size>2e6)return toast('That file is too big.');f.text().then(function(t){d.querySelector('[name=body]').value=t;var ti=d.querySelector('[name=title]');var h=t.match(/^#\s+(.+)$/m);if(h)ti.value=h[1].slice(0,200)})}}
async function promptDialog(){
  var t='';try{t=await (await fetch('/brain/playbook-prompt.md')).text()}catch(e){}
  if(!t){toast('Could not load the prompt.');return}
  var d=MM.dialog('Playbook prompt','<p class="hint">Paste this into each of your other Claude projects. It writes the playbook and saves it here.</p><textarea class="promptbox" readonly>'+esc(t)+'</textarea><p><button type="button" class="btn" id="cp">Copy the prompt</button></p>',{cls:'wide',save:false});
  d.querySelector('#cp').onclick=async function(){try{await navigator.clipboard.writeText(t);toast('Copied')}catch(e){var a=d.querySelector('textarea');a.select();document.execCommand('copy');toast('Copied')}}}

/* back after a while, or on another day: Claude, the phone or the task page may have changed things */
document.addEventListener('visibilitychange',async function(){
  if(document.hidden)flush();
  if(document.hidden||!scene&&!view||Date.now()-loadedAt<12e4||document.querySelector('dialog[open]')||!root.querySelector('.office:not(.member)'))return;
  var d=root.querySelector('.bn .sub');if(d)d.textContent=new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'});await refresh();FLOW.bar();FLOW.runRepeats()});
window.addEventListener('popstate',sync);
document.addEventListener('click',function(e){var m=document.querySelector('.menu[open]');if(m&&!m.querySelector('summary').contains(e.target))m.open=false});
document.addEventListener('keydown',function(e){
  if(e.key!=='Escape'||document.querySelector('dialog[open]'))return;
  if(document.getElementById('sheet'))closeSheet();else if(view)closeHub();else if(cur&&scene&&!scene.isBusy())toOffice()});

/* ---------- start ---------- */
MM.init({
  login:{label:'Murtaza\'s office',title:'Murtaza AI Automation',text:'Every project in one 3D office. Write your name or email to walk in.',note:'<p class="lnote">Visiting? <a href="/office">Take the demo tour</a>.</p>'},
  door:DOOR.view,
  /* the old visitor login, handed out before visitors only had to give a name, still leads to the demo */
  guest:function(u,p){if(u!=='demo'||p!=='126')return false;location.href='/office';return true},
  /* signed in, but not one of the couple: a hired person with an open login, or nobody */
  other:async function(uid,c){var r=await c.from('office_members').select('name,username,room,study,code_until').eq('user_id',uid).maybeSingle();if(r.error||!r.data)return false;await MEMBER.hire(c,r.data);return true},
  leave:function(){MEMBER.leave();document.body.classList.remove('brain');cur=view=reopen=null;if(scene)scene.destroy();scene=null},
  ready:async function ready(){
    sb=MM.sb;
    /* everyone else gets their own office. Nothing of the owner is asked for */
    if(MM.me.user_id!==OWNER)return MEMBER.partner(sb);
    if(scene)scene.destroy();scene=null;view=null;
    /* never show an empty office because the connection failed */
    if(!await load())return MM.retryView(ready);shell();FLOW.arrive();FLOW.runRepeats()}
});
})();
