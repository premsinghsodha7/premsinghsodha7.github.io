import { retrieve, safeSource, whatsappLink, emailPayload } from './assistant-core.js';
import { chatEndpoint, remoteFacts, askHosted } from './hosted-chat.js';

const chat = document.querySelector('#insights-dialog');
const contact = document.querySelector('#project-dialog');
const log = chat.querySelector('.insights-log');
const query = chat.querySelector('[name="question"]');
const send = chat.querySelector('.insights-send');
const stopButton = chat.querySelector('.insights-stop');
const stateLabel = chat.querySelector('.insights-state');
const contactForm = contact.querySelector('form');
const contactStatus = contact.querySelector('.project-status');
let knowledge = [], config, endpoint = null, hostedConfig = {}, busy = false, job = 0, activeReply, activeController;
const openers = new WeakMap();
let sendingEmail = false;

function element(tag, className, text) {
  const node = document.createElement(tag); node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function status(text) { stateLabel.textContent = text; }
function setBusy(value) {
  busy = value; send.disabled = value; query.disabled = value;
  chat.dataset.busy = String(value);
  log.setAttribute('aria-busy', String(value));
  stopButton.hidden = !value;
  chat.querySelectorAll('[data-question]').forEach(button => { button.disabled = value; });
}
function scrollLog() { if (log.lastElementChild) log.scrollTop += log.lastElementChild.getBoundingClientRect().top - log.getBoundingClientRect().top - 8; }
function message(role, text, mode = '') {
  const row = element('article', `insights-message ${role}`);
  row.append(element('span', 'insights-speaker', role === 'user' ? 'YOU' : mode || 'PORTFOLIO FACTS'));
  const body = element('p', 'insights-message-text', text); row.append(body); log.append(row); scrollLog();
  return { row, body };
}
function sources(row, records) {
  const list = element('div', 'insights-sources');
  for (const record of records) {
    const href = safeSource(record.url, location.origin); if (!href) continue;
    const anchor = element('a', '', record.title); anchor.href = href; anchor.target = '_blank'; anchor.rel = 'noopener noreferrer'; list.append(anchor);
  }
  if (list.childElementCount) row.append(list);
}
function greeting() { message('assistant', 'Ask about Prem’s projects, mobile and AI engineering, open-source work, or a project conversation. No downloads or account needed.'); }
greeting();

const readData = path => fetch(path, { cache: 'no-cache', signal: AbortSignal.timeout(8000) }).then(response => { if (!response.ok) throw Error(); return response.json(); });
const factsReady = readData('data/assistant-knowledge.json').then(data => {
  if (Array.isArray(data.records)) knowledge = data.records;
  status(knowledge.length ? 'Instant answers · no model download' : 'Portfolio facts could not load. Please use the project links.');
}).catch(() => status('Portfolio facts could not load. Please use the project links.'));
readData('data/chat.json').then(data => {
  hostedConfig = data; endpoint = chatEndpoint(data, location.origin);
  chat.querySelector('.hosted-ai-disclosure').hidden = !endpoint;
}).catch(() => {});
const contactReady = readData('data/contact.json').then(data => {
  config = data;
  const emailReady = config.email?.provider === 'web3forms' && /^[a-z0-9-]{20,100}$/i.test(config.email.formKey || '');
  contact.querySelector('.project-email-fields').hidden = !emailReady;
  contact.querySelector('.project-email-send').hidden = !emailReady;
  contact.querySelector('.project-relay-disclosure').hidden = !emailReady;
  contact.querySelector('.project-linkedin').href = config.linkedin;
}).catch(() => {});

function openDialog(dialog, trigger) {
  dialog.classList.remove('is-closing');
  openers.set(dialog, trigger || document.activeElement);
  if (!dialog.open) dialog.showModal();
  document.body.classList.add('overlay-open');
  dispatchEvent(new CustomEvent('prem-overlay-change', { detail: { paused: true } }));
  if (dialog === chat && matchMedia('(min-width:641px)').matches) query.focus({ preventScroll: true });
  if (dialog === contact) dialog.querySelector('.dialog-close').focus({ preventScroll: true });
}
document.querySelectorAll('[data-insights-open]').forEach(button => button.addEventListener('click', () => openDialog(chat, button)));
document.querySelectorAll('[data-contact-open]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.project) contactForm.elements.project.value = button.dataset.project;
  updateBriefUI();
  openDialog(contact, button);
}));
function closeDialog(dialog) {
  if (!dialog.open || dialog.classList.contains('is-closing')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.dataset.motion === 'paused') { dialog.close(); return; }
  dialog.classList.add('is-closing');
  const finish = () => { clearTimeout(timer); dialog.removeEventListener('animationend', onEnd); dialog.classList.remove('is-closing'); if (dialog.open) dialog.close(); };
  const onEnd = event => { if (event.target === dialog && event.animationName === 'dialog-leave') finish(); };
  const timer = setTimeout(finish, 260);
  dialog.addEventListener('animationend', onEnd);
}
document.querySelectorAll('[data-dialog-close]').forEach(button => button.addEventListener('click', () => closeDialog(button.closest('dialog'))));
for (const dialog of [chat, contact]) {
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog(dialog); });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closeDialog(dialog);
  });
}
for (const dialog of [chat, contact]) dialog.addEventListener('close', () => {
  const paused = chat.open || contact.open;
  document.body.classList.toggle('overlay-open', paused);
  dispatchEvent(new CustomEvent('prem-overlay-change', { detail: { paused } }));
  openers.get(dialog)?.focus?.({ preventScroll: true });
  if (dialog === chat && busy) interrupt();
});

