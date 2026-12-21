import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

function setup({reduced = false, paused = false} = {}) {
  const element = (dataset = {}) => ({dataset, attrs: {}, listeners: {}, style: {setProperty(key, value) { this[key] = value; }}, classList: {toggle() {}}, hidden: false, disabled: false, textContent: '', setAttribute(key, value) { this.attrs[key] = value; }, addEventListener(type, handler) { this.listeners[type] = handler; }, click() { this.listeners.click?.(); }});
  const ids = ['story-label', 'story-title', 'story-description', 'story-output-label', 'story-output', 'story-previous', 'story-next', 'story-play', 'story-status', 'role-count'];
  const nodes = Object.fromEntries(ids.map(id => [id, element()]));
  const steps = Array.from({length: 4}, (_, i) => element({journeyStep: String(i)}));
  const markers = Array.from({length: 4}, () => element());
  const filters = ['build', 'assure', 'nontechnical', 'all'].map(roleFilter => element({roleFilter}));
  const cards = ['build', 'assure', 'nontechnical'].flatMap(roleGroup => Array.from({length: 6}, () => element({roleGroup})));
  const shell = element();
  const media = {matches: reduced, addEventListener() {}};
  const body = {dataset: {motion: paused ? 'paused' : 'playing'}};
  let tick = null, observer = null;
  const document = {body, hidden: false, getElementById(id) { return nodes[id]; }, querySelector(selector) { return selector === '.story-shell' ? shell : null; }, querySelectorAll(selector) { return ({'[data-journey-step]': steps, '.story-node': markers, '[data-role-filter]': filters, '[data-role-group]': cards})[selector] || []; }, addEventListener() {}};
  class MutationObserver { constructor(callback) { observer = callback; } observe() {} }
  runInNewContext(readFileSync(new URL('../agent-workbench/story.js', import.meta.url), 'utf8'), {document, matchMedia: () => media, MutationObserver, setInterval(callback) { tick = callback; return 1; }, clearInterval() { tick = null; }});
  return {nodes, steps, filters, cards, shell, body, media, getTick: () => tick, notify: () => observer?.()};
}

test('workflow navigation updates the selected step and boundaries', () => {
  const {nodes, steps, shell} = setup();
  assert.equal(nodes['story-previous'].disabled, true);
  steps[3].click();
  assert.equal(nodes['story-title'].textContent, 'Make the final call.');
  assert.equal(nodes['story-next'].disabled, true);
  assert.equal(steps[3].attrs['aria-pressed'], 'true');
  assert.equal(shell.style['--story-progress'], '100%');
  nodes['story-previous'].click();
  assert.equal(nodes['story-title'].textContent, 'Let specialists contribute.');
});

test('role filtering selects real groups and show-all restores them', () => {
  const {filters, cards, nodes} = setup();
  assert.equal(cards.filter(card => !card.hidden).length, 6);
  filters[2].click();
  assert.equal(cards.filter(card => !card.hidden && card.dataset.roleGroup === 'nontechnical').length, 6);
  filters[3].click();
  assert.equal(cards.filter(card => !card.hidden).length, 18);
  assert.match(nodes['role-count'].textContent, /18 role examples/);
});

test('playback stops on manual navigation, motion pause, and reduced motion', () => {
  const state = setup();
  state.nodes['story-play'].click();
  assert.equal(state.nodes['story-play'].attrs['aria-pressed'], 'true');
  state.getTick()();
  assert.equal(state.nodes['story-title'].textContent, 'Choose the right perspectives.');
  state.steps[3].click();
  assert.equal(state.getTick(), null);
  assert.match(state.nodes['story-status'].textContent, /paused/i);
  state.nodes['story-play'].click();
  state.body.dataset.motion = 'paused';
  state.notify();
  assert.equal(state.getTick(), null);
  const quiet = setup({reduced: true});
  quiet.nodes['story-play'].click();
  assert.equal(quiet.getTick(), null);
  assert.match(quiet.nodes['story-status'].textContent, /reduced motion/);
});
