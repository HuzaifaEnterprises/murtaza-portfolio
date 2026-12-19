// Builds each workbook page from workbooks/<slug>/content.json. Run: node workbooks/build.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inl = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const IMG = '/workbooks/assets/img/';
const fill = (id, cls = 'grow') => `<div class="fill ${cls}" contenteditable="true" spellcheck="true" data-k="${id}" role="textbox" aria-label="Write here"></div>`;
const unitOf = (run) => { const m = /UNIT (\d+)/.exec(run || ''); return m ? m[1] : '1'; };
function lessonRun(run, first) {
  const parts = run.split('·').map((x) => x.trim());
  return `<header class="run${first ? ' first' : ''}"><span>${esc(parts[0])}</span><b>${esc(parts.slice(1).join(' · ').toLowerCase())}</b></header>`;
}
function page(c, p, seen) {
  const n = p.n, num = String(n).padStart(2, '0');
  const foot = `<footer><span>Tarot Times with Heidi · ${esc(c.course)}</span><b>${num}</b></footer>`;
  if (p.type === 'cover')
    return `<section class="sheet cover" id="p${n}" data-n="${n}" data-unit="1"><div class="card"><h1>${esc(p.title)}</h1><p class="sub">${esc(p.sub)}</p></div><img class="d d-flower" src="${IMG}flower.png" alt=""><img class="d d-tick" src="${IMG}tick.png" alt=""><img class="clogo" src="${IMG}logo.png" alt="Tarot Times with Heidi"></section>`;
  if (p.type === 'intentions')
    return `<section class="sheet intent" id="p${n}" data-n="${n}" data-unit="1"><div class="body"><div class="mini">${esc(c.course)}</div><h1 class="t">${esc(p.title)}</h1><i class="under"></i><p class="prompt">${esc(p.prompt)}</p>${fill('intentions')}</div>${foot}</section>`;
  if (p.type === 'unit') {
    const u = /UNIT (\d+)/i.exec(p.title)[1];
    return `<section class="sheet unit" id="p${n}" data-n="${n}" data-unit="${u}"><div class="card"><h1>${esc(p.title.toLowerCase())}</h1><p class="sub">${esc(p.sub)}</p></div><img class="d d-spiral" src="${IMG}spiral.png" alt=""><img class="d d-flower" src="${IMG}flower.png" alt=""><img class="clogo" src="${IMG}logo.png" alt="Tarot Times with Heidi"></section>`;
  }
  if (p.type === 'where')
    return `<section class="sheet" id="p${n}" data-n="${n}" data-unit="4"><div class="body"><h1 class="t">${esc(p.title)}</h1><i class="under"></i><p>${esc(p.prompt)}</p>${fill('next-step')}</div>${foot}</section>`;
  if (p.type === 'reflections')
    return `<section class="sheet refpage" id="p${n}" data-n="${n}" data-unit="4"><div class="body"><h1 class="t">${esc(p.title)}</h1><div class="date">date: <i></i></div><h2>epiphanies + realizations</h2><ol><li><span>1</span></li><li><span>2</span></li><li><span>3</span></li></ol>${p.prompts.map((q, i) => `<h2>${esc(q)}</h2>${fill('refl' + i, 'short')}`).join('')}</div>${foot}</section>`;
  if (p.type === 'ruled')
    return `<section class="sheet blank" id="p${n}" data-n="${n}" data-unit="4"><div class="body">${fill('notes' + n)}</div>${foot}</section>`;
  const u = unitOf(p.run);
  const first = !seen.has(p.run); seen.add(p.run);
  let h = '';
  const many = p.blocks.filter((b) => b.t === 'reflection').length >= 5;
  for (const b of p.blocks) {
    if (b.t === 'h1') h += `<h1 class="t">${esc(b.x.toLowerCase())}</h1><i class="under"></i>`;
    else if (b.t === 'h2') h += `<h2>${esc(b.x)}</h2>`;
    else if (b.t === 'hr') h += '<hr>';
    else if (b.t === 'p') h += `<p>${inl(b.x)}</p>`;
    else if (b.t === 'ul') h += '<ul>' + b.items.map((x) => `<li>${inl(x)}</li>`).join('') + '</ul>';
    else if (b.t === 'reflection') h += `<div class="refl"><span class="rl">${esc(b.label.toLowerCase())}</span><p>${inl(b.x)}</p>${fill('r' + n + b.label.replace(/\W/g, ''), many ? 'short tight' : 'short')}</div>`;
  }
  if (p.fill) h += fill('lesson' + n);
  return `<section class="sheet${p.blank ? ' blank' : ''}" id="p${n}" data-n="${n}" data-unit="${u}">${lessonRun(p.run, first)}<div class="body">${h}</div>${foot}</section>`;
}
function build(slug) {
  const c = JSON.parse(readFileSync(join(HERE, slug, 'content.json'), 'utf8'));
  const seen = new Set();
  const sheets = c.pages.map((p) => page(c, p, seen)).join('\n');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.title)} Workbook · Tarot Times with Heidi (draft preview)</title>
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="Draft preview of the ${esc(c.title)} workbook as a web workbook. Not the live course material.">
<link rel="stylesheet" href="/workbooks/assets/workbook.css">
</head>
<body data-slug="${slug}">
<div class="bar" role="toolbar" aria-label="Workbook controls">
  <div class="brand"><img src="${IMG}logo.png" alt="Tarot Times with Heidi"><span>${esc(c.title.toLowerCase())} workbook</span></div>
  <div class="seg" role="group" aria-label="View"><button id="vb" aria-pressed="true" title="Page by page, like a book">book</button><button id="vr" aria-pressed="false" title="One scrolling column (phone)">read</button></div>
  <button class="btn" id="bw" aria-pressed="false" title="Black and white for printing">b/w</button>
  <button class="btn pri" id="pdf" title="Opens the print box: choose Save as PDF">download pdf</button>
</div>
<main class="stage" id="stage">
<button class="nav l" id="prev" aria-label="Previous page">‹</button><button class="nav r" id="next" aria-label="Next page">›</button>
<div class="spread" id="spread">
${sheets}
</div>
<div class="hint" id="hint">← → keys, swipe or tap the edges to turn pages · <span id="status">1 / ${c.pages.length}</span></div>
</main>
<script src="/workbooks/assets/workbook.js"></script>
</body>
</html>
`;
  writeFileSync(join(HERE, slug, 'index.html'), html);
  console.log('built', slug, c.pages.length, 'pages');
}
for (const d of readdirSync(HERE)) if (existsSync(join(HERE, d, 'content.json'))) build(d);
