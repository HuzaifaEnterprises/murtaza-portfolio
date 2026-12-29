(function(){
'use strict';
var $=function(i){return document.getElementById(i)},P=window.HifzPlan,M=window.HifzMatch,B=null;
function get(k,d){try{var v=JSON.parse(localStorage.getItem('hifz-'+k));return v===null?d:v}catch(x){return d}}
function put(k,v){try{localStorage.setItem('hifz-'+k,JSON.stringify(v))}catch(x){}}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]})}
function show(id){['setup','test','ex','end'].forEach(function(x){$(x).hidden=x!==id});document.body.classList.toggle('in',id!=='setup');window.scrollTo(0,0)}
function plural(n,w){return n+' '+w+(n===1?'':'s')}
function name(S){return B.names[S]}
function ayah(S,A){return B.surahs[S][A-1][0]}
function sign(A){return'<span class="end">\u06DD'+String(A).replace(/\d/g,function(d){return String.fromCharCode(0x660+ +d)})+'</span>'}
function total(S){return B.total&&B.total[S]||B.surahs[S].length}
/* The text of siparas 1 to 6 is only fetched when it is needed. */
var bigJob=null,bigFailed=false;
function big(){
  if(B.juz)return Promise.resolve();
  return bigJob=bigJob||fetch('/personal/hifz/quran-1-6.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
    ['names','surahs'].forEach(function(k){Object.keys(j[k]).forEach(function(S){B[k][S]=j[k][S]})});B.total=j.total;B.pages2=j.pages2;B.juz=j.juz}).catch(function(){bigJob=null;throw 0});
}
function isBig(S){return S>1&&S<78}
/* which sipara (1 to 6) an ayah of the long surahs is in; 0 = Al-Fatiha and the 30th */
function sip(S,A){if(!isBig(S))return 0;var j=1;while(j<6&&(S>B.juz[j][0]||(S===B.juz[j][0]&&A>=B.juz[j][1])))j++;return j}

/* ---------- 1. choosing ---------- */
var mode=get('mode2','a')==='w'?'w':'a',set=get('part',null)||(function(){ // the choice made on the page before the redesign
  var o=get('setup',{}),k={asr:103,balad:90,naba:78}[o.r]||103,L=[1];for(var s=k;s<=114;s++)L.push(s);return{by:'surah',p1:1,p2:5,sur:L,f:1,t:k,sip:[1],n:o.n||6}})();
if(!set.pg)set.pg={};
function isSmall(l){return l.every(function(S){return!isBig(S)})}
/* what the choice needs: the text of siparas 1 to 6, or only the 30th */
function needs(){return set.by==='page'?set.p1<582&&!(set.p1===1&&set.p2===1):set.by==='surah'?!isSmall(set.sur):set.sip.some(function(j){return j!==30})}
function units(){
  if(needs()&&!B.juz)return[];
  return set.by==='page'?P.byPages(B,set.p1,set.p2):set.by==='surah'?P.bySurahs(B,set.sur):P.bySiparah(B,set.sip,set.pg);
}
function sipPages(j){var o=[];P.pages(B).forEach(function(u){if(u.j===j&&o.indexOf(u.p)<0)o.push(u.p)});return o}
function runsOf(l){var o=[],i=0;while(i<l.length){var j=i;while(l[j+1]===l[j]+1)j++;o.push(j>i?l[i]+' to '+l[j]:l[i]);i=j+1}return o.join(', ')}
function pageNos(){var o=[];P.pages(B).forEach(function(u){if(o.indexOf(u.p)<0)o.push(u.p)});return o}
function pageOptions(sel){
  var by={},h='',j=0;P.pages(B).forEach(function(u){if(!by[u.p])by[u.p]=u});
  Object.keys(by).forEach(function(p){var u=by[p];if(u.j!==j){h+=(j?'</optgroup>':'')+'<optgroup label="Separa '+u.j+'">';j=u.j}
    h+='<option value="'+p+'"'+(+p===sel?' selected':'')+'>'+p+' · '+esc(name(u.S))+' '+u.lo+'</option>'});
  return h+'</optgroup>';
}
function surahOptions(sel){return P.order(B).map(function(S){return'<option value="'+S+'"'+(S===sel?' selected':'')+'>'+S+'. '+esc(name(S))+'</option>'}).join('')}
function chip(on,attr,t){return'<button aria-pressed="'+on+'" '+attr+'>'+t+'</button>'}
function ranges(l){ // 1, 91-114
  var o=[],L=P.order(B),i=0;l=l.slice().sort(function(a,b){return a-b});while(i<l.length){var j=i;while(j+1<l.length&&L.indexOf(l[j+1])===L.indexOf(l[j])+1&&l[j]!==1)j++;o.push(j>i?name(l[i])+' to '+name(l[j]):name(l[i]));i=j+1}return o}
