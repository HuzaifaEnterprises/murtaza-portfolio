/* The hub: the big screens that open from the walls of the office. Pages only, no data access.
   HUB.page(view, H) gives the HTML of a page. HUB.draw paints the small picture of it on the wall. H is made in brain.js.
   Views: today, planner, projects, p-<room id>. Clicks are handled in brain.js through the data- attributes. */
window.HUB=(function(){
var esc=MM.esc,MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],YEAR=2027;
function dot(r){return '<i class="hd" style="--c:'+(r?r.color:'#B1BABC')+'"></i>'}
function plural(n,w){return n+' '+w+(n===1?'':'s')}
function card(title,side,body,cls){return '<section class="hc '+(cls||'')+'"><div class="ht"><h2>'+title+'</h2>'+(side?'<span>'+side+'</span>':'')+'</div>'+body+'</section>'}
function tick(t){return '<button class="hk" data-done="'+esc(t.id)+'" aria-label="Mark done: '+esc(t.title)+'"><svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg></button>'}
function row(H,t){var r=H.roomOf(t);return '<li>'+tick(t)+dot(r)+'<div><b>'+esc(t.title)+'</b><small>'+esc((r?r.name:t.list_name)+(t.status==='doing'?', in progress':''))+'</small></div>'+(t.due_date?'<span'+(H.isLate(t)?' class="late"':'')+'>'+esc(MM.fmt(t.due_date))+'</span>':'')+'</li>'}
function rows(H,l,empty){return l.length?'<ul class="hl">'+l.map(function(t){return row(H,t)}).join('')+'</ul>':'<p class="he">'+empty+'</p>'}
/* one line in, one task out. It does not start Claude: the note under it says so */
function adder(H,id){return '<form class="ha" data-add="'+(id||'')+'"><label for="hq">What should we work on?</label><div><input id="hq" name="title" maxlength="300" autocomplete="off" placeholder="'+(id?'Something for '+esc(H.room(id).name):'For example: create a reel for Bubble Bath Bars')+'">'+
  (id?'':'<select name="room" aria-label="Project">'+H.rooms.map(function(r){return '<option value="'+r.id+'"'+(r.ceo?' selected':'')+'>'+esc(r.ceo?'My own tasks':r.name)+'</option>'}).join('')+'</select>')+
  '<select name="when" aria-label="When"><option value="0">Today</option><option value="1">Tomorrow</option><option value="7">In a week</option><option value="">No date</option></select><button>Add task</button></div><small>This adds a task to your list. Giving Claude the command from here is not connected yet.</small></form>'}
function off(title,text){return card(title,'Not connected yet','<p class="he">'+text+'</p>','off')}

function today(H){
  var due=H.due(),late=due.filter(H.isLate),now=due.filter(function(t){return !H.isLate(t)}),days=H.reviewDays();
  return '<header><h1>'+esc(new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'}))+'</h1></header>'+adder(H)+
    '<div class="hg">'+card('My tasks today',now.length?String(now.length):'',rows(H,now,'Nothing else is due today.')+'<a class="hb" href="/FMMM/tasks">Open the task board</a>')+
    card('Waiting on you',late.length?late.length+' late':'',rows(H,late,'Nothing is late.'))+'</div>'+
    '<div class="hs"><div><b>'+H.done(7).length+'</b>done in 7 days</div><button data-visitors><b>'+H.visitors(7)+'</b>visitors in 7 days</button><button data-new="review:*"><b>'+(days===null?'None':days)+'</b>'+(days===null?'reviews yet. Write one':days===1?'day since your review':'days since your review')+'</button></div>'+
    '<div class="hg">'+off('Claude is working on','Work that Claude is doing for you will be listed here.')+off('Email that matters','Your supplier Gmail and your personal Gmail will show here.')+'</div>'}

var week=0; /* weeks from now, in the planner */
function monday(n){var d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7+n*7);return d}
function iso(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function days(H,n){return [0,1,2,3,4,5,6].map(function(i){var d=monday(n);d.setDate(d.getDate()+i);var k=iso(d);return {d:d,k:k,l:H.tasks.filter(function(t){return t.due_date===k}).map(function(t){return {t:t.title,r:H.roomOf(t)}}).concat(H.docs.filter(function(x){return x.due_date===k&&x.status!=='done'}).map(function(x){return {t:x.title,r:H.room(x.room)}}))}})}
function mainGoals(H){return H.docs.filter(function(d){return d.kind==='goal'&&d.room===H.ceo.id})}
/* how far through the year a date is, 0 to 1 */
function part(s){return Math.max(0,Math.min(1,(new Date(s+'T12:00:00')-new Date(YEAR+'-01-01T00:00:00'))/(365*864e5)))}
function planner(H){
  var g=mainGoals(H),all=H.docs.filter(function(d){return d.kind==='goal'}).length,w=days(H,week),a=w[0].d,b=w[6].d;
  var dated=H.docs.filter(function(d){return (d.kind==='goal'||d.kind==='priority')&&d.due_date&&d.due_date.slice(0,4)===String(YEAR)}).sort(function(x,y){return x.due_date.localeCompare(y.due_date)});
  function goal(i){var d=g[i];return d?'<button class="hc mg" data-edit="'+esc(d.id)+'"><small>Main goal '+(i+1)+(d.status==='done'?', done':'')+'</small><b>'+esc(d.title)+'</b><small>'+(d.due_date?'By '+esc(MM.fmt(d.due_date)):'No date yet')+'</small></button>':
    '<button class="hc mg mgn" data-new="goal:'+H.ceo.id+'"><small>Main goal '+(i+1)+'</small><b>Not set yet</b><small>Write it down</small></button>'}
  var bars=H.rooms.map(function(r){var l=dated.filter(function(d){return d.room===r.id});return l.length?'<div class="yr"><b>'+esc(r.name)+'</b><div>'+l.map(function(d){
    var from=Math.min(part(d.created_at.slice(0,10)),part(d.due_date)-.04),x=Math.max(0,from),end=Math.max(part(d.due_date),x+.04);
    return '<button data-edit="'+esc(d.id)+'" style="--c:'+r.color+';margin-left:'+(x*100).toFixed(1)+'%;--w:'+((end-x)*100).toFixed(1)+'%"><i></i><span>'+esc(d.title)+'</span></button>'}).join('')+'</div></div>':''}).join('');
  return '<header><h1>Planner '+YEAR+'</h1><button class="hb" data-list="goal:*">All goals'+(all?' ('+all+')':'')+'</button></header><div class="hg3">'+goal(0)+goal(1)+goal(2)+'</div>'+
    card('The year','Goals and priorities with a date',bars?'<div class="yw"><div class="yy"><div class="yr yh"><b></b><div>'+MON.map(function(m){return '<span>'+m+'</span>'}).join('')+'</div></div>'+bars+'</div></div>':'<p class="he">Nothing has a date in '+YEAR+' yet. Give a goal a due date and it shows here as a bar.</p><button class="hb" data-new="goal:*">Add a goal</button>')+
    '<section><div class="ht wk"><h2>'+(week===0?'This week':week===1?'Next week':'Week')+'</h2><span>'+a.getDate()+' '+MON[a.getMonth()]+' to '+b.getDate()+' '+MON[b.getMonth()]+'</span><button class="hb" data-week="-1" aria-label="Week before">←</button><button class="hb" data-week="1" aria-label="Week after">→</button></div><div class="h7">'+
    w.map(function(d){return '<div class="'+(d.k===MM.today()?'tdy':'')+(d.l.length?'':' free')+'"><h3>'+d.d.toLocaleDateString(undefined,{weekday:'short'})+' '+d.d.getDate()+'</h3>'+d.l.map(function(x){return '<p>'+dot(x.r)+'<span>'+esc(x.t)+'</span></p>'}).join('')+'</div>'}).join('')+'</div></section>'}

function projects(H){return '<header><h1>Projects</h1></header><div class="hp">'+H.rooms.map(function(r){var l=H.tasksOf(r),lt=l.filter(H.isLate).length,pb=H.playbook(r.id);
  return '<button class="hc" data-go="p-'+r.id+'"><b>'+dot(r)+esc(r.name)+'</b><span>'+(l.length?'Next: '+esc(l[0].title):'No open tasks')+'</span><small>'+(l.length?plural(l.length,'open task')+(lt?', '+lt+' late':''):'')+(l.length?'. ':'')+(pb?'Playbook saved '+MM.ago(pb.created_at):'No playbook')+'</small></button>'}).join('')+'</div>'}

function project(H,r){
  var l=H.tasksOf(r),pb=H.playbook(r.id),done=H.doneOf(r);
  function col(name,list,fin,empty){return '<div><h3>'+name+(list.length?' <small>'+list.length+'</small>':'')+'</h3>'+(list.length?list.slice(0,fin?5:99).map(function(t){return '<div class="kc">'+(fin?'':tick(t))+'<div><b>'+esc(t.title)+'</b><small>'+(fin?'Done '+MM.ago(t.completed_at):t.due_date?esc(MM.fmt(t.due_date)):'No date')+'</small></div></div>'}).join(''):'<p class="he">'+empty+'</p>')+'</div>'}
  function info(k,label){var d=H.docs.filter(function(x){return x.kind===k&&x.room===r.id&&x.status!=='done'});return '<li><button data-list="'+k+':'+r.id+'"><b>'+label+'</b><span>'+(d.length?esc(d[0].title)+(d.length>1?' and '+(d.length-1)+' more':''):'None yet')+'</span></button></li>'}
  return '<header><h1>'+dot(r)+esc(r.name)+'</h1></header>'+adder(H,r.id)+
    '<div class="h4">'+col('Waiting on you',l.filter(H.isLate),false,'Nothing is late.')+col('To do',l.filter(function(t){return !H.isLate(t)&&t.status!=='doing'}),false,'Nothing planned.')+col('In progress',l.filter(function(t){return !H.isLate(t)&&t.status==='doing'}),false,'Nothing started.')+col('Done',done,true,'Nothing in the last 60 days.')+'</div>'+
    '<div class="hg">'+card('Playbook',pb?'Version '+pb.version+', saved '+MM.ago(pb.created_at):'',pb?'<div class="pbx">'+window.brainMd(pb.body.slice(0,2500).replace(/\n[^\n]*$/,''))+'</div><button class="hb" data-pb="'+r.id+'">Read the whole playbook</button><p class="hn">This is background, not a rulebook. Claude may suggest a better way.</p>':'<p class="he">No playbook yet.</p><button class="hb" data-pbnew="'+r.id+'">Add a playbook</button>')+
    '<div class="h1c">'+card('Goals and notes','','<ul class="il">'+info('goal','Goals 2027')+info('priority','Priorities')+info('note','Notes')+info('review','Reviews')+'</ul>')+off('Files from Google Drive','The files of this project will show here.')+'</div></div>'}

function nav(H,v){function a(k,t,r,n,late){return '<button data-go="'+k+'"'+(v===k?' class="on" aria-current="page"':'')+'>'+(r?dot(r):'')+'<span>'+esc(t)+'</span>'+(n?'<b'+(late?' class="late"':'')+'>'+n+'</b>':'')+'</button>'}
  return '<nav aria-label="Hub"><button class="hx" data-close>← Back to the office</button>'+a('today','Today')+a('planner','Planner '+YEAR)+a('projects','Projects')+'<div class="np">'+H.rooms.map(function(r){var l=H.tasksOf(r);return a('p-'+r.id,r.name,r,l.length,l.some(H.isLate))}).join('')+'</div></nav>'}
function roomIn(H,v){return /^p-/.test(v)?H.room(v.slice(2)):null}
function valid(H,v){return v==='today'||v==='planner'||v==='projects'||!!roomIn(H,v)}
function page(v,H){var r=roomIn(H,v);return nav(H,v)+'<main>'+(r?project(H,r):v==='planner'?planner(H):v==='projects'?projects(H):today(H))+'</main>'}

/* ---- the same pages, small, on the wall screens ---- */
var NAVY='#0B3048',LIME='#B9F12F',PEARL='#F2F0E9',GREY='#4A6474',F='"Source Sans 3",system-ui,sans-serif',D='"Schibsted Grotesk",system-ui,sans-serif';
function txt(c,s,x,y,max,font,col){c.font=font;c.fillStyle=col||NAVY;s=String(s);if(c.measureText(s).width>max){while(s.length>1&&c.measureText(s+'…').width>max)s=s.slice(0,-1);s=s.replace(/\s+$/,'')+'…'}c.fillText(s,x,y);return c.measureText(s).width}
function box(c,x,y,w,h,col,r){c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r==null?10:r);c.fill()}
function ball(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function base(c,w,h,title,side,col){c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=PEARL;c.fillRect(0,0,w,h);c.fillStyle=NAVY;c.fillRect(0,0,w,92);var x=32;if(col){ball(c,44,47,13,col);x=72}c.font='600 28px '+F;var sw=side?c.measureText(side).width:0;txt(c,title,x,62,w-x-sw-60,'700 46px '+D,PEARL);if(side)txt(c,side,w-sw-30,58,sw+4,'600 28px '+F,LIME)}
var draw={
  today:function(c,w,h,H){var l=H.due(),n=l.filter(H.isLate).length;base(c,w,h,'Today',n?n+' late':l.length?l.length+' to do':'');
    if(!l.length){txt(c,'Nothing due today',32,170,w-64,'600 38px '+D);return}
    var m=Math.floor((h-110)/62);l.slice(0,m).forEach(function(t,i){var y=108+i*62,r=H.roomOf(t);box(c,24,y,w-48,54,'#fff');ball(c,52,y+27,9,r?r.color:GREY);txt(c,t.title,78,y+37,w-250,'600 29px '+F);if(H.isLate(t)){box(c,w-128,y+11,84,32,'#FF8FA3',8);txt(c,'late',w-110,y+35,60,'600 25px '+F,'#3A0A14')}})},
  planner:function(c,w,h,H){base(c,w,h,'Planner '+YEAR);var g=mainGoals(H),gw=(w-48-32)/3;
    [0,1,2].forEach(function(i){var x=24+i*(gw+16);box(c,x,110,gw,136,'#fff');txt(c,'Goal '+(i+1),x+18,150,gw-30,'400 25px '+F,GREY);txt(c,g[i]?g[i].title:'Not set yet',x+18,196,gw-32,'600 29px '+D)});
    txt(c,'This week',26,300,300,'600 32px '+D);var dw=(w-48-6*8)/7;days(H,0).forEach(function(d,i){var x=24+i*(dw+8),now=d.k===MM.today();box(c,x,320,dw,h-344,now?LIME:'#fff',8);txt(c,'MTWTFSS'[i],x+12,356,dw,'600 27px '+D);d.l.slice(0,4).forEach(function(q,k){ball(c,x+22+(k%2)*28,382+(k>>1)*28,9,q.r?q.r.color:GREY)})})},
  projects:function(c,w,h,H){base(c,w,h,'Projects',String(H.rooms.length));var n=Math.ceil(H.rooms.length/2),rh=(h-112)/n;H.rooms.forEach(function(r,i){var x=24+(i>=n?1:0)*(w/2-12),y=104+(i%n)*rh,k=H.tasksOf(r),bw=w/2-36;box(c,x,y,bw,rh-7,'#fff',7);ball(c,x+22,y+rh/2-3,8,r.color);txt(c,r.name,x+42,y+rh/2+6,bw-90,'600 25px '+F);if(k.length)txt(c,k.length,x+bw-34,y+rh/2+6,40,'600 25px '+F,k.some(H.isLate)?'#B3203C':GREY)})},
  board:function(c,w,h,H,r){var l=H.tasksOf(r),n=l.filter(H.isLate).length;base(c,w,h,r.name,n?n+' late':'',r.color);
    var cols=[['To do',l.filter(function(t){return t.status!=='doing'})],['In progress',l.filter(function(t){return t.status==='doing'})],['Done',H.doneOf(r)]],cw=(w-48-32)/3;
    cols.forEach(function(q,i){var x=24+i*(cw+16);box(c,x,110,cw,h-130,'#E3DFD2');txt(c,q[0],x+18,152,cw-80,'600 30px '+D);q[1].slice(0,Math.floor((h-190)/68)).forEach(function(t,k){var y=172+k*68,lt=i<2&&H.isLate(t);box(c,x+12,y,cw-24,58,lt?'#FFD3DB':'#fff',8);txt(c,t.title,x+26,y+38,cw-52,'600 27px '+F)});if(!q[1].length)txt(c,'Nothing here',x+18,204,cw-30,'400 27px '+F,GREY)})},
  playbook:function(c,w,h,H,r){var p=H.playbook(r.id);base(c,w,h,'Playbook',p?'v'+p.version:'');if(!p){txt(c,'None yet',32,170,w-64,'600 38px '+D);return}
    var y=150;p.body.split('\n').map(function(s){return {h:/^#{2,}\s/.test(s),t:s.replace(/^#+\s*|^[-*]\s+(\[.\]\s*)?|^>\s*/,'').replace(/[*_`|]/g,'').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').trim(),one:/^#\s/.test(s)}}).filter(function(s){return s.t&&!s.one&&!/^[-: ]+$/.test(s.t)}).some(function(s){if(s.h)y+=10;txt(c,s.t,30,y,w-60,(s.h?'600 32px '+D:'400 27px '+F),s.h?NAVY:GREY);y+=s.h?42:37;return y>h-14})}
};
return {page:page,valid:valid,draw:draw,plural:plural,shiftWeek:function(n){week+=n},resetWeek:function(){week=0}};
})();
