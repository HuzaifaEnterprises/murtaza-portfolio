/* Brain office page. Public code only: every private word (playbooks, goals, notes, reviews) is read from Supabase after login. */
(function(){
var OWNER='ac4a171c-c653-4a58-841b-c81679b52209';
var ROOMS=window.BRAIN_ROOMS,esc=MM.esc,root=MM.root,toast=MM.toast;
var sb,scene,docs=[],pbs=[],tasks=[],cur=null,reopen=null;
function room(id){return ROOMS.filter(function(r){return r.id===id})[0]}
var IC={
  doc:'<svg viewBox="0 0 48 48"><path d="M12 5h16l9 9v29H12z"/><path d="M28 5v9h9M18 24h14M18 31h14M18 38h9"/></svg>',
  check:'<svg viewBox="0 0 48 48"><rect x="8" y="8" width="32" height="32" rx="4"/><path d="m16 25 6 6 11-13"/></svg>',
  star:'<svg viewBox="0 0 48 48"><path d="m24 6 5.6 11.5 12.4 1.8-9 8.7 2.1 12.4L24 34.6 12.9 40.4 15 28l-9-8.7 12.4-1.8z"/></svg>',
  flag:'<svg viewBox="0 0 48 48"><path d="M12 42V7M12 9h24l-6 9 6 9H12"/></svg>',
  note:'<svg viewBox="0 0 48 48"><path d="M8 8h32v26l-8 8H8z"/><path d="M32 42v-8h8M15 17h18M15 25h18"/></svg>',
  clock:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="17"/><path d="M24 13v12l8 5"/></svg>',
  plus:'<svg viewBox="0 0 48 48"><path d="M12 5h16l9 9v29H12z"/><path d="M24 22v14M17 29h14"/></svg>',
  sun:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="8"/><path d="M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M11 37l4-4M33 15l4-4"/></svg>'
};
var KIND={
  goal:{label:'Goals 2027',ic:'star',due:true,check:true,ph:'A goal for 2027, in one line',empty:'No goals yet. Add the 2027 goals for this room.'},
  priority:{label:'Priorities now',ic:'flag',due:true,check:true,ph:'What matters most right now',empty:'No priorities yet.'},
  note:{label:'Notes',ic:'note',ph:'Title',empty:'No notes yet.'},
  review:{label:'Reviews',ic:'clock',ph:'Review title',empty:'No review yet. Plan one every 7 to 10 days.'}
};
var ALLROOMS={ceo:['goal','priority','review']}; /* the CEO office sees these across every room */

/* ---------- tiny safe Markdown ---------- */
function inline(s){
  s=esc(s);
  s=s.replace(/`([^`]+)`/g,'<code>$1</code>');
  s=s.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[\s(])_([^_]+)_(?=[\s).,;:]|$)/g,'$1<i>$2</i>').replace(/\*([^*\s][^*]*)\*/g,'<i>$1</i>');
  s=s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g,function(m,t,u){return '<a href="'+u+'" target="_blank" rel="noopener noreferrer">'+t+'</a>'});
  s=s.replace(/(^|[\s>(])(https?:\/\/[^\s<)]+)/g,function(m,p,u){return p+'<a href="'+u+'" target="_blank" rel="noopener noreferrer">'+u+'</a>'});
  return s}
function md(src){
  var L=String(src||'').replace(/\r/g,'').split('\n'),out=[],i=0;
  function cells(l){return l.trim().replace(/^\||\|$/g,'').split('|').map(function(c){return c.trim()})}
  while(i<L.length){
    var l=L[i];
    if(/^```/.test(l)){var b=[];i++;while(i<L.length&&!/^```/.test(L[i]))b.push(L[i++]);i++;out.push('<pre><code>'+esc(b.join('\n'))+'</code></pre>');continue}
    var h=l.match(/^(#{1,4})\s+(.*)$/);if(h){var n=Math.min(3,h[1].length);out.push('<h'+n+'>'+inline(h[2])+'</h'+n+'>');i++;continue}
    if(/^\s*(---+|\*\*\*+)\s*$/.test(l)){out.push('<hr>');i++;continue}
    if(/^\s*\|.*\|\s*$/.test(l)&&i+1<L.length&&/^\s*\|?\s*:?-{2,}/.test(L[i+1])){
      var hd=cells(l);i+=2;var rows=[];while(i<L.length&&/^\s*\|.*\|\s*$/.test(L[i]))rows.push(cells(L[i++]));
      out.push('<table><thead><tr>'+hd.map(function(c){return '<th>'+inline(c)+'</th>'}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+inline(c)+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table>');continue}
    if(/^>\s?/.test(l)){var q=[];while(i<L.length&&/^>\s?/.test(L[i]))q.push(L[i++].replace(/^>\s?/,''));out.push('<blockquote>'+inline(q.join(' '))+'</blockquote>');continue}
    if(/^\s*([-*+]|\d+\.)\s+/.test(l)){
      var re=/^(\s*)([-*+]|\d+\.)\s+(.*)$/,ord=/^\s*\d+\./.test(l),it=[],m;
      while(i<L.length&&(m=L[i].match(re))){
        var dep=Math.min(4,Math.floor(m[1].replace(/\t/g,'  ').length/2));if(!dep&&/\d/.test(m[2])!==ord)break;i++;
        var cb=m[3].match(/^\[( |x|X)\]\s*(.*)$/);it.push('<li'+(dep?' class="d'+dep+'"':ord?' value="'+parseInt(m[2],10)+'"':'')+'>'+(cb?'<input type="checkbox" disabled'+(cb[1]!==' '?' checked':'')+'>'+inline(cb[2]):inline(m[3]))+'</li>')}
      out.push((ord?'<ol>':'<ul>')+it.join('')+(ord?'</ol>':'</ul>'));continue}
    if(!l.trim()){i++;continue}
    var p=[];while(i<L.length&&L[i].trim()&&!/^(#{1,4}\s|```|>|\s*([-*+]|\d+\.)\s+|\s*\|)/.test(L[i]))p.push(L[i++]);
    if(!p.length){p=[L[i++]]}
    out.push('<p>'+inline(p.join(' '))+'</p>')}
  return '<div class="md">'+out.join('')+'</div>'}

