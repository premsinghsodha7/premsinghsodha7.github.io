(() => {
  'use strict';
  const body=document.body,header=document.querySelector('.family-header');if(!header)return;
  const quiet=matchMedia('(prefers-reduced-motion: reduce)');
  const switchers=[...document.querySelectorAll('.site-switcher')];
  function closeSwitchers(){switchers.forEach(item=>{item.open=false;});}
  document.addEventListener('click',event=>{if(!event.target.closest('.site-switcher'))closeSwitchers();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){const open=switchers.find(item=>item.open);closeSwitchers();open?.querySelector('summary')?.focus();}});
  switchers.forEach(item=>item.addEventListener('click',event=>{if(event.target.closest('a'))item.open=false;}));
  let frame;
  function update(){frame=undefined;header.classList.toggle('is-scrolled',scrollY>24);const max=document.documentElement.scrollHeight-innerHeight;header.style.setProperty('--family-progress',String(max>0?Math.min(1,scrollY/max):0));}
  addEventListener('scroll',()=>{if(frame===undefined)frame=requestAnimationFrame(update);},{passive:true});addEventListener('resize',update);update();
  const cards=[...document.querySelectorAll('.product-card')];
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{entry.target.classList.toggle('product-visible',entry.isIntersecting);if(entry.isIntersecting)entry.target.classList.add('product-revealed');}),{threshold:.08});
  cards.forEach((card,index)=>{card.style.setProperty('--product-delay',`${index%2*110}ms`);if(!quiet.matches && body.dataset.motion!=='paused')card.classList.add('product-reveal');observer.observe(card);});
  function revealQuiet(){if(quiet.matches || body.dataset.motion==='paused')cards.forEach(card=>card.classList.add('product-revealed'));}
  quiet.addEventListener('change',revealQuiet);addEventListener('prem-motion-change',revealQuiet);
  const motion=document.querySelector('[data-family-motion-toggle]');
  if(motion){let paused=quiet.matches;try{paused ||= sessionStorage.getItem('prem-motion-paused')==='true';}catch{}const apply=()=>{body.classList.toggle('family-quiet',paused);body.dataset.motion=paused?'paused':'playing';motion.textContent=paused?'Play motion':'Pause motion';motion.title=motion.textContent;motion.setAttribute('aria-label',motion.textContent);motion.setAttribute('aria-pressed',String(paused));};apply();motion.addEventListener('click',()=>{paused=!paused;apply();try{sessionStorage.setItem('prem-motion-paused',String(paused));}catch{}});quiet.addEventListener('change',event=>{paused=event.matches;apply();});}
  const menu=document.querySelector('[data-family-menu]'),panel=document.querySelector('.family-menu-panel');
  const closeMenu=()=>{menu?.setAttribute('aria-expanded','false');panel?.classList.remove('is-open');};
  switchers.forEach(item=>item.addEventListener('toggle',()=>{
    if(!item.open)return;
    closeMenu();
    document.querySelector('.menu-toggle')?.setAttribute('aria-expanded','false');
    document.querySelector('#nav-links')?.classList.remove('open');
  }));
  menu?.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));panel?.classList.toggle('is-open',open);});
  panel?.addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
  document.addEventListener('click',event=>{if(!event.target.closest('[data-family-menu]') && !event.target.closest('.family-menu-panel'))closeMenu();});
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();});
  const visibility=()=>body.classList.toggle('family-page-hidden',document.hidden);document.addEventListener('visibilitychange',visibility);visibility();
})();
