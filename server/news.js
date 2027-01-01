import { createHash } from 'node:crypto';
import { enrichWithBenchmarks } from './benchmarks.js';

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

const CACHE_TTL_MS = 5 * 60 * 1000;
const RSS_MAX_AGE_MS = 72 * 60 * 60 * 1000;
const PER_SOURCE_LIMIT = 6;

const SOURCES = [
  {
    id: 'techcrunch',
    label: 'TechCrunch',
    short: 'TC',
    kind: 'rss',
    url: 'https://techcrunch.com/feed/',
    defaultCategory: 'business',
  },
  {
    id: 'hfblog',
    label: 'Hugging Face Blog',
    short: 'HF',
    kind: 'rss',
    url: 'https://huggingface.co/blog/feed.xml',
    defaultCategory: 'open',
    limit: 8,
    maxAgeMs: 7 * 24 * 60 * 60 * 1000,
  },
  {
    id: 'verge',
    label: 'The Verge',
    short: 'Verge',
    kind: 'atom',
    url: 'https://www.theverge.com/rss/index.xml',
    defaultCategory: 'hardware',
  },
  {
    id: 'decoder',
    label: 'The Decoder',
    short: 'Dec',
    kind: 'rss',
    url: 'https://the-decoder.com/feed/',
    defaultCategory: 'ai',
  },
  {
    id: 'arstechnica',
    label: 'Ars Technica',
    short: 'Ars',
    kind: 'rss',
    url: 'https://feeds.arstechnica.com/arstechnica/index',
    defaultCategory: 'science',
  },
  {
    id: 'marktechpost',
    label: 'MarkTechPost',
    short: 'MTP',
    kind: 'rss',
    url: 'https://www.marktechpost.com/feed/',
    defaultCategory: 'open',
  },
  {
    id: 'wired',
    label: 'WIRED',
    short: 'WIRED',
    kind: 'rss',
    url: 'https://www.wired.com/feed/rss',
    defaultCategory: 'software',
  },
  {
    id: 'simonwillison',
    label: 'Simon Willison',
    short: 'SW',
    kind: 'atom',
    url: 'https://simonwillison.net/atom/everything/',
    defaultCategory: 'ai',
    titlePattern:
      /\b(ai|llm|llms|models?|gpt|chatgpt|claude|gemini|openai|anthropic|ollama|llama|mistral|qwen|deepseek|inference|quantiz\w*|gguf|transformers?|embeddings?|prompts?|agents?|evals?|benchmarks?|tool use|mcp|vision|speech|whisper|rag|grok|kimi|glm|gemma|minimax|nemotron|open[- ]weights?|fine[- ]tun\w*|copilot|codex|vllm|safetensors?)\b/i,
  },
  {
    id: 'mittr',
    label: 'MIT Tech Review',
    short: 'MIT',
    kind: 'rss',
    url: 'https://www.technologyreview.com/feed/',
    defaultCategory: 'ai',
  },
  {
    id: 'theregister',
    label: 'The Register',
    short: 'Reg',
    kind: 'rss',
    url: 'https://www.theregister.com/headlines.atom',
    defaultCategory: 'software',
  },
  {
    id: 'llamacpp',
    label: 'llama.cpp Releases',
    short: 'LCPP',
    kind: 'atom',
    url: 'https://github.com/ggml-org/llama.cpp/releases.atom',
    defaultCategory: 'local',
    releasePrefix: 'llama.cpp ',
    preferDefault: true,
  },
  {
    id: 'hackernews',
    label: 'Hacker News',
    short: 'HN',
    kind: 'hn',
    url: 'https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=16',
    defaultCategory: 'software',
  },
  {
    id: 'vllm',
    label: 'vLLM Releases',
    short: 'vLLM',
    kind: 'atom',
    url: 'https://github.com/vllm-project/vllm/releases.atom',
    defaultCategory: 'local',
    releasePrefix: 'vLLM ',
    preferDefault: true,
  },
  {
    id: 'bbctech',
    label: 'BBC Technology',
    short: 'BBC',
    kind: 'rss',
    url: 'https://feeds.bbci.co.uk/news/technology/rss.xml',
    defaultCategory: 'business',
  },
  {
    id: 'ollamagh',
    label: 'Ollama Releases',
    short: 'OllR',
    kind: 'atom',
    url: 'https://github.com/ollama/ollama/releases.atom',
    defaultCategory: 'local',
    releasePrefix: 'Ollama ',
    preferDefault: true,
  },
  {
    id: 'hftrend',
    label: 'Hugging Face Trending',
    short: 'HFT',
    kind: 'hftrend',
    url: 'https://huggingface.co/api/models?sort=trendingScore&direction=-1&limit=10&pipeline_tag=text-generation',
    defaultCategory: 'open',
    limit: 8,
    preferDefault: true,
  },
  {
    id: '9to5mac',
    label: '9to5Mac',
    short: '9to5',
    kind: 'rss',
    url: 'https://9to5mac.com/feed/',
    defaultCategory: 'hardware',
  },
  {
    id: 'tomshardware',
    label: "Tom's Hardware",
    short: "Tom's",
    kind: 'rss',
    url: 'https://www.tomshardware.com/feeds/all',
    defaultCategory: 'hardware',
  },
];

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ldquo: '“',
  rdquo: '”',
  lsquo: '‘',
  rsquo: '’',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  middot: '·',
  bull: '•',
  laquo: '«',
  raquo: '»',
  copy: '©',
  reg: '®',
  trade: '™',
};

