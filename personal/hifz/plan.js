/* Makes a revision test: picks questions that are spread over the whole range the person chose. No page code in here. */
(function(root){
'use strict';
/* How long one question is: [ayat, words] for easy, medium and hard. */
var SIZE={1:[3,24],2:[6,45],3:[10,80]},MAX_AYAT=6,MAX_WORDS=45;
/* The surahs that are in the book, in the order of the mushaf. */
function order(book){return Object.keys(book.surahs).map(Number).sort(function(a,b){return a-b})}
/* From one surah to another. In the 30th siparah the hifz order counts: Alham, then An-Nas back towards An-Naba. */
function between(book,a,b){
  var L=order(book);function small(s){return s>=78}
  if(a>b&&!(small(a)&&!small(b)&&b===1)){var t=a;a=b;b=t}else if(a>b){a=1;b=arguments[1]}
  if(a===1&&small(b))return L.filter(function(s){return s===1||s>=b});
  return L.filter(function(s){return s>=a&&s<=b});
}
function lt(a,b){return a[0]<b[0]||(a[0]===b[0]&&a[1]<b[1])}
/* Every page that is in the book, cut where a siparah or a surah begins: [{p, j, S, lo, hi}].
   Page starts are data (pages2: from page 1; pages: from firstPage), so another mushaf only needs other numbers in the two files. */
function pages(book){
  if(book.list&&book.listBig===!!book.juz)return book.list;
  var out=[];function add(p,j,a,z){for(var S=a[0];S<=Math.min(z[0],114);S++){if(!book.surahs[S])continue;var lo=S===a[0]?a[1]:1,hi=S===z[0]?z[1]-1:book.surahs[S].length;if(hi>=lo)out.push({p:p,j:j,S:S,lo:lo,hi:hi})}}
  if(book.juz){var J=book.juz,P=book.pages2;P.forEach(function(a,i){for(var j=1;j<J.length;j++){var x=lt(a,J[j-1])?J[j-1]:a,z=P[i+1]||J[J.length-1];if(lt(J[j],z))z=J[j];if(lt(x,z))add(i+1,j,x,z)}})}
  else add(1,1,[1,1],[2,1]);
  book.pages.forEach(function(a,i){add(book.firstPage+i,30,a,book.pages[i+1]||[115,1])});
  book.list=out;book.listBig=!!book.juz;return out;
}
function byPages(book,p1,p2){return pages(book).filter(function(u){return u.p>=p1&&u.p<=p2})}
/* only: {siparah: [pages]}. A siparah without chosen pages is taken whole. */
function bySiparah(book,js,only){return pages(book).filter(function(u){var o=only&&only[u.j];return js.indexOf(u.j)>=0&&(!o||!o.length||o.indexOf(u.p)>=0)})}
/* Short surahs are one unit; the long ones are taken page by page. */
function bySurahs(book,list){var out=[];list.forEach(function(S){if(!book.surahs[S])return;if(S===1||S>=78)out.push({S:S,lo:1,hi:book.surahs[S].length});else pages(book).forEach(function(u){if(u.S===S)out.push(u)})});return out}
function count(book,S,a,b){var n=0;for(var i=a;i<=b;i++)n+=book.surahs[S][i-1][1].split(' ').length;return n}
/* asked: {'78:5': time it was last asked}. */
function window_(book,u,lo,hi,asked,rnd){
  // a short surah is asked whole, from its beginning
  if(u.hi-u.lo+1<=MAX_AYAT&&count(book,u.S,u.lo,u.hi)<=MAX_WORDS+15)return{S:u.S,from:u.lo,to:u.hi};
  var best=null,top=u.hi-MAX_AYAT+2,f=u.hi;while(f>u.lo&&count(book,u.S,f,u.hi)<Math.min(25,MAX_WORDS*0.6))f--;if(f>top)top=f; // long ayat: the last ones must be asked too
  for(var i=0;i<10;i++){
    var from=lo+Math.floor(rnd()*(hi-lo+1));from=Math.max(u.lo,Math.min(from,top));if(from===2)from=1;
    var to=from,n=count(book,u.S,from,from);while(to<u.hi&&to-from+1<MAX_AYAT){var m=count(book,u.S,to+1,to+1);if(n+m>MAX_WORDS&&(to>from||MAX_AYAT<=3))break;n+=m;to++}
    if(u.hi-to===1&&n+count(book,u.S,u.hi,u.hi)<=MAX_WORDS+10)to=u.hi;
    var old=0;for(var a=from;a<=to;a++)old+=asked[u.S+':'+a]||0;old/=(to-from+1);
    if(!best||old<best.old)best={S:u.S,from:from,to:to,old:old};
  }
  return{S:best.S,from:best.from,to:best.to};
}
function make(book,units,n,asked,rnd,level){
  var z=SIZE[level]||SIZE[2];MAX_AYAT=z[0];MAX_WORDS=z[1];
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
var api={order:order,between:between,pages:pages,byPages:byPages,bySiparah:bySiparah,bySurahs:bySurahs,make:make};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.HifzPlan=api;
})(typeof self!=='undefined'?self:this);
