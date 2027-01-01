import test from 'node:test';
import assert from 'node:assert/strict';
import {
  enrichWithBenchmarks,
  hfRepoFromUrl,
  matchLeaderboards,
  parseModelCardBenchmarks,
} from '../server/benchmarks.js';

const markdownCard = `
| Benchmark | Neutrino-2 (4.80 GB) | Inkling-2-Mini |
|---|---:|---:|
| **MMLU-Pro** (2,000) | 82.20% | 84.05% |
| **GPQA-Diamond** | **78.79%** | 85.61% |
| Speed | 100 | 20 |
`;

test('reads only the model\'s own column from markdown and HTML tables', () => {
  assert.deepEqual(parseModelCardBenchmarks(markdownCard, 'org/Neutrino-2-GGUF'), [
    { name: 'MMLU-Pro', score: '82.20%' },
    { name: 'GPQA-Diamond', score: '78.79%' },
  ]);
  const html = `<table><tr><th>Benchmark</th><th>Other 9B</th><th>Mine 30B</th></tr>
    <tr><td colspan="3">Coding</td></tr>
    <tr><td>SWE Verified</td><td>50.1</td><td><b>61.4</b></td></tr></table>`;
  assert.deepEqual(parseModelCardBenchmarks(html, 'org/Mine-30B'), [{ name: 'SWE Verified', score: '61.4' }]);
});

test('handles models as rows and ignores tables about other models', () => {
  const rows = '| Model | MMLU-Pro |\n|---|---|\n| Other | 90% |\n| Mine | 70% |\n';
  assert.deepEqual(parseModelCardBenchmarks(rows, 'org/Mine'), [{ name: 'MMLU-Pro', score: '70%' }]);
  assert.deepEqual(parseModelCardBenchmarks(markdownCard, 'org/Neutrino-2-Finetune-X'), []);
});

test('matches repos and leaderboard names exactly', () => {
  assert.equal(hfRepoFromUrl('https://huggingface.co/org/model-1'), 'org/model-1');
  assert.equal(hfRepoFromUrl('https://huggingface.co/blog/some-post'), '');
  const boards = [{ label: 'LMArena', models: [{ rank: 3, model: 'Mine 30B (High)', overall: 1450.44 }] }];
  assert.deepEqual(matchLeaderboards('org/Mine-30B-Instruct', boards), ['LMArena #3 (score 1450.4)']);
  assert.deepEqual(matchLeaderboards('org/Mine-3', boards), []);
});

test('enriches model items and survives fetch failures', async () => {
  const items = [
    { id: 'a', url: 'https://huggingface.co/org/Neutrino-2', summary: '10 likes', categories: ['open'] },
    { id: 'b', url: 'https://huggingface.co/org/broken', summary: 's', categories: [] },
  ];
  const result = await enrichWithBenchmarks(items, {
    loadCard: async (repo) => {
      if (repo.endsWith('broken')) throw new Error('offline');
      return markdownCard;
    },
    loadBoards: async () => {
      throw new Error('offline');
    },
  });
  assert.match(result[0].details, /^Self-reported.*MMLU-Pro/);
  assert.ok(result[0].categories.includes('benchmark'));
  assert.deepEqual(result[1], items[1]);
});
