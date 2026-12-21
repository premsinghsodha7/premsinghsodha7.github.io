'use strict';
const Workflow = (() => {
  function validate({roles, task, model}) {
    return typeof task === 'string' && !!task.trim() && typeof model === 'string' && !!model.trim() &&
      Array.isArray(roles) && roles.length > 0 && roles.length <= 20 && roles.every(role =>
        role && ['name', 'instructions', 'skills'].every(key => typeof role[key] === 'string' && role[key].trim()));
  }
  function graphOrder(roles) {
    const ids = new Set(roles.map(role => role.id));
    if (ids.size !== roles.length || roles.some(role => typeof role.id !== 'string' || !role.id || !Array.isArray(role.depends) || new Set(role.depends).size !== role.depends.length || role.depends.some(id => !ids.has(id) || id === role.id))) throw Error('Invalid workflow connections.');
    const remaining = [...roles], completed = new Set(), order = [];
    while (remaining.length) {
      const index = remaining.findIndex(role => role.depends.every(id => completed.has(id)));
      if (index < 0) throw Error('Workflow connections contain a cycle.');
      const [role] = remaining.splice(index, 1); order.push(role); completed.add(role.id);
    }
    return order;
  }
  function route(task, standard, complexModel) {
    const complex = task.length > 500 || /\b(analy[sz]e|compare|plan|architecture|multi[- ]step|strategy|design)\b/i.test(task);
    return {complex, model: complex && complexModel.trim() ? complexModel : standard};
  }
  function authorize(input, confirmRun) {
    if (!validate(input)) return 'invalid';
    try { if (input.roles.every(role => role.id !== undefined)) graphOrder(input.roles); }
    catch { return 'connections'; }
    return confirmRun(input.roles.length) ? 'approved' : 'cancelled';
  }
  async function run({roles, task, model}, {onStep, request, onResult}) {
    if (!validate({roles, task, model})) throw Error('Invalid workflow');
    const graph = roles.every(role => role.id !== undefined);
    const order = graph ? graphOrder(roles) : roles;
    const results = new Map(); let previous = '';
    for (const [index, role] of order.entries()) {
      onStep(index, role);
      const prior = graph ? role.depends.map(id => { const predecessor = roles.find(x => x.id === id); return `Role ${predecessor.name}:\n${results.get(id)}`; }).join('\n\n') : previous;
      if (prior.length > 30000) throw Error('Selected handoff text is too large. Reduce the number or size of inputs.');
      const output = await request({model, role: `Role: ${role.name}\nResponsibilities: ${role.instructions}\nSkills and methods: ${role.skills}`, task, prior});
      if (typeof output !== 'string') throw Error('Invalid response from local server.');
      previous = output; if (graph) results.set(role.id, output);
      onResult(index, role, output);
    }
  }
  return {validate, graphOrder, route, authorize, run};
})();
if (typeof module !== 'undefined') module.exports = Workflow;
