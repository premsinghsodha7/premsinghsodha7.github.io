import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHandler, modelReply } from '../backend/worker.js';
import { chatEndpoint, remoteFacts, askHosted } from '../hosted-chat.js';

const origin='https://premsinghsodha7.github.io';
const records=[{id:'mobile',title:'Mobile',keywords:['android','kotlin'],text:'Published Android work.'},{id:'ai',title:'AI',keywords:['python','llm'],text:'Published Python work.'}];
const handler=createHandler(records);
function database(migrate=true) {
 const db=new DatabaseSync(':memory:');
 if(migrate) db.exec(readFileSync(new URL('../backend/migrations/0001_limits.sql',import.meta.url),'utf8'));
 return {db,prepare(sql){const q=db.prepare(sql);let params=[];const statement={bind(...p){params=p;return statement;},async first(){return q.get(...params)??null;},async run(){return q.run(...params);}};return statement;}};
}
function setup(migrate=true) {
 const CHAT_LIMITS=database(migrate);let calls=[];
 return {env:{CHAT_LIMITS,AI:{async run(model,params){calls.push({model,params});return {choices:[{message:{content:'{"kind":"answer","answer":"Prem’s published work includes Android.","ids":["mobile"]}'}}]};}}},calls};
}
function request(question='Android projects',ip='192.0.2.1',overrides={}) {return new Request('https://test.workers.dev/v1/chat',{method:'POST',headers:{origin,'content-type':'application/json','CF-Connecting-IP':ip},body:JSON.stringify({question}),...overrides});}
const body=async (r,env)=> (await handler(r,env)).json();

