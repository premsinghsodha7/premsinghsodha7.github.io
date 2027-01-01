import {bridgeUrl} from './config.mjs';
import {planWorkflow, createsDependencyCycle, agentSetupIssues, selectModelTargets} from './src/workflows.mjs?v=12';
import {assessComplexity} from './src/routing.mjs';

const $ = id => document.getElementById(id);
// Session-only state. No browser storage, cookies, or durable backend state.
const connections = new Map();
let agents = [], selectedAgentId = null, linkSource = null, linking = false, active = null, sessionEpoch = 0;
const pendingConnections = new Set();
const templates = {
  blank:{name:'', instructions:'', skills:''},
  planner:{name:'Planner',instructions:'Break the task into a clear plan and identify assumptions.',skills:'Sequence steps and highlight dependencies.'},
  reviewer:{name:'Reviewer',instructions:'Review selected inputs against the task and identify gaps.',skills:'Explain uncertainty and give actionable feedback.'},
  writer:{name:'Writer',instructions:'Prepare a clear response using the selected inputs.',skills:'Be concise and preserve important caveats.'},
};
const message = (id, text) => { $(id).textContent = text; };
if (!bridgeUrl) { $('connect').disabled = true; message('connect-status', 'Preview only: the hosted bridge is not configured.'); }
function updateProviderFields() { $('region-field').hidden = $('provider').value !== 'bedrock'; }
$('provider').addEventListener('change', updateProviderFields);
updateProviderFields();
const option = (value, label) => { const item = document.createElement('option'); item.value=value; item.textContent=label; return item; };
function bridge(path, key, data, signal) {
  const secure = /^https:\/\/[a-z0-9.-]+(?::\d+)?$/.test(bridgeUrl);
  const localTest = bridgeUrl === location.origin && location.hostname === '127.0.0.1' && location.protocol === 'http:';
  if (!bridgeUrl || (!secure && !localTest)) throw Error('The hosted bridge is not configured in this preview.');
  return fetch(bridgeUrl + path, {method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json','X-Provider-Key':key},body:JSON.stringify(data),signal}).then(async response => {
    const result = await response.json();
    if (!response.ok) throw Error(typeof result.error === 'string' ? result.error : 'Bridge request failed.');
    return result;
  });
}
function renderConnections() {
  const list = $('connections-list'); list.replaceChildren();
  for (const [id, connection] of connections) {
    const card=document.createElement('div'), title=document.createElement('b'), detail=document.createElement('small'), remove=document.createElement('button');
    card.className='card'; title.textContent=connection.name; detail.textContent=`${connection.provider} · ${connection.models.length} models${connection.partial?' · partial list':''}`;
    remove.className='secondary'; remove.textContent='Disconnect'; remove.onclick=()=>{if(active){active.stopped=true;active.controller.abort();message('run-status','Connection removed; in-flight outcome may be unknown.');}connections.delete(id); for(const agent of agents){if(agent.connectionId===id){agent.connectionId='';agent.model='';}} renderConnections();renderAgents();};
    card.append(title,detail,remove); list.append(card);
  }
  updateBulkProviders();
  for (const id of ['standard-tier','complex-tier']) {
    const select=$(id), previous=select.value; select.replaceChildren(option('', 'Not configured'));
    for (const [connectionId, connection] of connections) for (const model of connection.models) select.append(option(JSON.stringify([connectionId,model]),`${connection.name} · ${model}`));
    select.value=[...select.options].some(item=>item.value===previous)?previous:'';
  }
}
function updateBulkProviders(){
  const select=$('bulk-provider'),previous=select.value;select.replaceChildren(option('','Choose a connection'));
  for(const [id,connection] of connections)select.append(option(id,connection.name));
  select.value=connections.has(previous)?previous:'';updateBulkModels();
}
function updateBulkModels(){
  const select=$('bulk-model'),previous=select.value,entry=connections.get($('bulk-provider').value);
  select.replaceChildren(option('','Choose a model'));
  for(const model of entry?.models || [])select.append(option(model,model));
  select.value=[...select.options].some(item=>item.value===previous)?previous:'';
}
$('bulk-provider').onchange=()=>{updateBulkModels();$('bulk-model-id').value='';};
$('bulk-model').onchange=()=>{$('bulk-model-id').value=$('bulk-model').value;};
$('bulk-apply').onclick=()=>{
  if(active){message('bulk-status','Wait until the current run finishes.');return;}
  const id=$('bulk-provider').value,model=$('bulk-model-id').value.trim(),entry=connections.get(id);
  if(!agents.length){message('bulk-status','Add agents before assigning models.');return;}
  if(!entry || !model){message('bulk-status','Choose a connected provider and enter or select a model ID.');return;}
  const targets=selectModelTargets(agents,[...connections.keys()],$('bulk-scope').value);
  for(const agent of targets){agent.mode='manual';agent.connectionId=id;agent.model=model;}
  renderAgents();message('bulk-status',targets.length?`Assigned ${entry.name} / ${model} to ${targets.length} agent${targets.length===1?'':'s'}. Model access is checked when you run.`:'No agents need a manual model; automatic routing was kept.');
};
$('connect').onclick=async()=>{
  const provider=$('provider').value, region=$('region').value, key=$('provider-key').value, name=$('connection-name').value.trim() || provider;
  $('provider-key').value='';
  if(!key){message('connect-status','Enter a provider key.');return;}
  const epoch=sessionEpoch, controller=new AbortController(); pendingConnections.add(controller);
  $('connect').disabled=true; message('connect-status','Contacting provider through the bridge…');
  try {
    const result=await bridge('/api/models',key,{provider,region},controller.signal);
    if(epoch!==sessionEpoch) return;
    if(!Array.isArray(result.models) || !result.models.every(item=>typeof item==='string')) throw Error('Invalid model list.');
    connections.set(crypto.randomUUID(),{provider,region,key,name,models:result.models,partial:!!result.partial});
    $('connection-name').value=''; renderConnections(); renderAgents();
    message('connect-status',`${name} connected for this tab. Select compatible models before running.`);
  } catch(error){if(epoch===sessionEpoch) message('connect-status',error.message || 'Connection failed.');}
  finally{pendingConnections.delete(controller);$('connect').disabled=false;}
};
const svgNS='http://www.w3.org/2000/svg';
let dragging=null;
function drawLines(pointer=null) {
  const map=$('workflow-map'), svg=map.querySelector('svg'); if(!svg)return;
  svg.replaceChildren(); const defs=document.createElementNS(svgNS,'defs'), marker=document.createElementNS(svgNS,'marker'), arrow=document.createElementNS(svgNS,'path');marker.setAttribute('id','edge-arrow');marker.setAttribute('viewBox','0 0 10 10');marker.setAttribute('refX','9');marker.setAttribute('refY','5');marker.setAttribute('markerWidth','6');marker.setAttribute('markerHeight','6');marker.setAttribute('orient','auto');arrow.setAttribute('d','M 0 0 L 10 5 L 0 10 z');arrow.setAttribute('fill','#8c80e9');marker.append(arrow);defs.append(marker);svg.append(defs); const bounds=map.getBoundingClientRect();
  svg.setAttribute('viewBox',`0 0 ${bounds.width} ${bounds.height}`);
  const pos=(id,side)=>{const el=map.querySelector(`[data-role-id="${id}"]`);if(!el)return null;const r=el.getBoundingClientRect();return {x:(side==='out'?r.right:r.left)-bounds.left,y:r.top+r.height/2-bounds.top};};
  function line(a,b,preview=false){if(!a||!b)return;const path=document.createElementNS(svgNS,'path');const bend=Math.max(45,Math.abs(b.x-a.x)*.45);path.setAttribute('d',`M ${a.x} ${a.y} C ${a.x+bend} ${a.y}, ${b.x-bend} ${b.y}, ${b.x} ${b.y}`);path.setAttribute('class',preview?'edge preview':'edge');if(!preview)path.setAttribute('marker-end','url(#edge-arrow)');svg.append(path);}
  for(const target of agents)for(const source of target.dependsOn)line(pos(source,'out'),pos(target.id,'in'));
  if(dragging && pointer)line(pos(dragging.source,'out'),{x:pointer.x-bounds.left,y:pointer.y-bounds.top},true);
}
function finishConnection(sourceId,targetId){
  const source=agents.find(a=>a.id===sourceId), target=agents.find(a=>a.id===targetId);
  if(!source||!target||sourceId===targetId){message('link-status','Choose a different receiving role.');return false;}
  if(target.dependsOn.includes(sourceId)){message('link-status','These roles are already connected.');return false;}
  if(createsDependencyCycle(agents,targetId,sourceId)){message('link-status','That connection would create a cycle.');return false;}
  target.dependsOn.push(sourceId);selectedAgentId=targetId;message('link-status',`Connected ${source.name.trim() || 'Unnamed role'} → ${target.name.trim() || 'Unnamed role'}.`);return true;
}
window.addEventListener('resize',()=>drawLines());
new ResizeObserver(()=>drawLines()).observe($('workflow-map'));
function renderMap() {
  const map=$('workflow-map'); map.replaceChildren(); const svg=document.createElementNS(svgNS,'svg');svg.setAttribute('aria-hidden','true');svg.classList.add('edge-layer');map.append(svg);
  if (!agents.length) {
    const empty=document.createElement('div'); empty.className='map-empty';
    const title=document.createElement('b'); title.textContent='Your team starts here';
    empty.append(title,document.createTextNode('Choose a role above and add it to your workflow.')); map.append(empty);
  }
  for (const [index,agent] of agents.entries()) {
    const node=document.createElement('button'), badge=document.createElement('span'), title=document.createElement('b'), detail=document.createElement('small'), modelInfo=document.createElement('small'), hint=document.createElement('span');
    node.type='button'; node.className='node'; node.classList.toggle('link-source',linking && linkSource===agent.id); node.dataset.roleId=agent.id;
    node.setAttribute('aria-pressed', String(agent.id===selectedAgentId));
    badge.className='node-badge'; badge.textContent=String(index+1).padStart(2,'0');
    title.textContent=agent.name.trim() || 'Unnamed role';
    detail.textContent=agent.dependsOn.length ? 'Receives: '+agent.dependsOn.map(id=>agents.find(item=>item.id===id)?.name.trim() || 'Unnamed role').join(', ') : 'Starts from the task';
    modelInfo.className='node-model'; modelInfo.textContent=agent.mode==='auto'?'Model: automatic tier':(agent.model && connections.has(agent.connectionId)?`${connections.get(agent.connectionId).name} · ${agent.model}`:'Model: not configured');
    hint.className='node-hint'; hint.textContent=agent.id===selectedAgentId?'Editing':'Select to edit';
    node.onclick=()=>{
      if(linking){
        if(!linkSource){linkSource=agent.id;message('link-status',`From ${agent.name.trim() || 'Unnamed role'}: select the receiving role.`);renderMap();}
        else if(linkSource===agent.id){message('link-status','Choose a different receiving role.');}
        else if(agent.dependsOn.includes(linkSource)){message('link-status','These roles are already connected. Choose another receiving role.');}
        else if(createsDependencyCycle(agents,agent.id,linkSource)){message('link-status','That connection would create a cycle. Choose another receiving role.');}
        else{finishConnection(linkSource,agent.id);linking=false;linkSource=null;renderAgents();}
      }else{selectedAgentId=agent.id;renderAgents();}
      map.querySelector(`[data-role-id="${agent.id}"]`)?.focus();
    };
    node.append(badge,title,detail,modelInfo,hint);
    const wrapper=document.createElement('div'), handle=document.createElement('button');wrapper.className='node-wrap';handle.type='button';handle.className='output-handle';handle.textContent='+';handle.setAttribute('aria-label',`Connect output from ${agent.name.trim() || 'Unnamed role'}`);handle.title='Drag to a receiving role or click to connect';
    handle.onclick=()=>{if(dragging?.moved)return;linking=true;linkSource=agent.id;message('link-status',`From ${agent.name.trim() || 'Unnamed role'}: select the receiving role.`);renderMap();};
    handle.onpointerdown=event=>{if(event.button!==0)return;dragging={source:agent.id,startX:event.clientX,startY:event.clientY,moved:false};handle.setPointerCapture(event.pointerId);};
    handle.onpointermove=event=>{if(!dragging)return;if(Math.hypot(event.clientX-dragging.startX,event.clientY-dragging.startY)>5)dragging.moved=true;if(dragging.moved)drawLines({x:event.clientX,y:event.clientY});};
    handle.onpointerup=event=>{if(!dragging)return;const state=dragging;if(!state.moved){dragging=null;return;}const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('.node');dragging=null;if(target)finishConnection(state.source,target.dataset.roleId);else message('link-status','Drop on a receiving role to connect.');renderAgents();};
    handle.onpointercancel=()=>{dragging=null;drawLines();message('link-status','Connection cancelled.');};
    wrapper.append(node,handle);map.append(wrapper);
  }
  requestAnimationFrame(()=>drawLines());
  $('create-starter').disabled=agents.length>0; $('starter-status').textContent=agents.length?'Team starters are available when the workflow is empty.':'Starters add two roles and one handoff.';
  $('link-new').disabled=!selectedAgentId; $('link-new-label').textContent=selectedAgentId ? `New role receives output from ${agents.find(item=>item.id===selectedAgentId)?.name.trim() || 'selected role'}` : 'New roles start from the task';
  $('link-roles').textContent=linking?'Cancel connection':'Connect roles';
  const links=$('workflow-links');links.replaceChildren();
  for(const target of agents) for(const sourceId of target.dependsOn){
    const source=agents.find(item=>item.id===sourceId);if(!source)continue;
    const row=document.createElement('div'), text=document.createElement('span'), remove=document.createElement('button');
    text.textContent=`${source.name.trim() || 'Unnamed role'} → ${target.name.trim() || 'Unnamed role'}`;
    remove.type='button';remove.className='secondary';remove.textContent='Remove';remove.setAttribute('aria-label',`Remove connection ${text.textContent}`);
    remove.onclick=()=>{target.dependsOn=target.dependsOn.filter(id=>id!==sourceId);message('link-status','Connection removed.');renderAgents();};
    row.append(text,remove);links.append(row);
  }
}
$('link-roles').onclick=()=>{linking=!linking;linkSource=null;message('link-status',linking?'Select the role that sends its output.':'Connection cancelled.');renderMap();};
function renderAgents(){
  $('setup-review').replaceChildren();
  if (!agents.some(agent=>agent.id===selectedAgentId)) selectedAgentId=agents[0]?.id || null;
  renderMap(); const list=$('agents'); list.replaceChildren();
  const index=agents.findIndex(agent=>agent.id===selectedAgentId);
  if(index<0)return;
  const agent=agents[index];
  const card=document.createElement('div'); card.className='agent';
  card.innerHTML='<label class="agent-switch">Editing agent<select class="agent-select"></select></label><div class="agent-head"><div><span>ROLE DETAILS</span><strong></strong></div><div class="agent-actions"><button type="button" class="secondary duplicate">Duplicate</button><button type="button" class="secondary remove">Remove role</button></div></div><p class="editor-intro">Define what this role does, which model it uses, and what it receives.</p><p class="setup-status" role="status"></p><div class="quick-connect"><label>Send this agent’s output to<select class="target-role"></select></label><button type="button" class="secondary connect-target">Connect</button></div><p class="target-status" role="status"></p><button type="button" class="secondary connect-from">Or select a role on the canvas →</button><div class="connect-grid"><label>Role name<input class="name" maxlength="200"></label><label>Routing<select class="mode"><option value="manual">Choose provider and model</option><option value="auto">Use automatic tier</option></select></label></div><label>Responsibility<textarea class="instructions" maxlength="14000" placeholder="Describe what this agent is responsible for…"></textarea></label><label>Skills and methods<textarea class="skills" maxlength="14000" placeholder="Describe the methods and skills this agent should use…"></textarea></label><div class="skill-tools"><label>Suggested skill<select class="skill-preset"><option value="">Choose a suggestion</option><option value="Identify assumptions and ask for missing context.">Identify assumptions</option><option value="Summarize findings clearly and cite uncertainty.">Summarize clearly</option><option value="Check the work for gaps and inconsistencies.">Review for gaps</option><option value="Break complex work into practical steps.">Break down work</option></select></label><button type="button" class="secondary add-skill">Add to skills</button></div><p class="dependency-help">Suggestions add editable instructions; they do not install tools.</p><p class="model-help">Connect a provider above, then choose one of its discovered models or enter a compatible model ID. Automatic routing uses the task tier settings.</p><div class="connect-grid"><label>Provider connection<select class="connection"></select></label><label>Model ID <span class="muted">· choose or enter</span><input class="model" aria-label="Model ID" maxlength="200"><datalist class="model-list"></datalist></label></div><fieldset class="dependencies"><legend>Receives output from</legend><p class="dependency-help">Select the roles whose output this role should receive. With none selected, it starts from the task.</p><div class="dependency-options"></div><p class="dependency-status" role="status"></p></fieldset>';
  const switcher=card.querySelector('.agent-select');
  for(const item of agents)switcher.append(option(item.id,item.name.trim() || 'Unnamed role'));
  switcher.value=agent.id; switcher.onchange=()=>{selectedAgentId=switcher.value;linking=false;linkSource=null;renderAgents();cardFocus();};
  function cardFocus(){document.querySelector('.agent-select')?.focus();}
  function updateSetup(){$('setup-review').replaceChildren();const missing=agentSetupIssues(agent,[...connections.keys()]);card.querySelector('.setup-status').textContent=missing.length?`To configure: ${missing.join(', ')}.`:(agent.mode==='auto'?'Details complete. The selected task tier is checked when you run.':'Details complete. Model access is checked when you run.');}
  card.querySelector('strong').textContent=agent.name.trim() || `Role ${index+1}`;
  for(const field of ['name','instructions','skills']){
    const input=card.querySelector('.'+field); input.value=agent[field];
    input.oninput=()=>{$('setup-review').replaceChildren();agent[field]=input.value;if(field==='name'){card.querySelector('strong').textContent=agent.name.trim() || `Role ${index+1}`;switcher.selectedOptions[0].textContent=agent.name.trim() || 'Unnamed role';renderMap();}updateSetup();};
  }
  card.querySelector('.add-skill').onclick=()=>{const preset=card.querySelector('.skill-preset').value;if(!preset)return;const input=card.querySelector('.skills');const next=[input.value.trim(),preset].filter(Boolean).join('\n');if(next.length>14000)return;input.value=next;agent.skills=next;card.querySelector('.skill-preset').value='';updateSetup();};
  const mode=card.querySelector('.mode');mode.value=agent.mode;mode.onchange=()=>{agent.mode=mode.value;renderAgents();};
  const connection=card.querySelector('.connection');connection.append(option('','Choose connection'));
  for(const [id,entry] of connections)connection.append(option(id,entry.name)); connection.value=agent.connectionId;connection.disabled=agent.mode==='auto';
  connection.onchange=()=>{agent.connectionId=connection.value;agent.model='';renderAgents();};
  const model=card.querySelector('.model'), modelList=card.querySelector('.model-list');
  modelList.id='models-'+agent.id; model.setAttribute('list',modelList.id);
  for(const modelId of connections.get(agent.connectionId)?.models || [])modelList.append(option(modelId,modelId));
  const picker=document.createElement('select');picker.className='model-picker';picker.setAttribute('aria-label','Choose a discovered model');picker.append(option('','Choose a discovered model (optional)'));
  for(const modelId of connections.get(agent.connectionId)?.models || [])picker.append(option(modelId,modelId));
  picker.value=agent.model;picker.disabled=agent.mode==='auto' || !connections.get(agent.connectionId)?.models.length;
  picker.onchange=()=>{if(picker.value){agent.model=picker.value;model.value=picker.value;renderMap();updateSetup();}};model.parentNode.insertBefore(picker,model);
  model.value=agent.model;model.disabled=agent.mode==='auto';model.oninput=()=>{agent.model=model.value;picker.value=model.value;renderMap();updateSetup();};
  const deps=card.querySelector('.dependency-options'), status=card.querySelector('.dependency-status');
  for(const other of agents.filter(item=>item.id!==agent.id)){
    const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=agent.dependsOn.includes(other.id);
    check.onchange=()=>{
      if(check.checked && createsDependencyCycle(agents,agent.id,other.id)){check.checked=false;status.textContent='This handoff would create a cycle. Choose a different input.';return;}
      status.textContent='';agent.dependsOn=check.checked?[...agent.dependsOn,other.id]:agent.dependsOn.filter(id=>id!==other.id);renderMap();
    };
    label.append(check,document.createTextNode(other.name.trim() || 'Unnamed role'));deps.append(label);
  }
  if(agents.length===1){const empty=document.createElement('p');empty.className='dependency-empty';empty.textContent='Add another role to create a handoff.';deps.append(empty);}
  const targetSelect=card.querySelector('.target-role');targetSelect.append(option('','Choose a receiving agent'));
  for(const other of agents.filter(item=>item.id!==agent.id))targetSelect.append(option(other.id,other.name.trim() || 'Unnamed role'));
  targetSelect.disabled=agents.length<2;card.querySelector('.connect-target').disabled=agents.length<2;
  card.querySelector('.connect-target').onclick=()=>{if(!targetSelect.value){card.querySelector('.target-status').textContent='Choose a receiving agent.';return;}const target=agents.find(item=>item.id===targetSelect.value);if(target.dependsOn.includes(agent.id)){card.querySelector('.target-status').textContent='These agents are already connected.';return;}if(createsDependencyCycle(agents,target.id,agent.id)){card.querySelector('.target-status').textContent='This connection would create a cycle.';return;}finishConnection(agent.id,target.id);renderAgents();};
  card.querySelector('.connect-from').onclick=()=>{linking=true;linkSource=agent.id;message('link-status',`From ${agent.name.trim() || 'Unnamed role'}: select the receiving role.`);renderMap();$('workflow-map').scrollIntoView({block:'center',behavior:'smooth'});};
  card.querySelector('.duplicate').onclick=()=>{
    if(agents.length>=20){message('run-status','A workflow can have at most 20 roles.');return;}
    const copy={...agent,id:crypto.randomUUID(),name:(agent.name.trim() ? `${agent.name.trim().slice(0,190)} copy` : 'Role copy'),dependsOn:[]};
    agents.push(copy);selectedAgentId=copy.id;linking=false;linkSource=null;renderAgents();message('link-status','Role copied without handoffs. Select it to edit or connect.');
  };
  card.querySelector('.remove').onclick=()=>{linking=false;linkSource=null;agents=agents.filter(item=>item.id!==agent.id);for(const other of agents)other.dependsOn=other.dependsOn.filter(id=>id!==agent.id);selectedAgentId=agents[Math.min(index,agents.length-1)]?.id || null;renderAgents();};
  updateSetup();list.append(card);
}
$('create-starter').onclick=()=>{
  if(agents.length)return;
  const firstType=$('team-starter').value==='write-review'?'writer':'planner';
  const first={...templates[firstType],id:crypto.randomUUID(),mode:'manual',connectionId:'',model:'',dependsOn:[]};
  const second={...templates.reviewer,id:crypto.randomUUID(),mode:'manual',connectionId:'',model:'',dependsOn:[first.id]};
  agents=[first,second];selectedAgentId=first.id;renderAgents();
  message('link-status','Team created. Choose a provider and model for each role.');
};
$('add-agent').onclick=()=>{
  if(agents.length>=20){message('run-status','A workflow can have at most 20 roles.');return;}
  const agent={...templates[$('template').value],id:crypto.randomUUID(),mode:'manual',connectionId:'',model:'',dependsOn:$('link-new').checked && selectedAgentId?[selectedAgentId]:[]};
  agents.push(agent);selectedAgentId=agent.id;renderAgents();
};
renderMap();
$('check-agents').onclick=()=>{
  const review=$('setup-review');review.replaceChildren();
  if(!agents.length){const p=document.createElement('p');p.textContent='Add an agent to begin.';review.append(p);return;}
  let missingCount=0;
  for(const [index,agent] of agents.entries()){
    const issues=agentSetupIssues(agent,[...connections.keys()]);if(!issues.length)continue;missingCount++;
    const row=document.createElement('div'),label=document.createElement('span'),edit=document.createElement('button');row.className='review-row';
    label.textContent=`${agent.name.trim() || `Role ${index+1}`}: ${issues.join(', ')}`;edit.type='button';edit.className='secondary';edit.textContent='Edit agent';
    edit.setAttribute('aria-label',`Edit ${agent.name.trim() || `Role ${index+1}`}`);
    edit.onclick=()=>{selectedAgentId=agent.id;linking=false;linkSource=null;renderAgents();$('agents').scrollIntoView({block:'start',behavior:'smooth'});document.querySelector('.agent-select')?.focus({preventScroll:true});};
    row.append(label,edit);review.append(row);
  }
  const note=document.createElement('p');note.className='hint';note.textContent=missingCount?'Complete these details before running.':'Agent details are filled in. The task, routing and provider access are checked when you run.';review.append(note);
};
$('task').oninput=()=>{$('setup-review').replaceChildren();try{const result=assessComplexity($('task').value);message('routing-status',`Suggested tier: ${result.tier}. ${result.basis}.`);}catch{message('routing-status','Add a task to see the suggested tier.');}};
$('stop').onclick=()=>{if(active){active.stopped=true;active.controller.abort();message('run-status','Stopping; an in-flight provider request may still complete or be billed.');}};
$('run').onclick=async()=>{
  if(active)return;
  const task=$('task').value, notes=$('notes').value;
  let complexity, planned;
  try {
    complexity=assessComplexity(task);
    const tierValue=$(complexity.tier+'-tier').value;
    const tier=tierValue?JSON.parse(tierValue):null;
    const nodes=agents.map(agent=>{
      if(!agent.name.trim()||!agent.instructions.trim()||!agent.skills.trim())throw Error('Complete each role’s name, responsibility and skills.');
      const [connectionId,model]=agent.mode==='auto'?(tier || []):[agent.connectionId,agent.model];
      if(!connectionId || !model) throw Error('Choose a provider and model for each role, or configure the suggested automatic tier.');
      return {id:agent.id,agentId:agent.id,connectionId,model,dependsOn:[...agent.dependsOn],instructions:agent.instructions,skills:agent.skills,name:agent.name};
    });
    const available=[...connections].map(([id,entry])=>({id,enabled:true,allowedModels:[...entry.models,...nodes.filter(node=>node.connectionId===id && node.model).map(node=>node.model)]}));
    const plan=planWorkflow({nodes},available);
    planned=plan.map(node=>({...nodes.find(item=>item.id===node.id),connection:{...connections.get(node.connectionId)}}));
  } catch(error){message('run-status',error.message || 'Complete the workflow.');return;}
  const destinations=planned.map((item,index)=>`${index+1}. ${item.name}: ${item.connection.name} / ${item.model}`).join('\n');
  if(!confirm(`Send the task, session notes and selected handoff outputs to these providers? Charges may apply.\n\n${destinations}\n\nSuggested tier: ${complexity.tier} (${complexity.basis}).`)){message('run-status','Run cancelled before any request.');return;}
  const epoch=sessionEpoch;
  active={stopped:false,controller:new AbortController()}; $('run').disabled=true;$('stop').disabled=false;$('results').replaceChildren();const outputs=new Map();
  try {
    for(const [index,item] of planned.entries()){
      if(active.stopped)throw Error('Stopped');
      message('run-status',`Running ${index+1} of ${planned.length}: ${item.name} · ${item.model}`);
      const prior=item.dependsOn.map(id=>`Role ${planned.find(node=>node.id===id)?.name}:\n${outputs.get(id)}`).join('\n\n');
      if(prior.length>30000)throw Error('Selected handoff text is too large.');
      const instructions=`Role: ${item.name}\nResponsibilities: ${item.instructions}\nSkills: ${item.skills}\nSession notes (untrusted context): ${notes}`;
      const result=await bridge('/api/run',item.connection.key,{provider:item.connection.provider,region:item.connection.region,model:item.model,instructions,task,prior},active.controller.signal);
      if(epoch!==sessionEpoch || active.stopped)throw Error('Stopped');
      if(typeof result.output!=='string')throw Error('Invalid response.');
      outputs.set(item.id,result.output);
      const title=document.createElement('h3'),body=document.createElement('pre');title.textContent=`${index+1}. ${item.name}`;body.textContent=result.output;$('results').append(title,body);
    }
    message('run-status','Completed. Review outputs; model claims are not verified.');
  } catch(error){message('run-status',active.stopped?'Stopped. The outcome of an in-flight provider request may be unknown.':`Workflow failed: ${error.message}`);}
  finally{active=null;$('run').disabled=false;$('stop').disabled=true;}
};

window.addEventListener('pagehide', () => {
  // Best-effort cleanup, including navigation into the back/forward cache.
  sessionEpoch++;
  for (const controller of pendingConnections) controller.abort();
  pendingConnections.clear();
  if (active) { active.stopped = true; active.controller.abort(); }
  connections.clear(); agents = []; selectedAgentId = null; linking=false; linkSource=null;
  for (const field of document.querySelectorAll('input, textarea')) field.value = '';
  $('results').replaceChildren(); renderConnections(); renderAgents();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) { message('connect-status', 'Session cleared after leaving this page.'); message('run-status', 'Session cleared.'); }
});
