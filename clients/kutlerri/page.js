/* Kutlerri page: the live office, the picture tabs and the sample ledger. No data is sent or saved. */
(function(){
var $=function(s,e){return (e||document).querySelector(s)},$$=function(s,e){return [].slice.call((e||document).querySelectorAll(s))};
var REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
function money(n){return '$'+Math.round(n).toLocaleString('en-US')}

/* ---------- the rooms. Facts are the same as on the main site ---------- */
var ROOMS=[
  {id:'chiro',name:'US clinics',side:-1,spot:0,color:'#6FD1A0',no:'1 hour to 5 min',sub:'to set up a new client',pic:'ghl-dr-branches',txt:'Booking, reminders, no-show follow-ups and past-patient messages. 15+ workflows for 5 US chiropractic clinics.'},
  {id:'huzaifa',name:'Timber importer',side:-1,spot:1,color:'#8F9BFF',no:'$10K+',sub:'in long-unpaid balances found',pic:'app-dashboard-720',txt:'One app replaced handwritten invoices and a diary. It was in daily use 4 days after the first line of code, and it saves 20+ hours a week.'},
  {id:'ceo',name:'My desk',color:'#D9CCFF',ceo:true,no:'Every morning',sub:'starts here',txt:'This is where I see what is due and what is late in every room, and which one needs me first.'},
  {id:'bbb',name:'My own brand',side:1,spot:0,color:'#5CC8E8',no:'500+',sub:'orders in a month',pic:'bbb-stall-1',txt:'Bubble Bath Bars, the handmade bath products business I co-founded. I know what a wrong price costs, because I have paid for it.'},
  {id:'tiktok',name:'TikTok Shop',side:1,spot:1,color:'#F2A65A',no:'10x',sub:'revenue in 6 months',pic:'thumb-tiktok',txt:'A Malaysian kitchenware brand went from RM 50K to RM 500K in 6 months, with a network of 20,000+ creators.'},
  {id:'alzo',name:'Monthly P&L',side:-1,spot:2,color:'#E8C95C',no:'Monthly P&L',sub:'and cost of goods, for Alzo Home',pic:'tiktok-alzo-overview',txt:'I own the monthly P&L, expenses and cost of goods for a Malaysian bedding brand. Livestream contracts I negotiated lifted sales 20 to 30%.'},
  {id:'tarot',name:'27-course program',side:-1,spot:3,color:'#B58CF0',no:'817',sub:'videos rendered by one system',pic:'ttwh-app-2',txt:'A 13-step system takes a recorded course from raw footage to a finished lesson, and asks for a person only when it needs one. As of 17 December 2026.'},
  {id:'kutlerri',name:'Kutlerri.ai',side:1,spot:2,color:'#9B7BF0',empty:true,mine:true},
  {id:'library',name:'Hollerback',side:1,spot:3,color:'#4FC9B0',no:'Free',sub:'a tool I built for people who use Claude',pic:'thumb-hollerback',txt:'It pauses your video and calls you back when Claude is done or needs you, so you can walk away in the meantime.'}
];
function room(id){return ROOMS.filter(function(r){return r.id===id})[0]}

/* ---------- what hangs on the walls ---------- */
var FD='"Bricolage Grotesque",sans-serif',FB='"Instrument Sans",sans-serif',N='#170A2D',C='#FAF6EE',VI='#9B7BF0',Y='#FFD24A';
function lines(c,t,w){var o=[],l='';String(t).split(' ').forEach(function(x){var n=l?l+' '+x:x;if(l&&c.measureText(n).width>w){o.push(l);l=x}else l=n});o.push(l);return o}
function fit(c,t,x,y,w,h,max,face){for(var s=max;s>13;s-=2){c.font=face.replace('#',s);var l=lines(c,t,w);if(l.length*s*1.16<=h&&l.every(function(q){return c.measureText(q).width<=w}))break}l.forEach(function(q,i){c.fillText(q,x,y+s*.92+i*s*1.16)});return y+l.length*s*1.16}
function bg(c,w,h,f){c.textAlign='left';c.fillStyle=f;c.fillRect(0,0,w,h)}
var pics={};function pic(n){var i=pics[n];if(!i){i=pics[n]=new Image();i.onload=function(){if(scene)scene.repaint()};i.src='/assets/'+n+'.webp'}return i.complete&&i.naturalWidth?i:null}
var AG=[['Catering Sales','Live'],['3P Sales','Beta'],['3P Marketing Spend','Beta'],['Prime Cost','Beta'],['Online Sales','Next'],['Prep & Waste','Next']];
var K={
  tasks:function(c,w,h){bg(c,w,h,N);c.fillStyle=C;c.font='700 44px '+FD;c.fillText('Six agents, one P&L',30,62);
    AG.forEach(function(a,i){var y=88+i*50;c.fillStyle=i%2?'#1E0F3A':'#291751';c.fillRect(22,y,w-44,44);c.fillStyle=C;c.font='600 25px '+FB;c.fillText(a[0],38,y+31);c.fillStyle=a[1]==='Live'?'#8FE3A0':a[1]==='Beta'?VI:'#8A7BA8';c.textAlign='right';c.font='700 23px '+FB;c.fillText(a[1],w-38,y+31);c.textAlign='left'})},
  priority:function(c,w,h){bg(c,w,h,C);c.fillStyle=N;c.font='700 46px '+FD;c.fillText('Every Monday',30,64);c.fillStyle=VI;c.fillRect(30,80,130,8);c.fillStyle=N;
    var y=104;['What moved last week?','What is stuck, and who owns it?','What needs Kiran or Payal today?'].forEach(function(t,i){y=fit(c,(i+1)+'. '+t,30,y,w-60,86,34,'600 #px '+FB)+12})},
  goal:function(c,w,h){bg(c,w,h,Y);c.fillStyle=N;c.font='700 30px '+FB;c.fillText('First month',30,54);fit(c,'A bill nobody argues with',30,76,w-60,h-110,84,'780 #px '+FD)},
  review:function(c,w,h){bg(c,w,h,VI);c.fillStyle=N;c.textAlign='center';c.font='780 76px '+FD;c.fillText('SEAT',w/2,h*.42);c.fillText('OPEN',w/2,h*.63);c.textAlign='left'}
};
var W={
  tasks:function(c,w,h,d,r){bg(c,w,h,'#F2EEE4');var i=r.pic&&pic(r.pic);if(i){var s=Math.max(w/i.width,h/i.height);c.drawImage(i,(w-i.width*s)/2,(h-i.height*s)*.2,i.width*s,i.height*s)}else{bg(c,w,h,N);c.fillStyle=C;fit(c,r.ceo?'What needs me first?':r.name,32,h*.25,w-64,h*.6,82,'780 #px '+FD)}},
  priority:function(c,w,h,d,r){bg(c,w,h,C);c.fillStyle=N;fit(c,r.txt,30,30,w-60,h-56,36,'600 #px '+FB)},
  goal:function(c,w,h,d,r){bg(c,w,h,N);c.fillStyle=Y;var y=fit(c,r.no,30,34,w-60,h*.5,118,'780 #px '+FD);c.fillStyle=C;fit(c,r.sub,30,y+14,w-60,h-y-40,40,'600 #px '+FB)},
  review:function(c,w,h){bg(c,w,h,Y);c.fillStyle=N;c.textAlign='center';c.font='780 60px '+FD;c.fillText('MORE',w/2,h*.55);c.textAlign='left'}
};
var draw={};['tasks','priority','goal','review'].forEach(function(k){draw[k]=function(c,w,h,d,r){(r.mine?K:W)[k](c,w,h,d,r)}});
function data(id){var r=room(id);return {labels:r.mine?{tasks:'What you run',priority:'The rhythm',goal:'What I would build',review:'The seat',computer:'My one line',note:'The order'}:{tasks:r.pic?'The work':'My desk',priority:'What I did',goal:'The result',review:'Case studies',computer:'The computer',note:'Email me'}}}

/* ---------- the card inside a room ---------- */
var hero=$('#room'),card=$('#card'),scene=null,cur=null;
var TALK={
  room:['An empty chair, on purpose','I added this room to my office for you. The boards show your six agents, the Monday I would run, and what I would build first. The chair is the job.'],
  tasks:['Six agents, one P&L','Three push revenue up, three pull cost down. One is live, three are in beta, two are next. The job I see: make sure each one has an owner, a date and a number, so the live one is never starved by the new ones.'],
  priority:['The same three questions, every Monday','One page, sent before the meeting. You read it in two minutes and spend the meeting on question three.'],
  review:['The seat','Chief of Staff to Founders. The person who picks up the project that has no owner yet.'],
  note:['A catering order, ready to go','Your live agent sells these. RASA closed $450K of them in 10 months with no new hires. That is the number I would keep on the wall for the whole team.'],
  computer:['Why I want to be in this room','Because you only get paid when a restaurant’s numbers move, and that is the only kind of work I want to do.']
};
function show(k){
  var r=room(cur);if(!r)return;
  if(r.mine){var t=TALK[k]||TALK.room;card.innerHTML='<div><h3>'+t[0]+'</h3><p>'+t[1]+'</p></div>'}
  else card.innerHTML='<div><span class="bigno">'+r.no.replace('&','&amp;')+'</span><h3>'+r.name.replace('&','&amp;')+'</h3><p>'+r.txt.replace('&','&amp;')+'</p></div>';
  card.innerHTML+='<div class="go">'+(r.mine?'<a class="btn" href="#ledger">See what I would build</a>':'<button class="btn" data-k>Go to the Kutlerri room</button>')+'<button class="btn quiet" data-all>All rooms</button></div>';
  card.hidden=false;var b=$('[data-k]',card);if(b)b.onclick=function(){go('kutlerri')};$('[data-all]',card).onclick=out}
function go(id){if(!scene)return;cur=null;hero.classList.add('in');card.hidden=true;scene.enter(id,function(){cur=id;show('room')})}
function out(){if(dead){cur=null;card.hidden=true;hero.classList.remove('in');$('#poster').classList.remove('inside');return}cur=null;card.hidden=true;hero.classList.remove('in');scene.leave();frame()}
function hot(k){var r=room(cur);if(!r)return;
  if(k==='note'&&!r.mine)k='room';
  if(r.mine&&k==='goal'){$('#ledger').scrollIntoView();return}
  if(!r.mine&&k==='review'){window.open('/case-studies','_blank','noopener');return}
  show(k)}
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&cur)out()});
/* on a wide screen the office sits to the right of the words */
function frame(){if(scene)scene.setShift(innerWidth>900?Math.min(330,innerWidth*.19):0)}

