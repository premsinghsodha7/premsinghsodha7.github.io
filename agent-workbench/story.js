(() => {
  const buttons = [...document.querySelectorAll('[data-journey-step]')];
  if (!buttons.length) return;
  const stories = [
    ['STEP 01 / DEFINE', 'Give the work a destination.', 'Describe the outcome, audience, constraints, and what success looks like. Include only context you are authorized to share.', 'YOU PROVIDE', 'A task brief with clear acceptance criteria.'],
    ['STEP 02 / ASSEMBLE', 'Choose the right perspectives.', 'Select responsibilities and skills for the task. One assistant can take several roles; additional agents require host support and authorization.', 'YOU CHOOSE', 'A small team, relevant methods, and clear permissions.'],
    ['STEP 03 / WORK', 'Let specialists contribute.', 'The host or runtime executes the work within its available tools. In the Python studio, an enabled writer runs before the other specialists.', 'YOU RECEIVE', 'Specialist reports, proposals, and any authorized changes.'],
    ['STEP 04 / REVIEW', 'Make the final call.', 'Inspect the reports and any diff. Verify claims and test output independently, resolve disagreements, and approve consequential actions.', 'YOU DECIDE', 'A reviewed result, evidence, and any remaining unknowns.']
  ];
  const panel = document.querySelector('.story-shell');
  const fields = ['story-label', 'story-title', 'story-description', 'story-output-label', 'story-output'].map(id => document.getElementById(id));
  const nodes = [...document.querySelectorAll('.story-node')];
  const previous = document.getElementById('story-previous');
  const next = document.getElementById('story-next');
  const play = document.getElementById('story-play');
  const status = document.getElementById('story-status');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0, timer = null;
  function select(value) {
    index = Math.max(0, Math.min(stories.length - 1, value));
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    nodes.forEach((node, i) => node.classList.toggle('active', i === index));
    fields.forEach((field, i) => { field.textContent = stories[index][i]; });
    panel.style.setProperty('--story-progress', `${index / (stories.length - 1) * 100}%`);
    previous.disabled = index === 0;
    next.disabled = index === stories.length - 1;
  }
  function stop(message) {
    const wasPlaying = timer !== null;
    if (wasPlaying) clearInterval(timer);
    timer = null;
    play.textContent = 'Play walkthrough';
    play.setAttribute('aria-pressed', 'false');
    if (message) status.textContent = message;
    else if (wasPlaying) status.textContent = 'Walkthrough paused. No agents are running on this page.';
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => { stop(); select(i); }));
  previous.addEventListener('click', () => { stop(); select(index - 1); });
  next.addEventListener('click', () => { stop(); select(index + 1); });
  play.addEventListener('click', () => {
    if (timer !== null) { stop('Walkthrough paused. No agents are running on this page.'); return; }
    if (reduce.matches) { status.textContent = 'Automatic playback is unavailable while reduced motion is enabled.'; return; }
    if (document.body.dataset.motion === 'paused') { status.textContent = 'Resume page motion to play the illustration. No agents are running.'; return; }
    if (index === stories.length - 1) select(0);
    status.textContent = 'Illustrative walkthrough playing. No agents are running.';
    play.textContent = 'Pause walkthrough';
    play.setAttribute('aria-pressed', 'true');
    timer = setInterval(() => { select(index + 1); if (index === stories.length - 1) stop('Walkthrough complete. No agents were run.'); }, 2800);
  });
  const syncMotion = () => { if (reduce.matches || document.body.dataset.motion === 'paused') stop('Motion paused. No agents are running.'); };
  reduce.addEventListener('change', syncMotion);
  new MutationObserver(syncMotion).observe(document.body, {attributes: true, attributeFilter: ['data-motion']});
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop('Walkthrough paused.'); });
  select(0);

  const filters = [...document.querySelectorAll('[data-role-filter]')];
  const cards = [...document.querySelectorAll('[data-role-group]')];
  const count = document.getElementById('role-count');
  function filterRoles(group) {
    let visible = 0;
    cards.forEach(card => { const show = group === 'all' || card.dataset.roleGroup === group; card.hidden = !show; if (show) visible++; });
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.roleFilter === group)));
    count.textContent = `${visible} role examples shown. More roles are available in the catalog.`;
  }
  filters.forEach(button => button.addEventListener('click', () => filterRoles(button.dataset.roleFilter)));
  if (filters.length && cards.length && count) filterRoles('build');
})();
