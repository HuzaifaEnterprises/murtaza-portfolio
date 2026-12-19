/* Reader tools for every TTWH web workbook: contents, search, bookmarks,
   resume, progress, cosy mode, shortcuts. Needs workbook.js (window.WB) first. */
(function () {
  var WB = window.WB; if (!WB) return;
  var $ = function (id) { return document.getElementById(id); };
  var body = document.body, N = WB.N, sheets = WB.sheets;
  var slug = body.dataset.slug || 'workbook';
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(slug + ':ui:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(slug + ':ui:' + k, JSON.stringify(v)); } catch (e) {} }
  };
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var wide = matchMedia('(min-width:1180px)');
  var UNIT = { 1: ['#8341ab', '#fff'], 2: ['#73c074', '#0e2523'], 3: ['#ffbf31', '#0e2523'], 4: ['#d5560f', '#fff'] };

  /* ---------- contents ---------- */
  var links = [].slice.call(document.querySelectorAll('#tocnav > .toc-a, #tocnav .toc-unit .toc-a'));
  var entries = links.map(function (a) { return { a: a, p: +a.dataset.p, unit: a.classList.contains('unit'), lesson: a.classList.contains('lesson') }; })
    .sort(function (x, y) { return x.p - y.p; });
  entries.forEach(function (e, i) { var nx = entries[i + 1]; e.last = nx ? nx.p - 1 : N; });
  function entryAt(n, kind) { var r = null; entries.forEach(function (e) { if (e.p <= n && (!kind || e[kind])) r = e; }); return r; }
  function titleOf(a) { var s = a.querySelector('span'); return s ? s.lastChild.textContent.trim() : ''; }

  function setToc(open, save) {
    body.classList.toggle('toc-open', open);
    $('tocbtn').setAttribute('aria-expanded', open);
    $('scrim').hidden = !(open && !wide.matches);
    if (save) store.set('toc', open);
    document.dispatchEvent(new Event('wb:layout'));
  }
  $('tocbtn').onclick = function () { setToc(!body.classList.contains('toc-open'), wide.matches); };
  $('tocx').onclick = $('scrim').onclick = function () { setToc(false, wide.matches); };
  setToc(wide.matches && store.get('toc', true), false);
  wide.addEventListener('change', function () { setToc(wide.matches && store.get('toc', true), false); });

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-p]');
    if (!a) return;
    e.preventDefault();
    WB.go(+a.dataset.p);
    if (!wide.matches && a.closest('.toc')) setToc(false, false);
  });

  /* ---------- current page: crumb, progress, contents, status ---------- */
  var seen = new Set(store.get('seen', []));
  var curPages = [1];
  function update(pages) {
    curPages = pages;
    var n = pages[pages.length - 1], first = pages.filter(function (p) { return !sheets[p - 1].classList.contains('blank'); })[0] || pages[0];
    var sh = sheets[first - 1], u = sh ? sh.dataset.unit : '1', col = UNIT[u] || UNIT[1];
    var prog = $('prog'); prog.style.width = (n / N * 100) + '%';
    body.style.setProperty('--pacc', body.classList.contains('bw') ? '#0e2523' : col[0]);
    var un = entryAt(first, 'unit'), le = entryAt(first, 'lesson'), any = entryAt(first);
    var crumb = $('crumb');
    if (un && le && le.p > un.p && first >= le.p && first <= le.last) {
      crumb.innerHTML = '';
      var b = document.createElement('b'); b.textContent = un.a.querySelector('small').firstChild.textContent + ' · lesson ' + le.a.querySelector('em').textContent;
      crumb.appendChild(b); crumb.appendChild(document.createTextNode(titleOf(le.a)));
    } else crumb.textContent = any ? titleOf(any.a) : '';
    crumb.style.setProperty('--cacc', col[0]); crumb.style.setProperty('--con', col[1]);
    links.forEach(function (a) { a.removeAttribute('aria-current'); });
    var hit = entryAt(first);
    if (hit) { hit.a.setAttribute('aria-current', 'true'); if (body.classList.contains('toc-open')) hit.a.scrollIntoView({ block: 'nearest' }); }
    pages.forEach(function (p) { seen.add(p); });
    store.set('seen', Array.from(seen)); store.set('last', pages[0]);
    markDone();
    $('mark').setAttribute('aria-pressed', marks.indexOf(pages[0]) > -1 || (pages[1] && marks.indexOf(pages[1]) > -1) ? 'true' : 'false');
    if (WB.isRead()) $('status').textContent = 'page ' + first + ' of ' + N;
    $('pg').placeholder = first;
  }
  function markDone() {
    entries.forEach(function (e) {
      if (!e.lesson) return;
      var all = true; for (var p = e.p; p <= e.last; p++) if (!seen.has(p)) { all = false; break; }
      e.a.classList.toggle('done', all);
    });
    document.querySelectorAll('.toc-unit').forEach(function (u) {
      var ls = u.querySelectorAll('.toc-a.lesson'), d = u.querySelectorAll('.toc-a.lesson.done').length;
      var sm = u.querySelector('.toc-a.unit small'), tag = sm.querySelector('.done-n');
      if (!tag) { tag = document.createElement('span'); tag.className = 'done-n'; sm.appendChild(tag); }
      tag.textContent = d ? '· ' + d + '/' + ls.length + ' read' : '';
    });
  }
  document.addEventListener('wb:show', function (e) { if (!e.detail.read) update(e.detail.pages); });

  // read mode: follow the scroll
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    if (!WB.isRead()) return;
    var best = null;
    sheets.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.height && r.top < innerHeight * .45 && r.bottom > 80) best = s; });
    if (best) { var n = +best.dataset.n; if (n !== curPages[0]) update([n]); }
  }, { rootMargin: '-15% 0px -50% 0px', threshold: [0, .25, .5, 1] }) : null;
  if (io) sheets.forEach(function (s) { io.observe(s); });
  document.addEventListener('wb:mode', function (e) {
    if (e.detail.read) { if (io) { /* recalculated on scroll */ } } else update(WB.pages());
  });
  var scrollT; addEventListener('scroll', function () {
    if (!WB.isRead()) return; clearTimeout(scrollT);
    scrollT = setTimeout(function () {
      var best = null; sheets.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.height && r.top < innerHeight * .4) best = s; });
      if (best && +best.dataset.n !== curPages[0]) update([+best.dataset.n]);
    }, 80);
  }, { passive: true });

  /* ---------- footer pager ---------- */
  $('fprev').onclick = function () { WB.step(-1); };
  $('fnext').onclick = function () { WB.step(1); };
  $('pg').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { var v = parseInt(this.value, 10); if (v) WB.go(v); this.value = ''; this.blur(); }
    if (e.key === 'Escape') { this.value = ''; this.blur(); }
  });
  $('totop').onclick = function () { WB.go(1); };

  /* ---------- answers: "saved" indicator (saving itself lives in workbook.js) ---------- */
  var savedT, saved = $('saved');
  document.addEventListener('input', function (e) {
    if (!e.target.classList || !e.target.classList.contains('fill')) return;
    saved.classList.add('busy'); saved.textContent = 'saving…';
    clearTimeout(savedT); savedT = setTimeout(function () { saved.classList.remove('busy'); saved.textContent = 'saved just now'; }, 700);
  });

  /* ---------- bookmarks ---------- */
  var marks = store.get('marks', []);
  sheets.forEach(function (s) { var r = document.createElement('span'); r.className = 'ribbon'; r.setAttribute('aria-hidden', 'true'); s.appendChild(r); });
  function labelFor(n) {
    var le = entryAt(n, 'lesson'), any = entryAt(n);
    var t = any ? titleOf(any.a) : 'page ' + n;
    if (le && any === le && n !== le.p) t = titleOf(le.a);
    return t;
  }
  function drawMarks() {
    var ul = $('marks'); ul.innerHTML = '';
    sheets.forEach(function (s) { s.classList.toggle('marked', marks.indexOf(+s.dataset.n) > -1); });
    if (!marks.length) { ul.innerHTML = '<li class="empty">tap the ribbon up top to keep a page here</li>'; return; }
    marks.slice().sort(function (a, b) { return a - b; }).forEach(function (n) {
      var li = document.createElement('li'), a = document.createElement('a'), x = document.createElement('button');
      a.className = 'toc-a'; a.href = '#p' + n; a.dataset.p = n;
      var sp = document.createElement('span'); sp.textContent = labelFor(n); a.appendChild(sp);
      var i = document.createElement('i'); i.textContent = n; a.appendChild(i);
      x.className = 'x'; x.type = 'button'; x.setAttribute('aria-label', 'Remove bookmark, page ' + n); x.textContent = '×';
      x.onclick = function () { toggleMark(n); };
      li.appendChild(a); li.appendChild(x); ul.appendChild(li);
    });
  }
  function toggleMark(n) {
    var i = marks.indexOf(n);
    if (i > -1) marks.splice(i, 1); else marks.push(n);
    store.set('marks', marks); drawMarks(); update(curPages);
    toast(i > -1 ? 'bookmark removed' : 'page ' + n + ' bookmarked · find it under contents', null, 2600);
  }
  $('mark').onclick = function () {
    var p = curPages, on = p.filter(function (n) { return marks.indexOf(n) > -1; });
    toggleMark(on.length ? on[0] : (p[1] && p[0] === 2 ? 2 : p[0]));
  };
  drawMarks();

  /* ---------- cosy mode ---------- */
  function setCosy(on) {
    body.classList.toggle('cosy', on); $('cosy').setAttribute('aria-pressed', on); store.set('cosy', on);
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = on ? '#10302d' : '#fbf9f6';
  }
  $('cosy').onclick = function () { setCosy(!body.classList.contains('cosy')); };
  setCosy(store.get('cosy', false));
  $('bw').addEventListener('click', function () { update(curPages); });

  /* ---------- toast ---------- */
  var toastT;
  function toast(msg, actions, ms) {
    var t = $('toast'); t.innerHTML = '';
    var s = document.createElement('span'); s.textContent = msg; t.appendChild(s);
    (actions || []).forEach(function (a) {
      var b = document.createElement('button'); b.className = 'btn' + (a.pri ? ' pri' : ''); b.type = 'button'; b.textContent = a.label;
      b.onclick = function () { t.hidden = true; a.run(); }; t.appendChild(b);
    });
    var x = document.createElement('button'); x.className = 'x'; x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.textContent = '×';
    x.onclick = function () { t.hidden = true; }; t.appendChild(x);
    t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, ms || 9000);
  }

  /* ---------- search ---------- */
  var sbox = $('search'), q = $('q'), results = $('results'), qcount = $('qcount');
  var index = null, hits = [], at = -1, HL = window.CSS && CSS.highlights && window.Highlight;
  var norm = function (s) { return s.toLowerCase().replace(/[\u2018\u2019\u02bc]/g, "'").replace(/[\u201c\u201d]/g, '"'); };
  function buildIndex() {
    index = sheets.map(function (s) {
      var w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT, { acceptNode: function (t) {
        var p = t.parentElement; if (!p || p.closest('.fill,.cellfill,.ribbon,footer,script')) return NodeFilter.FILTER_REJECT;
        return t.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
      var nodes = [], text = '', t;
      while ((t = w.nextNode())) { if (text) text += ' '; nodes.push({ node: t, at: text.length }); text += t.nodeValue; }
      return { n: +s.dataset.n, nodes: nodes, raw: text, low: norm(text) };
    });
  }
  function rangeFor(rec, start, end) {
    var r = document.createRange(), sN = null, eN = null;
    for (var i = 0; i < rec.nodes.length; i++) {
      var o = rec.nodes[i], len = o.node.nodeValue.length;
      if (!sN && start < o.at + len) sN = [o.node, Math.max(0, start - o.at)];
      if (end <= o.at + len) { eN = [o.node, Math.max(0, end - o.at)]; break; }
    }
    if (!sN || !eN) return null;
    try { r.setStart(sN[0], sN[1]); r.setEnd(eN[0], Math.min(eN[1], eN[0].nodeValue.length)); } catch (e) { return null; }
    return r;
  }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function run(term) {
    term = norm(term.trim()); hits = []; at = -1;
    if (term.length < 2) { paint(); results.hidden = true; q.setAttribute('aria-expanded', 'false'); qcount.textContent = ''; sbox.classList.remove('has'); return; }
    if (!index) buildIndex();
    index.forEach(function (rec) {
      var i = rec.low.indexOf(term);
      while (i > -1) { hits.push({ rec: rec, s: i, e: i + term.length }); i = rec.low.indexOf(term, i + term.length); }
    });
    sbox.classList.add('has');
    qcount.textContent = hits.length ? hits.length + (hits.length === 1 ? ' match' : ' matches') : 'no matches';
    var pagesHit = new Set(hits.map(function (h) { return h.rec.n; })).size;
    var html = hits.length ? '<div class="rh">' + hits.length + ' found on ' + pagesHit + (pagesHit === 1 ? ' page' : ' pages') + ' · enter for next</div>' : '<div class="none">nothing found for “' + esc(term) + '”</div>';
    hits.slice(0, 250).forEach(function (h, k) {
      var raw = h.rec.raw, a = Math.max(0, h.s - 48), b = Math.min(raw.length, h.e + 70);
      var sn = (a ? '…' : '') + esc(raw.slice(a, h.s)) + '<mark>' + esc(raw.slice(h.s, h.e)) + '</mark>' + esc(raw.slice(h.e, b)) + (b < raw.length ? '…' : '');
      var u = sheets[h.rec.n - 1].dataset.unit, le = entryAt(h.rec.n, 'lesson'), any = entryAt(h.rec.n);
      var where = any && any.lesson ? 'unit ' + u + ' · lesson ' + le.a.querySelector('em').textContent : (any ? titleOf(any.a) : '');
      html += '<button type="button" role="option" data-k="' + k + '"><small><i style="--u:' + (UNIT[u] || UNIT[1])[0] + '"></i>page ' + h.rec.n + ' · ' + esc(where) + '</small>' + sn + '</button>';
    });
    if (hits.length > 250) html += '<div class="rh">showing the first 250 · keep typing to narrow it down</div>';
    results.innerHTML = html; results.hidden = false; q.setAttribute('aria-expanded', 'true');
    paint();
  }
  function paint() {
    if (!HL) return;
    CSS.highlights.delete('wb-hit'); CSS.highlights.delete('wb-hit-now');
    if (!hits.length) return;
    var all = new Highlight(), now = new Highlight();
    hits.forEach(function (h, k) { var r = h.r || (h.r = rangeFor(h.rec, h.s, h.e)); if (r) (k === at ? now : all).add(r); });
    CSS.highlights.set('wb-hit', all); CSS.highlights.set('wb-hit-now', now);
  }
  function go(k, keepOpen) {
    if (!hits.length) return;
    at = (k + hits.length) % hits.length;
    var h = hits[at];
    qcount.textContent = (at + 1) + ' of ' + hits.length;
    [].forEach.call(results.querySelectorAll('[aria-selected]'), function (b) { b.removeAttribute('aria-selected'); });
    var btn = results.querySelector('[data-k="' + at + '"]'); if (btn) { btn.setAttribute('aria-selected', 'true'); btn.scrollIntoView({ block: 'nearest' }); }
    var wasOn = WB.pages().indexOf(h.rec.n) > -1;
    WB.go(h.rec.n);
    paint();
    if (!keepOpen) results.hidden = true;
    setTimeout(function () {
      var s = sheets[h.rec.n - 1];
      if (WB.isRead() || WB.isPaged()) { var r = h.r || rangeFor(h.rec, h.s, h.e); if (r) { var b = r.getBoundingClientRect(); if (b.top < 90 || b.bottom > innerHeight - 90) window.scrollBy({ top: b.top - innerHeight / 3, behavior: still.matches ? 'auto' : 'smooth' }); } }
      else if (!wasOn) { s.classList.remove('flash'); void s.offsetWidth; s.classList.add('flash'); setTimeout(function () { s.classList.remove('flash'); }, 1200); }
    }, WB.isRead() ? 350 : 420);
  }
  var typeT;
  q.addEventListener('input', function () { clearTimeout(typeT); var v = q.value; typeT = setTimeout(function () { run(v); }, 140); });
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); clearTimeout(typeT); if (!hits.length || norm(q.value.trim()) !== (hits[0] && hits[0].rec.low.slice(hits[0].s, hits[0].e))) run(q.value); go(e.shiftKey ? at - 1 : at + 1, false); }
    else if (e.key === 'ArrowDown' && !results.hidden) { e.preventDefault(); go(at + 1, true); }
    else if (e.key === 'ArrowUp' && !results.hidden) { e.preventDefault(); go(at - 1, true); }
    else if (e.key === 'Escape') { e.preventDefault(); closeSearch(true); }
  });
  q.addEventListener('focus', function () { if (hits.length) { results.hidden = false; q.setAttribute('aria-expanded', 'true'); } });
  results.addEventListener('click', function (e) { var b = e.target.closest('button[data-k]'); if (b) go(+b.dataset.k, false); });
  $('qnext').onclick = function () { go(at + 1, false); };
  $('qprev').onclick = function () { go(at - 1, false); };
  $('sopen').onclick = function () { sbox.classList.add('open'); q.focus(); };
  function closeSearch(clear) {
    results.hidden = true; q.setAttribute('aria-expanded', 'false'); sbox.classList.remove('open');
    if (clear) { q.value = ''; run(''); }
    q.blur();
  }
  document.addEventListener('pointerdown', function (e) { if (!sbox.contains(e.target)) { results.hidden = true; q.setAttribute('aria-expanded', 'false'); if (!q.value) sbox.classList.remove('open'); } });
  addEventListener('beforeprint', function () { if (HL) CSS.highlights.clear(); });
  addEventListener('afterprint', paint);

  /* ---------- shortcuts ---------- */
  var help = $('help');
  $('keys').onclick = function () { help.showModal ? help.showModal() : help.setAttribute('open', ''); };
  document.addEventListener('keydown', function (e) {
    var typing = e.target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'f') && !e.shiftKey) {
      if (e.key === 'f' && typing) return;
      e.preventDefault(); sbox.classList.add('open'); q.focus(); q.select(); return;
    }
    if (typing || e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key;
    if (k === '/') { e.preventDefault(); sbox.classList.add('open'); q.focus(); q.select(); }
    else if (k === 'Escape') { if (!results.hidden || q.value) closeSearch(true); else if (body.classList.contains('fs')) exitFs(); else if (body.classList.contains('toc-open') && !wide.matches) setToc(false, false); }
    else if (k === 'i' || k === 'c') $('tocbtn').click();
    else if (k === 'b') $('mark').click();
    else if (k === 'g') { e.preventDefault(); $('pg').focus(); }
    else if (k === 'd') $('cosy').click();
    else if (k === '+' || k === '=') stepZoom(1);
    else if (k === '-' || k === '_') stepZoom(-1);
    else if (k === '0') setZ(1);
    else if (k === 'f') $('fs').click();
    else if (k === 'r') WB.setMode(!WB.isRead());
    else if (k === '?') $('keys').click();
    else if (k === 'Home' && !WB.isRead()) { e.preventDefault(); WB.go(1); }
    else if (k === 'End' && !WB.isRead()) { e.preventDefault(); WB.go(N); }
    else if (k === ' ' && !WB.isRead() && e.target === body) { e.preventDefault(); WB.step(e.shiftKey ? -1 : 1); }
  });


  /* ---------- zoom (book: page scale with panning; read: text size) ---------- */
  var STEPS = [.5, .67, .8, .9, 1, 1.15, 1.3, 1.5, 1.75, 2, 2.5, 3];
  var zBook = store.get('zbook', 1), zRead = store.get('zread', 1);
  function zNow() { return WB.isRead() || WB.isPaged() ? zRead : zBook; }
  function applyZoom() {
    if (WB.isRead() || WB.isPaged()) { body.style.setProperty('--rz', zRead); }
    else WB.setZoom(zBook);
    var z = zNow();
    $('zval').textContent = z === 1 ? (WB.isRead() || WB.isPaged() ? '100%' : 'fit') : Math.round(z * 100) + '%';
    $('zout').disabled = z <= STEPS[0]; $('zin').disabled = z >= STEPS[STEPS.length - 1];
  }
  function stepZoom(d) {
    var z = zNow(), i = 0;
    while (i < STEPS.length - 1 && STEPS[i] < z - 0.001) i++;
    if (d > 0) i = STEPS[i] > z + 0.001 ? i : i + 1; else i = i - 1;
    setZ(STEPS[Math.max(0, Math.min(STEPS.length - 1, i))]);
  }
  function setZ(z) {
    if (WB.isRead() || WB.isPaged()) { zRead = z; store.set('zread', z); } else { zBook = z; store.set('zbook', z); }
    applyZoom();
  }
  $('zin').onclick = function () { stepZoom(1); };
  $('zout').onclick = function () { stepZoom(-1); };
  $('zval').onclick = function () { setZ(1); };
  document.addEventListener('wb:mode', applyZoom);
  // ctrl/cmd + wheel or trackpad pinch over the book zooms the book, not the whole site
  $('stage').addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      var z = zNow() * (e.deltaY < 0 ? 1.08 : 1 / 1.08);
      setZ(Math.round(Math.max(.5, Math.min(3, z)) * 100) / 100);
      return;
    }
    // full screen book view, not zoomed: the wheel turns pages
    if (body.classList.contains('fs') && !WB.isRead() && !WB.zoomed() && Math.abs(e.deltaY) > 18) {
      e.preventDefault();
      var now = Date.now(); if (now - (stepZoom.t || 0) < 520) return; stepZoom.t = now;
      WB.step(e.deltaY > 0 ? 1 : -1);
    }
  }, { passive: false });
  // drag to move around a zoomed page
  var pane = $('pane'), drag = null;
  pane.addEventListener('pointerdown', function (e) {
    if (!WB.zoomed() || e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('[contenteditable],a,button,input')) return;
    drag = { x: e.clientX, y: e.clientY, l: pane.scrollLeft, t: pane.scrollTop }; pane.classList.add('drag');
  });
  addEventListener('pointermove', function (e) { if (!drag) return; pane.scrollLeft = drag.l - (e.clientX - drag.x); pane.scrollTop = drag.t - (e.clientY - drag.y); });
  addEventListener('pointerup', function () { drag = null; pane.classList.remove('drag'); });

  /* ---------- full screen ---------- */
  var root = document.documentElement, fsWasRead = null, idleT;
  var canFs = !!(root.requestFullscreen || root.webkitRequestFullscreen);
  function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement; }
  function setFs(on) {
    if (on === body.classList.contains('fs')) return;
    body.classList.toggle('fs', on);
    $('fs').setAttribute('aria-pressed', on); $('fs').setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen');
    if (on) {
      // laptops get the book view; phones keep the scrolling column
      fsWasRead = WB.isRead();
      if (fsWasRead && innerWidth > 820) WB.setMode(false);
      if (!wide.matches) setToc(false, false);
      wake();
    } else {
      if (fsWasRead && !WB.isRead()) WB.setMode(true);
      fsWasRead = null; body.classList.remove('idle'); clearTimeout(idleT);
    }
    applyZoom();
    document.dispatchEvent(new Event('wb:layout'));
  }
  function enterFs() {
    if (canFs && !fsEl()) {
      var r = (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
      if (r && r.catch) r.catch(function () { setFs(true); });
    }
    setFs(true);
  }
  function exitFs() {
    if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    setFs(false);
  }
  $('fs').onclick = function () { body.classList.contains('fs') ? exitFs() : enterFs(); };
  $('fsx').onclick = exitFs;
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (!fsEl() && body.classList.contains('fs')) setFs(false); });
  });
  // controls fade away while reading in full screen, and come back on any movement
  function wake() {
    body.classList.remove('idle'); clearTimeout(idleT);
    if (body.classList.contains('fs')) idleT = setTimeout(function () {
      if (!document.querySelector('.foot:hover')) body.classList.add('idle');
    }, 2600);
  }
  ['pointermove', 'pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { addEventListener(ev, function () { if (body.classList.contains('fs')) wake(); }, { passive: true }); });

  applyZoom();


  /* ---------- phone: reading options in the menu drawer ---------- */
  [].forEach.call(document.querySelectorAll('[data-proxy]'), function (b) {
    b.addEventListener('click', function () { var t = $(b.dataset.proxy); if (t) t.click(); syncTools(); });
  });
  [].forEach.call(document.querySelectorAll('[data-view]'), function (b) {
    b.addEventListener('click', function () { WB.setView(b.dataset.view); if (!wide.matches) setToc(false, false); });
  });
  function syncTools() {
    [].forEach.call(document.querySelectorAll('[data-proxy="mark"],[data-proxy="cosy"]'), function (b) { b.setAttribute('aria-pressed', $(b.dataset.proxy).getAttribute('aria-pressed')); });
  }
  document.addEventListener('wb:show', syncTools);
  $('status').addEventListener('click', function () { if (matchMedia('(max-width:760px)').matches) setToc(true, false); });
  if (WB.isPaged() && !store.get('swiped', false)) setTimeout(function () { if (!$('toast').hidden) return; toast('swipe left or right to turn the page', null, 4500); store.set('swiped', true); }, 1200);


  /* ---------- download pdf: a short how-to first, then the print box ---------- */
  var ph = $('printhelp');
  function doPrint() { sheets.forEach(function (s) { s.classList.add('on'); }); setTimeout(function () { window.print(); }, 60); }
  if (ph) {
    $('pdf').onclick = function () {
      if (store.get('phskip', false) || !ph.showModal) return doPrint();
      ph.showModal();
    };
    ph.addEventListener('close', function () {
      if ($('phskip').checked) store.set('phskip', true);
      if (ph.returnValue === 'go') doPrint();
    });
  }

  /* ---------- start: first paint + welcome back ---------- */
  update(WB.isRead() ? [1] : WB.pages());
  var last = store.get('last', 1), hash = parseInt((location.hash || '').replace(/\D/g, ''), 10);
  if (hash && WB.isRead()) setTimeout(function () { WB.go(hash); }, 60);
  else if (!hash && last > 2 && last <= N) {
    toast('welcome back · you were on page ' + last, [{ label: 'jump back in', pri: true, run: function () { WB.go(last); } }]);
  }
  if (!store.get('tipped', false) && matchMedia('(hover:hover)').matches) {
    setTimeout(function () { if ($('toast').hidden) { toast('tip: press / to search, i for contents, ? for all shortcuts', null, 6000); store.set('tipped', true); } }, 2500);
  }
})();
