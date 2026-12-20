import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const MODELS_TTL_MS = 10 * 60 * 1000;
const MODEL_TTL_MS = 30 * 60 * 1000;
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';
const HF_MODEL_API = 'https://huggingface.co/api/models';
const HF_TREND_BASE = 'https://huggingface.co/api/models?';

function cacheDir() {
  if (process.env.NEWS2FRAME_CACHE_DIR) return path.resolve(process.env.NEWS2FRAME_CACHE_DIR);
  return path.join(ROOT, 'data', 'cache');
}

/* -------------------------------------------------------------------------- */
/* Fetch helpers                                                              */
/* -------------------------------------------------------------------------- */

async function readLimited(res, limitBytes) {
  if (!Number.isFinite(limitBytes) || limitBytes <= 0) return '';
  if (!res.body || typeof res.body.getReader !== 'function') {
    const text = await res.text();
    return text.slice(0, limitBytes);
  }
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.length) {
        const buf = Buffer.from(value);
        if (total + buf.length >= limitBytes) {
          chunks.push(buf.subarray(0, limitBytes - total));
          total = limitBytes;
          try {
            await reader.cancel();
          } catch {
            // ignore
          }
          break;
        }
        chunks.push(buf);
        total += buf.length;
      }
    }
  } finally {
    if (total < limitBytes) {
      try {
        reader.releaseLock();
      } catch {
        // ignore
      }
    }
  }
  return Buffer.concat(chunks).toString('utf8');
}

function normalizeFetchError(err, url, timeoutMs) {
  if (err && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
    return new Error(`Request timed out after ${Math.round(timeoutMs / 1000)}s (${url})`);
  }
  if (err instanceof Error) return err;
  return new Error(String(err));
}

