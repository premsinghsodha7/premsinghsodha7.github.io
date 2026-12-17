// Bounded SSE reader shared by the Worker and browser. No executable model content.
export function eventBytes(event,data) {
  return new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}
export async function readEvents(stream,onEvent,{signal,maxBytes=65536,maxFrame=32768,maxEvents=2048}={}) {
  if(!stream?.getReader)throw Error('Missing event stream');
  const reader=stream.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
  let buffer='',bytes=0,events=0,stopped=false,abort;
  const interrupted=new Promise((_,reject)=>{
    abort=()=>{reader.cancel().catch(()=>{});reject(signal?.reason || new DOMException('Stopped','AbortError'));};
    if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
  });
  function frames() {
    let match;
    while((match=/\r?\n\r?\n/.exec(buffer))) {
      const frame=buffer.slice(0,match.index);buffer=buffer.slice(match.index+match[0].length);
      if(frame.length>maxFrame)throw Error('Event frame too large');
      let event='message';const data=[];
      for(const line of frame.split(/\r?\n/)) {
        if(line.startsWith('event:'))event=line.slice(6).trim();
        if(line.startsWith('data:'))data.push(line.slice(5).replace(/^ /,''));
      }
      if(data.length){if(++events>maxEvents)throw Error('Too many events');if(onEvent({event,data:data.join('\n')})===false){stopped=true;return;}}
    }
    if(buffer.length>maxFrame)throw Error('Event frame too large');
  }
  try {
    while(!stopped) {
      const {value,done}=await Promise.race([reader.read(),interrupted]);
      if(signal?.aborted)throw signal.reason || new DOMException('Stopped','AbortError');
      if(done){buffer+=decoder.decode();frames();if(buffer.trim())throw Error('Incomplete event frame');break;}
      bytes+=value.byteLength;if(bytes>maxBytes)throw Error('Event stream too large');
      buffer+=decoder.decode(value,{stream:true});frames();
    }
  } finally {
    signal?.removeEventListener('abort',abort);
    await reader.cancel().catch(()=>{});reader.releaseLock();
  }
}
