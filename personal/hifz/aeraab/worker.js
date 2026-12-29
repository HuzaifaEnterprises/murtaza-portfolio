// Aeraab checker worker: loads the sound model once (kept in the browser cache) and judges recordings on this device.
import * as ort from './ort.wasm.bundle.min.mjs';
import './match.js';
import './limits.js';
import './engine.js';
const A=self.Aeraab,CACHE='hifz-aeraab-v1',parts={};
let session=null,refs=null;
const url=f=>new URL(f,import.meta.url).href;
async function get(file,total,done){
  let c=null;try{c=await caches.open(CACHE);const hit=await c.match(url(file));if(hit){const b=await hit.arrayBuffer();done(b.byteLength);return b}}catch(e){}
  const r=await fetch(url(file));if(!r.ok)throw new Error('download failed ('+r.status+')');
  let b;
  if(r.body&&r.body.getReader){const rd=r.body.getReader(),parts=[];let n=0;for(;;){const x=await rd.read();if(x.done)break;parts.push(x.value);n+=x.value.length;done(n)}b=await new Blob(parts).arrayBuffer()}
  else b=await r.arrayBuffer();
  if(b.byteLength!==total)throw new Error('download was cut short');
  try{if(c)await c.put(url(file),new Response(b.slice(0),{headers:{'Content-Type':'application/octet-stream'}}))}catch(e){}
  return b;
}
async function load(){
  if(session)return;
  const W=SIZES.wasm,M=SIZES.model,p={w:0,m:0},tell=()=>postMessage({type:'progress',pct:Math.min(100,Math.round((p.w+p.m)/(W+M)*100))});
  const rj=await fetch(url('refs.json'));if(!rj.ok)throw new Error('reference sounds did not load');refs=await rj.json();
  const [wasm,model]=await Promise.all([get('ort-wasm-simd-threaded.wasm',W,n=>{p.w=n;tell()}),get('model-v2.onnx',M,n=>{p.m=n;tell()})]);
  ort.env.wasm.numThreads=self.crossOriginIsolated?Math.max(1,Math.min(4,(navigator.hardwareConcurrency||2)-1)):1;ort.env.wasm.wasmBinary=wasm;
  session=await ort.InferenceSession.create(new Uint8Array(model),{executionProviders:['wasm']});
}
// Siparas 1 to 6: the expected sounds of one sipara (with a few ayat around it) replace those of the 30th.
function part(n){
  if(!n)return Promise.resolve(refs);
  return parts[n]=parts[n]||fetch(url('refs-'+n+'.json')).then(r=>{if(!r.ok)throw new Error('sipara '+n+' did not load');return r.json()})
    .then(j=>{const s={1:refs.surahs[1]},from={};for(const k in j.surahs){s[k]=j.surahs[k].a;from[k]=j.surahs[k].from}
      return{phonemes:refs.phonemes,extra:refs.extra,wasl:j.wasl.concat(refs.wasl.filter(x=>x.startsWith('1:'))),surahs:s,from}})
    .catch(e=>{delete parts[n];throw e});
}
// drop the silence before and after the recitation (it only costs time)
function trim(a){const w=1600,e=[];for(let i=0;i+w<=a.length;i+=w){let s=0;for(let k=0;k<w;k+=2)s+=a[i+k]*a[i+k];e.push(s)}
  if(e.length<8)return a;const mx=Math.max(...e),th=mx*0.0005;let i=0,j=e.length-1;while(i<j&&e[i]<th)i++;while(j>i&&e[j]<th)j--;
  return a.subarray(Math.max(0,i-3)*w,Math.min(a.length,(j+4)*w))}
async function sounds(audio){audio=trim(audio);
  const out=[];let C=0;
  for(const p of A.pieces(audio)){
    const m=A.mel(p),r=await session.run({mel:new ort.Tensor('float32',m.data,[1,80,m.frames]),riwaya:new ort.Tensor('int64',BigInt64Array.from([0n]),[1])});
    const o=r.logprobs;C=o.dims[2];out.push(Float32Array.from(o.data));
  }
  const n=out.reduce((s,x)=>s+x.length,0),lp=new Float32Array(n);let k=0;out.forEach(x=>{lp.set(x,k);k+=x.length});
  return{lp,C};
}
const SIZES={wasm:14848852,model:23173931};
onmessage=async e=>{const q=e.data;
  try{
    if(q.type==='load'){await load();postMessage({type:'ready'});return}
    if(q.type==='part'){if(refs)part(q.part).catch(()=>{});return}
    await load();let R;try{R=await part(q.part)}catch(e){postMessage({type:'retry',id:q.id});return}
    const t=performance.now(),s=q.audio.length>1600?await sounds(q.audio):null;
    if(!s||!s.lp.length){postMessage({type:'result',id:q.id,empty:true});return}
    const ask={surah:q.surah,from:q.from,to:q.to},j=A.judge(s.lp,s.C,R.phonemes,R,ask);
    if(A.doubt(j)){postMessage({type:'second',id:q.id});let k=null;try{const f=await sounds(A.faster(q.audio));k=A.judge(f.lp,f.C,R.phonemes,R,ask)}catch(e){}A.confirm(j,k)}
    postMessage({type:'result',id:q.id,empty:!!j.empty,words:j.words,runs:j.runs,similar:j.similar,heard:j.heard,clarity:j.clarity,threads:ort.env.wasm.numThreads,ms:Math.round(performance.now()-t)});
  }catch(x){postMessage({type:'error',id:q.id,message:String(x&&x.message||x)})}
};
