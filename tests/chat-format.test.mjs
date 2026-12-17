import test from 'node:test';
import assert from 'node:assert/strict';
import {answerBlocks,renderAnswer} from '../chat-format.js';
// Tiny text-only DOM stand-in catches accidental HTML insertion without browser dependencies.
class Node {
 constructor(tag,doc){this.tag=tag;this.ownerDocument=doc;this.children=[];this.classList={add(){}};}
 set innerHTML(value){throw Error('HTML must never be inserted');}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 set textContent(text){this.children=[String(text)];}
 get textContent(){return this.children.map(n=>typeof n==='string'?n:n.textContent).join('');}
}
const doc={createElement(tag){return new Node(tag,doc);},createTextNode(text){return String(text);}};
test('answer formatting preserves paragraphs, lists and emphasis without interpreting HTML or links',()=>{
 const node=doc.createElement('div');const text='**Architecture** uses `Python`.\n\n- Retrieval\n- Human review\n\n<img src=x onerror=alert(1)> https://evil.invalid';
 renderAnswer(node,text);
 assert.equal(node.children[1].tag,'ul');assert.equal(node.children[1].children.length,2);
 assert.match(node.textContent,/<img src=x onerror=alert\(1\)>/);
 const tags=[];function walk(n){if(typeof n==='string')return;tags.push(n.tag);n.children.forEach(walk);}walk(node);
 assert.ok(tags.includes('strong'));assert.ok(tags.includes('code'));assert.ok(!tags.includes('a'));assert.ok(!tags.includes('img'));
 assert.deepEqual(answerBlocks('Hello\nworld'),[{type:'paragraph',text:'Hello\nworld'}]);
});

test('long explanations become readable paragraphs without losing any sentence',()=>{
 const sentences=Array.from({length:8},(_,i)=>'Sentence '+String.fromCharCode(65+i)+' '+('documented detail '.repeat(10)).trim()+'.');
 const blocks=answerBlocks(sentences.join(' '));assert.ok(blocks.length>1);assert.ok(blocks.every(block=>block.type==='paragraph'));
 assert.equal(blocks.map(block=>block.text).join(' '),sentences.join(' '));
});
