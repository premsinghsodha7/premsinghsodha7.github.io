/** Pure workflow planning. No provider calls, authentication, or persistence. */
const text = value => typeof value === 'string' && value.trim().length > 0;

export function planWorkflow(workflow, availableConnections) {
  if (!workflow || !Array.isArray(workflow.nodes) || workflow.nodes.length < 1 || workflow.nodes.length > 40) throw new Error('Workflow must have 1–40 nodes');
  const byId = new Map();
  for (const node of workflow.nodes) {
    if (!node || !text(node.id) || !text(node.agentId) || !text(node.connectionId) || !text(node.model) || !Array.isArray(node.dependsOn)) throw new Error('Invalid node');
    if (byId.has(node.id)) throw new Error('Duplicate node ID');
    if (!availableConnections.some(connection => connection.id === node.connectionId && connection.enabled === true && connection.allowedModels.includes(node.model))) throw new Error('Connection or model unavailable');
    byId.set(node.id, node);
  }
  for (const node of workflow.nodes) {
    if (new Set(node.dependsOn).size !== node.dependsOn.length || node.dependsOn.some(id => !byId.has(id) || id === node.id)) throw new Error('Invalid dependency');
  }
  const remaining = [...workflow.nodes], done = new Set(), plan = [];
  while (remaining.length) {
    const index = remaining.findIndex(node => node.dependsOn.every(id => done.has(id)));
    if (index === -1) throw new Error('Workflow cycle');
    const [node] = remaining.splice(index, 1);
    plan.push({id: node.id, agentId: node.agentId, connectionId: node.connectionId, model: node.model, dependsOn: [...node.dependsOn]});
    done.add(node.id);
  }
  return plan;
}

/** Basic editable fields only; provider/model availability is checked at run time. */
export function agentSetupIssues(agent, connectedIds) {
  const issues=[];
  if (!text(agent.name)) issues.push('name');
  if (!text(agent.instructions)) issues.push('responsibility');
  if (!text(agent.skills)) issues.push('skills');
  if (agent.mode !== 'auto' && (!connectedIds.includes(agent.connectionId) || !text(agent.model))) issues.push('provider and model');
  return issues;
}

/** Select recipients without changing existing or automatic routing unless requested. */
export function selectModelTargets(agents, connectedIds, scope) {
  if (!['missing','all'].includes(scope)) throw new Error('Invalid assignment scope');
  return agents.filter(agent => scope === 'all' || (agent.mode === 'manual' && (!connectedIds.includes(agent.connectionId) || !text(agent.model))));
}

/** True when adding source as an input would create a directed cycle. */
export function createsDependencyCycle(nodes, targetId, sourceId) {
  const byId = new Map(nodes.map(node => [node.id, node]));
  if (!byId.has(targetId) || !byId.has(sourceId)) throw new Error('Unknown role');
  const pending = [sourceId], visited = new Set();
  while (pending.length) {
    const id = pending.pop();
    if (id === targetId) return true;
    if (visited.has(id)) continue;
    visited.add(id);
    for (const dependency of byId.get(id)?.dependsOn || []) pending.push(dependency);
  }
  return false;
}

/** State transitions reject impossible progress; this does not itself execute work. */
export function transitionRun(state, event) {
  const transitions = {
    draft: {approve: 'queued', cancel: 'cancelled'},
    queued: {start: 'running', cancel: 'cancelled'},
    running: {finish: 'completed', fail: 'failed', cancel: 'cancelling'},
    cancelling: {stopped: 'cancelled', unknown: 'outcome_unknown'},
  };
  const result = transitions[state]?.[event];
  if (!result) throw new Error('Invalid run transition');
  return result;
}
