import { CreateMLCEngine, prebuiltAppConfig, deleteModelAllInfoInCache } from './vendor/webllm-0.2.89.min.js';

const MODEL = 'SmolLM2-360M-Instruct-q4f32_1-MLC';
const ROOT = 'https://huggingface.co/mlc-ai/SmolLM2-360M-Instruct-q4f32_1-MLC/resolve/1e6b2ca3684e2bc8a6d39eb36e8d6cd51eb12bda/';
const original = prebuiltAppConfig.model_list.find(record => record.model_id === MODEL);
const record = { ...original, model: ROOT, overrides: { ...original.overrides, context_window_size: 2048 } };
const config = { ...prebuiltAppConfig, model_list: [record] };
const nativeFetch = self.fetch.bind(self);
// Inference cannot post messages to an API. Only fixed static model/runtime downloads are allowed.
self.fetch = (input, init = {}) => {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, self.location.href);
  const method = String(init.method || input?.method || 'GET').toUpperCase();
  const allowed = url.origin === self.location.origin || url.href.startsWith(ROOT) || url.href === record.model_lib;
  if (!allowed || !['GET', 'HEAD'].includes(method)) throw new Error('Local AI blocked an unexpected network request');
  return nativeFetch(input, { ...init, credentials: 'omit', referrerPolicy: 'no-referrer' });
};
let engine;
self.onmessage = async event => {
  const { kind, id, messages, factIds } = event.data || {};
  try {
    if (kind === 'load') {
      engine = await CreateMLCEngine(MODEL, { appConfig: config, logLevel: 'ERROR', initProgressCallback: progress => self.postMessage({ kind: 'progress', id, progress: progress.progress, phase: /Loading model from cache/i.test(progress.text || '') ? 'prepare' : /Fetching param cache/i.test(progress.text || '') ? 'download' : 'start' }) });
      self.postMessage({ kind: 'ready', id });
    } else if (kind === 'generate') {
      if (!engine) throw new Error('Local AI is not ready');
      const schema = JSON.stringify({ type:'object', properties:{ ids:{ type:'array', items:{ type:'string', enum:factIds }, minItems:1, maxItems:2 } }, required:['ids'], additionalProperties:false });
      const stream = await engine.chat.completions.create({ messages, max_tokens: 45, temperature: 0, stream: true, response_format:{ type:'json_object', schema } });
      for await (const chunk of stream) self.postMessage({ kind: 'token', id, text: chunk.choices[0]?.delta?.content || '' });
      self.postMessage({ kind: 'done', id });
    } else if (kind === 'interrupt') {
      engine?.interruptGenerate();
    } else if (kind === 'reset') {
      if (engine) await engine.resetChat();
    } else if (kind === 'clear-cache') {
      if (engine) await engine.unload();
      engine = undefined;
      await deleteModelAllInfoInCache(MODEL, config);
      self.postMessage({ kind: 'cache-cleared', id });
    }
  } catch {
    self.postMessage({ kind: 'error', id, message: 'Local AI could not finish on this device. Quick facts are still available.' });
  }
};