function describe(){
  if(set.by==='page')return set.p1===set.p2?'Page '+set.p1:'Pages '+set.p1+' to '+set.p2;
  if(set.by==='sip'){var some=set.sip.some(function(j){return(set.pg[j]||[]).length});
    return!set.sip.length?'No separa chosen':some?set.sip.map(function(j){var l=set.pg[j]||[];return'Separa '+j+(l.length?', page'+(l.length>1?'s ':' ')+runsOf(l):', all pages')}).join(' · '):'Separa '+set.sip.join(', ')}
  var r=ranges(set.sur);return r.length?r.slice(0,5).join(', ')+(r.length>5?' and more':''):'No surah chosen';
}
function drawPick(){
  var h='';
  if(set.by==='page'){
    var N=pageNos(),i=N.indexOf(set.p1);
    h='<div class="two"><label class="f">From page<select id="p1">'+pageOptions(set.p1)+'</select></label><label class="f">To page<select id="p2">'+pageOptions(set.p2)+'</select></label></div><div class="chips" id="len">'
      +[1,5,10,20].map(function(n){return chip(N[Math.min(N.length-1,i+n-1)]===set.p2&&i+n<=N.length,'data-n="'+n+'"',plural(n,'page'))}).join('')+'<button data-n="prev" aria-label="The pages before these">&larr; Earlier</button><button data-n="next" aria-label="The pages after these">Later &rarr;</button></div><div class="note" style="margin-top:8px">Pages 1 to 121 (Separa 1 to 6) and 582 to 604 (Separa 30).</div>';
  }else if(set.by==='surah'){
    h='<div class="chips" id="quick">'+[[103,'Alham to Wal Asr'],[90,'Alham to Al-Balad'],[78,'Alham to An-Naba']].map(function(q){return chip(P.between(B,1,q[0]).join()===set.sur.join(),'data-q="'+q[0]+'"',q[1])}).join('')+'</div>'
      +'<div class="two"><label class="f">From<select id="s1">'+surahOptions(set.f)+'</select></label><label class="f">To<select id="s2">'+surahOptions(set.t)+'</select></label></div>'
      +'<div class="label" style="margin-top:14px">Or tap surahs to add or remove them</div><div class="chips scroll" id="surs" style="margin-top:0">'+P.order(B).map(function(S){return chip(set.sur.indexOf(S)>=0,'data-s="'+S+'"',S+'. '+esc(name(S)))}).join('')+'</div>';
  }else h='<div class="chips" id="sips">'+[1,2,3,4,5,6,30].map(function(j){return chip(set.sip.indexOf(j)>=0,'data-j="'+j+'"','Separa '+j)}).join('')+'</div>'
    +set.sip.map(function(j){var N=sipPages(j),l=set.pg[j]||[];return N.length?'<div class="label" style="margin-top:16px">Separa '+j+': which pages?</div><div class="chips pgs" style="margin-top:0">'+chip(!l.length,'data-pj="'+j+'" data-p="0"','All '+N.length+' pages')+N.map(function(p){return chip(l.indexOf(p)>=0,'data-pj="'+j+'" data-p="'+p+'" aria-label="page '+p+'"',p)}).join('')+'</div>':''}).join('')
    +(set.sip.length?'<div class="note" style="margin-top:8px">Page numbers are those of the 604-page mushaf, where separa 2 starts on page 22.</div>':'');
  var box=$('surs'),top=box?box.scrollTop:0;$('pick').innerHTML=h;if($('surs'))$('surs').scrollTop=top;
  Array.prototype.forEach.call($('by').children,function(b){b.setAttribute('aria-pressed',b.dataset.by===set.by)});
}
$('by').onclick=function(e){var b=e.target.closest('button');if(b&&B){set.by=b.dataset.by;drawSetup()}};
$('pick').onchange=function(e){var v=+e.target.value;
  if(e.target.id==='p1'){var N=pageNos(),d=N.indexOf(set.p2)-N.indexOf(set.p1);set.p1=v;set.p2=N[Math.min(N.length-1,N.indexOf(v)+Math.max(0,d))]}
  if(e.target.id==='p2'){set.p2=v;if(v<set.p1)set.p1=v}
  if(e.target.id==='s1')set.f=v;if(e.target.id==='s2')set.t=v;if(/^s/.test(e.target.id))set.sur=P.between(B,set.f,set.t);
  drawSetup();if($(e.target.id))$(e.target.id).focus()};
$('pick').onclick=function(e){var b=e.target.closest('button');if(!b)return;var d=b.dataset;
  function flip(l,x){var i=l.indexOf(x);if(i<0)l.push(x);else l.splice(i,1);l.sort(function(a,b){return a-b})}
  if(d.n){var N=pageNos(),i=N.indexOf(set.p1),n=N.indexOf(set.p2)-i+1;
    if(d.n==='next')i=Math.min(N.length-n,i+n);else if(d.n==='prev')i=Math.max(0,i-n);else n=+d.n;
    if(i+n>N.length)i=Math.max(0,N.length-n);set.p1=N[i];set.p2=N[Math.min(N.length-1,i+n-1)]}
  if(d.q){set.f=1;set.t=+d.q;set.sur=P.between(B,1,+d.q)}
  if(d.pj){var l=set.pg[d.pj]=set.pg[d.pj]||[];if(d.p==='0')set.pg[d.pj]=[];else{flip(l,+d.p);if(l.length===sipPages(+d.pj).length)set.pg[d.pj]=[]}}
  if(d.s)flip(set.sur,+d.s);if(d.j)flip(set.sip,+d.j);
  drawSetup()};
