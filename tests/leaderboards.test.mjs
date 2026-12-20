import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  getLeaderboards,
  parseLiveBenchCsv,
  parseLiveBenchCategories,
  parseLiveBenchReleaseIds,
  computeLiveBenchData,
  formatLiveBenchModelName,
  releaseLabel,
  mapLMArenaRows,
  parseArtificialAnalysisHtml,
  decodeHtmlEntities,
  stripHtmlTags,
  parseSweBenchHtml,
  parseSweBenchLeaderboard,
  discoverOpenCompassEndpoints,
  parseOpenCompassPayload,
} from '../server/leaderboards.js';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const TEST_CACHE_ROOT = path.join(ROOT, 'data', 'cache');
let tempCounter = 0;

async function withTempCache(fn) {
  const dir = path.join(
    TEST_CACHE_ROOT,
    `test-leaderboards-${process.pid}-${Date.now()}-${tempCounter++}`,
  );
  const previous = process.env.NEWS2FRAME_CACHE_DIR;
  process.env.NEWS2FRAME_CACHE_DIR = dir;
  try {
    return await fn(dir);
  } finally {
    if (previous === undefined) delete process.env.NEWS2FRAME_CACHE_DIR;
    else process.env.NEWS2FRAME_CACHE_DIR = previous;
    await fs.rm(dir, { recursive: true, force: true });
  }
}

function textResponse(body, status = 200) {
  return new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
}

function jsonResponse(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

async function withMockFetch(handler, fn) {
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input?.url || String(input);
    return handler(url, init);
  };
  try {
    return await fn();
  } finally {
    globalThis.fetch = original;
  }
}

const AA_HTML = `
<div>
  <table>
    <caption>Capability Index Comparison</caption>
    <thead>
      <tr><td></td><th scope="col">Finance &amp; Accounting</th><th scope="col">Legal</th><th scope="col">Engineering</th></tr>
    </thead>
    <tbody>
      <tr><th scope="row">Model A</th><td>2 (65)</td><td>1 (71)</td><td>3 (61)</td></tr>
      <tr><th scope="row">Model B</th><td>1 (66)</td><td>2 (62)</td><td>1 (68)</td></tr>
      <tr><th scope="row">Model C</th><td>—</td><td>3 (50)</td><td>4 (40)</td></tr>
    </tbody>
  </table>
  <table>
    <thead><tr><th scope="col">Only</th></tr></thead>
    <tbody>
      <tr><th scope="row">Decoy</th><td>1 (99)</td></tr>
    </tbody>
  </table>
</div>`;

const LMARENA_PAYLOAD = {
  rows: [
    {
      row: {
        model_name: 'Model Z',
        organization: 'Org Z',
        license: 'MIT',
        rating: 1200.555,
        rank: 2,
        category: 'overall',
        vote_count: 10,
        leaderboard_publish_date: '2026-01-01',
      },
    },
    {
      row: {
        model_name: 'Model A',
        organization: 'Org A',
        license: 'Proprietary',
        rating: 1300.123,
        rank: 1,
        category: 'overall',
        vote_count: 20,
        leaderboard_publish_date: '2026-02-01',
      },
    },
    {
      row: {
        model_name: 'Ignored Coding Model',
        organization: 'Org C',
        license: 'MIT',
        rating: 999,
        rank: 1,
        category: 'coding',
        vote_count: 5,
        leaderboard_publish_date: '2026-03-01',
      },
    },
  ],
};

const SWE_DATA = [
  {
    name: 'Multilingual',
    results: [
      {
        model_display: 'Other Model',
        model_org: 'Org Other',
        date: '2025-01-01',
        resolved: 50,
        per_instance_details: { a: { resolved: true }, b: { resolved: false } },
      },
    ],
  },
  { name: 'Test', results: [{ model_display: 'Test Model', model_org: 'Org T', date: '2025-02-02', resolved: 10 }] },
  {
    name: 'Verified',
    results: [
      {
        name: 'Model X',
        model_display: 'Model X',
        model_org: 'Acme',
        date: '2025-12-15',
        resolved: 79.2,
        cost: 12.5,
      },
      {
        name: 'Model Y',
        model_display: 'Model Y',
        model_org: 'Beta',
        date: '2026-01-02',
        resolved: 70,
      },
      { name: 'No Score', model_display: 'No Score', date: '2024-01-01' },
    ],
  },
];

const SWE_HTML = `<!doctype html><html><body>
<script type="application/json" id="leaderboard-data">${JSON.stringify(SWE_DATA)}</script>
</body></html>`;