const outsideScope = 'I can help with Prem’s published projects, mobile and AI engineering, model APIs, contributions, and project enquiries. Availability, rates, and commitments need a direct conversation with Prem.';
async function answer(question) {
  const text = String(question || '').trim().slice(0, 600);
  if (busy || !text) return;
  setBusy(true); const requestJob = ++job;
  await factsReady; if (requestJob !== job) return;
  query.value = ''; message('user', text);
  const records = retrieve(text, knowledge, /compare|\bvs\b|difference/i.test(text) ? 2 : 1);
  activeReply = message('assistant', records.length ? records.map(record=>record.text).join('\n\n') : outsideScope);
  sources(activeReply.row, records); scrollLog();
  if (!endpoint) { activeReply = undefined; setBusy(false); status('Instant portfolio facts · no download or login'); return; }
  const controller = new AbortController(); activeController = controller;
  const timeout = setTimeout(()=>controller.abort(), Math.min(20000, Math.max(3000, Number(hostedConfig.timeoutMs) || 15000)));
  status('Instant facts shown · checking AI sources…');
  try {
    const payload = await askHosted(endpoint, text, controller.signal);
    if (requestJob !== job) return;
    const answer = remoteFacts(payload, knowledge);
    if (!answer) throw Error('Invalid source selection');
    activeReply.row.querySelector('.insights-sources')?.remove();
    activeReply.body.textContent = answer.records.length ? answer.records.map(record=>record.text).join('\n\n') : outsideScope;
    activeReply.row.querySelector('.insights-speaker').textContent = answer.mode === 'ai' ? 'AI-SELECTED PORTFOLIO FACTS' : 'PORTFOLIO FACTS';
    sources(activeReply.row, answer.records); scrollLog();
    status(answer.mode === 'ai' ? 'AI-selected sources · no download or login' : /limit/.test(payload.reason || '') ? 'Instant facts · free AI limit reached' : 'Instant portfolio facts · no download or login');
  } catch { if (requestJob === job) status('Instant facts · AI is temporarily unavailable'); }
  finally {
    clearTimeout(timeout);
    if (requestJob === job) { activeController = undefined; activeReply = undefined; setBusy(false); }
  }
}
chat.querySelector('form').addEventListener('submit', event => { event.preventDefault(); answer(query.value); });
query.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); chat.querySelector('form').requestSubmit(); }
});
chat.querySelectorAll('[data-question]').forEach(button => button.addEventListener('click', () => answer(button.dataset.question)));
function interrupt() {
  job++; activeController?.abort(); activeController = undefined; activeReply = undefined; setBusy(false);
  status('Instant portfolio facts · no model download');
}
stopButton.addEventListener('click', interrupt);
chat.querySelector('.insights-reset').addEventListener('click', () => { interrupt(); log.replaceChildren(); greeting(); });

