/* The office for people who are not the owner. Loaded with /brain, started by brain.js after login.
   MEMBER.partner(sb): Fatema's own room, planner and the things shared as a couple. The other rooms can be walked into, their boards stay empty.
   MEMBER.hire(sb, line): one room of one hired person, with only the tasks given to them.
   This page never asks for the owner's data. What really keeps it closed are the rules in the database (see README.md, "Who sees what"). */
window.MEMBER=(function(){
var esc=MM.esc,root=MM.root,toast=MM.toast,YEAR=2027;
var sb,scene=null,rooms=[],ROOM=null,cur=null,view=null,kind=null;
var tasks=[],doneT=[],docs=[],lists=[],goals=[],logs=[],works=[],exs=[],his=null;
function plural(n,w){return n+' '+w+(n===1?'':'s')}
function isLate(t){return !!t.due_date&&t.due_date<MM.today()}
function byDue(a,b){return String(a.due_date||'9999').localeCompare(String(b.due_date||'9999'))||MM.az(a.title,b.title)}
function due(){return tasks.filter(function(t){return t.status==='doing'||(!!t.due_date&&t.due_date<=MM.today())}).sort(byDue)}
function done(days){var c=Date.now()-days*864e5;return doneT.filter(function(t){return new Date(t.completed_at)>c})}
function err(){toast('Could not save. Try again.')}
function el(id){return document.getElementById(id)}
function card(title,side,body,cls){return '<section class="hc '+(cls||'')+'"><div class="ht"><h2>'+title+'</h2>'+(side?'<span>'+side+'</span>':'')+'</div>'+body+'</section>'}
function dot(c){return '<i class="hd" style="--c:'+c+'"></i>'}
/* the top bar of both kinds */
function bar(items){return '<header class="bn"><span class="brand"><span class="dot"></span>'+esc(ROOM.name)+'</span><details class="menu"><summary>Menu</summary><div>'+items+'<button id="mpw">Change password</button><button id="mso">Sign out</button></div></details></header>'}
function barClicks(){
  el('mso').onclick=async function(){await sb.auth.signOut();location.replace('/brain')};
  el('mpw').onclick=function(){MM.dialog('Change password',MM.field('New password','<input name="a" type="password" autocomplete="new-password" minlength="10">','At least 10 characters. Use one that you use nowhere else.')+MM.field('Once more','<input name="b" type="password" autocomplete="new-password">'),{onsave:async function(v){
    if(v.a.length<10)return 'Use at least 10 characters.';if(v.a!==v.b)return 'The two are not the same.';
    var r=await sb.auth.updateUser({password:v.a});if(r.error)return 'Could not change it. Sign out, sign in and try again.';toast('Password changed')}})}}

/* ================= Fatema ================= */
async function load(){
  var r=await Promise.all([
    sb.from('todo_tasks').select('id,title,list_name,due_date,status,priority,progress,tracked_seconds,timer_started_at').neq('status','done'),
    sb.from('todo_tasks').select('id,title,list_name,status,completed_at').eq('status','done').gte('completed_at',new Date(Date.now()-60*864e5).toISOString()).order('completed_at',{ascending:false}),
    sb.from('brain_docs').select('*').eq('room',ROOM.id).order('created_at'),
    sb.from('todo_lists').select('name').order('name'),
    sb.from('couple_goals').select('id,title,unit,target,target_date,mode').order('sort_order'),
    sb.from('couple_goal_logs').select('id,goal_id,user_id,amount,log_date'),
    sb.from('couple_workouts').select('user_id,workout_date').gte('workout_date',MM.addDays(-60)),
    sb.from('couple_exercises').select('user_id,name,mode,amount,sets').order('sort_order'),
    sb.rpc('office_partner_done',{tz:MM.TZ}),PLAN.load(sb)]);
  if(r.slice(0,9).some(function(x){return x.error})){toast('Could not load everything. Reload the page.');if(r[0].error)return false}
  tasks=r[0].data||[];doneT=r[1].data||[];docs=r[2].data||[];lists=(r[3].data||[]).map(function(l){return l.name});goals=r[4].data||[];logs=r[5].data||[];works=r[6].data||[];exs=r[7].data||[];his=r[8].error?null:r[8].data;return true}
/* what the planner and the wall screens may ask for: only their own things */
function data(){return {rooms:[],ceo:ROOM,docs:docs,tasks:tasks,room:function(){return ROOM},isLate:isLate,due:due,tasksOf:function(){return tasks},playbook:function(){return null},visitors:function(){return 0},reviewDays:function(){return null},
  roomOf:function(t){return {id:'',name:t.list_name,color:ROOM.color}},done:done,doneOf:function(){return doneT},plural:plural,couple:sums()}}
function sum(g,uid){return logs.reduce(function(a,l){return l.goal_id===g.id&&(!uid||l.user_id===uid)?a+Number(l.amount):a},0)}
function people(){return [MM.me].concat(MM.partner?[MM.partner]:[])}
function moved(uid,k){return works.some(function(w){return w.user_id===uid&&w.workout_date===k})}
function inRow(uid){var n=0,k=moved(uid,MM.today())?0:-1;while(moved(uid,MM.addDays(k))){n++;k--}return n}
function sums(){return {goals:goals.map(function(g){return {t:g.title,n:sum(g),of:Number(g.target)||0}}),ex:people().map(function(p){return {name:p.user_id===MM.me.user_id?'You':p.display_name,on:moved(p.user_id,MM.today()),row:inRow(p.user_id)}}),his:his}}
function hisName(){return MM.partner?MM.partner.display_name:'Murtaza'}

function row(t){return '<li><button class="hk" data-done="'+esc(t.id)+'" aria-label="Mark done: '+esc(t.title)+'"><svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></button><div><b>'+esc(t.title)+'</b><small>'+esc(t.list_name+(t.status==='doing'?', in progress':''))+'</small></div>'+(t.due_date?'<span'+(isLate(t)?' class="late"':'')+'>'+esc(MM.fmt(t.due_date))+'</span>':'')+'</li>'}
function rows(l,empty){return l.length?'<ul class="hl">'+l.map(row).join('')+'</ul>':'<p class="he">'+empty+'</p>'}
function hisCard(){return '<div><b>'+(his===null?'–':his)+'</b>'+(his===1?'task':'tasks')+' '+esc(hisName())+' finished today</div>'}
function todayPage(){
  var d=due(),late=d.filter(isLate),now=d.filter(function(t){return !isLate(t)}),rest=tasks.filter(function(t){return d.indexOf(t)<0}).sort(byDue),g=goals[0];
  return '<header><h1>'+esc(new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'}))+'</h1></header>'+
    '<form class="ha" data-add><label for="ma">'+MM.greet()+', '+esc(MM.me.display_name)+'. What needs doing?</label><div><input id="ma" name="title" maxlength="200" autocomplete="off" placeholder="Write a task"><select name="list" aria-label="Category">'+(lists.length?lists:['Tasks']).map(function(n){return '<option>'+esc(n)+'</option>'}).join('')+'</select><select name="when" aria-label="When"><option value="0">Today</option><option value="1">Tomorrow</option><option value="7">In a week</option><option value="">No date</option></select><button>Add task</button></div><small>Only you can see your tasks.</small></form>'+
    '<div class="hs"><div><b>'+done(7).length+'</b>you finished in 7 days</div>'+hisCard()+(g?'<button data-go="together"><b>'+sum(g)+' of '+esc(Number(g.target))+'</b>'+esc(g.title)+', together</button>':'<button data-go="together"><b>Together</b>your shared goals</button>')+'</div>'+
    '<div class="hg">'+card('Today',now.length?String(now.length):'',rows(now,late.length?'Nothing else is due today.':'Nothing due today.'))+(late.length?card('Late',String(late.length),rows(late)):'')+card('Later',rest.length?plural(rest.length,'task'):'',rows(rest.slice(0,8),'Nothing waiting.')+'<a class="hb" href="/FMMM/tasks">Open the task board</a>')+'</div>'}
function togetherPage(){
  var c=sums(),mine=exs.filter(function(e){return e.user_id===MM.me.user_id});
  return '<header><h1>Together</h1></header><div class="hg">'+goals.map(function(g){var n=sum(g),of=Number(g.target)||0,left=Math.max(0,of-n),d=g.target_date?MM.diff(g.target_date):null;
    return card(esc(g.title),g.target_date?'By '+esc(new Date(g.target_date+'T00:00:00').toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'})):'','<div class="mbig"><b>'+n+'</b><span>'+(of?'of '+of+' ':'')+esc(g.unit||'')+'</span></div>'+(of?'<div class="mbar"><i style="width:'+Math.min(100,n/of*100)+'%"></i></div>':'')+
      '<ul class="hl">'+people().map(function(p){return '<li><div><b>'+(p.user_id===MM.me.user_id?'You':esc(p.display_name))+'</b></div><span>'+sum(g,p.user_id)+'</span></li>'}).join('')+'</ul>'+
      (of&&d>0?'<p class="he">'+(left?left+' to go. One every '+plural(Math.max(1,Math.floor(d/left)),'day')+' between you gets there in time.':'Alhamdulillah, the count is complete.')+'</p>':'')+'<button class="hb lit" data-one="'+esc(g.id)+'">I finished one</button>')}).join('')+
    card('Exercise','','<ul class="hl">'+c.ex.map(function(p){return '<li>'+dot(p.on?'#5C8A12':'#B1BABC')+'<div><b>'+esc(p.name)+'</b><small>'+(p.on?'Done today':'Not yet today')+'</small></div><span>'+plural(p.row,'day')+' in a row</span></li>'}).join('')+'</ul>'+
      (mine.length?'<h3>Your routine</h3><ul class="hl">'+mine.map(function(e){return '<li><div><b>'+esc(e.name)+'</b></div><span>'+(e.sets>1?e.sets+' × ':'')+(e.mode==='time'?(e.amount%60?e.amount+' sec':e.amount/60+' min'):e.amount+' times')+'</span></li>'}).join('')+'</ul>':'')+'<a class="hb" href="/FMMM#exercise">Open the exercise timer</a>')+
    card(esc(hisName())+' today','','<div class="mbig"><b>'+(his===null?'–':his)+'</b><span>'+(his===1?'task':'tasks')+' finished</span></div><p class="he">Only the number is shared.</p>')+'</div>'}
var VIEWS=['today','together'].concat(PLAN.views);
function page(){
  function a(k,t){return '<button data-go="'+k+'"'+(view===k||k==='planner'&&/^planner-/.test(view)?' class="on" aria-current="page"':'')+'><span>'+t+'</span></button>'}
  return '<nav aria-label="Pages"><button class="hx" data-close>← Back to the office</button>'+a('today','My day')+a('planner','My planner')+a('together','Together')+'</nav><main>'+(view==='today'?todayPage():view==='together'?togetherPage():PLAN.page(view,data()))+'</main>'}

/* the shared things, small, on the wall */
function drawTogether(c,w,h,H){
  var F='"Source Sans 3",system-ui,sans-serif',D='"Schibsted Grotesk",system-ui,sans-serif',q=H.couple,y=150;
  function t(s,x,yy,font,col,r){c.font=font;c.fillStyle=col;c.textAlign=r?'right':'left';c.fillText(s,x,yy)}
  c.textBaseline='alphabetic';c.fillStyle='#F2F0E9';c.fillRect(0,0,w,h);c.fillStyle='#0B3048';c.fillRect(0,0,w,92);t('Together',32,62,'700 46px '+D,'#F2F0E9');
  q.goals.slice(0,1).forEach(function(g){t(g.t,32,y,'600 36px '+D,'#0B3048');t(g.n+(g.of?' of '+g.of:''),w-32,y,'700 36px '+D,'#0B3048',1);if(g.of){c.fillStyle='#E3DFD2';c.beginPath();c.roundRect(32,y+20,w-64,22,11);c.fill();c.fillStyle='#0B3048';c.beginPath();c.roundRect(32,y+20,Math.max(22,(w-64)*Math.min(1,g.n/g.of)),22,11);c.fill()}y+=110});
  t('Exercise today',32,y,'600 32px '+D,'#0B3048');q.ex.forEach(function(p,i){t(p.name+': '+(p.on?'done':'not yet'),32,y+44+i*42,'600 29px '+F,p.on?'#3F6209':'#4A6474')});y+=44+q.ex.length*42+22;
  if(y<h-10&&q.his!==null)t(hisName()+' finished '+plural(q.his,'task')+' today',32,Math.min(y,h-24),'600 29px '+F,'#0B3048')}

/* ---- the office itself ---- */
function badges(){var l=due(),b={},x={};b[ROOM.id]=l.length;x[ROOM.id]=l.some(isLate);if(scene)scene.setBadges(b,x)}
function shell(){
  document.body.classList.add('brain');
  root.innerHTML='<div class="office member">'+bar('<button data-go="today">My day</button><button data-go="planner">My planner</button><button data-go="together">Together</button><button id="mfm">FMMM page</button>')+
    '<div class="stage"><canvas id="sc" aria-hidden="true"></canvas><section class="rcard" id="mrc" aria-label="This room" hidden></section></div>'+
    '<nav class="rbar" aria-label="Rooms">'+rooms.map(function(r){return '<button class="rb'+(r.ceo?' ceo':'')+'" data-r="'+r.id+'" style="--c:'+r.color+'"><i></i>'+esc(r.name)+'</button>'}).join('')+'</nav></div>';
  barClicks();el('mfm').onclick=function(){location.href='/FMMM'};
  root.querySelectorAll('.menu [data-go]').forEach(function(b){b.onclick=function(){show(b.dataset.go)}});
  root.querySelectorAll('.rb').forEach(function(b){b.onclick=function(){go(b.dataset.r)}});
  var h=new Date().getHours();
  scene=window.BrainScene&&BrainScene(root.querySelector('.stage'),rooms,{lite:true,me:'crochet:f',plate:MM.me.display_name.toUpperCase().slice(0,12),reduced:MM.REDUCED,phase:h>=5&&h<9?'dawn':h>=9&&h<17?'day':h>=17&&h<20?'dusk':'night',onPick:go,onHot:openScreen,screens:screens,draw:Object.assign({},HUB.draw,{together:drawTogether}),data:data});
  window.brainScene=scene;
  if(!scene)root.querySelector('.office').classList.add('flat');
  else{badges();scene.start();go(ROOM.id);if(document.fonts)document.fonts.ready.then(function(){if(scene)scene.repaint()})}
  sync()}
function screens(id,tall){if(id!==ROOM.id)return [];var w=tall?1.28:1.76,x=tall?1.35:1.86;return [{k:'today',x:-x,label:'My day'},{k:'planner',x:0,label:'My planner'},{k:'together',x:x,label:'Together'}].map(function(s){return Object.assign(s,{y:2.1,w:w,h:1.1,px:Math.round(w*500)})})}
function roomOf(id){return rooms.filter(function(r){return r.id===id})[0]}
function closed(r){toast(esc(r.name)+' belongs to '+esc(hisName())+'. You can look around, what is inside is private.',4500)}
function go(id){var r=roomOf(id);if(!scene){if(r.ceo)show('today');else closed(r);return}cur=null;paintCard();scene.enter(id,function(){});cur=id;paintCard()}
function openScreen(k){if(!cur||view)return;if(cur!==ROOM.id)return closed(roomOf(cur));var to=VIEWS.indexOf(k)<0?'today':k;scene.look(k,function(){show(to)})}
function paintCard(){
  var e=el('mrc');if(!e)return;e.hidden=!cur;if(!cur)return;var r=roomOf(cur),l=due(),n=l.filter(isLate).length;e.style.setProperty('--c',r.color);
  e.innerHTML='<h2>'+esc(r.name)+'</h2>'+(r.ceo?'<p>'+(l.length?plural(l.length,'task')+' for today'+(n?', '+n+' late':'')+'. Next: '+esc(l[0].title):'Nothing due today.')+'</p><button class="btn full" data-k="today">Open my day</button><div class="go"><button class="btn ghost" data-k="planner">My planner</button><button class="btn ghost" id="mof">All rooms</button></div>':
    '<p>This room belongs to '+esc(hisName())+'. What is inside is private.</p><div class="go"><button class="btn" id="mho">My room</button><button class="btn ghost" id="mof">All rooms</button></div>');
  e.querySelectorAll('[data-k]').forEach(function(b){b.onclick=function(){openScreen(b.dataset.k)}});
  el('mof').onclick=overview;if(el('mho'))el('mho').onclick=function(){go(ROOM.id)}}
function overview(){cur=null;paintCard();scene.leave()}

/* the open page is in the address, so the back button closes it */
function show(v){if(view===v)return;if(view)history.replaceState(history.state,'','#'+v);else history.pushState({hub:true},'','#'+v);sync()}
function sync(){
  if(kind!=='partner'||!root.querySelector('.office.member'))return;var v=location.hash.slice(1);
  if(VIEWS.indexOf(v)>-1){var was=view;view=v;paint(v!==was);if(scene)scene.pause();return}
  if(view){var e=el('mhub');view=null;if(e)e.remove();PLAN.reset();if(scene){scene.resume();if(cur!==ROOM.id||!scene.inside())go(ROOM.id);else{scene.back();paintCard()}}}}
function close(){if(history.state&&history.state.hub)history.back();else{history.replaceState(null,'',location.pathname+location.search);sync()}}
function paint(fresh){
  if(!view)return;var e=el('mhub');
  if(!e){e=document.createElement('div');e.className='hubs';e.id='mhub';e.onclick=click;e.onsubmit=function(x){x.preventDefault();x.target.dataset.plf?PLAN.submit(x.target):addTask(x.target)};e.onchange=function(x){if(x.target.dataset.pli)PLAN.change(x.target)};e.onpointerdown=PLAN.down;root.querySelector('.office').appendChild(e)}
  var m=e.querySelector('main'),y=m&&!fresh?m.scrollTop:0,typed={},f=fresh?null:document.activeElement&&document.activeElement.id,g=e.querySelector('.pgrid'),gy=g?[g.scrollLeft,g.scrollTop]:[0,44];
  if(!fresh)e.querySelectorAll('input[id],textarea[id]').forEach(function(q){if(q.value!==q.defaultValue)typed[q.id]=[q.defaultValue,q.value]});
  e.innerHTML=page();e.querySelector('main').scrollTop=y;
  Object.keys(typed).forEach(function(k){var q=el(k);if(q&&q.type!=='range'&&q.defaultValue===typed[k][0])q.value=typed[k][1]});if(f){f=el(f);if(f)f.focus({preventScroll:true})}
  g=e.querySelector('.pgrid');if(g){var td=g.querySelector('.pcol.on');g.scrollLeft=fresh&&td?td.offsetLeft-60:gy[0];g.scrollTop=gy[1]}
  if(fresh){var on=e.querySelector('nav .on');if(on)on.focus({preventScroll:true})}}
async function refresh(){if(!await load())return;badges();if(scene)scene.repaint();if(cur)paintCard();paint()}
function click(e){
  if(PLAN.spot(e))return;var b=e.target.closest('button');if(!b)return;var d=b.dataset;
  if('close' in d)close();else if(d.go)show(d.go);else if(d.done)finish(d.done,b);else if(d.one)one(d.one,b);
  else if(d.new)goalDialog();else if(d.edit)goalDialog(docs.filter(function(x){return x.id===d.edit})[0]);
  else if(d.pl)PLAN.click(d.pl)}
async function putTask(title,list,when){
  if(lists.indexOf(list)<0){var q=await sb.from('todo_lists').insert({name:list,sort_order:1000});if(q.error)return false;lists.push(list)}
  var x=await sb.from('todo_tasks').insert({title:title,list_name:list,bucket:!when?'later':when>MM.addDays(1)?'week':'sprint',due_date:when,priority:2});return !x.error}
async function addTask(f){
  var t=f.elements.title.value.trim(),w=f.elements.when.value,b=f.querySelector('button');if(!t){f.elements.title.focus();return toast('Write what needs doing first.')}
  b.disabled=true;if(!await putTask(t,f.elements.list.value,w===''?null:MM.addDays(+w))){b.disabled=false;return err()}
  f.elements.title.value='';await refresh();toast('Added')}
async function finish(id,b){
  var t=tasks.filter(function(x){return x.id===id})[0];if(!t)return;b.disabled=true;var q=b.getBoundingClientRect(),was={status:t.status,completed_at:null,progress:t.progress||0,tracked_seconds:t.tracked_seconds||0,timer_started_at:t.timer_started_at};
  var x=await sb.from('todo_tasks').update(Object.assign({status:'done',completed_at:new Date().toISOString(),progress:0},MM.stopPatch(t))).eq('id',id);if(x.error){b.disabled=false;return err()}
  MM.burst(q.left+13,q.top+13);await refresh();toast('Done: '+esc(t.title)+' <button class="undo" id="un">Undo</button>',7000);
  var u=el('un');if(u)u.onclick=async function(){u.disabled=true;var y=await sb.from('todo_tasks').update(was).eq('id',id);if(y.error)return err();await refresh();toast('Back on the list')}}
async function one(id,b){
  b.disabled=true;var q=b.getBoundingClientRect(),r=await sb.from('couple_goal_logs').insert({goal_id:id,amount:1,log_date:MM.today()}).select('id').single();if(r.error){b.disabled=false;return err()}
  MM.burst(q.left+q.width/2,q.top);await refresh();toast('One more. <button class="undo" id="un">Undo</button>',7000);
  var u=el('un');if(u)u.onclick=async function(){u.disabled=true;var y=await sb.from('couple_goal_logs').delete().eq('id',r.data.id);if(y.error)return err();await refresh();toast('Taken back')}}
function goalDialog(d){
  MM.dialog(d?'Edit goal':'New goal',MM.field('Goal','<input name="title" maxlength="200" value="'+esc(d?d.title:'')+'">')+MM.field('Why, or how (optional)','<textarea name="body" rows="4">'+esc(d?d.body:'')+'</textarea>','A line that starts with "- [ ]" becomes a step you can tick.')+MM.field('By when (optional)','<input type="date" name="due" value="'+esc(d&&d.due_date||'')+'">')+(d?'<label class="fl" style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="done" style="width:auto;min-height:0"'+(d.status==='done'?' checked':'')+'> Done</label>':''),
    {onsave:async function(v){if(!v.title)return 'Give it a title.';var p={title:v.title,body:v.body||'',due_date:v.due||null};if(d)p.status=v.done?'done':'open';
      var r=d?await sb.from('brain_docs').update(p).eq('id',d.id):await sb.from('brain_docs').insert(Object.assign(p,{room:ROOM.id,kind:'goal'}));if(r.error)return 'Could not save. Try again.';await refresh();toast('Saved')},
     remove:d?'Delete':null,onremove:async function(){var r=await sb.from('brain_docs').delete().eq('id',d.id);if(r.error)return 'Could not delete.';await refresh();toast('Deleted')}})}

async function partner(client){
  sb=client;kind='partner';cur=view=null;
  ROOM={id:'fatema',name:MM.me.display_name+'’s Room',color:'#FF9E7A',ceo:true,lists:[]};
  /* the names of the rooms are the same for everyone. The CEO Office moves to the end of the left row, because the big room in the middle is theirs here */
  var all=window.BRAIN_ROOMS,last=Math.max.apply(null,all.filter(function(r){return r.side===-1}).map(function(r){return r.spot}));
  rooms=[ROOM].concat(all.map(function(r){return {id:r.ceo?'boss':r.id,name:r.name,color:r.color,side:r.ceo?-1:r.side,spot:r.ceo?last+1:r.spot,lists:[]}}));
  PLAN.init({sb:function(){return sb},data:data,show:show,refresh:refresh,paint:function(){paint();if(scene)scene.repaint()},
    task:async function(t,w,quiet){var ok=await putTask(t,lists[0]||'Tasks',w);if(!quiet){if(ok)await refresh();else err()}return ok}});
  await load();shell()}

/* ================= a hired person ================= */
var line=null,given=[];
async function readGiven(){var r=await sb.from('office_team_tasks').select('id,title,details,due_date,status,reply,done_at,created_at').order('created_at');if(r.error)return false;given=r.data||[];return true}
function hirePage(){
  var open=given.filter(function(t){return t.status!=='done'}).sort(byDue),fin=given.filter(function(t){return t.status==='done'}).sort(function(a,b){return String(b.done_at).localeCompare(String(a.done_at))});
  return '<main><header><h1>'+dot(ROOM.color)+esc(ROOM.name)+'</h1></header><p class="he">'+MM.greet()+', '+esc(line.name)+'. '+(open.length?'You have '+plural(open.length,'open task')+'.':'You have no open tasks.')+' Write a note under a task to ask something or to say what you did.</p>'+
    '<div class="hg">'+open.map(function(t){return '<form class="hc mtk" data-t="'+esc(t.id)+'"><div class="ht"><h2>'+esc(t.title)+'</h2>'+(t.due_date?'<span'+(isLate(t)?' class="mlate"':'')+'>'+(isLate(t)?'Was due ':'Due ')+esc(MM.fmt(t.due_date).replace(/^(Today|Tomorrow|Yesterday)$/,function(x){return x.toLowerCase()}))+'</span>':'')+'</div>'+(t.details?'<div class="md-wrap">'+window.brainMd(t.details)+'</div>':'')+
      '<label class="mnote">Your note<textarea id="mn-'+esc(t.id)+'" name="note" rows="2" maxlength="2000">'+esc(t.reply)+'</textarea></label><div class="mgo"><button class="hb lit" value="done">Mark done</button><button class="hb" value="note">Save note</button></div></form>'}).join('')+'</div>'+
    (fin.length?card('Done',String(fin.length),'<ul class="hl">'+fin.slice(0,30).map(function(t){return '<li><div><b>'+esc(t.title)+'</b><small>'+(t.done_at?esc(MM.ago(t.done_at)):'')+(t.reply?'. '+esc(t.reply):'')+'</small></div><button class="hb" data-again="'+esc(t.id)+'">Open again</button></li>'}).join('')+'</ul>'):'')+'</main>'}
function paintHire(){
  var e=el('mhire'),typed={},y=e.firstChild?e.firstChild.scrollTop:0;e.querySelectorAll('textarea').forEach(function(q){if(q.value!==q.defaultValue)typed[q.id]=q.value});
  e.innerHTML=hirePage();Object.keys(typed).forEach(function(k){if(el(k))el(k).value=typed[k]});e.firstChild.scrollTop=y}
async function answer(id,ok,note,b){
  b.disabled=true;var r=await sb.rpc('office_task_answer',{p_id:id,p_done:ok,p_reply:note});if(r.error){b.disabled=false;return err()}
  var q=el('mn-'+id);if(q)q.defaultValue=q.value;await readGiven();paintHire();toast(ok?'Marked done':'Saved')}
async function hire(client,member){
  sb=client;kind='hire';line=member;var r=window.BRAIN_ROOMS.filter(function(x){return x.id===member.room})[0]||{name:'Your room',color:'#B9F12F'};ROOM={id:r.id,name:r.name,color:r.color};
  document.body.classList.add('brain');root.innerHTML='<div class="office member">'+bar('')+'<div class="hubs" id="mhire"></div></div>';barClicks();
  var e=el('mhire');if(!await readGiven()){e.innerHTML='<main><p class="he">Could not load your tasks. Reload the page.</p></main>';return}paintHire();
  e.onsubmit=function(x){x.preventDefault();var f=x.target,b=x.submitter||f.querySelector('button');answer(f.dataset.t,b.value==='done',f.elements.note.value.trim(),b)};
  e.onclick=function(x){var b=x.target.closest('[data-again]');if(b)answer(b.dataset.again,false,null,b)}}

function leave(){if(!kind)return;kind=null;cur=view=null;if(scene)scene.destroy();scene=null;document.body.classList.remove('brain')}
addEventListener('popstate',sync);
addEventListener('keydown',function(e){if(e.key!=='Escape'||kind!=='partner'||document.querySelector('dialog[open]'))return;if(view)close();else if(cur&&scene&&!scene.isBusy())overview()});
/* new tasks show up when they come back to the page */
document.addEventListener('visibilitychange',async function(){if(document.hidden||document.querySelector('dialog[open]'))return;if(kind==='hire'&&el('mhire')&&await readGiven())paintHire()});
return {partner:partner,hire:hire,leave:leave};
})();