function livebenchFixture() {
  const categories = JSON.stringify({
    reasoning: ['reasoning'],
    coding: ['coding'],
    _overall_weights: { reasoning: 1, coding: 1 },
  });
  const tables = {
    '20261216': 'model,reasoning,coding\ngemini-2-pro,90,84\nclaude-3-sonnet,80,76\ngpt-4o,70,65',
    '20261106': 'model,reasoning,coding\nclaude-3-sonnet,88,82\ngemini-2-pro,84,80\ngpt-4o,68,62',
    '20261025': 'model,reasoning,coding\ngemini-2-pro,86,80\nclaude-3-sonnet,80,78\ngpt-4o,66,60',
    '20261014': 'model,reasoning,coding\nclaude-3-sonnet,84,78\ngemini-2-pro,80,74\ngpt-4o,62,58',
  };
  return {
    home: '<!doctype html><html><head><script src="./static/js/main.test123.js"></script></head><body>LiveBench</body></html>',
    js: 'var Yt=["20261014","20261025","20261106","20261216"],Jt=Yt;',
    tables,
    categories,
  };
}

test('HTML entity decoding and tag stripping', () => {
  assert.equal(decodeHtmlEntities('Finance &amp; Accounting&nbsp;&lt;x&gt; &#39;ok&#39;'), "Finance & Accounting <x> 'ok'");
  assert.equal(stripHtmlTags('<th scope="col">  Finance &amp; <b>Accounting</b> </th>'), 'Finance & Accounting');
});

test('LiveBench CSV, categories and release-id parsers', () => {
  const rows = parseLiveBenchCsv('model,reasoning,coding\n"gpt-4o",80,65\ngemini-2-pro,90,84\n');
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { model: 'gpt-4o', reasoning: '80', coding: '65' });
  assert.equal(rows[1].model, 'gemini-2-pro');

  const categories = parseLiveBenchCategories(
    JSON.stringify({
      reasoning: ['reasoning'],
      coding: ['coding', 'coding_hard'],
      _overall_weights: { reasoning: 2, coding: 3 },
    }),
  );
  assert.equal(categories.length, 2);
  assert.equal(categories[0].name, 'reasoning');
  assert.equal(categories[0].key, 'reasoning');
  assert.deepEqual(categories[1].columns, ['coding', 'coding_hard']);
  assert.equal(categories[0].weight, 2);
  assert.equal(categories[1].weight, 3);

  const ids = parseLiveBenchReleaseIds(
    'Yt=["20261014","20261025","20261106","20261216"],Jt="x";',
  );
  assert.deepEqual(ids, ['20261014', '20261025', '20261106', '20261216']);
  assert.deepEqual(parseLiveBenchReleaseIds('no release list here'), []);
  assert.equal(releaseLabel('20261216'), '2026-12-16');
});

test('LiveBench score computation uses category columns and weights', () => {
  const categories = JSON.stringify({
    reasoning: ['reasoning'],
    coding: ['coding', 'coding_hard'],
    _overall_weights: { reasoning: 1, coding: 3 },
  });
  const csv = 'model,reasoning,coding,coding_hard\ngpt-4o,80,60,70\ngemini-2-pro,90,84,84\n';
  const computed = computeLiveBenchData(csv, categories, { limit: 1 });
  assert.deepEqual(
    computed.categories.map((c) => c.name),
    ['reasoning', 'coding'],
  );
  assert.equal(computed.allModels.length, 2);
  assert.equal(computed.models.length, 1);
  assert.equal(computed.models[0].rank, 1);
  assert.equal(computed.models[0].model, formatLiveBenchModelName('gemini-2-pro'));
  assert.equal(computed.models[0].model, 'Gemini 2 Pro');
  assert.equal(computed.models[0].overall, 85.5);
  assert.deepEqual(computed.models[0].scores, { reasoning: 90, coding: 84 });
  assert.equal(computed.allModels[1].model, formatLiveBenchModelName('gpt-4o'));
  assert.equal(computed.allModels[1].overall, 68.75);
  assert.deepEqual(computed.allModels[1].scores, { reasoning: 80, coding: 65 });
});

test('LMArena mapper filters overall rows and maps fields', () => {
  const result = mapLMArenaRows(LMARENA_PAYLOAD);
  assert.equal(result.categories[0].name, 'Overall');
  assert.equal(result.releaseLabel, '2026-02-01');
  assert.equal(result.models.length, 2);
  assert.equal(result.models[0].rank, 1);
  assert.equal(result.models[0].model, 'Model A');
  assert.equal(result.models[0].overall, 1300.123);
  assert.deepEqual(result.models[0].scores, {});
  assert.equal(result.models[0].org, 'Org A');
  assert.equal(result.models[0].license, 'Proprietary');
  assert.equal(result.models[1].model, 'Model Z');
  assert.equal(result.models[1].overall, 1200.555);
  assert.equal(result.models[1].votes, 10);
  assert.ok(!result.models.some((m) => m.model === 'Ignored Coding Model'));
  assert.throws(() => mapLMArenaRows({ rows: [] }), /no overall rows/i);
});

