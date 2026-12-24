/* Planner 2027: day, week, year and map, in the hub look. Saved in the private table planner_items, one row per key:
   "setup" (habits, streaks, book, life wheel), "day:2027-01-05" (water, sleep, line of the day...), "plan:<id>" (something at a time).
   planner_set merges the fields you send into a row, so a phone and a laptop do not undo each other. Goals and tasks come from the hub (H). */
window.PLAN=(function(){
var esc=MM.esc,YEAR=2027,LEN=365,MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
var AREAS=['Body','Mind','Work','Money','Love','Family','Fun','Growth'],MOOD=['Rough','Low','Okay','Good','Great'],ENERGY=['Empty','Low','Steady','High','Full'];
var rows={},ctx=null,day=null,week=0,open=null,failed=false;
function D(k){var p=k.split('-');return new Date(+p[0],p[1]-1,+p[2],12)}
function add(k,n){var d=D(k);d.setDate(d.getDate()+n);return MM.iso(d)}
function gap(a,b){return Math.round((D(b)-D(a))/864e5)}
function cur(){return day||MM.today()}
function dd(k){return rows['day:'+k]||{}}
function setup(){return rows.setup||{}}
function plans(k){return Object.keys(rows).filter(function(x){return /^plan:/.test(x)&&rows[x]._day===k}).map(function(x){return Object.assign({id:x},rows[x])}).sort(function(a,b){return a.time.localeCompare(b.time)})}
function mins(t){return +t.slice(0,2)*60+ +t.slice(3,5)}
function hhmm(m){return ('0'+Math.floor(m/60)).slice(-2)+':'+('0'+m%60).slice(-2)}
function clock(t){var h=+t.slice(0,2),m=t.slice(3,5);return (h%12||12)+(m==='00'?'':':'+m)+(h<12?'am':'pm')}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}

async function load(sb){
  var r=await Promise.all([sb.from('planner_items').select('key,day,data').is('day',null),sb.from('planner_items').select('key,day,data').like('key','day:%').order('day',{ascending:false}).limit(800),
    sb.from('planner_items').select('key,day,data').like('key','plan:%').gte('day',add(MM.today(),-60)).order('day').limit(1000)]);
  failed=r.some(function(x){return x.error});if(failed)return;rows={};r.forEach(function(x){(x.data||[]).forEach(function(q){rows[q.key]=Object.assign({},q.data,{_day:q.day})})})}
/* show it at once, save behind it, and put it back when saving fails */
async function save(key,d,patch,quiet){
  if(failed){MM.toast('The planner did not load. Reload the page first.');return false}
  var was=rows[key];rows[key]=Object.assign({},was,patch,{_day:d||was&&was._day||null});if(!quiet)ctx.paint();
  var x=await ctx.sb().rpc('planner_set',{p_key:key,p_day:d||null,p_patch:patch});
  if(x.error){if(was)rows[key]=was;else delete rows[key];ctx.paint();MM.toast('Could not save. Try again.');return false}return true}
function saveDay(p,quiet){return save('day:'+cur(),cur(),p,quiet)}
async function drop(key){var was=rows[key];delete rows[key];ctx.paint();var x=await ctx.sb().from('planner_items').delete().eq('key',key);if(x.error){rows[key]=was;ctx.paint();MM.toast('Could not delete. Try again.')}}

/* ---------- pieces ---------- */
function box(cls,title,side,body){return '<section class="pcd '+cls+'"><div class="pt"><h2>'+title+'</h2><span>'+(side||'')+'</span></div>'+body+'</section>'}
function btn(act,label,cls,aria){return '<button data-pl="'+act+'" class="'+(cls||'pb')+'"'+(aria?' aria-label="'+aria+'"':'')+'>'+label+'</button>'}
function ring(p,txt,sub){return '<div class="pring"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><circle class="v" cx="40" cy="40" r="34" pathLength="100" stroke-dasharray="'+Math.max(0,Math.min(100,p*100)).toFixed(1)+' 100"/></svg><b>'+txt+'<small>'+sub+'</small></b></div>'}
function meter(p){return '<div class="pm"><i style="width:'+Math.max(0,Math.min(100,p*100)).toFixed(1)+'%"></i></div>'}
function line(id,ph,label){return '<form class="pf" data-plf="'+id+'"><input id="pl-'+id+'" name="v" maxlength="200" autocomplete="off" placeholder="'+ph+'" aria-label="'+label+'"><button aria-label="'+label+'">+</button></form>'}
function checks(b){return (String(b||'').match(/^\s*[-*]\s+\[[ xX]\]\s+.+$/gm)||[]).map(function(l){return {done:/\[[xX]\]/.test(l),t:l.replace(/^\s*[-*]\s+\[.\]\s+/,'')}})}
function words(b){return String(b||'').split('\n').filter(function(l){return l.trim()&&!/^\s*[-*]\s+\[.\]/.test(l)}).join(' ')}
function goals(H){return H.docs.filter(function(d){return d.kind==='goal'&&d.room===H.ceo.id})}
function late(d){return d.status!=='done'&&d.due_date&&d.due_date<MM.today()}

/* ---------- day ---------- */
function dayPage(H){
  var k=cur(),t=dd(k),s=setup(),d=D(k),now=MM.today(),to=gap(k,YEAR+'-01-01'),n=gap(YEAR+'-01-01',k)+1,pl=plans(k),pd=pl.filter(function(p){return p.done}).length;
  var due=H.tasks.filter(function(x){return x.due_date===k}),list=H.tasks.filter(function(x){return !x.due_date||(k===now&&x.due_date<now)}).sort(function(a,b){return String(b.due_date||'').localeCompare(String(a.due_date||''))});
  var h=new Date().getHours(),left=k===now?24-h:0,water=t.water||0,sleep=t.sleep||0,move=t.move||0,pages=t.pages||0,book=s.book||{},goalP=book.goal||20;
  var hm=new Date(),nx=pl.filter(function(p){return !p.done&&(k>now||k===now&&mins(p.time)+p.len>hm.getHours()*60+hm.getMinutes())})[0]; /* not one that is already over */
  var nights=[6,5,4,3,2,1,0].map(function(i){var q=add(k,-i);return {k:q,v:dd(q).sleep||0}}),real=nights.filter(function(q){return q.v}),avg=real.length?real.reduce(function(a,q){return a+q.v},0)/real.length:0;
  var wk=[0,1,2,3,4,5,6].reduce(function(a,i){return a+(dd(add(k,-i)).pages||0)},0),hb=s.habits||[],hd=t.habits||{},st=s.streaks||[],three=t.top||['','',''],td=t.topDone||{};
  var old=Object.keys(rows).filter(function(x){return /^day:/.test(x)&&rows[x].line&&x.slice(4)<k}).sort().reverse().slice(0,3);
  function check(kind,cur0,names){return '<div class="pck">'+names.map(function(w,i){return '<button data-pl="'+kind+':'+(i+1)+'" aria-pressed="'+(cur0===i+1)+'"><i style="--n:'+(i+1)+'"></i>'+w+'</button>'}).join('')+'</div>'}
  return '<div class="pg">'+
    '<section class="pcd pday"><div class="pnav">'+btn('day:-1','←','pb','Day before')+(k===now?'':btn('day:0','Today'))+btn('day:1','→','pb','Day after')+'</div><div class="pd"><b>'+MON[d.getMonth()]+' <em>'+d.getDate()+'</em></b>'+(k===now?ring(left/24,left,'hours left'):'')+'</div><p>'+d.toLocaleDateString(undefined,{weekday:'long'})+(k===now?'. '+MM.greet()+'.':'')+(nx?' Next: '+esc(nx.title)+' at '+clock(nx.time)+'.':'')+'</p><div class="pyr"><span>'+(to>0?H.plural(to,'day')+' to '+YEAR:n>LEN?YEAR+' is over':'Day '+n+' of '+LEN)+'</span></div>'+meter(to>0?(LEN-to)/LEN:n/LEN)+'</section>'+
    box('phead','Clear your head','','<form data-plf="dump"><textarea id="pl-dump" name="v" rows="4" aria-label="Clear your head" placeholder="One thing on each line:&#10;call the bank tomorrow 4pm&#10;lunch with a friend friday 1pm&#10;order new cartons"></textarea><button class="pb lit">Sort it →</button></form>')+
    box('ptri','Top 3','','<ul class="pl">'+[0,1,2].map(function(i){return '<li><button class="po" data-pl="top:'+i+'" aria-pressed="'+!!td[i]+'" aria-label="Done"></button><input id="pl-top'+i+'" data-pli="top:'+i+'" maxlength="120" value="'+esc(three[i]||'')+'" placeholder="'+['The one that matters','Then this','And this'][i]+'" aria-label="Top '+(i+1)+'"></li>'}).join('')+'</ul>')+
    box('pplan','Plan of the day',pl.length?pd+' of '+pl.length:'','<ul class="pl">'+pl.map(function(p){return '<li><button class="po" data-pl="done:'+p.id+'" aria-pressed="'+!!p.done+'" aria-label="Done"></button><button class="pe'+(p.done?' x':'')+'" data-pl="edit:'+p.id+'"><b>'+esc(p.title)+'</b><small>'+clock(p.time)+', '+(p.len>=60?p.len/60+' h':p.len+' min')+'</small></button></li>'}).join('')+due.map(function(x){return '<li><button class="po" data-done="'+esc(x.id)+'" aria-label="Mark done: '+esc(x.title)+'"></button><div class="pe"><b>'+esc(x.title)+'</b><small>'+esc((H.roomOf(x)||{name:x.list_name}).name)+'</small></div></li>'}).join('')+'</ul>'+(pl.length||due.length?'':'<p>Nothing planned yet.</p>')+line('plan','Add: lunch with a friend 1pm','Add to the plan'))+
    box('pwater','Water',water+' of 8','<div class="pw"><div class="pgl"><i style="height:'+Math.min(100,water/8*100)+'%"></i></div><b>'+water+'<small>glasses</small></b></div><div class="pr">'+btn('water:-1','−','pb','One glass less')+btn('water:1','+ 1','pb lit','One glass more')+'</div>')+
    box('psleep','Sleep',avg?'7 nights: '+avg.toFixed(1)+' h':'','<div class="pw"><b>'+(sleep||'–')+'<small>hours</small></b><div class="pr">'+btn('sleep:-0.5','−','pb','Half an hour less')+btn('sleep:0.5','+','pb lit','Half an hour more')+'</div></div><div class="pbars">'+nights.map(function(q){return '<div><i class="'+(q.k===k?'on':'')+'" style="height:'+Math.min(100,q.v/10*100)+'%"></i><span>'+WD[D(q.k).getDay()][0]+'</span></div>'}).join('')+'</div>')+
    box('pmove','Move','Goal 30 min','<div class="pw">'+ring(move/30,move,'min')+'<div class="pr">'+btn('move:10','+ 10','pb lit','10 minutes more')+btn('move:5','+ 5','pb','5 minutes more')+btn('move:-5','− 5','pb','5 minutes less')+'</div></div>')+
    box('phab','Habits',hb.length?hb.filter(function(q){return hd[q.id]}).length+' of '+hb.length:'','<ul class="pl">'+hb.map(function(q){return '<li><button class="po" data-pl="habit:'+q.id+'" aria-pressed="'+!!hd[q.id]+'" aria-label="Done: '+esc(q.t)+'"></button><b>'+esc(q.t)+'</b><span class="p7" aria-hidden="true">'+[6,5,4,3,2,1,0].map(function(i){return '<i class="'+((dd(add(k,-i)).habits||{})[q.id]?'on':'')+'"></i>'}).join('')+'</span>'+btn('nohabit:'+q.id,'✕','pq','Remove habit '+esc(q.t))+'</li>'}).join('')+'</ul>'+(hb.length?'':'<p>Write the first habit you want to keep.</p>')+line('habit','New habit','Add a habit'))+
    box('pread','Reading',wk?wk+' pages in 7 days':'','<button class="pe" data-pl="book"><b>'+esc(book.t||'Which book are you reading?')+'</b></button><div class="pw"><b>'+pages+'<small>of '+goalP+' pages</small></b></div>'+meter(pages/goalP)+'<div class="pr">'+btn('pages:-1','− 1','pb','One page less')+btn('pages:1','+ 1','pb','One page more')+btn('pages:5','+ 5','pb lit','5 pages more')+'</div>')+
    box('plist','The list',list.length?list.length+' open':'','<ul class="pl">'+list.slice(0,12).map(function(x){return '<li><button class="po" data-done="'+esc(x.id)+'" aria-label="Mark done: '+esc(x.title)+'"></button><div class="pe"><b>'+esc(x.title)+'</b>'+(x.due_date?'<small class="plt">late, '+esc(MM.fmt(x.due_date))+'</small>':'')+'</div></li>'}).join('')+'</ul>'+(list.length>12?'<p>And '+(list.length-12)+' more on the task board.</p>':list.length?'':'<p>Nothing waiting without a date.</p>')+line('task','Add a thing with no time on it','Add to the list'))+
    box('pstr','Streaks','Days since','<ul class="pl">'+st.map(function(q){var n=Math.max(0,gap(q.from,now)),next=[7,14,30,60,90,180,365,1000].filter(function(x){return x>n})[0]||n;return '<li><b class="pn">'+n+'</b><div class="pe"><b>'+esc(q.t)+'</b><small>'+(next-n)+' to go to '+next+(q.best?', best '+q.best:'')+'</small>'+meter(n/next)+'</div>'+btn('slip:'+q.id,'Slipped','pb')+btn('nostreak:'+q.id,'✕','pq','Remove streak '+esc(q.t))+'</li>'}).join('')+'</ul>'+(st.length?'':'<p>Something to stay away from, counted from today.</p>')+line('streak','For example: no sugar on weekdays','Start a streak'))+
    box('pchk','Check in','','<h3>Mood</h3>'+check('mood',t.mood,MOOD)+'<h3>Energy</h3>'+check('energy',t.energy,ENERGY))+
    box('pline','One line a day','','<textarea id="pl-line" data-pli="line" rows="2" maxlength="600" aria-label="One line a day" placeholder="What is worth remembering about this day?">'+esc(t.line||'')+'</textarea>'+old.map(function(x){return '<p><b>'+MM.fmt(x.slice(4))+'</b> '+esc(rows[x].line)+'</p>'}).join(''))+
    '</div>'}

/* ---------- week ---------- */
var H0=6,H1=24,PX=44;
function monday(n){var d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7+n*7);return MM.iso(d)}
function weekPage(H){
  var m=monday(week),ks=[0,1,2,3,4,5,6].map(function(i){return add(m,i)}),now=MM.today(),e=D(ks[6]),a=D(m),all=ks.reduce(function(l,k){return l.concat(plans(k))},[]);
  var hrs=all.reduce(function(x,p){return x+p.len},0)/60,wat=ks.reduce(function(x,k){return x+(dd(k).water||0)},0),mv=ks.reduce(function(x,k){return x+(dd(k).move||0)},0),pg=ks.reduce(function(x,k){return x+(dd(k).pages||0)},0);
  function lanes(l){ /* things at the same time stand side by side */
    var ends=[];l.forEach(function(p){var s=mins(p.time),i=0;while(ends[i]>s)i++;ends[i]=s+Math.max(p.len,30);p.lane=i});l.n=Math.max(1,ends.length);return l}
  return '<div class="pwk"><h2>'+a.getDate()+' '+MON[a.getMonth()]+' to '+e.getDate()+' '+MON[e.getMonth()]+'</h2>'+btn('week:-1','←','pb','Week before')+(week?btn('week:0','This week'):'')+btn('week:1','→','pb','Week after')+'</div>'+
    '<div class="pcd pgrid"><div class="pgi"><div class="phr"><div></div>'+ks.map(function(k){var due=H.tasks.filter(function(x){return x.due_date===k});return '<div class="'+(k===now?'on':'')+'"><button data-pl="goto:'+k+'"><small>'+WD[D(k).getDay()]+'</small><b>'+D(k).getDate()+'</b></button>'+due.slice(0,3).map(function(x){return '<span>'+esc(x.title)+'</span>'}).join('')+(due.length>3?'<span>+ '+(due.length-3)+' more</span>':'')+'</div>'}).join('')+'</div>'+
    '<div class="pbd" style="--h:'+PX+'px"><div class="pti">'+Array.from({length:H1-H0},function(_,i){return '<span>'+clock(hhmm((i+H0)*60))+'</span>'}).join('')+'</div>'+ks.map(function(k){var l=lanes(plans(k));return '<div class="pcol'+(k===now?' on':'')+'" data-day="'+k+'">'+l.map(function(p){var y=Math.max(0,(mins(p.time)/60-H0)*PX);return '<button class="pev'+(p.done?' x':'')+'" data-ev="'+p.id+'" data-pl="edit:'+p.id+'" style="top:'+y+'px;height:'+Math.max(26,p.len/60*PX-2)+'px;left:'+p.lane*100/l.n+'%;width:'+100/l.n+'%"><b>'+esc(p.title)+'</b><small>'+clock(p.time)+'</small></button>'}).join('')+'</div>'}).join('')+'</div></div></div>'+
    '<p class="phint">Click an empty spot to plan something. Drag a block with the mouse to move it.</p>'+
    '<div class="pnum"><div><b>'+(hrs%1?hrs.toFixed(1):hrs)+'</b>hours planned</div><div><b>'+wat+'</b>glasses of water</div><div><b>'+mv+'</b>minutes moved</div><div><b>'+pg+'</b>pages read</div></div>'}

