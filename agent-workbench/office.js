(() => {
  const form = document.getElementById('time-form');
  if (!form) return;
  const manual = document.getElementById('manual-time');
  const assisted = document.getElementById('agent-time');
  const clearResult = () => {
    for (const id of ['bar-manual', 'bar-assisted']) document.getElementById(id).style.width = '0';
    for (const id of ['manual-value', 'assisted-value']) document.getElementById(id).textContent = '—';
  };
  [manual, assisted].forEach((input) => input.addEventListener('input', () => {
    clearResult();
    document.getElementById('estimate-summary').textContent = 'Inputs changed. Compare again.';
    document.getElementById('estimate-note').textContent = 'No assumed time savings are shown.';
  }));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!manual.value.trim() || !assisted.value.trim() || !form.reportValidity()) {
      document.getElementById('estimate-summary').textContent = 'Enter both measured totals.';
      document.getElementById('estimate-note').textContent = 'No comparison is calculated until both totals are valid.';
      clearResult();
      return;
    }
    const before = Number(manual.value);
    const after = Number(assisted.value);
    if (!Number.isFinite(before) || !Number.isFinite(after) || before < 0 || after < 0 || before > 100000 || after > 100000) return;
    const maximum = Math.max(before, after, 1);
    const format = (n) => `${Number(n.toFixed(2))} min`;
    document.getElementById('manual-value').textContent = format(before);
    document.getElementById('assisted-value').textContent = format(after);
    document.getElementById('bar-manual').style.width = `${before / maximum * 100}%`;
    document.getElementById('bar-assisted').style.width = `${after / maximum * 100}%`;
    const difference = before - after;
    document.getElementById('estimate-summary').textContent = difference === 0 ? 'Your totals are equal.' : `${format(Math.abs(difference))} ${difference > 0 ? 'less' : 'more'} with the workbench.`;
    document.getElementById('estimate-note').textContent = before === 0 ? 'Percentage change is unavailable when the baseline is zero.' : `${Math.abs(difference / before * 100).toFixed(1)}% ${difference >= 0 ? 'lower' : 'higher'} than your baseline. This is your comparison, not a product benchmark.`;
  });
})();
