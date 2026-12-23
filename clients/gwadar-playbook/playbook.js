/* Gwadar course playbook. To add a page: copy any page file, change its text and data-page, then add one line to PAGES. */
(function () {
  var BASE = '/gwadar-playbook';
  var PAGES = [
    ['Start', '', 'Home', 'The plan in short and what to decide first'],
    ['Prepare', 'requirements', 'What you need', 'Equipment, power, internet, people and rough prices'],
    ['Prepare', 'students', 'The students', 'Who they are and how to teach first-time laptop users'],
    ['Prepare', 'tools', 'AI tools and age rules', 'What a 13 to 16 year old may use, and the no-internet version'],
    ['Prepare', 'forms', 'Forms to print', 'Registration, parent permission in English and Urdu'],
    ['Teach', 'outline', 'Course outline', '7, 13 or 20 sessions, side by side'],
    ['Teach', 'teaching', 'How to run a session', 'The 90-minute shape, roles and classroom rules'],
    ['Teach', 'first-7', 'Sessions 1 to 7', 'The core course, session by session'],
    ['Teach', 'next-13', 'Sessions 8 to 20', 'The longer course, with a stop point at 13'],
    ['Teach', 'slides', 'Slides', 'What goes on the screen in each session'],
    ['Teach', 'skills-check', 'Skills check', 'Ten tasks, scored on the first and last day'],
    ['Results', 'after', 'After the course', 'The 90-day follow-up, study routes and honest income facts'],
    ['Results', 'sponsor', 'For the sponsor', 'What changes for students and how we prove it'],
    ['Reference', 'risks', 'If something goes wrong', 'Power, internet, attendance and safety'],
    ['Reference', 'sources', 'Sources', 'Where the facts come from and what is still unknown']
  ];
  var cur = document.body.dataset.page || '';
  var url = function (p) { return BASE + (p[1] ? '/' + p[1] : ''); };
  var el = function (t, a, txt) { var e = document.createElement(t); for (var k in a) e.setAttribute(k, a[k]); if (txt) e.textContent = txt; return e; };

  var side = document.querySelector('.side'), group = '';
  PAGES.forEach(function (p) {
    if (p[0] !== group) { group = p[0]; side.appendChild(el('b', {}, group)); }
    var a = el('a', { href: url(p) }, p[2]);
    if (p[1] === cur) a.setAttribute('aria-current', 'page');
    side.appendChild(a);
  });

  var btn = document.querySelector('.menu');
  var toggle = function (open) { document.body.classList.toggle('open', open); btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'All pages'; };
  btn.addEventListener('click', function () { toggle(!document.body.classList.contains('open')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggle(false); });

  var idx = document.getElementById('index');
  if (idx) {
    group = ''; var box;
    PAGES.slice(1).forEach(function (p) {
      if (p[0] !== group) { group = p[0]; idx.appendChild(el('h3', {}, group)); box = idx.appendChild(el('div', { 'class': 'cards' })); }
      var a = box.appendChild(el('a', { href: url(p) })); a.appendChild(el('strong', {}, p[2])); a.appendChild(document.createTextNode(p[3]));
    });
  }

  var i = PAGES.findIndex(function (p) { return p[1] === cur; });
  var nx = document.querySelector('main').appendChild(el('nav', { 'class': 'next', 'aria-label': 'Previous and next page' }));
  if (i > 0) nx.appendChild(el('a', { 'class': 'btn ghost', href: url(PAGES[i - 1]) }, 'Back: ' + PAGES[i - 1][2]));
  if (PAGES[i + 1]) nx.appendChild(el('a', { 'class': 'btn', href: url(PAGES[i + 1]) }, 'Next: ' + PAGES[i + 1][2]));

  /* Tick lists are remembered in this browser only. */
  document.querySelectorAll('.check').forEach(function (ul) {
    ul.querySelectorAll('li').forEach(function (li) {
      var key = 'gwadar:' + ul.dataset.key + ':' + li.textContent.trim().slice(0, 50);
      var span = el('span', {}); while (li.firstChild) span.appendChild(li.firstChild);
      var box = el('input', { type: 'checkbox' }), label = el('label', {});
      try { box.checked = localStorage.getItem(key) === '1'; } catch (e) {}
      box.addEventListener('change', function () { try { localStorage.setItem(key, box.checked ? '1' : '0'); } catch (e) {} });
      label.appendChild(box); label.appendChild(span); li.appendChild(label);
    });
  });

  document.querySelectorAll('[data-print]').forEach(function (b) { b.addEventListener('click', function () { window.print(); }); });
  document.querySelectorAll('[data-openall]').forEach(function (b) {
    b.addEventListener('click', function () {
      var all = document.querySelectorAll('details.s'), open = !all[0].open;
      all.forEach(function (d) { d.open = open; }); b.textContent = open ? 'Close all sessions' : 'Open all sessions';
    });
  });
  window.addEventListener('beforeprint', function () { document.querySelectorAll('details.s').forEach(function (d) { d.open = true; }); });

  /* Laptop calculator on the requirements page. */
  var n = document.getElementById('c-n');
  if (n) {
    var share = document.getElementById('c-share'), out = document.getElementById('c-out');
    var f = function (x) { return 'Rs ' + x.toLocaleString('en-US'); };
    var calc = function () {
      var s = Math.max(1, Math.min(200, parseInt(n.value, 10) || 0)), per = +share.value;
      var need = Math.ceil(s / per), spare = Math.ceil(need / 10), t = need + spare;
      out.textContent = t + ' laptops: ' + need + ' for students and ' + spare + ' spare. Renting is about ' + f(t * 7200) + ' for 15 to 30 days, before deposits. Buying used is about ' + f(t * 62000) + ' to ' + f(t * 74500) + '.';
    };
    n.addEventListener('input', calc); share.addEventListener('change', calc); calc();
  }
})();
