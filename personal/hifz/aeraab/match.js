/* Finds which part of the Quran text was recited. Used by both checks: on letters (words check) and on sounds (aeraab check).
   The recitation is followed word by word through Al-Fatiha and the 30th Siparah. It may start anywhere, repeat, stop, skip or
   move to another ayah, so repeating the question is recognised and a wrong ayah is named. */
(function(root){
'use strict';
var MARK=/[\u064E\u0650\u064F\u0627\u06E6\u06E5\u06BA\u06FE]/g; // sounds that are not a letter of their own
var DIAG=1,INS=2,DEL=3,JUMP=4;
// the question itself is a little cheaper, so that an ayah which also comes earlier word for word (109:3 and 109:5, 2:134 and 2:141) counts as the one asked
var COST={target:2.9,lead:3,free:3,after:3.5,other:6,noise:3,noiseStep:0.6};
/* words: [{t:text, c:'target'|'lead'|'free'|'other'}] in reading order. heard: string without spaces.
   Returns [{w, a, b, cost}] : word index, heard span [a,b) and the number of differing symbols; w=-1 is speech that fits no ayah. */
function locate(words,heard){
  var P=0,H=heard.length,W=words.length,i,j,p,st=new Int32Array(W+1),k;
  for(i=0;i<W;i++){st[i]=P;P+=words[i].t.length}st[W]=P;
  var sym=new Uint16Array(P+1),wEnd=new Uint8Array(P+1);
  for(i=0;i<W;i++)for(k=0;k<words[i].t.length;k++)sym[st[i]+k+1]=words[i].t.charCodeAt(k);
  for(i=0;i<=W;i++)wEnd[st[i]]=1;
  var jc=new Float32Array(W);for(i=0;i<W;i++)jc[i]=COST[words[i].c];
  var D=new Float32Array(P+1).fill(1e9),N=new Float32Array(P+1),B=new Uint8Array((H+1)*(P+1)),from=new Int32Array(H+1),noise=1e9,nFrom=new Int32Array(H+1);
  function close(row,best){ // jumps to word starts, then skipped symbols
    var o=row*(P+1),i;
    for(i=0;i<W;i++){var c=best+jc[i];if(c<D[st[i]]){D[st[i]]=c;B[o+st[i]]=JUMP}}
    for(p=1;p<=P;p++)if(D[p-1]+1<D[p]){D[p]=D[p-1]+1;B[o+p]=DEL}
  }
  // the very first jump is free inside the question's own surah
  for(i=0;i<W;i++){D[st[i]]=jc[i]-3;B[st[i]]=JUMP}from[0]=-2;
  for(p=1;p<=P;p++)if(D[p-1]+1<D[p]){D[p]=D[p-1]+1;B[p]=DEL}
  noise=COST.noise;nFrom[0]=-2;
  for(j=1;j<=H;j++){
    var h=heard.charCodeAt(j-1),o=j*(P+1);
    N[0]=D[0]+1;B[o]=INS;
    for(p=1;p<=P;p++){var x=D[p-1]+(sym[p]===h?0:1),y=D[p]+1;if(x<=y){N[p]=x;B[o+p]=DIAG}else{N[p]=y;B[o+p]=INS}}
    var t=D;D=N;N=t;
    for(p=1;p<=P;p++)if(D[p-1]+1<D[p]){D[p]=D[p-1]+1;B[o+p]=DEL}
    var e=1e9,ei=0;for(i=0;i<=W;i++)if(D[st[i]]<e){e=D[st[i]];ei=st[i]}
    var stay=noise+COST.noiseStep,enter=e+COST.noise;
    if(stay<=enter){noise=stay;nFrom[j]=-1}else{noise=enter;nFrom[j]=ei}
    if(noise<e){e=noise;ei=-1}
    from[j]=ei;close(j,e);
  }
  var b=1e9,bp=-1;for(p=0;p<=P;p++)if(D[p]<b){b=D[p];bp=p}
  if(noise<b)bp=-1;
  // walk back
  var ops=[];j=H;p=bp;
  var word=new Int32Array(P+1);for(i=0;i<W;i++)for(k=st[i]+1;k<=st[i+1];k++)word[k]=i;
  for(;;){
    if(p===-1){ // noise
      var end=j;while(nFrom[j]===-1)j--;ops.push({n:1,a:j,b:end});if(nFrom[j]===-2)break;p=nFrom[j];continue}
    var c=B[j*(P+1)+p];
    if(c===JUMP){ops.push({cut:1});if(from[j]===-2)break;p=from[j];continue}
    if(c===DIAG){ops.push({w:word[p],j:j-1,s:heard[j-1],x:sym[p]===heard.charCodeAt(j-1)?0:1});p--;j--}
    else if(c===INS){ops.push({w:p?word[p]:0,j:j-1,x:1,ins:1});j--}
    else{ops.push({w:word[p],j:-1,x:1});p--}
  }
  ops.reverse();
  var out=[],cur=null;
  ops.forEach(function(q){
    if(q.cut){cur=null;return}
    if(q.n){cur=null;if(q.b>q.a)out.push({w:-1,a:q.a,b:q.b,cost:q.b-q.a,hit:0});return}
    if(!cur||cur.w!==q.w){cur={w:q.w,a:-1,b:-1,cost:0,hit:0,lhit:0,first:!cur};out.push(cur)}
    if(q.j>=0){if(cur.a<0)cur.a=q.j;cur.b=q.j+1}
    cur.cost+=q.x;if(!q.x){cur.hit++;if(q.s.search(MARK)<0)cur.lhit++}
  });
  return out;
}
/* Groups the path into runs and says what each run was. n = symbols in the word text. */
function read(words,heard,minFit){
  var path=locate(words,heard),runs=[],cur=null;minFit=minFit||0.5;
  path.forEach(function(q){
    if(q.w<0){cur=null;runs.push({c:'noise',a:q.a,b:q.b,w:[]});return}
    var t=words[q.w].t,n=t.length;q.fit=q.hit/Math.max(n,q.b-q.a);
    // enough of the word, and enough of its own letters (two words can share an ending)
    var L=t.replace(MARK,'').length;q.letters=L;q.lfit=L?q.lhit/L:1;q.said=q.a>=0&&q.fit>=minFit&&(!L||q.lhit/L>=0.5);
    var c=words[q.w].c;
    if(!cur||q.first||cur.c!==c){cur={c:c,w:[],a:-1,b:-1};runs.push(cur)}
    cur.w.push(q);if(q.a>=0){if(cur.a<0)cur.a=q.a;cur.b=q.b}
  });
  // a short, weak match somewhere else in the Quran is not proof of a wrong ayah
  runs.forEach(function(r){if(r.c==='target'||r.c==='noise')return;var hit=0,n=0,s=0;r.w.forEach(function(q){hit+=q.hit;n+=words[q.w].t.length;if(q.said)s++});
    if(r.c==='other'?!(s>=2&&hit>=8&&hit/n>=0.7):hit/n<0.6)r.c='noise'});
  return runs.filter(function(r){return r.a>=0});
}
/* An ayah with a wrong word: do the sounds of the whole ayah fit another, similar ayah better? Returns {ayah: [S, first, last]}. */
function similar(words,heard,runs){
  var by={},out={};
  runs.forEach(function(r){r.w.forEach(function(q){var w=words[q.w];if(w.c!=='target'||q.a<0)return;var o=by[w.A]=by[w.A]||{a:q.a,b:q.b,bad:0,cost:0};o.a=Math.min(o.a,q.a);o.b=Math.max(o.b,q.b);o.cost+=q.cost;if(!q.said)o.bad++})});
  Object.keys(by).forEach(function(A){var o=by[A];if(!o.bad||o.b-o.a<8||o.b-o.a>200)return;
    var h=heard.slice(o.a,o.b),rest=words.map(function(w){return{t:w.t,S:w.S,A:w.A,K:w.K,c:w.c==='target'&&w.A===+A||!w.S?'skip':'lead'}}).filter(function(w){return w.c!=='skip'});
    var p=locate(rest,h).filter(function(q){return q.b>q.a||q.w<0}),cost=0,k;for(k=0;k<p.length;k++){if(p[k].w<0||(k&&p[k].w!==p[k-1].w+1))return;cost+=p[k].cost}
    if(p.length>=3&&cost<=h.length*0.15&&cost+3<=o.cost){var x=rest[p[0].w],y=rest[p[p.length-1].w];if(x.S===y.S)out[A]=[x.S,x.A,y.A]}});
  return out;
}
var api={similar:similar,locate:locate,read:read};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.HifzMatch=api;
})(typeof self!=='undefined'?self:this);