/* ---------- data ---------- */
async function load(){
  var r=await Promise.all([
    sb.from('brain_docs').select('*').order('created_at'),
    sb.from('brain_playbooks').select('id,room,version,title,body,is_current,source,created_at').order('version'),
    sb.from('todo_tasks').select('id,title,list_name,due_date,status,priority').neq('status','done')]);
  if(r[0].error||r[1].error||r[2].error){toast('Could not load the Brain data. Reload the page.');return false}
  docs=r[0].data||[];pbs=r[1].data||[];tasks=r[2].data||[];return true}
function roomTasks(r){var set=r.lists.map(function(x){return x.toLowerCase()});return tasks.filter(function(t){return set.indexOf(String(t.list_name).toLowerCase())>-1})}
function dueTasks(){var d=MM.today();return tasks.filter(function(t){return t.status==='doing'||(t.due_date&&t.due_date<=d)})}
function curPb(id){return pbs.filter(function(p){return p.room===id&&p.is_current})[0]}
function badges(){var b={};ROOMS.forEach(function(r){b[r.id]=r.ceo?dueTasks().length:roomTasks(r).length});if(scene)scene.setBadges(b);return b}
function lastReviewDays(){var rv=docs.filter(function(d){return d.kind==='review'});if(!rv.length)return null;var m=rv.reduce(function(a,d){return d.created_at>a?d.created_at:a},'');return Math.floor((Date.now()-new Date(m))/864e5)}

/* ---------- app shell ---------- */
function shell(){
  document.body.classList.add('brain');
  var d=new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'});
  root.innerHTML='<div class="office"><header class="bn"><a class="brand" href="/FMMM"><span class="dot"></span>Brain</a><span class="sub">'+esc(d)+'</span>'+
    '<button class="btn" id="pr">Playbook prompt</button><button class="icon-btn" id="th" aria-label="Switch day and night">'+(night()?MM.SUN:MM.MOON)+'</button><button class="btn" id="so">Sign out</button></header>'+
    '<div class="stage"><canvas id="sc" aria-hidden="true"></canvas><button class="btn skip" id="sk">Skip</button></div>'+
    '<nav class="rbar" aria-label="Rooms">'+ROOMS.map(function(r){return '<button class="rb'+(r.ceo?' ceo':'')+'" data-r="'+r.id+'" style="--c:'+r.color+'"><i></i>'+esc(r.name)+'<b hidden></b></button>'}).join('')+'</nav></div>';
  document.getElementById('so').onclick=async function(){await sb.auth.signOut();MM.loginView()};
  document.getElementById('th').onclick=function(){var t=night()?'light':'dark';document.documentElement.setAttribute('data-theme',t);try{localStorage.setItem('theme',t)}catch(e){}this.innerHTML=t==='light'?MM.MOON:MM.SUN;if(scene)scene.setNight(t==='dark')};
  document.getElementById('pr').onclick=promptDialog;
  root.querySelectorAll('.rb').forEach(function(c){c.onclick=function(){go(c.dataset.r,true)}});
  var stage=root.querySelector('.stage');
  scene=window.BrainScene&&BrainScene(stage,ROOMS,{reduced:MM.REDUCED,night:night(),onPick:function(id){go(id,false)}});
  paintChips(badges());
  if(!scene){root.querySelector('.office').classList.add('flat');return}
  window.brainScene=scene;
  document.getElementById('sk').onclick=function(){scene.skip()};
  scene.start();scene.intro(greet);
}
function night(){var t=document.documentElement.getAttribute('data-theme');return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches}
/* direct = from the room buttons: no walk, straight in */
function go(id,direct){
  if(!scene){openRoom(id);return}
  if(!direct&&scene.isBusy()){scene.skip();return}
  scene.say('');scene[direct?'enter':'visit'](id,function(){openRoom(id);scene.pause()})}
