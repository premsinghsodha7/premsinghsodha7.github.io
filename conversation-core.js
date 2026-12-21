import { retrieve } from './assistant-core.js';

export const replyKinds = ['answer','clarify','unknown','outside','hello','thanks'];
export const sentenceParts = record => String(record.text).split(/(?<=[.!?])\s+/u).filter(Boolean);
const projects = new Set(['ledgercopilot','promptgauge','contextforge','modeldock','safeprompt','fintechflowkmp','roamlykmp','composekit','habitgardenkmp','pantrypal','a11ylenskmp','receiptlenskmp','agentpilot','agent-workbench']);
const namesProject=(question,record)=>question.toLowerCase().replace(/[^a-z0-9]/g,'').includes(record.id.replace(/[^a-z0-9]/g,''));

// Natural replies are bounded text. Links and actions always come from canonical site data.
export function validateNaturalReply(payload, records) {
  if (!payload || !replyKinds.includes(payload.kind) || typeof payload.answer !== 'string' || !Array.isArray(payload.ids)) return null;
  const answer=payload.answer.trim();
  if (!answer || answer.length>6000 || payload.ids.length>2 || new Set(payload.ids).size!==payload.ids.length) return null;
  if (payload.ids.some(id=>typeof id!=='string' || !records.some(record=>record.id===id))) return null;
  if (payload.kind==='answer' && !payload.ids.length) return null;
  // No generated destinations, contact details, raw markup or experience-duration claims.
  if (/https?:|www\.|mailto:|javascript:|data:|[<>]|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b\d+[+]?\s*years?\b|[\u0000-\u0008\u000b\u000c\u000e-\u001f]/i.test(answer)) return null;
  const facts=payload.ids.map(id=>records.find(record=>record.id===id)).map(record=>`${record.text} ${record.details||''}`).join(' ');
  const numbers=new Set(facts.match(/\d+(?:\.\d+)?/g)||[]);
  if ((answer.replace(/^\s*\d+[.)]\s+/gm,'').match(/\d+(?:\.\d+)?/g)||[]).some(number=>!numbers.has(number))) return null;
  return {kind:payload.kind,answer,ids:[...payload.ids]};
}

// Source-only fallback and compatibility for the previous website version.
export function validateReply(payload, records) {
  if (Object.hasOwn(payload || {},'answer')) return validateNaturalReply(payload,records);
  if (!payload || !replyKinds.includes(payload.kind) || !Array.isArray(payload.picks) || payload.picks.length > 2) return null;
  if ((payload.kind === 'answer') !== (payload.picks.length > 0)) return null;
  const picks = []; const seen = new Set(); let count = 0;
  for (const pick of payload.picks) {
    if (!pick || Object.keys(pick).some(key => !['id','sentences'].includes(key)) || typeof pick.id !== 'string' || seen.has(pick.id)) return null;
    const record = records.find(item => item.id === pick.id);
    if (!record || !Array.isArray(pick.sentences) || !pick.sentences.length || pick.sentences.length > 2) return null;
    const parts = sentenceParts(record);
    if (pick.sentences.some(index => !Number.isInteger(index) || index < 0 || index >= parts.length)) return null;
    const sentences = [...new Set(pick.sentences)].sort((a,b)=>a-b);
    count += sentences.length; if (count > 3) return null;
    seen.add(pick.id); picks.push({id:pick.id,sentences});
  }
  return {kind:payload.kind,picks,ids:picks.map(pick=>pick.id)};
}

export function candidatesFor(question, context, records) {
  const named=records.filter(record=>projects.has(record.id) && namesProject(question,record));
  const direct = retrieve(question,records,5);
  const previous = context.slice(-2).flatMap(turn=>turn.ids).map(id=>records.find(record=>record.id===id)).filter(Boolean);
  const followUp = /\b(it|its|that|those|they|them|more|else|also|limits|stack|how about|what about)\b/i.test(question);
  const combined = [...named,...(followUp ? [...previous.reverse(),...direct] : [...direct,...previous])];
  return combined.length ? [...new Set(combined)].slice(0,8) : records.slice(0,32);
}

