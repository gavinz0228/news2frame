import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'news2frame-llm-'));
const settingsFile = path.join(tmpDir, 'settings.json');
process.env.NEWS2FRAME_SETTINGS_FILE = settingsFile;
delete process.env.WEB_SEARCH_PROVIDER;
delete process.env.LLM_PROVIDER;
delete process.env.LLM_MODEL;

const requests = [];
const searchResults = [
  { title: 'Result A', url: 'https://www.example.com/a', snippet: 'First snippet.' },
  { title: 'Result B', url: 'https://b.org/b', snippet: 'Second snippet.' },
  { title: 'Result C', url: 'https://c.net/c', snippet: 'Third snippet.' },
];

const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  let body = null;
  try {
    body = raw ? JSON.parse(raw) : null;
  } catch {
    body = null;
  }
  const url = new URL(req.url, 'http://127.0.0.1');
  requests.push({ method: req.method, path: url.pathname, headers: req.headers, body });
  const send = (data) => {
    const out = JSON.stringify(data);
    res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(out) });
    res.end(out);
  };
  if (url.pathname.endsWith('/api/tags')) {
    send({ models: [{ name: 'llama3.2:latest', model: 'llama3.2:latest' }] });
    return;
  }
  if (url.pathname.endsWith('/models')) {
    send({ data: [{ id: 'mock-model' }] });
    return;
  }
  if (url.pathname.endsWith('/responses')) {
    send({
      output: [
        {
          type: 'message',
          content: [{ type: 'output_text', text: JSON.stringify({ results: searchResults }) }],
        },
      ],
    });
    return;
  }
  if (url.pathname.endsWith('/messages')) {
    if (Array.isArray(body?.tools)) {
      send({ content: [{ type: 'text', text: JSON.stringify({ results: searchResults }) }] });
    } else {
      send({ content: [{ type: 'text', text: 'OK' }], stop_reason: 'end_turn' });
    }
    return;
  }
  if (url.pathname.endsWith('/chat/completions')) {
    const lastUser = String(body?.messages?.filter((m) => m.role === 'user').pop()?.content || '');
    const isSearch = Boolean(body?.plugins) || /Search the web for/i.test(lastUser);
    send({
      choices: [
        {
          finish_reason: 'stop',
          message: { content: isSearch ? JSON.stringify({ results: searchResults }) : 'OK' },
        },
      ],
    });
    return;
  }
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'not found' }));
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;
const llm = await import('../server/llm.js');

