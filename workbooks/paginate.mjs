// Lays out a workbook from workbooks/<slug>/source.json (units > lessons > blocks)
// into workbooks/<slug>/content.json (one entry per printed page), following
// Heidi's workbook rules: cover + intentions at the front, each unit title page on
// an odd page, every lesson ends with ruled lines on an even page, the standard
// ending (where to go from here, reflections, lined pages) finishing on an even page.
// It measures real pages in Chromium with the shared stylesheet.
// Run (repo root served on :8765): node workbooks/paginate.mjs <slug>
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { page as renderPage } from './build.mjs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const HERE = dirname(fileURLToPath(import.meta.url));
const slug = process.argv[2];
const ORIGIN = process.env.WB_ORIGIN || 'http://localhost:8765';
const SLACK = 18; // px kept free at the bottom of each page (font differences between devices)
const MIN_LINES = 99; // at least three writing lines at the end of each lesson
const src = JSON.parse(readFileSync(join(HERE, slug, 'source.json'), 'utf8'));
const c = { slug, title: src.title, course: src.course, justify: src.justify };

try { await fetch(ORIGIN + '/workbooks/assets/workbook.css'); } catch { throw new Error('Serve the repo root first: python3 -m http.server 8765'); }
const browser = await chromium.launch();
const pg = await browser.newPage({ viewport: { width: 900, height: 1200 } });
const shell = `<!DOCTYPE html><html><head><link rel="stylesheet" href="/workbooks/assets/workbook.css"></head><body${c.justify ? ' class="just"' : ''}><div id="box"></div></body></html>`;
// only the local server is reached: outside font hosts are skipped, so pages are measured with the wider fallback font
await pg.route('**/*', (r) => { const u = r.request().url(); if (u.endsWith('/__measure')) return r.fulfill({ contentType: 'text/html', body: shell }); return u.startsWith(ORIGIN) ? r.continue() : r.abort(); });
await pg.goto(`${ORIGIN}/__measure`);
await pg.evaluate(() => document.fonts.ready);

// free space (px) under the last block of a lesson page, negative when it overflows
async function room(run, blocks) {
  const html = renderPage(c, { n: 9, type: 'lesson', run, blocks }, new Set());
  return pg.evaluate((h) => {
    const box = document.getElementById('box');
    box.innerHTML = h;
    const s = box.firstElementChild; s.classList.add('on');
    const body = s.querySelector('.body');
    const kids = [...body.children];
    if (!kids.length) return body.getBoundingClientRect().height;
    const last = kids[kids.length - 1];
    const mb = parseFloat(getComputedStyle(last).marginBottom) || 0;
    return body.getBoundingClientRect().bottom - (last.getBoundingClientRect().bottom + mb);
  }, html);
}
const fits = async (run, blocks) => (await room(run, blocks)) >= SLACK;
const keepNext = (b, nx) => nx && (b.t === 'hr' || b.t === 'h2' || b.t === 'h1' || (b.t === 'p' && (/:$/.test(b.x) || nx.t === 'reflection' || nx.t === 'table' || nx.t === 'ol' || nx.t === 'ul') && !b.video) || (b.t === 'reflection' && nx.t === 'p' && /^\*Take time/.test(nx.x)));
const splittable = (b) => (b.t === 'ul' || b.t === 'ol') ? b.items.length > 1 : b.t === 'table' ? b.rows.length > 1 : false;
function cut(b, k) { // first k items / rows, and the rest
  if (b.t === 'table') return [{ ...b, rows: b.rows.slice(0, k) }, { ...b, rows: b.rows.slice(k) }];
  const start = b.start || 1;
  return [{ ...b, items: b.items.slice(0, k) }, { ...b, items: b.items.slice(k), ...(b.t === 'ol' ? { start: start + k } : {}) }];
}

async function layLesson(run, blocks) {
  const q = blocks.slice(), pages = [];
  let cur = [];
  while (q.length) {
    if (!cur.length && q[0].t === 'hr') { q.shift(); continue; }
    const group = [q[0]];
    while (group.length < q.length && keepNext(group[group.length - 1], q[group.length])) group.push(q[group.length]);
    if (await fits(run, cur.concat(group))) { cur.push(...group); q.splice(0, group.length); continue; }
    const tail = group[group.length - 1];
    if (splittable(tail)) {
      const n = tail.t === 'table' ? tail.rows.length : tail.items.length;
      let done = false;
      for (let k = n - 1; k >= (cur.length ? 2 : 1); k--) {
        const [a, rest] = cut(tail, k);
        if (await fits(run, cur.concat(group.slice(0, -1), [a]))) {
          cur.push(...group.slice(0, -1), a); q.splice(0, group.length, rest); done = true; break;
        }
      }
      if (done) { pages.push(cur); cur = []; continue; }
    }
    if (cur.length) { pages.push(cur); cur = []; continue; }
    if (group.length > 1) { cur.push(group[0]); q.shift(); continue; } // cannot keep together: let the first one lead
    throw new Error('block does not fit on an empty page: ' + JSON.stringify(group[0]).slice(0, 120));
  }
  if (cur.length) pages.push(cur);
  const endRoom = await room(run, pages[pages.length - 1]);
  return { pages, endRoom };
}

const out = [];
const push = (p) => { p.n = out.length + 1; out.push(p); return p; };
push({ type: 'cover', title: src.title.toLowerCase(), sub: 'workbook' });
push({ type: 'intentions', title: 'intentions', prompt: src.intentions || 'My intentions for this course:' });
let ui = 0;
for (const u of src.units) {
  ui++;
  if (out.length % 2 === 1) throw new Error('unit page would land on an even page');
  push({ type: 'unit', title: `UNIT ${ui}: ${u.title.toUpperCase()}`, sub: src.title.toLowerCase() });
  let li = 0;
  for (const l of u.lessons) {
    li++;
    const run = `${src.course} · UNIT ${ui} · LESSON ${String(li).padStart(2, '0')}`;
    const { pages, endRoom } = await layLesson(run, l.blocks);
    pages.forEach((b, i) => push({ type: 'lesson', run, blocks: b, ...(i === pages.length - 1 ? { fill: true } : {}) }));
    if (endRoom < MIN_LINES) push({ type: 'lesson', run, blocks: [], fill: true, blank: true });
    if (out.length % 2 === 1) push({ type: 'lesson', run, blocks: [], fill: true, blank: true });
    console.log(run, 'pages', pages.length, 'ends on', out.length, 'room', Math.round(endRoom));
  }
}
push({ type: 'where', title: 'where to go from here', prompt: src.where || 'Free write: My next step might be...' });
push({ type: 'reflections', title: 'reflections', prompts: src.reflections || ['What is something new you’ve learned about yourself?', 'What were some of the challenges you faced?', 'What practices will you bring forward with you?'] });
push({ type: 'ruled', run: src.course, blank: true });
push({ type: 'ruled', run: src.course, blank: true });
if (out.length % 2 === 1) push({ type: 'ruled', run: src.course, blank: true });
await browser.close();
writeFileSync(join(HERE, slug, 'content.json'), JSON.stringify({ slug, title: c.title, course: c.course, ...(c.justify ? { justify: true } : {}), pages: out }, null, 1));
console.log('laid out', slug, out.length, 'pages');