export function localReply(question, context, records) {
  const q = question.trim();
  if (/^(hi|hey|hello|hello there|hi there)[!.\s]*$/i.test(q)) return {kind:'hello',picks:[],ids:[]};
  if (/^(thanks|thank you|great,? thanks|cheers)[!.\s]*$/i.test(q)) return {kind:'thanks',picks:[],ids:[]};
  const followUp = /\b(it|its|that|those|they|them|more|limits|stack)\b/i.test(q);
  const direct = retrieve(q,records,2);
  const named=records.filter(record=>projects.has(record.id) && namesProject(q,record));
  const previous = context.at(-1)?.ids.map(id=>records.find(record=>record.id===id)).filter(Boolean) || [];
  if (followUp && !previous.length && !direct.some(record=>projects.has(record.id))) return {kind:'clarify',picks:[],ids:[]};
  const chosen = named.length ? named.slice(0,2) : followUp && previous.length ? previous.slice(0,1) : direct.slice(0,/compare|\bvs\b/i.test(q)?2:1);
  if (!chosen.length) return {kind:'unknown',picks:[],ids:[]};
  const picks = chosen.map(record=>({id:record.id,sentences:[0]}));
  if (/limit|scope|live|production|banking integration/i.test(q) && chosen.length===1) {
    const parts=sentenceParts(chosen[0]);
    let index=parts.findIndex(text=>/synthetic|no real|not complete|not implemented|not a network|does not/i.test(text));
    if(index<0)index=parts.findIndex(text=>/not |only|demo|experiment/i.test(text));
    if(index>=0)picks[0].sentences=[index];
  }
  return {kind:'answer',picks,ids:picks.map(pick=>pick.id)};
}

export function replyText(reply, records, context=[]) {
  if (typeof reply.answer==='string') return reply.answer;
  const stock = {
    hello:'Hi! I’m Prem’s AI guide. We can explore his projects, mobile engineering, AI work, or ways to collaborate. What are you curious about?',
    thanks:'You’re welcome! We can go deeper on that project or explore another part of Prem’s work.',
    clarify:'Which project do you mean? Try LedgerCopilot, PromptGauge, or one of the mobile apps, and we can go from there.',
    unknown:'I don’t have a published detail that answers that yet. We can explore what’s documented, or you can ask Prem directly about it.',
    outside:'I’m here to help you explore Prem’s work. Ask me about his projects, engineering approach, or how to get in touch.'
  };
  if(reply.kind!=='answer')return stock[reply.kind] || stock.unknown;
  const text=reply.picks.map(pick=>{
    const record=records.find(item=>item.id===pick.id);
    return pick.sentences.map(index=>sentenceParts(record)[index]).join(' ');
  }).join('\n\n');
  const previous=context.at(-1)?.ids || [];
  const first=records.find(record=>record.id===reply.ids[0]);
  return previous.includes(first?.id) && projects.has(first.id) ? `For ${first.title}:\n\n${text}` : text;
}

export function followUps(reply) {
  const project=reply.ids.find(id=>projects.has(id));
  if(project)return [
    {label:'The tech stack',question:'What stack does it use?'},
    {label:'Scope & limits',question:'What are its limits?'},
    {label:'Another project',question:'What other projects has Prem built?'}
  ];
  if(reply.kind==='clarify' || reply.ids.includes('ai-lab'))return [
    {label:'LedgerCopilot',question:'Tell me about LedgerCopilot'},
    {label:'PromptGauge',question:'Tell me about PromptGauge'},
    {label:'Mobile apps',question:'Tell me about Prem’s mobile projects'}
  ];
  return [
    {label:'AI projects',question:'What AI projects has Prem built?'},
    {label:'Mobile engineering',question:'What is Prem’s mobile engineering approach?'},
    {label:'Work together',question:'How can I contact Prem about a project?'}
  ];
}

export function contextFor(turns) {
  return turns.slice(-3).map(turn=>({question:turn.question.slice(0,400),ids:turn.ids.slice(0,2),...(typeof turn.answer==='string'?{answer:turn.answer.slice(0,1400)}:{})}));
}