/* ---------- year ---------- */
function wheel(v){var n=AREAS.length,R=88;function pt(i,r){var a=i/n*6.2832-1.5708;return [(130+Math.cos(a)*r).toFixed(1),(118+Math.sin(a)*r).toFixed(1)]}
  function poly(f){return AREAS.map(function(_,i){return pt(i,f(i)).join(',')}).join(' ')}
  return '<svg class="pwh" viewBox="0 0 260 236" role="img" aria-label="Life wheel">'+[.25,.5,.75,1].map(function(q){return '<polygon points="'+poly(function(){return R*q})+'"/>'}).join('')+AREAS.map(function(_,i){var p=pt(i,R);return '<line x1="130" y1="118" x2="'+p[0]+'" y2="'+p[1]+'"/>'}).join('')+
    '<polygon class="v" points="'+poly(function(i){return R*(v[AREAS[i]]||0)/10})+'"/>'+AREAS.map(function(t,i){var p=pt(i,R+17);return '<text x="'+p[0]+'" y="'+(+p[1]+4)+'">'+t+'</text>'}).join('')+'</svg>'}
function yearPage(H){
  var g=goals(H),v=setup().wheel||{},set=AREAS.filter(function(a){return v[a]}),low=set.slice().sort(function(a,b){return v[a]-v[b]})[0],now=MM.today();
  var dated=H.docs.filter(function(d){return (d.kind==='goal'||d.kind==='priority')&&String(d.due_date).slice(0,4)===String(YEAR)}).sort(function(a,b){return a.due_date.localeCompare(b.due_date)});
  var pos=function(k){return Math.max(0,Math.min(1,(gap(YEAR+'-01-01',k)+1)/LEN))},t=pos(now);
  return '<div class="pgo">'+g.map(function(d){var c=checks(d.body),n=c.filter(function(x){return x.done}).length,w=words(d.body);return '<section class="pcd'+(d.status==='done'?' fnd':'')+'"><button class="pgt" data-edit="'+esc(d.id)+'"><h2>'+esc(d.title)+'</h2><small>'+(d.status==='done'?'Done':d.due_date?(late(d)?'Was due ':'By ')+D(d.due_date).getDate()+' '+MON[D(d.due_date).getMonth()]+' '+d.due_date.slice(0,4):'No date yet')+(c.length?', '+n+' of '+c.length:'')+'</small></button>'+(w?'<p>'+esc(w)+'</p>':'')+(c.length?meter(n/c.length)+'<ul class="pl">'+c.map(function(x,i){return '<li><button class="po" data-pl="gc:'+d.id+':'+i+'" aria-pressed="'+x.done+'" aria-label="Done"></button><b>'+esc(x.t)+'</b></li>'}).join('')+'</ul>':'')+'</section>'}).join('')+'<button class="pcd pnew" data-new="goal:'+H.ceo.id+'">+ Add a goal</button></div>'+
    box('','The year','Goals and priorities with a date',dated.length?'<div class="pyw"><div class="pyi"><div class="pmo">'+MON.map(function(m){return '<span>'+m+'</span>'}).join('')+'</div>'+(t>0&&t<1?'<i class="pnow" style="left:'+t*100+'%"></i>':'')+dated.map(function(d){var x=pos(d.created_at.slice(0,10)),e=Math.max(pos(d.due_date),x+.03);return '<button class="pba'+(d.room===H.ceo.id?'':' o')+'" data-edit="'+esc(d.id)+'"><i style="left:'+x*100+'%;width:'+(e-x)*100+'%"></i><span style="left:'+Math.min(x*100,70)+'%">'+esc(d.title)+(d.room===H.ceo.id?'':' <small>'+esc(H.room(d.room).name)+'</small>')+'</span></button>'}).join('')+'</div></div>':'<p>Give a goal a date and it shows here as a bar.</p>')+
    '<div class="pwl">'+box('','Life wheel',set.length?'':'Not scored yet','<div class="psl">'+AREAS.map(function(a){return '<label><span>'+a+'</span><input type="range" min="0" max="10" step="1" value="'+(v[a]||0)+'" data-pli="wheel:'+a+'" id="pl-w'+a+'"><b>'+(v[a]||'–')+'</b></label>'}).join('')+'</div>')+'<section class="pcd">'+wheel(v)+'<p>'+(low?'Lowest right now: <b>'+low+'</b>. Start there.':'Slide each part of your life from 1 to 10.')+'</p></section></div>'+
    box('',YEAR+', day by day','Dark: a day you wrote something in','<div class="pdots">'+Array.from({length:LEN},function(_,i){var k=add(YEAR+'-01-01',i),q=rows['day:'+k];return '<button data-pl="goto:'+k+'" tabindex="'+(k===now||i===0&&t===0?0:-1)+'" class="'+(k===now?'nowd':q?'on':k<now?'past':'')+'" title="'+D(k).getDate()+' '+MON[D(k).getMonth()]+'" aria-label="'+D(k).getDate()+' '+MON[D(k).getMonth()]+'"></button>'}).join('')+'</div>')}