function drawSetup(){
  if(!B.juz&&set.by==='page'&&pageNos().indexOf(set.p1)<0){$('pick').innerHTML='';}else drawPick();
  put('part',set);var u=units(),wait=needs()&&!B.juz;$('chosen').textContent=describe();
  if(wait){$('cover').textContent=bigFailed?'':'Getting the text…';if(bigFailed)$('cover').innerHTML='<span class="err">The text of separa 1 to 6 did not load. Check the connection and open the page again.</span>'}
  var asked=get('asked',{}),month=Date.now()-30*864e5,done=u.filter(function(x){for(var a=x.lo;a<=x.hi;a++)if((asked[x.S+':'+a]||0)>month)return true}).length,ay=0;u.forEach(function(x){ay+=x.hi-x.lo+1});
  var part=u.every(function(x){return!x.p})?'surah':u.every(function(x){return x.p})?'page':'part',cnt=part==='page'?u.filter(function(x,i){return!i||x.p!==u[i-1].p}).length:u.length;
  if(part==='page'&&cnt!==u.length)part='part'; // a page with several surahs gives a question for each
  if(!wait)$('cover').textContent=u.length?ay+' ayat. '+(u.length>1?'In the last 30 days you recited from '+done+' of the '+u.length+' '+part+'s.':''):'Tap at least one above.';
  if(set.n!=='all'&&!(set.n>=1&&set.n<=MAXQ))set.n=6;if(set.n==='all'&&u.length<2&&!wait)set.n=6;
  $('every').hidden=u.length<2;$('every').textContent='Every '+part+' ('+u.length+')';$('every').setAttribute('aria-pressed',set.n==='all');
  if(set.n!=='all'){if(document.activeElement!==$('num')||+$('num').value!==set.n)$('num').value=set.n}else $('num').value='';
  // a short part holds fewer different questions than the person may ask for
  var can=set.n==='all'||!u.length?0:P.make(B,u,set.n,{},null,level()).length;
  $('few').textContent=can&&can<set.n?'This part is short: it gives about '+plural(can,'different question')+'.':'';
  put('part',set);tally();gate();if(H.onSetup)H.onSetup(u.length>0);
}
/* one level and one timer for the test and the exercises */
var LEVELS={1:'Easy',2:'Medium',3:'Hard'},THINK=[0,30,15,8];
function level(){var l=get('lvl',2);return LEVELS[l]?l:2}
function timer(){var t=get('timer',0);return THINK[t]?t:0}
function drawLevel(){
  [['lvl',level()],['tim',timer()]].forEach(function(x){Array.prototype.forEach.call($(x[0]).children,function(b){b.setAttribute('aria-pressed',+b.dataset.v===x[1])})});
  $('lvlnote').textContent=['','Test: up to 3 ayat at a time. Exercises: short pieces, few choices.','Test: up to 6 ayat at a time. Exercises: medium pieces.','Test: up to 10 ayat at a time, and you see only the last words before them. Exercises: long pieces, many gaps.'][level()];
  $('timnote').textContent=timer()?'Test: '+THINK[timer()]+' seconds to begin. Your recitation itself is never rushed. Exercises: a time limit for each round.':'No time limit.';
}
$('lvl').onclick=function(e){var b=e.target.closest('button');if(b){put('lvl',+b.dataset.v);drawLevel();if(B)drawSetup()}};
$('tim').onclick=function(e){var b=e.target.closest('button');if(b){put('timer',+b.dataset.v);drawLevel()}};
/* a countdown; it waits while the page is not on the screen. Without arguments it stops. */
var ck=null,ckEl=null;
function clock(el,sec,end){
  clearInterval(ck);ck=null;if(ckEl)ckEl.hidden=true;ckEl=el||null;if(!el)return;
  var left=Math.round(sec)*1000,t=Date.now();function face(){var s=Math.max(0,Math.ceil(left/1000));el.textContent=Math.floor(s/60)+':'+('0'+s%60).slice(-2);el.classList.toggle('low',s<=5)}
  face();el.hidden=false;ck=setInterval(function(){var n=Date.now();if(!document.hidden)left-=Math.min(n-t,1000);t=n;if(left<=0){clock();end()}else face()},200);
}
var MAXQ=200;
function setN(n){set.n=Math.max(1,Math.min(MAXQ,Math.round(n)||1));drawSetup()}
$('every').onclick=function(){set.n=set.n==='all'?6:'all';drawSetup()};
$('less').onclick=function(){setN(set.n==='all'?units().length-1:set.n-1)};$('plus').onclick=function(){setN(set.n==='all'?units().length:set.n+1)};
$('num').oninput=function(){var v=parseInt(this.value,10);if(v>=1)setN(v)};
$('num').onfocus=function(){this.select()};$('num').onblur=function(){this.value=set.n==='all'?'':set.n}; // no redraw here: it would swallow the tap that ended the typing

/* ---------- 2. the test ---------- */
var T=null,cur=null; // T: {q:[{S,from,to}], i, r:[{ok,n,skip}]}
function startTest(q){T={q:q,i:0,r:[]};put('test',T);question()}
function idle(){return!rec&&!mr&&!busy}
function question(){
  if(T.i>=T.q.length)return finish();
  var q=T.q[T.i],whole=q.from===1;clock();
  cur={S:q.S,from:q.from,to:q.to,U:[],C:[],id:[]};
  for(var a=q.from;a<=q.to;a++){var u=B.surahs[q.S][a-1][0].split(' '),c=B.surahs[q.S][a-1][1].split(' ');u.forEach(function(w,k){cur.U.push(w);cur.C.push(c[k]);cur.id.push([q.S,a,k])})}
  $('where').textContent='Question '+(T.i+1)+' of '+T.q.length;$('prog').style.width=(T.i/T.q.length*100)+'%';
  $('plabel').textContent='Surah '+name(q.S)+(whole?'':' · ayah '+(q.from-1));
  var before=whole?[]:ayah(q.S,q.from-1).split(' '),cut=level()===3&&before.length>4;
  $('shown').innerHTML=whole?esc(ayah(q.S,1).split(' ').slice(0,2).join(' '))+' …':(cut?'… ':'')+esc((cut?before.slice(-3):before).join(' '))+' '+sign(q.from-1);
  var n=total(q.S);cur.sip=sip(q.S,q.from);if(cur.sip&&wk)wk.postMessage({type:'part',part:cur.sip});
  $('ask').innerHTML=whole?(q.to===n?'Recite the <b>whole surah</b> from memory.':'Recite from the <b>beginning to ayah '+q.to+'</b> from memory.'):'Continue from memory: <b>'+(q.to>q.from?'ayah '+q.from+' to '+q.to:'ayah '+q.from)+'</b>'+(q.to===n?', to the end of the surah.':'.');
  $('ask').innerHTML+=' <span class="note">('+plural(q.to-q.from+1,'ayah').replace('ayahs','ayat')+')</span>';
  $('lead').textContent=whole?'You may start with Bismillah.':'You may read this ayah first to get into the rhythm. It is not counted.';
  $('res').hidden=true;$('go').hidden=false;$('livecard').hidden=true;$('skip').hidden=false;$('next').textContent=T.i+1<T.q.length?'Next question':'Finish';
  label();gate();show('test');think();
}
/* The time to begin. It runs once for a question, and only when the check is ready to listen. */
function think(){
  $('late').hidden=true;if(!timer()||T.r[T.i]||$('test').hidden||(mode==='a'&&!ready))return;
  clock($('tclock'),THINK[timer()],function(){cur.late=true;$('late').hidden=false});
}
function record(ok,n,skip){T.r[T.i]={ok:ok,n:n,skip:!!skip,late:!!cur.late};put('test',T)}
$('next').onclick=function(){if(!idle())return;if(!T.r[T.i])record(0,cur.U.length,true);
  var a=get('asked',{}),q=T.q[T.i];for(var i=q.from;i<=q.to;i++)a[q.S+':'+i]=Date.now();put('asked',a);T.i++;put('test',T);question()};
