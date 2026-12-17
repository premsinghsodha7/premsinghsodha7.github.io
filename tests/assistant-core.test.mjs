import test from 'node:test';
import assert from 'node:assert/strict';
import { retrieve, selectedFacts, safeSource, whatsappLink, emailPayload } from '../assistant-core.js';

test('local AI can only select supplied facts and cannot render invented claims', () => {
  const records=[{id:'ledgercopilot',text:'Verified project scope.'}];
  assert.deepEqual(selectedFacts('{"ids":["ledgercopilot"]}',records),records);
  assert.deepEqual(selectedFacts('{"ids":["invented"],"answer":"Invented jobs"}',records),records);
  assert.deepEqual(selectedFacts('<script>bad()</script>',records),records);
  assert.deepEqual(selectedFacts('{"ids":null}',records),records);
});

test('portfolio retrieval distinguishes named projects from unrelated questions', () => {
  const records = [
    { title:'LedgerCopilot', keywords:['qwen','agent'], text:'A local model support agent.' },
    { title:'ContextForge', keywords:['bm25','retrieval'], text:'Local retrieval evaluation.' }
  ];
  assert.equal(retrieve('Explain ContextForge retrieval', records)[0].title, 'ContextForge');
  assert.deepEqual(retrieve('weather in Paris', records), []);
});
test('citations reject executable URLs and lookalike source hosts', () => {
  const origin='https://premsinghsodha7.github.io';
  assert.equal(safeSource('javascript:alert(1)',origin),null);
  assert.equal(safeSource('https://github.com.evil.example/x',origin),null);
  assert.equal(safeSource('https://github.com@evil.example/x',origin),null);
  assert.equal(safeSource('data:text/html,bad',origin),null);
  assert.equal(safeSource('portfolio.html#ai-projects',origin),origin+'/portfolio.html#ai-projects');
});
test('WhatsApp handoff encodes a reviewed brief without including the reply email', () => {
  const url=new URL(whatsappLink('971506606930',{project:'AI & Android',name:'Example',message:'A <prototype> & research',email:'private@example.com'}));
  assert.equal(url.origin,'https://wa.me');
  assert.match(url.searchParams.get('text'),/AI & Android/);
  assert.doesNotMatch(url.href,/private|example\.com/);
  assert.equal([...url.searchParams.keys()].join(','),'text');
  assert.throws(()=>whatsappLink('javascript:bad',{}));
});
test('email relay uses an opaque routing key and an allowlisted payload', () => {
  assert.throws(()=>emailPayload({email:'visitor@example.com',message:'A project proposal'},'owner@example.com'));
  const payload=emailPayload({name:'Visitor',email:'visitor@example.com',message:'A project proposal',project:'App\r\nBcc: bad@example.com',_cc:'attacker@example.com',recipient:'attacker@example.com'},'11111111-2222-3333-4444-555555555555');
  assert.equal(payload.email,'visitor@example.com');
  assert.equal(payload.recipient,undefined);assert.equal(payload._cc,undefined);
  assert.doesNotMatch(payload.subject,/[\r\n]/);
  assert.throws(()=>emailPayload({email:'invalid',message:'Enough content'},'11111111-2222-3333-4444-555555555555'));
});