/* ---------- map: the goals around the middle, a goal opens into its own ideas ---------- */
function mapPage(H){ /* on a wide screen no box sits straight above the middle, there is no height for it; many boxes go in rows */
  var g=goals(H),o=g.filter(function(d){return d.id===open})[0],tall=innerWidth<760,W=tall?360:900,HH=tall?470:470,cx=W/2,cy=HH/2;
  var subs=o?checks(o.body).map(function(c,i){return {t:c.t,s:c.done?'done':'',act:'data-pl="gc:'+o.id+':'+i+'"',x:c.done}}).concat([{t:'+ Add an idea',s:'',act:'data-pl="idea:'+o.id+'"',n:1}]):
    g.map(function(d){var c=checks(d.body);return {t:d.title,s:c.length?H.plural(c.length,'idea'):d.due_date?'by '+MON[D(d.due_date).getMonth()]:'open to start',act:'data-pl="open:'+d.id+'"',x:d.status==='done'}}).concat([{t:'+ New goal',s:'',act:'data-new="goal:'+H.ceo.id+'"',n:1}]);
  var rx=tall?118:300,ry=tall?172:158,p=subs.map(function(q,i){var n=subs.length,a=i/n*6.2832+(tall?-1.5708:Math.PI+(n%4?0:Math.PI/n));return [cx+Math.cos(a)*rx,cy+Math.sin(a)*ry]});
  return '<section class="pcd pmap"><div class="pt"><h2>'+(o?esc(o.title):'My '+YEAR+' focus')+'</h2>'+(o?'<div class="pr">'+btn('open:','← All goals')+'<button class="pb" data-edit="'+esc(o.id)+'">Edit goal</button></div>':'<span>Click a goal to open it</span>')+'</div><div class="pmi'+(subs.length>6?' many':'')+'"><svg preserveAspectRatio="none" viewBox="0 0 '+W+' '+HH+'" aria-hidden="true">'+p.map(function(q){return '<line x1="'+cx+'" y1="'+cy+'" x2="'+q[0]+'" y2="'+q[1]+'"/>'}).join('')+'</svg>'+
    '<div class="pno mid">'+(o?esc(o.title):YEAR+' focus')+'<small>'+(o?H.plural(subs.length-1,'idea'):H.plural(g.length,'goal'))+'</small></div>'+subs.map(function(q,i){return '<button class="pno'+(q.x?' x':'')+(q.n?' dsh':'')+'" '+q.act+' style="left:'+p[i][0]/W*100+'%;top:'+p[i][1]/HH*100+'%">'+esc(q.t)+(q.s?'<small>'+q.s+'</small>':'')+'</button>'}).join('')+'</div></section>'}