test.after(() => {
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('default config resolves to Bailian CLI and getLlmInfo reports it', () => {
  const cfg = llm.resolveLlmConfig({}, null);
  assert.equal(cfg.provider, 'bailian');
  assert.equal(cfg.kind, 'bailian');
  assert.equal(cfg.model, 'CLI default');
  assert.equal(cfg.research, 'bailian');
  const info = llm.getLlmInfo({});
  assert.equal(info.configured, true);
  assert.equal(info.provider, 'bailian');
});

test('all OpenAI-compatible and native provider defaults resolve correctly', () => {
  const cases = {
    openai: { base: 'https://api.openai.com/v1', model: 'gpt-4o-mini', kind: 'openai' },
    openrouter: { base: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini', kind: 'openai' },
    deepseek: { base: 'https://api.deepseek.com', model: 'deepseek-chat', kind: 'openai' },
    anthropic: { base: 'https://api.anthropic.com/v1', model: 'claude-sonnet-4-5', kind: 'anthropic' },
    gemini: { base: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.5-flash', kind: 'openai' },
    xai: { base: 'https://api.x.ai/v1', model: 'grok-3', kind: 'openai' },
    groq: { base: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile', kind: 'openai' },
    mistral: { base: 'https://api.mistral.ai/v1', model: 'mistral-large-latest', kind: 'openai' },
  };
  for (const [provider, expected] of Object.entries(cases)) {
    const cfg = llm.resolveLlmConfig({}, { provider, apiKey: 'test-key' });
    assert.equal(cfg.provider, provider);
    assert.equal(cfg.kind, expected.kind);
    assert.equal(cfg.baseUrl, expected.base, provider);
    assert.equal(cfg.model, expected.model, provider);
    assert.equal(['openai', 'openrouter', 'anthropic'].includes(cfg.research), ['openai', 'openrouter', 'anthropic'].includes(provider));
  }
  const ollama = llm.resolveLlmConfig({}, { provider: 'ollama' });
  assert.equal(ollama.provider, 'ollama');
  assert.equal(ollama.model, 'auto (Ollama)');
  assert.equal(ollama.apiKey, 'ollama');
  assert.equal(ollama.research, 'none');
  const custom = llm.resolveLlmConfig({}, { provider: 'custom', model: 'm', baseUrl: 'http://local/v1', apiKey: 'k' });
  assert.equal(custom.model, 'm');
  assert.equal(custom.baseUrl, 'http://local/v1');
  assert.throws(() => llm.resolveLlmConfig({}, { provider: 'custom', model: 'm', baseUrl: '' }), /LLM_BASE_URL/);
  assert.throws(() => llm.resolveLlmConfig({}, { provider: 'openai' }), /API key is missing/);
});

test('provider aliases and research mode defaults work from env and drafts', () => {
  const claude = llm.resolveLlmConfig(
    { LLM_PROVIDER: 'claude', ANTHROPIC_API_KEY: 'ak', ANTHROPIC_MODEL: 'claude-mock' },
    null,
  );
  assert.equal(claude.provider, 'anthropic');
  assert.equal(claude.model, 'claude-mock');
  assert.equal(claude.research, 'anthropic');

  const google = llm.resolveLlmConfig({ LLM_PROVIDER: 'google', GEMINI_API_KEY: 'gk' }, null);
  assert.equal(google.provider, 'gemini');
  assert.equal(google.research, 'none');

  const forcedNone = llm.resolveLlmConfig({}, { provider: 'openai', apiKey: 'k', searchProvider: 'none' });
  assert.equal(forcedNone.research, 'none');
  const forcedBailian = llm.resolveLlmConfig({}, { provider: 'openai', apiKey: 'k', searchProvider: 'bailian' });
  assert.equal(forcedBailian.research, 'bailian');
  const envOverride = llm.resolveLlmConfig({ WEB_SEARCH_PROVIDER: 'none' }, { provider: 'openai', apiKey: 'k' });
  assert.equal(envOverride.research, 'none');
  assert.throws(() => llm.resolveLlmConfig({ LLM_PROVIDER: 'unknown' }, null), /Unsupported LLM_PROVIDER/);
});

test('chatWithConfig works for OpenAI-compatible, Anthropic and Ollama auto-discovery', async () => {
  requests.length = 0;
  const openaiCfg = llm.resolveLlmConfig(
    {},
    { provider: 'custom', model: 'mock-model', baseUrl: `${base}/openai/v1`, apiKey: 'key-1' },
  );
  const reply = await llm.chatWithConfig(
    openaiCfg,
    [
      { role: 'system', content: 'Be brief' },
      { role: 'user', content: 'Hi' },
    ],
    { maxTokens: 123, temperature: 0.2 },
  );
  assert.equal(reply, 'OK');
  const chatReq = requests.find((r) => r.path === '/openai/v1/chat/completions');
  assert.ok(chatReq);
  assert.equal(chatReq.headers.authorization, 'Bearer key-1');
  assert.equal(chatReq.body.model, 'mock-model');
  assert.equal(chatReq.body.max_tokens, 123);
  assert.equal(chatReq.body.temperature, 0.2);
  assert.equal(chatReq.body.messages.length, 2);

  requests.length = 0;
  const anthropicCfg = llm.resolveLlmConfig(
    {},
    { provider: 'anthropic', model: 'claude-mock', baseUrl: `${base}/anthropic/v1`, apiKey: 'ak' },
  );
  const antReply = await llm.chatWithConfig(anthropicCfg, [
    { role: 'system', content: 'System prompt' },
    { role: 'user', content: 'Hello' },
  ]);
  assert.equal(antReply, 'OK');
  const antReq = requests.find((r) => r.path === '/anthropic/v1/messages');
  assert.ok(antReq);
  assert.equal(antReq.headers['x-api-key'], 'ak');
  assert.equal(antReq.body.system, 'System prompt');
  assert.equal(antReq.body.model, 'claude-mock');

  requests.length = 0;
  const ollamaCfg = llm.resolveLlmConfig({}, { provider: 'ollama', baseUrl: `${base}/ollama/v1` });
  const ollamaReply = await llm.chatWithConfig(ollamaCfg, [{ role: 'user', content: 'Hello' }]);
  assert.equal(ollamaReply, 'OK');
  assert.ok(requests.some((r) => r.path.endsWith('/api/tags')));
  const ollamaChat = requests.find((r) => r.path === '/ollama/v1/chat/completions');
  assert.equal(ollamaChat.body.model, 'llama3.2:latest');
  assert.equal(ollamaChat.headers.authorization, 'Bearer ollama');
});

test('listOllamaModels returns installed models from /api/tags', async () => {
  requests.length = 0;
  const result = await llm.listOllamaModels({ baseUrl: `${base}/ollama/v1` });
  assert.deepEqual(result.models, [{ id: 'llama3.2:latest', name: 'llama3.2:latest' }]);
  assert.ok(requests[0].path.endsWith('/api/tags'));
});

test('testLlmConnection reports success and failure cleanly', async () => {
  requests.length = 0;
  const ok = await llm.testLlmConnection({
    provider: 'custom',
    model: 'mock-model',
    baseUrl: `${base}/openai/v1`,
    apiKey: 'key-1',
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.provider, 'custom');
  assert.equal(ok.reply, 'OK');
  assert.equal(typeof ok.latencyMs, 'number');

  const bad = await llm.testLlmConnection({
    provider: 'custom',
    model: 'mock-model',
    baseUrl: 'http://127.0.0.1:1/v1',
    apiKey: 'key-1',
  });
  assert.equal(bad.ok, false);
  assert.match(bad.error, /Could not reach|request failed|timed out/i);
});

test('native web searches parse pages for OpenAI, Anthropic and OpenRouter', async () => {
  requests.length = 0;
  const none = await llm.webSearchWithConfig({ research: 'none' }, 'query', 3);
  assert.equal(none.skipped, true);

  const openaiCfg = llm.resolveLlmConfig(
    {},
    { provider: 'openai', model: 'gpt-mock', baseUrl: `${base}/openai/v1`, apiKey: 'ok', searchProvider: 'openai' },
  );
  const oa = await llm.webSearchWithConfig(openaiCfg, 'open models', 2);
  assert.equal(oa.mode, 'openai');
  assert.equal(oa.pages.length, 2);
  assert.equal(oa.pages[0].hostname, 'example.com');
  const oaReq = requests.find((r) => r.path === '/openai/v1/responses');
  assert.ok(oaReq);
  assert.equal(oaReq.body.tools[0].type, 'web_search');

  requests.length = 0;
  const antCfg = llm.resolveLlmConfig(
    {},
    { provider: 'anthropic', model: 'claude-mock', baseUrl: `${base}/anthropic/v1`, apiKey: 'ak', searchProvider: 'anthropic' },
  );
  const ant = await llm.webSearchWithConfig(antCfg, 'open models', 3);
  assert.equal(ant.mode, 'anthropic');
  assert.equal(ant.pages.length, 3);
  const antReq = requests.find((r) => r.path === '/anthropic/v1/messages');
  assert.equal(antReq.body.tools[0].type, 'web_search_20250305');

  requests.length = 0;
  const routerCfg = llm.resolveLlmConfig(
    {},
    {
      provider: 'openrouter',
      model: 'openai/gpt-mock',
      baseUrl: `${base}/openrouter/api/v1`,
      apiKey: 'ork',
      searchProvider: 'openrouter',
    },
  );
  const router = await llm.webSearchWithConfig(routerCfg, 'open models', 3);
  assert.equal(router.mode, 'openrouter');
  assert.equal(router.pages.length, 3);
  const routerReq = requests.find((r) => r.path === '/openrouter/api/v1/chat/completions');
  assert.equal(routerReq.body.plugins[0].id, 'web');
});

test('research page normalization and JSON extraction are defensive', () => {
  const pages = llm.normalizeResearchPages(
    {
      results: [
        { title: 'One', url: 'https://www.a.com/x', snippet: 'alpha' },
        { title: 'Duplicate', url: 'https://www.a.com/x', snippet: 'dup' },
        { title: 'Two', url: 'https://b.com', snippet: 'beta' },
        { title: '', url: 'https://empty.com', snippet: '' },
      ],
    },
    5,
  );
  assert.equal(pages.length, 2);
  assert.equal(pages[0].hostname, 'a.com');
  assert.equal(llm.extractJsonLoose('prefix ```json\n{"a":1}\n``` suffix').a, 1);
  assert.equal(llm.extractJsonLoose('no json here'), null);
  assert.equal(llm.contentToText([{ text: 'A' }, 'B']), 'AB');
});

test('connection tests send unsaved provider headers', async () => {
  const draft = { apiKey: 'mock', model: 'mock-model', baseUrl: base + '/anthropic/v1' };
  const a = await llm.testLlmConnection({ ...draft, provider: 'anthropic', anthropicVersion: '2023-06-01', anthropicBeta: 'draft-beta' });
  assert.ok(a.ok, a.error);
  assert.equal(requests.at(-1).headers['anthropic-beta'], 'draft-beta');
  const b = await llm.testLlmConnection({ ...draft, provider: 'openrouter', baseUrl: base + '/openai/v1', openRouterTitle: 'Draft title' });
  assert.ok(b.ok, b.error);
  assert.equal(requests.at(-1).headers['x-title'], 'Draft title');
});
