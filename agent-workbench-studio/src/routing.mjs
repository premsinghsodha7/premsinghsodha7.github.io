/** Advisory routing over workspace-approved, provider-supplied configuration.
 * This function is not an authorization or billing control. */
export function assessComplexity(task) {
  if (typeof task !== 'string' || !task.trim()) throw new Error('Task required');
  const long = task.length > 500;
  const keywords = /\b(analy[sz]e|compare|architecture|multi[- ]step|strategy|design)\b/i.test(task);
  return {tier: long || keywords ? 'complex' : 'standard', basis: 'keyword-and-length heuristic; not a measure of actual difficulty'};
}

export function suggestRoute(task, choices) {
  const assessment = assessComplexity(task);
  if (!Array.isArray(choices)) throw new Error('Choices required');
  const eligible = choices.filter(choice => choice && choice.enabled === true && choice.tier === assessment.tier && typeof choice.connectionId === 'string' && choice.connectionId && typeof choice.model === 'string' && choice.model);
  if (!eligible.length) return {assessment, suggestion: null, reason: 'No enabled model configured for this tier; choose one manually.'};
  // Priority is an explicit workplace setting. No cost, capability, or quality claim is inferred.
  eligible.sort((a,b) => (Number.isFinite(a.priority) ? a.priority : Infinity) - (Number.isFinite(b.priority) ? b.priority : Infinity));
  const chosen = eligible[0];
  return {assessment, suggestion: {connectionId: chosen.connectionId, model: chosen.model}, reason: 'Highest-priority enabled model configured for this tier.'};
}
