/* The four exercises. The material comes from drills.js, the chosen part and the shared parts of the page from app.js. */
(function(){
'use strict';
var H=window.Hifz,D=window.HifzDrills,$=H.$,esc=H.esc,ROUNDS=6,PAIRS={1:3,2:4,3:6};
/* seconds for one pair, gap, piece or recited word, and to look at the round first: relaxed, normal, fast */
var PACE={next:[15,9,5],blank:[14,8,4.5],build:[10,6,3.5],fade:[4.5,3.2,2.4]},LOOK=[15,10,6];
function time(n){var t=H.timer();if(t)H.clock($('xclock'),LOOK[t-1]+n*PACE[S.kind][t-1],function(){R.late=true;R.show()})}
function icon(p){return'<svg viewBox="0 0 52 52" aria-hidden="true"><path d="M26 2 33 9h10v10l7 7-7 7v10H33l-7 7-7-7H9V33l-7-7 7-7V9h10Z" fill="#faf5e8" stroke="#b08a3c"/><g fill="none" stroke="#0d5c43" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+p+'</g></svg>'}
var KINDS={
  next:{name:'Next ayah',about:'Match each ayah with the one that follows it.',icon:icon('<path d="M35 19H22M35 33H22M22 19c-6 0-6 14 0 14M25 30l-3 3 3 3"/>')},
  blank:{name:'Missing words',about:'Fill the gaps. A higher level hides more words.',icon:icon('<path d="M37 21h-6M15 21h4M37 32h-3M27 32H15"/><rect x="22" y="16" width="6" height="9" rx="2" stroke-dasharray="2 3"/>')},
  build:{name:'Build the ayah',about:'Put the mixed words back in the right order.',icon:icon('<rect x="28" y="16" width="10" height="8" rx="2"/><rect x="14" y="16" width="10" height="8" rx="2"/><rect x="21" y="28" width="10" height="8" rx="2"/>')},
  fade:{name:'Hide and recall',about:'Read, then recite while the words disappear step by step.',icon:icon('<path d="M14 26c6-9 18-9 24 0-6 9-18 9-24 0Z"/><circle cx="26" cy="26" r="3"/><path d="M16 36 36 16"/>')}
};
var S=null,R=null; // S: the session {kind, list, i, res:[{ok,n,S,a,b}], level}. R: the round on the screen {n, slip, done}
$('acts').innerHTML=Object.keys(KINDS).map(function(k){return'<button class="act" data-k="'+k+'" disabled>'+KINDS[k].icon+'<span><b>'+KINDS[k].name+'</b><span>'+KINDS[k].about+'</span></span></button>'}).join('');
$('acts').onclick=function(e){var b=e.target.closest('button');if(b)start(b.dataset.k)};
H.onSetup=function(ok){Array.prototype.forEach.call($('acts').children,function(b){b.disabled=!ok});
  var n=Object.keys(H.get('weakayat',{})).length;$('weaknote').textContent=n?H.plural(n,'ayah').replace('ayahs','ayat')+' went wrong in the exercises. They come back more often until you get them right.':''};
H.quit=function(){S=null};

function start(k,again){
  var B=H.book(),u=H.units(),L=again||D.pick(D.ayat(u),ROUNDS,H.get('weakayat',{}),Math.random);
  if(!L.length)return;S={kind:k,list:L,i:0,res:[],level:H.level(),units:u};
  if(k==='next'&&!D.pairs(B,u,4,{},Math.random).length){$('weaknote').textContent='This part has no two ayat in a row. Choose a longer part for Next ayah.';S=null;return}
  if(k==='next'&&!again)S.list=L.slice(0,Math.max(1,Math.min(4,Math.floor(D.ayat(u).length/PAIRS[S.level]))));
  round();
}
function round(){
  if(S.i>=S.list.length)return finish();
  $('xwhere').textContent='Round '+(S.i+1)+' of '+S.list.length;$('xprog').style.width=S.i/S.list.length*100+'%';
  $('xname').textContent=KINDS[S.kind].name;$('xmsg').hidden=true;$('xnext').hidden=true;$('xshow').hidden=false;$('xnext').textContent=S.i+1<S.list.length?'Next':'Finish';
  R={slip:{},n:1};({next:next,blank:blank,build:build,fade:fade})[S.kind](S.list[S.i]);H.show('ex');
}
function slip(k){R.slip[k]=(R.slip[k]||0)+1;return R.slip[k]}
function shake(el){el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake');setTimeout(function(){el.classList.remove('shake')},400)}
/* The round is over. marks: [{S, A, bad}] tells which ayat went well. */
function done(marks,text){
  if(R.done)return;R.done=true;H.clock();var bad=Object.keys(R.slip).length,w=H.get('weakayat',{});
  marks.forEach(function(m){var k=m.S+':'+m.A;if(m.bad)w[k]=Math.min(3,(w[k]||0)+1);else if(w[k]&&!--w[k])delete w[k]});H.put('weakayat',w);
  S.res[S.i]={ok:Math.max(0,R.n-bad),n:R.n,x:S.list[S.i],marks:marks,bad:bad};
  $('xmsg').textContent=R.late?'Time is up. Read it once more before you go on.':text||(bad?H.plural(bad,'slip')+'. Read it once more before you go on.':'All right, without a slip.');$('xmsg').hidden=false;$('xshow').hidden=true;$('xnext').hidden=false;
  $('xnext').scrollIntoView({block:'nearest',behavior:'smooth'});$('xnext').focus({preventScroll:true});
}
$('xnext').onclick=function(){if(S){S.i++;round()}};$('xquit').onclick=function(){H.home()};
$('xshow').onclick=function(){if(R&&!R.done)R.show()};
function finish(){
  var ok=0,n=0,by={},weak=[];S.res.forEach(function(r){ok+=r.ok;n+=r.n;r.marks.forEach(function(m){var k=m.S+':'+m.A;by[k]=by[k]||{S:m.S,A:m.A,bad:false};if(m.bad)by[k].bad=true})});
  $('elabel').textContent=KINDS[S.kind].name+' finished · '+H.LEVELS[S.level]+(ok/n>=0.9&&S.level<3?'. Well done, try '+H.LEVELS[S.level+1]+' next.':'');$('esc').textContent=Math.floor(ok/n*100)+'%';
  var keys=Object.keys(by).sort(function(a,b){return by[a].S-by[b].S||by[a].A-by[b].A});
  $('elist').innerHTML=keys.map(function(k){var m=by[k];if(m.bad)weak.push(m);return'<div class="sum"><span>'+esc(H.name(m.S))+' <span class="note">ayah '+m.A+'</span></span><span class="'+(m.bad?'said':'right')+'">'+(m.bad?'practise again':'right')+'</span></div>'}).join('');
  var k=S.kind,u=S.units;$('weak').hidden=!weak.length;$('weak').textContent='Practise the weak ones again';$('more').textContent='Do this exercise again';
  H.end(function(){start(k,weak.slice(0,ROUNDS).map(function(m){var r=u.filter(function(x){return x.S===m.S&&x.lo<=m.A&&x.hi>=m.A})[0];return{S:m.S,A:m.A,lo:r?r.lo:m.A,hi:r?r.hi:m.A}}))},function(){start(k)});
  H.show('end');
}
function title(p){return'<div class="label">Surah '+esc(H.name(p.S))+' · ayah '+p.a+(p.b>p.a?' to '+p.b:'')+'</div>'}
/* the words of a passage with the ayah signs; f(i) gives the HTML of one word */
function lines(p,f){return'<div class="ar">'+(p.pre?'… ':'')+p.w.map(function(w,i){var e=p.w[i+1];return f(i,w)+((e?e.A!==w.A:!p.post)?' '+H.sign(w.A):'')}).join(' ')+(p.post?' …':'')+'</div>'}
function plain(i,w){return'<span class="w">'+esc(w.u)+'</span>'}
/* which ayat of the passage had a slip; at(k) turns a slip into a word number */
function marks(p,at){var bad={};Object.keys(R.slip).forEach(function(k){var w=p.w[at(+k)];if(w)bad[w.A]=1});var o=[];for(var a=p.a;a<=p.b;a++)o.push({S:p.S,A:a,bad:!!bad[a]});return o}

/* 1. match */
function next(x){
  // the ayah of this round and three others from the chosen part
  var B=H.book(),K=PAIRS[S.level],L=D.pairs(B,S.units,K,H.get('weakayat',{}),Math.random,S.level===1),own=D.pairs(B,[{S:x.S,lo:x.A,hi:x.A}],1,{},Math.random)[0];
  if(own)L=[own].concat(L.filter(function(p){return p.q!==own.q&&p.n!==own.n})).slice(0,K).sort(function(){return Math.random()-0.5});
  R.n=L.length;var now=0,left=L.map(function(_,i){return i}),ans=left.slice().sort(function(){return Math.random()-0.5}),doneN=0,num={};
  $('xask').innerHTML='Tap an ayah on the right, then the ayah that comes after it.';
  function draw(){
    $('xbody').innerHTML='<div class="pair"><div class="label">Ayah</div><div class="label">What comes next</div>'+L.map(function(p,i){var a=ans[i];
      return'<button data-q="'+i+'" aria-pressed="'+(now===i)+'"'+(num[i]?' class="done" disabled':'')+'>'+(num[i]?'<span class="n">'+num[i]+'</span>':'')+esc(p.q)+'</button><button data-a="'+a+'"'+(num[a]?' class="done" disabled':'')+'>'+(num[a]?'<span class="n">'+num[a]+'</span>':'')+esc(L[a].n)+'</button>'}).join('')+'</div>'}
  function step(){now=-1;L.some(function(_,i){if(!num[i]){now=i;return true}});draw();if(now<0)done(L.map(function(p,i){return{S:p.S,A:p.A,bad:!!R.slip[i]}}))}
  draw();
  $('xbody').onclick=function(e){var b=e.target.closest('button');if(!b||R.done)return;
    if(b.dataset.q){now=+b.dataset.q;return draw()}
    var a=+b.dataset.a;if(a===now){num[a]=++doneN;return step()}
    if(slip(now)>=2)$('xbody').querySelector('[data-a="'+now+'"]').classList.add('hint');shake(b)};
  R.show=function(){L.forEach(function(_,i){if(!num[i]){slip(i);num[i]=++doneN}});step()};time(L.length);
}
/* 2. missing words */
function blank(x){
  var p=D.blanks(H.book(),x,S.level,Math.random),k=0,used={};R.n=p.hide.length;
  $('xask').innerHTML='Tap the word that belongs in the marked gap.';
  function draw(){
    $('xbody').innerHTML='<div class="mus">'+title(p)+lines(p,function(i,w){var h=p.hide.indexOf(i);return h<0?plain(i,w):h<k?'<span class="w '+(R.slip[h]?'vow':'fill')+'">'+esc(w.u)+'</span>':'<span class="gap'+(h===k?' now':'')+'" role="img" aria-label="missing word"></span>'})+'</div>'
      +(k<p.hide.length?'<div class="tiles">'+p.bank.map(function(t,i){return'<button data-t="'+i+'"'+(used[i]?' class="used" disabled':'')+'>'+esc(t)+'</button>'}).join('')+'</div>':'')}
  function end(){draw();done(marks(p,function(h){return p.hide[h]}))}
  draw();
  $('xbody').onclick=function(e){var b=e.target.closest('button');if(!b||R.done)return;var i=+b.dataset.t,want=p.w[p.hide[k]].u;
    if(p.bank[i]===want){used[i]=1;k++;return k<p.hide.length?draw():end()}
    if(slip(k)>=2)p.bank.some(function(t,j){if(t===want&&!used[j]){$('xbody').querySelector('[data-t="'+j+'"]').classList.add('hint');return true}});shake(b)};
  R.show=function(){for(;k<p.hide.length;k++)slip(k);end()};time(p.hide.length+p.w.length/12);
}
/* 3. build the ayah */
function build(x){
  var p=D.build(H.book(),x,Math.random,S.level),k=0,used={},first=[],n=0;R.n=p.tiles.length;p.tiles.forEach(function(t){first.push(n);n+=t.split(' ').length});
  $('xask').innerHTML='Tap the pieces in the right order, from the first word to the last.';
  function draw(){
    $('xbody').innerHTML='<div class="mus">'+title(p)+(k<p.tiles.length?'<div class="ar" style="min-height:66px">'+(p.pre?'… ':'')+p.tiles.slice(0,k).map(function(t,i){return'<span class="w '+(R.slip[i]?'vow':'fill')+'">'+esc(t)+'</span>'}).join(' ')+' <span class="gap now"></span></div>':lines(p,plain))+'</div>'
      +(k<p.tiles.length?'<div class="tiles">'+p.mix.map(function(t,i){return'<button data-t="'+i+'"'+(used[i]?' class="used" disabled':'')+'>'+esc(t)+'</button>'}).join('')+'</div>':'')}
  function end(){draw();done(marks(p,function(i){return first[i]}))}
  draw();
  $('xbody').onclick=function(e){var b=e.target.closest('button');if(!b||R.done)return;var i=+b.dataset.t,want=p.tiles[k];
    if(p.mix[i]===want){used[i]=1;k++;return k<p.tiles.length?draw():end()}
    if(slip(k)>=2)p.mix.some(function(t,j){if(t===want&&!used[j]){$('xbody').querySelector('[data-t="'+j+'"]').classList.add('hint');return true}});shake(b)};
  R.show=function(){for(;k<p.tiles.length;k++)slip(k);end()};time(p.tiles.length);
}
/* 4. hide and recall: the person recites aloud and taps a hidden word only when it does not come */
function fade(x){
  var p=D.fade(H.book(),x,Math.random,S.level),step=0,seen={},ASK=['Read it aloud three times.','A third is hidden. Recite all of it aloud.','Two thirds are hidden. Recite all of it aloud.','All of it is hidden. Recite it from memory.'];R.n=p.w.length;
  function draw(){
    $('xask').innerHTML='<b>Step '+(step+1)+' of 4.</b> '+ASK[step]+(step?' <span class="note">Tap a hidden word if it does not come to you.</span>':'');
    $('xbody').innerHTML='<div class="mus">'+title(p)+lines(p,function(i,w){var hid=p.steps[step].indexOf(i)>=0;return!hid?plain(i,w):seen[i]?'<span class="w peek">'+esc(w.u)+'</span>':'<span class="w hid" role="button" tabindex="0" aria-label="hidden word" data-w="'+i+'">'+esc(w.u)+'</span>'})+'</div><button class="big primary" id="xstep">'+(step<3?'Hide more words':'I recited it')+'</button>'}
  function peek(e){var h=e.target.closest('[data-w]');if(h){var i=+h.dataset.w;seen[i]=1;if(step===3)slip(i);draw();return true}}
  $('xshow').hidden=true;draw();
  $('xbody').onkeydown=function(e){if(e.key==='Enter'||e.key===' '){if(peek(e))e.preventDefault()}};
  $('xbody').onclick=function(e){if(R.done||peek(e))return;
    if(e.target.id==='xstep'){if(step<3){step++;seen={};draw();if(step===3)time(p.w.length)}else end()}};
  function end(){var m=marks(p,function(i){return i}),c=Object.keys(R.slip).length;$('xbody').innerHTML='<div class="mus">'+title(p)+lines(p,function(i,w){return'<span class="w '+(R.slip[i]?'vow':'')+'">'+esc(w.u)+'</span>'})+'</div>';done(m,c?'You looked at '+H.plural(c,'word')+' in the last step. They are orange above.':'From memory, without looking.')}
  R.show=function(){p.w.forEach(function(_,i){if(!R.slip[i])slip(i)});end()}; // the time of the last step ran out
}
if(H.book()&&!$('setup').hidden)H.onSetup(H.units().length>0);
})();
