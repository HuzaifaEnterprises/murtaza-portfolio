/* The hub: the big screens that open from the walls of the office. Pages only, no data access.
   HUB.page(view, H) gives the HTML of a page. HUB.draw paints the small picture of it on the wall. H is made in brain.js.
   Views: today, clients (flow.js), planner (planner.js), projects, docs and doc-<slug> (papers.js), and the computer of a room: p-<room id>, or p-<room id>.<tab> for one of its TABS. Clicks are handled in brain.js through the data- attributes. */
window.HUB=(function(){
var esc=MM.esc,YEAR=2027;
function dot(r){return '<i class="hd" style="--c:'+(r?r.color:'#B1BABC')+'"></i>'}
function plural(n,w,many){return n+' '+(n===1?w:many||w+'s')}
function card(title,side,body,cls){return '<section class="hc '+(cls||'')+'"><div class="ht"><h2>'+title+'</h2>'+(side?'<span>'+side+'</span>':'')+'</div>'+body+'</section>'}
function tick(t){return '<button class="hk" data-done="'+esc(t.id)+'" aria-label="Mark done: '+esc(t.title)+'"><svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></button>'}
function row(H,t){var r=H.roomOf(t);return '<li>'+tick(t)+dot(r)+'<div><b>'+esc(t.title)+'</b><small>'+esc((r?r.name:t.list_name)+(t.status==='doing'?', in progress':''))+'</small></div>'+(t.due_date?'<span'+(H.isLate(t)?' class="late"':'')+'>'+esc(MM.fmt(t.due_date))+'</span>':'')+'</li>'}
function rows(H,l,empty){return l.length?'<ul class="hl">'+l.map(function(t){return row(H,t)}).join('')+'</ul>':'<p class="he">'+empty+'</p>'}
/* one line in, one task out. The line under it shows where the task will go while you type (FLOW.hint) */
function adder(H,id){return '<form class="ha" data-add="'+(id||'')+'"><label for="hq">'+(id?'Add a task':'What should we work on?')+'</label><div><input id="hq" name="title" maxlength="300" autocomplete="off" placeholder="'+(id?'For example: fix the prices tomorrow':'For example: heidi: fix the blog page tomorrow')+'"><button>Add task</button></div><small id="hh">'+FLOW.hint(H,id,'')+'</small></form>'}
/* a note whose text is only a web address is a link: those of the CEO Office on Today, the others in their own room. The addresses are private: they live in brain_docs, never in this repository */
function links(H,id){id=id||H.ceo.id;var l=H.docs.filter(function(d){return d.kind==='note'&&d.room===id&&/^https:\/\/\S+$/.test((d.body||'').trim())}).sort(function(a,b){return a.created_at.localeCompare(b.created_at)});
  return '<div class="hq"><h2>'+(id===H.ceo.id?'My links':'Links')+'</h2>'+l.map(function(d){return '<a class="hb" href="'+esc(d.body.trim())+'" target="_blank" rel="noopener noreferrer">'+esc(d.title||'Link')+' ↗</a>'}).join('')+(l.length?'<button data-list="note:'+id+'">Change</button>':'')+'<button data-new="link:'+id+'">+ Add a link</button></div>'}
function from(n){return n.office_members&&n.office_members.name||'Someone'}
function notesCard(H){var l=H.notes().filter(function(n){return !n.read_at});return l.length?'<div class="hg">'+card('Messages for you',String(l.length),'<ul class="hl">'+l.slice(0,5).map(function(n){return '<li><div><b>'+esc(from(n))+'</b><small>'+esc(MM.ago(n.created_at))+'</small><p class="nbody">'+esc(n.body)+'</p></div><button class="hb" data-read="'+esc(n.id)+'">Mark read</button></li>'}).join('')+'</ul><button class="hb" data-notes>All messages</button>')+'</div>':''}
function today(H){
  var days=H.reviewDays();
  return '<header><h1>'+esc(new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'}))+'</h1></header>'+adder(H)+notesCard(H)+FLOW.evening(H)+
    '<div class="hg">'+FLOW.here(H)+FLOW.clientsCard(H)+'</div>'+FLOW.guide(H)+links(H)+
    '<div class="hs"><a href="/FMMM/tasks"><b>'+H.done(7).length+'</b>done in 7 days</a><button data-visitors><b>'+H.visitors(7)+'</b>visitors in 7 days</button><button data-new="review:*"><b>'+(days===null?'None':days)+'</b>'+(days===null?'reviews yet. Write one':days===1?'day since your review':'days since your review')+'</button></div>'+
    '<div class="hg">'+dueCard(H)+FLOW.late(H)+FLOW.week(H)+'</div>'}
function dueCard(H){var l=H.due().filter(function(x){return !H.isLate(x)&&FLOW.three(H).indexOf(x)<0});return l.length?card('Also due today',String(l.length),rows(H,l,'')):''}

function projects(H){return '<header><h1>Projects</h1></header><div class="hp">'+H.rooms.map(function(r){var l=H.tasksOf(r),lt=l.filter(H.isLate).length,pb=H.playbook(r.id);
  return '<button class="hc" data-go="p-'+r.id+'"><b>'+dot(r)+esc(r.name)+'</b><span>'+(l.length?'Next: '+esc(l[0].title):'No open tasks')+'</span><small>'+(l.length?plural(l.length,'open task')+(lt?', '+lt+' late':''):'')+(l.length?'. ':'')+(pb?'Playbook saved '+MM.ago(pb.created_at):'No playbook')+'</small></button>'}).join('')+'</div>'}

/* ---- the computer of a room: everything about one project, one tab each ---- */
var TABS=[['','Overview'],['tasks','Tasks'],['playbook','Playbook'],['goals','Goals'],['notes','Notes and links']];
function split(v){var m=/^p-([^.]+)(?:\.([a-z]+))?$/.exec(v||'');return m?{id:m[1],tab:m[2]||''}:null}
function tabs(H,r,tab){
  function n(k){return H.docs.filter(function(d){return d.room===r.id&&d.status!=='done'&&k.indexOf(d.kind)>-1}).length}
  var l=H.tasksOf(r),c={tasks:l.length,goals:n(['goal','priority']),notes:n(['note'])};
  return '<div class="rt" role="navigation" aria-label="'+esc(r.name)+'"><b>'+dot(r)+esc(r.name)+'</b><div>'+TABS.map(function(t){var on=t[0]===tab;return '<button data-go="p-'+r.id+(t[0]?'.'+t[0]:'')+'"'+(on?' class="on" aria-current="page"':'')+'>'+t[1]+(c[t[0]]?'<i'+(t[0]==='tasks'&&l.some(H.isLate)?' class="late"':'')+'>'+c[t[0]]+'</i>':'')+'</button>'}).join('')+(r.files?'<button data-files="'+r.id+'">Files ↗</button>':'')+'</div></div>'}
/* goals, priorities, notes or reviews of a room, written out. Editing opens the same window as before */
function papers(H,r,k,title,one,empty){
  var l=H.docs.filter(function(d){return d.kind===k&&d.room===r.id&&!(k==='note'&&/^https:\/\/\S+$/.test((d.body||'').trim()))}).sort(function(a,b){return (a.status==='done')-(b.status==='done')||b.created_at.localeCompare(a.created_at)});
  return card(title,l.length?String(l.length):'',(l.length?'<ul class="pl">'+l.map(function(d){return '<li'+(d.status==='done'?' class="done"':'')+'><div><b>'+esc(d.title||'(no title)')+'</b><small>'+(d.status==='done'?'Done':d.due_date?'Due '+esc(MM.fmt(d.due_date)):'Added '+esc(MM.ago(d.created_at)))+'</small>'+(d.body?'<div class="md">'+window.brainMd(d.body)+'</div>':'')+'</div><button class="hb" data-edit="'+esc(d.id)+'">Edit</button></li>'}).join('')+'</ul>':'<p class="he">'+empty+'</p>')+'<button class="hb" data-new="'+k+':'+r.id+'">+ Add '+one+'</button>')}

function project(H,r,tab){
  var l=H.tasksOf(r),pb=H.playbook(r.id),done=H.doneOf(r),late=l.filter(H.isLate).length,top=tabs(H,r,tab);
  function col(name,list,fin,empty){return '<div><h3>'+name+(list.length?' <small>'+list.length+'</small>':'')+'</h3>'+(list.length?list.slice(0,fin?5:99).map(function(t){return '<div class="kc">'+(fin?'':tick(t))+'<div><b>'+esc(t.title)+'</b><small'+(!fin&&H.isLate(t)?' class="late"':'')+'>'+(fin?'Done '+MM.ago(t.completed_at):t.due_date?esc(MM.fmt(t.due_date)):'No date')+'</small></div></div>'}).join(''):'<p class="he">'+empty+'</p>')+'</div>'}
  function info(k,label){var d=H.docs.filter(function(x){return x.kind===k&&x.room===r.id&&x.status!=='done'});return '<li><button data-list="'+k+':'+r.id+'"><b>'+label+'</b><span>'+(d.length?esc(d[0].title)+(d.length>1?' and '+(d.length-1)+' more':''):'None yet')+'</span></button></li>'}
  if(tab==='tasks')return top+adder(H,r.id)+
    '<div class="h4">'+col('Late',l.filter(function(t){return H.isLate(t)&&t.status!=='doing'}),false,'Nothing is late.')+col('To do',l.filter(function(t){return !H.isLate(t)&&t.status!=='doing'}),false,'Nothing planned.')+col('In progress',l.filter(function(t){return t.status==='doing'}),false,'Nothing started.')+col('Done',done,true,'Nothing in the last 60 days.')+'</div>';
  if(tab==='playbook')return top+card(pb?esc(pb.title||'Playbook'):'Playbook',pb?'Version '+pb.version+', saved '+MM.ago(pb.created_at):'',pb?'<div class="hq"><button class="hb" data-pb="'+r.id+'">Edit or see older versions</button></div><div class="md pbf">'+window.brainMd(pb.body||'')+'</div>':'<p class="he">No playbook yet.</p><button class="hb" data-pbnew="'+r.id+'">Add a playbook</button>');
  if(tab==='goals')return top+'<div class="hg">'+papers(H,r,'goal','Goals 2027','a goal','No goals yet.')+papers(H,r,'priority','Priorities','a priority','No priorities yet.')+'</div>'+papers(H,r,'review','Reviews','a review','No reviews yet.');
  if(tab==='notes')return top+links(H,r.id)+papers(H,r,'note','Notes','a note','No notes yet.');
  return top+FLOW.pickup(H,r)+(r.id==='content'?STUDIO.card(H):'')+(r.files?FILES.card(r):'')+
    '<div class="hs"><button data-go="p-'+r.id+'.tasks"><b>'+l.length+'</b>open '+(l.length===1?'task':'tasks')+'</button><button data-go="p-'+r.id+'.tasks"><b>'+late+'</b>late</button><button data-go="p-'+r.id+'.tasks"><b>'+done.length+'</b>done in 60 days</button></div>'+
    adder(H,r.id)+(l.length?card('Next up',l.length>5?'5 of '+l.length:'',rows(H,l.slice(0,5),'')+(l.length>5?'<button class="hb" data-go="p-'+r.id+'.tasks">All tasks</button>':'')):'')+links(H,r.id)+
    '<div class="hg">'+card('Playbook',pb?'Version '+pb.version+', saved '+MM.ago(pb.created_at):'',pb?'<div class="pbx">'+window.brainMd(pb.body.slice(0,2500).replace(/\n[^\n]*$/,''))+'</div><button class="hb" data-go="p-'+r.id+'.playbook">Read the whole playbook</button><p class="hn">This is background, not a rulebook. Claude may suggest a better way.</p>':'<p class="he">No playbook yet.</p><button class="hb" data-pbnew="'+r.id+'">Add a playbook</button>')+
    '<div class="h1c">'+card('Goals and notes','','<ul class="il">'+info('goal','Goals 2027')+info('priority','Priorities')+info('note','Notes')+info('review','Reviews')+'</ul>')+(r.id==='content'?FLOW.posts(H):'')+'</div></div>'}

function nav(H,v){function a(k,t,r,n,late){return '<button data-go="'+k+'"'+(v===k||split(v)&&k==='p-'+split(v).id||k==='planner'&&/^planner-/.test(v)||k==='docs'&&/^doc-/.test(v)?' class="on" aria-current="page"':'')+'>'+(r?dot(r):'')+'<span>'+esc(t)+'</span>'+(n?'<b'+(late?' class="late"':'')+'>'+n+'</b>':'')+'</button>'}
  return '<nav aria-label="Hub"><button class="hx" data-close>← Back to the office</button>'+a('today','Today')+a('clients','Clients',null,FLOW.due().length)+a('planner','Planner '+YEAR)+a('projects','Projects')+a('docs','Documents')+'<div class="np">'+H.rooms.map(function(r){var l=H.tasksOf(r);return a('p-'+r.id,r.name,r,l.length,l.some(H.isLate))}).join('')+'</div></nav>'}
function roomIn(H,v){var s=split(v);return s&&TABS.some(function(t){return t[0]===s.tab})?H.room(s.id):null}
function valid(H,v){return v==='today'||v==='clients'||PLAN.views.indexOf(v)>-1||v==='projects'||PAPERS.valid(v)||FILES.valid(v)||!!roomIn(H,v)}
function page(v,H){var r=roomIn(H,v);return nav(H,v)+'<main>'+(r?project(H,r,split(v).tab):PLAN.views.indexOf(v)>-1?PLAN.page(v,H):v==='projects'?projects(H):PAPERS.valid(v)?PAPERS.page(v):v==='clients'?FLOW.clients(H):today(H))+'</main>'}

/* ---- the same pages, small, on the wall screens ---- */
var NAVY='#0B3048',LIME='#B9F12F',PEARL='#F2F0E9',GREY='#4A6474',F='"Source Sans 3",system-ui,sans-serif',D='"Schibsted Grotesk",system-ui,sans-serif';
function txt(c,s,x,y,max,font,col){c.font=font;c.fillStyle=col||NAVY;s=String(s);if(c.measureText(s).width>max){while(s.length>1&&c.measureText(s+'…').width>max)s=s.slice(0,-1);s=s.replace(/\s+$/,'')+'…'}c.fillText(s,x,y);return c.measureText(s).width}
function box(c,x,y,w,h,col,r){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r==null?10:r);c.fill()}
function ball(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function base(c,w,h,title,side,col){c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=PEARL;c.fillRect(0,0,w,h);c.fillStyle=NAVY;c.fillRect(0,0,w,92);var x=32;if(col){ball(c,44,47,13,col);x=72}c.font='600 28px '+F;var sw=side?c.measureText(side).width:0;txt(c,title,x,62,w-x-sw-60,'700 46px '+D,PEARL);if(side)txt(c,side,w-sw-30,58,sw+4,'600 28px '+F,LIME)}
var draw={
  /* what stands on the computer of a room: the same tabs and tasks that open when you click it */
  computer:function(c,w,h,H,r){
    var l=r.ceo?H.due():H.tasksOf(r),n=l.filter(H.isLate).length,t=r.ceo?['Today','Clients','Planner','Projects']:['Overview','Tasks','Playbook','Goals'],x=250;
    c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=PEARL;c.fillRect(0,0,w,h);c.fillStyle=NAVY;c.fillRect(0,0,226,h);ball(c,34,45,11,r.color);txt(c,r.name,56,54,158,'700 26px '+D,PEARL);
    t.forEach(function(s,i){var y=84+i*62;if(!i)box(c,14,y,198,50,LIME,9);txt(c,s,32,y+34,170,'600 27px '+F,i?PEARL:NAVY)});
    txt(c,r.ceo?'Today':'Next up',x+8,58,300,'700 38px '+D);if(n){box(c,w-150,22,124,46,'#FF8FA3',10);txt(c,n+' late',w-134,55,100,'600 28px '+F,'#3A0A14')}
    l.slice(0,3).forEach(function(q,i){var y=88+i*76;box(c,x,y,w-x-26,64,'#fff',10);c.strokeStyle=NAVY;c.lineWidth=3;c.strokeRect(x+20,y+19,26,26);txt(c,q.title,x+66,y+43,w-x-130,'600 32px '+F)});if(!l.length)txt(c,'Nothing open',x+8,136,500,'600 34px '+F,GREY);
    box(c,x,h-88,w-x-26,62,NAVY,10);txt(c,'Click to open the computer',x+24,h-46,w-x-80,'600 32px '+F,LIME)},
  today:function(c,w,h,H){var l=H.due(),t3=H.ceo.ceo?FLOW.three(H):[],n=l.filter(H.isLate).length;base(c,w,h,'Today',n?n+' late':l.length?l.length+' to do':'');
    if(!l.length&&!t3.length){txt(c,'Nothing due today',32,170,w-64,'600 38px '+D);return}
    l=t3.concat(l.filter(function(t){return t3.indexOf(t)<0}));
    var m=Math.floor((h-110)/62);l.slice(0,m).forEach(function(t,i){var y=108+i*62,r=H.roomOf(t);box(c,24,y,w-48,54,i<t3.length?'#E1F0B1':'#fff');ball(c,52,y+27,9,r?r.color:GREY);txt(c,t.title,78,y+37,w-250,'600 29px '+F);if(H.isLate(t)){box(c,w-128,y+11,84,32,'#FF8FA3',8);txt(c,'late',w-110,y+35,60,'600 25px '+F,'#3A0A14')}})},
  planner:PLAN.draw,
  clients:function(c,w,h,H){FLOW.draw(c,w,h,H,{base:base,txt:txt,box:box,F:F,D:D,GREY:GREY})},
  projects:function(c,w,h,H){base(c,w,h,'Projects',String(H.rooms.length));var n=Math.ceil(H.rooms.length/2),rh=(h-112)/n;H.rooms.forEach(function(r,i){var x=24+(i>=n?1:0)*(w/2-12),y=104+(i%n)*rh,k=H.tasksOf(r),bw=w/2-36;box(c,x,y,bw,rh-7,'#fff',7);ball(c,x+22,y+rh/2-3,8,r.color);txt(c,r.name,x+42,y+rh/2+6,bw-90,'600 25px '+F);if(k.length)txt(c,k.length,x+bw-34,y+rh/2+6,40,'600 25px '+F,k.some(H.isLate)?'#B3203C':GREY)})},
  board:function(c,w,h,H,r){var l=H.tasksOf(r),n=l.filter(H.isLate).length;base(c,w,h,r.name,n?n+' late':'',r.color);
    var cols=[['To do',l.filter(function(t){return t.status!=='doing'})],['In progress',l.filter(function(t){return t.status==='doing'})],['Done',H.doneOf(r)]],cw=(w-48-32)/3;
    cols.forEach(function(q,i){var x=24+i*(cw+16);box(c,x,110,cw,h-130,'#E3DFD2');txt(c,q[0],x+18,152,cw-80,'600 30px '+D);q[1].slice(0,Math.floor((h-190)/68)).forEach(function(t,k){var y=172+k*68,lt=i<2&&H.isLate(t);box(c,x+12,y,cw-24,58,lt?'#FFD3DB':'#fff',8);txt(c,t.title,x+26,y+38,cw-52,'600 27px '+F)});if(!q[1].length)txt(c,'Nothing here',x+18,204,cw-30,'400 27px '+F,GREY)})},
  playbook:function(c,w,h,H,r){var p=H.playbook(r.id);base(c,w,h,'Playbook',p?'v'+p.version:'');if(!p){txt(c,'None yet',32,170,w-64,'600 38px '+D);return}
    var y=150;p.body.split('\n').map(function(s){return {h:/^#{2,}\s/.test(s),t:s.replace(/^#+\s*|^[-*]\s+(\[.\]\s*)?|^>\s*/,'').replace(/[*_`|]/g,'').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').trim(),one:/^#\s/.test(s)}}).filter(function(s){return s.t&&!s.one&&!/^[-: ]+$/.test(s.t)}).some(function(s){if(s.h)y+=10;txt(c,s.t,30,y,w-60,(s.h?'600 32px '+D:'400 27px '+F),s.h?NAVY:GREY);y+=s.h?42:37;return y>h-14})}
};
return {from:from,split:split,tick:tick,dot:dot,page:page,valid:valid,draw:draw,plural:plural};
})();
