import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const CACHE_TTL_MS = 30 * 60 * 1000;
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

const LIVEBENCH_HOME = 'https://livebench.ai/';
const LIVEBENCH_FALLBACK_RELEASES = ['20261216', '20261106', '20261025', '20261014'];
const LIVEBENCH_TOP_MODELS = 15;

const LMARENA_URL =
  'https://datasets-server.huggingface.co/rows?dataset=lmarena-ai/leaderboard-dataset&config=text&split=latest&offset=0&length=100';
const LMARENA_PAGE = 'https://lmarena.ai/leaderboards';

const AA_URL = 'https://artificialanalysis.ai/';
const AA_PAGE = 'https://artificialanalysis.ai/leaderboards/models';

const SWE_URL = 'https://www.swebench.com/';

const OC_URL = 'https://rank.opencompass.org.cn/';

function cacheDir() {
  if (process.env.NEWS2FRAME_CACHE_DIR) return path.resolve(process.env.NEWS2FRAME_CACHE_DIR);
  return path.join(ROOT, 'data', 'cache');
}

function cacheFile() {
  return path.join(cacheDir(), 'leaderboards.json');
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
      if (!value || !value.length) continue;
      const buf = Buffer.from(value);
      if (total + buf.length >= limitBytes) {
        chunks.push(buf.subarray(0, limitBytes - total));
        total = limitBytes;
        try {
          await reader.cancel();
        } catch {
          // ignore cancellation failure
        }
        break;
      }
      chunks.push(buf);
      total += buf.length;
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
    limitBytes = 2 * 1024 * 1024,
    accept = 'text/html, application/json, text/plain, */*',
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

/* -------------------------------------------------------------------------- */
/* HTML helpers                                                               */
/* -------------------------------------------------------------------------- */

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  copy: '©',
  reg: '®',
  trade: '™',
};

export function decodeHtmlEntities(input) {
  return String(input ?? '').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') {
      const isHex = code[1] === 'x' || code[1] === 'X';
      const num = parseInt(isHex ? code.slice(2) : code.slice(1), isHex ? 16 : 10);
      if (Number.isFinite(num) && num > 0) {
        try {
          return String.fromCodePoint(num);
        } catch {
          return match;
        }
      }
      return match;
    }
    const key = code.toLowerCase();
    return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, key) ? NAMED_ENTITIES[key] : match;
  });
}

export function stripHtmlTags(html) {
  return decodeHtmlEntities(String(html ?? '').replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

/* -------------------------------------------------------------------------- */
/* LiveBench                                                                  */
/* -------------------------------------------------------------------------- */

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

export function formatLiveBenchModelName(id) {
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

function splitCsvLine(line) {
  const cells = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseLiveBenchCsv(text) {
  const lines = String(text || '')
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) return [];
  const header = splitCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const cells = splitCsvLine(line);
    const row = {};
    header.forEach((key, index) => {
      row[key] = cells[index] ?? '';
    });
    return row;
  });
}

function normalizeCategoryKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function parseLiveBenchCategories(input) {
  const raw = typeof input === 'string' ? JSON.parse(input) : input;
  const weights = raw?._overall_weights || {};
  return Object.entries(raw || {})
    .filter(([name, cols]) => !name.startsWith('_') && Array.isArray(cols))
    .map(([name, cols]) => ({
      key: normalizeCategoryKey(name),
      name,
      columns: cols.map(String),
      weight: Number(weights[name] ?? 1) || 1,
    }));
}

export function parseLiveBenchReleaseIds(js) {
  const arr = String(js || '').match(/\bYt\s*=\s*\[([^\]]+)\]/);
  if (!arr) return [];
  return [...new Set([...arr[1].matchAll(/(\d{8})/g)].map((m) => m[1]))];
}

