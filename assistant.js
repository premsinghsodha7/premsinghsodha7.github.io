import {createWordReveal} from './chat-reveal.js?v=stream-r2-20261218';
import { renderAnswer } from './chat-format.js?v=stream-r2-20261218';
import { safeSource, whatsappLink, emailPayload } from './assistant-core.js';
import { chatEndpoint, remoteFacts, askHosted } from './hosted-chat.js?v=stream-r2-20261218';
import { localReply, replyText, followUps, contextFor } from './conversation-core.js?v=stream-r2-20261218';

const chat = document.querySelector('#insights-dialog');
const contact = document.querySelector('#project-dialog');
const log = chat.querySelector('.insights-log');
const query = chat.querySelector('[name="question"]');
const send = chat.querySelector('.insights-send');
const stopButton = chat.querySelector('.insights-stop');
const stateLabel = chat.querySelector('.insights-state');
const suggestions = chat.querySelector('.insights-suggestions');
const contactForm = contact.querySelector('form');
const contactStatus = contact.querySelector('.project-status');
let knowledge = [], config, endpoint = null, hostedConfig = {}, busy = false, job = 0, activeReply, activeController, activePreviewTimer, activeReveal;
let conversation = [];
const openers = new WeakMap();
let sendingEmail = false;

function element(tag, className, text) {
  const node = document.createElement(tag); node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function status(text) { stateLabel.textContent = text; }
function setBusy(value) {
  busy = value; send.disabled = value; send.hidden = value;
  chat.dataset.busy = String(value); log.setAttribute('aria-busy', String(value));
  stopButton.hidden = !value;
  suggestions.querySelectorAll('button').forEach(button => { button.disabled = value; });
}
function scrollLog() { if (log.lastElementChild) log.scrollTop = log.scrollHeight; }
function message(role, text) {
  const row = element('article', `insights-message ${role}`);
  row.append(element('span', 'insights-speaker', role === 'user' ? 'You' : 'Prem’s AI guide'));
  const body = element('div', 'insights-message-text', text); row.append(body); log.append(row);
  while(log.children.length > 41)log.firstElementChild.remove();
  scrollLog(); return { row, body };
}
function sources(row, records) {
  row.querySelector('.insights-sources')?.remove();
  const list = element('div', 'insights-sources');
  for (const record of records) {
    const href = safeSource(record.sourceUrl || record.url, location.origin); if (!href) continue;
    const anchor = element('a', '', record.title); anchor.href = href; anchor.target = '_blank'; anchor.rel = 'noopener noreferrer'; list.append(anchor);
  }
  if (list.childElementCount) row.append(list);
}
function suggest(reply) {
  suggestions.replaceChildren();
  for(const item of followUps(reply)) {
    const button=element('button','',item.label);button.type='button';button.dataset.question=item.question;button.disabled=busy;suggestions.append(button);
  }
}
function greeting() {
  const reply={kind:'hello',picks:[],ids:[]};const welcome=message('assistant',replyText(reply,knowledge));
  welcome.row.classList.add('chat-welcome');suggest(reply);
}
greeting();
function fitChatViewport() {
  if(!chat.open)return;
  const viewport=window.visualViewport;
  chat.style.setProperty('--chat-view-height',`${viewport?.height || innerHeight}px`);
  chat.style.setProperty('--chat-view-top',`${viewport?.offsetTop || 0}px`);
}
function sizeComposer() {
  query.style.height='auto';query.style.height=`${Math.min(96,query.scrollHeight)}px`;
}
query.addEventListener('input',sizeComposer);
window.visualViewport?.addEventListener('resize',fitChatViewport);
window.visualViewport?.addEventListener('scroll',fitChatViewport);
addEventListener('resize',fitChatViewport);

const readData = path => fetch(`${path}?v=stream-r2-20261218`, { cache:'no-cache',signal:AbortSignal.timeout(8000) }).then(response=>{if(!response.ok)throw Error();return response.json();});
const factsReady=readData('data/assistant-knowledge.json').then(data=>{
  if(Array.isArray(data.records))knowledge=data.records;
  if(!busy)status(knowledge.length?'Let’s explore Prem’s work':'The guide is taking a moment to connect');
}).catch(()=>{if(!busy)status('The guide is taking a moment to connect');});
const hostReady=readData('data/chat.json').then(data=>{
  hostedConfig=data;endpoint=chatEndpoint(data,location.origin);chat.querySelector('.hosted-ai-disclosure').hidden=!endpoint;
}).catch(()=>{});
const contactReady=readData('data/contact.json').then(data=>{
  config=data;
  const emailReady=config.email?.provider==='web3forms' && /^[a-z0-9-]{20,100}$/i.test(config.email.formKey || '');
  contact.querySelector('.project-email-fields').hidden=!emailReady;
  contact.querySelector('.project-email-send').hidden=!emailReady;
  contact.querySelector('.project-relay-disclosure').hidden=!emailReady;
  contact.querySelector('.project-linkedin').href=config.linkedin;
}).catch(()=>{});

function openDialog(dialog, trigger) {
  dialog.classList.remove('is-closing');
  openers.set(dialog, trigger || document.activeElement);
  if (!dialog.open) dialog.showModal();
  document.body.classList.add('overlay-open');
  dispatchEvent(new CustomEvent('prem-overlay-change', { detail: { paused: true } }));
  if (dialog === chat) fitChatViewport();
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

function paintReply(target,reply,context,mode='facts') {
  const follow=log.scrollHeight-log.scrollTop-log.clientHeight<85;
  target.row.classList.remove('reply-pending','reply-streaming');target.row.dataset.mode=mode;
  renderAnswer(target.body,replyText(reply,knowledge,context));
  if(!target.row.dataset.streamed)target.row.classList.add('reply-arrived');
  target.row.querySelector('.reply-typing')?.remove();
  sources(target.row,reply.ids.map(id=>knowledge.find(record=>record.id===id)).filter(Boolean));
  suggest(reply);if(!target.row.dataset.streamed){scrollLog();log.scrollTop=Math.max(0,target.row.offsetTop-log.offsetTop-10);}else if(follow)scrollLog();
}
function remember(question,reply) {
  if(['hello','thanks'].includes(reply.kind))return;
  conversation=contextFor([...conversation,{question,answer:replyText(reply,knowledge),ids:reply.ids}]);
}
async function answer(question) {
  const text=String(question || '').trim().slice(0,600);if(busy || text.length<2)return;
  setBusy(true);const requestJob=++job;const context=contextFor(conversation);
  query.value='';sizeComposer();message('user',text);
  const target=message('assistant','Exploring Prem’s work…');activeReply=target;
  target.row.classList.add('reply-pending');
  const dots=element('span','reply-typing');dots.setAttribute('aria-hidden','true');
  const orbit=element('span','thinking-orbit','✦');const pulses=element('span','thinking-dots');
  for(let i=0;i<3;i++)pulses.append(element('i',''));dots.append(orbit,pulses);target.row.append(dots);scrollLog();status('Thinking it through…');
  await factsReady;if(requestJob!==job)return;
  const fallback=localReply(text,context,knowledge);
  activePreviewTimer=setTimeout(()=>{if(requestJob===job && !target.row.classList.contains('reply-streaming')){target.body.textContent='Checking the project details…';status('Connecting the details…');}},5000);
  await hostReady;if(requestJob!==job)return;
  if(!endpoint || ['hello','thanks'].includes(fallback.kind)) {
    clearTimeout(activePreviewTimer);paintReply(target,fallback,context);remember(text,fallback);activeReply=undefined;setBusy(false);status('Where shall we go next?');return;
  }
  const controller=new AbortController();activeController=controller;
  const timeout=setTimeout(()=>controller.abort(),Math.min(30000,Math.max(3000,Number(hostedConfig.timeoutMs)||28000)));
  const instant=()=>matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.dataset.motion==='paused' || document.hidden;
  const reveal=createWordReveal({instant,paint:content=>{
    if(requestJob!==job)return;
    const follow=log.scrollHeight-log.scrollTop-log.clientHeight<85;
    renderAnswer(target.body,content);if(follow)scrollLog();
  }});activeReveal=reveal;
  try {
    const payload=await askHosted(endpoint,text,controller.signal,fetch,context,partial=>{
      if(requestJob!==job)return;
      const valid=remoteFacts(partial,knowledge);if(!valid)throw Error('Invalid partial answer');
      clearTimeout(activePreviewTimer);
      target.row.classList.remove('reply-pending');target.row.classList.add('reply-streaming');target.row.dataset.streamed='true';
      target.row.querySelector('.reply-typing')?.remove();status('Writing an answer…');reveal.push(valid.answer);
    });
    clearTimeout(timeout);
    if(requestJob!==job)return;
    const reply=remoteFacts(payload,knowledge);if(!reply)throw Error('Invalid portfolio answer');
    clearTimeout(activePreviewTimer);
    if(reply.mode==='ai') {
      target.row.classList.remove('reply-pending');target.row.classList.add('reply-streaming');target.row.querySelector('.reply-typing')?.remove();
      target.row.dataset.streamed='true';status('Writing an answer…');await reveal.finish(reply.answer);if(requestJob!==job)return;
    } else reveal.stop();
    paintReply(target,reply,context,reply.mode);remember(text,reply);
    status(reply.mode==='ai'?'Ask a follow-up — I’m with you':/limit/.test(payload.reason || '')?'AI limit reached · your portfolio guide still works':'Here’s what’s published');
  } catch {
    if(requestJob===job){reveal.stop();delete target.row.dataset.streamed;paintReply(target,fallback,context);remember(text,fallback);status('Here’s what’s published · AI is taking a break');}
  } finally {
    clearTimeout(timeout);clearTimeout(activePreviewTimer);
    if(requestJob===job){activeController=undefined;activeReply=undefined;activeReveal=undefined;setBusy(false);}
  }
}
chat.querySelector('form').addEventListener('submit',event=>{event.preventDefault();answer(query.value);});
query.addEventListener('keydown',event=>{
  if(event.key==='Enter' && !event.shiftKey && !event.isComposing){event.preventDefault();if(!busy)chat.querySelector('form').requestSubmit();}
});
suggestions.addEventListener('click',event=>{const button=event.target.closest('[data-question]');if(button)answer(button.dataset.question);});
function interrupt() {
  job++;clearTimeout(activePreviewTimer);activeReveal?.stop();activeReveal=undefined;activeController?.abort();activeController=undefined;
  if(activeReply) {
    activeReply.row.remove();const note=message('assistant','Paused. Ask whenever you’re ready to continue.');note.row.dataset.mode='paused';
  }
  activeReply=undefined;setBusy(false);status('Ready when you are');
}
stopButton.addEventListener('click',interrupt);
chat.querySelector('.insights-reset').addEventListener('click',()=>{
  interrupt();conversation=[];query.value='';sizeComposer();log.replaceChildren();greeting();status('A fresh conversation. What are you curious about?');
});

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
function motionVisibility(){document.body.classList.toggle('chat-page-hidden',document.hidden);if(document.hidden)activeReveal?.flush();}
document.addEventListener('visibilitychange',motionVisibility);motionVisibility();
addEventListener('pagehide',interrupt);
addEventListener('pageshow',event=>{if(event.persisted)status('Welcome back. Pick up where we left off.');});