test('exact origin and preflight restrictions block before inference',async()=>{
 const {env,calls}=setup();
 for(const value of [null,'https://evil.example',origin+'.evil.example']) {
  const r=request();if(value===null)r.headers.delete('origin');else r.headers.set('origin',value);
  assert.equal((await handler(r,env)).status,403);
 }
 const r=new Request('https://test.workers.dev/v1/chat',{method:'OPTIONS',headers:{origin,'access-control-request-method':'POST','access-control-request-headers':'content-type'}});
 assert.equal((await handler(r,env)).status,204);
 r.headers.set('access-control-request-headers','Authorization');assert.equal((await handler(r,env)).status,403);
 assert.equal(calls.length,0);
});
test('bounded request schema rejects extra keys, control characters and oversized streamed bodies',async()=>{
 const {env,calls}=setup();
 for(const value of [{question:'Android',model:'override'},{question:'x'},{question:'x'.repeat(601)},{question:'bad\u0000question'},['Android']]) {
  assert.equal((await handler(request('x','192.0.2.1',{body:JSON.stringify(value)}),env)).status,400);
 }
 const stream=new ReadableStream({start(c){c.enqueue(new TextEncoder().encode(' '.repeat(24577)));c.close();}});
 assert.equal((await handler(request('x','192.0.2.1',{body:stream,duplex:'half'}),env)).status,400);
 assert.equal(calls.length,0);
});
test('AI binding receives only bounded question and server facts; response contains validated IDs only',async()=>{
 const {env,calls}=setup();const r=await handler(request(),env);const payload=await r.json();
 assert.deepEqual(payload,{mode:'ai',kind:'answer',answer:'Prem’s published work includes Android.',ids:['mobile'],picks:[{id:'mobile',sentences:[0]}]});assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('access-control-allow-origin'),origin);
 assert.equal(calls[0].model,'@cf/zai-org/glm-4.7-flash');assert.equal(calls[0].params.max_completion_tokens,896);
 assert.equal(calls[0].params.chat_template_kwargs.enable_thinking,false);assert.equal(calls[0].params.store,false);
 assert.deepEqual(JSON.parse(calls[0].params.messages[1].content),{context:[],question:'Android projects'});
 const stored=JSON.stringify(env.CHAT_LIMITS.db.prepare('SELECT * FROM chat_limits').all());assert.doesNotMatch(stored,/Android|192\.0\.2\.1/);
});
test('atomic SQLite reservations cap parallel requests before AI invocation',async()=>{
 const {env,calls}=setup();const results=await Promise.all(Array.from({length:14},()=>body(request(),env)));
 assert.equal(calls.length,6);assert.equal(results.filter(x=>x.reason==='rate_limit').length,8);
 const now=Math.floor(Date.now()/1000),day=Math.floor(now/86400);
 env.CHAT_LIMITS.db.prepare('INSERT OR REPLACE INTO chat_limits VALUES (?,199,?)').run(`global:${day}`,(day+1)*86400+3600);
 const boundary=await Promise.all(['192.0.2.2','192.0.2.3'].map(ip=>body(request('Android',ip),env)));
 assert.equal(boundary.filter(x=>x.mode==='ai').length,1);assert.equal(boundary.filter(x=>x.reason==='daily_limit').length,1);assert.equal(calls.length,7);
});
test('daily network cap survives minute-window expiry and expired counters reset',async()=>{
 const {env,calls}=setup();await body(request(),env);
 env.CHAT_LIMITS.db.exec("UPDATE chat_limits SET count=40 WHERE key LIKE 'network:%'; UPDATE chat_limits SET expires_at=0 WHERE key LIKE 'minute:%';");
 assert.equal((await body(request(),env)).reason,'daily_limit');assert.equal(calls.length,1);
 env.CHAT_LIMITS.db.exec('UPDATE chat_limits SET expires_at=0');await body(request(),env);assert.equal(calls.length,2);
});
test('database failure fails closed, invalid model data and provider errors preserve facts',async()=>{
 const {env,calls}=setup(false);assert.equal((await body(request(),env)).reason,'temporarily_unavailable');assert.equal(calls.length,0);
 const healthy=setup();
 for(const result of [{response:'not JSON'},{response:'{"ids":["invented"]}'},{response:'{"ids":["mobile","ai","mobile"]}'}]){
  healthy.env.AI.run=async()=>result;const fallback=await body(request(),healthy.env);assert.equal(fallback.mode,'facts');assert.match(fallback.reason,/^invalid_model_/);
 }
 healthy.env.AI.run=async()=>{throw Error('upstream');};assert.equal((await body(request(),healthy.env)).reason,'temporarily_unavailable');
});
test('semantic index permits source selection without literal keyword matches and handles unrelated questions',async()=>{
 const {env}=setup();env.AI.run=async(_,params)=>{assert.match(params.messages[0].content,/Published Python/);return {response:'{"kind":"outside","answer":"I can help you explore Prem’s work instead.","ids":[]}'};};
 assert.deepEqual(await body(request('weather in Paris'),env),{mode:'ai',kind:'outside',answer:'I can help you explore Prem’s work instead.',picks:[],ids:[]});
 assert.equal(modelReply({response:'{"kind":"answer","picks":[{"id":"mobile","sentences":[99]}]}'},records),null);
});
test('health checks actual database migration, not just binding presence',async()=>{
 const r=new Request('https://test.workers.dev/health');assert.equal((await handler(r,setup(false).env)).status,503);assert.equal((await handler(r,setup().env)).status,200);
});
test('client endpoint and source validation reject credentials, lookalikes and invented IDs',()=>{
 const valid='https://prem-insights.account.workers.dev/v1/chat';assert.equal(chatEndpoint({endpoint:valid},origin),valid);
 for(const endpoint of ['http://prem.a.workers.dev/v1/chat','https://u:p@prem.a.workers.dev/v1/chat',valid+'?key=oops',valid+'#x','https://prem.a.workers.dev:8443/v1/chat','https://a.workers.dev.evil/v1/chat'])assert.equal(chatEndpoint({endpoint},origin),null);
 assert.equal(remoteFacts({mode:'ai',ids:['invented']},records),null);assert.equal(remoteFacts({mode:'ai',ids:[]},records),null);
 assert.deepEqual(remoteFacts({mode:'ai',kind:'unknown',picks:[]},records),{mode:'ai',kind:'unknown',picks:[],ids:[],records:[]});
});
test('client omits credentials, rejects large responses and propagates cancellation',async()=>{
 const c=new AbortController();let options;
 const result=await askHosted('https://prem.a.workers.dev/v1/chat',' Android ',c.signal,async(_,opts)=>{options=opts;return Response.json({mode:'ai',ids:['mobile']});});
 assert.equal(result.mode,'ai');assert.equal(options.credentials,'omit');assert.equal(options.referrerPolicy,'no-referrer');assert.equal(options.redirect,'error');assert.deepEqual(JSON.parse(options.body),{question:'Android',context:[]});assert.equal(options.signal,c.signal);
 await assert.rejects(askHosted('https://prem.a.workers.dev/v1/chat','hi',c.signal,async()=>new Response('x'.repeat(32769))),/Unexpected/);
 c.abort();await assert.rejects(askHosted('https://prem.a.workers.dev/v1/chat','hi',c.signal,async(_,opts)=>{opts.signal.throwIfAborted();}),{name:'AbortError'});
});

test('missing AI or trusted edge IP falls back without consuming inference',async()=>{
 const {env,calls}=setup();const noIp=request();noIp.headers.delete('CF-Connecting-IP');
 assert.equal((await body(noIp,env)).reason,'temporarily_unavailable');
 assert.equal((await body(request(),{CHAT_LIMITS:env.CHAT_LIMITS})).reason,'temporarily_unavailable');assert.equal(calls.length,0);
});

test('a slow provider returns bounded fallback without holding the request open',async(t)=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const {env}=setup();let start;const started=new Promise(resolve=>{start=resolve;});
 env.AI.run=()=>{start();return new Promise(()=>{});};
 const pending=body(request(),env);await started;t.mock.timers.tick(22000);
 assert.deepEqual(await pending,{mode:'facts',kind:'answer',ids:['mobile'],picks:[{id:'mobile',sentences:[0]}],reason:'model_timeout'});
});

test('provider JSON fences are accepted without accepting unstructured prose or unsafe content',()=>{
 const valid={kind:'answer',answer:'Prem works on Android.',ids:['mobile']};
 assert.deepEqual(modelReply({response:'```json\n'+JSON.stringify(valid)+'\n```'},records),valid);
 assert.equal(modelReply({response:'An answer before '+JSON.stringify(valid)},records),null);
 assert.equal(modelReply({response:'```json\n'+JSON.stringify({...valid,answer:'Visit https://evil.invalid'})+'\n```'},records),null);
});