function brief() { return Object.fromEntries(new FormData(contactForm)); }
function contactFeedback(text, kind = '') { contactStatus.textContent = text; contactStatus.dataset.kind = kind; }
function updateBriefUI() {
  contact.querySelector('.enquiry-character-count').textContent = `${contactForm.elements.message.value.length.toLocaleString()} / 1,500`;
  contact.querySelectorAll('[data-enquiry-topic]').forEach(button => button.setAttribute('aria-pressed', String(contactForm.elements.project.value === button.dataset.enquiryTopic)));
}
contact.querySelectorAll('[data-enquiry-topic]').forEach(button => button.addEventListener('click', () => {
  contactForm.elements.project.value = button.dataset.enquiryTopic; updateBriefUI();
}));
contactForm.addEventListener('input', () => { updateBriefUI(); if (contactStatus.dataset.kind !== 'working') contactFeedback(''); });
contactForm.addEventListener('reset', () => queueMicrotask(updateBriefUI));
contact.addEventListener('close', updateBriefUI);
contact.querySelector('.project-whatsapp').addEventListener('click', () => {
  if (!config) { contactFeedback('Contact options are still loading. Please try again or use LinkedIn.', 'error'); return; }
  try { window.open(whatsappLink(config.whatsapp, brief()), '_blank', 'noopener,noreferrer'); contactFeedback('Review your draft in WhatsApp and choose Send. Nothing is sent automatically.', 'success'); }
  catch { contactFeedback('The WhatsApp route is unavailable. Please use LinkedIn.', 'error'); }
});
contactForm.addEventListener('submit', async event => {
  event.preventDefault(); if (sendingEmail) return; sendingEmail = true; await contactReady;
  const fields = brief();
  const button = contact.querySelector('.project-email-send');
  const label = button.querySelector('.send-label');
  const lock = value => {
    button.disabled = value; button.classList.toggle('is-sending', value);
    label.textContent = value ? 'Sending…' : 'Send by email';
    contactForm.setAttribute('aria-busy', String(value));
    contactForm.querySelectorAll('input,textarea,[data-enquiry-topic],.project-whatsapp').forEach(input => { input.disabled = value; });
  };
  try {
    if (fields.website) throw Error('Please check the form and try again.');
    const payload = emailPayload(fields, config?.email?.formKey);
    lock(true); contactFeedback('Sending your project enquiry…', 'working');
    const response = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(15000), credentials: 'omit', referrerPolicy: 'no-referrer' });
    const result = await response.json();
    if (!response.ok || result.success !== true) throw Error('The email relay could not accept the message. Your draft is still here; you can use WhatsApp instead.');
    contactFeedback('Your enquiry is on its way. The email relay accepted your message, and Prem can reply to the address you provided.', 'success');
    contactForm.reset();
  } catch (error) { contactFeedback(error.name === 'TimeoutError' ? 'The relay is taking too long to confirm. Please wait before retrying to avoid duplicate messages. Your draft is still here.' : error.message || 'The message could not be sent. Your draft is still here.', 'error'); }
  finally { sendingEmail = false; lock(false); }
});
addEventListener('pagehide', interrupt);
addEventListener('pageshow', event => { if (event.persisted) status('Instant portfolio facts · no model download'); });