$('again').onclick=function(){if(!idle())return;$('res').hidden=true;$('go').hidden=false;$('livecard').hidden=true;$('skip').hidden=false;$('go').scrollIntoView({block:'center'})};
$('skip').onclick=function(){if(!idle())return;clock();last=null;$('skip').hidden=true;record(0,cur.U.length,true);$('livecard').hidden=true;
  $('score').textContent='Here it is. Read it a few times.';$('infos').innerHTML='';$('fix').innerHTML='';$('play').hidden=true;$('allok').hidden=$('missed').hidden=true;$('thanks').textContent='';$('dbg').textContent='';
  $('diff').innerHTML=cur.U.map(function(w,i){return'<span class="w">'+esc(w)+'</span>'+mark(i)}).join(' ');$('res').hidden=false;$('go').hidden=true};
$('quit').onclick=function(){abort();T=null;put('test',null);home()};
function finish(){
  clock();var ok=0,n=0,w=0;T.r.forEach(function(r){ok+=r.ok;n+=r.n;if(r.ok<r.n)w++});
  $('esc').textContent=Math.floor(ok/n*100)+'%';
  $('elist').innerHTML=T.q.map(function(q,i){var r=T.r[i],bad=r.n-r.ok;return'<div class="sum"><span>'+esc(name(q.S))+' <span class="note">ayah '+q.from+(q.to>q.from?' to '+q.to:'')+'</span></span><span class="'+(bad?'said':'right')+'">'+(r.skip?'not remembered':bad?plural(bad,'word')+' to fix':'all right')+(r.late&&!r.skip?' · late start':'')+'</span></div>'}).join('');
  $('elabel').textContent='Revision test finished · '+LEVELS[level()];$('weak').hidden=!w;$('weak').textContent='Ask me the weak ones again';$('more').textContent='New test from the same part';endWeak=null;endMore=null;put('test',null);show('end');
}
var endWeak=null,endMore=null; // an exercise that ended puts its own actions here
$('weak').onclick=function(){if(endWeak)return endWeak();startTest(T.q.filter(function(q,i){return T.r[i].ok<T.r[i].n}))};
$('more').onclick=function(){if(endMore)return endMore();startTest(P.make(B,units(),set.n,get('asked',{}),null,level()))};
function home(){clock();H.quit&&H.quit();$('resume').hidden=true;drawSetup();show('setup')}
$('home').onclick=home;
$('begin').onclick=function(){$('resume').hidden=true;startTest(P.make(B,units(),set.n,get('asked',{}),null,level()))};
function needBig(t){return t.q.some(function(q){return isBig(q.S)})}
$('cont').onclick=function(){T=get('test',null);if(!T)return home();if(!needBig(T))return question();
  $('cont').disabled=true;big().then(function(){$('cont').disabled=false;question()},function(){$('cont').disabled=false;$('cont').textContent='No connection. Try again'})};$('drop').onclick=function(){put('test',null);home()};
function mark(i){var a=cur.id[i],b=cur.id[i+1];return!b||b[1]!==a[1]?' '+sign(a[1]):''}

