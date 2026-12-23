/* Decorative animated hair strands. Pure SVG + CSS, no data, no network. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  function rand(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  function build(el) {
    var n = +(el.getAttribute('data-strands') || 18);
    var colors = (el.getAttribute('data-colors') || 'currentColor').split(',');
    var r = rand(n * 7 + 3);
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    for (var i = 0; i < n; i++) {
      var x = (i + 0.5) / n * 100 + (r() - 0.5) * 3;
      var a = 4 + r() * 9, b = 3 + r() * 8;
      var len = 55 + r() * 45;
      var d = 'M' + x.toFixed(2) + ' -2 C' + (x + a).toFixed(2) + ' ' + (len * 0.28).toFixed(1) + ',' +
        (x - a).toFixed(2) + ' ' + (len * 0.6).toFixed(1) + ',' + (x + b).toFixed(2) + ' ' + len.toFixed(1) +
        ' S' + (x - b).toFixed(2) + ' ' + (len + 6).toFixed(1) + ',' + x.toFixed(2) + ' ' + (len + 10).toFixed(1);
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('pathLength', '1');
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', colors[i % colors.length]);
      p.setAttribute('stroke-width', (1 + r() * 2.2).toFixed(1));
      p.setAttribute('stroke-linecap', 'round');
      p.setAttribute('vector-effect', 'non-scaling-stroke');
      p.style.opacity = (0.35 + r() * 0.65).toFixed(2);
      p.style.animationDelay = (i * 0.07).toFixed(2) + 's, ' + (r() * -6).toFixed(2) + 's';
      p.style.animationDuration = (1.8 + r()) + 's, ' + (5 + r() * 5).toFixed(1) + 's';
      svg.appendChild(p);
    }
    el.appendChild(svg);
  }
  document.querySelectorAll('[data-strands]').forEach(build);

  /* pause strands that are off screen */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('off', !e.isIntersecting); });
    });
    document.querySelectorAll('[data-strands]').forEach(function (el) { io.observe(el); });
  }

  /* visible control to stop the looping motion */
  document.querySelectorAll('[data-calm]').forEach(function (b) {
    function apply(on) {
      document.documentElement.classList.toggle('calm', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.textContent = on ? 'play hair motion' : 'pause hair motion';
    }
    apply(false);
    b.addEventListener('click', function () { apply(b.getAttribute('aria-pressed') !== 'true'); });
  });
})();
