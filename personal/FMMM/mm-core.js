/* Shared by /FMMM (the central page) and /FMMM/tasks (the full task board): sign in, theme, dates, toast, dialogs, task timer. */
window.MM=(function(){
var SB_URL='https://qypzizczwdtrzwgirjns.supabase.co';
var SB_KEY='sb_publishable_CvdCOw8OMt3FP9TPMSxAGA_eovSaV2q';
var DOMAIN='@mm-couple.app';
var TZ=(Intl.DateTimeFormat().resolvedOptions().timeZone)||'Asia/Karachi';
var root=document.getElementById('root');
var sb=null,me=null,partner=null;
var REDUCED=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

var ICON={
  edit:'<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  del:'<svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  move:'<svg viewBox="0 0 24 24"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>',
  check:'<svg viewBox="0 0 24 24"><path d="M5 12.5 10 17l9-10"/></svg>',
  half:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg>',
  play:'<svg viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z" fill="currentColor"/></svg>',
  pause:'<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12" stroke-width="3"/></svg>',
  up:'<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  down:'<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  pin:'<svg viewBox="0 0 24 24"><path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/></svg>'
};
var QUOTES=[
  'Small reps, every day. That is how recovery and dreams both happen.',
  'Progress, not perfection. One set at a time.',
  'Strong core, soft heart. Keep moving.',
  'Mobility is a habit. So is showing up for each other.',
  'Rest is part of the program too.',
  'Posture check, water check, love check.',
  'Range of motion grows a little every day. So do we.',
  'Every finished task is a rep for our future.'
];

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]})}
function iso(d){var z=new Date(d.getTime()-d.getTimezoneOffset()*6e4);return z.toISOString().slice(0,10)}
function today(){return iso(new Date())}
function addDays(n){var d=new Date();d.setDate(d.getDate()+n);return iso(d)}
function diff(due){if(!due)return null;return Math.round((new Date(due+'T00:00:00')-new Date(today()+'T00:00:00'))/864e5)}
function fmt(due){if(!due)return '';var d=diff(due);if(d===0)return 'Today';if(d===1)return 'Tomorrow';if(d===-1)return 'Yesterday';var x=new Date(due+'T00:00:00');return x.toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'})}
function ago(ts){if(!ts)return '';var s=(Date.now()-new Date(ts))/1e3;if(s<60)return 'just now';if(s<3600)return Math.floor(s/60)+'m ago';if(s<86400)return Math.floor(s/3600)+'h ago';return Math.floor(s/86400)+'d ago'}
function dayQuote(){var d=new Date();return QUOTES[(d.getFullYear()*400+d.getMonth()*31+d.getDate())%QUOTES.length]}
function greet(){var h=new Date().getHours();return h<5?'Still up':h<12?'Good morning':h<17?'Good afternoon':h<21?'Good evening':'Good night'}
function toast(html,ms){var t=document.getElementById('toast');t.innerHTML=html;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(function(){t.classList.remove('show')},ms||3200)}


function burst(x,y,set,n){if(REDUCED)return;set=['#B9F12F','#0B3048','#B9F12F','#3E5A6B'];n=n||14;
  for(var i=0;i<n;i++){var e=document.createElement('span');e.className='burst';e.style.setProperty('--b',set[i%set.length]);
    var a=Math.PI*2*i/n+Math.random()*.5,d=50+Math.random()*70;
    e.style.left=x+'px';e.style.top=y+'px';e.style.setProperty('--x',Math.cos(a)*d+'px');e.style.setProperty('--y',(Math.sin(a)*d-30)+'px');e.style.setProperty('--r',(Math.random()*90-45)+'deg');
    document.body.appendChild(e);setTimeout(e.remove.bind(e),1200)}}
function bigLove(text){if(REDUCED)return;var d=document.createElement('div');d.className='big-love';d.innerHTML='<span>'+esc(text)+'</span>';document.body.appendChild(d);
  burst(innerWidth/2,innerHeight/2,null,26);setTimeout(d.remove.bind(d),1900)}
var shown={};
function countUp(el,to,key){if(!el)return;var from=key in shown?shown[key]:0;shown[key]=to;if(REDUCED){el.textContent=to;return}if(from===to){el.textContent=to;return}
  var t0=performance.now();(function step(t){var p=Math.min(1,(t-t0)/700);el.textContent=Math.round(from+(to-from)*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(step);else if(to>from)el.classList.add('pop')})(t0)}

/* ---------- login ---------- */
var BEAT='<svg class="beat" viewBox="0 0 320 40" aria-hidden="true"><path d="M2 22h110l10-14 12 26 14-32 12 30 10-10h148"/><path class="hot" d="M300 22h18"/></svg>';
var SUN='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',MOON='<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/></svg>';
function isDark(){var t=document.documentElement.getAttribute('data-theme');return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches}
function toggleTheme(){var t=isDark()?'light':'dark';document.documentElement.setAttribute('data-theme',t);try{localStorage.setItem('theme',t)}catch(e){}var b=document.getElementById('th');if(b)b.innerHTML=isDark()?SUN:MOON}
/* A to Z, ignoring case, with 2 before 10 */
function az(a,b){return String(a).trim().localeCompare(String(b).trim(),undefined,{sensitivity:'base',numeric:true})}
function byTitle(a,b){return az(a.title,b.title)}
var hooks={};
function loginView(msg){
  if(hooks.leave)hooks.leave();
  if(hooks.door)return hooks.door({sb:sb,msg:msg,words:hooks.login,guest:hooks.guest,domain:DOMAIN,open:function(){boot(true)}}); /* /brain has its own sign-in page */
  var c=hooks.login||{}; /* a page can bring its own words: label, title, text, note (HTML) */
  root.innerHTML='<div class="login"><form class="lcard" id="lf" autocomplete="on">'+
  '<span class="label">'+(c.label||'Murtaza &amp; Fatema')+'</span>'+
  '<h1><span class="accent-word">'+(c.title||'FMMM')+'</span></h1><p>'+(c.text||'Tasks, our goal and exercise in one place. Sign in to your side.')+'</p>'+BEAT+
  '<div class="field"><label class="label" for="un">Username</label><input id="un" autocomplete="username" autocapitalize="none" spellcheck="false" required></div>'+
  '<div class="field"><label class="label" for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" required></div>'+
  '<button class="btn full" id="lb">Sign in</button><div class="err" id="er">'+esc(msg||'')+'</div>'+
  (c.note||'<div class="lfoot label">Small reps, every day</div>')+'</form></div>';
  var f=document.getElementById('lf');
  f.onsubmit=async function(e){
    e.preventDefault();
    var u=document.getElementById('un').value.trim().toLowerCase().replace(/\s+/g,'');
    if(hooks.guest&&hooks.guest(u,document.getElementById('pw').value))return;
    var b=document.getElementById('lb');b.disabled=true;b.textContent='Opening…';
    var r=await sb.auth.signInWithPassword({email:u.indexOf('@')>0?u:u+DOMAIN,password:document.getElementById('pw').value});
    if(r.error){b.disabled=false;b.textContent='Sign in';document.getElementById('er').textContent='That username or password is not right.';f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake');return}
    boot(true);
  };
}

/* a bad connection is not a wrong login: stay signed in and offer to try again */
function retryView(again){
  root.innerHTML='<div class="login"><div class="lcard"><h1>No connection</h1><p>This page could not load. You are still signed in and nothing is lost.</p><button class="btn full" id="ra">Try again</button></div></div>';
  document.getElementById('ra').onclick=function(){this.disabled=true;this.textContent='Loading…';again()}}
async function boot(fresh){
  var s=await sb.auth.getSession();var uid=s.data.session&&s.data.session.user.id;
  if(!uid&&s.error&&s.error.name==='AuthRetryableFetchError'){retryView(function(){boot(fresh)});return}
  if(!uid){loginView();return}
  var p=await sb.from('couple_profiles').select('*');
  if(p.error){retryView(function(){boot(fresh)});return}
  me=p.data.find(function(x){return x.user_id===uid});
  partner=p.data.find(function(x){return x.user_id!==uid})||null;
  if(!me){if(hooks.other&&await hooks.other(uid,sb))return;await sb.auth.signOut();loginView(hooks.other?'This login does not open a room here.':'This board is only for Murtaza and Fatema.');return}
  api.sb=sb;api.me=me;api.partner=partner;
  if(fresh)setTimeout(function(){bigLove('Hi, '+me.display_name)},250);
  hooks.ready();
}
function init(h){
  hooks=h;
  if(!window.supabase){root.innerHTML='<div class="login"><div class="lcard"><h1>Could not load</h1><p>Check your internet connection and reload.</p></div></div>';return}
  sb=supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'mm-couple-board'}});
  boot(false);
}

