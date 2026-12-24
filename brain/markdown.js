/* Safe Markdown for playbooks and notes: window.brainMd(text) returns HTML.
   Everything is escaped first; only http(s) and mailto links become links. */
window.brainMd=(function(){
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function link(u,t){return '<a href="'+u+'" target="_blank" rel="noopener noreferrer">'+t+'</a>'}
function marks(s){
  return s.replace(/~~([^~]+)~~/g,'<del>$1</del>')
    .replace(/\*\*\*([^*]+)\*\*\*/g,'<b><i>$1</i></b>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[\s(])__(.+?)__(?=[\s).,;:!?]|$)/g,'$1<b>$2</b>')
    .replace(/(^|[\s(>])_([^_]+)_(?=[\s).,;:!?<]|$)/g,'$1<i>$2</i>').replace(/\*([^*\s](?:[^*]*[^*\s])?)\*(?!\w)/g,'<i>$1</i>')}
function inline(s){
  /* finished pieces (code, links, escaped symbols) are set aside so later rules cannot change them */
  var kept=[];function keep(h){kept.push(h);return '\u0001'+(kept.length-1)+'\u0002'}
  s=esc(String(s).replace(/[\u0001\u0002]/g,''));
  s=s.replace(/(`+)(.+?)\1(?!`)/g,function(m,t,c){return keep('<code>'+c.trim()+'</code>')});
  s=s.replace(/\\([\\`*_{}\[\]()#+\-.!|~])/g,function(m,c){return keep(c)});
  s=s.replace(/&lt;br\s*\/?&gt;/gi,function(){return keep('<br>')});
  s=s.replace(/\[([^\[\]]+)\]\(((?:https?:\/\/|mailto:)(?:[^\s()]|\([^\s()]*\))+)(?:\s+&quot;.*?&quot;)?\)/g,function(m,t,u){return keep(link(u,marks(t)))});
  s=s.replace(/&lt;(https?:\/\/[^\s<]+?)&gt;/g,function(m,u){return keep(link(u,u))});
  s=s.replace(/https?:\/\/(?:(?!&quot;|&#39;|&lt;|&gt;)[^\s<\u0001\u0002])+/g,function(u){
    var end='',m=u.match(/[.,;:!?*]+$/);if(m){end=m[0];u=u.slice(0,-end.length)}
    if(/\)$/.test(u)&&u.indexOf('(')<0){end=')'+end;u=u.slice(0,-1)}
    return keep(link(u,u))+end});
  s=marks(s);
  while(/\u0001\d+\u0002/.test(s))s=s.replace(/\u0001(\d+)\u0002/g,function(m,n){return kept[+n]});
  return s}

/* a row's cells; \| and pipes inside `code` stay in the cell */
function cells(l){
  var out=[],c='',code=false;l=l.trim().replace(/^\|/,'');
  for(var i=0;i<l.length;i++){var ch=l[i];
    if(ch==='\\'&&l[i+1]==='|'){c+='|';i++;continue}
    if(ch==='`'&&(code||l.indexOf('`',i+1)>-1))code=!code;
    if(ch==='|'&&!code){out.push(c.trim());c='';continue}
    c+=ch}
  if(c.trim()||!/\|$/.test(l))out.push(c.trim());
  return out}
function rule(l){return l!=null&&l.indexOf('-')>-1&&l.indexOf('|')>-1&&/^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(l)}
function tableAt(L,i){return L[i].indexOf('|')>-1&&rule(L[i+1])&&cells(L[i]).length===cells(L[i+1]).length}
var LI=/^(\s*)([-*+]|\d+[.)])\s+(.*)$/,FENCE=/^\s*(```+|~~~+)/;
function starts(L,i){var l=L[i];return /^#{1,6}\s/.test(l)||FENCE.test(l)||/^\s*>/.test(l)||LI.test(l)||tableAt(L,i)||/^\s*(---+|\*\*\*+|___+)\s*$/.test(l)}

function table(L,i){
  var head=cells(L[i]),al=cells(L[i+1]).map(function(c){return /^:.*:$/.test(c)?'center':/:$/.test(c)?'right':''}),n=head.length,rows=[];i+=2;
  while(i<L.length&&L[i].trim()&&L[i].indexOf('|')>-1&&!/^#{1,6}\s/.test(L[i]))rows.push(cells(L[i++]));
  function row(r,t){r=r.slice();
    if(r.length>n)r=r.slice(0,n-1).concat(r.slice(n-1).join(' | ')); /* an unescaped pipe: keep the text, never drop it */
    while(r.length<n)r.push('');
    return '<tr>'+r.map(function(c,k){return '<'+t+(t==='th'?' scope="col"':'')+(al[k]?' style="text-align:'+al[k]+'"':'')+'>'+inline(c)+'</'+t+'>'}).join('')+'</tr>'}
  return {i:i,h:'<div class="tw" tabindex="0" role="region" aria-label="Table"><table><thead>'+row(head,'th')+'</thead><tbody>'+rows.map(function(r){return row(r,'td')}).join('')+'</tbody></table></div>'}}

function render(L){
  var out=[],i=0;
  while(i<L.length){
    var l=L[i],m;
    if(!l.trim()){i++;continue}
    if(m=l.match(FENCE)){var f=m[1],b=[];i++;while(i<L.length&&L[i].trim().indexOf(f)!==0)b.push(L[i++]);i++;out.push('<pre><code>'+esc(b.join('\n'))+'</code></pre>');continue}
    if(m=l.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/)){var n=Math.min(3,m[1].length);out.push('<h'+n+'>'+inline(m[2])+'</h'+n+'>');i++;continue}
    if(/^\s*(---+|\*\*\*+|___+)\s*$/.test(l)){out.push('<hr>');i++;continue}
    if(tableAt(L,i)){var t=table(L,i);out.push(t.h);i=t.i;continue}
    if(/^\s*>/.test(l)){var q=[];while(i<L.length&&/^\s*>/.test(L[i]))q.push(L[i++].replace(/^\s*>\s?/,''));out.push('<blockquote>'+render(q)+'</blockquote>');continue}
    if(m=l.match(LI)){
      var base=m[1].length,ord=/\d/.test(m[2]),items=[];
      while(i<L.length&&(m=L[i].match(LI))&&m[1].length<=base+1&&/\d/.test(m[2])===ord){
        var pad=m[1].length+m[2].length+1,num=parseInt(m[2],10),first=m[3],sub=[];i++;
        /* deeper lines belong to this item: nested lists, tables, code or more text */
        while(i<L.length){
          var ind=L[i].match(/^\s*/)[0].length;
          if(!L[i].trim()){var j=i;while(j<L.length&&!L[j].trim())j++;
            if(j<L.length&&L[j].match(/^\s*/)[0].length>base+1){sub.push('');i=j;continue}break}
          if(ind>base+1){sub.push(L[i].slice(Math.min(ind,pad)));i++;continue}
          if(!starts(L,i)&&!sub.length){first+=' '+L[i].trim();i++;continue}
          break}
        while(sub.length&&sub[0].trim()&&!starts(sub,0))first+=' '+sub.shift().trim();
        var cb=first.match(/^\[( |x|X)\]\s*(.*)$/);
        items.push('<li'+(ord?' value="'+num+'"':'')+'>'+(cb?'<input type="checkbox" disabled'+(cb[1]!==' '?' checked':'')+'>'+inline(cb[2]):inline(first))+(sub.length?render(sub):'')+'</li>');
        var k=i;while(k<L.length&&!L[k].trim())k++;
        if(k>i&&k<L.length&&(m=L[k].match(LI))&&Math.abs(m[1].length-base)<2&&/\d/.test(m[2])===ord)i=k}
      out.push((ord?'<ol>':'<ul>')+items.join('')+(ord?'</ol>':'</ul>'));continue}
    var p=[L[i++].trim()];while(i<L.length&&L[i].trim()&&!starts(L,i))p.push(L[i++].trim());
    out.push('<p>'+inline(p.join('\n').replace(/\\\n/g,'<br>').replace(/\n/g,' '))+'</p>')}
  return out.join('')}

return function(src){
  var s=String(src||'').replace(/\r\n?/g,'\n').replace(/\t/g,'  ').trim(),w=s.match(/^(```+)(?:markdown|md)?[ \t]*\n([\s\S]*)\n\1$/i);
  if(w&&w[2].indexOf('\n'+w[1])<0&&/^#\s/m.test(w[2]))s=w[2]; /* the whole playbook pasted inside one code block */
  return '<div class="md">'+render(s.split('\n'))+'</div>'}
})();