export function releaseLabel(id) {
  const value = String(id || '');
  if (/^\d{8}$/.test(value)) return `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;
  return value;
}

export function computeLiveBenchData(tableCsv, categoriesInput, { limit = LIVEBENCH_TOP_MODELS } = {}) {
  const categories = Array.isArray(categoriesInput)
    ? categoriesInput
    : parseLiveBenchCategories(categoriesInput);
  if (!categories.length) throw new Error('No LiveBench categories');

  const rows = Array.isArray(tableCsv) ? tableCsv : parseLiveBenchCsv(tableCsv);
  const scored = rows
    .map((row) => {
      const id = String(row.model || row.model_name || '').trim();
      if (!id) return null;
      const scores = {};
      const available = [];
      for (const cat of categories) {
        const values = cat.columns
          .map((column) => Number(row[column]))
          .filter((value) => Number.isFinite(value) && value > 0);
        if (!values.length) continue;
        const score = values.reduce((sum, value) => sum + value, 0) / values.length;
        scores[cat.name] = Math.round(score * 10) / 10;
        available.push({ score, weight: cat.weight });
      }
      if (!available.length) return null;
      const totalWeight = available.reduce((sum, item) => sum + item.weight, 0) || 1;
      const overall = available.reduce((sum, item) => sum + item.score * item.weight, 0) / totalWeight;
      return {
        id,
        model: formatLiveBenchModelName(id),
        overall: Math.round(overall * 100) / 100,
        scores,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.overall - a.overall || a.model.localeCompare(b.model));

  if (!scored.length) throw new Error('No model scores in LiveBench table');

  const models = scored.slice(0, limit).map((model, index) => ({
    rank: index + 1,
    model: model.model,
    overall: model.overall,
    scores: model.scores,
  }));

  return {
    categories: categories.map((cat) => ({ name: cat.name })),
    models,
    allModels: scored,
  };
}

async function fetchLiveBenchRelease(releaseId) {
  const base = `https://livebench.ai/data/${releaseId}`;
  const [tableText, categoriesText] = await Promise.all([
    fetchText(`${base}/table.csv`, { timeoutMs: 15000, limitBytes: 2 * 1024 * 1024, accept: 'text/csv, */*' }),
    fetchText(`${base}/categories.json`, { timeoutMs: 15000, limitBytes: 512 * 1024, accept: 'application/json, */*' }),
  ]);
  const computed = computeLiveBenchData(tableText, categoriesText, { limit: LIVEBENCH_TOP_MODELS });
  return { ...computed, label: releaseLabel(releaseId) };
}

