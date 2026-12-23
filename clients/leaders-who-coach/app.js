const KEY='lwc-demo-leads';
let memory=[];
function leads(){try{return JSON.parse(localStorage.getItem(KEY))||memory}catch(e){return memory}}
function addLead(l){const all=[l,...leads()].slice(0,20);memory=all;try{localStorage.setItem(KEY,JSON.stringify(all))}catch(e){}}
function clearLeads(){memory=[];try{localStorage.removeItem(KEY)}catch(e){}}
function el(tag,attrs,...kids){const n=document.createElement(tag);for(const k in attrs||{}){if(k==='class')n.className=attrs[k];else if(k.startsWith('on'))n.addEventListener(k.slice(2),attrs[k]);else n.setAttribute(k,attrs[k])}n.append(...kids);return n}
function mail(when,subject,body){return el('div',{class:'mail'},el('div',{class:'head'},el('strong',{},when),el('br'),'Subject: '+subject),el('div',{class:'body'},body))}
