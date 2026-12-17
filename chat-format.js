// Deliberately small text formatter: no HTML, links, images, styles or event handlers.
export function answerBlocks(text) {
  const blocks=[];
  for(const part of String(text).split(/\n\s*\n/).filter(part=>part.trim())) {
    const lines=part.trim().split('\n');
    if(lines.every(line=>/^\s*(?:[-*•]|\d+[.)])\s+/.test(line))) {
      blocks.push({type:'list',items:lines.map(line=>line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/,''))});
    } else blocks.push({type:'paragraph',text:part.trim().replace(/^#{1,4}\s+/gm,'')});
  }
  return blocks;
}
function inline(node,text) {
  for(const part of text.split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g)) {
    const tag=part.startsWith('**') && part.endsWith('**')?'strong':part.startsWith('`') && part.endsWith('`')?'code':null;
    if(tag){const span=node.ownerDocument.createElement(tag);span.textContent=part.slice(tag==='strong'?2:1,tag==='strong'?-2:-1);node.append(span);}
    else node.append(node.ownerDocument.createTextNode(part));
  }
}
export function renderAnswer(node,text) {
  node.replaceChildren();node.classList.add('rich-answer');
  for(const block of answerBlocks(text)) {
    const child=node.ownerDocument.createElement(block.type==='list'?'ul':'p');
    if(block.type==='list') for(const item of block.items){const li=node.ownerDocument.createElement('li');inline(li,item);child.append(li);}
    else inline(child,block.text);
    node.append(child);
  }
}