/* ---------- 3. the result ---------- */
/* last: {words:[{state,heard,notes,mine}], runs:[{c,text,w:[[S,A,K,said]]}], clarity, kind} */
var last=null;
var BAD={miss:1,vowel:1,letter:1};
function key(i,w){return cur.id[i].join(':')+'|'+mode+'|'+(w.state==='miss'?'m'+w.heard:w.notes.map(function(x){return x.on+x.nth+x.want+x.got}).join(','))}
function result(d){
  last=d;var ok=get('accept',{}),mw=get('myway',{});
  // a sound that this person marked as right in two or more words is their way of saying it: only pointed out from then on
  d.words.forEach(function(w){if((w.state==='vowel'||w.state==='letter')&&w.notes.every(function(x){return(mw[x.want+x.got]||0)>=2}))w.state='unsure'});
  d.words.forEach(function(w,i){w.was=w.state;if(BAD[w.state]&&(w.state!=='miss'||w.heard)&&ok[key(i,w)]){w.mine=true;w.known=true}});
  var t=get('tally2',{q:0,flag:0,mine:0,missed:0});t.q++;d.words.forEach(function(w){if(BAD[w.state]&&!w.known)t.flag++});put('tally2',t);
  $('allok').hidden=$('missed').hidden=false;$('thanks').textContent='';$('skip').hidden=true;$('livecard').hidden=true;$('lgv').hidden=mode!=='a';
  $('dbg').textContent=d.heardText;draw();$('res').hidden=false;$('go').hidden=true;$('res').scrollIntoView({behavior:'smooth',block:'start'});
}
function setMine(list,on){
  var ok=get('accept',{}),mw=get('myway',{}),t=get('tally2',{q:0,flag:0,mine:0,missed:0});
  list.forEach(function(i){var w=last.words[i];if(!!w.mine===on)return;w.mine=on;if(!w.known){t.mine+=on?1:-1;if(w.state!=='miss')w.notes.forEach(function(x){var p=x.want+x.got;mw[p]=Math.max(0,(mw[p]||0)+(on?1:-1))})}
    // remembered for next time only when it is about one word, not a whole missing stretch
    var by=function(k){return last.words[k]&&last.words[k].state==='miss'};
    if(w.state!=='miss'||(w.heard&&!by(i-1)&&!by(i+1))){if(on)ok[key(i,w)]=1;else delete ok[key(i,w)]}});
  put('accept',ok);put('myway',mw);put('tally2',t);draw();
}
// sounds or letters, written so that they can be read
function say(s){
  if(mode!=='a')return s;
  return s.replace(/[\u0687\u06DC\u06EA\u0640]/g,'').replace(/\u06BA+/g,'\u0646').replace(/\u06FE+/g,'\u0645').replace(/\u06E6+/g,'\u064A').replace(/\u06E5+/g,'\u0648').replace(/\u0627+/g,'\u0627')
    .replace(/([\u0621-\u064A])\1+/g,function(m,c){return c==='\u0627'?c:c+'\u0651'}).replace(/\u0621\u064E\u0627/g,'\u0622').replace(/\u0621(?=\u0651?[\u064E\u064F])/g,'\u0623').replace(/\u0621(?=\u0651?\u0650)/g,'\u0625');
}
var HN={'\u064E':'zabar','\u0650':'zer','\u064F':'pesh'},SHAPE={'\u0621':'\u0621\u0623\u0625\u0624\u0626\u0671\u0654','\u062A':'\u062A\u0629','\u0647':'\u0647\u0629','\u064A':'\u064A\u0649','\u0627':'\u0627\u0670'};
// colours the letter of the written word that a note is about
function lit(word,n){
  var on=SHAPE[n.on]||n.on,c=-1,i;for(i=0;i<word.length;i++)if(on.indexOf(word[i])>=0&&++c===n.nth)break;
  if(i>=word.length)return esc(word);var j=i+1;while(j<word.length&&/[\u064B-\u065F\u0670\u06D6-\u06ED]/.test(word[j]))j++;
  return esc(word.slice(0,i))+'<span class="hl">'+esc(word.slice(i,j))+'</span>'+esc(word.slice(j));
}
function ref(r){var a=r.w[0],b=r.w[r.w.length-1];return a[0]?'Surah '+name(a[0])+', ayah '+a[1]+(b[1]!==a[1]?' to '+b[1]:''):''}
function textOf(w){return w.map(function(x){return B.surahs[x[0]][x[1]-1][0].split(' ')[x[2]]}).join(' ')}
/* groups: stretches of missed words, and single words with a note */
function groups(){
  var g=[],W=last.words,i=0;
  while(i<W.length){
    if(W[i].state==='miss'){var j=i;while(j+1<W.length&&(W[j+1].state==='miss'||W[j+1].state==='unsure'&&j+2<W.length&&W[j+2].state==='miss'))j++;g.push({a:i,b:j,miss:true});i=j+1}
    else{if(BAD[W[i].state])g.push({a:i,b:i});else if(W[i].state==='unsure'&&(W[i].notes.length||W[i].heard)||W[i].state==='near')g.push({a:i,b:i,soft:true});i++}
  }
  // what was recited in the place of each missed stretch
  var pos=-1,idx={};cur.id.forEach(function(x,k){idx[x.join(':')]=k});
  last.runs.forEach(function(r){
    var t=r.w.filter(function(x){return idx[x.slice(0,3).join(':')]!==undefined&&x[3]});
    if(t.length){pos=idx[t[t.length-1].slice(0,3).join(':')];return}
    if(r.c==='lead'||r.c==='free'||(r.c==='noise'&&r.text.length<6))return;
    var best=null;g.forEach(function(x){if(!x.miss)return;var far=x.a>pos?x.a-pos-1:x.b>=pos?0:99;if(far<=1&&(!best||r.c==='other'))best=best||x});
    if(best){if(!best.run||best.run.c!=='other')best.run=r}else if(r.c==='other')g.push({extra:true,run:r,a:Math.max(pos,0),b:-1});
  });
  return g;
}
function wholeAyat(x){var out=[],i=x.a;while(i<=x.b){var A=cur.id[i][1],n=0,j=i;while(j<=x.b&&cur.id[j][1]===A){j++;n++}if(n===B.surahs[cur.S][A-1][1].split(' ').length)out.push(A);i=j}return out}
function order(){ // an ayah whose last reading came after the last reading of a later one
  var at={},n=0,out=null;last.runs.forEach(function(r){r.w.forEach(function(x){n++;if(x[0]===cur.S&&x[3]&&x[1]>=cur.from&&x[1]<=cur.to){(at[x[1]]=at[x[1]]||{})[x[2]]=n}})});
  function mid(o){var v=Object.keys(o).map(function(k){return o[k]}).sort(function(a,b){return a-b});return v.length>1?v[v.length>>1]:null}
  for(var a=cur.from;a<cur.to&&!out;a++)for(var b=a+1;b<=cur.to;b++){var p=at[a]&&mid(at[a]),q=at[b]&&mid(at[b]);if(p&&q&&p>q){out=[b,a];break}}
  return out;
}
function draw(){
  var W=last.words,bad=0,html='',n=W.length;
  W.forEach(function(w){if(BAD[w.state]&&!w.mine)bad++});
  html=W.map(function(w,i){var c=w.mine?'mine':{ok:'ok',near:'near',unsure:'unsure',miss:'miss',vowel:'vow',letter:'vow'}[w.state];
    return'<span class="w '+c+'"'+(BAD[w.state]||w.state==='near'||w.state==='unsure'&&(w.notes.length||w.heard)?' role="button" tabindex="0" data-i="'+i+'"':'')+'>'+esc(cur.U[i])+'</span>'+mark(i)}).join(' ');
  $('diff').innerHTML=html;
  var ord=order(),g=groups(),info=[];
  if(last.runs.some(function(r){return r.c==='lead'&&r.w.length>1})&&last.runs[0]&&last.runs.slice(0,3).some(function(r){return r.c==='lead'}))info.push('You read the question first. That is fine and was not counted.');
  if(ord)info.push('<b>Order:</b> you recited ayah '+ord[0]+' before ayah '+ord[1]+'.');
  var past=last.runs.filter(function(r){return r.c==='after'&&r.w.length>1})[0];if(past&&W[n-1].state!=='miss')info.push('You went on after ayah '+cur.to+'. The extra part was not checked.');
  if(last.clarity&&last.clarity<0.85)info.push('This recording was hard to hear, so trust the colours less. Hold the phone closer, in a quiet place.');
  $('infos').innerHTML=info.map(function(x){return'<div class="info">'+x+'</div>'}).join('');
  record(n-bad,n);
  var wrong=g.filter(function(x){return x.run&&x.run.c==='other'&&!taken(x)}).length;
  $('score').textContent=bad||wrong?(wrong?'Wrong ayah recited · ':'')+(n-bad)+' of '+n+' words right':'All '+n+' words right';
  $('fix').innerHTML=g.map(function(x,k){return card(x,k)}).join('');
  $('allok').hidden=!g.some(function(x){return!x.extra&&!x.soft&&!taken(x)});
  $('fix').onclick=function(e){var b=e.target.closest('button[data-g]');if(!b)return;var x=g[+b.dataset.g],l=[];for(var i=x.a;i<=x.b;i++)if(BAD[last.words[i].state])l.push(i);setMine(l,!taken(x))};
  function pick(e){var s=e.target.closest('.w[data-i]');if(!s)return;var i=+s.dataset.i;g.forEach(function(x,k){if(x.a<=i&&i<=x.b){var el=$('g'+k);el.scrollIntoView({behavior:'smooth',block:'center'})}})}
  $('diff').onclick=pick;$('diff').onkeydown=function(e){if(e.key==='Enter')pick(e)};
}
function taken(x){if(x.extra||x.soft)return false;for(var i=x.a;i<=x.b;i++)if(BAD[last.words[i].state]&&!last.words[i].mine)return false;return true}
function heardAs(m){
  return m.kind==='vowel'?'<div class="cmp"><div><span class="note">I heard</span><div class="ar said">'+esc(say(m.on+m.got))+'</div>'+HN[m.got]+'</div><div><span class="note">Correct</span><div class="ar right">'+esc(say(m.on+m.want))+'</div>'+HN[m.want]+'</div></div>'
    :'<div class="cmp"><div><span class="note">I heard</span><div class="ar said">'+esc(m.got)+'</div></div><div><span class="note">Correct</span><div class="ar right">'+esc(m.want)+'</div></div></div>'}
