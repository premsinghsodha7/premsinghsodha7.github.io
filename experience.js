(() => {
  'use strict';
  if (!document.body.classList.contains('social')) return;
  const body = document.body;
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const sections = [...document.querySelectorAll('main > section')];
  const revealItems = [...document.querySelectorAll('.personal-about-grid > div, .personal-lab-spotlight .wrap > div, .conversation-card, .personal-toolbelt, .activity-item, .contact-invitation > div')];
  const enabled = () => !quiet.matches && body.dataset.motion !== 'paused';
  body.classList.add('experience-ready');
  setTimeout(() => body.classList.add('experience-intro-done'), 1700);
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('is-in-view'); reveal.unobserve(entry.target);
    }
  }, { threshold: .08, rootMargin: '0px 0px -25px 0px' });
  revealItems.forEach((item, i) => {
    item.style.setProperty('--reveal-delay', `${(i % 3) * 85}ms`);
    item.classList.add('journey-reveal');
    if (enabled()) reveal.observe(item); else item.classList.add('is-in-view');
  });
  const activeLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  const sectionObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle('scene-resting', !entry.isIntersecting);
      if (!entry.isIntersecting || !entry.target.id) continue;
      const link = activeLinks.find(item => item.hash === `#${entry.target.id}`);
      if (link) activeLinks.forEach(item => {
        const active = item === link;
        item.classList.toggle('section-current', active);
        if (active) item.setAttribute('aria-current', 'location'); else item.removeAttribute('aria-current');
      });
    }
  }, { rootMargin: '-12% 0px -20% 0px', threshold: .05 });
  sections.forEach(section => sectionObserver.observe(section));
  function revealForQuietMode() {
    if (enabled()) return;
    revealItems.forEach(item => { item.classList.add('is-in-view'); reveal.unobserve(item); });
  }
  addEventListener('prem-motion-change', revealForQuietMode);
  quiet.addEventListener('change', revealForQuietMode);
  const syncVisibility = () => body.classList.toggle('experience-sleeping', document.hidden);
  document.addEventListener('visibilitychange', syncVisibility);
  syncVisibility();
})();
