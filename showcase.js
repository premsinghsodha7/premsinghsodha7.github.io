(() => {
  'use strict';
  const previews = [...document.querySelectorAll('[data-depth-preview]')];
  if (!previews.length) return;
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const body = document.body;
  const paused = () => quiet.matches || document.hidden || body.dataset.motion === 'paused' ||
    body.classList.contains('motion-paused') || body.classList.contains('family-quiet') || body.classList.contains('overlay-open');
  const states = previews.map(element => ({element, frame: 0, x: 0, y: 0}));
  const reset = state => {
    cancelAnimationFrame(state.frame); state.frame = 0;
    state.element.style.removeProperty('--depth-rx');
    state.element.style.removeProperty('--depth-ry');
  };
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    entry.target.classList.toggle('depth-in-view', entry.isIntersecting);
    if (!entry.isIntersecting) reset(states.find(state => state.element === entry.target));
  }), {threshold: .08});
  states.forEach(state => {
    const element = state.element;
    observer.observe(element);
    element.addEventListener('pointermove', event => {
      if (!fine.matches || paused() || event.pointerType === 'touch') return;
      const r = element.getBoundingClientRect();
      state.x = Math.max(-1, Math.min(1, (event.clientX - r.left) / r.width * 2 - 1));
      state.y = Math.max(-1, Math.min(1, (event.clientY - r.top) / r.height * 2 - 1));
      if (state.frame) return;
      state.frame = requestAnimationFrame(() => {
        state.frame = 0;
        if (paused()) return;
        element.style.setProperty('--depth-rx', `${(-state.y * 2.5).toFixed(2)}deg`);
        element.style.setProperty('--depth-ry', `${(state.x * 3).toFixed(2)}deg`);
      });
    }, {passive: true});
    element.addEventListener('pointerleave', () => reset(state));
  });
  const sync = () => { if (paused() || !fine.matches) states.forEach(reset); };
  new MutationObserver(sync).observe(body, {attributes: true, attributeFilter: ['class','data-motion']});
  quiet.addEventListener('change', sync); fine.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  addEventListener('pagehide', () => { states.forEach(reset); observer.disconnect(); });
  addEventListener('pageshow', () => states.forEach(state => observer.observe(state.element)));
})();
