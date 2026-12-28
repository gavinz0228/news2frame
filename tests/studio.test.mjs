import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
function studio(fetch) {
  const context = vm.createContext({
    fetch, AbortController, AbortSignal, clearInterval,
    document: { getElementById: id => id === 'extraInput' ? { value: '' } : null },
  });
  vm.runInContext(source.replace(/init\(\);\s*$/, '') + `
    globalThis.state = state;
    renderConfig = renderRendering = renderNewsList = renderStudio = updateRefreshButton =
      updateDateHeader = showToast = () => {};
    clearActiveJob = () => { state.cleared = true; };
  `, context);
  return context;
}

test('a stale script response cannot overwrite a new selection', async () => {
  const pending = Promise.withResolvers();
  const ui = studio(() => pending.promise);
  Object.assign(ui.state, { news: [{ id: 'a', title: 'A' }], selectedNewsId: 'a' });
  const loading = ui.generateScript();
  ui.clearScriptState();
  ui.state.selectedNewsId = 'b';
  pending.resolve(Response.json({ script: { title: 'A' } }));
  await loading;
  assert.equal(ui.state.script, null);
  assert.equal(ui.state.scriptLoading, false);
});

test('transient polling errors preserve the job and recover, 404 clears it', async () => {
  const results = [new Response('', { status: 503 }), Response.json({ status: 'running', progress: 67 }), new Response('', { status: 404 })];
  const ui = studio(() => results.shift());
  Object.assign(ui.state, { jobId: 'abc', view: 'rendering' });
  await ui.pollJob();
  assert.equal(ui.state.reconnecting, true);
  assert.equal(ui.state.cleared, undefined);
  await ui.pollJob();
  assert.equal(ui.state.reconnecting, false);
  assert.equal(ui.state.job.progress, 67);
  await ui.pollJob();
  assert.equal(ui.state.jobId, null);
  assert.equal(ui.state.cleared, true);
});

test('refresh keeps an edited story when the feed no longer includes it', async () => {
  const ui = studio(() => Response.json({ items: [] }));
  Object.assign(ui.state, { news: [{ id: 'a', title: 'A' }], selectedNewsId: 'a', script: { title: 'edited' }, view: 'script' });
  await ui.loadNews();
  assert.equal(ui.currentNews().title, 'A');
  assert.equal(ui.state.script.title, 'edited');
});

test('provider drafts survive switching without leaking the key across providers', () => {
  const ui = studio();
  ui.state.settingsDraft = ui.makeSettingsDraft({ llm: { provider: 'openai' } });
  ui.state.settingsDraft.llm.apiKey = 'draft';
  ui.resetProviderDraft('llm', 'anthropic');
  assert.equal(ui.state.settingsDraft.llm.apiKey, '');
  ui.resetProviderDraft('llm', 'openai');
  assert.equal(ui.state.settingsDraft.llm.apiKey, 'draft');
});