function page(v,H){
  var t=v==='planner'?'':v.slice(7);function tab(k,l){return '<button data-go="planner'+k+'"'+(t===k?' aria-current="page"':'')+'>'+l+'</button>'}
  return '<div class="plan"><header><h1>Planner '+YEAR+'</h1><div class="ptabs">'+tab('','Day')+tab('-week','Week')+tab('-year',YEAR)+tab('-map','Map')+'</div></header>'+(failed?'<p class="pcd">The planner did not load. Reload the page to try again.</p>':t==='-week'?weekPage(H):t==='-year'?yearPage(H):t==='-map'?mapPage(H):dayPage(H))+'</div>'}

/* ---------- what the buttons do ---------- */
/* "lunch with a friend friday 1pm" gives a title, a day and a time. Nothing leaves this page for it */
function parse(s,base){
  var o={title:s.trim(),day:null,time:null},m;
  function take(re,f){var x=o.title.match(re);if(x&&f(x)!==false)o.title=(o.title.slice(0,x.index)+' '+o.title.slice(x.index+x[0].length)).replace(/\s+/g,' ').trim()}
  take(/\b(?:at\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)\b/i,function(x){var h=+x[1],n=+(x[2]||0);if(h<1||h>12||n>59)return false;h=h%12+(/pm/i.test(x[3])?12:0);o.time=hhmm(h*60+n)});
  if(!o.time)take(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/,function(x){o.time=hhmm(+x[1]*60+ +x[2])});
  take(/\b(today|tonight|tomorrow)\b/i,function(x){o.day=add(MM.today(),/tomorrow/i.test(x[1])?1:0)});
  if(!o.day)take(/\b(?:on\s+|next\s+)?(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(?:day|nesday|rsday|sday|urday)?\b/i,function(x){var w=WD.indexOf(x[1].slice(0,1).toUpperCase()+x[1].slice(1,3).toLowerCase()),n=(w-new Date().getDay()+7)%7||7;o.day=add(MM.today(),n)});
  o.title=o.title.replace(/\s+(at|on)$/i,'')||s.trim();if(!o.day&&base)o.day=base;return o}
function newPlan(o){return save('plan:'+uid(),o.day,{title:o.title,time:o.time,len:o.len||60,done:false})}
function editPlan(id,at){
  var p=id?Object.assign({},rows[id]):{title:'',time:at.time,len:60,_day:at.day};
  MM.dialog(id?'Edit plan':'Plan something',MM.field('What','<input name="title" maxlength="200" value="'+esc(p.title)+'">')+MM.field('Day','<input type="date" name="day" value="'+p._day+'">')+MM.field('Time','<input type="time" name="time" value="'+p.time+'">')+MM.field('How long','<select name="len">'+[15,30,45,60,90,120,180,240].map(function(n){return '<option value="'+n+'"'+(n===p.len?' selected':'')+'>'+(n<60?n+' minutes':n/60+(n===60?' hour':' hours'))+'</option>'}).join('')+'</select>'),
    {onsave:async function(v){if(!v.title||!v.day||!v.time)return 'Fill in what, the day and the time.';var o={title:v.title,time:v.time.slice(0,5),len:+v.len};if(!id)o.done=false;if(!await save(id||'plan:'+uid(),v.day,o))return 'Could not save. Try again.'},
     remove:id?'Delete':null,onremove:async function(){drop(id)}})}
/* a goal keeps its ideas as a checklist in its own text */
async function goalText(id,f){var d=ctx.data().docs.filter(function(x){return x.id===id})[0],b=f(d.body||'');var x=await ctx.sb().from('brain_docs').update({body:b}).eq('id',id);if(x.error){MM.toast('Could not save. Try again.');return false}await ctx.refresh();return true}
function click(a){
  var i=a.indexOf(':'),k=i<0?a:a.slice(0,i),v=i<0?'':a.slice(i+1),t=dd(cur()),s=setup(),o={};
  if(k==='day'){day=v==='0'?null:add(cur(),+v);ctx.paint()}
  else if(k==='goto'){day=v;ctx.show('planner')}
  else if(k==='week'){week=v==='0'?0:week+ +v;ctx.paint()}
  else if(k==='open'){open=v||null;ctx.paint()}
  else if(k==='water'||k==='sleep'||k==='move'||k==='pages'){o[k]=Math.max(0,Math.min(k==='sleep'?16:k==='water'?30:999,(t[k]||(k==='sleep'&&+v>0?6.5:0))+ +v));saveDay(o)}
  else if(k==='mood'||k==='energy'){o[k]=t[k]===+v?0:+v;saveDay(o)}
  else if(k==='top'){o=Object.assign({},t.topDone);o[v]=!o[v];saveDay({topDone:o})}
  else if(k==='habit'){o=Object.assign({},t.habits);o[v]=!o[v];saveDay({habits:o})}
  else if(k==='nohabit')save('setup',null,{habits:s.habits.filter(function(q){return q.id!==v})});
  else if(k==='nostreak')save('setup',null,{streaks:s.streaks.filter(function(q){return q.id!==v})});
  else if(k==='slip')save('setup',null,{streaks:s.streaks.map(function(q){return q.id===v?Object.assign({},q,{from:MM.today(),best:Math.max(q.best||0,gap(q.from,MM.today()))}):q})});
  else if(k==='done')save(v,null,{done:!rows[v].done});
  else if(k==='edit')editPlan(v);
  else if(k==='book')MM.dialog('Your book',MM.field('Title','<input name="t" maxlength="120" value="'+esc((s.book||{}).t||'')+'">')+MM.field('Pages a day','<input type="number" name="goal" min="1" max="500" value="'+((s.book||{}).goal||20)+'">'),{onsave:async function(q){if(!await save('setup',null,{book:{t:q.t,goal:Math.max(1,Math.min(500,+q.goal||20))}}))return 'Could not save. Try again.'}});
  else if(k==='gc'){var p=v.split(':'),n=-1;goalText(p[0],function(b){return b.split('\n').map(function(l){if(!/^\s*[-*]\s+\[[ xX]\]\s+.+$/.test(l)||++n!== +p[1])return l;return /\[[xX]\]/.test(l)?l.replace(/\[[xX]\]/,'[ ]'):l.replace('[ ]','[x]')}).join('\n')})}
  else if(k==='idea')MM.dialog('Add an idea',MM.field('Idea or step','<input name="t" maxlength="120">'),{onsave:async function(q){if(!q.t)return 'Write something first.';if(!await goalText(v,function(b){return (b?b.replace(/\s+$/,'')+'\n':'')+'- [ ] '+q.t}))return 'Could not save. Try again.'}})}
async function submit(f){
  var k=f.dataset.plf,q=f.elements.v,v=q.value.trim(),s=setup();if(!v){q.focus();return}
  if(k==='habit'||k==='streak'){var l=(s[k+'s']||[]).concat([Object.assign({id:uid(),t:v},k==='streak'?{from:MM.today(),best:0}:{})]),o={};o[k+'s']=l;q.value='';if(!await save('setup',null,o))back(q.id,v)}
  else if(k==='plan'){var p=parse(v,cur());q.value='';if(p.time){if(!await newPlan(p))back(q.id,v)}else if(!await ctx.task(p.title,p.day))back(q.id,v)}
  else if(k==='task'){q.value='';if(!await ctx.task(v,null))back(q.id,v)}
  else if(k==='dump'){var lines=v.split('\n').map(function(x){return x.trim()}).filter(Boolean).slice(0,40),n=[0,0,0],bad=[];q.value='';
    for(var i=0;i<lines.length;i++){var e=parse(lines[i]),ok;if(e.time){e.day=e.day||cur();ok=await newPlan(e)}else ok=await ctx.task(e.title,e.day,true);if(ok)n[e.time?0:e.day?1:2]++;else bad.push(lines[i])}
    await ctx.refresh();if(bad.length)back('pl-dump',bad.join('\n'));MM.toast('Sorted: '+n[0]+' with a time, '+n[1]+' with a day, '+n[2]+' on the list.'+(bad.length?' '+bad.length+' could not be saved.':''),5000)}}
function back(id,v){var e=document.getElementById(id);if(e&&!e.value)e.value=v}
function change(e){
  var a=e.dataset.pli.split(':'),t=dd(cur());
  if(a[0]==='line')saveDay({line:e.value.trim()},true);
  else if(a[0]==='top'){var l=(t.top||['','','']).slice();l[a[1]]=e.value.trim();saveDay({top:l},true)}
  else if(a[0]==='wheel'){var w=Object.assign({},setup().wheel);w[a[1]]=+e.value;save('setup',null,{wheel:w})}}
/* the week: click an empty spot to plan, drag a block with the mouse */
var drag=null;
function down(e){var b=e.target.closest('.pev');if(!b||e.pointerType==='touch'||e.button)return;drag={b:b,x:e.clientX,y:e.clientY,id:b.dataset.ev,on:false}}
function moveIt(e){if(!drag)return;var dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.on&&Math.hypot(dx,dy)<6)return;drag.on=true;drag.b.classList.add('drag');drag.b.style.transform='translate('+dx+'px,'+dy+'px)';e.preventDefault()}
function up(e){
  var d=drag;drag=null;if(!d||!d.on)return;suppress=Date.now();var r=d.b.getBoundingClientRect(),mid=r.left+r.width/2;
  var c=[].slice.call(document.querySelectorAll('.pcol')).filter(function(x){var q=x.getBoundingClientRect();return mid>=q.left&&mid<q.right})[0];
  if(!c){ctx.paint();return}var m=Math.round((r.top-c.getBoundingClientRect().top)/PX*4)*15+H0*60;save(d.id,c.dataset.day,{time:hhmm(Math.max(H0*60,Math.min(H1*60-15,m)))})}
