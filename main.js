(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;
  const canVT = !reduce && 'startViewTransition' in document;
  root.classList.toggle('vt', canVT);

  /* Run a DOM change inside a view transition, or plainly where unsupported */
  let current = null;
  const transition = (kind, change) => {
    if (!canVT) { change(); return Promise.resolve(); }
    root.dataset.vt = kind;
    const vt = current = document.startViewTransition(change);
    vt.ready.catch(() => {}); // skipped when another transition starts
    return vt.finished.catch(() => {}).then(() => { if (current === vt) delete root.dataset.vt; });
  };

  /* Hero entrance once fonts are ready (capped so it never waits long) */
  const ready = document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 700))]) : Promise.resolve();
  ready.then(() => requestAnimationFrame(() => root.classList.add('is-loaded')));

  /* Reveal on scroll */
  const revealables = document.querySelectorAll('.reveal, .reveal-img, .pipeline, .product');
  if (reduce || !hasIO) {
    revealables.forEach(el => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealables.forEach(el => io.observe(el));
  }

  /* Count-up numbers. The final value is already in the HTML. */
  if (!reduce && hasIO) {
    const run = el => {
      const end = parseFloat(el.dataset.count), dec = +(el.dataset.decimals || 0), t0 = performance.now(), dur = 1300;
      const tick = t => {
        const k = Math.min(1, (t - t0) / dur), v = end * (1 - Math.pow(1 - k, 3));
        el.textContent = v.toFixed(dec);
        if (k < 1) requestAnimationFrame(tick); else el.textContent = end.toFixed(dec);
      };
      requestAnimationFrame(tick);
    };
    const cio = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { run(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.7 });
    document.querySelectorAll('[data-count]').forEach(el => cio.observe(el));
  }

  /* Scroll: progress bar, nav state, rail fill */
  const bar = document.querySelector('.progress span');
  const nav = document.querySelector('.nav');
  const rail = document.querySelector('.rail');
  const railFill = document.querySelector('.rail__fill');
  const first = document.getElementById('pune');
  const story = [...document.querySelectorAll('.rail a')].map(a => document.querySelector(a.getAttribute('href')));
  const lastStory = story[story.length - 1];
  let lastY = scrollY, ticking = false;
  const onScroll = () => {
    const y = scrollY, max = root.scrollHeight - innerHeight;
    bar.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
    nav.classList.toggle('is-scrolled', y > 10);
    nav.classList.toggle('is-hidden', !reduce && y > 600 && y > lastY + 4 && !nav.classList.contains('is-open') && !nav.contains(document.activeElement));
    if (y < lastY - 4) nav.classList.remove('is-hidden');
    lastY = y;
    if (rail && first && lastStory) {
      const start = first.offsetTop - innerHeight * .5;
      const end = lastStory.offsetTop + lastStory.offsetHeight - innerHeight * .5;
      const p = Math.min(1, Math.max(0, (y - start) / (end - start)));
      railFill.style.setProperty('--rp', p.toFixed(4));
      rail.classList.toggle('is-visible', y > start && y < end + innerHeight * .4);
    }
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* Highlight that glides to the hovered, focused or active item */
  const glide = (list, active) => {
    list.classList.add('glide');
    const move = el => {
      list.style.setProperty('--go', el ? 1 : 0);
      if (!el) return;
      const box = list.getBoundingClientRect(), b = el.getBoundingClientRect(), edge = list.clientLeft;
      const set = (k, v) => list.style.setProperty(k, `${v - edge}px`);
      set('--gl', b.left - box.left); set('--gr', box.right - b.right);
      set('--gt', b.top - box.top); set('--gb', box.bottom - b.bottom);
    };
    const settle = () => move(active());
    addEventListener('resize', settle);
    if (document.fonts) document.fonts.ready.then(settle);
    settle();
    return { move, settle };
  };
  const navList = document.querySelector('.nav__links');
  const navItems = [...navList.querySelectorAll('a:not(.nav__cta)')];
  const navGlide = glide(navList, () => navItems.find(a => a.getAttribute('aria-current') === 'true'));
  navItems.forEach(a => {
    a.addEventListener('pointerenter', () => navGlide.move(a));
    a.addEventListener('focus', () => navGlide.move(a));
    a.addEventListener('blur', navGlide.settle);
  });
  navList.addEventListener('pointerleave', navGlide.settle);

  /* Menu on small screens */
  const menu = document.querySelector('.nav__menu');
  const setMenu = open => { nav.classList.toggle('is-open', open); menu.setAttribute('aria-expanded', open); };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  document.addEventListener('click', e => { if (!nav.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menu.focus(); }
  });

  /* Chapter links: a short directional page transition instead of a long scroll */
  document.querySelectorAll('a[href^="#"]:not(.skip)').forEach(a => a.addEventListener('click', e => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const hash = a.getAttribute('href'), target = document.querySelector(hash);
    if (!target) return;
    const tab = a.dataset.tab && document.getElementById(a.dataset.tab);
    if (tab) tab.click();
    setMenu(false);
    if (!canVT) return; // the browser follows the link as usual
    e.preventDefault();
    root.style.setProperty('--dir', target.getBoundingClientRect().top < 0 ? -1 : 1);
    transition('jump', () => {
      root.style.scrollBehavior = 'auto';
      if (location.hash !== hash) location.hash = hash; // keeps Back and keyboard focus order working
      target.scrollIntoView();
      root.style.scrollBehavior = '';
      lastY = scrollY;
      nav.classList.remove('is-hidden');
      onScroll();
    });
  }));

  /* Pipeline: replay the run when someone points at it */
  const pipe = document.querySelector('.pipeline');
  if (pipe && !reduce) {
    let done = false;
    pipe.querySelector('.pipeline__packet').addEventListener('animationend', () => { done = true; });
    pipe.addEventListener('pointerenter', e => {
      if (!done || e.pointerType === 'touch') return;
      done = false;
      pipe.classList.add('is-reset'); void pipe.offsetWidth; pipe.classList.remove('is-reset');
    });
  }

  /* Active chapter: top nav + rail */
  if (hasIO) {
    const linksFor = id => document.querySelectorAll(`.nav__links a[href="#${id}"], .rail a[href="#${id}"]`);
    const railLinks = [...document.querySelectorAll('.rail a')];
    const sections = [...new Set([...document.querySelectorAll('.nav__links a[href^="#"], .rail a')].map(a => a.getAttribute('href').slice(1)))]
      .map(id => document.getElementById(id)).filter(Boolean);
    const sio = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        document.querySelectorAll('.nav__links a[aria-current], .rail a[aria-current]').forEach(a => a.removeAttribute('aria-current'));
        linksFor(e.target.id).forEach(a => a.setAttribute('aria-current', 'true'));
        if (!navList.matches(':hover')) navGlide.settle();
        const idx = railLinks.findIndex(a => a.getAttribute('href') === '#' + e.target.id);
        railLinks.forEach((a, i) => a.classList.toggle('is-past', idx > -1 && i < idx));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => sio.observe(s));
  }

  /* Tabs (WAI-ARIA pattern: arrow keys, Home/End) */
  document.querySelectorAll('[data-tabs]').forEach(group => {
    const tabs = [...group.querySelectorAll('[role="tab"]')];
    const pill = glide(group.querySelector('.tabs__list'), () => tabs.find(t => t.getAttribute('aria-selected') === 'true'));
    const select = (tab, focus = true) => {
      tabs.forEach(t => {
        const on = t === tab;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      pill.settle();
      if (focus) tab.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t, false));
      t.addEventListener('keydown', e => {
        const map = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
        if (e.key in map) { e.preventDefault(); select(tabs[(map[e.key] + tabs.length) % tabs.length]); }
      });
    });
  });

  /* Lightbox */
  const lb = document.getElementById('lightbox');
  if (lb && typeof lb.showModal === 'function') {
    const img = lb.querySelector('img'), cap = lb.querySelector('.lightbox__cap');
    let opener = null, closing = false;
    const name = (el, on) => { el.style.viewTransitionName = on ? 'photo' : ''; };
    document.querySelectorAll('.zoom').forEach(btn => btn.addEventListener('click', () => {
      const src = btn.querySelector('img'), fc = btn.closest('figure').querySelector('figcaption');
      opener = btn;
      name(src, canVT);
      transition('photo', async () => {
        img.src = src.currentSrc || src.src; img.alt = src.alt; cap.textContent = fc ? fc.textContent : '';
        if (canVT) await img.decode().catch(() => {});
        name(src, false); name(img, canVT);
        if (!lb.open) lb.showModal();
      }).then(() => { if (!closing) name(img, false); });
    }));
    const close = () => {
      if (!lb.open || closing) return;
      closing = true;
      const src = opener.querySelector('img');
      name(img, canVT);
      transition('photo', () => { name(img, false); name(src, canVT); lb.close(); })
        .then(() => { name(src, false); closing = false; });
    };
    lb.querySelector('.lightbox__close').addEventListener('click', close);
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    lb.addEventListener('cancel', e => { e.preventDefault(); close(); });
    lb.addEventListener('close', () => opener && opener.focus({ preventScroll: true }));
  } else {
    document.querySelectorAll('.zoom').forEach(b => { b.disabled = true; b.style.cursor = 'default'; });
  }

  /* Copy email */
  const copy = document.querySelector('.copy'), status = document.getElementById('copy-status');
  if (copy && navigator.clipboard) {
    const label = copy.querySelector('.copy__txt');
    let timer;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(copy.dataset.copy);
        label.textContent = 'Copied'; copy.classList.add('is-copied'); status.textContent = 'Email address copied';
        clearTimeout(timer);
        timer = setTimeout(() => { label.textContent = 'Copy email'; copy.classList.remove('is-copied'); status.textContent = ''; }, 2000);
      } catch { /* mailto still works */ }
    });
  } else if (copy) copy.hidden = true;

  const yr = document.getElementById('year'); if (yr) yr.textContent = new Date().getFullYear();
})();
