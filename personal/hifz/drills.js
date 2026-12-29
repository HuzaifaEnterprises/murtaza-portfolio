/* The material for the four exercises. No page code in here. A passage is a stretch of one surah: {S, a, b, w:[{u, c, A}], pre, post}. */
(function(root){
'use strict';
function shuffle(l,rnd){l=l.slice();for(var i=l.length-1;i>0;i--){var j=Math.floor(rnd()*(i+1)),x=l[i];l[i]=l[j];l[j]=x}return l}
function words(book,S,A){var v=book.surahs[S][A-1],u=v[0].split(' '),c=v[1].split(' ');return u.map(function(x,k){return{u:x,c:c[k],A:A}})}
function clean(book,S,A){return book.surahs[S][A-1][1]}
/* All ayat of the chosen part. weak: {'2:5': how often it went wrong}. Weak ayat come up more often. */
function ayat(units){var o=[];units.forEach(function(u){for(var a=u.lo;a<=u.hi;a++)o.push({S:u.S,A:a,lo:u.lo,hi:u.hi})});return o}
function pick(list,n,weak,rnd){
  var keys=list.map(function(x){return{x:x,k:Math.pow(rnd(),1/(1+3*Math.min(3,weak[x.S+':'+x.A]||0)))}}).sort(function(a,b){return b.k-a.k});
  return keys.slice(0,n).map(function(o){return o.x});
}
/* Starts at an ayah and takes the next ones until there are enough words. A very long ayah is cut to one part of it. */
function passage(book,x,min,max,rnd){
  var w=words(book,x.S,x.A),b=x.A,a=x.A,pre=false,post=false;
  while(w.length<min&&b<x.hi){b++;w=w.concat(words(book,x.S,b))}
  while(w.length<min&&a>x.lo){a--;w=words(book,x.S,a).concat(w)}
  if(w.length>max){var s=Math.floor(rnd()*(Math.ceil(w.length/max)));s=Math.min(s*max,w.length-max);pre=s>0;post=s+max<w.length;w=w.slice(s,s+max);a=w[0].A;b=w[w.length-1].A}
  return{S:x.S,a:a,b:b,w:w,pre:pre,post:post};
}
/* 1. Which ayah comes next: up to n pairs, all different in how they look. */
function pairs(book,units,n,weak,rnd,far){
  var L=ayat(units).filter(function(x){return x.A<book.surahs[x.S].length}),out=[],seenA={},seenB={};
  if(!L.length)return out;
  // pairs from one neighbourhood are harder, and that is the point; far: from all over the part
  var c=pick(L,1,weak,rnd)[0],i=L.indexOf(c),near=L.slice(Math.max(0,i-8),i+9).filter(function(x){return x!==c});
  [c].concat(far?[]:shuffle(near,rnd),shuffle(L,rnd).slice(0,40),far?near:[]).forEach(function(x){
    if(out.length>=n)return;var A=words(book,x.S,x.A),B=words(book,x.S,x.A+1),t=A.slice(-7),h=B.slice(0,7),k=t.map(function(w){return w.c}).join(' '),m=h.map(function(w){return w.c}).join(' ');
    if(seenA[k]||seenB[m])return;seenA[k]=seenB[m]=1;
    out.push({S:x.S,A:x.A,q:(A.length>7?'… ':'')+t.map(function(w){return w.u}).join(' '),n:h.map(function(w){return w.u}).join(' ')+(B.length>7?' …':'')});
  });
  return out;
}
/* 2. Missing words. level 1 to 3. bank: the missing words and a few others from the same surah. */
function blanks(book,x,level,rnd){
  var p=passage(book,x,6,30,rnd),n=Math.max(1,Math.min([4,9,14][level-1],Math.round(p.w.length*[0.2,0.38,0.6][level-1]))),idx=p.w.map(function(_,i){return i});
  // small words such as "wa" and "fi" are poor questions: take them last
  var hard=shuffle(idx.filter(function(i){return p.w[i].c.length>2}),rnd),easy=shuffle(idx.filter(function(i){return p.w[i].c.length<=2}),rnd);
  p.hide=hard.concat(easy).slice(0,n).sort(function(a,b){return a-b});
  var have={},others=[];p.w.forEach(function(w){have[w.c]=1});
  var len=book.surahs[x.S].length;for(var d=1;d<14;d++)[p.b+d,p.a-d].forEach(function(A){if(A>=1&&A<=len)words(book,x.S,A).forEach(function(w){if(!have[w.c]&&w.c.length>2){have[w.c]=1;others.push(w.u)}})});
  if(others.length<3)[112,103,1].forEach(function(S){for(var A=1;A<=book.surahs[S].length;A++)words(book,S,A).forEach(function(w){if(!have[w.c]&&w.c.length>2){have[w.c]=1;others.push(w.u)}})});
  p.bank=shuffle(p.hide.map(function(i){return p.w[i].u}).concat(shuffle(others.slice(0,14),rnd).slice(0,Math.min([2,4,6][level-1],n+1))),rnd);
  return p;
}
/* 3. Build the ayah: the words in pieces, mixed. */
function build(book,x,rnd,level){
  var z=[[4,12,5],[5,24,8],[12,32,12]][(level||2)-1],p=passage(book,x,z[0],z[1],rnd),n=Math.min(z[2],p.w.length),t=[],i;
  for(i=0;i<n;i++)t.push(p.w.slice(Math.round(i*p.w.length/n),Math.round((i+1)*p.w.length/n)).map(function(w){return w.u}).join(' '));
  p.tiles=t;p.mix=shuffle(t,rnd);for(i=0;i<5&&p.mix.join('|')===t.join('|');i++)p.mix=shuffle(t,rnd);
  return p;
}
/* 4. Hide and recall: which words are gone at step 1, 2 and 3. */
function fade(book,x,rnd,level){
  var z=[[5,14],[8,28],[18,45]][(level||2)-1],p=passage(book,x,z[0],z[1],rnd),o=shuffle(p.w.map(function(_,i){return i}),rnd),n=p.w.length;
  p.steps=[[],o.slice(0,Math.ceil(n/3)),o.slice(0,Math.ceil(n*2/3)),o];return p;
}
var api={ayat:ayat,pick:pick,pairs:pairs,blanks:blanks,build:build,fade:fade};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.HifzDrills=api;
})(typeof self!=='undefined'?self:this);
