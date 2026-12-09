/* Sample wig-care tracker. Sample data only, kept in page memory, nothing stored or sent. */
(function () {
  var steps = ['dropped off', 'being washed', 'drying', 'ready for pickup'];
  var tips = [
    'Let your wig air dry on a stand. Heat is the quickest way to dull the fibre.',
    'Brush from the ends up, a little at a time, with a wide tooth comb.',
    'Cool water and a little conditioner mid length to ends keeps it soft.'
  ];
  var tipAt = 0;

  function mount(root) {
    var state = { tab: 'home', step: 1 };
    var ids = 'p' + Math.random().toString(36).slice(2, 7);

    root.innerHTML =
      '<div class="phone" role="group" aria-label="Sample wig care app, not real">' +
        '<div class="phone-screen">' +
          '<div class="phone-top"><b>your wig</b><span>sample client</span></div>' +
          '<div class="phone-body" id="' + ids + '-body" role="tabpanel" aria-live="polite"></div>' +
          '<div class="tabbar" role="tablist" aria-label="App sections">' +
            '<button role="tab" data-tab="home" aria-selected="true">home</button>' +
            '<button role="tab" data-tab="care" aria-selected="false">care</button>' +
            '<button role="tab" data-tab="book" aria-selected="false">book</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<p class="phone-note small">Sample data only. Tap the tabs and the button.</p>';

    var body = root.querySelector('.phone-body');
    var tabs = root.querySelectorAll('[role=tab]');

    function stepList() {
      return '<ul class="steps">' + steps.map(function (s, i) {
        var c = i < state.step ? 'done' : (i === state.step ? 'now' : '');
        return '<li class="' + c + '">' + s + (i === state.step ? ' (right now)' : '') + '</li>';
      }).join('') + '</ul>';
    }

    function render() {
      if (state.tab === 'home') {
        var ready = state.step === steps.length - 1;
        body.innerHTML =
          '<div class="pcard dark"><img src="/caitie/assets/wigs-collage.jpg" alt="">' +
          '<h4>shoulder length, human hair</h4><p>Wash, condition and style. Dropped off Wednesday.</p></div>' +
          '<div class="pcard"><h4>' + (ready ? 'ready for you' : 'where it is') + '</h4>' + stepList() + '</div>' +
          '<button class="pbtn ghost" data-next>' + (ready ? 'start over (demo)' : 'move to next step (demo)') + '</button>';
      } else if (state.tab === 'care') {
        body.innerHTML =
          '<div class="pcard"><h4>next wash</h4><p>in about 9 days. We will remind you the day before.</p></div>' +
          '<div class="pcard"><h4>next visit</h4><p>Friday 14th, 2 pm. A short restyle.</p></div>' +
          '<div class="pcard"><h4>tip of the week</h4><p>' + tips[tipAt] + '</p></div>' +
          '<button class="pbtn ghost" data-tip>another tip</button>';
      } else {
        body.innerHTML =
          '<div class="pcard"><h4>book again</h4><p>Pick the wig, the length and any extras, and we will plan the right amount of time.</p></div>' +
          '<a class="pbtn" href="/caitie/booking">open the booking idea</a>' +
          '<p class="small" style="margin-top:.8rem">The tips here are a draft for Caitie to correct.</p>';
      }
    }

    root.addEventListener('click', function (e) {
      var t = e.target.closest('[data-tab]');
      if (t) {
        state.tab = t.getAttribute('data-tab');
        tabs.forEach(function (b) { b.setAttribute('aria-selected', b === t ? 'true' : 'false'); });
        render();
        return;
      }
      if (e.target.closest('[data-next]')) {
        state.step = state.step >= steps.length - 1 ? 0 : state.step + 1;
        render();
      }
      if (e.target.closest('[data-tip]')) {
        tipAt = (tipAt + 1) % tips.length;
        render();
      }
    });
    render();
  }

  document.querySelectorAll('[data-phone]').forEach(mount);
})();
