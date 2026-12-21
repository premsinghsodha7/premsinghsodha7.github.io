(() => {
  'use strict';
  const hero = document.querySelector('.cinema-hero');
  if (!hero) return;
  const syncVisibility = () => hero.classList.toggle('cinema-hidden', document.hidden);
  document.addEventListener('visibilitychange', syncVisibility);
  syncVisibility();
  const observer = new IntersectionObserver(([entry]) => {
    hero.classList.toggle('cinema-resting', !entry.isIntersecting);
  }, {threshold: 0});
  observer.observe(hero);
})();