async function loadLiveBench() {
  const updatedAt = new Date().toISOString();
  let releaseIds = [];
  try {
    const html = await fetchText(LIVEBENCH_HOME, {
      timeoutMs: 15000,
      limitBytes: 400 * 1024,
      accept: 'text/html, application/xhtml+xml, */*',
    });
    const match = html.match(/src=["']([^"']*static\/js\/main\.[^"']+\.js[^"']*)["']/i);
    if (match) {
      const scriptUrl = new URL(match[1], LIVEBENCH_HOME).toString();
      const js = await fetchText(scriptUrl, {
        timeoutMs: 20000,
        limitBytes: 1_500_000,
        accept: 'application/javascript, text/javascript, */*',
      });
      releaseIds = parseLiveBenchReleaseIds(js);
    }
  } catch {
    // fall through to fallback release list
  }
  if (!releaseIds.length) releaseIds = [...LIVEBENCH_FALLBACK_RELEASES];

  const candidates = [...new Set(releaseIds.filter((id) => /^\d{8}$/.test(id)))]
    .sort((a, b) => b.localeCompare(a))
    .slice(0, 5);
  if (!candidates.length) throw new Error('Could not determine LiveBench releases');

  const results = await Promise.all(
    candidates.map(async (id) => {
      try {
        const computed = await fetchLiveBenchRelease(id);
        return { id, ...computed };
      } catch (err) {
        return { id, error: err?.message || 'fetch failed' };
      }
    }),
  );

  const successes = results.filter((item) => !item.error);
  if (!successes.length) {
    throw new Error(results[0]?.error || 'Could not load LiveBench data');
  }

  const latest = successes[0];
  const chronological = [...successes].sort((a, b) => a.id.localeCompare(b.id));
  const history = chronological.map((item) => {
    const top = item.allModels?.[0] || item.models?.[0] || {};
    return {
      label: releaseLabel(item.id),
      topModel: top.model || '',
      topScore: Number.isFinite(top.overall) ? top.overall : 0,
    };
  });

  const modelHistory = [];
  for (const model of latest.models || []) {
    const points = chronological
      .map((item) => {
        const found = (item.allModels || []).find((candidate) => candidate.model === model.model);
        return found ? { label: releaseLabel(item.id), score: found.overall } : null;
      })
      .filter(Boolean);
    if (points.length >= 2) modelHistory.push({ model: model.model, points });
  }

  return {
    releaseLabel: releaseLabel(latest.id),
    updatedAt,
    categories: latest.categories,
    models: latest.models,
    history,
    ...(modelHistory.length ? { modelHistory } : {}),
  };
}

/* -------------------------------------------------------------------------- */
/* LMArena (Hugging Face datasets-server)                                     */
/* -------------------------------------------------------------------------- */

export function mapLMArenaRows(payload) {
  const rawRows = Array.isArray(payload?.rows) ? payload.rows : Array.isArray(payload) ? payload : [];
  const rows = rawRows
    .map((entry) => (entry && typeof entry === 'object' && entry.row ? entry.row : entry))
    .filter((row) => row && typeof row === 'object');

  const overallRows = rows.filter((row) => String(row.category || '').toLowerCase() === 'overall');
  if (!overallRows.length) throw new Error('LMArena dataset has no overall rows');

  const mapped = overallRows
    .map((row) => {
      const model = String(row.model_name || '').trim();
      if (!model) return null;
      const rawRank = Number(row.rank);
      const rating = Number(row.rating);
      const item = {
        _rawRank: Number.isFinite(rawRank) ? rawRank : null,
        model,
        overall: Number.isFinite(rating) ? rating : 0,
        scores: {},
      };
      if (row.organization) item.org = String(row.organization);
      if (row.license) item.license = String(row.license);
      if (Number.isFinite(Number(row.vote_count))) item.votes = Number(row.vote_count);
      return item;
    })
    .filter(Boolean);

  if (!mapped.length) throw new Error('LMArena dataset has no models');

  mapped.sort((a, b) => {
    const ar = a._rawRank ?? Infinity;
    const br = b._rawRank ?? Infinity;
    if (ar !== br) return ar - br;
    return b.overall - a.overall;
  });

  const models = mapped.map((item, index) => {
    const { _rawRank, ...rest } = item;
    return { rank: _rawRank ?? index + 1, ...rest };
  });

  const latestDate = overallRows
    .map((row) => row.leaderboard_publish_date)
    .filter(Boolean)
    .map(String)
    .sort()
    .pop();

  return {
    releaseLabel: latestDate || '',
    categories: [{ name: 'Overall' }],
    models,
    history: [],
  };
}

async function loadLMArena() {
  const payload = await fetchJson(LMARENA_URL, { timeoutMs: 20000, limitBytes: 8 * 1024 * 1024 });
  if (payload?.error) throw new Error(`LMArena dataset error: ${payload.error}`);
  const parsed = mapLMArenaRows(payload);
  return { ...parsed, updatedAt: new Date().toISOString() };
}

/* -------------------------------------------------------------------------- */
/* Artificial Analysis                                                        */
/* -------------------------------------------------------------------------- */

function parseArtificialAnalysisCell(cellHtml) {
  const text = stripHtmlTags(cellHtml);
  const ranked = text.match(/(\d+)\s*\(\s*([\d.]+)\s*\)/);
  if (ranked) return { rank: Number(ranked[1]), score: Number(ranked[2]) };
  if (/^-?\d+(?:\.\d+)?$/.test(text)) return { rank: null, score: Number(text) };
  return null;
}

function parseArtificialAnalysisTable(tableHtml) {
  const theadMatch = tableHtml.match(/<thead\b[^>]*>([\s\S]*?)<\/thead>/i);
  if (!theadMatch) return null;
  const headers = [...theadMatch[1].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)]
    .map((m) => stripHtmlTags(m[1]))
    .filter((name) => name && !/^model$/i.test(name));
  if (!headers.length) return null;

  const tbodyMatch = tableHtml.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i);
  const bodyHtml = tbodyMatch ? tbodyMatch[1] : tableHtml.replace(theadMatch[0], '');
  const rows = [];
  for (const trMatch of bodyHtml.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const tr = trMatch[1];
    const thMatch = tr.match(/<th\b[^>]*>([\s\S]*?)<\/th>/i);
    const tdMatches = [...tr.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
    let model = '';
    let cells = [];
    if (thMatch) {
      model = stripHtmlTags(thMatch[1]);
      cells = tdMatches;
    } else if (tdMatches.length) {
      const allCells = [...tr.matchAll(/<(?:th|td)\b[^>]*>([\s\S]*?)<\/(?:th|td)>/gi)].map((m) => m[1]);
      if (!allCells.length) continue;
      model = stripHtmlTags(allCells[0]);
      cells = allCells.slice(1);
    } else {
      continue;
    }
    if (!model) continue;

    const scores = {};
    const ranks = {};
    let validCells = 0;
    cells.forEach((cell, index) => {
      const header = headers[index];
      if (!header) return;
      const parsed = parseArtificialAnalysisCell(cell);
      if (!parsed) return;
      scores[header] = parsed.score;
      if (parsed.rank != null) ranks[header] = parsed.rank;
      validCells++;
    });
    if (!validCells) continue;

    const values = Object.values(scores);
    const overall = values.reduce((sum, value) => sum + value, 0) / values.length;
    rows.push({
      model,
      overall: Math.round(overall * 100) / 100,
      scores,
      ranks,
    });
  }
  if (!rows.length) return null;
  return { headers, rows };
}

export function parseArtificialAnalysisHtml(html) {
  const tables = [...String(html || '').matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)];
  let best = null;
  for (const match of tables) {
    const tableHtml = match[0];
    const parsed = parseArtificialAnalysisTable(tableHtml);
    if (!parsed) continue;
    const captionMatch = tableHtml.match(/<caption\b[^>]*>([\s\S]*?)<\/caption>/i);
    const caption = captionMatch ? stripHtmlTags(captionMatch[1]) : '';
    let score = parsed.rows.length * parsed.headers.length;
    if (/capability\s+index/i.test(caption)) score += 100000;
    if (!best || score > best.score) {
      best = { ...parsed, score, caption };
    }
  }
  if (!best) throw new Error('Artificial Analysis summary table not found');

  const models = best.rows
    .slice()
    .sort((a, b) => b.overall - a.overall || a.model.localeCompare(b.model))
    .map((row, index) => ({
      rank: index + 1,
      model: row.model,
      overall: row.overall,
      scores: row.scores,
      ...(Object.keys(row.ranks).length ? { ranks: row.ranks } : {}),
    }));

  return {
    categories: best.headers.map((name) => ({ name })),
    models,
  };
}

