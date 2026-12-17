import {validateNaturalReply,replyKinds} from '../conversation-core.js';
import {readEvents,eventBytes} from '../event-stream.js';

export function decodeModelReply(result) {
  const raw=result?.choices?.[0]?.message?.content ?? result?.response;
  if(typeof raw!=='string')return raw;
  const text=raw.trim().replace(/^```(?:json)?\s*\n?/i,'').replace(/\n?```$/,'').trim();
  try{return JSON.parse(text);}catch{return null;}
}
export function modelReply(result,records){return validateNaturalReply(decodeModelReply(result),records);}

// Metadata must precede the answer before any partial text is released.
// Incomplete escapes/UTF-16 pairs stay buffered rather than becoming broken characters.
export function partialReply(raw) {
  const text=raw.replace(/^\s*```(?:json)?\s*\n?/i,'');
  const match=/^\s*\{\s*"kind"\s*:\s*("(?:[^"\\]|\\.)*")\s*,\s*"ids"\s*:\s*(\[(?:[^\]"\\]|"(?:[^"\\]|\\.)*")*\])\s*,\s*"answer"\s*:\s*"/.exec(text);
  if(!match)return null;
  let kind,ids;try{kind=JSON.parse(match[1]);ids=JSON.parse(match[2]);}catch{return null;}
  if(!replyKinds.includes(kind) || !Array.isArray(ids))return null;
  let answer='',closed=false;
  for(let i=match[0].length;i<text.length;i++) {
    const char=text[i];if(char==='"'){closed=true;break;}
    if(char==='\\') {
      if(i+1>=text.length)break;
      const escape=text[++i];
      if(escape==='u') {
        const hex=text.slice(i+1,i+5);if(hex.length<4)break;
        if(!/^[a-f\d]{4}$/i.test(hex))throw Error('Invalid model escape');
        answer+=String.fromCharCode(parseInt(hex,16));i+=4;
      } else {
        const escapes={'"':'"','\\':'\\','/':'/','n':'\n','r':'\r','t':'\t','b':'\b','f':'\f'};
        if(!Object.hasOwn(escapes,escape))throw Error('Invalid model escape');answer+=escapes[escape];
      }
    } else answer+=char;
  }
  if(/[\uD800-\uDBFF]$/.test(answer))answer=answer.slice(0,-1);
  // Hold unfinished sentences, including split URLs and numeric claims, for validation.
  let boundary=0;for(const item of answer.matchAll(/[.!?](?:\s+)|\n\s*\n/g))boundary=item.index+item[0].length;
  return {kind,ids,answer:closed?answer:answer.slice(0,boundary)};
}
const payload=reply=>({mode:'ai',...reply,picks:reply.kind==='answer'?reply.ids.map(id=>({id,sentences:[0]})):[]});

export function createAnswerStream(run,records,local,{deadlineMs=22000,signal}={}) {
  const aborter=new AbortController();let ended=false,timer,externalAbort;
  return new ReadableStream({
    start(controller) {
      let sent='',metadata='',outputBytes=0;
      const send=(event,data)=>{
        if(ended)return;
        const bytes=eventBytes(event,data);outputBytes+=bytes.length;
        if(outputBytes>65536)throw Error('stream_size');controller.enqueue(bytes);
      };
      const fail=reason=>send('done',{mode:'facts',...local,reason});
      const process=async()=>{
        timer=setTimeout(()=>aborter.abort(Error('model_timeout')),deadlineMs);
        externalAbort=()=>aborter.abort(new DOMException('Stopped','AbortError'));
        if(signal?.aborted)externalAbort();else signal?.addEventListener('abort',externalAbort,{once:true});
        let stop;
        const interrupted=new Promise((_,reject)=>{stop=()=>reject(aborter.signal.reason);aborter.signal.addEventListener('abort',stop,{once:true});if(aborter.signal.aborted)stop();});
        try {
          send('status',{stage:'thinking'});
          const running=Promise.resolve().then(run);
          running.then(value=>{if(aborter.signal.aborted && value?.cancel)value.cancel().catch(()=>{});},()=>{});
          const source=await Promise.race([running,interrupted]);
          let raw='',complete=false;
          if(source?.getReader) {
            await readEvents(source,({data})=>{
              if(data==='[DONE]'){complete=true;return false;}
              const packet=JSON.parse(data);
              if(packet.error)throw Error('provider_error');
              const choice=packet.choices?.[0];
              if(choice?.finish_reason==='stop')complete=true;
              const delta=choice?.delta?.content ?? packet.response;
              if(delta===undefined || delta===null)return;
              if(typeof delta!=='string')throw Error('provider_shape');
              const previousLength=raw.length;raw+=delta;if(raw.length>16000)throw Error('model_size');
              // Most provider tokens cannot finish a sentence. Avoid repeatedly parsing the whole prefix.
              if(!/[.!?](?:\s|\\[nr])|\\n|"\s*}/.test(raw.slice(Math.max(0,previousLength-4))))return;
              const prefix=partialReply(raw);
              if(!prefix?.answer || prefix.answer.length<=sent.length)return;
              const valid=validateNaturalReply(prefix,records);
              if(!valid)throw Error('invalid_model_response');
              if(valid.answer.length<=sent.length)return;
              const signature=JSON.stringify([valid.kind,valid.ids]);
              if(metadata && metadata!==signature)throw Error('changed_sources');metadata=signature;
              if(!valid.answer.startsWith(sent))throw Error('changed_answer');
              send('delta',{kind:valid.kind,ids:valid.ids,text:valid.answer.slice(sent.length)});sent=valid.answer;
            },{signal:aborter.signal,maxBytes:524288,maxFrame:32768,maxEvents:2048});
            if(!complete)throw Error('incomplete_model_stream');
          }
          const reply=modelReply(source?.getReader?{response:raw}:source,records);
          if(!reply || (sent && (!reply.answer.startsWith(sent) || metadata!==JSON.stringify([reply.kind,reply.ids]))))throw Error('invalid_model_response');
          send('done',payload(reply));
        } catch(error) {
          if(!ended){try{fail(error?.message==='model_timeout'?'model_timeout':'stream_unavailable');}catch{}}
        } finally {
          clearTimeout(timer);aborter.signal.removeEventListener('abort',stop);signal?.removeEventListener('abort',externalAbort);
          if(!ended){ended=true;controller.close();}
        }
      };
      void process();
    },
    cancel(){ended=true;clearTimeout(timer);signal?.removeEventListener('abort',externalAbort);aborter.abort(new DOMException('Stopped','AbortError'));}
  });
}
