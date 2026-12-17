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
  if (!['ai','facts'].includes(payload?.mode) || !Array.isArray(payload.ids) || payload.ids.length > 2) return null;
  if (payload.mode === 'ai' && !payload.ids.length) return null;
  const found = payload.ids.map(id=>records.find(record=>record.id===id));
  if (found.some(record=>!record)) return null;
  return {mode:payload.mode,records:[...new Set(found)]};
}
export async function askHosted(endpoint, question, signal, fetcher=fetch) {
  const response = await fetcher(endpoint,{
    method:'POST',mode:'cors',credentials:'omit',cache:'no-store',redirect:'error',
    headers:{'Content-Type':'application/json'},body:JSON.stringify({question:question.trim().slice(0,600)}),signal,
    referrerPolicy:'no-referrer'
  });
  if (!response.ok) throw Error('AI endpoint unavailable');
  if (Number(response.headers.get('content-length')) > 4096) throw Error('Unexpected AI response');
  const reader = response.body.getReader(); const chunks = []; let size = 0;
  while (true) {
    const {value,done} = await reader.read(); if (done) break;
    size += value.byteLength;
    if (size > 4096) { await reader.cancel(); throw Error('Unexpected AI response'); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size); let offset = 0;
  chunks.forEach(chunk=>{bytes.set(chunk,offset);offset+=chunk.byteLength;});
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
