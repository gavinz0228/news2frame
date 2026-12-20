import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const CACHE_FILE = path.join(ROOT, 'data', 'leaderboard.json');
const CACHE_TTL_MS = 30 * 60 * 1000;
const HOME_URL = 'https://livebench.ai/';
const FALLBACK_RELEASES = ['20261216', '20261106', '20261025', '20261014'];
const TOP_MODELS = 15;

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

let memo = { at: 0, payload: null };

const BRAND_WORDS = {
  gpt: 'GPT',
  glm: 'GLM',
  deepseek: 'DeepSeek',
  claude: 'Claude',
  gemini: 'Gemini',
  grok: 'Grok',
  kimi: 'Kimi',
  mimo: 'MiMo',
  minimax: 'MiniMax',
  qwen: 'Qwen',
  llama: 'Llama',
  mistral: 'Mistral',
  gemma: 'Gemma',
  ergo: 'Ergo',
  inkling: 'Inkling',
  nemotron: 'Nemotron',
  opus: 'Opus',
  sonnet: 'Sonnet',
  haiku: 'Haiku',
  flash: 'Flash',
  pro: 'Pro',
  mini: 'Mini',
  lite: 'Lite',
  max: 'Max',
  nano: 'Nano',
  air: 'Air',
  ultra: 'Ultra',
  super: 'Super',
  preview: 'Preview',
  thinking: 'Thinking',
  reasoning: 'Reasoning',
  coder: 'Coder',
  instruct: 'Instruct',
  turbo: 'Turbo',
  chat: 'Chat',
};

function formatModelName(id) {
  return String(id || '')
    .split('-')
    .map((part) => {
      if (/^v?\d/i.test(part)) return part;
      if (/^[a-z]\d/i.test(part)) return part.toUpperCase();
      const lower = part.toLowerCase();
      if (BRAND_WORDS[lower]) return BRAND_WORDS[lower];
      if (part.length <= 3) return part.toUpperCase();
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(' ');
}

async function fetchText(url, timeoutMs = 15000, limitBytes = 2 * 1024 * 1024) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: 'text/html, application/javascript, text/csv, application/json, */*' },
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const text = await res.text();
  return text.slice(0, limitBytes);
}

async function resolveReleaseId() {
  try {
    const html = await fetchText(HOME_URL, 15000, 400000);
    const match = html.match(/src=["']([^"']*static\/js\/main\.[^"']+\.js[^"']*)["']/i);
    if (!match) return null;
    const scriptUrl = new URL(match[1], HOME_URL).toString();
    const js = await fetchText(scriptUrl, 20000, 1500000);
    const arr = js.match(/\bYt\s*=\s*\[([^\]]+)\]/);
    if (!arr) return null;
    const ids = [...arr[1].matchAll(/(\d{8})/g)].map((m) => m[1]);
    return ids.length ? ids[ids.length - 1] : null;
  } catch {
    return null;
  }
}

function parseCsv(text) {
  const lines = String(text || '')
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) return [];
  const header = lines[0].split(',').map((cell) => cell.trim());
  return lines.slice(1).map((line) => {
    const cells = line.split(',').map((cell) => cell.trim());
    const row = {};
    header.forEach((key, index) => {
      row[key] = cells[index] ?? '';
    });
    return row;
  });
}

function releaseLabel(id) {
  return `${id.slice(0, 4)}-${id.slice(4, 6)}-${id.slice(6, 8)}`;
}

async function fetchReleaseById(releaseId) {
  const base = `https://livebench.ai/data/${releaseId}`;
  const [tableText, categoriesText] = await Promise.all([
    fetchText(`${base}/table.csv`, 15000),
    fetchText(`${base}/categories.json`, 15000),
  ]);
  const rawCategories = JSON.parse(categoriesText);
  const weights = rawCategories?._overall_weights || {};
  const categories = Object.entries(rawCategories || {})
    .filter(([name, cols]) => !name.startsWith('_') && Array.isArray(cols))
    .map(([name, cols]) => ({
      key: name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, ''),
      name,
      columns: cols.map(String),
      weight: Number(weights[name] ?? 1) || 1,
    }));
  if (!categories.length) throw new Error('No leaderboard categories');

  const rows = parseCsv(tableText);
  const models = rows
    .map((row) => {
      const id = String(row.model || '').trim();
      if (!id) return null;
      const scores = {};
      const available = [];
      for (const cat of categories) {
        const values = cat.columns
          .map((column) => Number(row[column]))
          .filter((value) => Number.isFinite(value) && value > 0);
        if (!values.length) continue;
        const score = values.reduce((sum, value) => sum + value, 0) / values.length;
        scores[cat.key] = Math.round(score * 10) / 10;
        available.push({ score, weight: cat.weight });
      }
      if (!available.length) return null;
      const totalWeight = available.reduce((sum, item) => sum + item.weight, 0);
      const overall = available.reduce((sum, item) => sum + item.score * item.weight, 0) / totalWeight;
      return { id, name: formatModelName(id), overall: Math.round(overall * 100) / 100, scores };
    })
    .filter(Boolean)
    .sort((a, b) => b.overall - a.overall);

  if (!models.length) throw new Error(`No model scores in release ${releaseId}`);

  return {
    source: 'LiveBench',
    sourceUrl: 'https://livebench.ai/',
    releaseId,
    releaseLabel: releaseLabel(releaseId),
    categories: categories.map(({ key, name, weight }) => ({ key, name, weight })),
    totalModels: models.length,
    models: models.slice(0, TOP_MODELS).map((model, index) => ({ rank: index + 1, ...model })),
    updatedAt: new Date().toISOString(),
  };
}

async function loadLeaderboard() {
  const resolved = await resolveReleaseId();
  const candidates = [...new Set([resolved, ...FALLBACK_RELEASES].filter(Boolean))];
  let lastError = null;
  for (const releaseId of candidates) {
    try {
      return await fetchReleaseById(releaseId);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('Could not load LiveBench data');
}

async function readDiskCache() {
  try {
    const raw = JSON.parse(await fs.readFile(CACHE_FILE, 'utf8'));
    if (raw?.payload?.models?.length) return raw;
  } catch {
    // no cache
  }
  return null;
}

export async function getLeaderboard({ force = false } = {}) {
  const now = Date.now();
  if (!force && memo.payload && now - memo.at < CACHE_TTL_MS) {
    return memo.payload;
  }
  const disk = await readDiskCache();
  if (!force && disk && now - disk.at < CACHE_TTL_MS) {
    memo = disk;
    return disk.payload;
  }
  try {
    const payload = await loadLeaderboard();
    memo = { at: Date.now(), payload };
    await fs.mkdir(path.dirname(CACHE_FILE), { recursive: true });
    await fs.writeFile(CACHE_FILE, JSON.stringify(memo, null, 2), 'utf8').catch(() => {});
    return payload;
  } catch (err) {
    const fallback = memo.payload || disk?.payload;
    if (fallback) return { ...fallback, stale: true, error: err.message };
    throw err;
  }
}
