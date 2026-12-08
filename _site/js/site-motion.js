(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reveals = Array.from(document.querySelectorAll('[data-reveal]'));
  const doodles = Array.from(document.querySelectorAll('[data-scroll-doodle]'));
  const journeys = Array.from(document.querySelectorAll('[data-journey-progress]'));

  if (reduceMotion.matches) {
    reveals.forEach((element) => element.classList.add('is-visible'));
    journeys.forEach((journey) => journey.style.setProperty('--journey-progress', '1'));
    return;
  }

  document.documentElement.classList.add('has-site-motion');

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });

    reveals.forEach((element) => observer.observe(element));
  } else {
    reveals.forEach((element) => element.classList.add('is-visible'));
  }

  if (!doodles.length && !journeys.length) return;

  let ticking = false;

  function updateMotion() {
    const viewportHeight = window.innerHeight || document.documentElement.clientHeight;

    doodles.forEach((element) => {
      const rect = element.getBoundingClientRect();
      const speed = Number(element.dataset.scrollSpeed || 10);
      const progress = (rect.top + rect.height / 2 - viewportHeight / 2) / viewportHeight;
      const offset = Math.max(-speed, Math.min(speed, progress * speed));
      element.style.setProperty('--scroll-offset', `${offset.toFixed(2)}px`);
    });

    journeys.forEach((journey) => {
      if (!journey.getClientRects().length) return;
      const rect = journey.getBoundingClientRect();
      const start = viewportHeight * 0.62;
      const distance = Math.max(rect.height + viewportHeight * 0.28, 1);
      const progress = Math.max(0, Math.min(1, (start - rect.top) / distance));
      journey.style.setProperty('--journey-progress', progress.toFixed(3));

      journey.querySelectorAll('li').forEach((item) => {
        const itemRect = item.getBoundingClientRect();
        item.classList.toggle('is-passed', itemRect.top < viewportHeight * 0.58);
      });
    });

    ticking = false;
  }

  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateMotion);
  }

  updateMotion();
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  document.addEventListener('click', (event) => {
    if (event.target.closest('.ab-tab')) window.requestAnimationFrame(updateMotion);
  });
})();
