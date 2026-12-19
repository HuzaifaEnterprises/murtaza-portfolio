// Builds each workbook page from workbooks/<slug>/content.json. Run: node workbooks/build.mjs
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = dirname(fileURLToPath(import.meta.url));
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inl = (s) => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?!\w)/g, '$1<em>$2</em>')
  .replace(/https?:\/\/[^\s<]+[^\s<.,;:)]/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
const IMG = '/workbooks/assets/img/';
const fill = (id, cls = 'grow') => `<div class="fill ${cls}" contenteditable="true" spellcheck="true" data-k="${id}" role="textbox" aria-label="Write here"></div>`;
const unitOf = (run) => { const m = /UNIT (\d+)/.exec(run || ''); return m ? m[1] : '1'; };
function lessonRun(run, first) {
  const parts = run.split('·').map((x) => x.trim());
  return `<header class="run${first ? ' first' : ''}"><span>${esc(parts[0])}</span><b>${esc(parts.slice(1).join(' · ').toLowerCase())}</b></header>`;
}
// one content block as HTML (shared by the builder and paginate.mjs)
export function blockHtml(b, n, many, i = 0) {
  if (b.t === 'h1') return `<h1 class="t">${esc(b.x.toLowerCase())}</h1><i class="under"></i>`;
  if (b.t === 'h2') return `<h2>${esc(b.x)}</h2>`;
  if (b.t === 'hr') return '<hr>';
  if (b.t === 'p') return `<p>${inl(b.x)}</p>`;
  if (b.t === 'ul') return '<ul>' + b.items.map((x) => `<li>${inl(x)}</li>`).join('') + '</ul>';
  if (b.t === 'ol') return `<ol class="num"${b.start > 1 ? ` start="${b.start}" style="counter-reset:n ${b.start - 1}"` : ''}>` + b.items.map((x) => `<li>${inl(x)}</li>`).join('') + '</ol>';
  if (b.t === 'table') {
    const cell = (x, r, k) => (x ? `<td>${inl(x)}</td>` : `<td class="cellfill" contenteditable="true" spellcheck="true" data-k="t${n}-${i}-${r}-${k}" role="textbox" aria-label="Write here"></td>`);
    return `<table class="grid cols${b.head.length}"><thead><tr>${b.head.map((x) => `<th>${inl(x)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((row, r) => `<tr>${row.map((x, k) => cell(x, r, k)).join('')}</tr>`).join('')}</tbody></table>`;
  }
  if (b.t === 'reflection') return `<div class="refl"><span class="rl">${esc(b.label.toLowerCase())}</span><p>${inl(b.x)}</p>${fill('r' + n + b.label.replace(/\W/g, ''), many ? 'short tight' : 'short')}</div>`;
  throw new Error('unknown block ' + b.t);
}
export function page(c, p, seen) {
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
  p.blocks.forEach((b, i) => { h += blockHtml(b, n, many, i); });
  if (p.fill) h += fill('lesson' + n);
  return `<section class="sheet${p.blank ? ' blank' : ''}" id="p${n}" data-n="${n}" data-unit="${u}">${lessonRun(p.run, first)}<div class="body">${h}</div>${foot}</section>`;
}
const ICON = {
  menu: '<path d="M4 7c5-1 11 1 16 0M4 12c6 1 10-1 16 0M4 17c5-1 11 1 16 0"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.2"/><path d="M15.2 15.4l5 4.8"/>',
  mark: '<path d="M7 3.5h10v17l-5-4-5 4z"/>',
  moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.6 7.6 0 1 0 9.5 9.5z"/>',
  down: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  up: '<path d="M6 14l6-6 6 6"/>',
  dn: '<path d="M6 10l6 6 6-6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  shrink: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
};
const ico = (k) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const low = (s) => esc(s.toLowerCase());
// contents (side index): built from the pages so every course gets one
function contents(c) {
  let h = '', unit = null;
  const a = (n, cls, label, extra = '') => `<a class="toc-a ${cls}" href="#p${n}" data-p="${n}"${extra}>${label}<i>${n}</i></a>`;
  const close = () => { if (unit) { h += '</ol></div>'; unit = null; } };
  let notes = false;
  for (const p of c.pages) {
    if (p.type === 'cover') h += a(p.n, 'front', '<span>cover</span>');
    else if (p.type === 'intentions') h += a(p.n, 'front', `<span>${low(p.title)}</span>`);
    else if (p.type === 'unit') {
      close();
      const [u, ...rest] = p.title.split(':');
      unit = /\d+/.exec(u)[0];
      h += `<div class="toc-unit" data-unit="${unit}">` + a(p.n, 'unit', `<b class="dot"></b><span><small>${low(u)}</small>${low(rest.join(':').trim())}</span>`) + '<ol>';
    } else if (p.type === 'lesson') {
      const t = (p.blocks || []).find((b) => b.t === 'h1');
      if (!t) continue;
      const num = (/LESSON (\d+)/.exec(p.run || '') || [, ''])[1];
      h += '<li>' + a(p.n, 'lesson', `<em>${num}</em><span>${low(t.x)}</span>`, ` data-u="${unit}"`) + '</li>';
    } else if (p.type === 'where' || p.type === 'reflections') { close(); h += a(p.n, 'end', `<span>${low(p.title)}</span>`); }
    else if (p.type === 'ruled' && !notes) { close(); notes = true; h += a(p.n, 'end', '<span>notes pages</span>'); }
  }
  close();
  return h;
}
function build(slug) {
  const c = JSON.parse(readFileSync(join(HERE, slug, 'content.json'), 'utf8'));
  const seen = new Set();
  const sheets = c.pages.map((p) => page(c, p, seen)).join('\n');
  const N = c.pages.length, title = low(c.title);
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.title)} Workbook · Tarot Times with Heidi (draft preview)</title>
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="Draft preview of the ${esc(c.title)} workbook as a web workbook. Not the live course material.">
<meta name="theme-color" content="#fbf9f6">
<link rel="stylesheet" href="/workbooks/assets/workbook.css">
</head>
<body data-slug="${slug}" data-pages="${N}"${c.justify ? ' class="just"' : ''}>
<a class="skip" href="#stage">skip to the workbook</a>
<header class="bar" role="banner">
  <button class="ico" id="tocbtn" aria-label="Contents" aria-expanded="false" aria-controls="toc" title="Contents (i)">${ico('menu')}</button>
  <a class="brand" href="#p1" data-p="1" title="Back to the cover"><img src="${IMG}logo.png" alt="Tarot Times with Heidi"><span>${title} workbook</span></a>
  <div class="crumb" id="crumb" aria-live="polite"></div>
  <div class="search" id="search" role="search">
    <label class="sr" for="q">Search the workbook</label>
    <button class="ico sopen" id="sopen" aria-label="Search" title="Search (/)">${ico('search')}</button>
    <div class="sbox">${ico('search')}<input id="q" type="search" placeholder="search the workbook…" autocomplete="off" spellcheck="false" aria-controls="results" aria-expanded="false"><span class="qcount" id="qcount" aria-live="polite"></span><button class="ico sm" id="qprev" aria-label="Previous match" title="Previous (shift + enter)">${ico('up')}</button><button class="ico sm" id="qnext" aria-label="Next match" title="Next (enter)">${ico('dn')}</button><kbd>/</kbd></div>
    <div class="results" id="results" role="listbox" aria-label="Search results" hidden></div>
  </div>
  <div class="tools">
    <button class="ico" id="mark" aria-pressed="false" aria-label="Bookmark this page" title="Bookmark this page (b)">${ico('mark')}</button>
    <div class="seg" role="group" aria-label="View"><button id="vb" aria-pressed="true" title="Page by page, like a book">book</button><button id="vr" aria-pressed="false" title="One scrolling column (phone)">read</button></div>
    <button class="btn" id="bw" aria-pressed="false" title="Black and white for printing">b/w</button>
    <button class="ico" id="fs" aria-pressed="false" aria-label="Full screen" title="Full screen (f)">${ico('full')}${ico('shrink')}</button>
    <button class="ico" id="cosy" aria-pressed="false" aria-label="Cosy evening mode" title="Cosy evening mode (d)">${ico('moon')}</button>
    <button class="btn pri" id="pdf" title="Opens the print box: choose Save as PDF">${ico('down')}<span>download pdf</span></button>
  </div>
  <div class="prog" aria-hidden="true"><i id="prog"></i></div>
</header>
<aside class="toc" id="toc" aria-label="Workbook contents">
  <div class="toc-head"><span>contents</span><button class="ico sm" id="tocx" aria-label="Close contents">${ico('x')}</button></div>
  <div class="toc-tools" aria-label="Reading options">
    <div class="seg" role="group" aria-label="View"><button data-view="pages" aria-pressed="true">pages</button><button data-view="scroll" aria-pressed="false">scroll</button></div>
    <div class="tsize" role="group" aria-label="Text size"><button class="ico sm" data-proxy="zout" aria-label="Smaller text">A<small>−</small></button><button class="ico sm" data-proxy="zin" aria-label="Bigger text">A<small>+</small></button></div>
    <button class="ico sm" data-proxy="mark" aria-label="Bookmark this page">${ico('mark')}</button>
    <button class="ico sm" data-proxy="cosy" aria-label="Cosy evening mode">${ico('moon')}</button>
    <button class="ico sm pri" data-proxy="pdf" aria-label="Download pdf">${ico('down')}</button>
  </div>
  <nav class="toc-scroll" id="tocnav">
${contents(c)}
    <div class="toc-marks"><span class="toc-h">${ico('mark')} bookmarks</span><ul id="marks"><li class="empty">tap the ribbon up top to keep a page here</li></ul></div>
  </nav>
</aside>
<div class="scrim" id="scrim" hidden></div>
<main class="stage" id="stage" tabindex="-1">
<button class="nav l" id="prev" aria-label="Previous page">${ico('left')}</button><button class="nav r" id="next" aria-label="Next page">${ico('right')}</button>
<div class="pane" id="pane"><div class="sizer" id="sizer"></div>
<div class="spread" id="spread">
${sheets}
</div>
<div class="colophon"><img src="${IMG}logo.png" alt="Tarot Times with Heidi"><p>${title} workbook · your answers stay with this workbook</p><button class="btn" id="totop">back to the top</button></div>
</div>
</main>
<div class="foot" role="contentinfo">
  <span class="fl">tarot times with heidi · <b>${title}</b></span>
  <div class="pager"><button class="ico sm" id="fprev" aria-label="Previous page">${ico('left')}</button><span id="status">1 / ${N}</span><button class="ico sm" id="fnext" aria-label="Next page">${ico('right')}</button><div class="zoom" role="group" aria-label="Zoom"><button class="ico sm" id="zout" aria-label="Zoom out" title="Zoom out (-)">${ico('minus')}</button><button class="zval" id="zval" title="Back to fit (0)">fit</button><button class="ico sm" id="zin" aria-label="Zoom in" title="Zoom in (+)">${ico('plus')}</button></div><label class="go">go to <input id="pg" type="number" min="1" max="${N}" inputmode="numeric" aria-label="Go to page"></label></div>
  <span class="fr"><button class="btn fsx" id="fsx" title="Leave full screen (esc)">${ico('shrink')}<span>exit</span></button><span class="saved" id="saved">answers save as you type</span><button class="ico sm" id="keys" aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)">?</button></span>
</div>
<div class="toast" id="toast" role="status" hidden></div>
<dialog class="help" id="printhelp" aria-label="Save the workbook as a PDF">
  <h2>save as pdf</h2>
  <p class="ph">In the print box that opens next:</p>
  <ol class="steps"><li>Destination: <b>Save as PDF</b></li><li>Paper size: <b>A4</b></li><li>Margins: <b>None</b></li><li>Tick <b>Background graphics</b></li></ol>
  <p class="ph">Anything you've written in the workbook is included.</p>
  <label class="ph nomore"><input type="checkbox" id="phskip"> don't show this again</label>
  <form method="dialog" class="row"><button class="btn" value="cancel">not now</button><button class="btn pri" id="phgo" value="go">open the print box</button></form>
</dialog>
<dialog class="help" id="help" aria-label="Keyboard shortcuts">
  <h2>shortcuts</h2>
  <dl><dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>turn pages</dd><dt><kbd>home</kbd> <kbd>end</kbd></dt><dd>cover / last page</dd><dt><kbd>/</kbd></dt><dd>search</dd><dt><kbd>enter</kbd></dt><dd>next match</dd><dt><kbd>i</kbd></dt><dd>contents</dd><dt><kbd>b</kbd></dt><dd>bookmark this page</dd><dt><kbd>g</kbd></dt><dd>go to a page</dd><dt><kbd>r</kbd></dt><dd>book / read view</dd><dt><kbd>+</kbd> <kbd>-</kbd> <kbd>0</kbd></dt><dd>zoom in / out / fit</dd><dt><kbd>f</kbd></dt><dd>full screen</dd><dt><kbd>d</kbd></dt><dd>cosy evening mode</dd><dt><kbd>esc</kbd></dt><dd>close</dd></dl>
  <form method="dialog"><button class="btn">close</button></form>
</dialog>
<script src="/workbooks/assets/workbook.js"></script>
<script src="/workbooks/assets/reader.js"></script>
</body>
</html>
`;
  writeFileSync(join(HERE, slug, 'index.html'), html);
  console.log('built', slug, c.pages.length, 'pages');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const only = process.argv[2];
  for (const d of readdirSync(HERE)) if ((!only || only === d) && existsSync(join(HERE, d, 'content.json'))) build(d);
}