var suppress=0;
function spot(e){ /* true when the click was meant for the week grid */
  if(Date.now()-suppress<250)return true;var c=e.target.closest('.pcol');if(!c||e.target.closest('.pev'))return false;
  var m=Math.floor((e.clientY-c.getBoundingClientRect().top)/PX*2)*30+H0*60;editPlan(null,{day:c.dataset.day,time:hhmm(Math.max(H0*60,Math.min(H1*60-30,m)))});return true}
addEventListener('pointermove',moveIt);addEventListener('pointerup',up);addEventListener('pointercancel',function(){if(drag){drag=null;ctx.paint()}});

/* the small picture on the wall */
function draw(c,w,h,H){
  c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle='#F2F0E9';c.fillRect(0,0,w,h);c.fillStyle='#0B3048';c.fillRect(0,0,w,122);
  var F='"Source Sans 3",system-ui,sans-serif',G='"Schibsted Grotesk",system-ui,sans-serif',d=new Date(),k=MM.today(),to=gap(k,YEAR+'-01-01');
  function t(s,x,y,max,f,col){c.font=f;c.fillStyle=col;s=String(s);if(c.measureText(s).width>max){while(s.length>1&&c.measureText(s+'…').width>max)s=s.slice(0,-1);s+='…'}c.fillText(s,x,y)}
  t(MON[d.getMonth()].toUpperCase()+' '+d.getDate(),30,92,w/2,'700 78px '+G,'#F2F0E9');c.textAlign='right';t(to>0?to+' days to '+YEAR:'Day '+(1-to)+' of '+LEN,w-30,84,w/2,'600 29px '+F,'#B9F12F');c.textAlign='left';
  var l=goals(H),p=l.slice(0,4),cx=w/2,cy=h/2+44,r=Math.min(96,h*.17),rx=w*.33,ry=h*.27;c.strokeStyle='#A9B2AF';c.lineWidth=3;
  var at=p.map(function(_,i){return [cx+(i%2?1:-1)*rx,cy+(i<2?-1:1)*ry*.72]});at.forEach(function(q){c.beginPath();c.moveTo(cx,cy);c.lineTo(q[0],q[1]);c.stroke()});
  c.fillStyle='#0B3048';c.beginPath();c.roundRect(cx-r*1.15,cy-r*.75,r*2.3,r*1.5,16);c.fill();c.textAlign='center';t(YEAR,cx,cy+4,r*2,'700 50px '+G,'#F2F0E9');t(l.length?H.plural(l.length,'goal'):'No goals yet',cx,cy+38,r*2,'600 25px '+F,'#B9F12F');
  p.forEach(function(q,i){c.fillStyle='#fff';c.beginPath();c.roundRect(at[i][0]-w*.15,at[i][1]-34,w*.3,68,12);c.fill();t(q.title,at[i][0],at[i][1]+9,w*.27,'600 27px '+F,'#0B3048')});c.textAlign='left'}
return {get:function(k){return rows[k]||{}},save:save,plan:newPlan,init:function(c){ctx=c},load:load,page:page,draw:draw,click:click,submit:submit,change:change,down:down,spot:spot,parse:parse,reset:function(){day=null;week=0;open=null},views:['planner','planner-week','planner-year','planner-map']};
})();
