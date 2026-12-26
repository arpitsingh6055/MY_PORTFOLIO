/* Everything here is an enhancement: the pages read in full without it. */
{
  const head = document.querySelector('.head');
  if (head) {
    const paint = () => head.classList.toggle('is-solid', scrollY > 40);
    addEventListener('scroll', paint, { passive: true });
    paint();
  }

  /* Referral Scout: one job, five screens */
  document.querySelectorAll('.journey').forEach(journey => {
    const steps = [...journey.querySelectorAll('[data-step]')];
    const screens = [...journey.querySelectorAll('.journey__screen img')];
    steps.forEach((step, n) => step.addEventListener('click', () => {
      steps.forEach((s, k) => s.setAttribute('aria-pressed', String(k === n)));
      screens.forEach((s, k) => { s.hidden = k !== n; });
    }));
  });

  /* Teleprompter: your screen, or what viewers receive */
  const share = document.querySelector('.share');
  if (share) {
    const buttons = [...share.querySelectorAll('.share__switch button')];
    const caption = share.querySelector('[data-caption]');
    buttons.forEach(button => button.addEventListener('click', () => {
      const viewer = button.dataset.view === 'viewer';
      share.classList.toggle('is-viewer', viewer);
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
      caption.textContent = viewer ? caption.dataset.viewer : caption.dataset.mine;
    }));
  }

  /* Photo lightbox */
  const box = document.querySelector('.lightbox');
  if (box && box.showModal) {
    const img = new Image(), cap = box.querySelector('p');
    cap.before(img);
    document.querySelectorAll('.photos button').forEach(button => button.addEventListener('click', () => {
      const source = button.querySelector('img');
      img.src = source.currentSrc || source.src;
      img.alt = source.alt;
      cap.textContent = button.parentElement.querySelector('figcaption').textContent;
      box.showModal();
    }));
    box.addEventListener('click', event => { if (event.target !== img) box.close(); });
  }

  /* Copy email */
  const copy = document.querySelector('[data-copy]');
  if (copy) {
    copy.hidden = !navigator.clipboard;
    copy.addEventListener('click', async () => {
      let said = 'Email copied';
      try { await navigator.clipboard.writeText(copy.dataset.copy); } catch { said = 'Copy failed, please select it'; }
      copy.textContent = said;
      setTimeout(() => { copy.textContent = 'Copy email'; }, 2400);
    });
  }

  /* SheCare's estimate for 3 to 6 cycles, ported from app/lib/cycle_engine.dart:
     the median cycle, a range that widens with the spread, and no date at all
     when the spread is over 20 days. */
  const est = document.querySelector('.est');
  if (est) {
    const inputs = [...est.querySelectorAll('input')];
    const presets = [...est.querySelectorAll('[data-cycles]')];
    const big = est.querySelector('strong'), why = est.querySelector('.est__out p');
    const estimate = cycles => {
      const s = [...cycles].sort((a, b) => a - b), n = s.length, m = n >> 1;
      const spread = s[n - 1] - s[0];
      if (spread > 20) return { spread };
      const median = n % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
      const half = Math.min(10, Math.max(2, Math.round((n >= 6 ? 1.5 : 2) + 0.2 * spread)));
      return { spread, median, half };
    };
    const draw = () => {
      const cycles = inputs.map(i => +i.value);
      inputs.forEach(i => {
        i.closest('label').querySelector('.est__days').textContent = `${i.value} days`;
        i.setAttribute('aria-valuetext', `${i.value} days`);
      });
      presets.forEach(p => p.setAttribute('aria-pressed', String(p.dataset.cycles === cycles.join())));
      const { spread, median, half } = estimate(cycles);
      const days = `${spread} day${spread === 1 ? '' : 's'}`;
      big.textContent = median ? `Day ${median - half} to day ${median + half}` : 'No estimate right now';
      why.textContent = median
        ? `The middle cycle is ${median} days. The cycles differ by ${days}, so the range is ${half} days either side.`
        : `These cycles differ by ${days}. Over 20, SheCare shows no date and says why.`;
    };
    inputs.forEach(i => i.addEventListener('input', draw));
    presets.forEach(p => p.addEventListener('click', () => {
      p.dataset.cycles.split(',').forEach((v, k) => { inputs[k].value = v; });
      draw();
    }));
    draw();
  }
}