async function loadArtificialAnalysis() {
  const html = await fetchText(AA_URL, {
    timeoutMs: 25000,
    limitBytes: 4 * 1024 * 1024,
    accept: 'text/html, application/xhtml+xml, */*',
  });
  const parsed = parseArtificialAnalysisHtml(html);
  return {
    releaseLabel: '',
    updatedAt: new Date().toISOString(),
    categories: parsed.categories,
    models: parsed.models,
    history: [],
  };
}

/* -------------------------------------------------------------------------- */
/* SWE-bench                                                                  */
/* -------------------------------------------------------------------------- */

function pickSweBenchBoard(boards) {
  const usable = boards.filter((board) => board && Array.isArray(board.results) && board.results.length);
  if (!usable.length) return null;
  const named = (pattern) =>
    usable.find((board) => pattern.test(String(board.name || '').trim()));
  return named(/^verified$/i) || named(/^original$/i) || usable[0];
}

export function parseSweBenchLeaderboard(data) {
  const boards = Array.isArray(data) ? data : Array.isArray(data?.boards) ? data.boards : [];
  if (!boards.length) throw new Error('SWE-bench leaderboard data has no boards');
  const board = pickSweBenchBoard(boards);
  if (!board) throw new Error('SWE-bench leaderboard data has no results');

  const entries = [];
  let latestDate = '';
  for (const entry of board.results) {
    if (!entry || typeof entry !== 'object') continue;
    const model = String(entry.model_display || entry.name || entry.folder || '').trim();
    if (!model) continue;
    if (entry.date && String(entry.date) > latestDate) latestDate = String(entry.date);

    let percent = null;
    let resolvedCount = null;
    let total = null;

    const details = entry.per_instance_details;
    if (details && typeof details === 'object' && !Array.isArray(details)) {
      const values = Object.values(details);
      if (values.length) {
        total = values.length;
        resolvedCount = values.reduce((count, value) => {
          return count + (value && value.resolved === true ? 1 : 0);
        }, 0);
        percent = (resolvedCount / total) * 100;
      }
    }

    if (percent == null) {
      const summary = Number(entry.resolved);
      if (Number.isFinite(summary)) {
        percent = summary;
        resolvedCount = summary;
        total = 100;
      }
    }
    if (percent == null) continue;

    const rounded = Math.round(percent * 100) / 100;
    const scores = { resolved: resolvedCount, total, percent: rounded };
    const cost = Number(entry.cost);
    if (Number.isFinite(cost)) scores.cost = cost;

    const result = { model, overall: rounded, scores };
    const org = entry.model_org || entry.agent_org;
    if (org) result.org = String(org);
    entries.push(result);
  }

  if (!entries.length) throw new Error(`SWE-bench board ${board.name} has no scored results`);
  entries.sort((a, b) => b.overall - a.overall || a.model.localeCompare(b.model));

  const models = entries.slice(0, 20).map((entry, index) => ({ rank: index + 1, ...entry }));
  return {
    boardName: String(board.name || ''),
    releaseLabel: latestDate,
    categories: [{ name: `SWE-bench ${board.name || ''}`.trim() }],
    models,
    history: [],
  };
}

