const STOP = new Set('a an and are as at be by can do does for from has have how i in is it me my of on or prem show tell that the this to what which with work you your'.split(' '));
export function tokens(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(/\s+/).filter(word => word.length > 1 && !STOP.has(word));
}
export function retrieve(query, records, count = 3) {
  const words = tokens(query);
  const scored = records.map(record => {
    const title = tokens(record.title + ' ' + record.keywords.join(' '));
    const body = tokens(record.text);
    const score = words.reduce((n, word) => n + (title.includes(word) ? 5 : body.includes(word) ? 1 : 0), 0);
    return { record, score };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score);
  const threshold = Math.max(2, (scored[0]?.score || 0) * .35);
  return scored.filter(item => item.score >= threshold).slice(0, count).map(item => item.record);
}
export function safeSource(url, origin) {
  try {
    const parsed = new URL(url, origin);
    if (parsed.origin === origin && /^\/(?:index\.html|portfolio\.html|)$/.test(parsed.pathname)) return parsed.href;
    if (parsed.protocol === 'https:' && ['github.com', 'dev.to', 'www.linkedin.com'].includes(parsed.hostname) && !parsed.username && !parsed.password) return parsed.href;
  } catch {}
  return null;
}
export function selectedFacts(output, records) {
  try {
    const ids = JSON.parse(output).ids;
    if (!Array.isArray(ids) || ids.length > 2) return records.slice(0, 1);
    const chosen = [...new Set(ids)].map(id => records.find(record => record.id === id)).filter(Boolean);
    return chosen.length ? chosen : records.slice(0, 1);
  } catch { return records.slice(0, 1); }
}
export function whatsappLink(number, brief = {}) {
  if (!/^\d{8,15}$/.test(number)) throw new Error('Invalid contact route');
  const clean = value => String(value || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim();
  const parts = ['Hello Prem, I’d like to discuss a project.', clean(brief.project) && `Project: ${clean(brief.project).slice(0, 100)}`, clean(brief.name) && `From: ${clean(brief.name).slice(0, 80)}`, clean(brief.message).slice(0, 1500)].filter(Boolean);
  const result = new URL(`https://wa.me/${number}`);
  result.searchParams.set('text', parts.join('\n\n'));
  return result.href;
}
export function emailPayload(fields, key) {
  if (!/^[a-z0-9-]{20,100}$/i.test(key || '') || String(key).includes('@')) throw new Error('Email channel is not configured');
  const clean = (value, max) => String(value || '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);
  const email = clean(fields.email, 254);
  const message = String(fields.message || '').trim().slice(0, 1500);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) throw new Error('Add a reply email and a little more project detail.');
  return { access_key: key, name: clean(fields.name, 80), email, subject: `Portfolio enquiry: ${clean(fields.project, 100) || 'Project conversation'}`, message, from_name: 'Prem Singh Portfolio', botcheck: false };
}