test('Artificial Analysis table parser extracts categories, ranks and averages', () => {
  const parsed = parseArtificialAnalysisHtml(AA_HTML);
  assert.deepEqual(
    parsed.categories.map((c) => c.name),
    ['Finance & Accounting', 'Legal', 'Engineering'],
  );
  assert.equal(parsed.models.length, 3);
  assert.equal(parsed.models[0].model, 'Model A');
  assert.equal(parsed.models[0].rank, 1);
  assert.equal(parsed.models[0].overall, 65.67);
  assert.deepEqual(parsed.models[0].scores, {
    'Finance & Accounting': 65,
    Legal: 71,
    Engineering: 61,
  });
  assert.deepEqual(parsed.models[0].ranks, {
    'Finance & Accounting': 2,
    Legal: 1,
    Engineering: 3,
  });
  assert.equal(parsed.models[1].model, 'Model B');
  assert.equal(parsed.models[1].overall, 65.33);
  assert.equal(parsed.models[2].model, 'Model C');
  assert.equal(parsed.models[2].overall, 45);
  assert.ok(!parsed.models.some((m) => m.model === 'Decoy'));
  assert.throws(() => parseArtificialAnalysisHtml('<html><body>no table</body></html>'), /summary table not found/i);
});

test('SWE-bench parser chooses Verified and computes summary scores', () => {
  const parsed = parseSweBenchHtml(SWE_HTML);
  assert.equal(parsed.boardName, 'Verified');
  assert.equal(parsed.releaseLabel, '2026-01-02');
  assert.equal(parsed.categories[0].name, 'SWE-bench Verified');
  assert.equal(parsed.models.length, 2);
  assert.equal(parsed.models[0].rank, 1);
  assert.equal(parsed.models[0].model, 'Model X');
  assert.equal(parsed.models[0].overall, 79.2);
  assert.equal(parsed.models[0].org, 'Acme');
  assert.deepEqual(parsed.models[0].scores, { resolved: 79.2, total: 100, percent: 79.2, cost: 12.5 });
  assert.equal(parsed.models[1].model, 'Model Y');
  assert.equal(parsed.models[1].overall, 70);
  assert.ok(!parsed.models.some((m) => m.model === 'No Score'));
});

test('SWE-bench parser computes counts from per_instance_details and falls back to first board', () => {
  const original = parseSweBenchLeaderboard([
    {
      name: 'Original',
      results: [
        {
          model_display: 'Counted Model',
          model_org: 'Lab',
          date: '2024-05-05',
          per_instance_details: {
            i1: { resolved: true },
            i2: { resolved: false },
            i3: { resolved: true },
            i4: { resolved: true },
          },
        },
      ],
    },
  ]);
  assert.equal(original.boardName, 'Original');
  assert.equal(original.categories[0].name, 'SWE-bench Original');
  assert.equal(original.models[0].overall, 75);
  assert.equal(original.models[0].scores.resolved, 3);
  assert.equal(original.models[0].scores.total, 4);
  assert.equal(original.models[0].scores.percent, 75);

  const fallback = parseSweBenchLeaderboard([
    { name: 'Lite', results: [{ model_display: 'Lite Model', date: '2025-03-03', resolved: 42.42 }] },
  ]);
  assert.equal(fallback.boardName, 'Lite');
  assert.equal(fallback.categories[0].name, 'SWE-bench Lite');
  assert.equal(fallback.models[0].overall, 42.42);

  assert.throws(() => parseSweBenchHtml('<html><body>nothing</body></html>'), /leaderboard-data script not found/i);
});

