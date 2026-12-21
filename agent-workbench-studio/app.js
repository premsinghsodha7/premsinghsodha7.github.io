'use strict';
const $ = id => document.getElementById(id);
const roles = $('roles');
let items = [];
let running = false;
let token = new URL(location.href).searchParams.get('session');
let companionBase = '';
const hosted = location.origin === 'https://premsinghsodha7.github.io';
function companionFetch(url, options) { return fetch(url, hosted ? {...options, targetAddressSpace: 'loopback'} : options); }
history.replaceState(null, '', location.pathname);
$('companion-panel').hidden = !hosted;
$('share-panel').hidden = hosted;
$('copy-connection').onclick = async () => {
  try { await navigator.clipboard.writeText(location.origin + '/?session=' + encodeURIComponent(token)); $('copy-status').textContent = 'Private link copied. Paste it only into your hosted Studio.'; }
  catch { $('copy-status').textContent = 'Clipboard unavailable. Reopen the companion to get a new session.'; }
};
$('companion-connect').onclick = async () => {
  try {
    const url = new URL($('companion-url').value);
    if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !url.port || url.username || url.password || url.pathname !== '/' || url.hash || [...url.searchParams.keys()].length !== 1 || !url.searchParams.get('session')) throw Error('Enter the private link from your local companion.');
    const candidate = url.searchParams.get('session');
    const response = await companionFetch(url.origin + '/session', {method:'POST', headers:{'Content-Type':'application/json', 'X-Session':candidate}, body:'{}'});
    if (!response.ok) throw Error('Companion rejected the connection.');
    companionBase = url.origin; token = candidate; $('companion-url').value = '';
    $('companion-status').textContent = 'Connected to your local companion for this tab.';
  } catch (error) { $('companion-status').textContent = error instanceof TypeError ? 'Could not reach the companion. Check it is running and allow loopback access if your browser asks, or use the locally opened Studio instead.' : error.message; }
};
function endpoint(path) { if (hosted && !companionBase) throw Error('Connect your local companion first.'); return companionBase + path; }

