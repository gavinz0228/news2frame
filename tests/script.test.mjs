import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'news2frame-script-'));
const settingsFile = path.join(tmpDir, 'settings.json');
process.env.NEWS2FRAME_SETTINGS_FILE = settingsFile;
delete process.env.WEB_SEARCH_PROVIDER;
delete process.env.LLM_PROVIDER;

const pendingScripts = [];
const requests = [];
let lastMainRequest = null;

const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  requests.push(body);
  const send = (content) => {
    const out = JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content } }] });
    res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(out) });
    res.end(out);
  };
  const system = String(body.messages?.[0]?.content || '');
  if (/professional news translator/i.test(system)) {
    const user = String(body.messages?.[1]?.content || '');
    const start = user.indexOf('[');
    let lines = [];
    try {
      lines = JSON.parse(user.slice(start));
    } catch {
      lines = [];
    }
    const translations = (Array.isArray(lines) ? lines : []).map((_, index) => `中文译文第${index + 1}句，客观陈述事实。`);
    send(JSON.stringify({ translations }));
    return;
  }
  lastMainRequest = body;
  const next = pendingScripts.shift();
  if (!next) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { message: 'no queued mock script' } }));
    return;
  }
  if (next.httpError) {
    res.writeHead(next.httpError, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: { message: 'Incorrect API key' } }));
    return;
  }
  send(typeof next === 'string' ? next : JSON.stringify(next));
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

fs.writeFileSync(
  settingsFile,
  JSON.stringify({
    llm: {
      provider: 'custom',
      searchProvider: 'none',
      models: { custom: 'mock-script-model' },
      baseUrls: { custom: `${base}/v1` },
      keys: { custom: 'mock-key' },
    },
    tts: {},
    brand: {},
    audio: {},
    automation: {},
    outputs: {},
  }),
  'utf8',
);

const script = await import('../server/script.js');