test('OpenCompass discovery and generic payload parser', () => {
  const endpoints = discoverOpenCompassEndpoints(
    '<a href="/api/rank/list?year=2026">api</a><script src="/static/app.js"></script>',
    'https://rank.opencompass.org.cn/',
  );
  assert.ok(endpoints.includes('https://rank.opencompass.org.cn/api/rank/list?year=2026'));
  assert.ok(!endpoints.some((url) => url.endsWith('.js')));

  const parsed = parseOpenCompassPayload({
    data: {
      list: [
        { model_name: 'Alpha', score: 80.123, reasoning: 75, organization: 'Org Alpha' },
        { model_name: 'Beta', score: 90, reasoning: 88 },
      ],
    },
  });
  assert.equal(parsed.models.length, 2);
  assert.equal(parsed.models[0].model, 'Beta');
  assert.equal(parsed.models[0].rank, 1);
  assert.equal(parsed.models[0].overall, 90);
  assert.equal(parsed.models[1].model, 'Alpha');
  assert.equal(parsed.models[1].overall, 80.12);
  assert.equal(parsed.models[1].org, 'Org Alpha');
  assert.ok(parsed.categories.some((c) => c.name === 'reasoning'));
  assert.equal(parseOpenCompassPayload({ nothing: true }), null);
});

test('getLeaderboards aggregates all sources, isolates failures and caches results', async () => {
  const lb = livebenchFixture();
  const calls = [];

  await withTempCache(async () => {
    await withMockFetch(
      async (url) => {
        calls.push(url);
        if (url === 'https://livebench.ai/') return textResponse(lb.home);
        if (url === 'https://livebench.ai/static/js/main.test123.js') return textResponse(lb.js);
        if (url.startsWith('https://livebench.ai/data/')) {
          const match = url.match(/data\/(\d{8})\/(table\.csv|categories\.json)$/);
          if (match) {
            if (match[2] === 'table.csv') return textResponse(lb.tables[match[1]]);
            return textResponse(lb.categories);
          }
        }
        if (url.startsWith('https://datasets-server.huggingface.co/rows')) {
          return jsonResponse(LMARENA_PAYLOAD);
        }
        if (url === 'https://artificialanalysis.ai/') return textResponse(AA_HTML);
        if (url === 'https://www.swebench.com/') return textResponse(SWE_HTML);
        if (url.startsWith('https://rank.opencompass.org.cn/')) {
          throw new Error('network unreachable');
        }
        throw new Error(`Unexpected URL in mock: ${url}`);
      },
      async () => {
        const result = await getLeaderboards({ force: true });
        assert.equal(result.sources.length, 5);
        for (const source of result.sources) {
          for (const key of [
            'id',
            'label',
            'url',
            'ok',
            'error',
            'releaseLabel',
            'updatedAt',
            'cached',
            'categories',
            'models',
            'history',
          ]) {
            assert.ok(key in source, `missing ${key} on ${source.id}`);
          }
          assert.ok(Array.isArray(source.categories));
          assert.ok(Array.isArray(source.models));
          assert.ok(Array.isArray(source.history));
        }
        const byId = Object.fromEntries(result.sources.map((source) => [source.id, source]));

        const livebench = byId.livebench;
        assert.equal(livebench.ok, true);
        assert.equal(livebench.cached, false);
        assert.equal(livebench.releaseLabel, '2026-12-16');
        assert.deepEqual(livebench.categories.map((c) => c.name), ['reasoning', 'coding']);
        assert.equal(livebench.models[0].model, 'Gemini 2 Pro');
        assert.equal(livebench.models[0].overall, 87);
        assert.deepEqual(livebench.models[0].scores, { reasoning: 90, coding: 84 });
        assert.equal(livebench.history.length, 4);
        assert.deepEqual(livebench.history[0], {
          label: '2026-10-14',
          topModel: 'Claude 3 Sonnet',
          topScore: 81,
        });
        assert.deepEqual(livebench.history[3], {
          label: '2026-12-16',
          topModel: 'Gemini 2 Pro',
          topScore: 87,
        });
        assert.ok(Array.isArray(livebench.modelHistory));
        const geminiTrend = livebench.modelHistory.find((item) => item.model === 'Gemini 2 Pro');
        assert.ok(geminiTrend);
        assert.equal(geminiTrend.points.length, 4);
        assert.deepEqual(geminiTrend.points[0], { label: '2026-10-14', score: 77 });
        assert.deepEqual(geminiTrend.points[3], { label: '2026-12-16', score: 87 });

        const lmarena = byId.lmarena;
        assert.equal(lmarena.ok, true);
        assert.equal(lmarena.releaseLabel, '2026-02-01');
        assert.equal(lmarena.models[0].model, 'Model A');
        assert.equal(lmarena.models[0].rank, 1);
        assert.equal(lmarena.models[0].org, 'Org A');
        assert.equal(lmarena.models[0].license, 'Proprietary');
        assert.deepEqual(lmarena.models[0].scores, {});

        const aa = byId.artificialanalysis;
        assert.equal(aa.ok, true);
        assert.deepEqual(aa.categories.map((c) => c.name), ['Finance & Accounting', 'Legal', 'Engineering']);
        assert.equal(aa.models[0].model, 'Model A');
        assert.equal(aa.models[0].overall, 65.67);

        const swe = byId.swebench;
        assert.equal(swe.ok, true);
        assert.equal(swe.releaseLabel, '2026-01-02');
        assert.equal(swe.categories[0].name, 'SWE-bench Verified');
        assert.equal(swe.models[0].model, 'Model X');
        assert.equal(swe.models[0].overall, 79.2);

        const oc = byId.opencompass;
        assert.equal(oc.ok, false);
        assert.equal(oc.cached, false);
        assert.match(oc.error, /^OpenCompass 暂时不可用/);
        assert.match(oc.error, /network unreachable/);
        assert.deepEqual(oc.models, []);
        assert.deepEqual(oc.categories, []);

        // Force bypasses cached values for the individual source too.
        assert.ok(calls.some((url) => url.startsWith('https://livebench.ai/data/20261216/table.csv')));
      },
    );
  });
});

