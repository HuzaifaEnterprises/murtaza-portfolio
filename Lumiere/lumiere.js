/* Lumiere application page: motion, hero field, Scholar Pulse prototype, interview desk, BUILD tabs. No libraries. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- hero title: word-by-word rise ---------- */
  var h1 = $('.split');
  if (h1) {
    var i = 0;
    var walk = function (node) {
      $$('*', node); // noop for older engines
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
            var inner = document.createElement('span'); inner.style.setProperty('--i', i++); inner.textContent = part;
            w.appendChild(inner); frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) { walk(n); }
      });
    };
    walk(h1);
    requestAnimationFrame(function () { requestAnimationFrame(function () { h1.classList.add('in'); }); });
  }

  /* ---------- reveal + counters ---------- */
  function countUp(el) {
    var to = +el.getAttribute('data-count'), suf = el.getAttribute('data-suffix') || '';
    if (reduce) { el.textContent = to.toLocaleString('en-US') + suf; return; }
    var t0 = null, dur = 1600;
    function f(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(to * e).toLocaleString('en-US') + suf;
      if (p < 1) requestAnimationFrame(f);
    }
    requestAnimationFrame(f);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        var c = e.target.querySelector('[data-count]'); if (c) countUp(c);
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    $$('.rv').forEach(function (el, k) { el.style.transitionDelay = (k % 4) * 70 + 'ms'; io.observe(el); });
  } else { $$('.rv').forEach(function (el) { el.classList.add('in'); }); $$('[data-count]').forEach(countUp); }

  /* ---------- nav, progress, spotlight ---------- */
  var nav = $('.nav'), root = document.documentElement;
  function onScroll() {
    var y = window.scrollY, max = root.scrollHeight - innerHeight;
    nav.classList.toggle('solid', y > 30);
    root.style.setProperty('--sp', max > 0 ? (y / max).toFixed(4) : 0);
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (finePointer && !reduce) {
    addEventListener('pointermove', function (e) {
      root.style.setProperty('--mx', e.clientX + 'px'); root.style.setProperty('--my', e.clientY + 'px');
    }, { passive: true });
  }

  /* ---------- badge tilt + holo ---------- */
  var badge = $('.badge');
  if (badge && !reduce) {
    var stage = $('.badge-stage');
    var tilt = function (x, y) {
      var r = badge.getBoundingClientRect();
      var px = (x - r.left) / r.width, py = (y - r.top) / r.height;
      badge.style.setProperty('--ry', ((px - 0.5) * 22).toFixed(2) + 'deg');
      badge.style.setProperty('--rx', ((0.5 - py) * 18).toFixed(2) + 'deg');
      badge.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
      badge.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
    };
    stage.addEventListener('pointermove', function (e) { badge.style.animation = 'none'; tilt(e.clientX, e.clientY); });
    stage.addEventListener('pointerleave', function () { badge.style.setProperty('--rx', '0deg'); badge.style.setProperty('--ry', '0deg'); });
    if (!finePointer) { // gentle idle motion on touch
      var t = 0; setInterval(function () { t += 0.05; badge.style.setProperty('--ry', (Math.sin(t) * 8).toFixed(2) + 'deg'); badge.style.setProperty('--gx', (50 + Math.sin(t) * 40) + '%'); }, 50);
    }
  }

  /* ---------- card tilt + magnetic buttons ---------- */
  if (finePointer && !reduce) {
    $$('.tilt').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--ry', ((px - 0.5) * 3).toFixed(2) + 'deg');
        el.style.setProperty('--rx', ((0.5 - py) * 3).toFixed(2) + 'deg');
        el.style.setProperty('--gx', (px * 100) + '%'); el.style.setProperty('--gy', (py * 100) + '%');
      });
      el.addEventListener('pointerleave', function () { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
    $$('.mag').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  /* ---------- hero field: drifting constellation ---------- */
  var cv = $('.field');
  if (cv && cv.getContext && !reduce) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, dots = [], ptr = { x: -9e3, y: -9e3 }, on = true;
    var size = function () {
      var dpr = Math.min(devicePixelRatio || 1, 2), r = cv.getBoundingClientRect(); W = r.width; H = r.height;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.min(80, Math.round(W * H / 18000)); dots = [];
      for (var k = 0; k < n; k++) dots.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, r: Math.random() * 1.6 + .6, l: Math.random() < .14 });
    };
    var frame = function () {
      if (!on) return;
      ctx.clearRect(0, 0, W, H);
      for (var a = 0; a < dots.length; a++) {
        var d = dots[a]; d.x += d.vx; d.y += d.vy;
        if (d.x < 0 || d.x > W) d.vx *= -1; if (d.y < 0 || d.y > H) d.vy *= -1;
        for (var b = a + 1; b < dots.length; b++) {
          var e = dots[b], dx = d.x - e.x, dy = d.y - e.y, dd = dx * dx + dy * dy;
          if (dd < 15000) { ctx.strokeStyle = 'rgba(177,186,188,' + (0.16 * (1 - dd / 15000)).toFixed(3) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(e.x, e.y); ctx.stroke(); }
        }
        var px = d.x - ptr.x, py = d.y - ptr.y, pd = px * px + py * py;
        if (pd < 32000) { ctx.strokeStyle = 'rgba(185,241,47,' + (0.45 * (1 - pd / 32000)).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(ptr.x, ptr.y); ctx.stroke(); }
        ctx.fillStyle = d.l ? '#B9F12F' : 'rgba(242,240,233,.55)';
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.283); ctx.fill();
      }
      requestAnimationFrame(frame);
    };
    size(); addEventListener('resize', size);
    $('.hero').addEventListener('pointermove', function (e) { var r = cv.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; });
    $('.hero').addEventListener('pointerleave', function () { ptr.x = ptr.y = -9e3; });
    new IntersectionObserver(function (es) { var v = es[0].isIntersecting; if (v && !on) { on = true; requestAnimationFrame(frame); } else if (!v) on = false; }).observe(cv);
    requestAnimationFrame(frame);
  }

  /* ---------- confetti ---------- */
  function confetti() {
    if (reduce) return;
    var cols = ['#B9F12F', '#F2F0E9', '#F5B83D', '#0F3A55'];
    for (var k = 0; k < 90; k++) {
      var c = document.createElement('i'); c.className = 'confetti';
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[k % 4];
      c.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px'); c.style.setProperty('--rot', (Math.random() * 900) + 'deg');
      c.style.animationDuration = (1.8 + Math.random() * 1.8) + 's'; c.style.animationDelay = (Math.random() * .4) + 's';
      document.body.appendChild(c); setTimeout(c.remove.bind(c), 4200);
    }
  }

  /* =====================================================================
     SCHOLAR PULSE: 12-week Research Scholar cohort simulator
     ===================================================================== */
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var ROSTER = [
    { n: 'Aanya R.', c: 'India', tz: 'GMT+5:30', f: 'Neuroscience', m: 'Dr. Helen Park', u: 'Columbia', p: 'Mrs. Rao', e: .92, r: .9 },
    { n: 'Lucas M.', c: 'Brazil', tz: 'GMT−3', f: 'Economics', m: 'Dr. Tomás Ruiz', u: 'Chicago', p: 'Mr. Mendes', e: .62, r: .85 },
    { n: 'Mei L.', c: 'Singapore', tz: 'GMT+8', f: 'Computer Science', m: 'Dr. Arjun Nair', u: 'MIT', p: 'Mrs. Lim', e: .85, r: .6 },
    { n: 'Omar H.', c: 'UAE', tz: 'GMT+4', f: 'Public Health', m: 'Dr. Sara Klein', u: 'Yale', p: 'Mr. Haddad', e: .7, r: .9 },
    { n: 'Emma W.', c: 'United States', tz: 'GMT−5', f: 'Psychology', m: 'Dr. James Ode', u: 'Princeton', p: 'Mrs. Walsh', e: .55, r: .8 },
    { n: 'Kenji T.', c: 'Japan', tz: 'GMT+9', f: 'Physics', m: 'Dr. Lena Fischer', u: 'Oxford', p: 'Mr. Tanaka', e: .88, r: .88 },
    { n: 'Zara K.', c: 'United Kingdom', tz: 'GMT+0', f: 'History', m: 'Dr. Noor Ali', u: 'Cambridge', p: 'Mrs. Khan', e: .75, r: .7 },
    { n: 'Daniel O.', c: 'Nigeria', tz: 'GMT+1', f: 'Environmental Science', m: 'Dr. Priya Shah', u: 'UCLA', p: 'Mrs. Okafor', e: .66, r: .62 }
  ];
  var BUDGET = 4, GROW = 10;
  var ACTS = {
    nudge: { label: 'Nudge scholar', cost: .5 },
    mentor: { label: 'Check in with mentor', cost: .5 },
    parent: { label: 'Update parent', cost: .5 },
    catchup: { label: 'Book a catch-up', cost: 1.5 }
  };
  var S, week, hours, rand, sel = null, filter = 'all', timer = null, done = false;

  function initials(n) { return n.split(' ').map(function (x) { return x[0]; }).join('').replace('.', ''); }
  function first(n) { return n.split(' ')[0]; }
  function reset() {
    rand = rng(2027); week = 0; hours = BUDGET; done = false; sel = null;
    S = ROSTER.map(function (x, k) { return { id: k, d: x, eng: x.e, mrel: x.r, prog: 0, sess: 0, coach: 0, sSil: 0, mSil: 0, pDays: 0, boost: 0, mboost: 0, used: {}, final: null }; });
    $('#log').innerHTML = '<li><b>Wk 0</b>8 scholars matched with PhD mentors. Kickoff emails sent to scholars and parents.</li>';
    $('#result').hidden = true; $('#result').innerHTML = '';
    stopAuto(); render(); renderDrawer();
  }
  function phase(w) {
    if (w === 0) return 'Before week 1: scholars matched with mentors';
    if (w === 1) return 'Week 1: first mentor meeting, choose a topic';
    if (w <= 4) return 'Weeks 2 to 4: narrow down to one research question';
    if (w <= 9) return 'Weeks 5 to 9: research and write' + (w === 8 ? ', plus writing coach session 1' : '');
    if (w < 12) return 'Weeks 10 to 12: final edits and submission' + (w === 11 ? ', plus writing coach session 2' : '');
    return 'Week 12 complete: submission day';
  }
  function nextMilestone(w) {
    if (w < 1) return 'their first mentor meeting';
    if (w < 4) return 'a final research question by week 4';
    if (w < 9) return 'a full first draft by week 9';
    return 'the final paper by week 12';
  }
  function evalS(s) {
    var exp = week / 12 * 100, gap = Math.max(0, exp - s.prog), expS = Math.round(week * 9 / 12), behind = Math.max(0, expS - s.sess);
    var score = gap * 1.6 + behind * 12 + (s.sSil >= 7 ? 22 : 0) + (s.mSil >= 7 ? 18 : 0) + (s.pDays >= 21 ? 8 : 0);
    var why = [];
    if (week === 0) return { score: 0, st: 'ok', why: [{ t: 'Matched with ' + s.d.m + ' (PhD, ' + s.d.u + '). Kickoff this week.', k: 'good' }], gap: 0, behind: 0 };
    if (behind) why.push({ t: behind + ' mentor session' + (behind > 1 ? 's' : '') + ' behind plan (' + s.sess + ' of ' + expS + ' held)', k: behind > 1 ? '' : 'mid' });
    if (gap > 4) why.push({ t: 'Paper is ' + Math.round(gap) + ' points behind where week ' + week + ' should be', k: gap > 15 ? '' : 'mid' });
    if (s.sSil >= 7) why.push({ t: first(s.d.n) + ' has not replied for ' + s.sSil + ' days', k: '' });
    if (s.mSil >= 7) why.push({ t: s.d.m + ' has not confirmed a session for ' + s.mSil + ' days', k: '' });
    if (s.pDays >= 21) why.push({ t: s.d.p + ' has had no update for ' + s.pDays + ' days', k: 'mid' });
    if (!why.length) why.push({ t: 'Sessions on schedule and the paper is on plan', k: 'good' });
    var st = score >= 50 ? 'risk' : score >= 22 ? 'watch' : 'ok';
    return { score: score, st: st, why: why, gap: gap, behind: behind };
  }
  function log(txt, cls) {
    var li = document.createElement('li'); if (cls) li.className = cls;
    li.innerHTML = '<b>Wk ' + week + '</b>' + txt; var L = $('#log'); L.insertBefore(li, L.firstChild);
  }
  function step() {
    if (week >= 12) return;
    week++; hours = BUDGET;
    S.forEach(function (s) {
      s.used = {};
      var e = Math.min(.98, s.eng + (s.boost > 0 ? .3 : 0)), m = Math.min(.98, s.mrel + (s.mboost > 0 ? .35 : 0));
      var a = rand() < e, mo = rand() < m;
      if (a && mo && s.sess < 9) s.sess++;
      if ((week === 8 || week === 11) && a && s.coach < 2) s.coach++;
      s.sSil = a ? Math.floor(rand() * 3) : s.sSil + 7;
      s.mSil = mo ? Math.floor(rand() * 2) : s.mSil + 7;
      s.prog = Math.min(100, s.prog + GROW * (a ? 1.1 : .45) * (mo ? 1 : .7));
      if (week >= 5 && week <= 9) s.eng -= .02;
      s.boost--; s.mboost--; s.pDays += 7;
      if (!a) log(first(s.d.n) + ' missed this week’s work' + (s.sSil >= 14 ? ' and has been silent for ' + s.sSil + ' days' : ''), 'bad');
      if (!mo) log(s.d.m + ' did not confirm a session with ' + first(s.d.n), 'bad');
    });
    if (week === 12) finish();
    render(); renderDrawer();
  }
  function finish() {
    done = true; stopAuto();
    var on = 0, ext = 0, late = 0;
    S.forEach(function (s) { s.final = s.prog >= 99.5 ? 'done' : s.prog >= 85 ? 'ext' : 'late'; if (s.final === 'done') on++; else if (s.final === 'ext') ext++; else late++; });
    var box = $('#result'); box.hidden = false;
    var h = on === 8 ? 'All 8 scholars submitted on time.' : on + ' of 8 scholars submitted on time.';
    var p = on === 8 ? 'Every paper is in. That is the job.' :
      (ext ? ext + ' need a short extension' : '') + (ext && late ? ' and ' : '') + (late ? late + ' ' + (late > 1 ? 'are' : 'is') + ' at real risk of not finishing' : '') + '. Press Reset and try spending your hours earlier on the scholars who start to drift.';
    box.innerHTML = '<h3>' + h + '</h3><p>' + p + '</p><p>In the real job this view would sit on top of Lumiere’s own tools, with the same early warnings for every cohort.</p>';
    log('Cohort closed: ' + on + ' on time, ' + ext + ' extension' + (ext === 1 ? '' : 's') + ', ' + late + ' at risk.', on === 8 ? '' : 'pm');
    if (on === 8) confetti();
  }
  function render() {
    $('#wk').textContent = week;
    $('#phase').textContent = phase(week);
    $('#tlfill').style.width = (week / 12 * 100) + '%';
    var next = $('#next'); next.textContent = week >= 12 ? 'Cohort finished' : 'Run week ' + (week + 1); next.disabled = week >= 12;
    $('#auto').disabled = week >= 12;
    var c = { ok: 0, watch: 0, risk: 0 }, sess = 0;
    var list = S.map(function (s) { var ev = evalS(s); c[ev.st]++; sess += s.sess; return { s: s, ev: ev }; });
    $('#k-on').textContent = c.ok; $('#k-watch').textContent = c.watch; $('#k-risk').textContent = c.risk; $('#k-sess').textContent = sess;
    $('#k-hrs').textContent = hours.toFixed(1); $('#hbar').style.width = (hours / BUDGET * 100) + '%';
    list.sort(function (a, b) { return b.ev.score - a.ev.score; });
    var labels = { ok: 'On track', watch: 'Watch', risk: 'At risk' }, flabels = { done: 'Submitted', ext: 'Extension', late: 'Not finished' };
    var html = list.filter(function (x) { return filter === 'all' || x.ev.st === filter; }).map(function (x, k) {
      var s = x.s, st = s.final || x.ev.st, lab = s.final ? flabels[s.final] : labels[x.ev.st];
      return '<li class="sch' + (sel === s.id ? ' sel' : '') + '" data-id="' + s.id + '" role="button" tabindex="0" style="animation-delay:' + k * 35 + 'ms">' +
        '<span class="av">' + initials(s.d.n) + '</span>' +
        '<div><div class="nm">' + esc(s.d.n) + '</div><div class="meta">' + esc(s.d.f) + ' · ' + esc(s.d.c) + ' · ' + s.sess + '/9 sessions</div>' +
        '<div class="pbar"><i style="width:' + s.prog.toFixed(1) + '%"></i><b style="left:' + (week / 12 * 100) + '%"></b></div></div>' +
        '<span class="st ' + st + '">' + lab + '</span></li>';
    }).join('');
    $('#scholars').innerHTML = html || '<li class="meta" style="padding:14px;color:#B1BABC">No scholars in this group right now.</li>';
  }
  function renderDrawer(msgHtml) {
    var d = $('#drawer');
    if (sel === null) {
      d.innerHTML = '<div class="drawer-empty"><p class="big">Pick a scholar</p><p>See their progress against the plan, why they are flagged, and one-click actions that write the message for you.</p></div>';
      return;
    }
    var s = S[sel], ev = evalS(s), labels = { ok: 'On track', watch: 'Watch', risk: 'At risk' }, flabels = { done: 'Submitted', ext: 'Extension', late: 'Not finished' };
    var st = s.final || ev.st;
    var acts = Object.keys(ACTS).map(function (k) {
      var a = ACTS[k], dis = week === 0 || done || s.used[k] || hours < a.cost;
      return '<button class="act' + (s.used[k] ? ' used' : '') + '" data-act="' + k + '"' + (dis ? ' disabled' : '') + '>' + a.label + '<small>' + (s.used[k] ? 'done' : a.cost + 'h') + '</small></button>';
    }).join('');
    d.innerHTML = '<div class="dh"><span class="av">' + initials(s.d.n) + '</span><div><h3>' + esc(s.d.n) + '</h3><p>' + esc(s.d.f) + ' · ' + esc(s.d.c) + ' (' + s.d.tz + ') · mentor ' + esc(s.d.m) + ', PhD ' + esc(s.d.u) + '</p></div><span class="st ' + st + '">' + (s.final ? flabels[s.final] : labels[ev.st]) + '</span></div>' +
      '<div class="dstats"><div><span>Paper</span><b>' + Math.round(s.prog) + '%</b></div><div><span>Mentor sessions</span><b>' + s.sess + ' / 9</b></div><div><span>Writing coach</span><b>' + s.coach + ' / 2</b></div></div>' +
      '<ul class="why">' + ev.why.map(function (w) { return '<li class="' + w.k + '">' + esc(w.t) + '</li>'; }).join('') + '</ul>' +
      (week === 0 ? '<p style="color:#B1BABC;font-size:15px;margin:0 0 10px">Run week 1 to unlock actions.</p>' : '') +
      '<div class="acts">' + acts + '</div>' + (msgHtml || '');
  }
  function message(k, s) {
    var f = first(s.d.n), mf = s.d.m.replace('Dr. ', 'Dr '), ms = nextMilestone(week), ev = evalS(s);
    if (k === 'nudge') return { to: 'To ' + s.d.n + ' · WhatsApp + email', body: ['Hi ' + f + ', quick check-in from Lumiere. You are in week ' + week + ' of 12, and the next goal is ' + ms + '.', (s.sSil >= 7 ? 'We have not heard from you for a little while, and that is completely fine. ' : '') + 'Could you reply with one line on how the research is going, and one thing that is blocking you? I will sort the blocker today.', 'Murtaza, your Program Manager'] };
    if (k === 'mentor') return { to: 'To ' + s.d.m + ' · email', body: ['Hi ' + mf + ', a short note about ' + s.d.n + ' (' + s.d.f + '). They have held ' + s.sess + ' of 9 sessions, and the plan for week ' + week + ' is ' + ms + '.', 'Could you confirm your next session time this week? I have three slots that work in ' + f + '’s time zone (' + s.d.tz + ') ready to send. Thank you for everything you are doing with them.', 'Murtaza'] };
    if (k === 'parent') return { to: 'To ' + s.d.p + ' · email', body: ['Dear ' + s.d.p + ', here is ' + f + '’s update for week ' + week + ' of 12.', 'Sessions held: ' + s.sess + ' of 9. Paper progress: ' + Math.round(s.prog) + '%. Next goal: ' + ms + '. ' + (ev.st === 'ok' ? f + ' is on track, and doing well.' : 'We are giving ' + f + ' some extra support this week to keep the timeline on track. A word of encouragement at home would help.'), 'Please reply any time with questions. Murtaza, Program Manager, Lumiere'] };
    return { to: 'Calendar invite · ' + s.d.n + ' + ' + s.d.m, body: ['Catch-up session booked: 45 minutes this week, at a time inside both time zones.', 'Agenda: 1) where the paper stands, 2) the one thing blocking ' + f + ', 3) agree the next step for ' + ms + '. A summary goes to ' + s.d.p + ' afterwards.'] };
  }
  function act(k) {
    var s = S[sel], a = ACTS[k];
    if (!s || s.used[k] || hours < a.cost || week === 0 || done) return;
    hours -= a.cost; s.used[k] = true;
    if (k === 'nudge') { s.boost = 2; if (rand() < .75) s.sSil = 0; log('PM nudged ' + first(s.d.n) + (s.sSil === 0 ? ', who replied' : ''), 'pm'); }
    if (k === 'mentor') { s.mboost = 2; s.mSil = 0; log('PM checked in with ' + s.d.m + '; next session confirmed', 'pm'); }
    if (k === 'parent') { s.pDays = 0; s.eng = Math.min(.95, s.eng + .05); log('PM sent ' + s.d.p + ' a progress update', 'pm'); }
    if (k === 'catchup') { s.prog = Math.min(100, s.prog + 6); s.sess = Math.min(9, s.sess + 1); s.boost = Math.max(s.boost, 1); s.mSil = 0; s.sSil = 0; log('PM booked a catch-up for ' + first(s.d.n) + ' with ' + s.d.m, 'pm'); }
    var m = message(k, s);
    render();
    renderDrawer('<div class="msg"><button class="copy" type="button">Copy</button><p class="to">' + esc(m.to) + '</p><div class="body"></div></div>');
    typeOut($('#drawer .body'), m.body);
    var cp = $('#drawer .copy');
    if (cp) cp.addEventListener('click', function () { if (navigator.clipboard) navigator.clipboard.writeText(m.body.join('\n\n')).then(function () { cp.textContent = 'Copied'; }); });
  }
  function typeOut(el, paras) {
    if (!el) return;
    if (reduce) { el.innerHTML = paras.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join(''); return; }
    var pi = 0, ci = 0, cur = null;
    (function tick() {
      if (!el.isConnected) return;
      if (pi >= paras.length) { if (cur) cur.classList.remove('typing'); return; }
      if (!cur) { cur = document.createElement('p'); cur.className = 'typing'; el.appendChild(cur); }
      ci = Math.min(paras[pi].length, ci + 4); cur.textContent = paras[pi].slice(0, ci);
      if (ci >= paras[pi].length) { cur.classList.remove('typing'); cur = null; pi++; ci = 0; }
      setTimeout(tick, 14);
    })();
  }
  function stopAuto() { if (timer) { clearInterval(timer); timer = null; } var b = $('#auto'); if (b) b.textContent = 'Auto-run'; }
  if ($('#app')) {
    $('#next').addEventListener('click', step);
    $('#reset').addEventListener('click', reset);
    $('#auto').addEventListener('click', function () {
      if (timer) { stopAuto(); return; }
      this.textContent = 'Pause'; step();
      timer = setInterval(function () { if (week >= 12) stopAuto(); else step(); }, 1300);
    });
    $('#scholars').addEventListener('click', function (e) { var li = e.target.closest('.sch'); if (!li) return; sel = +li.getAttribute('data-id'); render(); renderDrawer(); });
    $('#scholars').addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('sch')) { e.preventDefault(); e.target.click(); } });
    $('#drawer').addEventListener('click', function (e) { var b = e.target.closest('.act'); if (b && !b.disabled) act(b.getAttribute('data-act')); });
    $$('.chip').forEach(function (c) { c.addEventListener('click', function () { $$('.chip').forEach(function (x) { x.classList.remove('on'); }); c.classList.add('on'); filter = c.getAttribute('data-f'); render(); }); });
    // tabs
    $$('.tab').forEach(function (t) {
      t.addEventListener('click', function () {
        $$('.tab').forEach(function (x) { x.classList.toggle('on', x === t); x.setAttribute('aria-selected', x === t); });
        $$('.view').forEach(function (v) { v.hidden = v.id !== t.getAttribute('aria-controls'); });
      });
    });
    reset();
  }

  /* =====================================================================
     INTERVIEW DESK
     ===================================================================== */
  var CRIT = [{ k: 'Curiosity in the interview', w: .3 }, { k: 'Research readiness', w: .25 }, { k: 'Writing sample', w: .25 }, { k: 'Time they can commit', w: .2 }];
  var APPS = [
    { n: 'Riya', f: 'Biology', v: [5, 4, 4, 4], mentor: 'a PhD mentor in molecular biology' },
    { n: 'Mateo', f: 'Economics', v: [4, 3, 3, 2], mentor: 'a PhD mentor in development economics' },
    { n: 'Hana', f: 'Computer Science', v: [3, 2, 3, 3], mentor: 'a PhD mentor in machine learning' }
  ];
  function renderSliders() {
    var ap = APPS[+$('#ap').value];
    $('#sliders').innerHTML = CRIT.map(function (c, k) {
      return '<div class="sl"><label for="s' + k + '">' + c.k + '</label><output id="o' + k + '">' + ap.v[k] + ' / 5</output><input type="range" min="1" max="5" step="1" id="s' + k + '" value="' + ap.v[k] + '"></div>';
    }).join('');
    $$('#sliders input').forEach(function (inp, k) { inp.addEventListener('input', function () { ap.v[k] = +inp.value; $('#o' + k).textContent = inp.value + ' / 5'; verdict(); }); });
    verdict();
  }
  function verdict() {
    var ap = APPS[+$('#ap').value], sc = Math.round(CRIT.reduce(function (t, c, k) { return t + c.w * ap.v[k] / 5 * 100; }, 0));
    var col, head, body;
    if (sc >= 75) { col = '#B9F12F'; head = 'Advance'; body = 'Offer a place in the next cohort and match ' + ap.n + ' with ' + ap.mentor + '. Send the welcome pack and the parent note the same day.'; }
    else if (sc >= 55) { col = '#F5B83D'; head = 'Second conversation'; body = 'Promising. ' + (ap.v[3] <= 2 ? 'The risk is time: agree a realistic weekly plan with ' + ap.n + ' and a parent before offering a place.' : 'Ask for a short reading response to check research readiness before deciding.'); }
    else { col = '#FF7A6B'; head = 'Not this cohort'; body = 'Send a kind, specific note with two things to work on and a reading list, and invite ' + ap.n + ' to reapply next term.'; }
    $('#verdict').innerHTML = '<div class="score" style="color:' + col + '">' + sc + '<span style="font-size:16px;color:#B1BABC"> / 100 · ' + head + '</span></div><p>' + esc(body) + '</p>';
  }
  function fmt(x) { x = ((x % 24) + 24) % 24; var h = Math.floor(x), m = Math.round((x - h) * 60); return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; }
  function renderTz() {
    var itz = parseFloat($('#itz').value), stz = parseFloat($('#stz').value);
    var calc = function (sFrom, sTo) {
      var I = [], A = [], both = [];
      for (var h = 0; h < 24; h++) {
        var li = ((h + itz) % 24 + 24) % 24, ls = ((h + stz) % 24 + 24) % 24;
        var a = li >= 9 && li <= 20, b = ls >= sFrom && ls <= sTo;
        I.push(a); A.push(b); if (a && b) both.push(h);
      }
      return { I: I, A: A, both: both };
    };
    var wk = calc(16, 20), weekend = false;
    if (!wk.both.length) { wk = calc(10, 19); weekend = true; }
    var row = function (lab, arr) { return '<div class="tzrow"><span>' + lab + '</span><div class="hrs">' + arr.map(function (v, h) { return '<i class="' + (v ? (wk.I[h] && wk.A[h] ? 'both' : 'av1') : '') + '" title="' + fmt(h) + ' UTC"></i>'; }).join('') + '</div></div>'; };
    $('#tzviz').innerHTML = row('Interviewer', wk.I) + row('Applicant', wk.A) + '<div class="tzrow"><span></span><div style="display:flex;justify-content:space-between;font-size:10.5px"><span>00 UTC</span><span>06</span><span>12</span><span>18</span><span>23</span></div></div>';
    var picks = wk.both.length > 3 ? [wk.both[0], wk.both[Math.floor(wk.both.length / 2)], wk.both[wk.both.length - 1]] : wk.both;
    $('#slots').innerHTML = picks.length ? picks.map(function (h) {
      return '<li><span>' + (weekend ? 'Saturday · ' : 'Weekday · ') + 'interviewer <b>' + fmt(h + itz) + '</b></span><span>applicant <b>' + fmt(h + stz) + '</b></span></li>';
    }).join('') + (weekend ? '<li class="none">No weekday overlap after school, so these are weekend slots.</li>' : '') : '<li class="none">No shared hours. Hand this applicant to a teammate in a closer time zone.</li>';
  }
  if ($('#ap')) {
    $('#ap').addEventListener('change', renderSliders); renderSliders();
    $('#itz').addEventListener('change', renderTz); $('#stz').addEventListener('change', renderTz); renderTz();
  }

  /* =====================================================================
     BUILD tabs
     ===================================================================== */
  var BUILD = [
    { t: 'Break it down', s: 'From a big interest to one question', sp: 'Weeks 1 to 4 turn “I like neuroscience” into one research question a 16-year-old can answer in twelve weeks, with their mentor.', pm: 'Split the twelve weeks into checkpoints everyone can see', pp: 'Topic by week 1, question by week 4, full draft by week 9, submission by week 12. Scholar, mentor and parent all know the next checkpoint and the date.' },
    { t: 'Use structure', s: 'A clear shape for the paper', sp: 'Question, method, evidence, limits. The structure frees the scholar to think about the ideas instead of the format.', pm: 'Templates for every message that repeats', pp: 'Session reminders, mentor check-ins, parent updates and interview invites. Nobody on the team writes the same email twice, and every one sounds like Lumiere.' },
    { t: 'Inspect and verify', s: 'Check every claim with the mentor', sp: 'Sources and results are checked before they go into the draft, so week 11 is for polishing, not fixing.', pm: 'Watch the signals that predict a late paper', pp: 'Missed sessions, 7+ days of silence, a mentor who has gone quiet, a draft behind plan. These are what Scholar Pulse flags, every week, for every scholar.' },
    { t: 'Link and automate', s: 'Connect the work to a journal or showcase', sp: 'The paper is aimed at a real target from the start: a journal, a competition or a college application.', pm: 'Connect the tools so routine work runs itself', pp: 'Forms, calendar and CRM linked, so reminders and updates send on time and the team spends its hours on judgement. I have built exactly this for US clients.' },
    { t: 'Deliver and present', s: 'A finished paper, on time', sp: 'The scholar submits a paper they are proud of, and has a real story for their college essays.', pm: 'Every scholar finishes, and every parent is informed', pp: 'Close the cohort, report what worked and what did not, and change the playbook so the next cohort runs better than this one.' }
  ];
  function renderBuild(i) {
    var b = BUILD[i];
    $('#bpanel').innerHTML = '<div class="bp-side bp-anim"><p class="bp-k">For the scholar</p><h3>' + esc(b.s) + '</h3><p>' + esc(b.sp) + '</p></div>' +
      '<div class="bp-side bp-anim" style="animation-delay:.08s"><p class="bp-k">For me, as Program Manager</p><h3>' + esc(b.pm) + '</h3><p>' + esc(b.pp) + '</p></div>';
  }
  if ($('#bpanel')) {
    $$('.bstep').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.bstep').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
        renderBuild(+b.getAttribute('data-i'));
      });
    });
    renderBuild(0);
  }
})();
