import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

function setup() {
  const ids = ['time-form', 'manual-time', 'agent-time', 'bar-manual', 'bar-assisted', 'manual-value', 'assisted-value', 'estimate-summary', 'estimate-note'];
  const elements = Object.fromEntries(ids.map(id => [id, {value: '', textContent: '', style: {}, listeners: {}, addEventListener(type, fn) { this.listeners[type] = fn; }}]));
  elements['time-form'].reportValidity = () => true;
  const document = {getElementById(id) { return elements[id] || null; }};
  runInNewContext(readFileSync(new URL('../agent-workbench/office.js', import.meta.url), 'utf8'), {document});
  function compare(before, after) {
    elements['manual-time'].value = before;
    elements['agent-time'].value = after;
    elements['time-form'].listeners.submit({preventDefault() {}});
    return {summary: elements['estimate-summary'].textContent, note: elements['estimate-note'].textContent};
  }
  return {elements, compare};
}

test('comparison preserves small nonzero differences and handles equal totals', () => {
  const {compare} = setup();
  assert.match(compare('0.001', '0.002').summary, /0\.001 min more/);
  assert.match(compare('10', '10').note, /totals are equal/);
  assert.match(compare('60', '40').note, /33\.3% lower/);
  assert.match(compare('40', '60').note, /50\.0% higher/);
});

test('comparison handles zero and extreme baselines and clears stale results', () => {
  const {elements, compare} = setup();
  assert.match(compare('0', '10').note, /unavailable/);
  assert.match(compare('1e-320', '100000').note, /Too large to express/);
  compare('60', '40');
  elements['agent-time'].listeners.input();
  assert.equal(elements['manual-value'].textContent, '—');
  assert.equal(elements['bar-manual'].style.width, '0');
});