function card(x,k){
  if(x.soft){var sw=last.words[x.a],s=sw.notes[0];if(!s)return'<div class="item soft" id="g'+k+'"><h3>Listen to this one again</h3><div class="ar">'+esc(cur.U[x.a])+'</div>'+(sw.heard?'I heard <span class="ar" style="font-size:22px">'+esc(say(sw.heard))+'</span>, but I may have misheard.':'I did not hear this short word.')+' It is not counted as a mistake.</div>';return'<div class="item soft" id="g'+k+'"><h3>Listen to this one again</h3><div class="ar">'+lit(cur.U[x.a],s)+'</div>'+(s.kind==='vowel'?'I am not sure whether it was '+HN[s.want]+' or '+HN[s.got]+'.':'I am not sure whether it was <span class="ar" style="font-size:22px">'+esc(s.want)+'</span> or <span class="ar" style="font-size:22px">'+esc(s.got)+'</span>.')+' It is not counted as a mistake.</div>'}
  var t=!x.extra&&taken(x),h='',W=last.words,want=x.extra?'':cur.U.slice(x.a,x.b+1).join(' ');
  if(x.run&&x.run.c==='other'){
    h='<h3>'+(x.extra?'An extra ayah from another place':'Wrong ayah')+'</h3>You recited <b>'+esc(ref(x.run))+'</b>:<div class="ar said">'+esc(textOf(x.run.w))+'</div>'+(want?'It should be <b>ayah '+cur.id[x.a][1]+'</b>:<div class="ar right">'+esc(want)+'</div>':'It does not belong here.');
  }else if(x.miss){
    var w=W[x.a],full=wholeAyat(x),heard=x.a===x.b?w.heard:x.run?x.run.text:'',sim=last.similar&&last.similar[cur.id[x.a][1]];
    if(!heard)for(var i=x.a;i<=x.b;i++)heard+=(heard&&mode!=='a'?' ':'')+W[i].heard;if(x.a!==x.b&&heard.length<0.35*cur.C.slice(x.a,x.b+1).join('').length)heard=''; // a stray sound, not a recited word
    if(x.run&&x.run.c==='after')h='<h3>You jumped ahead</h3>You went on to ayah '+x.run.w[0][1]+' and left this out:<div class="ar right">'+esc(want)+'</div>';
    else if(!heard&&full.length&&x.a!==x.b)h='<h3>'+(full.length>1?'Ayat '+full[0]+' to '+full[full.length-1]+' were left out':'Ayah '+full[0]+' was left out')+'</h3><div class="ar right">'+esc(want)+'</div>';
    else if(heard)h='<h3>'+(x.a===x.b?'A different word':'Different words')+'</h3><div class="cmp"><div><span class="note">I heard</span><div class="ar said">'+esc(say(heard))+'</div></div><div><span class="note">Correct</span><div class="ar right">'+esc(want)+'</div></div></div>';
    else h='<h3>'+(x.a===x.b?'This word was not heard':'These words were not heard')+'</h3><div class="ar right">'+esc(want)+'</div>';
    if(sim)h+='<div class="info">You mixed it with <b>Surah '+esc(name(sim[0]))+', ayah '+sim[1]+'</b>:<div class="ar">'+esc(ayah(sim[0],sim[1]))+'</div></div>';
  }else{
    var q=W[x.a],full2=q.notes[0];
    h='<h3>'+(q.state==='letter'?'A letter sounded different':'Zabar, zer or pesh')+'</h3><div class="ar">'+lit(cur.U[x.a],full2)+'</div>'+q.notes.map(heardAs).join('');
  }
  if(!x.extra)h+='<button class="small" data-g="'+k+'">'+(t?'Undo: it was my mistake':'I said this right')+'</button>'+(t?' <span class="note">'+(W[x.a].known?'You marked this as right before.':'Counted as right.')+'</span>':'');
  return'<div class="item'+(t?' taken':'')+'" id="g'+k+'">'+h+'</div>';
}
$('allok').onclick=function(){var l=[];last.words.forEach(function(w,i){if(BAD[w.state])l.push(i)});setMine(l,true)};
$('missed').onclick=function(){var t=get('tally2',{q:0,flag:0,mine:0,missed:0});t.missed++;put('tally2',t);this.hidden=true;$('thanks').textContent='Noted. It is added to the count on the first screen.'};
function tally(){var t=get('tally2',{q:0,flag:0,mine:0,missed:0});
  $('tally').innerHTML=t.q?plural(t.q,'recitation')+' checked. It marked <b>'+plural(t.flag,'word')+'</b>, and you said <b>'+t.mine+'</b> of them were right. Mistakes it missed: <b>'+t.missed+'</b>.':'Nothing recited yet.';
  $('forget').hidden=!Object.keys(get('accept',{})).length}
$('forget').onclick=function(){put('accept',{});put('myway',{});tally()};

/* ---------- words check: the browser's own speech recognition ---------- */
var W0=null,W0p=-1;
function letters(){ // the 30th sipara, or the sipara of the question with a few ayat around it, as letters
  var p=cur.sip||0,J=B.juz;if(W0&&W0p===p)return W0;W0=[];W0p=p;B.extra.forEach(function(e,i){e[1].split(' ').forEach(function(t,k){W0.push({t:t,S:0,A:i+1,K:k})})});
  Object.keys(B.surahs).map(Number).sort(function(a,b){return a-b}).forEach(function(S){B.surahs[S].forEach(function(v,i){if(p?S>1&&!near(S,i+1,p):isBig(S))return;v[1].split(' ').forEach(function(t,k){W0.push({t:t,S:S,A:i+1,K:k})})})});return W0}