export function parseSweBenchHtml(html) {
  const script = String(html || '').match(
    /<script\b[^>]*(?:\s|^)id=["']leaderboard-data["'][^>]*>([\s\S]*?)<\/script>/i,
  );
  if (!script) throw new Error('SWE-bench leaderboard-data script not found');
  let data;
  try {
    data = JSON.parse(script[1]);
  } catch {
    throw new Error('SWE-bench leaderboard-data is not valid JSON');
  }
  return parseSweBenchLeaderboard(data);
}

async function loadSweBench() {
  const html = await fetchText(SWE_URL, {
    timeoutMs: 30000,
    limitBytes: 8 * 1024 * 1024,
    accept: 'text/html, application/xhtml+xml, */*',
  });
  const parsed = parseSweBenchHtml(html);
  return { ...parsed, updatedAt: new Date().toISOString() };
}

/* -------------------------------------------------------------------------- */
/* OpenCompass (best effort)                                                  */
/* -------------------------------------------------------------------------- */

export function discoverOpenCompassEndpoints(text, base = OC_URL) {
  const raw = String(text || '');
  const baseUrl = new URL(base);
  const found = new Set();
  const add = (candidate) => {
    try {
      const abs = new URL(candidate, base);
      if (!/^https?:$/.test(abs.protocol)) return;
      if (abs.origin === baseUrl.origin && (abs.pathname === '/' || abs.pathname === '')) return;
      if (/\.(?:js|mjs|css|map|png|jpe?g|gif|svg|ico|woff2?|ttf|html?)(?:$|\?)/i.test(abs.pathname)) return;
      if (!/(api|leaderboard|data|json)/i.test(abs.pathname + abs.search)) return;
      found.add(abs.toString());
    } catch {
      // ignore invalid URL candidates
    }
  };

  for (const match of raw.matchAll(/https?:\/\/[^\s"'`<>)\\]{5,300}/g)) {
    const url = match[0].replace(/[),;]+$/g, '');
    if (/opencompass/i.test(url)) add(url);
  }
  for (const match of raw.matchAll(
    /["'`]((?:\/|\.\.?\/)?(?:api|rank\/api|data|leaderboard)[A-Za-z0-9_/.?-]*(?:\?[^"'`]*)?)["'`]/g,
  )) {
    add(match[1]);
  }
  return [...found].slice(0, 10);
}

const OC_MODEL_KEYS = ['model', 'model_name', 'modelName', 'name', 'model_name_en', 'modelNameEn', 'model_id', 'modelId'];
const OC_SCORE_KEYS = ['score', 'avg', 'average', 'overall', 'rating', 'value', 'score_avg', 'scoreAvg', 'mean', 'total_score'];

function firstStringField(object, keys) {
  for (const key of keys) {
    const value = object[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function firstNumberField(object, keys) {
  for (const key of keys) {
    const raw = object[key];
    if (raw === null || raw === undefined || raw === '') continue;
    const num = Number(raw);
    if (Number.isFinite(num)) return num;
  }
  return null;
}

function extractOpenCompassModel(item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  let name = firstStringField(item, OC_MODEL_KEYS);
  if (!name && item.model && typeof item.model === 'object') {
    name = firstStringField(item.model, ['name', 'model_name', 'id']);
  }
  if (!name) return null;

  let overall = firstNumberField(item, OC_SCORE_KEYS);
  const scores = {};
  const skip = /^(rank|key|id|index|order|votes?|vote_count|count|total|size|params|year|date|timestamp|num|number)$/i;
  for (const [key, value] of Object.entries(item)) {
    if (typeof value === 'number' && Number.isFinite(value)) {
      if (!skip.test(key) && !/price|cost|latency|time|tokens?|length/i.test(key)) scores[key] = value;
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [nestedKey, nestedValue] of Object.entries(value)) {
        if (typeof nestedValue === 'number' && Number.isFinite(nestedValue) && !skip.test(nestedKey)) {
          scores[`${key}.${nestedKey}`] = nestedValue;
        }
      }
    }
  }
  const scoreValues = Object.values(scores);
  if (overall == null) {
    if (!scoreValues.length) return null;
    overall = scoreValues.reduce((sum, value) => sum + value, 0) / scoreValues.length;
  }
  if (!scoreValues.length) scores.Overall = overall;

  const output = {
    model: name,
    overall: Math.round(overall * 100) / 100,
    scores,
  };
  const org = firstStringField(item, ['organization', 'org', 'company', 'vendor', 'institution', 'affiliation']);
  if (org) output.org = org;
  const license = firstStringField(item, ['license', 'licence']);
  if (license) output.license = license;
  return output;
}

export function parseOpenCompassPayload(payload) {
  const arrays = [];
  const visit = (node, depth) => {
    if (!node || typeof node !== 'object' || depth > 8) return;
    if (Array.isArray(node)) {
      if (node.some((item) => item && typeof item === 'object' && !Array.isArray(item))) arrays.push(node);
      for (const item of node.slice(0, 5)) visit(item, depth + 1);
      return;
    }
    for (const value of Object.values(node)) {
      if (value && typeof value === 'object') visit(value, depth + 1);
    }
  };
  visit(payload, 0);

  let best = null;
  for (const array of arrays) {
    const mapped = array.map(extractOpenCompassModel).filter(Boolean);
    if (!mapped.length) continue;
    if (!best || mapped.length > best.length) best = mapped;
  }
  if (!best) return null;

  best.sort((a, b) => b.overall - a.overall || a.model.localeCompare(b.model));
  const categoryNames = [];
  const seen = new Set();
  for (const model of best) {
    for (const key of Object.keys(model.scores)) {
      if (!seen.has(key)) {
        seen.add(key);
        categoryNames.push(key);
      }
    }
  }
  const categories = (categoryNames.length ? categoryNames.slice(0, 12) : ['Overall']).map((name) => ({ name }));
  const models = best.slice(0, 30).map((model, index) => ({ rank: index + 1, ...model }));
  return { categories, models, history: [] };
}

async function loadOpenCompass() {
  let html;
  try {
    html = await fetchText(OC_URL, {
      timeoutMs: 12000,
      limitBytes: 512 * 1024,
      accept: 'text/html, application/xhtml+xml, */*',
    });
  } catch (err) {
    throw new Error(`OpenCompass 暂时不可用: ${err?.message || '请求失败'}`);
  }

  const endpoints = new Set(discoverOpenCompassEndpoints(html, OC_URL));
  const scriptUrls = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)]
    .map((match) => {
      try {
        return new URL(match[1], OC_URL).toString();
      } catch {
        return null;
      }
    })
    .filter(Boolean)
    .filter((url) => {
      try {
        return new URL(url).origin === new URL(OC_URL).origin;
      } catch {
        return false;
      }
    })
    .slice(0, 3);

  await Promise.allSettled(
    scriptUrls.map(async (scriptUrl) => {
      const js = await fetchText(scriptUrl, {
        timeoutMs: 8000,
        limitBytes: 1_500_000,
        accept: 'application/javascript, text/javascript, */*',
      });
      for (const endpoint of discoverOpenCompassEndpoints(js, OC_URL)) endpoints.add(endpoint);
    }),
  );

  const candidates = [...endpoints].slice(0, 8);
  if (!candidates.length) throw new Error('OpenCompass 暂时不可用: 未发现可用数据接口');

  let lastError = null;
  for (const endpoint of candidates) {
    try {
      const text = await fetchText(endpoint, {
        timeoutMs: 8000,
        limitBytes: 4 * 1024 * 1024,
        accept: 'application/json, text/plain, */*',
      });
      let json;
      try {
        json = JSON.parse(text);
      } catch {
        continue;
      }
      const parsed = parseOpenCompassPayload(json);
      if (parsed?.models?.length) {
        return { releaseLabel: '', updatedAt: new Date().toISOString(), ...parsed };
      }
    } catch (err) {
      lastError = err;
    }
  }
  throw new Error(`OpenCompass 暂时不可用: ${lastError?.message || '未解析到排行榜数据'}`);
}

/* -------------------------------------------------------------------------- */
/* Cache + public API                                                         */
/* -------------------------------------------------------------------------- */

const SOURCE_DEFS = [
  { id: 'livebench', label: 'LiveBench', url: LIVEBENCH_HOME, load: loadLiveBench },
  { id: 'lmarena', label: 'LMArena', url: LMARENA_PAGE, load: loadLMArena },
  { id: 'artificialanalysis', label: 'Artificial Analysis', url: AA_PAGE, load: loadArtificialAnalysis },
  { id: 'swebench', label: 'SWE-bench', url: SWE_URL, load: loadSweBench },
  { id: 'opencompass', label: 'OpenCompass', url: OC_URL, load: loadOpenCompass },
];

function normalizeSourceKey(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function selectSourceDefs(source) {
  const raw = String(source || '').trim();
  if (!raw) return SOURCE_DEFS;
  const wanted = raw
    .split(',')
    .map(normalizeSourceKey)
    .filter(Boolean);
  if (!wanted.length) return SOURCE_DEFS;
  return SOURCE_DEFS.filter((def) => {
    const keys = [normalizeSourceKey(def.id), normalizeSourceKey(def.label)];
    return wanted.some((token) => keys.some((key) => key === token || key.includes(token)));
  });
}

let memory = null;

async function loadCacheDoc(file) {
  if (memory && memory.file === file) return memory.doc;
  const doc = { version: 1, sources: {} };
  try {
    const raw = JSON.parse(await fs.readFile(file, 'utf8'));
    if (raw && typeof raw === 'object' && raw.sources && typeof raw.sources === 'object') {
      for (const [id, entry] of Object.entries(raw.sources)) {
        if (entry && entry.data && typeof entry.data === 'object' && Array.isArray(entry.data.models)) {
          doc.sources[id] = { at: Number(entry.at) || 0, data: entry.data };
        }
      }
    }
  } catch {
    // no cache yet
  }
  memory = { file, doc };
  return doc;
}

async function saveCacheDoc(file, doc) {
  memory = { file, doc };
  try {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify(doc, null, 2), 'utf8');
  } catch {
    // cache writes are best effort
  }
}

function emptySource(def, error) {
  return {
    id: def.id,
    label: def.label,
    url: def.url,
    ok: false,
    error: error || 'Unknown error',
    releaseLabel: '',
    updatedAt: null,
    cached: false,
    categories: [],
    models: [],
    history: [],
  };
}

export async function getLeaderboards({ force = false, source = '' } = {}) {
  const defs = selectSourceDefs(source);
  if (!defs.length) return { sources: [] };

  const file = cacheFile();
  const doc = await loadCacheDoc(file);
  const now = Date.now();
  let changed = false;

  const sources = await Promise.all(
    defs.map(async (def) => {
      const entry = doc.sources[def.id];
      const fresh = !force && entry && entry.data && now - Number(entry.at || 0) < CACHE_TTL_MS;
      if (fresh) {
        return { ...entry.data, cached: true, error: null };
      }
      try {
        const partial = await def.load();
        const data = {
          id: def.id,
          label: def.label,
          url: def.url,
          ok: true,
          error: null,
          releaseLabel: typeof partial?.releaseLabel === 'string' ? partial.releaseLabel : '',
          updatedAt: partial?.updatedAt || new Date().toISOString(),
          cached: false,
          categories: Array.isArray(partial?.categories) ? partial.categories : [],
          models: Array.isArray(partial?.models) ? partial.models : [],
          history: Array.isArray(partial?.history) ? partial.history : [],
        };
        if (Array.isArray(partial?.modelHistory) && partial.modelHistory.length) {
          data.modelHistory = partial.modelHistory;
        }
        doc.sources[def.id] = { at: Date.now(), data };
        changed = true;
        return data;
      } catch (err) {
        const message = err?.message || 'Unknown error';
        if (entry && entry.data) {
          return { ...entry.data, cached: true, stale: true, error: message };
        }
        return emptySource(def, message);
      }
    }),
  );

  if (changed) await saveCacheDoc(file, doc);
  return { sources };
}
