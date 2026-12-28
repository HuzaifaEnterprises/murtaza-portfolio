(function(){
 var $=function(s){return [].slice.call(document.querySelectorAll(s))};
 /* On Wix the block never scrolls, so the section row uses the page's own anchors.
    IDS holds the Wix anchor ids (comp-...); section names mean "not on Wix yet". */
 $('.rail a').forEach(function(a){var id=IDS[+a.dataset.i];if(/^comp-/.test(id)){a.href=PAGE+'#'+id;a.target='_top'}});
 var tabs=$('[role=tab]');
 function pick(t){tabs.forEach(function(x){var on=x===t;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;document.getElementById(x.getAttribute('aria-controls')).classList.toggle('off',!on)})}
 tabs.forEach(function(t,i){
  t.addEventListener('click',function(){pick(t)});
  t.addEventListener('keydown',function(ev){var s={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[ev.key];if(!s)return;ev.preventDefault();var n=tabs[(i+s+tabs.length)%tabs.length];pick(n);n.focus()});
 });
 var out=document.querySelector('.starred');
 $('.reason').forEach(function(b){b.addEventListener('click',function(){
  b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');
  var n=$('.reason[aria-pressed=true]').length,it=n===1?'it':'them';
  out.textContent=n?'you starred '+n+'. let '+it+' guide you through the course.':'nothing starred yet. pick at least one to guide you.';
 })});
 /* Text sits on the ruled lines: pad anything whose height is not a whole number of lines. */
 function snap(){
  var L=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--L'));
  $('.leaf>.facts,.leaf>.cta,.leaf>.polas,.leaf>.road,.leaf>.tabs').forEach(function(el){
   el.style.marginBottom='';
   var h=el.getBoundingClientRect().height;
   el.style.marginBottom=(Math.ceil((h-.5)/L)*L-h+L)+'px';
  });
 }
 snap();addEventListener('load',snap);addEventListener('resize',snap);
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(snap);
})();