/* ---------- load the 3D after the page is readable. The picture stays if a device cannot show it ---------- */
var enter=$('#enter'),want=false;
enter.onclick=function(){if(scene&&scene.shown)go('kutlerri');else if(dead)still();else{want=true;enter.textContent='Opening the door';}
  if(innerWidth<=900)$('#stage').scrollIntoView({block:'center'})};
var dead=false;
function add(src){return new Promise(function(ok,no){var s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)})}
/* no 3D here: the same two views as pictures */
function fail(e){dead=true;enter.textContent='Look inside the Kutlerri room';var h=$('#hint');h.textContent=e?'The live 3D did not load, so these are pictures of it.':'This browser can\u2019t show live 3D, so these are pictures of it.';h.hidden=false;if(want)still()}
function still(){cur='kutlerri';$('#poster').classList.add('inside');hero.classList.add('in');show('room')}
function load(){
  Promise.all([add('/brain/vendor/three.min.js?v=3'),add('/brain/kit.js?v=4'),add('/brain/people.js?v=6')]).then(function(){return add('/kutlerri/scene.js?v=1')}).then(function(){return document.fonts?Promise.all([document.fonts.load('700 40px "Bricolage Grotesque"'),document.fonts.load('600 30px "Instrument Sans"')]).catch(function(){}):0}).then(function(){
    scene=window.BrainScene($('#stage'),ROOMS,{reduced:REDUCED,phase:'kutlerri',demo:true,visitor:['client2','m'],draw:draw,data:data,onHot:hot,onPick:go,desk:function(){}});
    if(!scene)return fail();window.kscene=scene;
    $$('.tag3').forEach(function(t){if(t.textContent.indexOf('Kutlerri')===0)t.classList.add('mine');if(t.textContent==='Reception')t.remove()});
    scene.start();scene.ready.then(function(){frame();scene.leave();setTimeout(function(){scene.shown=true;$('#poster').classList.add('off');$('#hint').hidden=false;enter.textContent='Walk into the Kutlerri room';if(want)go('kutlerri')},900)});
    addEventListener('resize',frame);
    /* rest while it is off the screen */
    new IntersectionObserver(function(e){e[0].isIntersecting?scene.resume():scene.pause()}).observe(hero)
  }).catch(function(e){console.warn(e);fail(e||1)})}