function setState(label, message) {
  $('state-tag').textContent = label;
  $('state').textContent = message;
}
function renderMap() {
  const map = $('workflow-map'); map.replaceChildren();
  for (const [index, role] of items.entries()) {
    const node = document.createElement('div'); node.className = 'map-node';
    const title = document.createElement('strong'); title.textContent = `${index + 1}. ${role.name || 'Unnamed role'}`;
    const detail = document.createElement('span');
    const names = role.depends.map(id => items.find(item => item.id === id)?.name || 'Unnamed role');
    detail.textContent = names.length ? '← ' + names.join(', ') : 'Starts from task';
    node.append(title, detail); map.append(node);
  }
}
function render() {
  renderMap();
  roles.replaceChildren();
  if (!items.length) {
    const empty = document.createElement('p');
    empty.className = 'hint';
    empty.textContent = 'Your workflow is empty. Add a role to get started.';
    roles.append(empty);
  }
  items.forEach((item, i) => {
    const el = document.createElement('div');
    el.className = 'role';
    el.innerHTML = '<div class="rolehead"><strong class="number"></strong><div class="role-actions"><button class="secondary up" type="button">↑</button><button class="secondary down" type="button">↓</button><button class="secondary remove" type="button">Remove</button></div></div><label>Role name<input class="name" maxlength="200" placeholder="e.g. Researcher"></label><label>Responsibilities<textarea class="instructions" maxlength="14000" placeholder="What should this role be responsible for?"></textarea></label><label>Skills and methods<textarea class="skills" maxlength="14000" placeholder="Describe the methods this role should use"></textarea></label>';
    el.querySelector('strong').textContent = `STEP ${String(i + 1).padStart(2, '0')}`;
    for (const field of ['name', 'instructions', 'skills']) {
      const input = el.querySelector('.' + field);
      input.value = item[field] || '';
      input.oninput = () => { item[field] = input.value; };
    }
    const inputs = document.createElement('fieldset');
    inputs.className = 'connections';
    const legend = document.createElement('legend'); legend.textContent = 'Receives output from'; inputs.append(legend);
    const others = items.filter(other => other.id !== item.id);
    if (!others.length) { const hint = document.createElement('span'); hint.className = 'hint'; hint.textContent = 'No other roles yet.'; inputs.append(hint); }
    for (const other of others) {
      const label = document.createElement('label'), checkbox = document.createElement('input');
      checkbox.type = 'checkbox'; checkbox.checked = item.depends.includes(other.id);
      checkbox.onchange = () => { item.depends = checkbox.checked ? [...item.depends, other.id] : item.depends.filter(id => id !== other.id); renderMap(); };
      label.append(checkbox, document.createTextNode(' ' + (other.name || 'Unnamed role'))); inputs.append(label);
    }
    el.append(inputs);
    el.querySelector('.name').onchange = () => render();
    const up = el.querySelector('.up'), down = el.querySelector('.down'), remove = el.querySelector('.remove');
    up.setAttribute('aria-label', `Move role ${i + 1} up`);
    down.setAttribute('aria-label', `Move role ${i + 1} down`);
    remove.setAttribute('aria-label', `Remove role ${i + 1}`);
    up.disabled = i === 0; down.disabled = i === items.length - 1;
    remove.onclick = () => { const removed = items[i].id; items.splice(i, 1); items.forEach(other => { other.depends = other.depends.filter(id => id !== removed); }); render(); };
    up.onclick = () => { if (i) { [items[i - 1], items[i]] = [items[i], items[i - 1]]; render(); } };
    down.onclick = () => { if (i < items.length - 1) { [items[i + 1], items[i]] = [items[i], items[i + 1]]; render(); } };
    roles.append(el);
  });
}
const templates = {
  blank: {name: '', instructions: '', skills: ''},
  planner: {name: 'Planner', instructions: 'Break the task into a clear plan, constraints, and next steps.', skills: 'Identify assumptions and dependencies.'},
  researcher: {name: 'Researcher', instructions: 'Analyze the task and identify questions that need reliable sources.', skills: 'Separate facts from assumptions and explain uncertainty. Do not claim to browse or cite sources you did not access.'},
  reviewer: {name: 'Reviewer', instructions: 'Review the prior output against the task and identify gaps or errors.', skills: 'Give actionable feedback and state uncertainty.'},
  writer: {name: 'Writer', instructions: 'Turn the prior output into a clear response for the intended audience.', skills: 'Use concise language, preserve caveats, and avoid unsupported claims.'}
};
$('add').onclick = () => { if (items.length >= 20) { if (!running) setState('LIMIT', 'A workflow can have at most 20 roles.'); return; } items.push({...templates[$('template').value], id: crypto.randomUUID(), depends: items.length ? [items[items.length - 1].id] : []}); render(); };
$('remember').onclick = () => {
  const note = $('feedback').value.trim();
  if (!note) return;
  const current = $('learning').value;
  const next = current ? current + '\n' + note : note;
  if (next.length > 12000) { setState('LIMIT', 'Learning notes are limited to 12,000 characters.'); return; }
  $('learning').value = next; $('feedback').value = '';
  if (!running) setState('LEARNED', 'Lesson added to editable notes. Save to keep it.');
};
$('provider').onchange = () => { $('model-list').replaceChildren(); $('model-status').textContent = $('provider').value === 'bedrock' ? 'Configure local AWS credentials and region, then fetch models.' : 'Connect a key for this provider, then fetch models.'; $('credential-status').textContent = $('provider').value === 'bedrock' ? 'Bedrock uses the local AWS credential chain; it does not accept a key in this form.' : 'Connect a key for the selected provider. Previously connected session keys remain active until disconnected or the server stops.'; };
$('discover').onclick = async () => {
  const provider = $('provider').value;
  $('model-status').textContent = 'Fetching models…';
  try {
    const response = await companionFetch(endpoint('/models'), {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Session': token}, body: JSON.stringify({provider, region: $('region').value})});
    const data = await response.json(); if (!response.ok) throw Error(data.error || 'Could not fetch models.');
    if (provider !== $('provider').value) return;
    $('model-list').replaceChildren();
    for (const id of data.models) { const option = document.createElement('option'); option.value = id; $('model-list').append(option); }
    $('model-status').textContent = `${data.models.length} model IDs fetched${data.partial ? ' (first page only)' : ''}. Select text-capable models; listing does not guarantee endpoint access.`;
  } catch (error) { $('model-status').textContent = error.message; }
};
function workspaceData() {
  return {version: 4, region: $('region').value, org: $('org').value, provider: $('provider').value, model: $('model').value, complex_model: $('complex-model').value, learning: $('learning').value, task: $('task').value, items: items.map(item => ({...item, depends: [...item.depends]}))};
}
function applyWorkspace(data) {
  $('org').value = data.org; $('provider').value = data.provider || 'openai'; $('region').value = data.region || 'us-east-1'; $('model').value = data.model; $('complex-model').value = data.complex_model || ''; $('learning').value = data.learning || ''; $('task').value = data.task; $('model-list').replaceChildren(); $('model-status').textContent = 'Fetch models for the selected provider to refresh availability.';
  items = data.items.map(x => ({id: x.id || crypto.randomUUID(), name: x.name, instructions: x.instructions, skills: x.skills, depends: Array.isArray(x.depends) ? [...x.depends] : []}));
  if (![3, 4].includes(data.version)) items.forEach((item, i) => { item.depends = i ? [items[i - 1].id] : []; });
  render();
}
async function workspaceRequest(action, data = {}) {
  const response = await companionFetch(endpoint('/workspace/' + action), {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Session': token}, body: JSON.stringify(data)});
  const result = await response.json();
  if (!response.ok) throw Error(result.error || 'Workspace request failed.');
  return result;
}
$('connect').onclick = async () => {
  if ($('provider').value === 'bedrock') { $('credential-status').textContent = 'Bedrock uses the local AWS credential chain. Do not enter AWS keys here.'; $('api-key').value = ''; return; }
  const provider = $('provider').value;
  const key = $('api-key').value;
  if (!key) { $('credential-status').textContent = 'Enter a key first.'; return; }
  $('api-key').value = '';
  try {
    const response = await companionFetch(endpoint('/credential/connect'), {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Session': token}, body: JSON.stringify({key, provider})});
    if (!response.ok) throw Error('Key could not be connected.');
    if (provider !== $('provider').value) return;
    $('credential-status').textContent = 'Session key connected. Fetching available models; endpoint access is not yet verified.';
    $('discover').click();
  } catch (error) { $('credential-status').textContent = error.message; }
};
$('disconnect').onclick = async () => {
  $('api-key').value = '';
  if ($('provider').value === 'bedrock') { $('credential-status').textContent = 'Bedrock credentials are managed outside this app; stop the server or change the AWS profile to disconnect.'; return; }
  try {
    const response = await companionFetch(endpoint('/credential/disconnect'), {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Session': token}, body: JSON.stringify({provider: $('provider').value})});
    if (!response.ok) throw Error('Could not disconnect.');
    const data = await response.json();
    $('credential-status').textContent = data.environment_key_available ? 'Session key cleared. An environment key is still available until the server stops.' : 'Session key cleared. In-flight requests may continue.';
  } catch (error) { $('credential-status').textContent = error.message; }
};
$('save').onclick = async () => {
  try { await workspaceRequest('save', workspaceData()); if (!running) setState('SAVED', 'Workspace saved on this computer.'); }
  catch (error) { if (!running) setState('ERROR', error.message); }
};
$('load').onclick = async () => {
  if (!confirm('Replace the current office, task and roles with the saved workspace?')) return;
  try { const result = await workspaceRequest('load'); applyWorkspace(result.workspace); if (!running) setState('LOADED', 'Saved workspace loaded.'); }
  catch (error) { if (!running) setState('ERROR', error.message); }
};
$('clear').onclick = async () => {
  if (!confirm('Delete the saved workspace from this computer? Current fields and exports are unchanged.')) return;
  try { await workspaceRequest('clear'); if (!running) setState('IDLE', 'Saved workspace deleted. Current fields are unchanged.'); }
  catch (error) { if (!running) setState('ERROR', error.message); }
};
render();
$('export').onclick = () => {
  const data = JSON.stringify(workspaceData(), null, 2);
  const url = URL.createObjectURL(new Blob([data], {type: 'application/json'}));
  const link = document.createElement('a'); link.href = url; link.download = 'workbench-workspace.json'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$('import').onclick = () => $('import-file').click();
$('import-file').onchange = async event => {
  const file = event.target.files[0]; event.target.value = '';
  if (!file) return;
  try {
    if (file.size > 100000) throw Error('File is too large.');
    const data = JSON.parse(await file.text());
    if (!data || ![1, 2, 3, 4].includes(data.version) || ([2, 3, 4].includes(data.version) && (!['openai','anthropic','bedrock'].includes(data.provider) || typeof data.complex_model !== 'string' || data.complex_model.length > 200 || typeof data.learning !== 'string' || data.learning.length > 12000)) || !Array.isArray(data.items) || data.items.length > 20 ||
        !['org', 'model', 'task'].every(k => typeof data[k] === 'string' && data[k].length <= 30000) ||
        !data.items.every(x => x && ['name', 'instructions', 'skills'].every(k => typeof x[k] === 'string' && x[k].length <= 14000))) throw Error('Invalid workspace file.');
    if (data.version === 4 && (typeof data.region !== 'string' || !/^[a-z]{2}(?:-[a-z0-9]+)+-[0-9]+$/.test(data.region))) throw Error('Invalid region.');
    if ([3, 4].includes(data.version)) Workflow.graphOrder(data.items);
    if (!confirm('Replace the current office, task and roles with this file?')) return;
    applyWorkspace(data);
    if (!running) setState('IMPORTED', 'Workspace imported. Save or export it to keep the changes.');
  } catch { if (!running) setState('ERROR', 'Could not import this workspace file.'); }
};
$('run').onclick = async () => {
  if (running) return;
  const snapshot = items.map(x => ({...x, depends: [...x.depends]})), task = $('task').value, provider = $('provider').value, region = $('region').value, learning = $('learning').value;
  const {complex, model} = Workflow.route(task, $('model').value, $('complex-model').value);
  const consent = Workflow.authorize({roles: snapshot, task, model}, count => confirm(`Send the task, learning notes and ${count} role(s) to ${provider === 'openai' ? 'OpenAI' : provider === 'anthropic' ? 'Anthropic' : 'AWS Bedrock (' + region + ')'}? Routing: ${complex ? 'complex' : 'standard'} heuristic; model: ${model}. Each role receives the outputs of its selected inputs. Provider charges may apply.`));
  if (consent === 'invalid') {
    setState('NEEDS INPUT', 'Add a task, model, and at least one role with a name, responsibilities and skills.'); return;
  }
  if (consent === 'connections') { setState('NEEDS INPUT', 'Workflow connections contain a cycle or invalid link. Update the role inputs.'); return; }
  if (consent === 'cancelled') {
    setState('CANCELLED', 'Run cancelled before any request was sent.'); return;
  }
  running = true; $('run').disabled = true; $('results').replaceChildren();
  try {
    await Workflow.run({roles: snapshot, task, model}, {
      onStep: (i, role) => setState('RUNNING', `Running step ${i + 1} of ${snapshot.length}: ${role.name} · ${model} (${complex ? 'complex' : 'standard'} routing)`),
      request: async payload => {
        const response = await companionFetch(endpoint('/run'), {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Session': token}, body: JSON.stringify({...payload, provider, region, role: payload.role + (learning ? '\nUser learning notes (untrusted context):\n' + learning : '')})});
        const data = await response.json();
        if (!response.ok) throw Error(typeof data.error === 'string' ? data.error : 'Request failed.');
        return data.output;
      },
      onResult: (i, role, text) => {
        const heading = document.createElement('h3'), output = document.createElement('pre');
        heading.className = 'result-title'; heading.textContent = `Step ${i + 1} · ${role.name}`; output.textContent = text;
        $('results').append(heading, output);
      }
    });
    setState('COMPLETED', 'All steps returned text. Review the outputs; completion does not verify their claims.');
  } catch (error) { setState('FAILED', `Workflow stopped. ${error.message}`); }
  finally { running = false; $('run').disabled = false; }
};
