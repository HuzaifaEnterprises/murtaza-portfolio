/* Documents of the office: #docs lists them, #doc-<slug> opens one. Code only: the text is private and stays in Supabase (office_papers, owner only).
   kind "text" is Markdown, shown with markdown.js. kind "page" is a whole HTML page, shown in a closed frame that cannot reach the office or the login. */
window.PAPERS=(function(){
var esc=MM.esc,ctx,list=[],bodies={},asking={},failed={};
function get(v){var s=/^doc-/.test(v)?v.slice(4):v;return list.filter(function(p){return p.slug===s})[0]}
function valid(v){return v==='docs'||/^doc-/.test(v)&&!!get(v)}
/* only the names are loaded with the office; a text is loaded when it is opened */
function load(sb){return sb.from('office_papers').select('slug,title,summary,kind,updated_at').order('sort_order').then(function(r){if(!r.error)list=r.data||[];return r})}
function key(p){return p.slug+'|'+p.updated_at}
async function fetchBody(p){
  var k=key(p);if(asking[k])return;asking[k]=true;delete failed[k];
  var r=await ctx.sb().from('office_papers').select('body').eq('slug',p.slug).maybeSingle();
  delete asking[k];if(r.error||!r.data)failed[k]=true;else bodies[k]=r.data.body||'';ctx.paint()}

/* ---- a line chart from a ```chart block: {title,sub,goal,focus,caption,series:[{name,values}]} ---- */
function money(v){return '$'+(v>=1000&&v%1000===0?v/1000+'K':v.toLocaleString('en-US'))}
function chart(src){
  var c;try{c=JSON.parse(src)}catch(e){return '<pre>'+esc(src)+'</pre>'}
  var n=0,max=c.goal||0;c.series.forEach(function(s){n=Math.max(n,s.values.length);max=Math.max(max,Math.max.apply(null,s.values))});max*=1.14;
  var W=innerWidth<700?360:720,H=innerWidth<700?280:320,L=44,R=W-14,B=H-44;
  function x(i){return L+i*(R-L)/(n-1)}function y(v){return B-v/max*(B-14)}
  var g='<line x1="'+L+'" x2="'+R+'" y1="'+B+'" y2="'+B+'" class="ax"/><text x="'+(L-7)+'" y="'+(B+4)+'" text-anchor="end">$0</text>';
  if(c.goal)g+='<line x1="'+L+'" x2="'+R+'" y1="'+y(c.goal)+'" y2="'+y(c.goal)+'" class="go"/><text x="'+(L-7)+'" y="'+(y(c.goal)+4)+'" text-anchor="end">'+money(c.goal)+'</text>';
  for(var i=0;i<n;i+=3)g+='<text x="'+x(i)+'" y="'+(B+19)+'" text-anchor="middle">'+(i+1)+'</text>';
  g+='<text x="'+(L+R)/2+'" y="'+(B+37)+'" text-anchor="middle">Month</text>';
  c.series.forEach(function(s){var e=s.values.length-1,end=e===n-1;
    g+='<g class="'+(s.name===c.focus?'pk':'')+'"><polyline points="'+s.values.map(function(v,i){return x(i).toFixed(1)+','+y(v).toFixed(1)}).join(' ')+'"/>'+s.values.map(function(v,i){return '<circle cx="'+x(i).toFixed(1)+'" cy="'+y(v).toFixed(1)+'" r="'+(i===e?5:3)+'"><title>'+esc(s.name+', month '+(i+1)+': $'+v.toLocaleString('en-US'))+'</title></circle>'}).join('')+
      '<text class="nm" x="'+(end?R:x(e))+'" y="'+(y(s.values[e])+(end?36:-12))+'" text-anchor="'+(end?'end':'middle')+'">'+esc(s.name)+'</text></g>'});
  return '<figure class="ppc"><b>'+esc(c.title)+'</b><span>'+esc(c.sub||'')+'</span><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(c.title)+'">'+g+'</svg>'+(c.caption?'<figcaption>'+esc(c.caption)+'</figcaption>':'')+'</figure>'}
/* the page already shows the title, so the first heading of the text is left out */
function html(p){
  var out=bodies[key(p)].replace(/^\s*#\s[^\n]*\n/,'').split(/^```chart\n([\s\S]*?)\n```$/m).map(function(s,i){return i%2?chart(s):s.trim()?window.brainMd(s):''}).join(''),n=0;
  return out.replace(/<h2>/g,function(){return '<h2 id="pp-'+(n++)+'">'}).replace(/<blockquote>/g,'<blockquote><button class="ppq" data-pp="quote">Copy</button>')}

function page(v){return v==='docs'?index():one(get(v))}
function index(){return '<header><h1>Documents</h1></header>'+(list.length?'<div class="hp">'+list.map(function(p){return '<button class="hc ppi" data-go="doc-'+esc(p.slug)+'"><b>'+esc(p.title)+'</b><span>'+esc(p.summary)+'</span><small>Changed '+esc(MM.ago(p.updated_at))+'</small></button>'}).join('')+'</div>':'<p class="he">No documents yet, or they could not be loaded. Check your connection.</p>')}
function one(p){
  var k=key(p),b=bodies[k],top='<header class="pph'+(p.kind==='text'?' tx':'')+'"><button class="hb" data-go="docs">← All documents</button><h1>'+esc(p.title)+'</h1></header>';
  if(b===undefined){if(failed[k])return top+'<p class="he">Could not open it. Check your connection.</p><button class="hb" data-pp="again">Try again</button>';fetchBody(p);return top+'<p class="he">Opening…</p>'}
  if(p.kind==='page')return top+'<iframe class="ppf" title="'+esc(p.title)+'" sandbox="allow-scripts" srcdoc="'+esc(b)+'"></iframe>';
  var h=html(p),heads=(h.match(/<h2 id="pp-\d+">.*?<\/h2>/g)||[]).map(function(s,i){return '<button data-pp="to:'+i+'">'+s.replace(/^<h2[^>]*>|<\/h2>$/g,'')+'</button>'});
  return top+'<div class="ppt"><button class="hb" data-pp="copy">Copy everything</button><button class="hb" data-pp="edit">Edit</button><span>Changed '+esc(MM.ago(p.updated_at))+'</span></div>'+
    (heads.length>3?'<details class="ppn"><summary>Go to a part</summary><div>'+heads.join('')+'</div></details>':'')+'<article class="hc ppb" id="ppb">'+h+'</article>'}

function now(){return get(location.hash.slice(1))}
/* copied with its headings, lists and tables, so it can be pasted into a Google Doc or an email */
async function copy(el){
  var c=el.cloneNode(true);c.querySelectorAll('button').forEach(function(b){b.remove()});
  /* the plain copy is read from the page itself, where paragraphs and lines are still apart */
  var btn=el.querySelectorAll('button');btn.forEach(function(b){b.style.display='none'});var t=el.innerText.trim();btn.forEach(function(b){b.style.display=''});
  try{if(window.ClipboardItem&&navigator.clipboard.write)await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([c.innerHTML],{type:'text/html'}),'text/plain':new Blob([t],{type:'text/plain'})})]);else await navigator.clipboard.writeText(t);MM.toast('Copied')}
  catch(e){MM.toast('Could not copy. Select the text by hand.')}}
