import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'news2frame-news-'));
const newsModule = await import('../server/news.js');

test.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

function sample(overrides = {}) {
  return {
    id: 'x1',
    title: 'Mistral releases open-weight model with local GGUF quantization',
    summary: 'The release tops several reasoning benchmarks and runs locally on consumer GPUs.',
    url: 'https://example.com/mistral-open',
    sourceId: 'hftrend',
    sourceLabel: 'Hugging Face Trending',
    sourceShort: 'HF',
    category: 'open',
    categories: ['open', 'local', 'benchmark', 'ai'],
    kind: 'huggingface',
    publishedAt: new Date().toISOString(),
    hotValue: 320,
    ...overrides,
  };
}

test('scoreNewsItem rewards fresh open/local/benchmark stories and penalizes hype/deals', () => {
  const good = newsModule.scoreNewsItem(sample(), Date.now());
  assert.ok(good.score >= 80, `expected high score, got ${good.score}`);
  for (const reason of ['fresh', 'open-models', 'local-ai', 'benchmarks', 'hot']) {
    assert.ok(good.reasons.includes(reason), `missing reason ${reason}`);
  }

  const oldDeal = newsModule.scoreNewsItem(
    sample({
      title: "You won't believe this insane best laptop deals coupon sale",
      summary: 'Hands-on review and streaming guide.',
      sourceId: '9to5mac',
      categories: ['hardware'],
      publishedAt: new Date(Date.now() - 6 * 24 * 3600 * 1000).toISOString(),
      hotValue: 0,
    }),
    Date.now(),
  );
  assert.ok(oldDeal.score < 25, `expected low score, got ${oldDeal.score}`);
  assert.ok(oldDeal.reasons.includes('hype-penalty'));
  assert.ok(oldDeal.reasons.includes('less newsy'));
});

test('filterNewsByTopicRules applies categories, keywords and minimum score', () => {
  const items = [
    sample({ id: 'a', score: 85, categories: ['open', 'local'] }),
    sample({ id: 'b', score: 70, categories: ['ai'], title: 'OpenAI ships API update', summary: 'API news' }),
    sample({ id: 'c', score: 40, categories: ['open'], title: 'Open model note', summary: 'small update' }),
  ];
  const byCategory = newsModule.filterNewsByTopicRules(items, { categories: ['local'], keywords: '', minScore: 0 });
  assert.deepEqual(byCategory.map((i) => i.id), ['a']);
  const byKeyword = newsModule.filterNewsByTopicRules(items, { categories: [], keywords: 'api, benchmark', minScore: 0 });
  assert.deepEqual(byKeyword.map((i) => i.id), ['a', 'b']);
  const byScore = newsModule.filterNewsByTopicRules(items, { categories: [], keywords: '', minScore: 60 });
  assert.deepEqual(byScore.map((i) => i.id), ['a', 'b']);
  const all = newsModule.filterNewsByTopicRules(items, {});
  assert.equal(all.length, 3);
});

test('rankNews sorts by score then recency and respects limit', () => {
  const newer = new Date().toISOString();
  const older = new Date(Date.now() - 3600 * 1000).toISOString();
  const items = [
    sample({ id: 'low', score: 30, publishedAt: newer }),
    sample({ id: 'tie-new', score: 80, publishedAt: newer }),
    sample({ id: 'tie-old', score: 80, publishedAt: older }),
    sample({ id: 'top', score: 95, publishedAt: older }),
  ];
  const ranked = newsModule.rankNews(items, {}, 3);
  assert.deepEqual(ranked.map((i) => i.id), ['top', 'tie-new', 'tie-old']);
});

test('scoreNewsItem handles missing fields safely', () => {
  assert.equal(newsModule.scoreNewsItem(null).score, 0);
  const sparse = newsModule.scoreNewsItem({ title: 'Short' }, Date.now());
  assert.ok(sparse.score >= 0 && sparse.score <= 100);
});
