import test from 'node:test';
import assert from 'node:assert/strict';
import {createAnswerStream,partialReply} from '../backend/streaming.js';
import {readEvents,eventBytes} from '../event-stream.js';
import {askHosted,remoteFacts} from '../hosted-chat.js';
import {createWordReveal} from '../chat-reveal.js';
const records=[{id:'ledgercopilot',title:'LedgerCopilot',text:'A Python tool using synthetic data. It has two read-only tools.'}];
const local={kind:'answer',ids:['ledgercopilot'],picks:[{id:'ledgercopilot',sentences:[0]}]};
const encoder=new TextEncoder();
const token=text=>encoder.encode('data: '+JSON.stringify({choices:[{delta:{content:text},finish_reason:null}]})+'\n\n');
const end=()=>encoder.encode('data: [DONE]\n\n');
const envelope=answer=>JSON.stringify({kind:'answer',ids:['ledgercopilot'],answer});
function provider(raw){return new ReadableStream({start(c){for(let i=0;i<raw.length;i+=7)c.enqueue(token(raw.slice(i,i+7)));c.enqueue(end());c.close();}});}
async function collect(stream,options){const events=[];await readEvents(stream,e=>events.push({event:e.event,...JSON.parse(e.data)}),options);return events;}

test('real deltas are released before the provider finishes, with frozen sources',async()=>{
 let upstream,first;const firstDelta=new Promise(resolve=>{first=resolve;});
 const source=new ReadableStream({start(c){upstream=c;}});
 const stream=createAnswerStream(async()=>source,records,local);const events=[];
 const reading=readEvents(stream,e=>{const p=JSON.parse(e.data);events.push({event:e.event,...p});if(e.event==='delta')first(p);});
 upstream.enqueue(token('{"kind":"answer","ids":["ledgercopilot"],"answer":"A Python tool uses synthetic data. '));
 const partial=await firstDelta;assert.equal(partial.text,'A Python tool uses synthetic data.');assert.equal(events.some(e=>e.event==='done'),false);
 upstream.enqueue(token('It has two read-only tools."}'));upstream.enqueue(end());upstream.close();await reading;
 assert.equal(events.at(-1).mode,'ai');assert.equal(events.at(-1).answer,'A Python tool uses synthetic data. It has two read-only tools.');
});
test('partial JSON holds incomplete sentences, escaped quotes and Unicode pairs',()=>{
 const prefix='```json\n{"kind":"answer","ids":["ledgercopilot"],"answer":"';
 assert.equal(partialReply(prefix+'A partial sentence').answer,'');
 assert.equal(partialReply(prefix+'A complete sentence. Next').answer,'A complete sentence. ');
 assert.equal(partialReply(prefix+'A \\"quoted\\" tool. ').answer,'A "quoted" tool. ');
 assert.equal(partialReply(prefix+'A rocket \\ud83d').answer,'');
 assert.match(partialReply(prefix+'A rocket \\ud83d\\ude80. ').answer,/🚀/);
 assert.equal(partialReply('{"answer":"first","ids":[]'),null);
});
test('split unsafe URLs and unsupported numbers are never emitted as text',async()=>{
 for(const raw of [envelope('A Python tool. Visit https://evil.invalid. '),envelope('An accuracy of 99% was achieved. '),envelope('<img src=x onerror=alert(1)>')]){
  const events=await collect(createAnswerStream(async()=>provider(raw),records,local));
  assert.equal(events.at(-1).mode,'facts');assert.doesNotMatch(events.filter(e=>e.event==='delta').map(e=>e.text).join(''),/https:|99|<img/);
 }
});
test('a changed final source and truncated stream fail closed',async()=>{
 for(const raw of ['{"kind":"answer","ids":["ledgercopilot"],"answer":"A Python tool. ","ids":["invented"]}',envelope('A Python tool.').slice(0,-2)]){
  const events=await collect(createAnswerStream(async()=>provider(raw),records,local));assert.equal(events.at(-1).mode,'facts');
 }
});
test('stream deadline returns a bounded fallback and consumer cancellation cancels upstream',async(t)=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const stream=createAnswerStream(()=>new Promise(()=>{}),records,local);const reading=collect(stream);t.mock.timers.tick(22000);
 assert.equal((await reading).at(-1).reason,'model_timeout');
 let canceled=false;const source=new ReadableStream({start(c){c.enqueue(token('{"kind":'));},cancel(){canceled=true;}});
 const output=createAnswerStream(async()=>source,records,local);const reader=output.getReader();await reader.read();await Promise.resolve();await reader.cancel();await Promise.resolve();await Promise.resolve();assert.equal(canceled,true);
});
test('SSE decoding handles split UTF-8 and CRLF, bounds frames, and cancels oversized input',async()=>{
 const bytes=encoder.encode('event: delta\r\ndata: {"text":"café 🚀"}\r\n\r\n');
 const frames=[];await readEvents(new ReadableStream({start(c){for(const byte of bytes)c.enqueue(Uint8Array.of(byte));c.close();}}),e=>frames.push(e));assert.deepEqual(JSON.parse(frames[0].data),{text:'café 🚀'});
 let canceled=false;const huge=new ReadableStream({start(c){c.enqueue(encoder.encode('data: '+ 'x'.repeat(100)));},cancel(){canceled=true;}});
 await assert.rejects(readEvents(huge,()=>{},{maxFrame:30}),/large/);assert.equal(canceled,true);
});
test('browser consumes incremental SSE, validates full prefixes, and requires a final event',async()=>{
 const updates=[];let options;
 const final=await askHosted('https://prem.a.workers.dev/v1/chat','LedgerCopilot',new AbortController().signal,async(_,opts)=>{options=opts;return new Response(createAnswerStream(async()=>provider(envelope('A Python tool uses synthetic data. It has two read-only tools.')),records,local),{headers:{'content-type':'text/event-stream'}});},[],partial=>{assert.ok(remoteFacts(partial,records));updates.push(partial.answer);});
 assert.equal(options.headers.Accept,'text/event-stream');assert.ok(updates.length>=2);assert.equal(final.mode,'ai');assert.equal(final.answer,updates.at(-1));
 const broken=new ReadableStream({start(c){c.enqueue(eventBytes('delta',{kind:'answer',ids:['ledgercopilot'],text:'A Python tool.'}));c.close();}});
 await assert.rejects(askHosted('https://prem.a.workers.dev/v1/chat','LedgerCopilot',new AbortController().signal,async()=>new Response(broken,{headers:{'content-type':'text/event-stream'}})),/Interrupted/);
});
test('word reveal progresses, catches up, resolves on Stop and skips motion when requested',async()=>{
 let queue=[],painted=[];const schedule=fn=>{queue.push(fn);return fn;},cancel=fn=>{queue=queue.filter(item=>item!==fn);};
 const reveal=createWordReveal({paint:text=>painted.push(text),schedule,cancel});reveal.push('A useful answer with several words.');assert.ok(painted[0].length<'A useful answer with several words.'.length);
 const finished=reveal.finish('A useful answer with several words.');while(queue.length)queue.shift()();await finished;assert.equal(painted.at(-1),'A useful answer with several words.');assert.equal(queue.length,0);
 const stopped=createWordReveal({paint:()=>{},schedule,cancel});stopped.push('A long answer still arriving');const pending=stopped.finish('A long answer still arriving');stopped.stop();await pending;assert.equal(queue.length,0);
 const instant=[];const reduced=createWordReveal({paint:text=>instant.push(text),instant:()=>true});reduced.push('Available text at once.');await reduced.finish('Available text at once.');assert.equal(instant[0],'Available text at once.');
});