function near(S,A,p){if(!isBig(S))return false;return sip(S,A)===p||sip(S,Math.min(A+3,B.surahs[S].length))===p||sip(S,Math.max(1,A-3))===p}
function norm(s){
  return s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,'')
    .replace(/[\u06CC\u06CD\u06D0]/g,'\u064A').replace(/[\u06A9\u06AA]/g,'\u0643').replace(/[\u06C1\u06BE\u06C3\u06C0\u06D5]/g,'\u0647').replace(/[\u0623\u0625\u0622\u0671]/g,'\u0627').replace(/\u0649/g,'\u064A').replace(/\u0629/g,'\u0647').replace(/\u0624/g,'\u0648').replace(/\u0626/g,'\u064A').replace(/\u0621/g,'')
    .replace(/[^\u0621-\u064A]/g,'');
}
function dist(a,b){var d=[],i,j;for(i=0;i<=a.length;i++)d[i]=[i];for(j=1;j<=b.length;j++)d[0][j]=j;for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[a.length][b.length]}
function judgeText(text){
  var K=letters(),h='',map=[],words=[],at={};
  text.split('').forEach(function(c,i){var x=norm(c);if(x){h+=x;map.push(i)}});
  function said(a,b){return b>a?text.slice(map[a],map[b-1]+1):''} // as the browser wrote it, with its spaces
  K.forEach(function(w,i){w.c=!w.S||(w.S===1&&w.A===1)?'free':'other';if(w.S===cur.S)w.c=w.A<cur.from?'lead':w.A>cur.to?'after':'target';if(w.c==='target'){at[i]=words.length;words.push({state:'miss',heard:'',notes:[]})}});
  var runs=M.read(K,h,0.5);
  runs.forEach(function(r){r.text=said(r.a,r.b);r.w.forEach(function(x){var t=at[x.w];if(t===undefined||x.a<0)return;
    var s=h.slice(x.a,x.b),e=K[x.w].t,alif=/\u0627/g,d=dist(s,e),same=s===e||s.replace(alif,'')===e.replace(alif,'');
    words[t]={state:same?'ok':d<=1&&e.length>=4?'near':'miss',heard:said(x.a,x.b),notes:[],close:d<=Math.max(1,e.length*0.4)}})});
  // the phone often writes one word wrongly or drops a short one. Alone between good words that is no proof of a mistake
  words.map(function(w,i){return w.state==='miss'&&(!i||words[i-1].state!=='miss')&&(i===words.length-1||words[i+1].state!=='miss')&&(w.heard?w.close:cur.C[i].length<=3)}).forEach(function(x,i){if(x)words[i].state='near'});
  return{words:words,heardText:text,similar:M.similar(K,h,runs),runs:runs.map(function(r){return{c:r.c,text:r.text,w:r.w.map(function(x){var k=K[x.w],t=at[x.w];return[k.S,k.A,k.K,t!==undefined?(words[t].state!=='miss'?1:0):x.said?1:0]})}})};
}
var rec=null,want=false,bag=[],interim='',begun=0,quick=0;
function SR(){return window.SpeechRecognition||window.webkitSpeechRecognition}
function heardNow(){return(bag.concat(session).join(' ')+' '+interim).trim()}
var session=[];
function wStart(){
  var R=SR();if(!R)return err('This browser has no speech recognition. Use Words + aeraab, or Chrome on Android, or Safari on iPhone.');
  bag=[];session=[];interim='';want=true;quick=0;$('res').hidden=true;$('livecard').hidden=false;$('live').textContent='…';label('Tap when you finish','rec');listen(R);
}
function listen(R){
  rec=new R();rec.lang='ar-SA';rec.continuous=true;rec.interimResults=true;rec.maxAlternatives=1;begun=Date.now();
  rec.onresult=function(e){
    session=[];interim='';
    for(var i=0;i<e.results.length;i++){var t=e.results[i][0].transcript.trim();if(!t)continue;
      if(!e.results[i].isFinal){interim+=(interim?' ':'')+t;continue}
      // Chrome on Android sends the same sentence again each time it grows: keep only the longest
      var p=session[session.length-1];if(p&&norm(t).indexOf(norm(p))===0)session[session.length-1]=t;else session.push(t)}
    var q=session[session.length-1];if(q&&interim&&norm(interim).indexOf(norm(q))===0)session.pop();
    $('live').textContent=heardNow();
  };
  rec.onerror=function(e){if(e.error==='no-speech'||e.error==='aborted')return;want=false;$('live').innerHTML='<span class="err">Mic problem: '+esc(e.error)+(e.error==='not-allowed'?' (allow the microphone for this page)':'')+'</span>'};
  rec.onend=function(){
    if(interim)session.push(interim);bag=bag.concat(session);session=[];interim='';rec=null;
    quick=Date.now()-begun<700?quick+1:0;
    if(want&&quick<4)return listen(R); // the browser stops by itself after a pause: keep listening until the person taps
    want=false;wDone();
  };
  try{rec.start()}catch(x){want=false;rec=null;label();err('The microphone did not start. Tap again.')}
}
function wStop(){want=false;label('Checking…','primary',true);if(rec)try{rec.stop()}catch(x){}}
function wDone(){
  label();if($('test').hidden||!T)return;var t=heardNow();
  if(!norm(t)){if(!$('live').querySelector('.err'))err('Nothing heard. Try again closer to the mic.');return}
  result(judgeText(t));
}

