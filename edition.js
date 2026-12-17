(() => {
  'use strict';
  function selectPanel(button, attribute, panelAttribute) {
    const value = button.getAttribute(attribute);
    document.querySelectorAll(`button[${attribute}]`).forEach(other => {
      const selected = other === button;
      other.classList.toggle('active', selected);
      other.setAttribute('aria-pressed', String(selected));
    });
    document.querySelectorAll(`[${panelAttribute}]`).forEach(panel => {
      panel.hidden = panel.getAttribute(panelAttribute) !== value;
    });
    dispatchEvent(new Event('prem-layout-change'));
  }
  document.querySelectorAll('button[data-provider]').forEach(button => {
    button.addEventListener('click', () => selectPanel(button, 'data-provider', 'data-provider-panel'));
  });
  document.querySelectorAll('button[data-platform]').forEach(button => {
    button.addEventListener('click', () => selectPanel(button, 'data-platform', 'data-platform-panel'));
  });
  document.querySelectorAll('button[data-oss-filter]').forEach(button => {
    button.addEventListener('click', () => {
      const filter = button.dataset.ossFilter;
      document.querySelectorAll('button[data-oss-filter]').forEach(other => {
        other.classList.toggle('active', other === button);
        other.setAttribute('aria-pressed', String(other === button));
      });
      let count = 0;
      document.querySelectorAll('[data-contribution-domain]').forEach(card => {
        card.hidden = filter !== 'all' && card.dataset.contributionDomain !== filter;
        if (!card.hidden) { count++; card.classList.remove('reveal-pending'); }
      });
      const note = document.querySelector('.oss-filter-count');
      if (note) note.textContent = `${count} ${count === 1 ? 'contribution' : 'contributions'}`;
      dispatchEvent(new Event('prem-layout-change'));
    });
  });

  // One cached public search powers the curated statuses and the personal activity feed.
  // Only known, authored public upstream PRs may enter the displayed collection.
  async function refreshPublicActivity() {
    const response = await fetch('data/contributions.json', { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return;
    const curated = await response.json();
    const allowed = new Map(curated.map(item => [`${item.repo}#${item.number}`, item]));
    let raw;
    try {
      const cached = JSON.parse(sessionStorage.getItem('prem-public-upstream-v2'));
      if (cached && Date.now() - cached.at < 900000 && Array.isArray(cached.items)) raw = cached.items;
    } catch {}
    if (!raw) {
      const query = new URLSearchParams({ q: 'is:pr author:premsinghsodha7', sort: 'updated', order: 'desc', per_page: '100' });
      const result = await fetch(`https://api.github.com/search/issues?${query}`, {
        signal: AbortSignal.timeout(6000), headers: { Accept: 'application/vnd.github+json' }
      });
      if (!result.ok) return;
      const data = await result.json();
      if (!Array.isArray(data.items) || data.incomplete_results) return;
      raw = data.items.filter(item => item.user?.login === 'premsinghsodha7' && item.pull_request).map(item => ({
        repo: String(item.repository_url || '').split('/repos/')[1], number: item.number,
        state: item.pull_request.merged_at ? 'merged' : item.state, updated_at: item.updated_at
      })).filter(item => allowed.has(`${item.repo}#${item.number}`) && ['merged', 'open', 'closed'].includes(item.state));
      try { sessionStorage.setItem('prem-public-upstream-v2', JSON.stringify({ at: Date.now(), items: raw })); } catch {}
    }
    const valid = raw.filter(item => allowed.has(`${item.repo}#${item.number}`) && ['merged', 'open', 'closed'].includes(item.state));
    if (!valid.length) return;
    valid.forEach(item => {
      const key = `${item.repo}#${item.number}`;
      const record = allowed.get(key);
      record.state = item.state;
      record.updated_at = item.updated_at;
      document.querySelectorAll('[data-pr]').forEach(badge => {
        if (badge.dataset.pr !== key) return;
        badge.classList.remove('merged', 'open', 'closed'); badge.classList.add(item.state);
        badge.textContent = item.state === 'merged' ? 'Merged' : item.state === 'open' ? 'Open PR' : 'Closed';
        badge.title = 'Current public status from GitHub';
        const card = badge.closest('[data-contribution-state]');
        if (card) card.dataset.contributionState = item.state;
      });
    });
    if (valid.length === curated.length) {
      document.querySelectorAll('.contribution-date').forEach(el => { el.textContent = 'Public statuses refreshed from GitHub'; });
      document.querySelectorAll('[data-count-state]').forEach(el => {
        el.textContent = String(curated.filter(item => item.state === el.dataset.countState).length);
      });
    }
    const feed = document.querySelector('[data-activity-feed]');
    if (!feed) return;
    const latest = curated.filter(item => item.updated_at).sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 3);
    const nodes = latest.map(item => {
      const anchor = document.createElement('a');
      anchor.className = 'activity-item'; anchor.href = item.url; anchor.target = '_blank'; anchor.rel = 'noopener noreferrer';
      const meta = document.createElement('span'); meta.className = 'activity-item-meta'; meta.textContent = item.repo;
      const state = document.createElement('span'); state.className = `activity-state ${item.state}`;
      state.textContent = item.state === 'merged' ? 'Merged' : item.state === 'open' ? 'Open PR' : 'Closed'; meta.append(state);
      const title = document.createElement('strong'); title.textContent = item.upstream_title || item.title;
      const bottom = document.createElement('span'); bottom.className = 'activity-item-bottom'; bottom.textContent = `Pull request #${item.number}`;
      const action = document.createElement('span'); action.textContent = 'View on GitHub'; bottom.append(action);
      anchor.append(meta, title, bottom); return anchor;
    });
    feed.replaceChildren(...nodes);
    const label = document.querySelector('.activity-update-label');
    if (label) label.textContent = 'Public activity refreshed from GitHub';
  }
  refreshPublicActivity().catch(() => { /* The verified HTML snapshot remains readable offline. */ });
})();
