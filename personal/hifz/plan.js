/* Makes a revision test: picks questions that are spread over the whole range the person chose. No page code in here. */
(function(root){
'use strict';
var ORDER=[1];for(var s=114;s>=78;s--)ORDER.push(s); // the way it is learned: Alham, then An-Nas back to An-Naba
var MAX_AYAT=6,MAX_WORDS=45;
/* book: quran.json. A unit is a stretch of one surah: {S, lo, hi}. */
function surahUnits(book,from,to){var a=ORDER.indexOf(from),b=ORDER.indexOf(to);if(a>b){var t=a;a=b;b=t}return ORDER.slice(a,b+1).map(function(S){return{S:S,lo:1,hi:book.surahs[S].length}})}
function pageUnits(book,p1,p2){
  var P=book.pages,a=P[p1-book.firstPage],z=P[p2-book.firstPage+1],out=[];
  for(var S=a[0];S<=114;S++){var lo=S===a[0]?a[1]:1,hi=book.surahs[S].length;if(z){if(S>z[0]||(S===z[0]&&z[1]===1))break;if(S===z[0])hi=z[1]-1}if(hi>=lo)out.push({S:S,lo:lo,hi:hi})}
  return out;
}
function count(book,S,a,b){var n=0;for(var i=a;i<=b;i++)n+=book.surahs[S][i-1][1].split(' ').length;return n}
/* Siparas 1 to 6 are revised page by page: one unit is one page (or the part of it that belongs to one surah). */
function sipUnits(book,j1,j2){
  var J=book.juz,P=book.pages2,out=[];if(j1>j2){var t=j1;j1=j2;j2=t}
  function lt(a,b){return a[0]<b[0]||(a[0]===b[0]&&a[1]<b[1])}
  for(var j=j1;j<=j2;j++)for(var p=0;p<P.length;p++){
    var a=P[p],z=P[p+1]||J[j];if(lt(a,J[j-1]))a=J[j-1];if(lt(J[j],z))z=J[j];if(!lt(a,z))continue;
    for(var S=a[0];S<=z[0];S++){var lo=S===a[0]?a[1]:1,hi=S===z[0]?z[1]-1:book.surahs[S].length;if(hi>=lo)out.push({S:S,lo:lo,hi:hi,p:p+1,j:j})}
  }
  return out;
}
/* asked: {'78:5': time it was last asked}. */
function window_(book,u,lo,hi,asked,rnd){
  // a short surah is asked whole, from its beginning
  if(u.hi-u.lo+1<=MAX_AYAT&&count(book,u.S,u.lo,u.hi)<=MAX_WORDS+15)return{S:u.S,from:u.lo,to:u.hi};
  var best=null,top=u.hi-MAX_AYAT+2,f=u.hi;while(f>u.lo&&count(book,u.S,f,u.hi)<25)f--;if(f>top)top=f; // long ayat: the last ones must be asked too
  for(var i=0;i<10;i++){
    var from=lo+Math.floor(rnd()*(hi-lo+1));from=Math.max(u.lo,Math.min(from,top));if(from===2)from=1;
    var to=from,n=count(book,u.S,from,from);while(to<u.hi&&to-from+1<MAX_AYAT){var m=count(book,u.S,to+1,to+1);if(n+m>MAX_WORDS&&to-from>=1)break;n+=m;to++}
    if(u.hi-to===1&&n+count(book,u.S,u.hi,u.hi)<=MAX_WORDS+10)to=u.hi;
    var old=0;for(var a=from;a<=to;a++)old+=asked[u.S+':'+a]||0;old/=(to-from+1);
    if(!best||old<best.old)best={S:u.S,from:from,to:to,old:old};
  }
  return{S:best.S,from:best.from,to:best.to};
}
function make(book,units,n,asked,rnd){
  rnd=rnd||Math.random;asked=asked||{};var out=[],used={};
  var line=[];units.forEach(function(u,k){for(var a=u.lo;a<=u.hi;a++)line.push([k,a])});
  if(n==='all'||n>=units.length&&units.length>1){
    units.forEach(function(u,k){out.push(window_(book,u,u.lo,u.hi,asked,rnd));used[k]=1});
    if(n==='all')return out;
  }
  function last(k){var u=units[k],m=0;for(var a=u.lo;a<=u.hi;a++)m=Math.max(m,asked[u.S+':'+a]||0);return m}
  var left=n-out.length;
  for(var q=0;q<left;q++){
    var part=line.slice(Math.floor(q*line.length/left),Math.max(Math.floor(q*line.length/left)+1,Math.floor((q+1)*line.length/left))),span={};
    part.forEach(function(x){var s=span[x[0]]=span[x[0]]||[x[1],x[1]];s[1]=x[1]});
    var ks=Object.keys(span).map(Number),fresh=ks.filter(function(k){return!used[k]});if(fresh.length)ks=fresh;
    var t=Math.min.apply(null,ks.map(last));ks=ks.filter(function(k){return last(k)===t});
    var k=ks[Math.floor(rnd()*ks.length)],w=null;used[k]=1;
    for(var tries=0;tries<12;tries++){w=window_(book,units[k],span[k][0],span[k][1],asked,rnd);if(!out.some(function(o){return o.S===w.S&&o.from<=w.to&&w.from<=o.to}))break;w=null}
    if(w)out.push(w); // a small range may hold fewer questions than were asked for
  }
  for(var i=out.length-1;i>0;i--){var j=Math.floor(rnd()*(i+1)),x=out[i];out[i]=out[j];out[j]=x}
  return out;
}
/* Page blocks counted from the end of the Quran: the last 5 pages, the 5 before them, and so on. */
function blocks(book,size){var end=book.firstPage+book.pages.length-1,out=[];while(end>=book.firstPage){var a=Math.max(book.firstPage,end-size+1);out.push([a,end]);end=a-1}
  var l=out[out.length-1];if(out.length>1&&l[1]-l[0]+1<size)l[1]=Math.min(book.firstPage+size-1,book.firstPage+book.pages.length-1);return out}
var api={ORDER:ORDER,surahUnits:surahUnits,pageUnits:pageUnits,sipUnits:sipUnits,make:make,blocks:blocks};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.HifzPlan=api;
})(typeof self!=='undefined'?self:this);