/* ---------- aeraab check: a sound model that runs inside this browser ---------- */
var wk=null,ready=false,mr=null,stream=null,tmr=null,job=0,busy=false,failed='',src='';
function note(t){$('mnote').textContent=t;$('tnote').textContent=ready||mode==='w'?'':t}
function gate(){$('begin').disabled=!B||!units().length;$('go').disabled=busy||(mode==='a'&&!ready)}
function setMode(m){
  if(!idle())return;mode=m;put('mode2',m);$('mw').setAttribute('aria-pressed',m==='w');$('ma').setAttribute('aria-pressed',m==='a');
  if(m==='a')prepare();else note(failed||'Uses the speech recognition of this browser. It can miss small mistakes.');gate();
}
function fail(msg){
  busy=false;ready=false;if(wk){wk.terminate();wk=null}
  failed='The aeraab check could not run here ('+msg+'), so this is the words check.';label();if(mode==='a')setMode('w');$('tnote').textContent=failed;
}
function prepare(){
  if(ready){note('Recommended. Your voice stays on this phone.');return}
  note('Getting the aeraab checker ready…');failed='';
  if(!window.Worker||!window.WebAssembly||!navigator.mediaDevices||!window.MediaRecorder)return fail('this browser is too old');
  if(wk)return;
  try{wk=new Worker('/personal/hifz/aeraab/worker.js',{type:'module'})}catch(x){return fail('it did not start')}
  wk.onerror=function(){fail('it did not load')};
  wk.onmessage=function(e){var d=e.data;
    if(d.type==='progress'){if(mode==='a'&&!ready)note(d.pct<100?'Downloading the aeraab checker, once only (38 MB): '+d.pct+'%':'Starting the aeraab checker…')}
    else if(d.type==='ready'){ready=true;if(mode==='a')prepare();gate();if(!$('test').hidden&&$('res').hidden&&!ck&&cur&&!cur.late)think()}
    else if(d.type==='error')fail(d.message);
    else if(d.type==='second'){if(d.id===job)$('live').textContent='Listening a second time, to be sure…'}
    else if(d.type==='retry'){if(d.id===job)err('The sounds of this sipara did not load. Check the connection and try again.')}
    else if(d.type==='result'&&d.id===job){busy=false;label();if(d.empty)return err('Nothing heard. Try again closer to the mic.');d.heardText=say(d.heard);$('play').src=src;$('play').hidden=false;result(d)}};
  wk.postMessage({type:'load'});
}
function label(t,c,off){$('go').textContent=t||'Tap and recite';$('go').className='big '+(c||'primary');$('go').disabled=!!off;if(!t)gate()}
function err(t){busy=false;label();$('livecard').hidden=false;$('live').innerHTML='<span class="err">'+esc(t)+'</span>'}
function aStart(){
  if(busy)return;busy=true;$('res').hidden=true;
  navigator.mediaDevices.getUserMedia({audio:{channelCount:1,noiseSuppression:false,echoCancellation:false,autoGainControl:true}}).then(function(s){
    if($('test').hidden){busy=false;s.getTracks().forEach(function(t){t.stop()});return}
    stream=s;var parts=[],r=mr=new MediaRecorder(s);busy=false;
    r.ondataavailable=function(e){if(e.data&&e.data.size)parts.push(e.data)};
    r.onstop=function(){var b=new Blob(parts,{type:r.mimeType});mr=null;s.getTracks().forEach(function(t){t.stop()});stream=null;if(r.dropped)return label();aJudge(b)};
    r.start();$('livecard').hidden=false;$('live').textContent='Listening…';label('Tap when you finish','rec');tmr=setTimeout(aStop,300000);
  }).catch(function(e){err('Mic problem: '+(e&&e.name==='NotAllowedError'?'allow the microphone for this page':(e&&e.message||e)))});
}
function aStop(){clearTimeout(tmr);if(mr&&mr.state!=='inactive')mr.stop()}
function to16k(blob){
  var AC=window.AudioContext||window.webkitAudioContext,ac=new AC();
  return blob.arrayBuffer().then(function(b){return new Promise(function(ok,no){ac.decodeAudioData(b,ok,no)})}).then(function(a){
    if(ac.close)ac.close();var O=window.OfflineAudioContext||window.webkitOfflineAudioContext,o=new O(1,Math.max(1,Math.ceil(a.duration*16000)),16000),s=o.createBufferSource();
    s.buffer=a;s.connect(o.destination);s.start();return o.startRendering()}).then(function(r){return r.getChannelData(0)});
}
function aJudge(blob){
  busy=true;label('Listening back…','primary',true);$('live').textContent='Checking your recitation…';if(src)URL.revokeObjectURL(src);src=URL.createObjectURL(blob);
  var id=++job,q=cur;
  to16k(blob).then(function(x){if(!wk||id!==job)return;x=new Float32Array(x);wk.postMessage({type:'judge',id:id,audio:x,part:q.sip,surah:q.S,from:q.from,to:q.to},[x.buffer])})
    .catch(function(){if(id===job)err('The recording could not be read. Try again.')});
}
function abort(){want=false;if(rec){rec.onend=null;try{rec.abort()}catch(x){}rec=null}clearTimeout(tmr);if(mr){mr.dropped=true;aStop()}job++;busy=false;label()}
$('go').onclick=function(){if(mode==='a'){mr?aStop():(clock(),aStart())}else{rec?wStop():(clock(),wStart())}};
$('mw').onclick=function(){failed='';setMode('w')};$('ma').onclick=function(){setMode('a')};

/* ---------- start ---------- */
drawLevel();
var ua=navigator.userAgent;
$('priv').textContent=/iPhone|iPad|iPod/.test(ua)?'Words only: Safari on iPhone uses Apple’s speech recognition. Apple may process the audio on its servers.':/Android/.test(ua)?'Words only: Chrome on Android sends your voice to Google’s speech recognition to turn it into text. This page stores nothing.':'Words only: the speech recognition of this browser is used. Chrome sends the voice to Google; Safari uses Apple.';
var H=window.Hifz={$:$,get:get,put:put,esc:esc,show:show,plural:plural,name:name,sign:sign,units:units,home:home,clock:clock,level:level,timer:timer,LEVELS:LEVELS,book:function(){return B},
  end:function(weak,more){endWeak=weak;endMore=more}};
fetch('/personal/hifz/quran.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
  B=j;var t=get('test',null);home();if(t&&t.q&&t.i<t.q.length)$('resume').hidden=false;setMode(mode);
  function redraw(){if(!$('setup').hidden){var r=$('resume').hidden;drawSetup();$('resume').hidden=r}}
  big().then(redraw,function(){bigFailed=true;redraw()});
}).catch(function(){$('chosen').innerHTML='<span class="err">The Quran text did not load. Check the connection and open the page again.</span>'});
})();