function paintChips(b){root.querySelectorAll('.rb').forEach(function(c){var n=b[c.dataset.r],e=c.querySelector('b');if(n){e.hidden=false;e.textContent=n}else e.hidden=true})}
function greet(){
  var n=dueTasks().length,days=lastReviewDays(),have=ROOMS.filter(function(r){return curPb(r.id)}).length;
  var s=MM.greet()+', Murtaza. '+(n?n+' task'+(n>1?'s':'')+' due or in progress today.':'Nothing due today.');
  s+=days===null?' No review yet. Time for the first one.':days>=7?' Your last review was '+days+' days ago. One is due.':'';
  if(have<ROOMS.length)s+=' '+have+' of '+ROOMS.length+' rooms have a playbook.';
  if(scene)scene.say(s,9000)}

/* ---------- room screen ---------- */
function openRoom(id){
  cur=id;var r=room(id);closeRoom(true);
  var el=document.createElement('div');el.className='room';el.id='room';
  el.innerHTML='<section class="crt" aria-label="'+esc(r.name)+'"><div class="top"><button class="back">← Office</button><h2>'+esc(r.name)+'</h2></div><div class="body"><div class="desk" id="desk"></div><aside class="glance" id="gl"></aside></div><div class="status" id="st"></div></section><div class="table3" aria-hidden="true"><i class="kb"></i><i class="ms"></i></div>';
  document.body.appendChild(el);
  el.querySelector('.back').onclick=function(){closeRoom()};
  renderDesk();
  var f=el.querySelector('.fi');if(f&&matchMedia('(hover:hover)').matches)f.focus({preventScroll:true});
}
function closeRoom(silent){var e=document.getElementById('room');if(e)e.remove();reopen=null;if(!silent&&e){cur=null;if(scene)scene.leave()}}
function file(ic,label,n,fn,cls,sub){var b=document.createElement('button');b.className='fi '+(cls||'');b.innerHTML=IC[ic]+'<span>'+esc(label)+'</span>'+(sub?'<small>'+esc(sub)+'</small>':'')+(n?'<span class="n">'+n+'</span>':'');b.onclick=fn;return b}
function renderDesk(){
  var r=room(cur),desk=document.getElementById('desk');if(!desk)return;desk.innerHTML='';
  var pb=curPb(cur),all=ALLROOMS[cur]||[];
  if(r.ceo)desk.appendChild(file('sun','Today',dueTasks().length,function(){tasksWin(true)}));
  desk.appendChild(pb?file('doc',pb.title||'Playbook',0,function(){playbookWin()},'','v'+pb.version):file('plus','Add playbook',0,function(){playbookDialog()},'new'));
  desk.appendChild(file('check','Tasks',roomTasks(r).length,function(){tasksWin(false)}));
  ['priority','goal','review','note'].forEach(function(k){
    var scope=all.indexOf(k)>-1?'*':cur;var n=docs.filter(function(d){return d.kind===k&&(scope==='*'||d.room===cur)&&d.status!=='done'}).length;
    desk.appendChild(file(KIND[k].ic,KIND[k].label+(scope==='*'?' (all)':''),n,function(){listWin(k,scope)}))});
  /* what matters in this room, without opening anything */
  function pick(k){return docs.filter(function(d){return d.kind===k&&d.status!=='done'&&(all.indexOf(k)>-1||d.room===cur)}).map(function(d){return d.title})}
  function sec(t,l){return '<h3>'+t+'</h3>'+(l.length?'<ul>'+l.slice(0,4).map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>'+(l.length>4?'<p>and '+(l.length-4)+' more</p>':''):'<p>Nothing yet.</p>')}
  document.getElementById('gl').innerHTML=sec('Priorities',pick('priority'))+sec(r.ceo?'Today':'Next tasks',(r.ceo?dueTasks():roomTasks(r)).sort(function(a,b){return String(a.due_date||'9999').localeCompare(String(b.due_date||'9999'))}).map(function(t){return t.title}))+sec('Goals 2027',pick('goal'));
  var have=pbs.filter(function(p){return p.room===cur}).length;
  document.getElementById('st').innerHTML='<span>'+(pb?'Playbook v'+pb.version+', saved '+MM.ago(pb.created_at):'No playbook yet')+'</span><span>'+roomTasks(r).length+' open task'+(roomTasks(r).length===1?'':'s')+'</span>'+(have>1?'<span>'+have+' versions kept</span>':'')+(r.ceo?'':'<span>Task categories shown here: '+esc(r.lists.slice(0,2).join(', '))+'</span>')}

/* ---------- windows ---------- */
function win(title,html,tools){
  var crt=document.querySelector('#room .crt');if(!crt)return;var old=crt.querySelector('.win');if(old)old.remove();
  var w=document.createElement('div');w.className='win';w.setAttribute('role','dialog');w.setAttribute('aria-label',title);
  w.innerHTML='<div class="tb"><span>'+esc(title)+'</span><button data-x>Close ✕</button></div><div class="wb">'+(tools||'')+html+'</div>';
  crt.appendChild(w);w.querySelector('[data-x]').onclick=function(){w.remove();reopen=null};w.querySelector('.wb').scrollTop=0;return w}
function tasksWin(today){
  reopen=function(){tasksWin(today)};
  var r=room(cur),list=today?dueTasks():roomTasks(r);
  list=list.slice().sort(function(a,b){return String(a.due_date||'9999').localeCompare(String(b.due_date||'9999'))||MM.az(a.title,b.title)});
  var w=win(today?'Today: due or in progress':r.name+': open tasks',
    (list.length?'<ul class="items">'+list.map(function(t){return '<li><div class="it"><b>'+esc(t.title)+'</b><small>'+esc(t.list_name)+(t.due_date?' · '+esc(MM.fmt(t.due_date)):'')+(t.status==='doing'?' · in progress':'')+'</small></div></li>'}).join('')+'</ul>':
    '<p class="empty">'+(today?'Nothing due today.':'No open tasks here. This room shows the task categories named '+esc(r.lists.join(', '))+'. Add tasks to one of them on the task page.')+'</p>'),
    '<div class="wtools"><a class="btn" href="/FMMM/tasks">Open the task board</a></div>')}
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
async function refresh(){await load();paintChips(badges());if(cur){renderDesk();if(reopen)reopen()}}
function docDialog(kind,d,scope){
  var cfg=KIND[kind],all=scope==='*',rid=d?d.room:(all?'ceo':scope);
  var inner=MM.field('Title','<input name="title" maxlength="200" placeholder="'+esc(cfg.ph)+'" value="'+esc(d?d.title:kind==='review'?'Review '+MM.today():'')+'">')+
    MM.field(kind==='review'?'What went well, what to improve, next focus':'Details (optional, Markdown works)','<textarea name="body" rows="'+(kind==='review'?9:5)+'">'+esc(d?d.body:kind==='review'?'**Went well**\n- \n\n**To improve**\n- \n\n**Next 7 to 10 days**\n- ':'')+'</textarea>')+
    (cfg.due?MM.field('Due date (optional)','<input type="date" name="due" value="'+esc(d&&d.due_date||'')+'">'):'')+
    (all&&!d?MM.field('Room','<select name="room">'+ROOMS.map(function(r){return '<option value="'+r.id+'"'+(r.id===rid?' selected':'')+'>'+esc(r.name)+'</option>'}).join('')+'</select>'):'')+
    (d&&cfg.check?'<label class="fl" style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="done" style="width:auto;min-height:0"'+(d.status==='done'?' checked':'')+'> Done</label>':'');
  MM.dialog((d?'Edit ':'Add ')+cfg.label.toLowerCase().replace(/ 2027$/,''),inner,{cls:kind==='review'?'wide':'',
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

document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;var w=document.querySelector('#room .win');if(w){w.remove();reopen=null}else if(document.getElementById('room')&&!document.querySelector('dialog[open]'))closeRoom()});

/* ---------- start ---------- */
MM.init({
  leave:function(){document.body.classList.remove('brain');closeRoom(true);cur=null;if(scene)scene.destroy();scene=null},
  ready:async function(){
    sb=MM.sb;
    if(MM.me.user_id!==OWNER){root.innerHTML='<div class="login"><div class="lcard"><h1>Private</h1><p>The Brain office is only for Murtaza.</p><a class="btn full" href="/FMMM">Back to FMMM</a></div></div>';return}
    if(scene)scene.destroy();scene=null;
    await load();shell()}
});
})();
