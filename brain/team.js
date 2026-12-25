/* The owner's Team window (Menu > Team): people hired into one room, their login and their tasks.
   Reading and tasks go straight to the database. Making a login, a new password and closing a login go through the edge function office-team, which only answers the owner. */
window.TEAM=(function(){
var esc=MM.esc,toast=MM.toast,ctx,people=[],tasks=[];
function roomName(id){var r=ctx.rooms.filter(function(x){return x.id===id})[0];return r?r.name:id}
function options(on){return ctx.rooms.map(function(r){return '<option value="'+r.id+'"'+(r.id===on?' selected':'')+'>'+esc(r.name)+'</option>'}).join('')}
async function call(body){ /* gives {error} or the answer */
  var r=await ctx.sb.functions.invoke('office-team',{body:body});if(!r.error)return r.data||{};
  var m='';try{m=(await r.error.context.json()).error}catch(e){}return {error:m||'No answer. Check your connection and try again.'}}
async function load(){var r=await Promise.all([ctx.sb.from('office_members').select('*').order('created_at'),ctx.sb.from('office_team_tasks').select('*').order('created_at')]);if(r[0].error||r[1].error)return false;people=r[0].data||[];tasks=r[1].data||[];return true}
async function open(c){ctx=c;if(!await load())return toast('Could not load the team. Try again.');paint()}
async function again(){if(await load())paint();else toast('Could not load the team. Try again.')}
function paint(){
  var w=ctx.win('Team',(people.length?people.map(function(p){var l=tasks.filter(function(t){return t.member_id===p.user_id}).sort(function(a,b){return (a.status==='done')-(b.status==='done')||String(a.due_date||'9999').localeCompare(String(b.due_date||'9999'))});
    return '<section class="tmp" data-p="'+esc(p.user_id)+'"><h2>'+esc(p.name)+(p.active?'':' <small>login closed</small>')+'</h2><p>'+esc(roomName(p.room))+', username <b>'+esc(p.username)+'</b>. '+(p.study?'Can read the playbook, files, goals and notes of this room.':'Sees only the tasks you give.')+(p.code_until?' Has not used the code yet.':'')+'</p><p>'+(p.email?'Codes go to '+esc(p.email)+'.':'No email yet, so they cannot get a code by themselves.')+'</p>'+
      (l.length?'<ul class="items">'+l.map(function(t){return '<li class="'+(t.status==='done'?'done':'')+'"><div class="it"><b>'+esc(t.title)+'</b><small>'+(t.status==='done'?'Done '+esc(MM.ago(t.done_at)):t.due_date?(t.due_date<MM.today()?'Late, was due ':'Due ')+esc(MM.fmt(t.due_date)):'No date')+'</small></div>'+(t.reply?'<p class="tmr">'+esc(t.reply)+'</p>':'')+'<button class="ed" data-t="'+esc(t.id)+'">Edit</button></li>'}).join('')+'</ul>':'<p class="empty">No tasks yet.</p>')+
      '<div class="wtools"><button class="btn" data-a="task">+ Give a task</button><button class="btn ghost" data-a="room">Room and email</button><button class="btn ghost" data-a="password">New code</button><button class="btn ghost" data-a="active">'+(p.active?'Close login':'Open login again')+'</button></div></section>'}).join(''):
    '<p class="empty">Nobody here yet. When you hire someone, add them here and send them the login it shows you.</p>')+
    '<p class="tmh">They open one room and see the tasks you give them. If you let them read the room, they also see its playbook, files, goals, notes and task titles. Other rooms stay locked and without names. They never see your planner, clients or documents.</p>','<div class="wtools"><button class="btn" id="tma">+ Add a person</button></div>');
  w.querySelector('#tma').onclick=add;
  w.querySelectorAll('.tmp').forEach(function(s){var p=people.filter(function(x){return x.user_id===s.dataset.p})[0];
    s.querySelectorAll('[data-t]').forEach(function(b){b.onclick=function(){task(p,tasks.filter(function(t){return t.id===b.dataset.t})[0])}});
    s.querySelectorAll('[data-a]').forEach(function(b){b.onclick=function(){var a=b.dataset.a;if(a==='task')task(p);else if(a==='room')room(p);else if(a==='password')fresh(p);else active(p)}})})}
function reads(on){return '<label class="fl" style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="study" style="width:auto;min-height:0"'+(on?' checked':'')+'> They can read the playbook, files, goals and notes of this room</label>'}
function mail(on){return MM.field('Email (optional)','<input type="email" name="email" maxlength="120" autocomplete="off" value="'+esc(on||'')+'">','The sign-in page sends their code here.')}
function add(){
  MM.dialog('Add a person',MM.field('Name','<input name="name" maxlength="60" autocomplete="off">')+MM.field('Username','<input name="username" maxlength="30" autocapitalize="none" autocomplete="off" spellcheck="false">','Small letters or numbers, without spaces.')+mail()+MM.field('Their room','<select name="room">'+options()+'</select>')+reads(false),{save:'Make the login',sticky:true,onsave:async function(v){
    if(!v.name)return 'Write their name.';if(!/^[a-z0-9._-]{3,30}$/.test(v.username.toLowerCase()))return 'The username needs 3 to 30 small letters or numbers, without spaces.';
    var r=await call({action:'add',name:v.name,username:v.username,email:v.email,room:v.room,study:!!v.study});if(r.error)return r.error;await again();setTimeout(function(){login(v.name,r)},0)}})}
/* the code is shown this one time and is saved nowhere. It works once, for 7 days: they pick their own password with it */
function login(name,r){
  var text='Your office login\nPage: https://murtazamustafa.vercel.app/brain\nUsername: '+r.username+'\nCode: '+r.password+'\nWrite your username, then the code. Then you choose your own password. The code works for 7 days.';
  var d=MM.dialog('Login for '+esc(name),'<p class="hint">Copy this and send it to them. The code is shown only now. If it gets lost, make a new one here.</p><textarea class="promptbox" readonly style="height:170px;min-height:0">'+esc(text)+'</textarea><p><button type="button" class="btn" id="tmc">Copy</button></p>',{save:false,sticky:true});
  d.querySelector('#tmc').onclick=async function(){try{await navigator.clipboard.writeText(text)}catch(e){d.querySelector('textarea').select();document.execCommand('copy')}toast('Copied')}}
function fresh(p){MM.dialog('New code for '+esc(p.name),'<p class="hint">Use this when they forgot their password. The old password stops working, and they choose a new one with the code.</p>',{save:'Make a new code',onsave:async function(){var r=await call({action:'password',id:p.user_id});if(r.error)return r.error;await again();setTimeout(function(){login(p.name,r)},0)}})}
function active(p){MM.dialog((p.active?'Close the login of ':'Open the login of ')+esc(p.name),'<p class="hint">'+(p.active?'They lose their room and tasks at once. The tasks and notes stay here for you.':'They can sign in again with the same password.')+'</p>',{save:p.active?'Close login':'Open login',onsave:async function(){var r=await call({action:'active',id:p.user_id,on:!p.active});await again();if(r.error)return r.error;toast('Saved')}})}
function room(p){MM.dialog('Room of '+esc(p.name),MM.field('Room','<select name="room">'+options(p.room)+'</select>')+reads(p.study)+mail(p.email),{onsave:async function(v){var r=await call({action:'room',id:p.user_id,email:v.email,room:v.room,study:!!v.study});if(r.error)return r.error;await again();toast('Saved')}})}
function task(p,t){
  MM.dialog(t?'Edit task':'A task for '+esc(p.name),MM.field('What needs doing','<input name="title" maxlength="200" value="'+esc(t?t.title:'')+'">')+MM.field('Details (optional)','<textarea name="details" rows="6" maxlength="4000">'+esc(t?t.details:'')+'</textarea>','They can read this, so write only what they may know.')+MM.field('Due date (optional)','<input type="date" name="due" value="'+esc(t&&t.due_date||'')+'">')+(t?'<label class="fl" style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="done" style="width:auto;min-height:0"'+(t.status==='done'?' checked':'')+'> Done</label>':''),
    {onsave:async function(v){if(!v.title)return 'Write what needs doing.';var o={title:v.title,details:v.details||'',due_date:v.due||null};if(t){o.status=v.done?'done':'open';o.done_at=v.done?t.done_at||new Date().toISOString():null}else o.member_id=p.user_id;
      var r=t?await ctx.sb.from('office_team_tasks').update(o).eq('id',t.id):await ctx.sb.from('office_team_tasks').insert(o);if(r.error)return 'Could not save. Try again.';await again();toast('Saved')},
     remove:t?'Delete':null,onremove:async function(){var r=await ctx.sb.from('office_team_tasks').delete().eq('id',t.id);if(r.error)return 'Could not delete.';await again();toast('Deleted')}})}
return {open:open};
})();
