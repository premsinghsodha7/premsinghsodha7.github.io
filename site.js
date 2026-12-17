(() => {
  'use strict';
  const root = document.documentElement;
  const body = document.body;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const motionButton = document.querySelector('.motion-toggle');
  const forceQuiet = new URLSearchParams(location.search).get('motion') === 'off';
  let paused = preference.matches || forceQuiet;
  try { const saved = sessionStorage.getItem('prem-motion-paused'); if (saved !== null && !preference.matches && !forceQuiet) paused = saved === 'true'; } catch {}
  function setMotion(value, persist = false) {
    paused = value;
    body.classList.toggle('motion-paused', paused);
    body.dataset.motion = paused ? 'paused' : 'playing';
    if (motionButton) {
      motionButton.querySelector('.motion-label').textContent = paused ? 'Play motion' : 'Pause motion';
      motionButton.querySelector('.motion-icon').textContent = paused ? '▷' : 'Ⅱ';
      motionButton.setAttribute('aria-label', paused ? 'Play motion' : 'Pause motion');
    }
    if (persist) { try { sessionStorage.setItem('prem-motion-paused', String(paused)); } catch {} }
    if (paused) document.querySelectorAll('[data-tilt]').forEach(el => { el.style.removeProperty('--tilt-x'); el.style.removeProperty('--tilt-y'); });
    dispatchEvent(new CustomEvent('prem-motion-change', { detail: { paused } }));
  }
  setMotion(paused);
  motionButton?.addEventListener('click', () => setMotion(!paused, true));
  preference.addEventListener('change', event => setMotion(event.matches));
  const menu = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#nav-links');
  function closeMenu() { menu?.setAttribute('aria-expanded', 'false'); nav?.classList.remove('open'); }
  menu?.addEventListener('click', () => { const open = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', String(open)); nav?.classList.toggle('open', open); });
  nav?.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') { closeMenu(); menu.focus(); } });
  document.addEventListener('click', event => { if (nav?.classList.contains('open') && !event.target.closest('nav')) closeMenu(); });
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(other => { other.classList.toggle('active', other === button); other.setAttribute('aria-pressed', String(other === button)); });
    let visible = 0;
    document.querySelectorAll('[data-category]').forEach(card => {
      card.hidden = filter !== 'all' && !card.dataset.category.split(/\s+/).includes(filter);
      if (!card.hidden) { visible++; card.classList.remove('reveal-pending'); }
    });
    const count = document.querySelector('.filter-note');
    if (count) count.textContent = `${visible} ${visible === 1 ? 'project' : 'projects'}`;
    dispatchEvent(new Event('prem-layout-change'));
  }));
  body.dataset.aiStep = 'context';
  document.querySelectorAll('button[data-ai-step]').forEach(button => button.addEventListener('click', () => {
    const step = button.dataset.aiStep;
    body.dataset.aiStep = step;
    document.querySelectorAll('button[data-ai-step]').forEach(other => {
      const selected = other === button;
      other.classList.toggle('active', selected);
      other.setAttribute('aria-pressed', String(selected));
    });
    document.querySelectorAll('[data-ai-panel]').forEach(panel => { panel.hidden = panel.dataset.aiPanel !== step; });
    dispatchEvent(new CustomEvent('prem-ai-step-change', { detail: { step } }));
    dispatchEvent(new Event('prem-layout-change'));
  }));
  const assembly = document.querySelector('.assembly-toggle');
  body.dataset.assembly = 'exploded';
  assembly?.addEventListener('click', () => {
    const exploded = body.dataset.assembly !== 'exploded';
    body.dataset.assembly = exploded ? 'exploded' : 'assembled';
    assembly.textContent = exploded ? 'Assemble device' : 'Explore layers';
    dispatchEvent(new CustomEvent('prem-assembly-change', { detail: { exploded } }));
  });
  // Pointer motion is deliberately absent on touch and reduced-motion surfaces.
  document.querySelectorAll('[data-tilt]').forEach(element => {
    let pointerFrame = 0;
    element.addEventListener('pointermove', event => {
      if (paused || preference.matches || !finePointer.matches || event.pointerType === 'touch' || pointerFrame) return;
      pointerFrame = requestAnimationFrame(() => {
        pointerFrame = 0;
        const box = element.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;
        const y = (event.clientY - box.top) / box.height;
        element.style.setProperty('--tilt-x', `${((.5 - y) * 6).toFixed(2)}deg`);
        element.style.setProperty('--tilt-y', `${((x - .5) * 8).toFixed(2)}deg`);
        element.style.setProperty('--pointer-x', `${(x * 100).toFixed(1)}%`);
        element.style.setProperty('--pointer-y', `${(y * 100).toFixed(1)}%`);
      });
    }, { passive: true });
    element.addEventListener('pointerleave', () => {
      if (pointerFrame) cancelAnimationFrame(pointerFrame);
      pointerFrame = 0;
      element.style.removeProperty('--tilt-x'); element.style.removeProperty('--tilt-y');
    });
  });
  const movingVisuals = new Set();
  const visualObserver = new IntersectionObserver(entries => entries.forEach(entry => entry.isIntersecting ? movingVisuals.add(entry.target) : movingVisuals.delete(entry.target)), { rootMargin: '100px' });
  document.querySelectorAll('.project-visual').forEach(el => visualObserver.observe(el));
  let scrollFrame = 0;
  function updateScroll() {
    scrollFrame = 0;
    const travel = document.documentElement.scrollHeight - innerHeight;
    root.style.setProperty('--reading-progress', travel > 0 ? String(scrollY / travel) : '0');
    if (paused || preference.matches) return;
    movingVisuals.forEach(el => {
      const box = el.getBoundingClientRect();
      const progress = Math.max(-1, Math.min(1, (innerHeight / 2 - box.top - box.height / 2) / innerHeight));
      el.style.setProperty('--local-progress', progress.toFixed(3));
    });
  }
  function scheduleScroll() { if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll); }
  addEventListener('scroll', scheduleScroll, { passive: true });
  addEventListener('resize', scheduleScroll, { passive: true });
  addEventListener('prem-layout-change', scheduleScroll);
  scheduleScroll();
  if ('IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.remove('reveal-pending'); reveal.unobserve(entry.target); }
    }), { threshold: .06 });
    if (!preference.matches && !paused) {
      body.classList.add('motion-enabled');
      document.querySelectorAll('.reveal').forEach(el => { el.classList.add('reveal-pending'); reveal.observe(el); });
    }
  }
  // Live statuses are optional enhancement. The verified state remains when API access is unavailable.
  async function refreshStatuses() {
    const badges = [...document.querySelectorAll('[data-pr]')];
    const results = await Promise.allSettled(badges.map(async badge => {
      const [repo, number] = badge.dataset.pr.split('#');
      const key = `prem-pr-${repo}-${number}`;
      let cached; try { cached = JSON.parse(sessionStorage.getItem(key)); } catch {}
      let state;
      if (cached && Date.now() - cached.at < 900000) state = cached.state || cached.data?.state;
      else {
        const response = await fetch(`https://api.github.com/repos/${repo}/pulls/${number}`, { signal: AbortSignal.timeout(5000), headers: { Accept: 'application/vnd.github+json' } });
        if (!response.ok) return false;
        const raw = await response.json();
        if (raw.user?.login !== 'premsinghsodha7') return false;
        state = raw.merged_at ? 'merged' : raw.state;
        try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), state })); } catch {}
      }
      if (!['open', 'closed', 'merged'].includes(state)) return false;
      badge.classList.remove('open', 'closed', 'merged'); badge.classList.add(state);
      badge.textContent = state === 'merged' ? 'Merged' : state === 'open' ? 'Open PR' : 'Closed';
      badge.title = 'Current status from GitHub';
      return true;
    }));
    if (results.length && results.every(result => result.status === 'fulfilled' && result.value)) {
      document.querySelectorAll('.contribution-date').forEach(el => { el.textContent = 'Status refreshed from GitHub'; });
    }
  }
  refreshStatuses().catch(() => {});
})();
