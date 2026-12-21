(() => {
  'use strict';
  const scenes = [...document.querySelectorAll('.liquid-scene')];
  if (!scenes.length) return;
  const body = document.body;
  // Below-the-fold scenes stay still; content never depends on this observer.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => entry.target.classList.toggle('liquid-awake', entry.isIntersecting));
    }, { rootMargin: '60px', threshold: 0 });
    scenes.forEach(scene => observer.observe(scene));
    body.classList.add('liquid-ready');
  }
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const paused = () => quiet.matches || document.hidden || body.dataset.motion === 'paused' ||
    body.classList.contains('motion-paused') || body.classList.contains('family-quiet');
  scenes.forEach(scene => {
    let frame = 0;
    let x = 0, y = 0;
    scene.addEventListener('pointermove', event => {
      if (!fine.matches || paused() || event.pointerType === 'touch') return;
      const bounds = scene.getBoundingClientRect();
      x = ((event.clientX - bounds.left) / bounds.width - .5) * 12;
      y = ((event.clientY - bounds.top) / bounds.height - .5) * 10;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (paused()) return;
        scene.style.setProperty('--liquid-x', `${x.toFixed(1)}px`);
        scene.style.setProperty('--liquid-y', `${y.toFixed(1)}px`);
      });
    }, { passive: true });
    scene.addEventListener('pointerleave', () => {
      cancelAnimationFrame(frame); frame = 0;
      scene.style.removeProperty('--liquid-x');
      scene.style.removeProperty('--liquid-y');
    });
  });
})();
