(() => {
  'use strict';
  // Preserve deep links when their destination is inside an expandable section.
  function revealDestination() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const target = id && document.getElementById(id);
    if (!target) return;
    if (target.closest('[data-category]')?.hidden) document.querySelector('[data-filter=all]')?.click();
    let opened = false;
    for (let node = target; node; node = node.parentElement) {
      if (node.tagName === 'DETAILS' && !node.open) { node.open = true; opened = true; }
    }
    if (opened) requestAnimationFrame(() => target.scrollIntoView({block:'start',behavior:'instant'}));
  }
  addEventListener('hashchange', revealDestination);
  revealDestination();
  // Filtering still searches the full collection, including initially tucked-away cards.
  const more = document.getElementById('more-mobile-projects');
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    if (!more) return;
    const matches = [...more.querySelectorAll('[data-category]')].filter(card => !card.hidden).length;
    more.hidden = matches === 0;
    if (matches && button.dataset.filter !== 'all') more.open = true;
    const count = more.querySelector('summary small');
    if (count) count.textContent = `${matches} more ${matches === 1 ? 'project' : 'projects'}`;
    dispatchEvent(new Event('prem-layout-change'));
  }));
  if (document.body.classList.contains('portfolio')) {
    const links = [...document.querySelectorAll('.nav-links a[href^="#"]')];
    const sections = links.map(link => document.getElementById(link.hash.slice(1))).filter(Boolean);
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(link => {
        const selected = link.hash === `#${entry.target.id}`;
        link.classList.toggle('section-current', selected);
        if (selected) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current');
      });
    }), {rootMargin:'-15% 0px -55% 0px',threshold:0});
    sections.forEach(section => observer.observe(section));
  }
})();
