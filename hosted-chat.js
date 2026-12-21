import {readEvents} from './event-stream.js?v=products-20261221';
export function chatEndpoint(config, pageOrigin) {
  if (!config?.endpoint) return null;
  try {
    const url = new URL(config.endpoint);
    if (url.username || url.password || url.search || url.hash || url.pathname !== '/v1/chat') return null;
    if (url.protocol === 'https:' && !url.port && /^[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(url.hostname)) return url.href;
    const page = new URL(pageOrigin);
    if (['127.0.0.1','localhost'].includes(page.hostname) && url.origin === pageOrigin) return url.href;
  } catch {}
  return null;
}
export function remoteFacts(payload, records) {
  if (!['ai','facts'].includes(payload?.mode)) return null;
  const reply = validateReply(payload,records);
  return reply ? {...reply,mode:payload.mode,records:reply.ids.map(id=>records.find(record=>record.id===id))} : null;
}
export async function askHosted(endpoint, question, signal, fetcher=fetch, context=[],onUpdate) {
  const response = await fetcher(endpoint,{
    method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',
    headers:{'Content-Type':'application/json',Accept:'text/event-stream'},body:JSON.stringify({question:question.trim().slice(0,600),context:contextFor(context)}),signal,
    referrerPolicy:'no-referrer'
  });
  if (!response.ok) throw Error('AI endpoint unavailable');
  if((response.headers.get('content-type')||'').includes('text/event-stream')) {
    let text='',signature='',final;
    await readEvents(response.body,({event,data})=>{
      const packet=JSON.parse(data);
      if(event==='status'){if(packet.stage!=='thinking')throw Error('Invalid stream status');return;}
      if(event==='delta') {
        if(final || typeof packet.text!=='string' || !packet.text || !Array.isArray(packet.ids) || packet.ids.length>2)throw Error('Invalid stream delta');
        const key=JSON.stringify([packet.kind,packet.ids]);if(signature && signature!==key)throw Error('Changed stream sources');signature=key;
        text+=packet.text;if(text.length>6000)throw Error('AI answer too large');
        onUpdate?.({mode:'ai',kind:packet.kind,ids:packet.ids,answer:text});return;
      }
      if(event!=='done' || final || !['ai','facts'].includes(packet.mode))throw Error('Invalid stream event');
      if(packet.mode==='ai' && text && (typeof packet.answer!=='string' || !packet.answer.startsWith(text) || signature!==JSON.stringify([packet.kind,packet.ids])))throw Error('Changed final answer');
      final=packet;return false;
    },{signal});
    if(!final)throw Error('Interrupted AI response');
    return final;
  }
  if (Number(response.headers.get('content-length')) > 32768) throw Error('Unexpected AI response');
  const reader = response.body.getReader(); const chunks = []; let size = 0;
  while (true) {
    const {value,done} = await reader.read(); if (done) break;
    size += value.byteLength;
    if (size > 32768) { await reader.cancel(); throw Error('Unexpected AI response'); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size); let offset = 0;
  chunks.forEach(chunk=>{bytes.set(chunk,offset);offset+=chunk.byteLength;});
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
import { validateReply, contextFor } from './conversation-core.js?v=products-20261221';