/* ---------- top bar ---------- */
function nav(here){
  function a(k,href,t){return '<a class="nl'+(here===k?' on':'')+'" href="'+href+'"'+(here===k?' aria-current="page"':'')+'>'+t+'</a>'}
  return '<header class="nav '+here+'"><div class="in"><a class="brand" href="/FMMM"><span class="dot"></span>FMMM</a>'+
    '<nav class="nls" aria-label="Pages">'+a('home','/FMMM','Home')+a('board','/FMMM/tasks','Tasks')+(me&&me.user_id==='ac4a171c-c653-4a58-841b-c81679b52209'?a('brain','/brain','<span class="nl-l">Murtaza AI Automation</span><span class="nl-s">Office</span>'):a('brain','/brain','My room'))+'</nav>'+
    '<button class="icon-btn" id="th" aria-label="Switch theme">'+(isDark()?SUN:MOON)+'</button><button class="btn so" id="so">Sign out</button></div></header>';
}
function bindNav(){
  document.getElementById('th').onclick=toggleTheme;
  document.getElementById('so').onclick=async function(){await sb.auth.signOut();me=api.me=null;loginView()};
}

/* ---------- time ---------- */
function clock(s){s=Math.max(0,Math.round(s));var h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;function p(n){return (n<10?'0':'')+n}return (h?h+':'+p(m):m)+':'+p(x)}
function dur(s){s=Math.round(s||0);if(s<60)return s+' sec';var m=Math.round(s/60);if(m<60)return m+' min';return Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')}
function spent(t){return (t.tracked_seconds||0)+(t.timer_started_at?Math.max(0,(Date.now()-new Date(t.timer_started_at))/1e3):0)}
function stopPatch(t){return t.timer_started_at?{tracked_seconds:Math.round(spent(t)),timer_started_at:null}:{}}
/* One task runs at a time. Saved on the server, so it keeps counting with the page closed. */
async function toggleTimer(tasks,t){
  var jobs=[];
  function save(x,p){var before={};Object.keys(p).forEach(function(k){before[k]=x[k]});Object.assign(x,p);jobs.push(sb.from('todo_tasks').update(p).eq('id',x.id).then(function(r){if(r.error){Object.assign(x,before);throw r.error}}))}
  if(t.timer_started_at)save(t,stopPatch(t));
  else{
    tasks.forEach(function(x){if(x!==t&&x.timer_started_at)save(x,stopPatch(x))});
    save(t,{timer_started_at:new Date().toISOString(),status:'doing'});
  }
  try{await Promise.all(jobs)}catch(e){toast('Could not save the timer. Try again.')}
}
/* To do, in progress, half done, back to to do */
function nextState(t){return t.status!=='doing'?{status:'doing',progress:0}:t.progress<50?{status:'doing',progress:50}:Object.assign({status:'todo',progress:0},stopPatch(t))}
function tick(tasks){tasks.forEach(function(t){if(!t.timer_started_at)return;root.querySelectorAll('[data-clock="'+t.id+'"]').forEach(function(e){e.textContent=clock(spent(t))})})}
function timerBtn(t){return '<button class="ib tm'+(t.timer_started_at?' run':'')+'" data-a="timer" title="'+(t.timer_started_at?'Stop the timer':'Start the timer')+'" aria-label="'+(t.timer_started_at?'Stop':'Start')+' timer">'+(t.timer_started_at?ICON.pause:ICON.play)+'</button>'}
function timeTag(t){var s=spent(t);return t.timer_started_at?'<span class="tag run"><span data-clock="'+t.id+'">'+clock(s)+'</span></span>':s>=1?'<span class="tag">'+dur(s)+'</span>':''}
function stateTag(t){return t.status!=='doing'?'':t.progress>=50?'<span class="tag mov">Half done</span>':'<span class="tag mov">In progress</span>'}

/* ---------- dialog: form(title, fields html, onsave) ---------- */
function dialog(title,inner,opt){
  opt=opt||{};var d=document.createElement('dialog');d.className='dlg '+(opt.cls||'');
  d.innerHTML='<form method="dialog" novalidate><div class="dh"><h2>'+title+'</h2><button type="button" class="ib" data-x aria-label="Close">'+ICON.del+'</button></div><div class="db">'+inner+'</div>'+
    '<div class="derr" role="alert"></div>'+(opt.save===false?'':'<div class="df"><button class="btn" type="submit">'+(opt.save||'Save')+'</button>'+(opt.remove?'<button type="button" class="btn ghost" data-rm>'+opt.remove+'</button>':'')+'</div>')+'</form>';
  document.body.appendChild(d);
  function close(){d.close()}
  /* a tap beside the window, or the back button of a phone, must not throw away what was typed: the first one only warns */
  var typed=false;function touched(){typed=true}
  d.addEventListener('input',touched);d.addEventListener('change',touched);
  function warn(){if(!typed||!opt.onsave)return false;typed=false;d.querySelector('.derr').textContent='Not saved yet. Press '+(opt.save||'Save')+' to keep it, or do that again to close without saving.';return true}
  d.addEventListener('cancel',function(e){if(e.target===d&&warn())e.preventDefault()});
  d.addEventListener('close',function(){d.remove()});
  d.querySelector('[data-x]').onclick=close;
  d.addEventListener('pointerdown',function(e){if(e.target===d&&!opt.sticky&&!warn())close()});
  var f=d.querySelector('form');
  f.onsubmit=async function(e){e.preventDefault();if(!opt.onsave)return close();
    var v={};f.querySelectorAll('[name]').forEach(function(i){if(i.type==='radio'){if(i.checked)v[i.name]=i.value}else v[i.name]=i.type==='checkbox'?i.checked:i.value.trim()});
    var b=f.querySelector('[type=submit]');if(b)b.disabled=true;var err;try{err=await opt.onsave(v,d)}catch(x){console.error(x);err='Could not save. Try again.'}if(b)b.disabled=false;
    if(err)d.querySelector('.derr').textContent=err;else close()};
  var rm=d.querySelector('[data-rm]');if(rm)rm.onclick=async function(){if(!rm.dataset.sure){rm.dataset.sure=1;rm.textContent='Tap again to delete';return}var err=await opt.onremove();if(err)d.querySelector('.derr').textContent=err;else close()};
  d.showModal();var first=f.querySelector('.db input:not([type=radio]):not([type=checkbox]),.db textarea');if(first&&matchMedia('(hover:hover)').matches)first.focus();
  return d;
}
function field(label,html,hint){return '<label class="fl"><span>'+label+'</span>'+html+(hint?'<small>'+hint+'</small>':'')+'</label>'}

var api={root:root,TZ:TZ,REDUCED:REDUCED,ICON:ICON,BEAT:BEAT,SUN:SUN,MOON:MOON,esc:esc,iso:iso,today:today,addDays:addDays,diff:diff,fmt:fmt,ago:ago,dayQuote:dayQuote,greet:greet,toast:toast,burst:burst,bigLove:bigLove,countUp:countUp,shown:shown,
  loginView:loginView,retryView:retryView,init:init,nav:nav,bindNav:bindNav,clock:clock,dur:dur,spent:spent,stopPatch:stopPatch,toggleTimer:toggleTimer,nextState:nextState,tick:tick,timerBtn:timerBtn,timeTag:timeTag,stateTag:stateTag,dialog:dialog,field:field,az:az,byTitle:byTitle};
return api;
})();