if(document.readyState==='complete')setTimeout(load,200);else addEventListener('load',function(){setTimeout(load,200)});

/* ---------- pictures of the real thing ---------- */
var tabs=$$('.steps button');tabs.forEach(function(b,i){b.tabIndex=i?-1:0;
  b.onclick=function(){tabs.forEach(function(x){x.setAttribute('aria-selected',x===b);x.tabIndex=x===b?0:-1});var s=$('#shot');s.src='/assets/office-'+b.dataset.s+'.webp';s.alt=b.dataset.a};
  b.onkeydown=function(e){var d=e.key==='ArrowDown'||e.key==='ArrowRight'?1:e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();var n=tabs[(i+d+tabs.length)%tabs.length];n.focus();n.click()}}});

/* ---------- the ledger ---------- */
var ORDERS=[
  {n:'Law office lunch, 45 people',w:'Agent emailed first. The whole thread is on file.',a:1180},
  {n:'Tech team, three Friday lunches',w:'New account, found and quoted by the agent.',a:2640},
  {n:'School staff day',w:'Agent emailed. They phoned the restaurant 10 days later.',a:1950,phone:10},
  {n:'Dental group',w:'Past customer, quiet for 75 days. The agent woke them up.',a:860,quiet:75},
  {n:'Hospital night shift',w:'Past customer, quiet for 35 days. Might have come back alone.',a:1320,quiet:35},
  {n:'Rehearsal dinner',w:'A friend of the owner. The agent never spoke to them.',a:2400,never:true},
  {n:'Office party',w:'Won by the agent, then cancelled and refunded.',a:740,never:true}
];
var R={quiet:60,phone:14,fee:10};
function counts(o,r){return !o.never&&(o.quiet==null||o.quiet>=r.quiet)&&(o.phone==null||o.phone<=r.phone)}
function total(r){return ORDERS.reduce(function(s,o){return s+(counts(o,r)?o.a:0)},0)}
function ledger(){
  $('#rows').innerHTML=ORDERS.map(function(o){var y=counts(o,R);return '<li class="'+(y?'yes':'no')+(o.quiet||o.phone?' rule':'')+'"><div><b>'+o.n+'</b><span>'+o.w+'</span></div><span class="amt">'+money(o.a)+'</span><span class="v">'+(y?'Counts':'Does not')+'</span></li>'}).join('');
  var t=total(R),lo=total({quiet:90,phone:7}),hi=total({quiet:30,phone:30}),n=ORDERS.filter(function(o){return counts(o,R)}).length,f=R.fee/100;
  $('#feeo').textContent=R.fee+'%';
  $('#ticket').innerHTML='<h3>SAMPLE KITCHEN</h3><p class="c">Monthly outcome bill</p><hr><div class="r"><span>Orders that count</span><span>'+n+' of '+ORDERS.length+'</span></div><div class="r"><span>Revenue moved</span><span>'+money(t)+'</span></div><div class="r"><span>Your share</span><span>'+R.fee+'%</span></div><hr><div class="r t"><span>BILL</span><span>'+money(t*f)+'</span></div><hr><p class="sw">Same month, same orders. With other rules this bill is anywhere from <b>'+money(lo*f)+'</b> to <b>'+money(hi*f)+'</b>.</p><p class="sw">Agree the rules before day one and there is nothing to argue about on day thirty.</p>'}
$$('.seg').forEach(function(s){$$('button',s).forEach(function(b){b.type='button';b.setAttribute('aria-pressed',b.classList.contains('on'));b.onclick=function(){$$('button',s).forEach(function(x){x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});R[s.dataset.k]=+b.dataset.v;ledger()}})});
$('#fee').oninput=function(){R.fee=+this.value;ledger()};ledger();
})();
