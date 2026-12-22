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

  // Before and after: sorts itself once when it comes into view, then the two buttons control it.
  var stage = $('.stage'), flips = $$('[data-flip]'), touched = false;
  function flip(on) {
    stage.classList.toggle('on', on);
    flips.forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-flip') === '1') === on)); });
  }
  if (stage) {
    flips.forEach(function (b) { b.addEventListener('click', function () { touched = true; flip(b.getAttribute('data-flip') === '1'); }); });
    if (!reduce && 'IntersectionObserver' in window) {
      var sio = new IntersectionObserver(function (e) {
        if (!e[0].isIntersecting) return;
        sio.disconnect();
        setTimeout(function () { if (!touched) flip(true); }, 1400);
      }, { threshold: 0.6 });
      sio.observe(stage);
    }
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