async function fetchText(url, options = {}) {
  const {
    timeoutMs = 15000,
    limitBytes = 4 * 1024 * 1024,
    accept = 'application/json, */*',
    headers = {},
  } = options;
  let res;
  try {
    res = await fetch(url, {
      headers: { 'User-Agent': UA, Accept: accept, ...headers },
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    throw normalizeFetchError(err, url, timeoutMs);
  }
  if (!res.ok) {
    const error = new Error(`HTTP ${res.status} for ${url}`);
    error.status = res.status;
    throw error;
  }
  return readLimited(res, limitBytes);
}

async function fetchJson(url, options = {}) {
  const text = await fetchText(url, { ...options, accept: 'application/json, */*' });
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Invalid JSON response from ${url}`);
  }
}

async function readJsonFile(file) {
  try {
    const raw = JSON.parse(await fs.readFile(file, 'utf8'));
    return raw && typeof raw === 'object' ? raw : null;
  } catch {
    return null;
  }
}

async function writeJsonFile(file, value) {
  try {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify(value, null, 2), 'utf8');
  } catch {
    // best effort cache writes
  }
}

/* -------------------------------------------------------------------------- */
/* Validation + formatting helpers                                            */
/* -------------------------------------------------------------------------- */

export function sanitizeModelId(input) {
  const raw = String(input ?? '').trim();
  if (!raw) {
    throw new Error('Invalid model ID: model ID is required (expected "owner/model")');
  }
  if (!/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(raw)) {
    throw new Error(
      `Invalid model ID "${raw}": expected "owner/model" using only letters, digits, dot, underscore and hyphen`,
    );
  }
  const [owner, name] = raw.split('/');
  if (owner === '.' || owner === '..' || name === '.' || name === '..') {
    throw new Error(`Invalid model ID "${raw}": path traversal is not allowed`);
  }
  return `${owner}/${name}`;
}

function safeModelFileId(id) {
  return id.replace(/\//g, '__');
}

function trimDecimal(value) {
  return String(value).replace(/\.0$/, '');
}

export function formatParams(count) {
  const n = Number(count);
  if (!Number.isFinite(n) || n <= 0) return null;
  const units = [
    [1e12, 'T'],
    [1e9, 'B'],
    [1e6, 'M'],
    [1e3, 'K'],
  ];
  for (const [unit, suffix] of units) {
    if (n >= unit) {
      const value = n / unit;
      const rounded = Math.round(value * 10) / 10;
      return `${trimDecimal(rounded)}${suffix}`;
    }
  }
  return String(Math.round(n));
}

export function formatBytesLabel(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n >= 1e9) return `${trimDecimal(Math.round((n / 1e9) * 10) / 10)} GB`;
  if (n >= 1e6) return `${trimDecimal(Math.round((n / 1e6) * 10) / 10)} MB`;
  if (n >= 1e3) return `${Math.round(n / 1e3)} KB`;
  return `${Math.round(n)} B`;
}

function formatVramLabel(bytes) {
  const gb = bytes / 1e9;
  if (gb >= 10) return `~${Math.round(gb)} GB`;
  if (gb >= 1) return `~${trimDecimal(Math.round(gb * 10) / 10)} GB`;
  const mb = bytes / 1e6;
  if (mb >= 10) return `~${Math.round(mb)} MB`;
  return `~${trimDecimal(Math.round(mb * 10) / 10)} MB`;
}

export function estimateVram(params, { overhead = 0.15 } = {}) {
  const n = Number(params);
  if (!Number.isFinite(n) || n <= 0) return [];
  const factor = 1 + (Number.isFinite(Number(overhead)) ? Number(overhead) : 0.15);
  const specs = [
    { quantization: 'FP16', bytesPerParam: 2 },
    { quantization: 'Q8_0', bytesPerParam: 1.0625 },
    { quantization: 'Q4_K_M', bytesPerParam: 0.5625 },
  ];
  return specs.map(({ quantization, bytesPerParam }) => {
    const bytes = Math.round(n * bytesPerParam * factor);
    return { quantization, bytes, label: formatVramLabel(bytes) };
  });
}

export function detectQuantizationFromFilename(filename) {
  const base = String(filename || '').split('/').pop() || '';
  const match = base.match(/(?:^|[-_.])((?:I?Q\d(?:_[A-Z0-9]+)*|F16|FP16|BF16|F32))(?:[-_.]|\.gguf$)/i);
  if (match) return match[1].toUpperCase();
  if (/\.gguf$/i.test(base)) return 'GGUF';
  return null;
}

/* -------------------------------------------------------------------------- */
/* Extraction                                                                 */
/* -------------------------------------------------------------------------- */

function firstPositiveNumber(...values) {
  for (const value of values) {
    if (value === null || value === undefined || value === '') continue;
    const num = Number(value);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return null;
}

function extractLicense(data) {
  const card = data.cardData && typeof data.cardData === 'object' ? data.cardData : {};
  let license = card.license ?? card.license_name ?? card.license_id;
  if (Array.isArray(license)) license = license[0];
  if (license && typeof license === 'object') license = license.name || license.id || null;
  if (typeof license === 'string' && license.trim()) return license.trim();
  const tags = Array.isArray(data.tags) ? data.tags : [];
  const tag = tags.find((item) => typeof item === 'string' && item.startsWith('license:'));
  return tag ? tag.slice('license:'.length) : null;
}

export function extractBaseModels(data) {
  const found = new Set();
  const add = (value) => {
    if (typeof value === 'string') {
      value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
        .forEach((item) => found.add(item));
    } else if (Array.isArray(value)) {
      value.forEach(add);
    }
  };
  const card = data.cardData && typeof data.cardData === 'object' ? data.cardData : {};
  add(card.base_model);
  add(card.base_model_name);
  const tags = Array.isArray(data.tags) ? data.tags : [];
  for (const tag of tags) {
    if (typeof tag !== 'string') continue;
    const match = /^base_model:(?:(?:finetune|adapter|quantized|merge):)?(.+)$/.exec(tag);
    if (match) add(match[1]);
  }
  return [...found];
}

function filterTags(tags) {
  const list = Array.isArray(tags) ? tags : [];
  const noise = /^(region:|deploy:|endpoints_|autotrain|eval-results$|dataset:|arxiv:|base_model:)/i;
  return list.filter((tag) => typeof tag === 'string' && tag && !noise.test(tag));
}

function extractContextLength(config, gguf) {
  const cfg = config && typeof config === 'object' ? config : {};
  const textCfg = cfg.text_config && typeof cfg.text_config === 'object' ? cfg.text_config : {};
  const llmCfg = cfg.llm_config && typeof cfg.llm_config === 'object' ? cfg.llm_config : {};
  const raw = firstPositiveNumber(
    cfg.max_position_embeddings,
    cfg.context_length,
    cfg.n_positions,
    cfg.n_ctx,
    cfg.seq_length,
    cfg.max_seq_len,
    textCfg.max_position_embeddings,
    textCfg.context_length,
    llmCfg.max_position_embeddings,
    llmCfg.context_length,
    gguf?.context_length,
  );
  return raw == null ? null : Math.round(raw);
}

function extractQuantizationMethod(config) {
  const cfg = config && typeof config === 'object' ? config : {};
  const qc = cfg.quantization_config;
  if (typeof qc === 'string' && qc.trim()) return qc.trim();
  if (qc && typeof qc === 'object') {
    const method = qc.quant_method || qc.quant_type || qc.method || qc.bits;
    if (method !== undefined && method !== null && String(method).trim()) return String(method).trim();
  }
  return null;
}

export function extractModelInfo(data, { config = null, blobs = null } = {}) {
  const model = data && typeof data === 'object' ? data : {};
  const apiConfig = model.config && typeof model.config === 'object' ? model.config : {};
  const rawConfig = config && typeof config === 'object' ? config : {};
  const cfg = { ...apiConfig, ...rawConfig };

  const siblings =
    Array.isArray(blobs?.siblings) && blobs.siblings.length
      ? blobs.siblings
      : Array.isArray(model.siblings)
        ? model.siblings
        : [];

  const ggufData = model.gguf && typeof model.gguf === 'object' ? model.gguf : null;
  const ggufFiles = siblings
    .filter((entry) => entry && typeof entry.rfilename === 'string' && /\.gguf$/i.test(entry.rfilename))
    .map((entry) => {
      const rawSize = entry.size ?? entry.lfs?.size;
      const size = rawSize !== undefined && rawSize !== null && Number.isFinite(Number(rawSize)) ? Number(rawSize) : null;
      return {
        file: entry.rfilename,
        quantization: detectQuantizationFromFilename(entry.rfilename) || 'GGUF',
        size,
        sizeLabel: size != null ? formatBytesLabel(size) : null,
      };
    });

  let gguf = null;
  if (ggufData || ggufFiles.length) {
    gguf = {};
    const total = Number(ggufData?.total);
    if (ggufData && Number.isFinite(total) && total > 0) gguf.total = total;
    if (ggufData?.architecture) gguf.architecture = String(ggufData.architecture);
    const context = Number(ggufData?.context_length);
    if (Number.isFinite(context) && context > 0) gguf.contextLength = Math.round(context);
    const totalFileSize = Number(ggufData?.totalFileSize);
    if (Number.isFinite(totalFileSize) && totalFileSize > 0) gguf.totalFileSize = totalFileSize;
    if (ggufFiles.length) gguf.files = ggufFiles;
  }

  const params = firstPositiveNumber(model.safetensors?.total, ggufData?.total);
  const vramEstimates = estimateVram(params);
  const fp16 = vramEstimates.find((item) => item.quantization === 'FP16') || null;
  const contextLength = extractContextLength(cfg, ggufData);
  const id = String(model.id || model.modelId || '');
  const license = extractLicense(model);
  const quantization = extractQuantizationMethod(cfg);

  const info = {
    id,
    author: String(model.author || (id.includes('/') ? id.split('/')[0] : '') || ''),
    pipelineTag: model.pipeline_tag ?? null,
    libraryTag: model.library_name ?? null,
    license,
    downloads: Number(model.downloads) || 0,
    likes: Number(model.likes) || 0,
    createdAt: model.createdAt ?? null,
    lastModified: model.lastModified ?? null,
    params,
    paramsLabel: formatParams(params),
    quantization,
    quantizations: ggufFiles,
    contextLength,
    vramEstimates,
    vramLabel: fp16?.label || null,
    tags: filterTags(model.tags),
    baseModels: extractBaseModels(model),
  };
  if (gguf) info.gguf = gguf;
  return info;
}

function needsBlobSizes(data) {
  const siblings = Array.isArray(data?.siblings) ? data.siblings : [];
  const hasGguf = Boolean(data?.gguf) || siblings.some((entry) => /\.gguf$/i.test(String(entry?.rfilename || '')));
  if (!hasGguf) return false;
  return siblings.some((entry) => {
    if (!/\.gguf$/i.test(String(entry?.rfilename || ''))) return false;
    const hasSize = Number.isFinite(Number(entry?.size)) || Number.isFinite(Number(entry?.lfs?.size));
    return !hasSize;
  });
}

/* -------------------------------------------------------------------------- */
/* Trending models                                                            */
/* -------------------------------------------------------------------------- */

const trendingMemo = new Map();

export function mapTrendingModel(item) {
  if (!item || typeof item !== 'object') return null;
  const id = String(item.id || item.modelId || '').trim();
  if (!id) return null;
  const record = {
    id,
    downloads: Number(item.downloads) || 0,
    likes: Number(item.likes) || 0,
    pipeline_tag: item.pipeline_tag ?? null,
    library_name: item.library_name ?? null,
    createdAt: item.createdAt ?? null,
    tags: Array.isArray(item.tags) ? item.tags.filter((tag) => typeof tag === 'string') : [],
  };
  const score = Number(item.trendingScore);
  if (Number.isFinite(score)) record.trendingScore = score;
  return record;
}

export async function getTrendingModels({ limit = 15, force = false } = {}) {
  const requested = Number(limit);
  const count = Number.isFinite(requested) ? Math.min(50, Math.max(1, Math.floor(requested))) : 15;
  const file = path.join(cacheDir(), 'models.json');

  let memo = trendingMemo.get(file) || null;
  if (!memo) {
    const disk = await readJsonFile(file);
    if (disk && Array.isArray(disk.models)) {
      memo = { at: Number(disk.at) || 0, updatedAt: disk.updatedAt || null, models: disk.models };
      trendingMemo.set(file, memo);
    }
  }

  const now = Date.now();
  if (
    !force &&
    memo &&
    Array.isArray(memo.models) &&
    memo.models.length >= count &&
    now - Number(memo.at || 0) < MODELS_TTL_MS
  ) {
    return {
      models: memo.models.slice(0, count),
      updatedAt: memo.updatedAt || new Date(Number(memo.at) || now).toISOString(),
    };
  }

  let lastError = null;
  for (const sort of ['trendingScore', 'downloads']) {
    try {
      const url = `${HF_TREND_BASE}sort=${sort}&direction=-1&limit=${count}`;
      const data = await fetchJson(url, { timeoutMs: 15000, limitBytes: 4 * 1024 * 1024 });
      if (!Array.isArray(data)) throw new Error(`Unexpected response from ${url}`);
      const models = data.map(mapTrendingModel).filter(Boolean).slice(0, count);
      if (!models.length) throw new Error(`No models returned by ${url}`);
      const updatedAt = new Date().toISOString();
      const doc = { at: Date.now(), updatedAt, models };
      trendingMemo.set(file, doc);
      await writeJsonFile(file, doc);
      return { models, updatedAt };
    } catch (err) {
      lastError = err;
    }
  }

  if (memo && Array.isArray(memo.models) && memo.models.length) {
    return {
      models: memo.models.slice(0, count),
      updatedAt: memo.updatedAt || new Date(Number(memo.at) || now).toISOString(),
      stale: true,
      error: lastError?.message || 'Failed to fetch trending models',
    };
  }
  throw new Error(`Failed to fetch trending models: ${lastError?.message || 'unknown error'}`);
}

/* -------------------------------------------------------------------------- */
/* Model info                                                                 */
/* -------------------------------------------------------------------------- */

const modelMemo = new Map();

function trendsFilePath() {
  return path.join(cacheDir(), 'model-trends.json');
}

async function readTrends(file) {
  const raw = await readJsonFile(file);
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

async function recordTrend(file, id, downloads, likes) {
  const trends = await readTrends(file);
  const list = Array.isArray(trends[id]) ? trends[id].slice() : [];
  list.push({ at: new Date().toISOString(), downloads, likes });
  trends[id] = list.slice(-30);
  await writeJsonFile(file, trends);
  return trends[id];
}

async function readTrendFor(file, id) {
  const trends = await readTrends(file);
  return Array.isArray(trends[id]) ? trends[id].slice(-30) : [];
}

async function readModelCache(file) {
  const raw = await readJsonFile(file);
  if (raw && raw.payload && typeof raw.payload === 'object' && !Array.isArray(raw.payload)) {
    return { at: Number(raw.at) || 0, payload: raw.payload };
  }
  return null;
}

async function fetchModelConfig(id) {
  const encodedId = id.split('/').map(encodeURIComponent).join('/');
  try {
    const text = await fetchText(`https://huggingface.co/${encodedId}/raw/main/config.json`, {
      timeoutMs: 10000,
      limitBytes: 4 * 1024 * 1024,
      accept: 'application/json, */*',
    });
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function isNotFoundError(err) {
  if (err?.status === 404) return true;
  return /(?:^|\D)404(?:\D|$)/.test(String(err?.message || ''));
}

function readableModelError(err, id) {
  if (isNotFoundError(err)) {
    return new Error(`Model not found on Hugging Face: ${id} (404)`);
  }
  return new Error(`Failed to load model info for ${id}: ${err?.message || 'unknown error'}`);
}

export async function getModelInfo(modelId, { force = false } = {}) {
  const id = sanitizeModelId(modelId);
  const cacheFile = path.join(cacheDir(), 'model-info', `${safeModelFileId(id)}.json`);
  const memoKey = `${cacheFile}::${id}`;
  const now = Date.now();

  let cached = modelMemo.get(memoKey) || null;
  if (!cached) {
    cached = await readModelCache(cacheFile);
    if (cached) modelMemo.set(memoKey, cached);
  }

  const trendsFile = trendsFilePath();
  if (!force && cached && now - Number(cached.at || 0) < MODEL_TTL_MS) {
    return { ...cached.payload, downloadTrend: await readTrendFor(trendsFile, id) };
  }

  try {
    const encodedId = id.split('/').map(encodeURIComponent).join('/');
    const data = await fetchJson(`${HF_MODEL_API}/${encodedId}?full=true`, {
      timeoutMs: 25000,
      limitBytes: 12 * 1024 * 1024,
    });
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('Unexpected model API response');
    }
    if (data.error) {
      const error = new Error(String(data.error));
      if (/not found|404|repository/i.test(String(data.error))) error.status = 404;
      throw error;
    }

    const config = await fetchModelConfig(id);
    let blobs = null;
    if (needsBlobSizes(data)) {
      try {
        blobs = await fetchJson(`${HF_MODEL_API}/${encodedId}?blobs=true`, {
          timeoutMs: 20000,
          limitBytes: 8 * 1024 * 1024,
        });
      } catch {
        blobs = null;
      }
    }

    const base = extractModelInfo(data, { config, blobs });
    if (!base.id) base.id = id;
    if (!base.author) base.author = id.split('/')[0];

    const points = await recordTrend(trendsFile, id, base.downloads, base.likes);
    const doc = { at: Date.now(), payload: base };
    await writeJsonFile(cacheFile, doc);
    modelMemo.set(memoKey, doc);
    return { ...base, downloadTrend: points.slice(-30) };
  } catch (err) {
    const readable = readableModelError(err, id);
    if (cached?.payload) {
      return {
        ...cached.payload,
        downloadTrend: await readTrendFor(trendsFile, id),
        stale: true,
        error: readable.message,
      };
    }
    throw readable;
  }
}
