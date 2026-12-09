/* Sample wig-care tracker. Sample data only, kept in page memory, nothing stored or sent. */
(function () {
  var steps = [
    { name: 'dropped off', time: 'Wed 10:40 am', say: 'Your wig is here safe. Caitie will start soon.' },
    { name: 'being washed', time: 'Wed 11:15 am', say: 'Gentle wash and conditioner, cool water.' },
    { name: 'drying', time: 'Wed 1:30 pm', say: 'Air drying on a stand. No heat.' },
    { name: 'ready for pickup', time: 'Thu 10:00 am', say: 'All done and styled. Pick up any time before 7 pm.' }
  ];
  var tips = [
    'Let your wig air dry on a stand. Heat is the quickest way to dull the fibre.',
    'Brush from the ends up, a little at a time, with a wide tooth comb.',
    'Cool water and a little conditioner mid length to ends keeps it soft.',
    'Keep it on a stand or in a breathable bag so the style holds.'
  ];
  var replies = {
    'is it ready yet?': 'Not quite. It is drying now and should be ready tomorrow morning.',
    'can I add a repair?': 'Yes. A small repair adds about 20 minutes. Caitie will confirm when you collect.',
    'what hours are you open?': 'Wed to Fri 10 to 7, and Sat 9 to 5.'
  };
  var routine = ['Brush from the ends up', 'Rinse in cool water', 'Condition mid length to ends', 'Air dry on a stand'];
  var visits = [
    { d: 'Wed 9th', t: 'Wig care', n: 'Wash, condition and style' },
    { d: 'Fri 14th', t: 'Restyle', n: 'A short restyle (upcoming)' },
    { d: 'Oct 21st', t: 'Restorative treatment', n: 'Softening treatment' },
    { d: 'Aug 5th', t: 'Fitting', n: 'First fitting and consultation' }
  ];

  var icons = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    track: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 6H14a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h5.5"/>',
    care: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    visits: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    book: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'
  };
  function icon(k) { return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[k] + '</svg>'; }

  /* wig illustration that reacts to the step */
  function wig(step) {
    var fx = '';
    if (step === 1) fx = '<g class="fx drops"><circle cx="40" cy="8" r="2.6"/><circle cx="62" cy="4" r="2.2"/><circle cx="82" cy="9" r="2.8"/><circle cx="102" cy="5" r="2.2"/></g>';
    if (step === 2) fx = '<g class="fx air" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 40c8-6 8 6 16 0"/><path d="M112 54c8-6 8 6 16 0"/><path d="M14 76c8-6 8 6 16 0"/></g>';
    if (step === 3) fx = '<g class="fx sparks"><path d="M24 22l2.5 5.5L32 30l-5.5 2.5L24 38l-2.5-5.5L16 30l5.5-2.5z"/><path d="M122 36l2 4.4 4.4 2-4.4 2-2 4.4-2-4.4-4.4-2 4.4-2z"/></g>';
    var lines = '';
    for (var i = 0; i < 9; i++) {
      var x = 38 + i * 8.5;
      lines += '<path class="hl" style="animation-delay:' + (i * 0.18) + 's" d="M' + x + ' 30 C' + (x - 6) + ' 52,' + (x + 6) + ' 74,' + (x - 3) + ' 98"/>';
    }
    return '<svg class="wigsvg" viewBox="0 0 140 110" role="img" aria-label="Illustration of a wig">' +
      '<g class="sway"><path class="wighair" d="M34 62c0-30 14-46 36-46s36 16 36 46c0 18 4 30 8 38-14 0-22-3-26-9H52c-4 6-12 9-26 9 4-8 8-20 8-38z"/>' +
      '<g fill="none" stroke="#f6ede3" stroke-width="1.4" stroke-linecap="round" opacity=".55">' + lines + '</g></g>' + fx + '</svg>';
  }

  function ring(pct, label, sub) {
    var c = 2 * Math.PI * 34;
    return '<div class="ringwrap"><svg viewBox="0 0 84 84" class="ring" aria-hidden="true"><circle cx="42" cy="42" r="34" class="r-bg"/><circle cx="42" cy="42" r="34" class="r-fg" style="stroke-dasharray:' + c.toFixed(1) + ';stroke-dashoffset:' + (c * (1 - pct)).toFixed(1) + '" transform="rotate(-90 42 42)"/></svg><div class="ring-t"><b>' + label + '</b><span>' + sub + '</span></div></div>';
  }

  function mount(root) {
    var s = { tab: 'home', step: 1, checked: {}, tip: 0, reply: '', addons: { restore: false, repair: false }, sent: false };
    var ids = 'p' + Math.random().toString(36).slice(2, 7);
    var order = ['home', 'track', 'care', 'visits', 'book'];

    root.innerHTML =
      '<div class="phone" role="group" aria-label="Sample wig care app, not real">' +
        '<div class="phone-screen">' +
          '<div class="phone-top"><b>your wig</b><span>sample client</span></div>' +
          '<div class="phone-body" id="' + ids + '" role="tabpanel" aria-live="polite"></div>' +
          '<div class="tabbar" role="tablist" aria-label="App sections">' +
            order.map(function (k, i) { return '<button role="tab" data-tab="' + k + '" aria-selected="' + (i === 0) + '">' + icon(k) + '<span>' + k + '</span></button>'; }).join('') +
          '</div>' +
        '</div>' +
      '</div>' +
      '<p class="phone-note small">Sample data only. Tap around: the tabs, the buttons and the checklist all work.</p>';

    var body = root.querySelector('.phone-body');
    var tabs = root.querySelectorAll('[role=tab]');

    function stepList() {
      return '<ul class="steps">' + steps.map(function (st, i) {
        var c = i < s.step ? 'done' : (i === s.step ? 'now' : '');
        return '<li class="' + c + '"><span>' + st.name + '</span><em>' + (i <= s.step ? st.time : '') + '</em></li>';
      }).join('') + '</ul>';
    }

    function minutes() { return 45 + (s.addons.restore ? 30 : 0) + (s.addons.repair ? 20 : 0); }

    var screens = {
      home: function () {
        var pct = (s.step + 1) / steps.length;
        var ready = s.step === steps.length - 1;
        return '<p class="hi">hi sam <span class="small">(sample)</span></p>' +
          '<div class="pcard hero-card"><div class="wigbox">' + wig(s.step) + '</div>' +
          '<p class="ph">' + steps[s.step].name + '</p><p>' + steps[s.step].say + '</p>' +
          '<div class="bar-track" aria-hidden="true"><i style="width:' + Math.round(pct * 100) + '%"></i></div>' +
          '<p class="small" style="margin:.3rem 0 0">' + (ready ? 'ready now' : 'step ' + (s.step + 1) + ' of 4 · ready about Thu 10 am') + '</p></div>' +
          '<div class="pair"><div class="pcard mini"><b>9 days</b><span>until next wash</span></div><div class="pcard mini alt"><b>Fri 14</b><span>next visit, 2 pm</span></div></div>' +
          '<div class="bubble"><b>Caitie</b>' + steps[s.step].say + '</div>' +
          '<button class="pbtn ghost" data-next>' + (ready ? 'start over (demo)' : 'move to next step (demo)') + '</button>';
      },
      track: function () {
        var chips = Object.keys(replies).map(function (q) { return '<button class="chip" data-q="' + q + '">' + q + '</button>'; }).join('');
        return '<div class="pcard"><p class="ph">progress</p>' + stepList() + '</div>' +
          '<div class="pcard"><p class="ph">ask a quick question</p><div class="chips-p">' + chips + '</div>' +
          (s.reply ? '<div class="bubble pop"><b>Caitie</b>' + s.reply + '</div>' : '<p class="small" style="margin:.5rem 0 0">Tap one to see a sample reply.</p>') + '</div>' +
          '<button class="pbtn ghost" data-next>' + (s.step === steps.length - 1 ? 'start over (demo)' : 'move to next step (demo)') + '</button>';
      },
      care: function () {
        var done = Object.keys(s.checked).length;
        var list = routine.map(function (r, i) { return '<li><button class="tick' + (s.checked[i] ? ' on' : '') + '" data-tick="' + i + '" role="checkbox" aria-checked="' + !!s.checked[i] + '"><i></i><span>' + r + '</span></button></li>'; }).join('');
        return '<div class="pcard center">' + ring(0.7, '9 days', 'until next wash') + '</div>' +
          '<div class="pcard"><p class="ph">wash day routine</p><ul class="ticks">' + list + '</ul><p class="small" style="margin:.4rem 0 0">' + (done === routine.length ? 'All done. Lovely.' : done + ' of ' + routine.length + ' done') + '</p></div>' +
          '<div class="pcard"><p class="ph">tip of the week</p><p>' + tips[s.tip] + '</p><button class="pbtn ghost" data-tip>another tip</button></div>';
      },
      visits: function () {
        return '<div class="pcard dark"><p class="ph">my wig</p><dl class="kv"><dt>Fibre</dt><dd>Human hair</dd><dt>Length</dt><dd>Shoulder</dd><dt>Cap</dt><dd>Lace front</dd><dt>Notes</dt><dd>Tender scalp, quiet appointments please</dd></dl></div>' +
          '<div class="pcard"><p class="ph">visits</p><ul class="visits">' + visits.map(function (v, i) { return '<li' + (i === 1 ? ' class="next"' : '') + '><b>' + v.d + '</b><span>' + v.t + '<em>' + v.n + '</em></span></li>'; }).join('') + '</ul></div>';
      },
      book: function () {
        var m = minutes();
        return '<div class="pcard"><p class="ph">book again</p><p>Wash, condition and style is the base. Add anything extra:</p>' +
          '<div class="chips-p"><button class="chip' + (s.addons.restore ? ' on' : '') + '" data-add="restore" aria-pressed="' + s.addons.restore + '">restorative treatment</button><button class="chip' + (s.addons.repair ? ' on' : '') + '" data-add="repair" aria-pressed="' + s.addons.repair + '">small repair</button></div>' +
          '<p class="est">we would book about <b>' + m + ' min</b></p></div>' +
          (s.sent ? '<div class="bubble pop"><b>demo</b>Nothing was sent. In the real app this would book it.</div>' : '') +
          '<button class="pbtn" data-send>request this time</button>' +
          '<a class="pbtn ghost" style="margin-top:.6rem" href="/caitie/booking">open the full booking idea</a>';
      }
    };

    function render(animate) {
      /* keep keyboard focus on the same control after the screen redraws */
      var a = document.activeElement, sel = null;
      if (a && body.contains(a)) {
        ['data-next', 'data-q', 'data-tick', 'data-tip', 'data-add', 'data-send'].forEach(function (k) {
          if (!sel && a.hasAttribute(k)) sel = '[' + k + (a.getAttribute(k) ? '="' + a.getAttribute(k) + '"' : '') + ']';
        });
      }
      body.innerHTML = screens[s.tab]();
      if (animate) { body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); }
      if (sel) { var again = body.querySelector(sel); if (again) again.focus(); }
    }

    function select(name, focus) {
      s.tab = name; s.sent = false;
      tabs.forEach(function (b) {
        var on = b.getAttribute('data-tab') === name;
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
        if (on && focus) b.focus();
      });
      render(true); body.scrollTop = 0;
      if (root.hasAttribute('data-deeplink') && history.replaceState) history.replaceState(null, '', '#' + name);
    }

    root.querySelector('[role=tablist]').addEventListener('keydown', function (e) {
      var i = order.indexOf(s.tab);
      if (e.key === 'ArrowRight') i = (i + 1) % order.length;
      else if (e.key === 'ArrowLeft') i = (i + order.length - 1) % order.length;
      else if (e.key === 'Home') i = 0;
      else if (e.key === 'End') i = order.length - 1;
      else return;
      e.preventDefault(); select(order[i], true);
    });

    root.addEventListener('click', function (e) {
      var t = e.target.closest('[data-tab]');
      if (t) { select(t.getAttribute('data-tab'), false); return; }
      if (e.target.closest('[data-next]')) { s.step = s.step >= steps.length - 1 ? 0 : s.step + 1; s.reply = ''; render(false); return; }
      var q = e.target.closest('[data-q]'); if (q) { s.reply = replies[q.getAttribute('data-q')]; render(false); return; }
      var tk = e.target.closest('[data-tick]'); if (tk) { var i = tk.getAttribute('data-tick'); if (s.checked[i]) delete s.checked[i]; else s.checked[i] = true; render(false); return; }
      if (e.target.closest('[data-tip]')) { s.tip = (s.tip + 1) % tips.length; render(false); return; }
      var ad = e.target.closest('[data-add]'); if (ad) { var k = ad.getAttribute('data-add'); s.addons[k] = !s.addons[k]; s.sent = false; render(false); return; }
      if (e.target.closest('[data-send]')) { s.sent = true; render(false); }
    });
    var start = root.hasAttribute('data-deeplink') ? location.hash.slice(1) : '';
    if (order.indexOf(start) > 0) select(start, false); else { tabs.forEach(function (b, i) { b.tabIndex = i === 0 ? 0 : -1; }); render(true); }
  }

  document.querySelectorAll('[data-phone]').forEach(mount);

  // hide the "tap the phone" call-out after the first tap
  var cta = document.querySelector('.phone-cta');
  var stage = cta && cta.parentNode;
  if (stage) stage.addEventListener('click', function () { cta.classList.add('gone'); }, { once: true });
})();
