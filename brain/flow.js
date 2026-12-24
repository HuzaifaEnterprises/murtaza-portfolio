/* The daily flow of /brain: pick a project up where you left it, one box to go anywhere or add anything, clearing late tasks, and the clients page.
   Private data only comes from Supabase: office_leads (people), planner_items (keys work:<room>, work:now, log:<date>, out:<monday>, setup). Nothing is sent to anyone from here. */
window.FLOW=(function(){
var esc=MM.esc,ctx=null,leads=[],leadsFailed=false,timer=0,CAP=3*3600;
/* the income goal and the weekly targets are private: they live in the setup row of planner_items, never in this file */
function goal(){return +get('setup').income||0}
function init(c){ctx=c;document.addEventListener('keydown',function(e){
  if(!document.getElementById('pbt'))return; /* only in the owner's office */
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='k'||e.key==='/'&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)&&!document.querySelector('dialog[open]')){e.preventDefault();palette()}})}
async function load(sb){var r=await sb.from('office_leads').select('*').order('next_date').limit(2000);leadsFailed=!!r.error;if(!r.error)leads=r.data||[]}
function get(k){return PLAN.get(k)}
function day(n,from){var d=from?new Date(from+'T12:00:00'):new Date();d.setDate(d.getDate()+n);return MM.iso(d)}
function monday(){var d=new Date();return day(-((d.getDay()+6)%7))}
function first(s,n){s=String(s||'').replace(/[*_`]/g,'').trim();return s.length>n?s.slice(0,n).replace(/\s+\S*$/,'')+'…':s}
async function copy(t,msg){try{await navigator.clipboard.writeText(t);MM.toast(msg);return true}catch(e){
  MM.dialog('Copy this text','<textarea rows="10" readonly style="width:100%">'+esc(t)+'</textarea>',{save:false});return false}}

/* ---------- working on one project ---------- */
function now(){var n=get('work:now');return n.room&&n.start?n:null}
function secs(n){return Math.max(0,Math.min(CAP,(Date.now()-new Date(n.start))/1e3))}
function hours(days){var o={},t=0,k;for(var i=0;i<days;i++){k=get('log:'+day(-i));Object.keys(k).forEach(function(r){if(r[0]!=='_'){o[r]=(o[r]||0)+k[r];t+=k[r]}})}
  var n=now();if(n){o[n.room]=(o[n.room]||0)+secs(n);t+=secs(n)}return {rooms:o,total:t}}
function clock(s){var h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+' h '+m+' min':m+' min'}
function start(id){
  var n=now();if(n&&n.room===id)return ctx.show('p-'+id);
  if(n)return stop(id);begin(id)}
async function begin(id){if(!await PLAN.save('work:now',null,{room:id,start:new Date().toISOString()},true))return;bar();ctx.show(ctx.home(id));ctx.paint();MM.toast('Working on '+esc(ctx.data().room(id).name)+'. One project at a time.')}
/* leaving a project asks for one line, so coming back needs no thinking */
function stop(next){
  var n=now();if(!n)return;var H=ctx.data(),r=H.room(n.room),s=secs(n);
  MM.dialog(next?'Switching to '+esc(H.room(next).name):'Stop working',MM.field('Where did you stop in '+esc(r.name)+'?','<input name="t" maxlength="300" autocomplete="off" placeholder="For example: page is done, still needs the prices">','You worked '+clock(s)+(s>=CAP?'. A forgotten timer counts 3 hours at most':'')+'. Leave it empty to keep the last note.'),{save:next?'Save and switch':'Save and stop',onsave:async function(v){
    if(!await halt(n,v.t))return 'Could not save. Try again.';
    if(next)begin(next);else{bar();ctx.paint();MM.toast('Saved. '+clock(s)+' on '+esc(r.name))}}})}
async function halt(n,note){
  if(note&&!await PLAN.save('work:'+n.room,null,{stop:note,at:new Date().toISOString()},true))return false;
  var k='log:'+MM.iso(new Date(n.start)),p={};p[n.room]=Math.round((get(k)[n.room]||0)+secs(n));
  return await PLAN.save(k,null,p,true)&&await PLAN.save('work:now',null,{room:null,start:null},true)}
function bar(){
  var e=document.getElementById('ses'),n=now();if(!e)return;clearInterval(timer);e.hidden=!n;if(!n)return;
  var r=ctx.data().room(n.room);if(!r){e.hidden=true;return}
  e.innerHTML='<button data-sg style="--c:'+r.color+'"><i></i><span>'+esc(r.name)+'</span> <b></b></button><button data-st>Stop</button>';
  function t(){var b=e.querySelector('b');if(b)b.textContent=clock(secs(n))}t();timer=setInterval(t,20000);
  e.querySelector('[data-sg]').onclick=function(){ctx.show(ctx.home(n.room))};e.querySelector('[data-st]').onclick=function(){stop()}}

/* the first points under "Priorities" in the playbook */
function priorities(H,id){
  var p=H.playbook(id),m=p&&p.body.match(/^##+\s+[^\n]*priorit[^\n]*\n([\s\S]*?)(?=\n##? |$(?![\s\S]))/im);if(!m)return [];
  return (m[1].match(/^(?:\d+\.|[-*])\s+.+$/gm)||[]).slice(0,3).map(function(l){l=l.replace(/^(?:\d+\.|[-*])\s+(\[.\]\s*)?/,'').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1');var b=l.match(/^\*\*(.+?)\*\*/);return first(b?b[1].replace(/[.:]$/,''):l,120)})}
function prompt(H,id){
  var r=H.room(id),w=get('work:'+id),l=H.tasksOf(r).slice(0,8);
  return 'Continue my '+r.name+' work.\n\nRead the current playbook of room "'+id+'" in my Supabase project qypzizczwdtrzwgirjns (table brain_playbooks, is_current = true). It is background, not a limit: if there is a better or shorter way, say so.\n'+
    (w.stop?'\nWhere I stopped: '+w.stop+'\n':'')+(l.length?'\nMy open tasks here:\n'+l.map(function(t){return '- '+t.title+(t.due_date?' (due '+t.due_date+')':'')}).join('\n')+'\n':'')+
    '\nTell me in 5 short lines: where it stands, the one next step, what you need from me, what waits on others. Then start on the next step.\n\nWhen the work is done, save the updated playbook with brain_save_playbook(\''+id+'\', title, body, \'claude-project\'). Keep every part that this work did not change.'}
function pickup(H,r){
  var w=get('work:'+r.id),l=H.tasksOf(r),n=now(),on=n&&n.room===r.id,p=priorities(H,r.id),h=hours(7).rooms[r.id]||0;
  return '<section class="fp"><div class="fpt"><h2>Pick up here</h2>'+
    '<dl><div><dt>You stopped at</dt><dd>'+(w.stop?esc(w.stop)+' <small>'+MM.ago(w.at)+'</small>':'<span class="he">No note yet. You get asked for one line when you stop.</span>')+'</dd></div>'+
    '<div><dt>Next task</dt><dd>'+(l.length?esc(l[0].title)+(l[0].due_date?' <small'+(H.isLate(l[0])?' class="late"':'')+'>'+esc(MM.fmt(l[0].due_date))+'</small>':''):'<span class="he">Nothing open.</span>')+'</dd></div>'+
    (p.length?'<div><dt>Playbook says</dt><dd><ol>'+p.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ol></dd></div>':'')+
    (h>59?'<div><dt>Last 7 days</dt><dd>'+clock(h)+' of work</dd></div>':'')+'</dl></div>'+
    '<div class="fpb"><button class="fb lit" data-fl="'+(on?'stop':'start:'+r.id)+'">'+(on?'Stop and leave a note':'Start working')+'</button><button class="fb" data-fl="claude:'+r.id+'">Continue with Claude</button><button class="fl2" data-fl="link:'+r.id+'">'+(w.claude?'Change the Claude project link':'Set the Claude project link')+'</button></div></section>'}
function claude(id){
  var w=get('work:'+id);if(!w.claude)return linkDlg(id,true);openClaude(id,w.claude)}
function openClaude(id,url){var t=prompt(ctx.data(),id);window.open(url,'_blank','noopener');copy(t,'Prompt copied. Paste it in Claude with Ctrl V.')}
function linkDlg(id,go){
  var w=get('work:'+id),r=ctx.data().room(id);
  MM.dialog('Claude project of '+esc(r.name),MM.field('Address of the project','<input name="u" type="url" inputmode="url" value="'+esc(w.claude||'')+'" placeholder="https://claude.ai/project/...">','Open the project in Claude once and copy its address. After that, one click opens it and copies a ready prompt. Leave it empty to use a new chat.'),{save:go?'Save and open':'Save',onsave:async function(v){
    var u=v.u||(go?'https://claude.ai/new':'');if(u&&!/^https:\/\/claude\.ai\//.test(u))return 'The address starts with https://claude.ai/';
    if(v.u!==(w.claude||'')&&!await PLAN.save('work:'+id,null,{claude:v.u||null},true))return 'Could not save. Try again.';
    ctx.paint();if(go)openClaude(id,u)}})}
/* finished work is the best source for posts */
function posts(H){
  var l=H.done(7);if(!l.length)return '';
  return '<section class="hc"><div class="ht"><h2>Turn this week into posts</h2><span>'+H.plural(l.length,'finished task')+'</span></div><p class="he">You finished these in the last 7 days. The button copies a prompt that asks Claude for the 2 best stories, in your voice.</p><ul class="fsm">'+l.slice(0,5).map(function(t){return '<li>'+esc(t.title)+'</li>'}).join('')+'</ul><button class="hb" data-fl="posts">Copy the post prompt</button></section>'}
function postPrompt(H){return 'These are the tasks I finished in the last 7 days:\n'+H.done(7).slice(0,40).map(function(t){var r=H.roomOf(t);return '- '+t.title+(r?' ('+r.name+')':'')}).join('\n')+
  '\n\nRead the current playbooks of rooms "content" and "linkedin" in my Supabase project qypzizczwdtrzwgirjns (table brain_playbooks, is_current = true) for my voice and format.\n\nPick the 2 tasks that a business owner who wants to use AI would find most useful. For each, write one LinkedIn post and one 20 to 30 second reel script: the problem, what I built, what changed. Do not name a client or show their numbers unless I say yes. Do not invent results; ask me when you need one.'}

/* ---------- late tasks: one tap each ---------- */
async function move(id,due){
  var t=ctx.data().tasks.filter(function(x){return x.id===id})[0];if(!t)return;
  var was={due_date:t.due_date,bucket:t.bucket||'sprint'};
  var x=await ctx.sb().from('todo_tasks').update(when(due)).eq('id',id);if(x.error)return MM.toast('Could not move it. Try again.');
  await ctx.refresh();MM.toast(esc(first(t.title,40))+': '+(due?esc(MM.fmt(due)):'no date')+' <button class="undo" id="un">Undo</button>',6000);
  var u=document.getElementById('un');if(u)u.onclick=async function(){u.disabled=true;var y=await ctx.sb().from('todo_tasks').update(was).eq('id',id);if(y.error)return MM.toast('Could not undo.');await ctx.refresh();MM.toast('Moved back')}}
function when(due){return {due_date:due,bucket:!due?'later':due>MM.addDays(1)?'week':'sprint'}}
/* two a day from today, so the list becomes a plan and not a pile */
function spread(){
  var H=ctx.data(),l=H.late();MM.dialog('Plan the late tasks','<p>This gives your '+H.plural(l.length,'late task')+' new dates, two a day from today, oldest first. You can still move each one.</p><ul class="fsm">'+l.map(function(t,i){return '<li>'+esc(first(t.title,60))+': <b>'+esc(MM.fmt(day(Math.floor(i/2))))+'</b></li>'}).join('')+'</ul>',{save:'Give them these dates',onsave:async function(){
    var r=await Promise.all(l.map(function(t,i){return ctx.sb().from('todo_tasks').update(when(day(Math.floor(i/2)))).eq('id',t.id)}));await ctx.refresh();if(r.some(function(x){return x.error}))return 'Some tasks were not saved. Try again.';MM.toast('Every late task has a new date')}})}
function lateCard(H){
  var l=H.late(),up=three(H),v=l.filter(function(t){return up.indexOf(t)<0});if(!v.length)return '';
  return '<section class="hc"><div class="ht"><h2>Late</h2><span>'+H.plural(v.length,'more task')+'</span></div><ul class="hl">'+v.slice(0,4).map(function(t){var r=H.roomOf(t);return '<li>'+H.tick(t)+H.dot(r)+'<div><b>'+esc(t.title)+'</b><small>'+esc((r?r.name:t.list_name)+', '+MM.fmt(t.due_date))+'</small><p class="fmv"><button data-fl="due:'+t.id+':0">Today</button><button data-fl="due:'+t.id+':7">Next week</button><button data-fl="due:'+t.id+':">No date</button></p></div></li>'}).join('')+'</ul>'+
    (l.length>1?'<button class="hb" data-fl="spread">Plan all '+l.length+' for me</button>':'')+'</section>'}

/* ---------- start here: three tasks, at most two rooms, one of them your own work ---------- */
var OWN=['ceo','content','linkedin'];
/* the three chosen the evening before (or by hand) win over the automatic ones */
function chosen(H,k){return (get('day:'+k).three||[]).map(function(id){return H.tasks.filter(function(t){return t.id===id})[0]}).filter(Boolean)}
function three(H){
  var c=chosen(H,MM.today());if(c.length)return c;
  var td=MM.today(),l=H.tasks.filter(function(t){return t.status==='doing'||t.due_date&&t.due_date<=td}).sort(function(a,b){return (b.status==='doing')-(a.status==='doing')||a.priority-b.priority||String(a.due_date).localeCompare(String(b.due_date))});
  function rid(t){var r=H.roomOf(t);return r?r.id:'?'}
  var own=l.filter(function(t){return OWN.indexOf(rid(t))>-1})[0],rest=l.filter(function(t){return OWN.indexOf(rid(t))<0}),room=rest[0]&&rid(rest[0]),out=rest.filter(function(t){return rid(t)===room}).slice(0,own?2:3);
  if(own)out.push(own);l.some(function(t){if(out.length>2)return true;if(out.indexOf(t)<0&&(rid(t)===room||own&&rid(t)===rid(own)||!room))out.push(t)});return out}
function startHere(H){
  var l=three(H),n=now();
  return '<section class="hc"><div class="ht"><h2>Start here</h2><span>'+(l.length?(chosen(H,MM.today()).length?'You chose these. ':'Picked for you. ')+'<button class="fch" data-fl="choose">Change</button>':'')+'</span></div>'+(!chosen(H,MM.today()).length&&(get('day:'+MM.today()).three||[]).length?'<p class="fdn"><b>Your 3 for today are done.</b> Everything from here is extra.</p>':'')+(l.length?'<ul class="hl h3l">'+l.map(function(t){var r=H.roomOf(t),own=r&&OWN.indexOf(r.id)>-1;return '<li>'+H.tick(t)+H.dot(r)+'<div><b>'+esc(t.title)+'</b><small>'+esc(r?r.name:t.list_name)+(own?', your own growth':'')+'</small></div>'+(r?'<button class="fgo" data-fl="start:'+r.id+'">'+(n&&n.room===r.id?'Working':'Start')+'</button>':'')+'</li>'}).join('')+'</ul>':'<p class="he">Nothing is due. A good moment for your own content or a new client.</p>')+'</section>'}
/* ---------- closing the day: tomorrow is decided tonight, so the morning starts without a choice ---------- */
function shift(){var late=new Date().getHours()<4,d=late?day(-1):MM.today();return {day:d,next:late?MM.today():day(1)}} /* work after midnight still belongs to the evening before */
function evening(H){
  var h=new Date().getHours(),s=shift();if(h>=4&&h<17||get('day:'+s.day).closed)return '';
  var n=finished(H,s.day).length;
  return '<section class="fev"><div><h2>Close your day</h2><p>'+(n?H.plural(n,'task')+' finished. ':'')+'One minute now, and tomorrow starts by itself.</p></div><button class="fb lit" data-fl="close">Close my day</button></section>'}
function finished(H,k){return H.done(3).filter(function(t){return MM.iso(new Date(t.completed_at))>=k})}
function boxes(H,l,on){return '<div class="fpk">'+l.map(function(t,i){var r=H.roomOf(t);return '<label><input type="checkbox" name="k'+i+'"'+(on.indexOf(t)>-1?' checked':'')+'><i style="background:'+(r?r.color:'#B1BABC')+'"></i><span><b>'+esc(first(t.title,90))+'</b><small>'+esc((r?r.name:t.list_name)+(t.due_date?', '+MM.fmt(t.due_date):''))+'</small></span></label>'}).join('')+'</div>'}
function picks(v,l){return l.filter(function(t,i){return v['k'+i]}).map(function(t){return t.id})}
/* what could be next: started, then the nearest dates; your own work always gets a place */
function soon(H,on){
  var l=H.tasks.slice().sort(function(a,b){return (b.status==='doing')-(a.status==='doing')||String(a.due_date||'9999').localeCompare(String(b.due_date||'9999'))||a.priority-b.priority});
  function own(t){var r=H.roomOf(t);return r&&OWN.indexOf(r.id)>-1}
  return on.concat(l.filter(own).filter(function(t){return on.indexOf(t)<0}).slice(0,3),l.filter(function(t){return !own(t)&&on.indexOf(t)<0}).slice(0,7-on.length))}
function closeDay(){
  var H=ctx.data(),s=shift(),f=finished(H,s.day),on=chosen(H,s.next);if(!on.length)on=chosen(H,s.day);if(!on.length)on=three(H);on=on.slice(0,3);
  var l=soon(H,on),n=now(),rest=H.tasks.filter(function(t){return t.due_date===s.day});
  MM.dialog('Close your day',(f.length?'<div><b>Finished: '+f.length+'</b><ul class="fsm">'+f.slice(0,6).map(function(t){return '<li>'+esc(first(t.title,80))+'</li>'}).join('')+(f.length>6?'<li>and '+(f.length-6)+' more</li>':'')+'</ul></div>':'')+
    (n?MM.field('Where did you stop in '+esc(H.room(n.room).name)+'?','<input name="t" maxlength="300" autocomplete="off">','The timer stops too: '+clock(secs(n))+'.'):'')+
    (l.length?'<div><b>Your 3 for tomorrow</b>'+boxes(H,l,on)+'</div>':'')+
    (rest.length?'<label class="fck"><input type="checkbox" name="mv" checked> <span>Move what is still open today to tomorrow ('+rest.length+')</span></label>':''),{save:'Close my day',onsave:async function(v){
      var ids=picks(v,l);if(ids.length>3)return 'Choose 3 at most. That is what makes it easy.';
      if(n&&!await halt(n,v.t))return 'Could not save. Try again.';
      var go=l.filter(function(t){return ids.indexOf(t.id)>-1&&t.due_date&&t.due_date<s.day});if(v.mv)go=go.concat(rest);else go=go.concat(rest.filter(function(t){return ids.indexOf(t.id)>-1}));
      if(go.length){var r=await Promise.all(go.map(function(t){return ctx.sb().from('todo_tasks').update(when(s.next)).eq('id',t.id)}));if(r.some(function(x){return x.error})){await ctx.refresh();return 'Some tasks did not move. Try again.'}}
      if(!await PLAN.save('day:'+s.next,s.next,{three:ids},true)||!await PLAN.save('day:'+s.day,s.day,{closed:true},true))return 'Could not save. Try again.';
      await ctx.refresh();bar();MM.toast('Day closed. Tomorrow is ready.')}})}
function choose(){
  var H=ctx.data(),k=MM.today(),on=three(H),l=soon(H,on);
  MM.dialog('Your 3 for today',boxes(H,l,on),{onsave:async function(v){var ids=picks(v,l);if(!ids.length||ids.length>3)return 'Choose 1, 2 or 3.';if(!await PLAN.save('day:'+k,k,{three:ids},true))return 'Could not save. Try again.';ctx.paint()}})}

/* ---------- how it works, shown until you close it ---------- */
var GUIDE=[['In the morning','Your 3 tasks are ready under "Start here". Press Start on the first one.'],['While you work','Type anything into the box: "heidi: fix the blog page tomorrow". It finds the project and the day.'],['When you switch','The office asks where you stopped. Next time you see that line first.'],['Once a day','Clients shows who needs a message. You copy a draft and send it yourself.'],['In the evening','Close my day picks tomorrow\'s 3, so the morning starts without a choice.']];
function steps(){return '<ol class="fgd">'+GUIDE.map(function(g){return '<li><b>'+g[0]+'</b><span>'+g[1]+'</span></li>'}).join('')+'</ol>'}
function guide(){return get('setup').guide?'':'<section class="hc"><div class="ht"><h2>How your day works here</h2></div>'+steps()+'<button class="hb" data-fl="guide">Got it</button></section>'}
function guideWin(){MM.dialog('How your day works here',steps(),{save:false})}

/* ---------- arriving from the phone: the app icon's shortcuts, or a page shared to the office ---------- */
/* a LinkedIn profile address is a person, not a task */
function person(s){
  var m=String(s||'').match(/https:\/\/(?:[a-z]+\.)?linkedin\.com\/in\/([^\/?#\s]+)/i);if(!m)return null;var n=m[1];try{n=decodeURIComponent(n)}catch(e){}
  n=n.split('-').filter(function(w){return w&&!/\d/.test(w)}).map(function(w){return w[0].toUpperCase()+w.slice(1)}).join(' ');return {name:n,link:m[0].replace(/^https:\/\/[^\/]+/i,'https://www.linkedin.com'),source:'LinkedIn'}}
function arrive(){
  var q=new URLSearchParams(location.search);if(!['add','title','text','url'].some(function(k){return q.has(k)}))return;
  history.replaceState(history.state,'',location.pathname+location.hash);
  var s=[q.get('title'),q.get('text'),q.get('url')].filter(Boolean).join(' ').slice(0,600),p=person(s);if(p)leadDlg(null,p);else palette(s)}

function weekCard(H){
  var h=hours(7),ids=Object.keys(h.rooms).filter(function(k){return h.rooms[k]>59&&H.room(k)}).sort(function(a,b){return h.rooms[b]-h.rooms[a]});if(!ids.length)return '';
  return '<section class="hc"><div class="ht"><h2>Where your week went</h2><span>'+clock(h.total)+'</span></div><ul class="fw">'+ids.slice(0,6).map(function(k){var r=H.room(k);return '<li><span>'+esc(r.name)+'</span><i><i style="width:'+Math.max(2,h.rooms[k]/h.rooms[ids[0]]*100)+'%;background:'+r.color+'"></i></i><b>'+clock(h.rooms[k])+'</b></li>'}).join('')+'</ul></section>'}

/* ---------- clients ---------- */
var STAGE=[['todo','To contact'],['contacted','Contacted'],['talking','Talking'],['call','Call booked'],['proposal','Proposal sent'],['won','Won'],['later','Not now']];
var SOURCE=['LinkedIn','Cold email','Referral','Office visit','Other'],OFFER=['Process review','First automation','Monthly care'];
var STEP={todo:'Send the first message',contacted:'Follow up',talking:'Offer a 20 minute call',call:'Have the call',proposal:'Ask what they think of the proposal',won:'Ask for a referral',later:'Check again'};
var TPL={first:['First message','Hi [name], I saw your post about [topic]. The part about [detail] stayed with me. Which part of that work still gets done by hand on your side?'],
  follow:['Follow-up','Hi [name], one thought on [topic]. I would start with one person, write down every step they repeat, and automate only that. If you tell me one process, I\'ll map it on one page for you, free. Worth 20 minutes?'],
  visit:['After an office visit','Hi [name], I saw you walked into my office, thank you for visiting. Which room did you like? If one process in your company eats your team\'s hours, bring it to me and we\'ll map it together in 20 minutes, free.']};
var OUT=[['held','Calls held'],['msg','First messages'],['email','Emails'],['post','Posts'],['intro','Intros asked']];
function stageName(k){return STAGE.filter(function(s){return s[0]===k})[0][1]}
function open(l){return l.stage!=='won'}
function dueLeads(){var t=MM.today();return leads.filter(function(l){return l.next_date&&l.next_date<=t}).sort(function(a,b){return a.next_date.localeCompare(b.next_date)||MM.az(a.name,b.name)})}
function won(){return leads.filter(function(l){return l.stage==='won'})}
function income(){return won().reduce(function(a,l){return a+(l.monthly?+l.value||0:0)},0)}
function money(n){return '$'+Math.round(n).toLocaleString('en-US')}
function counts(){
  var m=monday(),c={held:0,msg:0,email:0,post:0,intro:0,follow:0,reply:0,proposal:0,won:0},o=get('out:'+m);
  leads.forEach(function(l){(l.history||[]).forEach(function(h){if(h.at<m)return;if(h.from==='call')c.held++;if(h.to==='contacted')c[l.source==='Cold email'?'email':'msg']++;else if(h.to==='talking')c.reply++;else if(h.to in c)c[h.to]++})});
  OUT.forEach(function(q){c[q[0]]+=o[q[0]]||0});return c}
function target(k){return +(get('setup').targets||{})[k]||0}
function goalDlg(){MM.dialog('Monthly goal',MM.field('What you want to earn each month, in US dollars','<input name="g" inputmode="decimal" value="'+(goal()||'')+'">','Saved only behind your login.'),{onsave:async function(v){var n=Math.round(+v.g.replace(/[$,\s]/g,''));if(!(n>=0&&n<1e8))return 'Write the amount as a number.';if(!await PLAN.save('setup',null,{income:n},true))return 'Could not save. Try again.';ctx.paint()}})}
function row(l,due){return '<li><div><button class="fnm" data-fl="lead:'+l.id+'"><b>'+esc(l.name)+'</b></button><small>'+esc([l.company,stageName(l.stage)].filter(Boolean).join(', '))+'</small><p>'+esc(l.next_step||STEP[l.stage])+(l.next_date?' <small'+(l.next_date<MM.today()?' class="late"':'')+'>'+esc(MM.fmt(l.next_date))+'</small>':'')+'</p><p class="fmv">'+
  (l.stage==='todo'?'<button data-fl="touch:'+l.id+'">Sent it</button><button data-fl="msg:'+l.id+'">Copy message</button>':l.stage==='contacted'?'<button data-fl="to:'+l.id+':talking">They replied</button><button data-fl="touch:'+l.id+'">Followed up</button><button data-fl="msg:'+l.id+'">Copy message</button>':'<button data-fl="next:'+l.id+'">Done, set next step</button>')+
  (l.link?'<a href="'+esc(l.link)+'" target="_blank" rel="noopener noreferrer">Open profile ↗</a>':'')+'</p></div></li>'}
/* visitors who asked to be written to and are not in the list yet */
function asked(H){return H.contacts().filter(function(q){return !leads.some(function(l){return (l.notes||'').indexOf('Contact: '+q.contact)>-1})})}
/* a safe address for what a visitor typed: their LinkedIn page or an email, else nothing */
function reach(s){var p=person('https://'+String(s).replace(/^https?:\/\//i,''));if(p)return p.link;var m=String(s).match(/[^\s@<>"'?&]+@[^\s@<>"'?&]+\.[^\s@<>"'?&]+/);return m?'mailto:'+m[0]:''}
function clients(H){
  if(leadsFailed)return '<header><h1>Clients</h1></header><p class="hc">The clients did not load. Reload the page to try again.</p>';
  var d=dueLeads(),c=counts(),inc=income(),G=goal(),pct=G?Math.min(100,inc/G*100):0,known={},ask=asked(H);leads.forEach(function(l){known[l.name.toLowerCase().trim()]=1});
  var seen={},vis=H.visits().filter(function(v){var k=v.name.toLowerCase().trim();if(known[k]||seen[k])return false;return seen[k]=1}).slice(0,6);
  return '<header><h1>Clients</h1><span class="fhb"><button class="fb" data-fl="many">Paste a list</button><button class="fb lit" data-fl="lead:">+ Add a person</button></span></header>'+
    '<section class="fg"><div><b>'+money(inc)+'</b><span>'+(G?'of '+money(G)+' ':'')+'a month from clients you won here</span><button class="fch" data-fl="goal">'+(G?'Change goal':'Set your monthly goal')+'</button></div><i><i style="width:'+pct+'%"></i></i>'+(inc?'':'<small>When you mark someone as Won you can add what they pay each month. It is optional and saved only behind your login.</small>')+'</section>'+
    '<div class="fo">'+OUT.map(function(q){var n=c[q[0]],t=target(q[0]);return '<div class="'+(t&&n>=t?'ok':'')+'"><small>'+q[1]+'</small><b>'+n+(t?'<span> of '+t+'</span>':'')+'</b><button data-fl="out:'+q[0]+'" aria-label="Add one: '+q[1]+'">+1</button></div>'}).join('')+'</div>'+
    '<p class="fn">This week, from Monday: '+[H.plural(c.follow,'follow-up'),c.reply+(c.reply===1?' reply':' replies'),H.plural(c.proposal,'proposal'),c.won+' won'].join(', ')+'. <button data-fl="targets">Change weekly targets</button></p>'+
    '<div class="hg"><section class="hc"><div class="ht"><h2>Do today</h2><span>'+(d.length||'')+'</span></div>'+(d.length?'<ul class="fl">'+d.slice(0,12).map(function(l){return row(l)}).join('')+'</ul>':'<p class="he">'+(leads.length?'Nobody is waiting on you today.':'Add the first person: someone who visited your office, a referral, or a business owner you want to message.')+'</p>')+'</section>'+
    (ask.length?'<section class="hc"><div class="ht"><h2>Asked you to write</h2><span>from your office</span></div><ul class="hl">'+ask.slice(0,8).map(function(q){return '<li><div><b>'+esc(q.name)+'</b><small>'+esc(q.contact)+(q.process?', '+esc(q.process):'')+', '+MM.ago(q.created_at)+'</small></div><button class="fgo" data-fl="ask:'+q.id+'">Add</button></li>'}).join('')+'</ul></section>':'')+
    '<section class="hc"><div class="ht"><h2>Visited your office</h2><span>'+(vis.length?'not in your list yet':'')+'</span></div>'+(vis.length?'<ul class="hl">'+vis.map(function(v){return '<li><div><b>'+esc(v.name)+'</b><small>'+MM.ago(v.visited_at)+'</small></div><button class="fgo" data-fl="visit:'+v.id+'">Add</button></li>'}).join('')+'</ul>':'<p class="he">Everyone who enters their name in your public office shows here.</p>')+'</section></div>'+
    (leads.length?'<div class="fb7">'+STAGE.map(function(s){var l=leads.filter(function(x){return x.stage===s[0]});return '<div><h3>'+s[1]+' <small>'+(l.length||'')+'</small></h3>'+l.slice(0,30).map(function(x){return '<button data-fl="lead:'+x.id+'"><b>'+esc(x.name)+'</b><small>'+esc(x.company||x.source)+(x.next_date?', '+esc(MM.fmt(x.next_date)):'')+'</small></button>'}).join('')+'</div>'}).join('')+'</div>':'')+
    '<section class="hc"><div class="ht"><h2>Message drafts</h2><span>Change them to your own words</span></div><div class="ft">'+Object.keys(TPL).map(function(k){return '<div><b>'+TPL[k][0]+'</b><p>'+esc(tpl(k))+'</p><p class="fmv"><button data-fl="tpl:'+k+'">Copy</button><button data-fl="tpled:'+k+'">Edit</button></p></div>'}).join('')+'</div></section>'}
function tpl(k){return (get('setup').tpl||{})[k]||TPL[k][1]}
function lead(id){return leads.filter(function(l){return l.id===id})[0]}
async function put(l,p,to){
  p.updated_at=new Date().toISOString();if(to)p.history=(l&&l.history||[]).concat([l&&l.stage==='call'&&to!=='follow'&&to!=='later'?{at:MM.today(),to:to,from:'call'}:{at:MM.today(),to:to}]).slice(-200);
  var x=l?await ctx.sb().from('office_leads').update(p).eq('id',l.id):await ctx.sb().from('office_leads').insert(p);if(x.error)return false;await ctx.refresh();return true}
/* follow-ups come 3, 7 and 14 days after the first message, then the person rests for two months */
async function touch(id){
  var l=lead(id),n=(l.touches||0)+1,t=MM.today(),p={touches:n,last_contact:t},to='follow';
  if(l.stage==='todo'){p.stage='contacted';p.touches=n=1;to='contacted'}
  var gap=[0,3,4,7][n];if(gap){p.next_date=day(gap);p.next_step='Follow up'+(n>1?' ('+n+' of 3)':'')}else{p.stage='later';p.next_date=day(60);p.next_step='Check again'}
  if(!await put(l,p,to))return MM.toast('Could not save. Try again.');
  MM.toast(gap?'Next follow-up '+esc(MM.fmt(p.next_date)):'Three follow-ups done. Moved to Not now, check again '+esc(MM.fmt(p.next_date)))}
async function to(id,s){var l=lead(id);if(!await put(l,{stage:s,last_contact:MM.today(),next_step:STEP[s],next_date:MM.today()},s))return MM.toast('Could not save. Try again.');if(s==='won')MM.bigLove('Won!');MM.toast(esc(l.name)+': '+stageName(s))}
function nextDlg(id){
  var l=lead(id),i=STAGE.map(function(s){return s[0]}).indexOf(l.stage),sg=i<5?STAGE[i+1][0]:l.stage;
  MM.dialog(esc(l.name),MM.field('Where are you now?',stages(l.stage))+MM.field('Next step','<input name="next_step" maxlength="300" placeholder="'+esc(STEP[sg])+'">')+MM.field('When','<input type="date" name="next_date" value="'+day(3)+'">'),{onsave:async function(v){
    var moved=v.stage!==l.stage;if(v.stage!=='won'&&!v.next_date)return 'Pick a day, so nobody gets forgotten.';
    if(!await put(l,{stage:v.stage,next_step:v.next_step||STEP[v.stage],next_date:v.next_date||null,last_contact:MM.today()},moved?v.stage:'follow'))return 'Could not save. Try again.';if(moved&&v.stage==='won')MM.bigLove('Won!')}})}
function opts(a,v){return a.map(function(o){var k=o.pop?o[0]:o,t=o.pop?o[1]:o;return '<option value="'+k+'"'+(k===v?' selected':'')+'>'+t+'</option>'}).join('')}
function stages(v){return '<select name="stage">'+opts(STAGE,v)+'</select>'}
function leadDlg(id,pre){
  var l=id?lead(id):null,x=l||Object.assign({stage:'todo',source:'LinkedIn',monthly:true,next_date:MM.today()},pre);
  MM.dialog(l?esc(l.name):'Add a person',MM.field('Name','<input name="name" maxlength="120" value="'+esc(x.name||'')+'">')+MM.field('Company or role','<input name="company" maxlength="160" value="'+esc(x.company||'')+'">')+
    '<div class="f2">'+MM.field('Found through','<select name="source">'+opts(SOURCE,x.source)+'</select>')+MM.field('Stage',stages(x.stage))+'</div>'+
    '<div class="f2">'+MM.field('Next step','<input name="next_step" maxlength="300" value="'+esc(x.next_step||'')+'" placeholder="'+esc(STEP[x.stage])+'">')+MM.field('On','<input type="date" name="next_date" value="'+esc(x.next_date||'')+'">')+'</div>'+
    '<details'+(l&&(l.link||l.notes||l.offer||l.value)?' open':'')+'><summary>More</summary>'+MM.field('Profile or website','<input name="link" type="url" inputmode="url" value="'+esc(x.link||'')+'" placeholder="https://">')+
    '<div class="f2">'+MM.field('What they may buy','<select name="offer"><option value="">Not clear yet</option>'+opts(OFFER,x.offer)+'</select>')+MM.field('Worth, in US dollars (optional)','<input name="value" inputmode="decimal" value="'+(x.value==null?'':+x.value)+'">')+'</div><label class="fck"><input type="checkbox" name="monthly"'+(x.monthly?' checked':'')+'> They pay this every month</label>'+
    MM.field('Notes','<textarea name="notes" rows="3" maxlength="8000">'+esc(x.notes||'')+'</textarea>')+'</details>',
    {onsave:async function(v){
      if(!v.name)return 'Write a name.';if(v.link&&!/^https:\/\/\S+$/.test(v.link))return 'The address starts with https://';
      var n=v.value===''?null:+v.value.replace(/[$,\s]/g,'');if(n!==null&&!(n>=0))return 'Write the amount as a number.';
      if(v.stage!=='won'&&!v.next_date)return 'Pick a day for the next step, so nobody gets forgotten.';
      var moved=!l&&v.stage!=='todo'||l&&v.stage!==l.stage;
      if(!await put(l,{name:v.name,company:v.company||null,source:v.source,stage:v.stage,next_step:v.next_step||STEP[v.stage],next_date:v.next_date||null,link:v.link||null,offer:v.offer||null,value:n,monthly:v.monthly,notes:v.notes||null},moved?v.stage:null))return 'Could not save. Try again.';
      if(moved&&v.stage==='won')MM.bigLove('Won!');else MM.toast('Saved')},
     remove:l?'Delete':null,onremove:async function(){var q=await ctx.sb().from('office_leads').delete().eq('id',l.id);if(q.error)return 'Could not delete.';await ctx.refresh();MM.toast('Deleted')}})}
/* many people at once: one per line, a name, a LinkedIn address, or "name, company, address" */
function known(p){var n=p.name.toLowerCase().trim();return leads.some(function(l){return p.link&&l.link&&l.link.replace(/\/$/,'').toLowerCase()===p.link.replace(/\/$/,'').toLowerCase()||l.name.toLowerCase().trim()===n})}
function readList(t){
  var out=[],twice=0;String(t).split('\n').forEach(function(s){
    s=s.replace(/^\s*(?:[-*•]|\d+[.)])\s+/,'').trim();if(!s)return;var p=person(s),u=(s.match(/https:\/\/\S+/)||[])[0],f=s.replace(/https?:\/\/\S+/g,'').split(/\s*[,;|\t]\s*/).map(function(x){return x.trim()}).filter(Boolean),o={name:(f[0]||p&&p.name||'').slice(0,120),company:(f[1]||'').slice(0,160)||null,link:p?p.link:u||null};
    if(!o.name)return;if(known(o)||out.some(function(x){return x.name.toLowerCase()===o.name.toLowerCase()}))return twice++;out.push(o)});
  return {list:out.slice(0,200),twice:twice}}
function many(){
  var d=MM.dialog('Paste a list of people',MM.field('One person per line','<textarea name="t" rows="8" maxlength="40000" placeholder="Jane Doe, Example Co, https://www.linkedin.com/in/jane-doe"></textarea>','A name is enough. The company and the LinkedIn address are optional.')+
    '<div class="f2">'+MM.field('Found through','<select name="source">'+opts(SOURCE,'LinkedIn')+'</select>')+MM.field('They are','<select name="stage"><option value="contacted">Already contacted</option><option value="todo">Still to contact</option></select>')+'</div><p class="hint" id="mh"></p>',{save:'Add them',onsave:async function(v){
      var r=readList(v.t);if(!r.list.length)return r.twice?'Everyone here is already in your list.':'Write at least one name.';
      /* five a day, so the follow-ups never come as one pile */
      var rows=r.list.map(function(p,i){return Object.assign(p,{source:v.source,stage:v.stage,touches:v.stage==='contacted'?1:0,next_step:STEP[v.stage],next_date:day((v.stage==='contacted'?1:0)+Math.floor(i/5)),monthly:true,history:[]})});
      var x=await ctx.sb().from('office_leads').insert(rows);if(x.error)return 'Could not save. Try again.';await ctx.refresh();MM.toast(plural(rows.length)+' added'+(r.twice?', '+r.twice+' skipped (double)':''))}});
  function plural(n){return n+(n===1?' person':' people')}
  d.querySelector('textarea').oninput=function(e){var r=readList(e.target.value);d.querySelector('#mh').textContent=r.list.length||r.twice?plural(r.list.length)+(r.twice?', '+r.twice+' skipped (double)':'')+'. Five a day come up under Do today.':''}}
function msg(id){var l=lead(id),k=l.stage==='contacted'?'follow':l.source==='Office visit'?'visit':'first';copy(tpl(k).replace(/\[name\]/g,l.name.split(' ')[0]),'Copied. Fill in the [parts], then send it yourself.')}
function targets(){MM.dialog('Weekly targets',OUT.map(function(q){return MM.field(q[1],'<input name="'+q[0]+'" inputmode="numeric" value="'+target(q[0])+'">')}).join(''),{onsave:async function(v){var t={},bad=OUT.some(function(q){t[q[0]]=Math.round(+v[q[0]]);return !(t[q[0]]>=0&&t[q[0]]<1000)});if(bad)return 'Write whole numbers.';if(!await PLAN.save('setup',null,{targets:t},true))return 'Could not save. Try again.';ctx.paint()}})}
function tplEdit(k){MM.dialog(TPL[k][0],MM.field('Message','<textarea name="t" rows="7" maxlength="2000">'+esc(tpl(k))+'</textarea>','[name] is filled in for you. Empty brings the first draft back.'),{onsave:async function(v){var o=Object.assign({},get('setup').tpl);if(v.t)o[k]=v.t;else delete o[k];if(!await PLAN.save('setup',null,{tpl:o},true))return 'Could not save. Try again.';ctx.paint()}})}
function clientsCard(H){var d=dueLeads(),a=asked(H).length;return '<section class="hc"><div class="ht"><h2>Clients today</h2><span>'+(d.length?H.plural(d.length,'person','people')+' waiting':'')+'</span></div>'+(a?'<p class="he"><b>'+H.plural(a,'visitor')+' asked you to write.</b> Open clients to see how to reach them.</p>':'')+(d.length?'<ul class="fl">'+d.slice(0,3).map(function(l){return row(l)}).join('')+'</ul>':'<p class="he">'+(leads.length?'Nobody is waiting on you.':'Your client list is empty. Start with the people who visited your office.')+'</p>')+'<button class="hb" data-go="clients">Open clients</button></section>'}

/* ---------- one box for everything (Ctrl K or /) ---------- */
/* ---------- repeating tasks: "content: draft 3 posts every monday". Kept in the row "repeat"; the office adds the task when its day comes ---------- */
var DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
function every(s){
  var m=s.match(/\s*\b(?:every|each)\s+(day|weekday|week|month|sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(?:day|nesday|rsday|sday|urday)?s?\b(?:\s+on\s+the\s+(\d{1,2})(?:st|nd|rd|th)?\b)?/i);if(!m)return null;
  var k=m[1].toLowerCase(),i=DAYS.map(function(d){return d.slice(0,3).toLowerCase()}).indexOf(k.slice(0,3)),o=k==='day'?{by:'day'}:k==='weekday'?{by:'weekday'}:k==='month'?{by:'month',on:Math.max(1,Math.min(28,+m[2]||1))}:{by:'week',on:k==='week'?1:i};
  return {rule:o,rest:(s.slice(0,m.index)+' '+s.slice(m.index+m[0].length)).replace(/\s+/g,' ').trim()}}
function ruleText(o){return o.by==='day'?'every day':o.by==='weekday'?'Monday to Friday':o.by==='month'?'every month on day '+o.on:'every '+DAYS[o.on]}
function hits(o,k){var d=new Date(k+'T12:00:00'),w=d.getDay();return o.by==='day'||o.by==='weekday'&&w>0&&w<6||o.by==='week'&&w===o.on||o.by==='month'&&d.getDate()===o.on}
function repeats(){var r=get('repeat');return Object.keys(r).filter(function(k){return k[0]!=='_'&&r[k]}).map(function(k){return Object.assign({id:k},r[k])})}
/* the newest day that is due and was not added yet. Missed weeks do not pile up: they come once, for today */
function dueRepeat(o){for(var i=0;i<32;i++){var k=day(-i);if(k<=o.last)return null;if(hits(o,k))return k}return null}
var adding=false;
async function runRepeats(){
  if(adding)return;adding=true;var n=0,l=repeats();
  try{for(var i=0;i<l.length;i++){var o=l[i],k=dueRepeat(o),H=ctx.data(),r=H.room(o.room);if(!k||!r)continue;
    var p={},q=Object.assign({},o);delete q.id;q.last=MM.today();p[o.id]=q;if(!await PLAN.save('repeat',null,p,true))break;
    if(H.tasks.some(function(t){return t.title===o.title}))continue; /* the last one is still open */
    if(await ctx.put(r,o.title,MM.today()))n++;else{var b={};b[o.id]=Object.assign({},q,{last:o.last});await PLAN.save('repeat',null,b,true);break}}}
  finally{adding=false}
  if(n)await ctx.refresh();return n}
async function addRepeat(o){
  var p={},id='r'+Date.now().toString(36);p[id]=Object.assign({title:o.title,room:o.room.id,last:day(-1)},o.rule);
  if(!await PLAN.save('repeat',null,p,true))return false;var q=document.getElementById('hq');if(q)q.value='';await runRepeats();ctx.paint();MM.toast('Repeats '+ruleText(o.rule)+' in '+esc(o.room.ceo?'your own tasks':o.room.name));return true}
function repeatWin(){
  var H=ctx.data(),l=repeats(),d=MM.dialog('Repeating tasks',(l.length?'<ul class="frp">'+l.map(function(o){var r=H.room(o.room);return '<li><i style="background:'+(r?r.color:'#B1BABC')+'"></i><span><b>'+esc(o.title)+'</b><small>'+esc((r?r.name:'')+', '+ruleText(o))+'</small></span><button type="button" data-rp="'+esc(o.id)+'">Stop</button></li>'}).join('')+'</ul>':'<p>None yet.</p>')+'<p class="hint">Type it in any box, for example: "content: draft 3 posts every monday" or "send the invoice every month on the 25th".</p>',{save:false});
  d.querySelectorAll('[data-rp]').forEach(function(b){b.onclick=async function(){var p={};p[b.dataset.rp]=null;b.disabled=true;if(await PLAN.save('repeat',null,p,true)){b.closest('li').remove();MM.toast('It will not come back. Open ones stay.')}else b.disabled=false}})}

/* "heidi: fix the blog page tomorrow" finds the project and the day */
function route(H,s){
  var low=' '+s.toLowerCase()+' ',best=null,m=s.match(/^\s*([^:]{2,30}):\s+(.+)$/);
  function words(r){return [r.name].concat(r.lists).filter(function(w){return !/^(work|fun|break|study|personal|murtaza|content|learning|reels|gaming|mindmap)$/i.test(w)}).concat(r.name.split(/\s+/).filter(function(w){return w.length>4&&!/^(times|office|plan|room|creation|murtaza|automation|personal|learning|content|enterprises)$/i.test(w)}))}
  if(m)H.rooms.some(function(r){if([r.name,r.name.split(' ')[0]].concat(r.lists,words(r)).some(function(w){return w.toLowerCase()===m[1].trim().toLowerCase()})){best=r;s=m[2];return true}});
  if(!best){var len=0;H.rooms.forEach(function(r){words(r).forEach(function(w){if(w.length>len&&low.search(new RegExp('[^a-z0-9]'+w.toLowerCase().replace(/[^a-z0-9 ]/g,'.')+'[^a-z0-9]'))>-1){best=r;len=w.length}})})}
  var e=every(s);if(e&&e.rest)return {room:best||H.ceo,sure:!!best,title:e.rest,day:null,time:null,rule:e.rule};
  var o=PLAN.parse(s);return {room:best||H.ceo,sure:!!best,title:o.title,day:o.day,time:o.time}}
var PAGES=[['today','Today'],['clients','Clients'],['planner','Planner 2027'],['planner-week','My week'],['planner-map','Goal map'],['projects','Projects'],['docs','Documents']];
function palette(pre,note){
  if(document.getElementById('pal'))return;var H=ctx.data(),d=document.createElement('dialog'),at=0,list=[];d.id='pal';d.className='pal';
  d.innerHTML='<input id="palq" autocomplete="off" aria-label="Go somewhere or add a task" placeholder="Go to a project, or write a task"><ul role="listbox"></ul><p>Try "heidi" or "heidi: fix the blog page tomorrow"</p>';document.body.appendChild(d);
  var q=d.querySelector('input'),u=d.querySelector('ul');
  function build(){
    var s=q.value.trim(),k=s.toLowerCase();list=[];
    H.rooms.forEach(function(r){var hit=!k||[r.name].concat(r.lists).some(function(w){return w.toLowerCase().indexOf(k)>-1});if(hit&&!r.ceo)list.push({c:r.color,t:r.name,s:k?'Open':H.plural(H.tasksOf(r).length,'open task'),n:H.tasksOf(r).length,f:function(){ctx.show('p-'+r.id)}});if(hit&&k&&!r.ceo)list.push({c:r.color,t:'Start working on '+r.name,s:'Timer on',f:function(){start(r.id)}})});
    if(!k)list=list.sort(function(a,b){return b.n-a.n}).slice(0,5);
    PAGES.forEach(function(p){if(!k||p[1].toLowerCase().indexOf(k)>-1)list.push({t:p[1],s:'Page',f:function(){ctx.show(p[0])}})});
    if(k.length>1){H.tasks.filter(function(t){return t.title.toLowerCase().indexOf(k)>-1}).slice(0,4).forEach(function(t){var r=H.roomOf(t);if(r)list.push({c:r.color,t:t.title,s:'Task in '+r.name,f:function(){ctx.show(ctx.home(r.id))}})});
      leads.filter(function(l){return l.name.toLowerCase().indexOf(k)>-1}).slice(0,4).forEach(function(l){list.push({t:l.name,s:stageName(l.stage),f:function(){leadDlg(l.id)}})});
      var o=route(H,s),add={c:o.room.color,t:'Add: '+o.title,s:o.rule?(o.room.ceo?'My own tasks':o.room.name)+', '+ruleText(o.rule):(o.time?'Planner':o.room.ceo?'My own tasks':o.room.name)+', '+(o.day?MM.fmt(o.day):o.time?'Today':'no date')+(o.time?' '+o.time:''),f:async function(){if(!await quick(o))palette(s,'It was not saved. Check your connection, then choose it again.')}};if(/\s/.test(s)||!list.length)list.unshift(add);else list.push(add)}
    var who=person(s);if(who)list=[{c:'#B9F12F',t:'Add '+(who.name||'this person')+' to Clients',s:'LinkedIn',f:function(){leadDlg(null,who)}}];
    if(k&&'repeating tasks'.indexOf(k)>-1)list.push({t:'Repeating tasks',s:'See or stop them',f:repeatWin});
    if(!k||'close my day'.indexOf(k)>-1)list.push({t:'Close my day',s:'Pick tomorrow\'s 3',f:closeDay});
    at=0;draw()}
  function draw(){u.innerHTML=list.map(function(x,i){return '<li role="option" data-i="'+i+'" aria-selected="'+(i===at)+'"><i style="background:'+(x.c||'#B1BABC')+'"></i><b>'+esc(x.t)+'</b><span>'+esc(x.s)+'</span></li>'}).join('');var o=u.children[at];if(o)o.scrollIntoView({block:'nearest'})}
  function run(){var x=list[at];if(!x)return;d.close();d.remove();x.f()}
  q.oninput=build;q.onkeydown=function(e){if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();at=(at+(e.key==='ArrowDown'?1:-1)+list.length)%Math.max(1,list.length);draw()}else if(e.key==='Enter'){e.preventDefault();run()}};
  u.onclick=function(e){var l=e.target.closest('li');if(l){at=+l.dataset.i;run()}};
  d.addEventListener('close',function(){d.remove()});d.addEventListener('pointerdown',function(e){if(e.target===d)d.close()});
  if(typeof pre==='string')q.value=pre;if(note)d.querySelector('p').textContent=note;d.showModal();build();q.focus()}
function count(v){var m='out:'+monday(),o={};o[v]=(get(m)[v]||0)+1;return PLAN.save(m,null,o)}
/* what will happen to the line you are typing */
function hint(H,id,s){
  var who=person(s);if(who)return 'Adds <b>'+esc(who.name||'this person')+'</b> to your clients';
  if(!s.trim())return id?'Write the day in the text if it is not for today.':'Name the project and the day in the text. '+(matchMedia('(hover:hover)').matches?'Press Ctrl K anywhere for the same box.':'"Go or add" on top does the same everywhere.');
  var o=route(H,s),r=id?H.room(id):o.room;return 'Goes to <b>'+esc(r.ceo?'your own tasks':r.name)+'</b>, '+(o.rule?ruleText(o.rule):esc(MM.fmt(o.day||MM.today()).toLowerCase().replace(/^\w{3},? /,function(x){return x[0].toUpperCase()+x.slice(1)})))+(o.time?', in your planner at '+o.time:'')}
async function quick(o){
  if(o.rule){if(await addRepeat(o))return true;MM.toast('Could not save it. Try again.');return false}
  var ok=o.time?await PLAN.plan({title:o.title,day:o.day||MM.today(),time:o.time}):await ctx.put(o.room,o.title,o.day);
  if(!ok){MM.toast('Could not save it. Try again.');return false}
  var q=document.getElementById('hq');if(q)q.value='';if(o.time)ctx.paint();else await ctx.refresh();
  MM.toast(o.time?'In your planner, '+esc(MM.fmt(o.day||MM.today())):'Added to '+esc(o.room.ceo?'your tasks':o.room.name)+(o.day?', '+esc(MM.fmt(o.day)):''));return true}

function click(a){
  var p=a.split(':'),k=p[0],v=p[1],H=ctx.data();
  if(k==='close')closeDay();else if(k==='guide')PLAN.save('setup',null,{guide:true});else if(k==='choose')choose();else if(k==='start')start(v);else if(k==='stop')stop();else if(k==='claude')claude(v);else if(k==='link')linkDlg(v);else if(k==='posts')copy(postPrompt(H),'Prompt copied. Paste it in Claude.');
  else if(k==='due')move(v,p[2]===''?null:day(+p[2]));else if(k==='spread')spread();
  else if(k==='lead')leadDlg(v||null);else if(k==='touch')touch(v);else if(k==='to')to(v,p[2]);else if(k==='next')nextDlg(v);else if(k==='msg')msg(v);
  else if(k==='visit'){var x=H.visits().filter(function(q){return String(q.id)===v})[0];leadDlg(null,{name:x.name,source:'Office visit',next_step:'Thank them for visiting'})}
  else if(k==='ask'){var y=H.contacts().filter(function(q){return String(q.id)===v})[0],u=reach(y.contact);leadDlg(null,{name:y.name,source:'Office visit',next_step:'Write to them, they asked',link:/^https/.test(u)?u:'',notes:'Contact: '+y.contact+(y.process?'\nProcess: '+y.process:'')})}
  else if(k==='out')count(v);else if(k==='many')many()
  else if(k==='targets')targets();else if(k==='goal')goalDlg();else if(k==='tpl')copy(tpl(v),'Copied. Fill in the [parts], then send it yourself.');else if(k==='tpled')tplEdit(v)}
/* the picture on the wall of the CEO Office */
function draw(c,w,h,H,T){
  var inc=income(),d=dueLeads(),k=counts();T.base(c,w,h,'Clients',d.length?d.length+' to do today':'');
  T.txt(c,money(inc),32,186,w*.6,'700 70px '+T.D);T.txt(c,(goal()?'of '+money(goal())+' ':'')+'a month',32,226,w-64,'400 28px '+T.F,T.GREY);
  T.box(c,32,244,w-64,20,'#E3DFD2',10);if(inc&&goal())T.box(c,32,244,Math.max(20,(w-64)*Math.min(1,inc/goal())),20,'#B9F12F',10);
  var bw=(w-64-48)/5;OUT.forEach(function(q,i){var x=32+i*(bw+12),n=k[q[0]],t=target(q[0]);T.box(c,x,288,bw,96,t&&n>=t?'#B9F12F':'#fff');T.txt(c,t?n+'/'+t:n,x+14,334,bw-20,'700 36px '+T.D);T.txt(c,q[1].replace(/^First m|^Calls held|^Intros asked/,function(x){return {F:'M',C:'Calls',I:'Intros'}[x[0]]}),x+14,366,bw-20,'400 23px '+T.F,T.GREY)});
  d.slice(0,Math.floor((h-400)/54)).forEach(function(l,i){var y=398+i*54;T.box(c,32,y,w-64,46,'#fff');T.txt(c,l.name+': '+(l.next_step||STEP[l.stage]),50,y+32,w-100,'600 25px '+T.F)})}
return {repeatWin:repeatWin,runRepeats:runRepeats,guide:guide,guideWin:guideWin,reach:reach,count:count,stopped:function(id){return get('work:'+id).stop||''},hint:hint,evening:evening,arrive:arrive,person:person,add:function(p){leadDlg(null,p)},three:three,quick:quick,init:init,load:load,click:click,bar:bar,start:start,palette:palette,pickup:pickup,posts:posts,late:lateCard,here:startHere,week:weekCard,clients:clients,clientsCard:clientsCard,draw:draw,route:route,due:dueLeads,now:now};
})();
