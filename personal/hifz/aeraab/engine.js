/* Aeraab (short vowel) checker. Runs entirely on this device.
   Sound model: HisnLabs/tajweed-v2 (Apache-2.0). Expected sounds: quran-transcript (MIT), pre-computed in refs.json. */
(function(root){
'use strict';
var SR=16000,LEAD=6400,NFFT=400,HOP=160,NM=80,V='\u064E\u0650\u064F',LONG={'\u064E':'\u0627','\u0650':'\u06E6','\u064F':'\u06E5'},LONGS='\u0627\u06E6\u06E5';
var MARKS=LONGS+V+'\u0687\u06BA\u06FE\u06DC'; // sounds that are not a plain consonant
/* ---------- log-mel, the same numbers as Whisper's ---------- */
var hann=new Float32Array(NFFT),i;for(i=0;i<NFFT;i++)hann[i]=0.5-0.5*Math.cos(2*Math.PI*i/NFFT);
var filt=(function(){var mels=[],k,b,out=[];for(k=0;k<NM+2;k++){var m=45.245640471924965*k/(NM+1);mels.push(m>=15?1000*Math.exp(Math.log(6.4)/27*(m-15)):200/3*m)}
  for(k=0;k<NM;k++){var lo=mels[k],c=mels[k+1],hi=mels[k+2],s=-1,w=[];for(b=0;b<=NFFT/2;b++){var f=b*SR/NFFT,x=Math.max(0,Math.min((f-lo)/(c-lo),(hi-f)/(hi-c)))*2/(hi-lo);if(x>0){if(s<0)s=b;w.push(x)}else if(s>=0)break}out.push([s<0?0:s,w])}return out})();
var COS=new Float64Array(NFFT),SIN=new Float64Array(NFFT);for(i=0;i<NFFT;i++){COS[i]=Math.cos(2*Math.PI*i/NFFT);SIN[i]=Math.sin(2*Math.PI*i/NFFT)}
function fft(x,o,n,st){ // -> [re,im] of length n; x read from o with stride st
  var re=new Float64Array(n),im=new Float64Array(n),k,j,q=NFFT/n;
  if(n&1){for(k=0;k<n;k++){var a=0,b=0;for(j=0;j<n;j++){var t=(k*j%n)*q,v=x[o+j*st];a+=v*COS[t];b-=v*SIN[t]}re[k]=a;im[k]=b}return[re,im]}
  var h=n/2,E=fft(x,o,h,st*2),O=fft(x,o+st,h,st*2);
  for(k=0;k<h;k++){var c=COS[k*q],s=-SIN[k*q],r=c*O[0][k]-s*O[1][k],m=c*O[1][k]+s*O[0][k];re[k]=E[0][k]+r;im[k]=E[1][k]+m;re[k+h]=E[0][k]-r;im[k+h]=E[1][k]-m}
  return[re,im];
}
function mel(audio){
  var L=audio.length+2*LEAD,p=NFFT/2,x=new Float32Array(L+2*p),j,t,k; x.set(audio,LEAD+p); // edges are silence, so reflection is silence too
  var T=Math.floor(L/HOP);T=Math.min(3000,Math.floor(T/2)*2);var out=new Float32Array(NM*T),fr=new Float64Array(NFFT),pw=new Float64Array(NFFT/2+1),mx=-1e9;
  for(t=0;t<T;t++){for(j=0;j<NFFT;j++)fr[j]=x[t*HOP+j]*hann[j];var F=fft(fr,0,NFFT,1);for(j=0;j<=NFFT/2;j++)pw[j]=F[0][j]*F[0][j]+F[1][j]*F[1][j];
    for(k=0;k<NM;k++){var f=filt[k],s=0;for(j=0;j<f[1].length;j++)s+=f[1][j]*pw[f[0]+j];s=Math.log10(Math.max(s,1e-10));if(s>mx)mx=s;out[k*T+t]=s}}
  for(j=0;j<out.length;j++)out[j]=(Math.max(out[j],mx-8)+4)/4;
  return{data:out,frames:T};
}
/* long recordings: cut at the quietest moment between 16 and 27 seconds */
function pieces(a){var out=[],s=0;while(a.length-s>27*SR){var best=s+27*SR,be=1e9,p,w=3200;for(p=s+16*SR;p<s+27*SR-w;p+=800){var e=0,q;for(q=0;q<w;q+=4)e+=a[p+q]*a[p+q];if(e<be){be=e;best=p+w/2}}out.push(a.subarray(s,best));s=best}out.push(a.subarray(s));return out.filter(function(x){return x.length>1600})}

/* ---------- reading the model's output ---------- */
function decode(lp,C,ph){var T=lp.length/C,o='',prev=0;for(var t=0;t<T;t++){var b=0,m=-1e9;for(var c=0;c<C;c++)if(lp[t*C+c]>m){m=lp[t*C+c];b=c}if(b!==prev&&b)o+=ph[b-1];prev=b}return o}
function lae(a,b){if(a===-Infinity)return b;if(b===-Infinity)return a;return a>b?a+Math.log1p(Math.exp(b-a)):b+Math.log1p(Math.exp(a-b))}
/* Which changes are looked for, and how sure the check must be before it marks one: LIMITS[correct][heard] = limit, and a higher
   one in a sound context that professional reciters are often misread in: SPOTS[correct+heard+'|'+before+sound+after] ('^' = first sound).
   Both come from recordings (limits.js). A margin between SOFT and the limit is shown as "listen again", never as a mistake. */
var LIMITS={},SPOTS={},SOFT=1;
function limits(j){LIMITS=j.limits;SPOTS=j.spots}
function limit(ref,i,want,got){var a=LIMITS[want]&&LIMITS[want][got],b=SPOTS[want+got+'|'+(i?ref.substr(i-1,3):'^')];return b>a?b:a}
/* margin > 0: the recording fits another vowel or letter better than the correct one. The change that goes furthest over its limit is kept. */
function margins(lp,C,ref,ID){
  var T=lp.length/C,U=ref.length,S=2*U+1,E=new Int32Array(S),A=new Float64Array(T*S).fill(-Infinity),B=new Float64Array(T*S).fill(-Infinity),t,k,x;
  if(!T||U<3)return[];
  for(k=0;k<U;k++)E[2*k+1]=ID[ref[k]];
  A[0]=lp[0];A[1]=lp[E[1]];
  for(t=1;t<T;t++)for(k=0;k<S;k++){x=A[(t-1)*S+k];if(k)x=lae(x,A[(t-1)*S+k-1]);if(k>1&&E[k]&&E[k]!==E[k-2])x=lae(x,A[(t-1)*S+k-2]);A[t*S+k]=x+lp[t*C+E[k]]}
  B[(T-1)*S+S-1]=0;B[(T-1)*S+S-2]=0;
  for(t=T-2;t>=0;t--)for(k=0;k<S;k++){x=B[(t+1)*S+k]+lp[(t+1)*C+E[k]];if(k+1<S)x=lae(x,B[(t+1)*S+k+1]+lp[(t+1)*C+E[k+1]]);if(k+2<S&&E[k+2]&&E[k]!==E[k+2])x=lae(x,B[(t+1)*S+k+2]+lp[(t+1)*C+E[k+2]]);B[t*S+k]=x}
  var total=lae(A[T*S-1],A[T*S-2]),out=[];
  if(!(total>-Infinity))return[];
  // when each sound was most likely said: a change is only looked for between its neighbours, with 0.4 s of room on each side
  var at=new Int32Array(U);for(k=0;k<U;k++){var bs=-Infinity;for(t=0;t<T;t++){x=A[t*S+2*k+1]+B[t*S+2*k+1];if(x>bs){bs=x;at[k]=t}}}
  for(var i=0;i<U-1;i++){var c=ref[i],vow=V.indexOf(c)>=0,alts=LIMITS[c]&&Object.keys(LIMITS[c]),j=i+1;if(!alts)continue;
    if(vow){if(!i)continue;while(j<U&&ref[j]===LONG[c])j++}else{if(i&&ref[i-1]===c)continue;while(j<U&&ref[j]===c)j++}
    var best=null,ta=i?Math.max(0,at[i-1]-20):0,tb=j<U?Math.min(T-1,at[j]+20):T-1;
    for(var q=0;q<alts.length;q++){var v=alts[q];if(v===c)continue;
      var n=2*(j-i)-1,e=[];for(k=0;k<n;k++)e.push(k%2?0:ID[vow&&k?LONG[v]:v]);
      var g=new Float64Array(n).fill(-Infinity),sc=-Infinity,b0=2*i;
      for(t=ta;t<=tb;t++){var h=new Float64Array(n);
        for(k=0;k<n;k++){x=g[k];if(k)x=lae(x,g[k-1]);if(k>1&&e[k]&&e[k]!==e[k-2])x=lae(x,g[k-2]);
          if(k===0){if(t){x=lae(x,A[(t-1)*S+b0]);if(b0&&E[b0-1]!==e[0])x=lae(x,A[(t-1)*S+b0-1])}else if(!i)x=0}
          h[k]=x+lp[t*C+e[k]]}
        g=h;
        if(t<T-1){x=B[(t+1)*S+2*j]+lp[(t+1)*C];if(2*j+1<S&&E[2*j+1]!==e[n-1])x=lae(x,B[(t+1)*S+2*j+1]+lp[(t+1)*C+E[2*j+1]]);sc=lae(sc,g[n-1]+x)}
        else if(j===U)sc=lae(sc,g[n-1]);
      }
      var m=sc-total,o=m-limit(ref,i,c,v);if(!best||o>best.over)best={i:i,want:c,got:v,vow:vow,m:m,over:o};
    }
    if(best)out.push(best)}
  return out;
}
/* ---------- which words were said, and where the reciter stopped ---------- */
function lev(a,b){var n=b.length,p=new Int32Array(n+1),d,j,i,t,u;for(j=0;j<=n;j++)p[j]=j;for(i=1;i<=a.length;i++){d=p[0];p[0]=i;for(j=1;j<=n;j++){t=p[j];u=d+(a[i-1]===b[j-1]?0:1);if(p[j]+1<u)u=p[j]+1;if(p[j-1]+1<u)u=p[j-1]+1;p[j]=u;d=t}}return p[n]}
function form(F,k,a,b){return F[k][a===b-1?3:k===a?1:k===b-1?2:0]}
function text(F,ph){var s='';ph.forEach(function(p){for(var k=p[0];k<p[1];k++)s+=form(F,k,p[0],p[1])});return s}
/* ayat: list of word-form lists. Every ayah end is a stop; other stops (and going back a few words) are found. */
function phrases(ayat,heard){
  var F=[],ph=[],o=0;ayat.forEach(function(a){F=F.concat(a);ph.push([o,o+a.length]);o+=a.length});
  var best=lev(text(F,ph),heard);
  for(var it=0;it<12;it++){var bc=1e9,bn=null;
    ph.forEach(function(p,n){for(var k=p[0]+1;k<p[1];k++)for(var j=Math.max(p[0],k-4);j<=k;j++){var c=ph.slice(0,n).concat([[p[0],k],[j,p[1]]],ph.slice(n+1)),x=lev(text(F,c),heard);if(x<bc){bc=x;bn=c}}});
    if(!bn||bc>best-3)break;best=bc;ph=bn}
  return{F:F,ph:ph,cost:best};
}
/* Decode, keeping the time of every sound. */
function decodeT(lp,C,ph){var T=lp.length/C,o='',fr=[],prev=0;for(var t=0;t<T;t++){var b=0,m=-1e9;for(var c=0;c<C;c++)if(lp[t*C+c]>m){m=lp[t*C+c];b=c}if(b!==prev&&b){o+=ph[b-1];fr.push(t)}prev=b}return{s:o,fr:fr}}
/* The same sounds without length marks, for finding the place in the Quran. map: index in the full string. */
var SAME={'\u0639':'\u0621','\u0630':'\u062F','\u0638':'\u0636'}; // pairs the sound model mixes up
function plain(s){var o='',map=[];for(var i=0;i<s.length;i++){if('\u0687\u06DC\u06EA\u0640'.indexOf(s[i])>=0||s[i]===s[i-1])continue;o+=SAME[s[i]]||s[i];map.push(i)}map.push(s.length);return{s:o,map:map}}
var corpus=null;
function book(refs){
  if(corpus&&corpus.refs===refs)return corpus;var W=[],F=[],wasl={};(refs.wasl||[]).forEach(function(x){wasl[x]=1});var first={};
  (refs.extra||[]).forEach(function(a,i){a.forEach(function(f,k){W.push({t:plain(f[0]).s,S:0,A:i+1,K:k,c:'free'});F.push(f)})});
  Object.keys(refs.surahs).map(Number).sort(function(a,b){return a-b}).forEach(function(S){var o=refs.from&&refs.from[S]||1;refs.surahs[S].forEach(function(a,i){a.forEach(function(f,k){if(!k&&wasl[S+':'+(i+o)])first[W.length]=1;W.push({t:plain(f[0]).s,S:S,A:i+o,K:k,end:k===a.length-1,c:'other'});F.push(f)})})});
  return corpus={refs:refs,W:W,F:F,wasl:first};
}
/* The question: recite ayat from..to (1-based) of a surah. Everything before it in the surah, the ayat after it, A'udhu and Bismillah are allowed. */
function classes(W,q){W.forEach(function(w){w.c=!w.S||(w.S===1&&w.A===1)?'free':'other';if(w.S===q.surah)w.c=w.A<q.from?'lead':w.A>q.to?'after':'target'})}

/* which one of the same letters in the word: 0 = the first */
function nth(s,a,i){var c=s[i],n=0;while(i>a&&s[i-1]===c)i--;for(var k=a;k<i;k++)if(s[k]===c&&s[k-1]!==c)n++;return n}

function judge(lp,C,ph,refs,q){
  var ID={};ph.forEach(function(c,k){ID[c]=k+1});
  var dec=decodeT(lp,C,ph),heard=dec.s;if(heard.length<3)return{heard:heard,empty:true};
  var bk=book(refs),P=plain(heard);classes(bk.W,q);
  var runs=root.HifzMatch.read(bk.W,P.s,0.5),words=[],at={},n=0;
  bk.W.forEach(function(w,i){if(w.c==='target'){at[i]=n++;words.push({state:'miss',heard:'',notes:[]})}});
  var cn=0,co=0,all=[],T=lp.length/C;
  runs.forEach(function(r){r.text=heard.slice(P.map[r.a],P.map[r.b])});
  // cut the recording into stretches of words that were really said, each at most one ayah
  runs.forEach(function(r){if(r.c==='noise')return;var ch=null;
    r.w.forEach(function(x){var i=x.w,w=bk.W[i],t=at[i];
      if(t!==undefined&&x.a>=0)words[t]={state:x.said?'ok':'miss',heard:heard.slice(P.map[x.a],P.map[x.b]),notes:[],fit:x.fit,lfit:x.lfit,letters:x.letters};
      if(!x.said){ch=null;return}
      if(!ch||ch.last!==i-1){ch={w:[],a:x.a};all.push(ch);ch.target=t!==undefined}
      ch.w.push(i);ch.last=i;ch.b=x.b;cn+=w.t.length;co+=x.hit;if(w.end)ch=null})});
  all.forEach(function(ch){if(!ch.target)return;
    var a=P.map[ch.a],b=P.map[ch.b],h=heard.slice(a,b),F=ch.w.map(function(i){return bk.F[i]});
    if(F[0][0]!==F[0][1]&&lev(F[0][0],h.slice(0,F[0][0].length))<=lev(F[0][1],h.slice(0,F[0][1].length)))F[0]=[F[0][0],F[0][0],F[0][2],F[0][2]];
    var pr=phrases([F],h),seq=[],s='';pr.ph.forEach(function(p){for(var k=p[0];k<p[1];k++){var f=form(F,k,p[0],p[1]);seq.push({i:ch.w[k],a:s.length,b:s.length+f.length,wasl:f[0]==='\u0621'&&(F[k][0][0]!=='\u0621'||bk.wasl[ch.w[k]])});s+=f}});
    var t0=a?Math.floor((dec.fr[a-1]+dec.fr[a])/2)+1:0,t1=b<heard.length?Math.floor((dec.fr[b-1]+dec.fr[b])/2)+1:T;
    var m=margins(lp.subarray(t0*C,t1*C),C,s,ID);ch.m=m;ch.s=s;
    seq.forEach(function(x){var W=words[at[x.i]];W.notes=[];W.soft=[];W.state='ok';
      m.forEach(function(y){if(y.i<x.a||y.i>=x.b||(x.wasl&&y.i<x.a+2))return; // the helping alif of a joined word is not judged
       if(y.over>0||y.m>SOFT)(y.over>0?W.notes:W.soft).push({kind:y.vow?'vowel':'letter',on:y.vow?s[y.i-1]:y.want,want:y.want,got:y.got,over:y.over,nth:nth(s,x.a,y.vow?y.i-1:y.i),margin:y.m})});
      if(W.notes.length)W.state=W.notes.some(function(y){return y.kind==='letter'})?'letter':'vowel';else if(W.soft.length){W.state='unsure';W.notes=W.soft}})});
  // a short word between two good ones that was heard badly: say so, but do not call it a mistake
  words.forEach(function(w,i){if(w.state==='miss'&&w.heard&&(!i||words[i-1].state!=='miss')&&(i===words.length-1||words[i+1].state!=='miss')&&(w.letters<=2||w.lfit>=0.4))w.state='unsure'});
  return{heard:heard,words:words,similar:root.HifzMatch.similar(bk.W,P.s,runs),runs:runs.map(function(r){return{c:r.c,text:r.text,w:r.w.map(function(x){var w=bk.W[x.w];return[w.S,w.A,w.K,x.said?1:0]})}}),clarity:cn?co/cn:0,chunks:all};
}
/* A mark counts as a mistake only when a second listen, with the recording played a little faster, hears the same change and both
   together are SURE. Otherwise the word turns yellow. j, k: the results of the two listens; without k only the first one decides. */
var SURE=4,FAST=1.07;
function faster(x){var n=Math.floor((x.length-1)/FAST),y=new Float32Array(n);for(var i=0;i<n;i++){var p=i*FAST,q=Math.floor(p);y[i]=x[q]+(x[q+1]-x[q])*(p-q)}return y}
function doubt(j){return(j.words||[]).some(function(w){return w.state==='vowel'||w.state==='letter'})}
function confirm(j,k){
  (j.words||[]).forEach(function(w,i){if(w.state!=='vowel'&&w.state!=='letter')return;var o=k&&k.words&&k.words[i];
    var sure=w.notes.filter(function(n){if(!k)return n.over>SURE;var m=o&&o.state!=='miss'&&o.notes.filter(function(x){return x.want===n.want&&x.got===n.got&&x.kind===n.kind&&x.nth===n.nth})[0];return!!m&&(n.over+m.over)/2>SURE});
    if(!sure.length)w.state='unsure';else{w.notes=sure;w.state=sure.some(function(n){return n.kind==='letter'})?'letter':'vowel'}});
  return j;
}
var api={limits:limits,faster:faster,doubt:doubt,confirm:confirm,mel:mel,pieces:pieces,decode:decode,margins:margins,judge:judge,phrases:phrases};
if(typeof module!=='undefined'&&module.exports){root.HifzMatch=require('./match.js');api.limits(require('./limits.js'));module.exports=api}else{api.limits(root.HifzLimits);root.Aeraab=api}
})(typeof self!=='undefined'?self:this);
