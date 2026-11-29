(() => {
  const button = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.site-nav');
  if (!button || !nav) return;
  const closeMenu = () => {
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'メニューを開く');
    nav.classList.remove('is-open');
  };
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    nav.classList.toggle('is-open', open);
  });
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });
  document.addEventListener('click', event => {
    if (!nav.contains(event.target) && !button.contains(event.target)) closeMenu();
  });
})();


// Preserve the six-month arrow’s existing one-shot timing.
(() => {
  if (!('IntersectionObserver' in window) ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const groups = document.querySelectorAll('.flow-grid');
  if (!groups.length) return;
  const visibleRatio = .18;
  const bottomInset = Math.min(96, Math.round(window.innerHeight * .12));
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({isIntersecting, intersectionRatio, target}) => {
      if (!isIntersecting || intersectionRatio < visibleRatio) return;
      target.classList.remove('is-motion-pending');
      target.classList.add('is-in-view');
      observer.unobserve(target);
    });
  }, {rootMargin: '0px 0px -' + bottomInset + 'px 0px', threshold: visibleRatio});
  groups.forEach(target => {
    target.classList.add('is-motion-pending');
    observer.observe(target);
  });
})();

// The other accents now follow scroll position along the lower half of the screen.
(() => {
  if (!window.requestAnimationFrame ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const selector = '#services .services-intro';
  const targets = Array.from(document.querySelectorAll(selector), el => ({
    el, progress: 0,
    property: el.classList.contains('features-grid') ? '--machika-group-progress' : '--machika-progress'
  }));
  if (!targets.length) return;
  let frame = 0;

  function update() {
    frame = 0;
    const height = window.innerHeight;
    if (!height) return;
    const start = height * .73;
    const finish = height * .50;
    // Cap the offset on tall grids so the first visible items guide the timing.
    const next = targets.map(({el, progress}) => {
      if (progress === 1) return 1;
      const rect = el.getBoundingClientRect();
      const anchor = rect.top + Math.min(rect.height * .5, height * .16);
      return Math.max(progress, Math.min(1, (start - anchor) / (start - finish)));
    });

    let pending = false;
    targets.forEach((target, i) => {
      const {el, progress, property} = target;
      if (progress === 1) return;
      const p = next[i];
      target.progress = p;
      if (p >= 1) {
        el.classList.remove('is-scroll-motion');
        el.style.removeProperty(property);
        return;
      }
      pending = true;
      // Smooth the endpoints while staying tied to the user’s scroll.
      const eased = p * p * (3 - 2 * p);
      el.style.setProperty(property, eased.toFixed(5));
      el.classList.add('is-scroll-motion');
    });
    if (!pending) {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('pageshow', schedule);
      window.removeEventListener('load', schedule);
    }
  }

  function schedule() {
    if (!frame) frame = window.requestAnimationFrame(update);
  }

  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  window.addEventListener('load', schedule, {once: true});
  schedule();
})();

// Start the logo and portrait slide earlier, without changing its duration.
(() => {
  if (!window.requestAnimationFrame ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;

  const pending = new Set(document.querySelectorAll('#about .about-photo'));
  if (!pending.size) return;
  for (const el of pending) el.classList.add('is-settle-pending');
  let frame = 0;

  function checkPosition() {
    frame = 0;
    const height = window.innerHeight;
    if (!height) return;
    // Measure the stationary wrapper, not the children that move.
    const ready = [...pending].filter(el => {
      const rect = el.getBoundingClientRect();
      const anchor = rect.top + Math.min(rect.height * .5, height * .16);
      return rect.bottom > 0 && anchor <= height * .73;
    });
    for (const el of ready) {
      // V38 — logos rise column by column (row by row when there is one column).
      if (el.matches('#works .client-grid')) {
        const cards = [...el.querySelectorAll(':scope > .client-card')];
        const lefts = [...new Set(cards.map(c => Math.round(c.offsetLeft)))].sort((x, y) => x - y);
        const tops = [...new Set(cards.map(c => Math.round(c.offsetTop)))].sort((x, y) => x - y);
        cards.forEach(card => {
          const step = lefts.length > 1
            ? lefts.indexOf(Math.round(card.offsetLeft))
            : tops.indexOf(Math.round(card.offsetTop));
          card.style.setProperty('--settle-delay', (step * 0.35) + 's');
        });
      }
      el.classList.remove('is-settle-pending');
      el.classList.add('is-settle-playing');
      pending.delete(el);
    }
    if (!pending.size) {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('load', schedule);
      window.removeEventListener('pageshow', schedule);
    }
  }

  function schedule() {
    if (!frame) frame = window.requestAnimationFrame(checkPosition);
  }
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule, {once: true});
  window.addEventListener('pageshow', schedule);
  schedule();
})();

// V35 — count consultation button clicks in Google Analytics.
(() => {
  document.addEventListener('click', event => {
    const link = event.target.closest('[data-cta]');
    if (!link || typeof window.gtag !== 'function') return;
    window.gtag('event', 'cta_click', {cta_position: link.dataset.cta});
  });
})();

// V36 — the three feature cards appear one after another.
(() => {
  const grid = document.querySelector('.features-grid');
  if (!grid || !('IntersectionObserver' in window) ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const cards = Array.from(grid.querySelectorAll('.feature-card'));
  grid.classList.add('is-reveal-ready');
  const observer = new IntersectionObserver(entries => {
    const shown = entries
      .filter(entry => entry.isIntersecting)
      .map(entry => entry.target)
      .sort((a, b) => cards.indexOf(a) - cards.indexOf(b));
    shown.forEach((card, i) => {
      card.style.setProperty('--reveal-delay', (i * 0.3) + 's');
      card.classList.add('is-revealed');
      observer.unobserve(card);
    });
  }, {rootMargin: '0px 0px -12% 0px', threshold: 0.2});
  cards.forEach(card => observer.observe(card));
})();

// V43 — client logos flow sideways; the button (and hover) pauses them.
(() => {
  const marquee = document.querySelector('[data-marquee]');
  if (!marquee) return;
  const list = marquee.querySelector('.client-marquee-list');
  const button = marquee.querySelector('.client-marquee-toggle');
  const label = marquee.querySelector('.client-marquee-toggle-label');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { marquee.classList.add('is-static'); if (button) button.hidden = true; return; }
  const setSpeed = () => {
    // about 45px per second, whatever the screen width
    marquee.style.setProperty('--marquee-duration', Math.max(20, list.scrollWidth / 45) + 's');
  };
  setSpeed();
  window.addEventListener('resize', setSpeed, {passive: true});
  if (button) button.addEventListener('click', () => {
    const paused = marquee.classList.toggle('is-paused');
    button.setAttribute('aria-pressed', String(paused));
    label.textContent = paused ? '再生' : '一時停止';
  });
})();
