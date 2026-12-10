(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bold = true;

  // see all / see less
  document.querySelectorAll('.seeall').forEach((btn) => {
    const list = document.getElementById(btn.getAttribute('aria-controls'));
    btn.addEventListener('click', () => {
      const from = list.offsetHeight;
      const open = list.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
      btn.textContent = open ? 'see less' : btn.dataset.more;
      if (bold && !calm) {
        list.animate([{ height: from + 'px', overflow: 'hidden' }, { height: list.offsetHeight + 'px', overflow: 'hidden' }], { duration: 250, easing: 'ease-out' });
      }
    });
  });

  // phase tabs (version 2)
  const tabs = [...document.querySelectorAll('[role=tab]')];
  const select = (tab) => tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).classList.toggle('off', !on);
  });
  tabs.forEach((t, i) => {
    t.tabIndex = t.getAttribute('aria-selected') === 'true' ? 0 : -1;
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (ev) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
      if (!step) return;
      ev.preventDefault();
      const next = tabs[(i + step + tabs.length) % tabs.length];
      select(next);
      next.focus();
    });
  });

  // highlight the current index tab (version 2)
  const links = [...document.querySelectorAll('.rail a')];
  if (!links.length) return;
  const targets = links.map((a) => document.getElementById(a.hash.slice(1)));
  const mark = () => {
    let now = 0;
    targets.forEach((el, i) => { if (el && el.getBoundingClientRect().top < innerHeight * 0.4) now = i; });
    links.forEach((a, i) => (i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    // on phones the tabs are one scrolling row: keep the current one in view
    const row = links[0].closest('ul');
    if (row.scrollWidth > row.clientWidth) row.scrollLeft += links[now].getBoundingClientRect().left - row.getBoundingClientRect().left;
  };
  addEventListener('scroll', mark, { passive: true });
  mark();
})();

// version 3: thin reading-progress thread
(() => {
  const bar = document.querySelector('.progress span');
  if (!bar) return;
  const draw = () => {
    const room = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${room > 0 ? Math.min(1, scrollY / room) : 0})`;
  };
  addEventListener('scroll', draw, { passive: true });
  addEventListener('resize', draw);
  draw();
})();