test.after(() => {
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

function rawScript(overrides = {}) {
  const scenes = [
    {
      kind: 'hook',
      badge: 'Key Update',
      headline: 'Open-weight model tops reasoning benchmarks',
      body: 'Released with 4-bit weights for local use',
      highlight: 'Open-weight model',
      narration: 'A new open-weight model has topped several reasoning benchmarks and ships with quantized weights for local use.',
      refs: [1],
    },
    {
      kind: 'compare',
      badge: 'Comparison',
      headline: 'Benchmark score versus local cost',
      body: 'The trade-off depends on workload and hardware',
      highlight: 'Benchmark score',
      narration: 'Supporters focus on scores while practitioners compare inference cost against hosted alternatives.',
      items: ['Higher public test scores', 'Lower memory use at 4-bit'],
      refs: [1, 2],
    },
    {
      kind: 'timeline',
      badge: 'Timeline',
      headline: 'From release to local deployment',
      body: '',
      highlight: 'local deployment',
      narration: 'The rollout steps are simple: download weights, install the runtime, load the file, and evaluate your data.',
      items: ['Download weights', 'Install runtime', 'Load model file', 'Evaluate on data'],
      refs: [2],
    },
    {
      kind: 'quote',
      badge: 'In Quote',
      headline: 'Open weights make evaluation repeatable',
      body: 'Maintainer notes in the release post',
      highlight: 'Open weights',
      narration: 'The maintainers argue that open weights make evaluation repeatable because outside teams can rerun tests.',
      refs: [],
    },
    {
      kind: 'ending',
      badge: 'Takeaway',
      headline: 'Which matters more to you?',
      body: 'Scores, cost, or local control',
      highlight: 'Which matters more',
      narration: 'Scores attract attention, but local deployment may decide adoption. Which matters more for your team?',
      refs: [],
    },
  ];
  return {
    title: 'Open-weight model tops benchmarks and runs locally',
    cover: 'Open-weight model tops reasoning benchmarks',
    caption:
      'A new open-weight model tops several reasoning benchmarks and ships with 4-bit quantization. What matters more: scores or local deployment?',
    hashtags: ['#OpenModels', '#LocalAI', '#Benchmarks', '#TechNews'],
    tips: 'Post within six hours and pin a comment asking which benchmark matters most for local deployment.',
    variants: {
      xiaohongshu: {
        title: 'Open-weight model tops benchmarks and runs locally',
        caption: 'Open weights top several reasoning benchmarks and can run locally at 4-bit. Which matters more to you?',
        hashtags: ['#OpenModels', '#LocalAI', '#Benchmarks'],
      },
      douyin: {
        title: 'Open-weight model runs locally',
        caption: 'New open weights top reasoning benchmarks and fit on one GPU at 4-bit.',
        hashtags: ['#OpenModels', '#LocalAI'],
      },
      youtube: {
        title: 'Open-weight model tops benchmarks and runs locally',
        caption: 'A new open-weight model tops reasoning benchmarks and supports local 4-bit deployment.',
        hashtags: ['#Shorts', '#OpenModels', '#LocalAI'],
      },
    },
    scenes,
    ...overrides,
  };
}

test('normalizeScript keeps all seven layout kinds, items, refs, alt captions and variants', () => {
  const raw = rawScript();
  raw.scenes[1].narrationAlt = '支持者关注跑分，实践者更关心本地推理成本。';
  raw.scenes[1].refs = [1, 2, 2, 99, 0];
  const news = { title: 'Open-weight model tops benchmarks', sourceLabel: 'Hugging Face', summary: 'Open weights release.' };
  const normalized = script.normalizeScript(raw, {
    news,
    platform: 'youtube',
    targetDuration: 30,
    sceneCount: 5,
    language: 'en',
    researchPageCount: 2,
  });
  assert.equal(normalized.scenes.length, 5);
  assert.deepEqual(normalized.scenes.map((s) => s.kind), ['hook', 'compare', 'timeline', 'quote', 'ending']);
  assert.deepEqual(normalized.scenes[1].items, ['Higher public test scores', 'Lower memory use at 4-bit']);
  assert.equal(normalized.scenes[2].items.length, 4);
  assert.deepEqual(normalized.scenes[1].refs, [1, 2]);
  assert.equal(normalized.scenes[1].refs.includes(99), false);
  assert.equal(normalized.scenes[1].narrationAlt, '支持者关注跑分，实践者更关心本地推理成本。');
  assert.ok(normalized.scenes.every((scene) => scene.badge));
  assert.equal(normalized.variants.douyin.hashtags.length, 2);
  assert.ok(normalized.variants.youtube.hashtags.includes('#Shorts'));
});

test('normalizeScript downgrades invalid compare/timeline and strips unused items', () => {
  const raw = rawScript();
  raw.scenes[0].kind = 'data'; // forced hook
  raw.scenes[0].items = ['ignored'];
  raw.scenes[1].items = ['only one']; // compare needs 2 → downgrade
  raw.scenes[2].items = []; // timeline needs items → downgrade
  raw.scenes[3].items = ['ignored']; // quote ignores items
  raw.scenes[4].kind = 'point'; // forced ending
  const normalized = script.normalizeScript(raw, {
    news: { title: 'x', sourceLabel: '', summary: '' },
    platform: 'xiaohongshu',
    targetDuration: 30,
    sceneCount: 5,
    language: 'en',
    researchPageCount: 0,
  });
  assert.equal(normalized.scenes[0].kind, 'hook');
  assert.equal(normalized.scenes[4].kind, 'ending');
  assert.ok(['point', 'data'].includes(normalized.scenes[1].kind));
  assert.ok(['point', 'data'].includes(normalized.scenes[2].kind));
  assert.equal(normalized.scenes[3].kind, 'quote');
  assert.equal(normalized.scenes[0].items, undefined);
  assert.equal(normalized.scenes[3].items, undefined);
  assert.equal(normalized.scenes[4].items, undefined);
  assert.throws(
    () =>
      script.normalizeScript(
        { ...raw, scenes: [raw.scenes[0]] },
        { news: { title: 'x' }, platform: 'douyin', targetDuration: 30, sceneCount: 5, language: 'en' },
      ),
    /too few scenes/i,
  );
});

test('fallback variants and hashtag normalization stay platform-specific', () => {
  const baseScript = {
    title: 'A factual open-model release tops public reasoning benchmarks',
    caption: 'The release tops several reasoning benchmarks and supports local deployment. What matters most to your team?',
    hashtags: ['#OpenModels', '#LocalAI'],
  };
  const variants = script.buildVariants(baseScript, 'en');
  assert.ok(variants.xiaohongshu.title.length >= variants.douyin.title.length);
  assert.ok(variants.youtube.hashtags.includes('#Shorts'));
  assert.deepEqual(script.normalizeHashtags('AI, 开源 models #LocalAI'), ['#AI', '#开源', '#models', '#LocalAI']);
});

test('tone checker flags hype, emoji and exclamations across scenes and variants and enforces cleanup', () => {
  const raw = rawScript();
  raw.title = 'Open-weight model is a game-changer!';
  raw.scenes[0].narration = 'This open model is mind-blowing 😱 and absolutely insane!';
  raw.variants.douyin.caption = 'This is shocking!! Watch now 😱';
  raw.scenes[1].items = ['Game-changer performance', 'Insane speed'];
  const normalized = script.normalizeScript(raw, {
    news: { title: 'x', sourceLabel: '', summary: '' },
    platform: 'douyin',
    targetDuration: 30,
    sceneCount: 5,
    language: 'en',
    researchPageCount: 0,
  });
  const issues = script.findToneIssues(normalized, 'en');
  assert.ok(issues.length >= 2);
  const cleaned = script.enforceTone(normalized, 'en');
  assert.equal(script.findToneIssues(cleaned, 'en').length, 0);
  assert.ok(!/game-changer|shocking|insane|mind-blowing/i.test(JSON.stringify(cleaned)));
  assert.ok(!/[!！]/.test(JSON.stringify(cleaned)));

  const zhScript = {
    title: '开源模型杀疯了！',
    caption: '真的建议所有人看看这个太火了的产品，姐妹们谁懂啊！😱',
    tips: '值得注意的是，这是重磅更新。',
    hashtags: ['#开源模型'],
    scenes: [
      {
        kind: 'hook',
        badge: '今日热点',
        headline: '开源模型性能炸裂',
        body: '本地部署效果封神',
        highlight: '性能炸裂',
        narration: '这个开源模型真的杀疯了，谁懂啊！',
      },
    ],
  };
  assert.ok(script.findToneIssues(zhScript, 'zh').length >= 3);
  const cleanZh = script.enforceTone(zhScript, 'zh');
  assert.equal(script.findToneIssues(cleanZh, 'zh').length, 0);
});

test('assessRisk classifies low, medium and high risk topics with localized notes', () => {
  const low = script.assessRisk({ title: 'New open model release', summary: 'Quantized weights available.' }, { scenes: [] }, 'en');
  assert.equal(low.level, 'low');
  assert.equal(low.flags.length, 0);
  const medium = script.assessRisk(
    { title: 'Regulator opens antitrust lawsuit against chip firm', summary: 'Court filing.' },
    { scenes: [{ headline: 'Lawsuit', body: '', narration: 'A regulator filed a lawsuit.' }] },
    'en',
  );
  assert.equal(medium.level, 'medium');
  assert.ok(medium.flags.length >= 1);
  const high = script.assessRisk(
    { title: 'Election, war, breach, vaccine, layoffs and court case', summary: 'Government policy, military attack, data leak.' },
    { scenes: [{ headline: 'Election security breach', body: 'Lawsuit and layoffs', narration: 'War and health policy.' }] },
    'zh',
  );
  assert.equal(high.level, 'high');
  assert.ok(high.flags.length >= 3);
  assert.match(high.note, /敏感/);
});

test('translateNarrations returns targeted translations for bilingual captions', async () => {
  requests.length = 0;
  const translations = await script.translateNarrations(
    [{ narration: 'First line.' }, { narration: 'Second line.' }],
    'en',
  );
  assert.equal(translations.length, 2);
  assert.match(translations[0], /中文译文/);
  assert.equal(requests.length, 1);
  assert.match(String(requests[0].messages[0].content), /professional news translator/i);
});

test('generateScript end-to-end supports bilingual captions, variants and risk', async () => {
  requests.length = 0;
  pendingScripts.push(rawScript());
  const result = await script.generateScript({
    news: {
      title: 'Open-weight model tops reasoning benchmarks and runs locally',
      sourceLabel: 'Hugging Face',
      summary: 'Released model tops several reasoning benchmarks and ships with 4-bit weights.',
      url: 'https://example.com/model',
    },
    language: 'en',
    platform: 'youtube',
    targetDuration: 30,
    bilingual: true,
  });
  assert.equal(result.script.scenes.length, 5);
  assert.deepEqual(result.script.scenes.map((s) => s.kind), ['hook', 'compare', 'timeline', 'quote', 'ending']);
  assert.ok(result.script.scenes.every((scene) => typeof scene.narrationAlt === 'string' && scene.narrationAlt.length > 0));
  assert.equal(result.meta.bilingualApplied, true);
  assert.equal(result.meta.bilingual, true);
  assert.ok(result.script.variants.xiaohongshu.caption);
  assert.ok(['low', 'medium', 'high'].includes(result.script.risk.level));
  assert.equal(requests.length, 2);
});

test('generateScript retries after tone failures with explicit feedback', async () => {
  requests.length = 0;
  const banned = rawScript({ title: 'Open-weight model is a game-changer!' });
  requests.length = 0;
  pendingScripts.push(banned, rawScript());
  const result = await script.generateScript({
    news: { title: 'Open-weight model tops benchmarks', sourceLabel: 'Hugging Face', summary: 'Open weights.' },
    language: 'en',
    platform: 'xiaohongshu',
    targetDuration: 30,
    bilingual: false,
  });
  assert.equal(result.script.title, 'Open-weight model tops benchmarks and runs locally');
  assert.equal(result.meta.toneSanitized, undefined);
  assert.equal(requests.length, 2);
  const second = requests[1];
  assert.match(JSON.stringify(second.messages), /Tone check failed/);
});

test('generateScript falls back to deterministic tone cleanup after repeated violations', async () => {
  requests.length = 0;
  const banned = rawScript({ title: 'Open-weight model is a game-changer!' });
  pendingScripts.push(banned, banned, banned);
  const result = await script.generateScript({
    news: { title: 'Open-weight model tops benchmarks', sourceLabel: 'Hugging Face', summary: 'Open weights.' },
    language: 'en',
    platform: 'xiaohongshu',
    targetDuration: 30,
    bilingual: false,
  });
  assert.equal(result.meta.toneSanitized, true);
  assert.ok(!/game-changer/i.test(result.script.title));
  assert.equal(script.findToneIssues(result.script, 'en').length, 0);
});

test('generateScript stops at once when the provider rejects the credentials', async () => {
  requests.length = 0;
  pendingScripts.push({ httpError: 401 });
  await assert.rejects(
    script.generateScript({ news: { title: 'Rejected key' }, language: 'en', targetDuration: 30 }),
    /401/,
  );
  assert.equal(requests.length, 1);
});