function decodeEntities(input) {
  return String(input)
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      try {
        return String.fromCodePoint(parseInt(hex, 16));
      } catch {
        return '';
      }
    })
    .replace(/&#(\d+);/g, (_, num) => {
      try {
        return String.fromCodePoint(parseInt(num, 10));
      } catch {
        return '';
      }
    })
    .replace(/&([a-z]+);/gi, (match, name) => NAMED_ENTITIES[name.toLowerCase()] ?? match);
}

function stripCdata(input) {
  return String(input).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
}

function cleanText(raw) {
  let text = stripCdata(raw);
  text = text.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ');
  text = decodeEntities(text);
  text = text.replace(/<[^>]+>/g, ' ');
  text = decodeEntities(text);
  return text
    .replace(/[\u200b-\u200f\ufeff]/g, '')
    .replace(/\[\s*(?:…|\.\.\.)\s*\]\s*$/g, '…')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(text, max) {
  const value = String(text || '').trim();
  if (value.length <= max) return value;
  return `${value.slice(0, max).trim()}…`;
}

function normalizeTitle(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]/gu, '');
}

function makeId(sourceId, title) {
  return createHash('sha1').update(`${sourceId}|${normalizeTitle(title)}`).digest('hex').slice(0, 10);
}

async function fetchText(url, timeoutMs = 12000) {
  const res = await fetch(url, {
    headers: {
      'User-Agent': UA,
      Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, application/json, */*',
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

function feedField(block, tag) {
  const match = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return match ? match[1].trim() : '';
}

function atomLink(block) {
  const tags = [...block.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]);
  let fallback = '';
  for (const tag of tags) {
    const href = tag.match(/href\s*=\s*["']([^"']+)["']/i)?.[1] || '';
    if (!href) continue;
    const rel = tag.match(/rel\s*=\s*["']([^"']+)["']/i)?.[1] || 'alternate';
    if (rel === 'alternate') return decodeEntities(href).trim();
    if (!fallback) fallback = href;
  }
  return decodeEntities(fallback).trim();
}

function parseFeed(xml, source) {
  const rssBlocks = [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)].map((m) => m[0]);
  if (rssBlocks.length) {
    return rssBlocks.map((block) => {
      const rawDate = cleanText(feedField(block, 'pubDate'));
      const published = rawDate ? new Date(rawDate) : null;
      return {
        title: cleanText(feedField(block, 'title')),
        url: cleanText(feedField(block, 'link')) || stripCdata(feedField(block, 'link')).trim(),
        summary: cleanText(feedField(block, 'description')),
        publishedAt: published && !Number.isNaN(published.getTime()) ? published.toISOString() : null,
      };
    });
  }

  const atomBlocks = [...xml.matchAll(/<entry[\s>][\s\S]*?<\/entry>/gi)].map((m) => m[0]);
  return atomBlocks.map((block) => {
    const rawDate = cleanText(feedField(block, 'published') || feedField(block, 'updated'));
    const published = rawDate ? new Date(rawDate) : null;
    const rawSummary = feedField(block, 'summary') || feedField(block, 'content');
    const rawTitle =
      feedField(block, 'title') || block.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '';
    return {
      title: cleanText(rawTitle),
      url: atomLink(block) || cleanText(feedField(block, 'id')),
      summary: cleanText(rawSummary),
      publishedAt: published && !Number.isNaN(published.getTime()) ? published.toISOString() : null,
    };
  });
}

const SKIP_TITLE_PATTERNS = [
  /\b(deals?|promo code|coupon|discount|on[- ]sale|black friday|cyber monday|gift guide|gift ideas|holiday gifts?|holiday season|save up to|save on|still grab)\b/i,
  /^(the\s+)?best\b/i,
  /\breview\b/i,
  /\bhands[- ]on\b/i,
  /^here'?s how\b/i,
  /\bhow to\b/i,
  /\bspotlight\b/i,
  /\bwhat (?:do|does|is|are)\b.*\bmean\b/i,
];

function shouldSkipTitle(title) {
  return SKIP_TITLE_PATTERNS.some((pattern) => pattern.test(title));
}

const CATEGORY_RULES = [
  {
    key: 'local',
    re: /\b(ollama|llama\.cpp|llama cpp|llamafile|lmstudio|lm studio|vllm|sglang|koboldcpp|text-generation-webui|oobabooga|gpt4all|gguf|ggml|mlx|quantiz\w*|self[- ]host\w*|on[- ]device|offline (?:ai|llms?|models?)|local(?:ly)? (?:run|running|deploy\w*|host\w*|serv(?:e|ing)|inference|llms?|models?|ai)|running (?:llms?|models?|ai) locally|local (?:llms?|ai|models?)|local ai|edge ai|homelab|consumer gpu|apple silicon|private (?:ai|llm))\b/i,
  },
  {
    key: 'benchmark',
    re: /\b(benchmark\w*|leaderboard\w*|lmarena|chatbot arena|arena ranking|livebench|swe[- ]?bench|mmlu(?:[- ]pro)?|gpqa|humaneval|aider(?:\s+benchmark)?|opencompass|artificial analysis|elo rating|evals?|(?:ai|model|llm|agent)\s+evaluat\w*|benchmark scores?|tops? (?:the )?(?:leaderboard|ranking|chart|benchmark)|ranks? (?:first|top|#1|number one)|ranked (?:first|top)|beats? (?:gpt|claude|gemini|llama|qwen|deepseek|open[- ]source)|outperform\w*|state[- ]of[- ]the[- ]art|sota)\b/i,
  },
  {
    key: 'open',
    re: /\b(open[- ]source\w*|open[- ]weight\w*|open weights|open models?|hugging ?face|huggingface|apache[- ]2\.0|mit licen[cs]e|new (?:llm|model|ai model)|model release\w*|releases? (?:a |an |new )?(?:llm|model|ai|weights)|weights? (?:released|available|drop)|fine[- ]tun\w*|distill\w*|lora|qwen\w*|deepseek\w*|llama[- ]?\d*|mistral\w*|gemma\w*|gpt-oss\w*|glm[- ]?\d|kimi[- ]?k|minimax[- ]?m|olmo\w*|phi-\d|mixtral\w*|nemotron\w*|granite\w*|internlm\w*|ernie\w*|llava|pixtral|devstral|safetensors?)\b/i,
  },
  {
    key: 'ai',
    re: /\b(ai|a\.i\.|artificial intelligence|openai|anthropic|claude|chatgpt|gpt[-\w]*|gemini|deepmind|llm|llms|large language|machine learning|neural|neural network|mistral|llama|xai|qwen|deepseek|copilot|chatbot|agentic|ai agents?|ai models?|foundation model|multimodal|reasoning model|tensor)\b/i,
  },
  {
    key: 'science',
    re: /\b(space|spacex|nasa|rocket|satellite|orbit|moon|mars|starship|astronom\w*|telescope|quantum|physics|chemist\w*|biotech|gene|genes|dna|fossil|dinosaur|climate|fusion|researchers?|scientists?|study|studies|nuclear|reactor|methane|longevity|biology|medicine|vaccine|crispr|cosmolog\w*|spacecraft|worm)\b/i,
  },
  {
    key: 'hardware',
    re: /\b(chips?|chipmaker|semiconductor\w*|processors?|cpu|cpus|gpu|gpus|nvidia|amd|intel|qualcomm|tsmc|apple|iphone|ipad|macbook|mac|pixel|galaxy|samsung|smartphone\w*|laptop\w*|desktop\w*|gaming pc|pc|monitor\w*|display|oled|memory|ram|ssd|storage|battery|charging|headset|smartwatch|wearable\w*|robot\w*|drone\w*|raspberry pi|television|tv|hardware|devices?|gadgets?|cameras?|router|modem|tesla|terafab|chip fab|fab)\b/i,
  },
  {
    key: 'business',
    re: /\b(funding|fundraise\w*|raises?|raised|acquire\w*|acquisition\w*|merger\w*|ipo|valuation|startup\w*|revenue|profit\w*|layoffs?|billion|million|deals?|invest\w*|stake|stocks?|shares|ceo|executives?|antitrust|lawsuit\w*|sue\w*|sues|regulat\w*|tariffs?|bans?|court|policy|pricing|market\w*|economy|economic|sales|hearing|fined?|fines|legal|judge|laws?)\b/i,
  },
  {
    key: 'software',
    re: /\b(software|windows|macos|ios|android|linux|chrome|chromeos|firefox|browser\w*|apps?|updates?|security|cyber\w*|vulnerab\w*|hack\w*|breach\w*|ransomware|malware|privacy|encryption|cloud|api|developer\w*|coding|programming|open[- ]source|bugs?|platform\w*|social media|tiktok|meta|google|microsoft|youtube|instagram|whatsapp|x|chat|saas|voice control)\b/i,
  },
];

// A percentage score on a named test, e.g. "64.9% on Physics-IQ".
const SCORE_ON_TEST_RE =
  /\b\d+(?:\.\d+)?%\s+on\s+(?:the\s+)?(?:[\w+.-]*(?:bench\w*|-IQ|-AGI|MMLU[\w-]*|GPQA[\w-]*|HumanEval\+?|GSM8K|AIME))(?![\w-])/i;

function classifyCategories(text) {
  const keys = [];
  for (const rule of CATEGORY_RULES) {
    if (rule.re.test(text)) keys.push(rule.key);
  }
  return keys;
}

function formatCountShort(value) {
  const n = Number(value) || 0;
  if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(Math.round(n));
}

function isFresh(iso, maxAgeMs = RSS_MAX_AGE_MS) {
  if (!iso) return true;
  const time = new Date(iso).getTime();
  if (!Number.isFinite(time)) return true;
  const age = Date.now() - time;
  return age <= maxAgeMs && age >= -24 * 60 * 60 * 1000;
}

function buildItem({ source, title, summary, url, publishedAt, hotValue }) {
  const cleanTitle = cleanText(title);
  if (!cleanTitle || !url) return null;
  const cleanSummary = truncate(cleanText(summary), 160);
  const matched = classifyCategories(`${cleanTitle} ${cleanSummary}`);
  // Scores are often mentioned past the visible part of the summary.
  const fullText = `${cleanTitle} ${cleanText(summary).slice(0, 4000)}`;
  const benchmarkRule = CATEGORY_RULES.find((rule) => rule.key === 'benchmark');
  if (!matched.includes('benchmark') && (benchmarkRule.re.test(fullText) || SCORE_ON_TEST_RE.test(fullText))) {
    matched.push('benchmark');
  }
  const categories = [
    ...new Set([...(source.preferDefault ? [source.defaultCategory] : []), ...matched, source.defaultCategory].filter(Boolean)),
  ];
  const category = categories[0] || source.defaultCategory;
  return {
    id: makeId(source.id, cleanTitle),
    title: cleanTitle,
    summary: cleanSummary,
    url,
    sourceId: source.id,
    sourceLabel: source.label,
    sourceShort: source.short,
    category,
    categories,
    kind: source.kind,
    publishedAt: publishedAt || null,
    hotValue: Number.isFinite(Number(hotValue)) && Number(hotValue) > 0 ? Number(hotValue) : 0,
  };
}

async function fetchSyndication(source) {
  const xml = await fetchText(source.url);
  const entries = parseFeed(xml, source);
  const items = [];
  const limit = source.limit || PER_SOURCE_LIMIT;
  for (const entry of entries) {
    if (!entry.title || !entry.url) continue;
    if (shouldSkipTitle(entry.title)) continue;
    if (source.titlePattern && !source.titlePattern.test(entry.title)) continue;
    if (source.requirePattern && !source.requirePattern.test(`${entry.title} ${entry.summary || ''}`)) continue;
    if (!isFresh(entry.publishedAt, source.maxAgeMs || RSS_MAX_AGE_MS)) continue;
    const displayTitle = source.releasePrefix ? `${source.releasePrefix}${entry.title}` : entry.title;
    const item = buildItem({
      source,
      title: displayTitle,
      summary: entry.summary,
      url: entry.url,
      publishedAt: entry.publishedAt,
    });
    if (item) items.push(item);
    if (items.length >= limit) break;
  }
  if (!items.length) throw new Error(`${source.label} no fresh tech items`);
  return items;
}

async function fetchHackerNews(source) {
  const text = await fetchText(source.url, 10000);
  const data = JSON.parse(text);
  const hits = Array.isArray(data?.hits) ? data.hits : [];
  const items = [];
  for (const hit of hits) {
    const title = cleanText(hit?.title || '');
    if (!title) continue;
    const createdTime = hit.created_at ? new Date(hit.created_at).getTime() : Date.now();
    if (!isFresh(new Date(createdTime).toISOString())) continue;
    const rawUrl = String(hit.url || '').trim();
    const url = /^https?:\/\//i.test(rawUrl)
      ? rawUrl
      : `https://news.ycombinator.com/item?id=${hit.objectID}`;
    const item = buildItem({
      source,
      title,
      summary: '',
      url,
      publishedAt: new Date(createdTime).toISOString(),
      hotValue: Number(hit.points || 0),
    });
    if (item) items.push(item);
    if (items.length >= PER_SOURCE_LIMIT) break;
  }
  if (!items.length) throw new Error('Hacker News no fresh items');
  return items;
}

async function fetchHuggingFaceTrending(source) {
  const text = await fetchText(source.url, 10000);
  const data = JSON.parse(text);
  const rows = Array.isArray(data) ? data : Array.isArray(data?.models) ? data.models : [];
  const items = [];
  const limit = source.limit || PER_SOURCE_LIMIT;
  for (const model of rows) {
    const id = cleanText(model?.id || '');
    if (!id) continue;
    const likes = Number(model?.likes || 0);
    const downloads = Number(model?.downloads || 0);
    const tags = Array.isArray(model?.tags) ? model.tags.map(String) : [];
    const license = tags.find((tag) => tag.startsWith('license:'))?.split(':')[1] || '';
    const format = tags.includes('gguf')
      ? 'GGUF'
      : tags.includes('safetensors')
        ? 'Safetensors'
        : tags.includes('mlx')
          ? 'MLX'
          : '';
    const base =
      tags
        .find((tag) => tag.startsWith('base_model:') && !tag.startsWith('base_model:quantized:'))
        ?.replace(/^base_model:(finetune:)?/, '') || '';
    const bits = [
      'Trending open model on Hugging Face',
      `${formatCountShort(likes)} likes`,
      `${formatCountShort(downloads)} downloads`,
      license ? `license ${license}` : '',
      format ? `format ${format}` : '',
      base ? `based on ${base}` : '',
    ].filter(Boolean);
    const publishedAt = model?.createdAt ? new Date(model.createdAt).toISOString() : null;
    const item = buildItem({
      source,
      title: `${id} is trending on Hugging Face`,
      summary: bits.join(' · '),
      url: `https://huggingface.co/${id}`,
      publishedAt,
    });
    if (item) items.push(item);
    if (items.length >= limit) break;
  }
  if (!items.length) throw new Error('Hugging Face trending is empty');
  return items;
}

const FETCHERS = {
  techcrunch: fetchSyndication,
  hfblog: fetchSyndication,
  verge: fetchSyndication,
  decoder: fetchSyndication,
  arstechnica: fetchSyndication,
  marktechpost: fetchSyndication,
  wired: fetchSyndication,
  simonwillison: fetchSyndication,
  mittr: fetchSyndication,
  theregister: fetchSyndication,
  llamacpp: fetchSyndication,
  hackernews: fetchHackerNews,
  vllm: fetchSyndication,
  bbctech: fetchSyndication,
  ollamagh: fetchSyndication,
  hftrend: fetchHuggingFaceTrending,
  '9to5mac': fetchSyndication,
  tomshardware: fetchSyndication,
};
function dateInfo() {
  const now = new Date();
  const baseOptions = {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    weekday: 'short',
  };
  const labelZh = new Intl.DateTimeFormat('zh-CN', { ...baseOptions, month: 'long' })
    .format(now)
    .replace(/\s+/g, '');
  const labelEn = new Intl.DateTimeFormat('en-US', baseOptions).format(now);
  const iso = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  return { labelZh, labelEn, iso };
}

let cache = { at: 0, payload: null };

async function loadNews() {
  const results = await Promise.allSettled(
    SOURCES.map(async (source) => ({ source, items: await FETCHERS[source.id](source) })),
  );

  const perSource = new Map();
  const failed = [];
  results.forEach((result, index) => {
    const source = SOURCES[index];
    if (result.status === 'fulfilled') {
      perSource.set(source.id, result.value.items);
    } else {
      failed.push({ sourceId: source.id, label: source.label, error: result.reason?.message || 'fetch failed' });
      perSource.set(source.id, []);
    }
  });

  const seen = new Set();
  const deduped = new Map();
  for (const source of SOURCES) {
    const items = [];
    for (const item of perSource.get(source.id) || []) {
      const key = normalizeTitle(item.title);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      items.push(item);
    }
    deduped.set(source.id, items);
  }

  // Round-robin across sources so the default "All" list mixes outlets.
  const ordered = [];
  let added = true;
  for (let round = 0; added; round += 1) {
    added = false;
    for (const source of SOURCES) {
      const item = deduped.get(source.id)?.[round];
      if (item) {
        ordered.push(item);
        added = true;
      }
    }
  }

  const { labelZh, labelEn, iso } = dateInfo();
  return {
    dateLabel: labelZh,
    dateLabelEn: labelEn,
    dateISO: iso,
    updatedAt: new Date().toISOString(),
    items: withScores(await enrichWithBenchmarks(ordered)),
    sources: SOURCES.map(({ id, label, short }) => ({
      id,
      label,
      short,
      count: deduped.get(id)?.length || 0,
    })),
    failed,
  };
}

const SOURCE_WEIGHTS = {
  hftrend: 15,
  hfblog: 14,
  ollamagh: 14,
  llamacpp: 14,
  vllm: 14,
  decoder: 11,
  marktechpost: 10,
  simonwillison: 12,
  techcrunch: 11,
  verge: 10,
  arstechnica: 10,
  wired: 10,
  mittr: 10,
  theregister: 9,
  bbctech: 9,
  '9to5mac': 8,
  tomshardware: 8,
  hackernews: 9,
};

const FOCUS_KEYWORDS = {
  openSource: /\b(open[- ]?source|open[- ]weight|open[- ]weights|weights? released|apache 2|mit license|llama|qwen|deepseek|mistral|gemma|phi-|falcon|mixtral|olmo|smollm|hunyuan|kimi|glm)\b|开源|开放权重|权重/i,
  local: /\b(local(?:ly)?|on[- ]device|offline|gguf|llama\.cpp|ollama|vllm|llama\.cpp|lm studio|lmstudio|quantiz\w*|q4_k_m|q8_0|edge ai|consumer gpu|mac(?:book)?|nvidia|rtx|apple silicon|m[1-4] (?:chip|max|ultra)|vram|self[- ]host\w*)\b|本地部署|本地运行|量化|离线/i,
  benchmark: /\b(benchmark\w*|leaderboard\w*|eval\w*|score\w*|mmlu|gpqa|humaneval|swe[- ]?bench|livebench|lmarena|arena|elo|state[- ]of[- ]the[- ]art|sota|beats?|outperform\w*|ranks?\b|tops?\b)\b|跑分|榜单|评测|基准|得分/i,
};

const ACTION_RE = /\b(releas\w*|launch\w*|introduc\w*|unveil\w*|announc\w*|open[- ]?source\w*|publish\w*|update\w*|upgrad\w*|ship\w*|deploy\w*|benchmark\w*|beat\w*|outperform\w*|rank\w*|top(s|ped)?\b|raise\w*|partner\w*|acqui\w*|cut\w*|price\w*|availab\w*)\b|发布|推出|开源|上线|更新|升级|超越|登顶|第一|融资|收购/i;

function clampScore(n) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function scoreNewsItem(item, now = Date.now()) {
  if (!item || typeof item !== 'object') return { score: 0, reasons: [] };
  const reasons = [];
  let score = 0;
  const text = `${item.title || ''} ${item.summary || ''}`;

  // Freshness (max 30)
  let freshness = 12;
  if (item.publishedAt) {
    const t = new Date(item.publishedAt).getTime();
    if (Number.isFinite(t)) {
      const ageH = Math.max(0, (now - t) / 3600000);
      if (ageH <= 6) freshness = 30;
      else if (ageH <= 18) freshness = 24;
      else if (ageH <= 36) freshness = 17;
      else if (ageH <= 72) freshness = 10;
      else if (ageH <= 24 * 7) freshness = 5;
      else freshness = 2;
    }
  }
  score += freshness;
  if (freshness >= 24) reasons.push('fresh');
  else if (freshness <= 5) reasons.push('older');

  // Source reliability/technical density (max 15)
  const sourceWeight = SOURCE_WEIGHTS[item.sourceId] ?? 8;
  score += sourceWeight;
  if (sourceWeight >= 14) reasons.push('official/technical');

  // Community heat (max 15)
  const points = Number(item.hotValue) || 0;
  const hotScore = points > 0 ? Math.min(15, Math.log10(points + 1) * 7.5) : 0;
  score += hotScore;
  if (hotScore >= 8) reasons.push('hot');

  // Topic relevance: open models / local AI / benchmarks (max 30)
  const categories = Array.isArray(item.categories) ? item.categories : [];
  let topic = 0;
  if (categories.includes('open') || FOCUS_KEYWORDS.openSource.test(text)) {
    topic += 14;
    reasons.push('open-models');
  }
  if (categories.includes('local') || FOCUS_KEYWORDS.local.test(text)) {
    topic += 14;
    reasons.push('local-ai');
  }
  if (categories.includes('benchmark') || FOCUS_KEYWORDS.benchmark.test(text)) {
    topic += 10;
    reasons.push('benchmarks');
  }
  if (categories.includes('ai')) topic += 6;
  if (categories.includes('hardware')) topic += 3;
  if (categories.includes('software')) topic += 2;
  score += Math.min(30, topic);

  // Short-video suitability (max 20, with penalties)
  let suitability = 0;
  const title = String(item.title || '').trim();
  const summary = String(item.summary || '').trim();
  if (title.length >= 24 && title.length <= 130) suitability += 6;
  else if (title.length > 160) suitability -= 5;
  if (summary.length >= 40) suitability += 6;
  else if (summary.length >= 15) suitability += 3;
  if (ACTION_RE.test(text)) {
    suitability += 6;
    reasons.push('event/news');
  }
  if (/[!！]{1,}|\b(you won'?t believe|insane|shocking|game[- ]changer|mind[- ]blowing|杀疯了|封神|炸裂|重磅)\b/i.test(title)) {
    suitability -= 10;
    reasons.push('hype-penalty');
  }
  if (/\b(deal|coupon|discount|sale|best .* deals?|review|hands[- ]on|how to watch|streaming guide|gift guide)\b/i.test(title)) {
    suitability -= 15;
    reasons.push('less newsy');
  }
  score += suitability;

  return { score: clampScore(score), reasons: [...new Set(reasons)] };
}

function withScores(items, now = Date.now()) {
  return (items || []).map((item) => {
    const scored = scoreNewsItem(item, now);
    return { ...item, score: scored.score, scoreReasons: scored.reasons };
  });
}

export function filterNewsByTopicRules(items, { categories = [], keywords = '', minScore = 0 } = {}) {
  const wantedCats = Array.isArray(categories)
    ? categories.map((c) => String(c || '').trim().toLowerCase()).filter(Boolean)
    : [];
  const keywordList = String(keywords || '')
    .split(/[,，;；\n]+/)
    .map((word) => word.trim().toLowerCase())
    .filter(Boolean);
  return (items || []).filter((item) => {
    if (Number(item.score ?? 0) < Number(minScore ?? 0)) return false;
    const cats = Array.isArray(item.categories) ? item.categories : [];
    if (wantedCats.length && !wantedCats.some((cat) => cats.includes(cat))) return false;
    if (keywordList.length) {
      const hay = `${item.title || ''} ${item.summary || ''}`.toLowerCase();
      if (!keywordList.some((word) => hay.includes(word))) return false;
    }
    return true;
  });
}

export function rankNews(items, rules = {}, limit = 0) {
  const filtered = filterNewsByTopicRules(items, rules);
  filtered.sort((a, b) => {
    const diff = Number(b.score || 0) - Number(a.score || 0);
    if (diff !== 0) return diff;
    const ta = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const tb = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    if (tb !== ta) return tb - ta;
    return Number(b.hotValue || 0) - Number(a.hotValue || 0);
  });
  return limit > 0 ? filtered.slice(0, limit) : filtered;
}

export async function autoPickNews({ rules = {}, count = 3, force = false } = {}) {
  const payload = await getNews({ force });
  const picked = rankNews(payload.items || [], rules, Math.max(1, Math.min(10, Number(count) || 3)));
  return { picked, payload };
}

// Concurrent callers share one fetch instead of each hitting every source.
let inflight = null;

export async function getNews({ force = false } = {}) {
  if (!force && cache.payload && Date.now() - cache.at < CACHE_TTL_MS) {
    return cache.payload;
  }
  inflight ||= refreshNews().finally(() => {
    inflight = null;
  });
  return inflight;
}

async function refreshNews() {
  const now = Date.now();
  try {
    const payload = await loadNews();
    if (!payload.items.length) throw new Error('All news sources returned no items');
    payload.items = withScores(payload.items);
    cache = { at: now, payload };
    return payload;
  } catch (err) {
    if (cache.payload) {
      return { ...cache.payload, items: withScores(cache.payload.items || []), stale: true, error: err.message };
    }
    throw err;
  }
}
