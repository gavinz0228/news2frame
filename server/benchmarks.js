// Adds benchmark numbers to news items that point at a Hugging Face model:
// the publisher's own table from the model card, plus an exact-name match
// against independent leaderboards. Anything ambiguous is left out.
import { getLeaderboards } from './leaderboards.js';

const CARD_TTL_MS = 30 * 60 * 1000;
const CARD_LIMIT = 300_000;
const MAX_CARDS = 12;
const MAX_SCORES = 6;
const LEADERBOARD_IDS = ['livebench', 'lmarena'];

const BENCHMARK_NAME =
  /\b(MMLU|GPQA|SWE\b|SWE-?bench|HumanEval|MBPP|MATH\b|MATH-500|GSM8K|AIME|IFEval|BFCL|LiveBench|LiveCodeBench|ARC-AGI|HLE\b|Humanity'?s Last Exam|Terminal[- ]?Bench|MGSM|SimpleQA|BrowseComp|OSWorld|Tau2?-Bench|AA[- ]Index|FrontierCode|DeepSWE|MMMU|Physics-IQ)/i;

const NON_MODEL_PATHS = new Set(['blog', 'collections', 'spaces', 'datasets', 'papers', 'docs', 'posts', 'learn']);

export function hfRepoFromUrl(url) {
  const match = String(url || '').match(/^https?:\/\/huggingface\.co\/([\w.-]+)\/([\w.-]+)\/?(?:[?#].*)?$/i);
  if (!match || NON_MODEL_PATHS.has(match[1].toLowerCase())) return '';
  return `${match[1]}/${match[2]}`;
}

// Comparable form of a model name: no org, no size note, no packaging suffix.
export function modelKey(name) {
  let value = String(name || '')
    .split('/')
    .pop()
    .replace(/\([^)]*\)/g, '')
    .toLowerCase()
    .trim();
  const suffix = /[-_ ](gguf|mlx|bf16|fp8|nvfp4|awq|gptq|safetensors|instruct|it|base|chat|hf)$/;
  while (suffix.test(value)) value = value.replace(suffix, '');
  return value.replace(/[^a-z0-9.]/g, '');
}

function plainCell(cell) {
  return String(cell)
    .replace(/<[^>]+>/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/&nbsp;/g, ' ')
    .replace(/[*`_~]{2,}|[*`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTables(text) {
  const tables = [];
  for (const [table] of text.matchAll(/<table[\s\S]*?<\/table>/gi)) {
    const rows = [...table.matchAll(/<tr[\s\S]*?<\/tr>/gi)].map(([row]) =>
      [...row.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => plainCell(m[1]))
    );
    tables.push(rows);
  }
  let current = [];
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('|')) {
      if (!/^\|[\s:|-]+$/.test(trimmed)) {
        current.push(trimmed.replace(/^\||\|$/g, '').split('|').map(plainCell));
      }
    } else if (current.length) {
      tables.push(current);
      current = [];
    }
  }
  if (current.length) tables.push(current);
  return tables.filter((rows) => rows.length > 1);
}

function readScore(cell) {
  const match = String(cell || '').match(/^(\d{1,3}(?:\.\d+)?)\s*(%?)/);
  if (!match) return '';
  const value = Number(match[1]);
  return value > 0 && value <= 100 ? `${match[1]}${match[2]}` : '';
}

export function parseModelCardBenchmarks(markdown, repoId) {
  const target = modelKey(repoId);
  if (!target) return [];
  const found = new Map();
  const add = (name, cell) => {
    const score = readScore(cell);
    // Drop sample counts such as "(500)" but keep variants such as "(Hard)".
    const label = String(name).replace(/\s*\([^)]*\d[^)]*\)/g, '').slice(0, 40);
    if (score && BENCHMARK_NAME.test(label) && !found.has(label.toLowerCase())) {
      found.set(label.toLowerCase(), { name: label, score });
    }
  };

  for (const [header, ...rows] of extractTables(String(markdown || ''))) {
    let column = header.findIndex((cell, i) => i > 0 && modelKey(cell) === target);
    if (column < 0 && header.length === 2 && /^(score|result|accuracy)s?$/i.test(header[1])) column = 1;
    if (column > 0) {
      // Benchmarks down the side, models across the top.
      for (const row of rows) if (row.length === header.length) add(row[0], row[column]);
      continue;
    }
    // Models down the side, benchmarks across the top.
    const own = rows.find((row) => row.length === header.length && modelKey(row[0]) === target);
    if (own) header.forEach((name, i) => i > 0 && add(name, own[i]));
  }
  return [...found.values()].slice(0, MAX_SCORES);
}

export function matchLeaderboards(repoId, sources) {
  const target = modelKey(repoId);
  const matches = [];
  for (const source of sources || []) {
    const model = (source.models || []).find((entry) => modelKey(entry.model) === target);
    if (!model || !target) continue;
    const overall = Number(model.overall);
    matches.push(
      `${source.label || source.id} #${model.rank}${Number.isFinite(overall) ? ` (score ${Math.round(overall * 10) / 10})` : ''}`
    );
  }
  return matches;
}

const cardCache = new Map();

async function loadModelCard(repoId) {
  const hit = cardCache.get(repoId);
  if (hit && Date.now() - hit.at < CARD_TTL_MS) return hit.text;
  const res = await fetch(`https://huggingface.co/${repoId}/raw/main/README.md`, {
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = (await res.text()).slice(0, CARD_LIMIT);
  if (cardCache.size >= 100) cardCache.clear();
  cardCache.set(repoId, { at: Date.now(), text });
  return text;
}

async function loadIndependentBoards() {
  const results = await Promise.allSettled(LEADERBOARD_IDS.map((source) => getLeaderboards({ source })));
  return results.flatMap((result) => (result.status === 'fulfilled' ? result.value.sources : []));
}

export async function enrichWithBenchmarks(items, { loadCard = loadModelCard, loadBoards = loadIndependentBoards } = {}) {
  const targets = (items || []).filter((item) => hfRepoFromUrl(item.url)).slice(0, MAX_CARDS);
  if (!targets.length) return items;
  const boards = await loadBoards().catch(() => []);
  const extras = new Map();
  await Promise.all(
    targets.map(async (item) => {
      const repoId = hfRepoFromUrl(item.url);
      const card = await loadCard(repoId).catch(() => '');
      const reported = parseModelCardBenchmarks(card, repoId).map((b) => `${b.name} ${b.score}`);
      const independent = matchLeaderboards(repoId, boards);
      if (!reported.length && !independent.length) return;
      const details = [
        reported.length ? `Self-reported by the publisher (model card): ${reported.join(', ')}` : '',
        independent.length ? `Independent leaderboards: ${independent.join(', ')}` : '',
      ]
        .filter(Boolean)
        .join('. ');
      // The news card only needs a taste; the script gets the full list.
      const teaser = [
        reported.length ? `Self-reported: ${reported.slice(0, 3).join(', ')}` : '',
        independent.join(', '),
      ]
        .filter(Boolean)
        .join(' · ');
      extras.set(item.id, { details, teaser });
    })
  );
  return items.map((item) => {
    const extra = extras.get(item.id);
    if (!extra) return item;
    return {
      ...item,
      details: extra.details,
      summary: item.summary ? `${extra.teaser} · ${item.summary}` : extra.teaser,
      categories: [...new Set([...(item.categories || []), 'benchmark'])],
    };
  });
}
