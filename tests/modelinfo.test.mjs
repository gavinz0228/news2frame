import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  getTrendingModels,
  getModelInfo,
  sanitizeModelId,
  formatParams,
  formatBytesLabel,
  estimateVram,
  detectQuantizationFromFilename,
  extractModelInfo,
  extractBaseModels,
  mapTrendingModel,
} from '../server/modelinfo.js';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const TEST_CACHE_ROOT = path.join(ROOT, 'data', 'cache');
let tempCounter = 0;

async function withTempCache(fn) {
  const dir = path.join(
    TEST_CACHE_ROOT,
    `test-modelinfo-${process.pid}-${Date.now()}-${tempCounter++}`,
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

const MODEL_ID = 'acme/demo-model';

const MODEL_DATA = {
  id: MODEL_ID,
  author: 'acme',
  pipeline_tag: 'text-generation',
  library_name: 'transformers',
  downloads: 12345,
  likes: 67,
  createdAt: '2025-01-01T00:00:00.000Z',
  lastModified: '2025-02-01T00:00:00.000Z',
  cardData: { license: 'apache-2.0', base_model: 'acme/base-model' },
  config: { max_position_embeddings: 8192, quantization_config: { quant_method: 'fp8' } },
  safetensors: { total: 7_000_000_000 },
  tags: [
    'transformers',
    'text-generation',
    'license:apache-2.0',
    'base_model:finetune:acme/base-model',
    'region:us',
    'deploy:aws',
  ],
  siblings: [{ rfilename: 'model.safetensors' }, { rfilename: 'README.md' }],
};

const GGUF_DATA = {
  id: 'ggml-org/gemma-3-1b-it-GGUF',
  author: 'ggml-org',
  pipeline_tag: 'text-generation',
  library_name: 'gguf',
  downloads: 100,
  likes: 5,
  cardData: { license: 'gemma' },
  gguf: {
    total: 999_885_952,
    architecture: 'gemma3',
    context_length: 32768,
    totalFileSize: 2_006_573_568,
  },
  tags: ['gguf', 'text-generation', 'license:gemma', 'base_model:google/gemma-3-1b-it', 'region:us'],
  siblings: [
    { rfilename: 'gemma-3-1b-it-Q4_K_M.gguf', size: 806_058_240 },
    { rfilename: 'gemma-3-1b-it-Q8_0.gguf', size: 1_069_306_368 },
    { rfilename: 'gemma-3-1b-it-f16.gguf', size: 2_006_573_568 },
    { rfilename: 'README.md', size: 100 },
  ],
};

const TRENDING_DATA = [
  {
    id: 'acme/trend-1',
    modelId: 'acme/trend-1',
    downloads: 1000,
    likes: 10,
    pipeline_tag: 'text-generation',
    library_name: 'transformers',
    createdAt: '2025-01-01T00:00:00.000Z',
    tags: ['text-generation', 'region:us'],
    trendingScore: 99,
  },
  {
    id: 'acme/trend-2',
    modelId: 'acme/trend-2',
    downloads: 2000,
    likes: 20,
    pipeline_tag: 'image-text-to-text',
    library_name: 'transformers',
    createdAt: '2025-01-02T00:00:00.000Z',
    tags: ['image-text-to-text'],
    trendingScore: 88,
  },
  {
    id: 'acme/trend-3',
    modelId: 'acme/trend-3',
    downloads: 3000,
    likes: 30,
    pipeline_tag: 'text-generation',
    library_name: 'vllm',
    createdAt: '2025-01-03T00:00:00.000Z',
    tags: ['text-generation'],
    trendingScore: 77,
  },
];

test('sanitizeModelId accepts owner/model and rejects invalid or traversal IDs', () => {
  assert.equal(sanitizeModelId('acme/demo-model'), 'acme/demo-model');
  assert.equal(sanitizeModelId('  org_1/model.v2-beta  '), 'org_1/model.v2-beta');
  for (const bad of ['', 'no-slash', 'a/b/c', '../secret', 'a/..', 'a b/c', 'a/b?x=1', 'a/b#frag']) {
    assert.throws(() => sanitizeModelId(bad), /Invalid model ID/i, `expected rejection for ${JSON.stringify(bad)}`);
  }
});

test('formatParams and formatBytesLabel produce readable labels', () => {
  assert.equal(formatParams(27_000_000_000), '27B');
  assert.equal(formatParams(763_205_315_794), '763.2B');
  assert.equal(formatParams(1_500_000_000_000), '1.5T');
  assert.equal(formatParams(999_885_952), '999.9M');
  assert.equal(formatParams(2_500_000), '2.5M');
  assert.equal(formatParams(1500), '1.5K');
  assert.equal(formatParams(500), '500');
  assert.equal(formatParams(0), null);
  assert.equal(formatParams(null), null);
  assert.equal(formatParams('nope'), null);

  assert.equal(formatBytesLabel(806_058_240), '806.1 MB');
  assert.equal(formatBytesLabel(1_069_306_368), '1.1 GB');
  assert.equal(formatBytesLabel(2_006_573_568), '2 GB');
  assert.equal(formatBytesLabel(512), '512 B');
  assert.equal(formatBytesLabel(0), null);
});

test('estimateVram computes FP16, Q8_0 and Q4_K_M estimates with overhead', () => {
  const estimates = estimateVram(7_000_000_000);
  assert.equal(estimates.length, 3);
  assert.deepEqual(
    estimates.map((item) => item.quantization),
    ['FP16', 'Q8_0', 'Q4_K_M'],
  );
  assert.equal(estimates[0].bytes, Math.round(7e9 * 2 * 1.15));
  assert.equal(estimates[1].bytes, Math.round(7e9 * 1.0625 * 1.15));
  assert.equal(estimates[2].bytes, Math.round(7e9 * 0.5625 * 1.15));
  assert.equal(estimates[0].label, '~16 GB');
  assert.equal(estimates[1].label, '~8.6 GB');
  assert.equal(estimates[2].label, '~4.5 GB');
  assert.ok(estimates[0].bytes > estimates[1].bytes);
  assert.ok(estimates[1].bytes > estimates[2].bytes);

  const custom = estimateVram(1_000_000_000, { overhead: 0 });
  assert.equal(custom[0].bytes, 2_000_000_000);
  assert.equal(custom[0].label, '~2 GB');
  assert.deepEqual(estimateVram(null), []);
  assert.deepEqual(estimateVram(0), []);
});

test('detectQuantizationFromFilename and base model extraction', () => {
  assert.equal(detectQuantizationFromFilename('gemma-3-1b-it-Q4_K_M.gguf'), 'Q4_K_M');
  assert.equal(detectQuantizationFromFilename('gemma-3-1b-it-Q8_0.gguf'), 'Q8_0');
  assert.equal(detectQuantizationFromFilename('gemma-3-1b-it-f16.gguf'), 'F16');
  assert.equal(detectQuantizationFromFilename('model-IQ4_XS.gguf'), 'IQ4_XS');
  assert.equal(detectQuantizationFromFilename('model.gguf'), 'GGUF');
  assert.equal(detectQuantizationFromFilename('model.safetensors'), null);

  const baseModels = extractBaseModels({
    cardData: { base_model: ['org/base-1', 'org/base-2'] },
    tags: ['base_model:finetune:org/base-3', 'base_model:quantized:org/base-1', 'text-generation'],
  });
  assert.deepEqual(baseModels.sort(), ['org/base-1', 'org/base-2', 'org/base-3']);
});

test('extractModelInfo parses dense model fields, VRAM estimates and tags', () => {
  const info = extractModelInfo(MODEL_DATA);
  assert.equal(info.id, MODEL_ID);
  assert.equal(info.author, 'acme');
  assert.equal(info.pipelineTag, 'text-generation');
  assert.equal(info.libraryTag, 'transformers');
  assert.equal(info.license, 'apache-2.0');
  assert.equal(info.downloads, 12345);
  assert.equal(info.likes, 67);
  assert.equal(info.createdAt, '2025-01-01T00:00:00.000Z');
  assert.equal(info.lastModified, '2025-02-01T00:00:00.000Z');
  assert.equal(info.params, 7_000_000_000);
  assert.equal(info.paramsLabel, '7B');
  assert.equal(info.quantization, 'fp8');
  assert.deepEqual(info.quantizations, []);
  assert.equal(info.contextLength, 8192);
  assert.equal(info.vramEstimates.length, 3);
  assert.equal(info.vramLabel, '~16 GB');
  assert.deepEqual(info.tags, ['transformers', 'text-generation', 'license:apache-2.0']);
  assert.deepEqual(info.baseModels, ['acme/base-model']);
  assert.equal(info.gguf, undefined);
});

test('extractModelInfo handles raw config override and GGUF files', () => {
  const overridden = extractModelInfo(
    {
      id: 'org/model',
      safetensors: { total: 1_000_000_000 },
      config: { max_position_embeddings: 4096 },
      tags: ['license:mit'],
      siblings: [],
    },
    { config: { max_position_embeddings: 32768 } },
  );
  assert.equal(overridden.contextLength, 32768);
  assert.equal(overridden.license, 'mit');

  const gguf = extractModelInfo(GGUF_DATA);
  assert.equal(gguf.params, 999_885_952);
  assert.equal(gguf.paramsLabel, '999.9M');
  assert.equal(gguf.contextLength, 32768);
  assert.equal(gguf.license, 'gemma');
  assert.equal(gguf.quantization, null);
  assert.equal(gguf.quantizations.length, 3);
  assert.deepEqual(
    gguf.quantizations.map((item) => item.quantization),
    ['Q4_K_M', 'Q8_0', 'F16'],
  );
  assert.equal(gguf.quantizations[0].file, 'gemma-3-1b-it-Q4_K_M.gguf');
  assert.equal(gguf.quantizations[0].size, 806_058_240);
  assert.equal(gguf.quantizations[0].sizeLabel, '806.1 MB');
  assert.equal(gguf.gguf.total, 999_885_952);
  assert.equal(gguf.gguf.architecture, 'gemma3');
  assert.equal(gguf.gguf.contextLength, 32768);
  assert.equal(gguf.gguf.files.length, 3);
  assert.equal(gguf.vramEstimates.length, 3);
  assert.deepEqual(gguf.tags, ['gguf', 'text-generation', 'license:gemma']);
  assert.deepEqual(gguf.baseModels, ['google/gemma-3-1b-it']);
});

test('mapTrendingModel maps Hugging Face model rows', () => {
  const mapped = mapTrendingModel(TRENDING_DATA[0]);
  assert.equal(mapped.id, 'acme/trend-1');
  assert.equal(mapped.downloads, 1000);
  assert.equal(mapped.likes, 10);
  assert.equal(mapped.pipeline_tag, 'text-generation');
  assert.equal(mapped.library_name, 'transformers');
  assert.equal(mapped.createdAt, '2025-01-01T00:00:00.000Z');
  assert.deepEqual(mapped.tags, ['text-generation', 'region:us']);
  assert.equal(mapped.trendingScore, 99);
  assert.equal(mapTrendingModel(null), null);
  assert.equal(mapTrendingModel({ id: '' }), null);
});

test('getModelInfo fetches, caches, records download trend and falls back to stale cache', async () => {
  await withTempCache(async () => {
    let calls = 0;
    let mode = 'ok';
    await withMockFetch(
      async (url) => {
        calls++;
        if (mode === 'throw') throw new Error('offline');
        if (url === 'https://huggingface.co/api/models/acme/demo-model?full=true') {
          return jsonResponse(MODEL_DATA);
        }
        if (url === 'https://huggingface.co/acme/demo-model/raw/main/config.json') {
          return textResponse('not found', 404);
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
      async () => {
        const first = await getModelInfo(MODEL_ID, { force: true });
        assert.equal(first.id, MODEL_ID);
        assert.equal(first.params, 7_000_000_000);
        assert.equal(first.paramsLabel, '7B');
        assert.equal(first.contextLength, 8192);
        assert.equal(first.vramLabel, '~16 GB');
        assert.equal(first.downloadTrend.length, 1);
        assert.equal(first.downloadTrend[0].downloads, 12345);
        assert.equal(first.downloadTrend[0].likes, 67);
        assert.equal(typeof first.downloadTrend[0].at, 'string');
        const callsAfterFirst = calls;

        const cached = await getModelInfo(MODEL_ID);
        assert.equal(calls, callsAfterFirst);
        assert.equal(cached.params, 7_000_000_000);
        assert.equal(cached.downloadTrend.length, 1);
        assert.equal(cached.stale, undefined);

        const refreshed = await getModelInfo(MODEL_ID, { force: true });
        assert.ok(calls > callsAfterFirst);
        assert.equal(refreshed.downloadTrend.length, 2);
        assert.equal(refreshed.downloadTrend[1].downloads, 12345);

        mode = 'throw';
        const stale = await getModelInfo(MODEL_ID, { force: true });
        assert.equal(stale.stale, true);
        assert.match(stale.error, /offline/);
        assert.equal(stale.id, MODEL_ID);
        assert.equal(stale.params, 7_000_000_000);
        assert.equal(stale.downloadTrend.length, 2);
      },
    );
  });
});

test('getModelInfo surfaces 404 and rejects invalid IDs without fetching', async () => {
  await withTempCache(async () => {
    await withMockFetch(
      async (url) => {
        if (url === 'https://huggingface.co/api/models/acme/missing?full=true') {
          return textResponse(JSON.stringify({ error: 'Not Found' }), 404);
        }
        if (url === 'https://huggingface.co/acme/missing/raw/main/config.json') {
          return textResponse('', 404);
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
      async () => {
        await assert.rejects(
          () => getModelInfo('acme/missing', { force: true }),
          /Model not found on Hugging Face: acme\/missing \(404\)/,
        );
      },
    );
  });

  await withMockFetch(
    async () => {
      throw new Error('network must not be called for invalid IDs');
    },
    async () => {
      await assert.rejects(() => getModelInfo('no-slash', { force: true }), /Invalid model ID/i);
      await assert.rejects(() => getModelInfo('../etc/passwd', { force: true }), /Invalid model ID|path traversal/i);
    },
  );
});

test('getModelInfo best-effort fetches blob sizes for GGUF repos', async () => {
  await withTempCache(async () => {
    const mainData = {
      id: 'ggml-org/gemma-3-1b-it-GGUF',
      author: 'ggml-org',
      pipeline_tag: 'text-generation',
      library_name: 'gguf',
      downloads: 100,
      likes: 5,
      cardData: { license: 'gemma' },
      gguf: { total: 999_885_952, architecture: 'gemma3', context_length: 32768 },
      tags: ['gguf', 'text-generation', 'license:gemma'],
      siblings: [
        { rfilename: 'gemma-3-1b-it-Q4_K_M.gguf' },
        { rfilename: 'gemma-3-1b-it-Q8_0.gguf' },
      ],
    };
    const blobsData = {
      ...mainData,
      siblings: [
        { rfilename: 'gemma-3-1b-it-Q4_K_M.gguf', size: 806_058_240 },
        { rfilename: 'gemma-3-1b-it-Q8_0.gguf', size: 1_069_306_368 },
      ],
    };
    const requested = [];
    await withMockFetch(
      async (url) => {
        requested.push(url);
        if (url.includes('?full=true')) return jsonResponse(mainData);
        if (url.includes('?blobs=true')) return jsonResponse(blobsData);
        if (url.includes('/raw/main/config.json')) return textResponse('', 404);
        throw new Error(`Unexpected URL: ${url}`);
      },
      async () => {
        const info = await getModelInfo('ggml-org/gemma-3-1b-it-GGUF', { force: true });
        assert.equal(info.params, 999_885_952);
        assert.equal(info.gguf.total, 999_885_952);
        assert.equal(info.gguf.files.length, 2);
        assert.equal(info.gguf.files[0].size, 806_058_240);
        assert.ok(requested.some((url) => url.includes('?blobs=true')));
      },
    );
  });
});

test('getTrendingModels maps results and uses memory + disk cache', async () => {
  await withTempCache(async () => {
    let calls = 0;
    await withMockFetch(
      async (url) => {
        calls++;
        if (url.startsWith('https://huggingface.co/api/models?sort=trendingScore')) {
          return jsonResponse(TRENDING_DATA.slice(0, 2));
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
      async () => {
        const first = await getTrendingModels({ limit: 2, force: true });
        assert.equal(first.models.length, 2);
        assert.equal(first.models[0].id, 'acme/trend-1');
        assert.equal(first.models[0].downloads, 1000);
        assert.equal(first.models[0].pipeline_tag, 'text-generation');
        assert.equal(first.models[1].id, 'acme/trend-2');
        assert.equal(typeof first.updatedAt, 'string');
        assert.equal(calls, 1);

        const cached = await getTrendingModels({ limit: 2 });
        assert.equal(cached.models.length, 2);
        assert.equal(cached.models[0].id, 'acme/trend-1');
        assert.equal(cached.updatedAt, first.updatedAt);
        assert.equal(calls, 1);
      },
    );
  });
});

test('getTrendingModels falls back to downloads sort and then stale cache', async () => {
  await withTempCache(async () => {
    const requested = [];
    await withMockFetch(
      async (url) => {
        requested.push(url);
        if (url.includes('sort=trendingScore')) return textResponse('unavailable', 503);
        if (url.includes('sort=downloads')) return jsonResponse(TRENDING_DATA);
        throw new Error(`Unexpected URL: ${url}`);
      },
      async () => {
        const result = await getTrendingModels({ limit: 3, force: true });
        assert.equal(result.models.length, 3);
        assert.equal(result.models[2].id, 'acme/trend-3');
        assert.ok(requested.some((url) => url.includes('sort=trendingScore')));
        assert.ok(requested.some((url) => url.includes('sort=downloads')));
      },
    );
  });

  await withTempCache(async (dir) => {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(
      path.join(dir, 'models.json'),
      JSON.stringify({
        at: Date.now() - 11 * 60 * 1000,
        updatedAt: '2025-01-01T00:00:00.000Z',
        models: [
          {
            id: 'old/model',
            downloads: 1,
            likes: 0,
            pipeline_tag: null,
            library_name: null,
            createdAt: null,
            tags: [],
          },
        ],
      }),
      'utf8',
    );
    await withMockFetch(
      async () => {
        throw new Error('offline');
      },
      async () => {
        const result = await getTrendingModels({ limit: 1 });
        assert.equal(result.models.length, 1);
        assert.equal(result.models[0].id, 'old/model');
        assert.equal(result.updatedAt, '2025-01-01T00:00:00.000Z');
        assert.equal(result.stale, true);
        assert.match(result.error, /offline/);
      },
    );
  });

  await withTempCache(async () => {
    await withMockFetch(
      async () => {
        throw new Error('offline');
      },
      async () => {
        await assert.rejects(
          () => getTrendingModels({ limit: 2, force: true }),
          /Failed to fetch trending models: offline/,
        );
      },
    );
  });
});
