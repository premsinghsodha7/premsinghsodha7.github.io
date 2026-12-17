// Owner activation only: the endpoint is public, never an API key.
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chatEndpoint} from '../hosted-chat.js';
const endpoint=process.argv[2];
if(!endpoint || !chatEndpoint({endpoint},'https://premsinghsodha7.github.io'))throw Error('Pass an exact HTTPS workers.dev /v1/chat URL without credentials, query, or fragment.');
const root=process.argv[3]?resolve(process.argv[3]):resolve(dirname(fileURLToPath(import.meta.url)),'..');
const origin=new URL(endpoint).origin;
const updates=[];
for(const page of ['index.html','portfolio.html']) {
 const path=resolve(root,page);const html=await readFile(path,'utf8');
 let changed=false;
 const next=html.replace(/connect-src ([^;]+);/,(_,sources)=>{
  changed=true;const list=sources.split(/\s+/).filter(x=>!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(x));
  return 'connect-src '+[...list,origin].join(' ')+';';
 });
 if(!changed)throw Error('Missing connect-src CSP in '+page);
 updates.push([path,next]);
}
for(const [path,html] of updates)await writeFile(path,html);
await writeFile(resolve(root,'data/chat.json'),JSON.stringify({endpoint,provider:'Cloudflare Workers AI',timeoutMs:15000},null,2)+'\n');
console.log('Configured exact public AI endpoint and CSP. Verify /health and a real model response before publishing.');
