(function () {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealSelector = [
    '.intro-label', '.intro-copy', '.section-heading', '.dish-card', '.category-card',
    '.offer-image', '.offer-copy', '.visit-info', '.hours-card', '.page-heading',
    '.menu-controls', '.category-filters', '.qr-panel', '.cart-panel', '.checkout-panel',
    '.confirmation', '.auth-card', '.admin-topbar', '.stat-card', '.admin-panel'
  ].join(',');

  document.querySelectorAll('.main-nav a[href]').forEach((link) => {
    const destination = new URL(link.href, window.location.href);
    if (destination.pathname === window.location.pathname && destination.hash === window.location.hash) {
      link.classList.add('is-current');
    }
  });

  if (!reducedMotion) {
    document.documentElement.classList.add('reveal-ready');
    const loader = document.createElement('div');
    loader.className = 'motion-loader';
    loader.setAttribute('aria-hidden', 'true');
    loader.innerHTML = '<div class="motion-loader__inner"><div class="motion-loader__mark">S</div><div class="motion-loader__ring"></div><span class="motion-loader__wordmark">SNOWY</span><span class="motion-loader__caption">A LITTLE MAGIC, SERVED DAILY</span></div>';
    document.body.prepend(loader);

    const progress = document.createElement('div');
    progress.className = 'scroll-progress';
    progress.setAttribute('aria-hidden', 'true');
    progress.innerHTML = '<div class="scroll-progress__bar"></div>';
    document.body.append(progress);

    const bar = progress.firstElementChild;
    const hero = document.querySelector('.hero');
    const heroImage = hero?.querySelector('.hero-image');
    const useParallax = window.matchMedia('(min-width: 760px)').matches && Boolean(heroImage);
    let ticking = false;
    const updateProgress = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const amount = scrollable > 0 ? window.scrollY / scrollable : 0;
      bar.style.transform = `scaleX(${Math.max(0, Math.min(1, amount))})`;
      if (useParallax) {
        const bounds = hero.getBoundingClientRect();
        const offset = Math.max(-12, Math.min(12, (window.innerHeight / 2 - bounds.top - bounds.height / 2) * .025));
        heroImage.style.setProperty('--hero-parallax', `${offset.toFixed(2)}px`);
      }
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateProgress);
    }, { passive: true });
    updateProgress();

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });

      const observe = (element) => {
        element.classList.add('reveal');
        if (element.matches('.intro-label,.offer-image')) element.dataset.reveal = 'left';
        else if (element.matches('.intro-copy,.offer-copy')) element.dataset.reveal = 'right';
        observer.observe(element);
      };
      const observeReveals = (root) => {
        if (root.matches?.(revealSelector)) observe(root);
        root.querySelectorAll?.(revealSelector).forEach(observe);
      };
      observeReveals(document);
      const mutations = new MutationObserver((records) => {
        records.forEach((record) => record.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) observeReveals(node);
        }));
      });
      mutations.observe(document.body, { childList: true, subtree: true });
      window.SnowyMotion = { reveal: observeReveals };
    }

    document.addEventListener('DOMContentLoaded', () => {
      window.requestAnimationFrame(() => loader.classList.add('is-hidden'));
      window.setTimeout(() => loader.remove(), 900);
    }, { once: true });
  }

  document.addEventListener('click', (event) => {
    const count = event.target.closest('.quick-add');
    if (!count) return;
    count.classList.remove('is-adding');
    window.requestAnimationFrame(() => count.classList.add('is-adding'));
  });
  document.addEventListener('click', (event) => {
    const filter = event.target.closest('.filter-chip');
    if (!filter) return;
    const grid = document.querySelector('.menu-grid');
    if (!grid) return;
    grid.classList.add('is-filtering');
    window.setTimeout(() => grid.classList.remove('is-filtering'), 190);
  });
  document.addEventListener('snowy:cart-updated', () => {
    document.querySelectorAll('.cart-count').forEach((badge) => {
      badge.classList.remove('is-popping');
      window.requestAnimationFrame(() => badge.classList.add('is-popping'));
    });
  });
})();