function edit(p){
  var was=bodies[key(p)];
  MM.dialog('Edit '+esc(p.title),MM.field('Name','<input name="title" maxlength="200" value="'+esc(p.title)+'">')+MM.field('Text (Markdown)','<textarea name="body" class="bigtext" rows="16">'+esc(was)+'</textarea>'),{cls:'wide',onsave:async function(v){
    if(!v.title)return 'Give it a name.';if(!v.body)return 'The text is empty.';
    /* Claude also changes these. Never write over a newer text */
    var r=await ctx.sb().from('office_papers').update({title:v.title,body:v.body}).eq('slug',p.slug).eq('updated_at',p.updated_at).select('slug');
    if(r.error)return 'Could not save. Try again.';if(!r.data.length)return 'This document changed somewhere else. Copy your text, close this, and open it again.';
    await ctx.refresh();MM.toast('Saved')}})}
function click(a,b){
  var p=now();if(!p)return;
  if(a==='copy')copy(document.getElementById('ppb'));else if(a==='quote')copy(b.closest('blockquote'));else if(a==='edit')edit(p);
  else if(a==='again'){delete failed[key(p)];ctx.paint()}
  else if(/^to:/.test(a)){b.closest('details').open=false;document.getElementById('pp-'+a.slice(3)).scrollIntoView({behavior:MM.REDUCED?'auto':'smooth'})}}
return {init:function(c){ctx=c},load:load,valid:valid,page:page,click:click};
})();
