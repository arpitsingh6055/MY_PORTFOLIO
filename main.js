(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;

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
    nav.classList.toggle('is-hidden', !reduce && y > 600 && y > lastY + 4 && !nav.contains(document.activeElement));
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
        const idx = railLinks.findIndex(a => a.getAttribute('href') === '#' + e.target.id);
        railLinks.forEach((a, i) => a.classList.toggle('is-past', idx > -1 && i < idx));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => sio.observe(s));
  }

  /* Tabs (WAI-ARIA pattern: arrow keys, Home/End) */
  document.querySelectorAll('[data-tabs]').forEach(group => {
    const tabs = [...group.querySelectorAll('[role="tab"]')];
    const select = (tab, focus = true) => {
      tabs.forEach(t => {
        const on = t === tab;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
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
    let opener = null;
    document.querySelectorAll('.zoom').forEach(btn => btn.addEventListener('click', () => {
      const src = btn.querySelector('img'), fc = btn.closest('figure').querySelector('figcaption');
      img.src = src.currentSrc || src.src; img.alt = src.alt; cap.textContent = fc ? fc.textContent : '';
      opener = btn; lb.showModal();
    }));
    lb.querySelector('.lightbox__close').addEventListener('click', () => lb.close());
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
    lb.addEventListener('close', () => opener && opener.focus());
  } else {
    document.querySelectorAll('.zoom').forEach(b => { b.disabled = true; b.style.cursor = 'default'; });
  }

  /* Copy email */
  const copy = document.querySelector('.copy'), status = document.getElementById('copy-status');
  if (copy && navigator.clipboard) {
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(copy.dataset.copy);
        copy.textContent = 'Copied'; status.textContent = 'Email address copied';
        setTimeout(() => { copy.textContent = 'Copy email'; status.textContent = ''; }, 2000);
      } catch { /* mailto still works */ }
    });
  } else if (copy) copy.hidden = true;

  const yr = document.getElementById('year'); if (yr) yr.textContent = new Date().getFullYear();
})();
