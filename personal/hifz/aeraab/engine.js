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
/* margin > 0: the recording fits the other vowel better than the correct one */
function margins(lp,C,ref,ID){
  var T=lp.length/C,U=ref.length,S=2*U+1,E=new Int32Array(S),A=new Float64Array(T*S).fill(-Infinity),B=new Float64Array(T*S).fill(-Infinity),t,k,x;
  for(k=0;k<U;k++)E[2*k+1]=ID[ref[k]];
  A[0]=lp[0];A[1]=lp[E[1]];
  for(t=1;t<T;t++)for(k=0;k<S;k++){x=A[(t-1)*S+k];if(k)x=lae(x,A[(t-1)*S+k-1]);if(k>1&&E[k]&&E[k]!==E[k-2])x=lae(x,A[(t-1)*S+k-2]);A[t*S+k]=x+lp[t*C+E[k]]}
  B[(T-1)*S+S-1]=0;B[(T-1)*S+S-2]=0;
  for(t=T-2;t>=0;t--)for(k=0;k<S;k++){x=B[(t+1)*S+k]+lp[(t+1)*C+E[k]];if(k+1<S)x=lae(x,B[(t+1)*S+k+1]+lp[(t+1)*C+E[k+1]]);if(k+2<S&&E[k+2]&&E[k]!==E[k+2])x=lae(x,B[(t+1)*S+k+2]+lp[(t+1)*C+E[k+2]]);B[t*S+k]=x}
  var total=lae(A[T*S-1],A[T*S-2]),out=[];
  if(!(total>-Infinity))return null;
  for(var i=1;i<U-1;i++){var c=ref[i];if(V.indexOf(c)<0)continue;var j=i+1;while(j<U&&ref[j]===LONG[c])j++;
    var best=null;
    for(var q=0;q<3;q++){var v=V[q];if(v===c)continue;
      var n=2*(j-i)-1,e=[];for(k=0;k<n;k++)e.push(k%2?0:ID[k?LONG[v]:v]);
      var g=new Float64Array(n).fill(-Infinity),sc=-Infinity,b0=2*i;
      for(t=0;t<T;t++){var h=new Float64Array(n);
        for(k=0;k<n;k++){x=g[k];if(k)x=lae(x,g[k-1]);if(k>1&&e[k]&&e[k]!==e[k-2])x=lae(x,g[k-2]);
          if(t){if(k===0){x=lae(x,A[(t-1)*S+b0]);if(E[b0-1]!==e[0])x=lae(x,A[(t-1)*S+b0-1])}else if(k===1);}
          h[k]=x+lp[t*C+e[k]]}
        g=h;
        if(t<T-1){x=B[(t+1)*S+2*j]+lp[(t+1)*C];if(2*j+1<S&&E[2*j+1]!==e[n-1])x=lae(x,B[(t+1)*S+2*j+1]+lp[(t+1)*C+E[2*j+1]]);sc=lae(sc,g[n-1]+x)}
        else if(j===U)sc=lae(sc,g[n-1]);
      }
      if(!best||sc-total>best.m)best={i:i,want:c,got:v,m:sc-total};
    }
    out.push(best)}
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
function path(a,b){ // for each symbol of a: index in b, -1 if missing, -2 if another sound
  var m=a.length,n=b.length,D=[],i,j;for(i=0;i<=m;i++){D[i]=new Int32Array(n+1);D[i][0]=i}for(j=0;j<=n;j++)D[0][j]=j;
  for(i=1;i<=m;i++)for(j=1;j<=n;j++)D[i][j]=Math.min(D[i-1][j-1]+(a[i-1]===b[j-1]?0:1),D[i-1][j]+1,D[i][j-1]+1);
  var r=new Array(m);i=m;j=n;while(i>0){if(j>0&&D[i][j]===D[i-1][j-1]+(a[i-1]===b[j-1]?0:1)){r[i-1]=a[i-1]===b[j-1]?j-1:-2;i--;j--}else if(D[i][j]===D[i-1][j]+1){r[i-1]=-1;i--}else j--}return r}

/* lp: model output [frames x C]. target: ayat to recite. lead: optional ayat that may come first (Bismillah, the shown ayah). */
function judge(lp,C,ph,target,leads,thr){
  thr=thr||2;var ID={};ph.forEach(function(c,k){ID[c]=k+1});
  var heard=decode(lp,C,ph);if(heard.length<3)return{heard:heard,empty:true};
  var best=null;[[]].concat(leads||[]).forEach(function(L){var r=phrases(L.concat(target),heard);r.skip=L.reduce(function(s,a){return s+a.length},0);if(!best||r.cost<best.cost)best=r});
  var words=[],k;for(k=best.skip;k<best.F.length;k++)words.push({state:'miss',vowels:[]});
  // each word as it was said (a word repeated after a stop is judged on its last reading)
  var seq=[],s='';best.ph.forEach(function(p){for(var k=p[0];k<p[1];k++){var f=form(best.F,k,p[0],p[1]);seq.push({w:k-best.skip,f:f,a:s.length});s+=f}});
  var al=path(s,heard);
  seq.forEach(function(q){var n=0,ok=0;for(var k=0;k<q.f.length;k++)if(MARKS.indexOf(q.f[k])<0){n++;if(al[q.a+k]>=0)ok++}q.fit=n?ok/n:1;q.said=q.fit>=0.5});
  var r='',said=seq.filter(function(q){return q.said});said.forEach(function(q){q.b=r.length;r+=q.f});
  var m=r.length>2?margins(lp,C,r,ID):[];if(!m)m=[];
  said.forEach(function(q){if(q.w<0)return;var W={state:'ok',fit:q.fit,vowels:[]};
    m.forEach(function(x){if(x.i>=q.b&&x.i<q.b+q.f.length&&x.m>thr)W.vowels.push({on:r[x.i-1],want:x.want,got:x.got,margin:x.m})});
    if(W.vowels.length)W.state='vowel';words[q.w]=W});
  var cn=0,co=0;said.forEach(function(q){for(var k=0;k<q.f.length;k++)if(MARKS.indexOf(q.f[k])<0){cn++;if(al[q.a+k]>=0)co++}});
  return{heard:heard,expected:s,words:words,margins:m,ref:r,clarity:cn?co/cn:0};
}
var api={mel:mel,pieces:pieces,decode:decode,margins:margins,judge:judge,phrases:phrases};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Aeraab=api;
})(typeof self!=='undefined'?self:this);