test('getLeaderboards serves fresh cache and force bypasses it', async () => {
  await withTempCache(async () => {
    let fetchCount = 0;
    await withMockFetch(
      async (url) => {
        fetchCount++;
        if (url.startsWith('https://datasets-server.huggingface.co/rows')) {
          return jsonResponse(LMARENA_PAYLOAD);
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
      async () => {
        const first = await getLeaderboards({ source: 'LMArena', force: true });
        assert.equal(first.sources.length, 1);
        assert.equal(first.sources[0].id, 'lmarena');
        assert.equal(first.sources[0].cached, false);
        assert.equal(fetchCount, 1);

        const second = await getLeaderboards({ source: 'lmarena' });
        assert.equal(second.sources.length, 1);
        assert.equal(second.sources[0].cached, true);
        assert.equal(second.sources[0].releaseLabel, '2026-02-01');
        assert.equal(fetchCount, 1);

        const third = await getLeaderboards({ source: 'lmarena', force: true });
        assert.equal(third.sources[0].cached, false);
        assert.equal(fetchCount, 2);

        const none = await getLeaderboards({ source: 'does-not-exist' });
        assert.deepEqual(none, { sources: [] });
      },
    );
  });
});

test('getLeaderboards falls back to stale cache when fetching fails', async () => {
  await withTempCache(async (dir) => {
    await fs.mkdir(dir, { recursive: true });
    const staleEntry = {
      version: 1,
      sources: {
        lmarena: {
          at: Date.now() - 31 * 60 * 1000,
          data: {
            id: 'lmarena',
            label: 'LMArena',
            url: 'https://lmarena.ai/leaderboards',
            ok: true,
            error: null,
            releaseLabel: 'old-release',
            updatedAt: '2025-01-01T00:00:00.000Z',
            cached: false,
            categories: [{ name: 'Overall' }],
            models: [{ rank: 1, model: 'Old Model', overall: 1500, scores: {} }],
            history: [],
          },
        },
      },
    };
    await fs.writeFile(path.join(dir, 'leaderboards.json'), JSON.stringify(staleEntry), 'utf8');

    await withMockFetch(
      async () => {
        throw new Error('network down');
      },
      async () => {
        const result = await getLeaderboards({ source: 'lmarena' });
        assert.equal(result.sources.length, 1);
        const lm = result.sources[0];
        assert.equal(lm.ok, true);
        assert.equal(lm.cached, true);
        assert.equal(lm.stale, true);
        assert.match(lm.error, /network down/);
        assert.equal(lm.releaseLabel, 'old-release');
        assert.equal(lm.models[0].model, 'Old Model');
      },
    );
  });
});

test('getLeaderboards keeps other sources working when one fails', async () => {
  await withTempCache(async () => {
    await withMockFetch(
      async (url) => {
        if (url.startsWith('https://datasets-server.huggingface.co/rows')) {
          return textResponse('boom', 500);
        }
        if (url === 'https://artificialanalysis.ai/') return textResponse(AA_HTML);
        throw new Error(`Unexpected URL: ${url}`);
      },
      async () => {
        const result = await getLeaderboards({ source: 'lmarena,artificialanalysis', force: true });
        assert.equal(result.sources.length, 2);
        const lm = result.sources.find((source) => source.id === 'lmarena');
        assert.equal(lm.ok, false);
        assert.match(lm.error, /HTTP 500/);
        assert.deepEqual(lm.models, []);
        assert.equal(lm.updatedAt, null);
        const aa = result.sources.find((source) => source.id === 'artificialanalysis');
        assert.equal(aa.ok, true);
        assert.equal(aa.models.length, 3);
      },
    );
  });
});
