(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobile = window.matchMedia('(max-width: 767px)');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };

  // Stagger index for children of .stagger blocks (used by the CSS delay).
  $$('.stagger').forEach(function (el) {
    [].forEach.call(el.children, function (c, i) { c.style.setProperty('--i', i); });
  });

  // Count-up for the results strip: the markup already holds the final number, so nothing breaks without JS.
  var counters = $$('[data-count]');
  if (!reduce && 'IntersectionObserver' in window && counters.length) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        var el = e.target, end = parseFloat(el.getAttribute('data-count')), t0 = null, dur = 1100;
        el.textContent = '0';
        (function tick(t) {
          if (t0 === null) t0 = t;
          var p = Math.min((t - t0) / dur, 1), eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(end * eased);
          if (p < 1) requestAnimationFrame(tick); else el.textContent = end;
        })(performance.now());
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  // Intro video: one clear play button on top of the poster; the normal controls take over once it plays.
  var vid = $('.vid video'), play = $('.play');
  if (vid && play) {
    vid.controls = false; play.hidden = false;
    play.addEventListener('click', function () {
      play.hidden = true; vid.controls = true; vid.focus();
      var p = vid.play(); if (p && p.catch) p.catch(function () { play.hidden = false; });
    });
    vid.addEventListener('play', function () { play.hidden = true; vid.controls = true; });
  }

  // Systems console. Each node: [name, detail, kind]. Wires are [column, row, column, row]. All three are systems on this site.
  var FLOWS = [
    { title: 'Import Desk Pro, for a timber importer', num: '20+ hours', cap: 'a week back for the team', href: '/case-studies/import-desk-pro', link: 'Read the case study',
      text: 'Invoices, receipts, supplier payments and shipping documents live in one app. From it come the numbers the owners had never seen in one place: monthly profitability, cash conversion cycle and days to get paid.',
      cols: [[['Invoices', '', ''], ['Receipts', '', ''], ['Sawmill payments', '', ''], ['Shipping documents', '', '']],
        [['One app', 'The system of record', 'rule']],
        [['Monthly profitability', '', 'rule'], ['Cash conversion cycle', '', 'rule'], ['Days to get paid', '', 'rule'], ['Credit score', 'Who pays late', 'rule']],
        [['Owners decide', 'Who to chase first', 'person']]],
      wires: [[0, 0, 1, 0], [0, 1, 1, 0], [0, 2, 1, 0], [0, 3, 1, 0], [1, 0, 2, 0], [1, 0, 2, 1], [1, 0, 2, 2], [1, 0, 2, 3], [2, 0, 3, 0], [2, 1, 3, 0], [2, 2, 3, 0], [2, 3, 3, 0]],
      log: [['', 'New entries come in from four sources'], ['rule', 'Recorded once, customer balance updated'], ['rule', 'Working capital figures recalculated'], ['person', 'Late payer surfaced, the owner decides']] },
    { title: 'The Course Goblin, for Tarot Times With Heidi', num: '817 of 823', cap: 'videos rendered (dashboard, 17 Dec 2026)', href: '/course-video-system', link: 'See how it works',
      text: 'A 13-step production line. Claude reads each transcript and plans the edit. When something is unclear it stops and asks, so judgment calls come to me.',
      cols: [[['Raw footage', 'Downloaded', '']],
        [['Transcribe', 'Speech to text', 'rule']],
        [['Edit plan', 'Written by Claude', 'ai']],
        [['Questions', 'Only if unclear', 'person'], ['Render', 'Finished lesson', 'rule']],
        [['Drive', 'Archive', 'rule'], ['YouTube', 'Upload', 'rule'], ['Wix', 'Lesson page', 'rule']]],
      wires: [[0, 0, 1, 0], [1, 0, 2, 0], [2, 0, 3, 0], [2, 0, 3, 1], [3, 0, 3, 1], [3, 1, 4, 0], [3, 1, 4, 1], [3, 1, 4, 2]],
      log: [['', 'Lesson footage picked up'], ['rule', 'Transcript ready'], ['ai', 'Claude drafts the edit plan'], ['person', 'One cut is unclear: asks, then renders'], ['rule', 'Archived, uploaded and published']] },
    { title: 'Client onboarding, for Gnrich Studios', num: '1 form', cap: 'starts the whole process', href: '/case-studies/automated-client-onboarding', link: 'Read the case study',
      text: 'One Make flow takes a new client from first form to live dashboard. The contract fills itself in, but a person approves it before it reaches the client.',
      cols: [[['Client form', 'Details and amount', '']],
        [['Contract', 'Filled in from the form', 'rule']],
        [['Team approves', 'Alert in Discord', 'person']],
        [['E-signature', 'Sent to the client', 'rule']],
        [['Welcome email', 'Three next steps', 'rule'], ['Live dashboard', 'Signed and pending', 'rule']]],
      wires: [[0, 0, 1, 0], [1, 0, 2, 0], [2, 0, 3, 0], [3, 0, 4, 0], [3, 0, 4, 1]],
      log: [['', 'New client form received'], ['rule', 'Contract filled in from the form'], ['person', 'Team reviews and approves'], ['rule', 'Sent, then signed by the client'], ['rule', 'Welcome email out, dashboard updated']] }
  ];
  var con = $('#console');
  if (con) {
    var cols = $('.cols', con), wires = $('.wires', con), log = $('.log', con), tabs = $$('[data-flow]', con), cur = 0, timers = [], step = -1;
    var kind = function (k) { return k ? ' k-' + k : ''; };
    var node = function (c, r) { return cols.children[c].children[r]; };
    var draw = function () {
      var o = wires.getBoundingClientRect(), stacked = getComputedStyle(cols).flexDirection === 'column';
      wires.setAttribute('viewBox', '0 0 ' + o.width + ' ' + o.height);
      wires.innerHTML = FLOWS[cur].wires.map(function (w) {
        var a = node(w[0], w[1]).getBoundingClientRect(), b = node(w[2], w[3]).getBoundingClientRect(), x1, y1, x2, y2, m, d;
        var side = w[0] === w[2];   // same column: straight down, or across on a phone
        if (side ? !stacked : stacked) {
          x1 = a.left + a.width / 2 - o.left; y1 = a.bottom - o.top; x2 = b.left + b.width / 2 - o.left; y2 = b.top - o.top; m = (y1 + y2) / 2;
          d = 'M' + x1 + ' ' + y1 + 'C' + x1 + ' ' + m + ' ' + x2 + ' ' + m + ' ' + x2 + ' ' + y2;
        } else {
          x1 = a.right - o.left; y1 = a.top + a.height / 2 - o.top; x2 = b.left - o.left; y2 = b.top + b.height / 2 - o.top; m = (x1 + x2) / 2;
          d = 'M' + x1 + ' ' + y1 + 'C' + m + ' ' + y1 + ' ' + m + ' ' + y2 + ' ' + x2 + ' ' + y2;
        }
        return '<path d="' + d + '"/><path class="hot' + (Math.max(w[0], w[2]) <= step ? ' go' : '') + '" pathLength="1" data-to="' + w[2] + '" d="' + d + '"/>';
      }).join('');
    };
    var light = function (i) {
      step = i;
      $$('.nd.now', cols).forEach(function (n) { n.classList.remove('now'); });
      [].forEach.call(cols.children[i].children, function (n) { n.classList.add('on', 'now'); });
      var l = FLOWS[cur].log[i];
      log.insertAdjacentHTML('beforeend', '<li class="' + kind(l[0]).trim() + '">' + l[1] + '</li>');
    };
    var run = function () {
      timers.forEach(clearTimeout); timers = []; step = -1; log.innerHTML = '';
      $$('.nd', cols).forEach(function (n) { n.classList.remove('on', 'now'); });
      draw();
      var n = FLOWS[cur].cols.length;
      if (reduce) { for (var i = 0; i < n; i++) light(i); $$('.nd.now', cols).forEach(function (x) { x.classList.remove('now'); }); draw(); return; }
      for (var k = 0; k < n; k++) (function (k) {
        if (k) timers.push(setTimeout(function () { $$('[data-to="' + k + '"]', wires).forEach(function (p) { p.classList.add('go'); }); }, k * 1300 - 700));
        timers.push(setTimeout(function () { light(k); }, k * 1300));
      })(k);
    };
    var show = function (i) {
      cur = i; var f = FLOWS[i];
      tabs.forEach(function (t, x) { t.setAttribute('aria-pressed', String(x === i)); });
      cols.innerHTML = f.cols.map(function (c) { return '<div class="colm">' + c.map(function (n) { return '<div class="nd' + kind(n[2]) + '"><b>' + n[0] + '</b>' + (n[1] ? '<span>' + n[1] + '</span>' : '') + '</div>'; }).join('') + '</div>'; }).join('');
      $('.con-title', con).textContent = f.title; $('.con-text', con).textContent = f.text;
      $('.con-num strong', con).textContent = f.num; $('.con-num span', con).textContent = f.cap;
      var a = $('.con-link', con); a.href = f.href; a.textContent = f.link;
      step = -1; log.innerHTML = ''; draw();
    };
    show(0);
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { show(i); run(); }); });
    $('.replay', con).addEventListener('click', run);
    window.addEventListener('resize', draw);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    if (!reduce && 'IntersectionObserver' in window) {
      var sio = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { sio.disconnect(); if (step < 0) run(); } }, { threshold: 0.35 });
      sio.observe(con);
    } else run();
  }

  // Scroll-driven bits in one rAF: progress bar, nav shadow and hide, sticky dock.
  var bar = $('.progress'), nav = $('.nav'), dock = $('#dock');
  var heroBtns = $('.hero .btns'), finalCta = $('.cta'), menu = $('#nav-links');
  var ticking = false, lastY = window.scrollY || 0;
  function frame() {
    ticking = false;
    var y = window.scrollY || 0, vh = window.innerHeight;
    var max = Math.max(1, document.documentElement.scrollHeight - vh);
    if (bar) bar.style.setProperty('--p', Math.min(1, y / max).toFixed(4));
    if (nav) {
      nav.classList.toggle('is-scrolled', y > 8);
      var open = menu && menu.classList.contains('open');
      nav.classList.toggle('hide', mobile.matches && !open && y > 160 && y > lastY + 4);
      if (y < lastY - 4 || y < 160 || open) nav.classList.remove('hide');
    }
    lastY = y;
    markToc();
    if (dock) {
      var past = heroBtns ? heroBtns.getBoundingClientRect().bottom < 0 : y > 500;
      var ctaR = finalCta ? finalCta.getBoundingClientRect() : null;
      var ctaVisible = ctaR && ctaR.top < vh * 0.85 && ctaR.bottom > 0;
      dock.classList.toggle('show', past && !ctaVisible);
    }
  }
  // Section index: shows after the hero and marks the section in view.
  var toc = $('.toc'), tocLinks = $$('.toc a'), footer = $('.footer');
  function markToc() {
    if (!toc) return;
    var mid = window.innerHeight / 2, cur = null;
    tocLinks.forEach(function (a) { var s = $(a.getAttribute('href')); if (s && s.getBoundingClientRect().top < mid) cur = a; });
    tocLinks.forEach(function (a) { a.classList.toggle('on', a === cur); });
    toc.classList.toggle('show', !!cur && !(footer && footer.getBoundingClientRect().top < window.innerHeight * 0.7));
  }

  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  frame();

  // Calendly widget: desktop only, and only once the page is idle (the sticky dock does this job on phones).
  if (!mobile.matches) {
    var loadCal = function () {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://assets.calendly.com/assets/external/widget.css'; document.head.appendChild(l);
      var s = document.createElement('script'); s.src = 'https://assets.calendly.com/assets/external/widget.js'; s.async = true;
      s.onload = function () {
        if (window.Calendly) Calendly.initBadgeWidget({ url: 'https://calendly.com/murtazamustafaa02/automation-mapping', text: 'Schedule time with me', color: '#0069ff', textColor: '#ffffff', branding: true });
      };
      document.body.appendChild(s);
    };
    if ('requestIdleCallback' in window) requestIdleCallback(loadCal, { timeout: 4000 }); else setTimeout(loadCal, 2500);
  }
})();
