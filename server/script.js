import { chat, webSearch } from './llm.js';

export const PLATFORMS = {
  xiaohongshu: {
    label: '小红书',
    labels: { zh: '小红书', en: 'Xiaohongshu' },
    guidance: {
      zh: '小红书风格：客观、结构清晰的解读笔记，信息密度高、实用；标题给出明确事实或信息点，不写夸张标题党；口播像向朋友转述一条重要消息，平实、克制；结尾提出一个真实问题引导讨论。',
      en: 'Xiaohongshu style: an objective, well-structured explainer note with high information density and practical value; a factual, specific title without clickbait; a calm, measured spoken delivery as if briefing a friend on an important story; end with a genuine question for discussion.',
    },
  },
  douyin: {
    label: '抖音',
    labels: { zh: '抖音', en: 'Douyin' },
    guidance: {
      zh: '抖音风格：节奏紧凑、直奔主题；开场 3 秒用核心事实或关键问题切入，不用夸张感叹；短句、平实口语、像新闻播报一样利落；结尾用事实收束并提一个问题。',
      en: 'Douyin style: tight pacing and straight to the point; open within 3 seconds with the core fact or a key question, not hype; short, plain spoken sentences delivered like a news briefing; close with a factual summary and one question.',
    },
  },
  youtube: {
    label: 'YouTube Shorts',
    labels: { zh: 'YouTube Shorts', en: 'YouTube Shorts' },
    guidance: {
      zh: 'YouTube Shorts 风格：直接给出核心事实与影响，信息密度高、节奏紧凑；平实口语，不使用营销词和平台黑话；结尾用一句事实总结，可简短提示订阅。',
      en: 'YouTube Shorts style: state the core fact and its impact directly with high information density and tight pacing; plain conversational delivery without marketing language or platform slang; end with a factual summary and, optionally, a brief subscribe prompt.',
    },
  },
};

export const TARGET_DURATIONS = [30, 45, 60];

export const SCRIPT_LIMITS = {
  zh: {
    headline: 28,
    body: 60,
    narration: 140,
    badge: 12,
    highlight: 12,
    title: 40,
    caption: 260,
    tips: 100,
    hashtags: 6,
    items: 4,
    item: 28,
    variantTitle: 30,
    variantCaption: 320,
  },
  en: {
    headline: 48,
    body: 110,
    narration: 240,
    badge: 18,
    highlight: 24,
    title: 90,
    caption: 420,
    tips: 140,
    hashtags: 6,
    items: 4,
    item: 64,
    variantTitle: 90,
    variantCaption: 520,
  },
};

export const SCENE_KINDS = ['hook', 'point', 'data', 'compare', 'timeline', 'quote', 'ending'];
export const MIDDLE_KINDS = ['point', 'data', 'compare', 'timeline', 'quote'];
const VARIANT_PLATFORMS = ['xiaohongshu', 'douyin', 'youtube'];

function pickDuration(value) {
  const n = Number(value);
  if (TARGET_DURATIONS.includes(n)) return n;
  if (!Number.isFinite(n)) return 45;
  return TARGET_DURATIONS.reduce((best, cur) => (Math.abs(cur - n) < Math.abs(best - n) ? cur : best), 45);
}

function sceneCountForDuration(seconds) {
  return Math.max(5, Math.min(9, Math.round(seconds / 7) + 1));
}

function cleanString(value, maxLength = 500, wordSafe = false) {
  const text = String(value ?? '')
    .replace(/[\u200b-\u200f\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength).trim();
  if (!wordSafe) return cut;
  const space = cut.lastIndexOf(' ');
  return space > maxLength * 0.55 ? cut.slice(0, space).trim() : cut;
}

export function normalizeHashtags(input) {
  const list = Array.isArray(input) ? input : typeof input === 'string' ? [input] : [];
  const tags = [];
  for (const entry of list) {
    for (const part of String(entry ?? '').split(/[\s,，、;；]+/)) {
      for (const piece of part.split('#').map((item) => item.trim()).filter(Boolean)) {
        tags.push(`#${piece}`);
      }
    }
  }
  return [...new Set(tags)];
}

const RISK_PATTERNS = [
  {
    id: 'politics',
    zh: '政治 / 政策',
    en: 'politics / policy',
    re: /\b(election|president|prime minister|government|parliament|congress|senate|policy|regulation|regulatory|tariff|tariffs|sanction|sanctions|immigration|referendum)\b|选举|总统|总理|政府|议会|国会|政策|监管|关税|制裁|移民/i,
  },
  {
    id: 'conflict',
    zh: '战争 / 冲突',
    en: 'war / conflict',
    re: /\b(war|warfare|military|missile|missiles|airstrike|invasion|troops|ceasefire|combat|attack)\b|战争|军事|导弹|空袭|入侵|停火|冲突|袭击/i,
  },
  {
    id: 'legal_crime',
    zh: '法律 / 犯罪',
    en: 'legal / crime',
    re: /\b(lawsuit|sued|court|judge|verdict|arrest|arrested|charged|indicted|prison|murder|shooting|fraud|antitrust|settlement)\b|诉讼|起诉|法院|判决|逮捕|指控|监禁|谋杀|枪击|欺诈|反垄断|和解/i,
  },
  {
    id: 'security_privacy',
    zh: '安全 / 隐私',
    en: 'security / privacy',
    re: /\b(breach|data leak|hack|hacked|ransomware|malware|vulnerability|zero-day|exploit|privacy|surveillance|spyware)\b|泄露|黑客|漏洞|勒索|恶意软件|隐私|监控|间谍/i,
  },
  {
    id: 'health',
    zh: '医疗 / 健康',
    en: 'health / medical',
    re: /\b(vaccine|vaccines|drug|fda|clinical trial|disease|cancer|pandemic|overdose|abortion)\b|疫苗|药物|临床|疾病|癌症|疫情|医疗/i,
  },
  {
    id: 'finance_labor',
    zh: '金融 / 劳工',
    en: 'finance / labor',
    re: /\b(stock|stocks|layoff|layoffs|bankruptcy|recession|inflation|fraud|workers|union|strike)\b|股价|裁员|破产|衰退|通胀|工人|工会|罢工/i,
  },
];

export function assessRisk(news, script, language = 'en') {
  const parts = [news?.title || '', news?.summary || ''];
  for (const scene of script?.scenes || []) {
    parts.push(scene.headline || '', scene.body || '', scene.narration || '', ...(scene.items || []));
  }
  parts.push(script?.title || '', script?.caption || '');
  const text = parts.join('\n');
  const flags = [];
  let matches = 0;
  for (const group of RISK_PATTERNS) {
    const found = text.match(group.re);
    if (found) {
      flags.push(language === 'zh' ? group.zh : group.en);
      matches += found.length;
    }
  }
  let level = 'low';
  if (flags.length >= 3 || (flags.length >= 2 && matches >= 4)) level = 'high';
  else if (flags.length >= 1) level = 'medium';
  const note =
    language === 'zh'
      ? level === 'low'
        ? '未检测到明显敏感议题；发布前仍请核对数字、引语和来源。'
        : '涉及敏感或争议议题，请人工核对事实、措辞与平台规则后再发布。'
      : level === 'low'
        ? 'No clearly sensitive topic detected. Verify numbers, quotes, and sources before publishing.'
        : 'Sensitive or contested topic detected. Check facts, wording, and platform rules before publishing.';
  return { level, flags, matches, note };
}

const TONE_BANNED = {
  zh: /(姐妹们|家人们|宝子们|谁懂啊|真的建议|一定要看|不看后悔|杀疯了|太火了|炸裂|封神|王炸|绝了|逆天|狠活|赢麻了|拉满|全网|刷屏|火爆全网|重磅|劲爆|震撼|离谱|惊呆(?:了)?|笑死|狠狠|冲就完事|值得注意的是|总而言之|综上所述|不难发现|让我们一起|接下来让我们)/,
  en: /\b(you won['’]?t believe|mind[- ]blowing|game[- ]chang(?:er|ing)|revolutionary|insane|crazy|wild|jaw[- ]dropping|must[- ]see|the ultimate|brace yourself|let['’]?s dive in|dive into|in today['’]?s fast[- ]paced world|here['’]?s the kicker|the bottom line is|it['’]?s worth noting|in conclusion|unleash(?:es|ed|ing)?|supercharg(?:e|es|ed|ing)|unbelievable|shocking|absolutely)\b/i,
};

const TONE_REPLACEMENTS = {
  zh: [
    [/姐妹们谁懂啊[，,！!、\s]*/g, ''],
    [/谁懂啊[，,！!、\s]*/g, ''],
    [/姐妹们[，,、！!\s]*/g, ''],
    [/家人们[，,、！!\s]*/g, ''],
    [/宝子们[，,、！!\s]*/g, ''],
    [/真的?建议/g, '建议'],
    [/一定要看/g, '值得了解'],
    [/不看后悔/g, ''],
    [/杀疯了/g, '关注度很高'],
    [/太火了/g, '关注度较高'],
    [/直接封神|封神/g, '表现突出'],
    [/炸裂/g, '明显'],
    [/王炸/g, '重要进展'],
    [/绝了/g, '表现不错'],
    [/逆天/g, '超出预期'],
    [/狠活/g, '做法'],
    [/赢麻了/g, '优势明显'],
    [/拉满/g, '很高'],
    [/全网都在抢/g, '受到广泛关注'],
    [/火爆全网/g, '受到广泛关注'],
    [/全网/g, '广泛'],
    [/刷屏/g, '广泛传播'],
    [/重磅/g, '重要'],
    [/劲爆/g, ''],
    [/震撼/g, '重要'],
    [/离谱/g, '出乎预期'],
    [/惊呆(?:了)?/g, '令人意外'],
    [/笑死/g, ''],
    [/狠狠/g, ''],
    [/冲就完事/g, ''],
    [/值得注意的是[，,、\s]*/g, ''],
    [/总而言之[，,、\s]*/g, ''],
    [/综上所述[，,、\s]*/g, '总体来看，'],
    [/不难发现[，,、\s]*/g, ''],
    [/让我们一起[，,、\s]*/g, ''],
    [/接下来让我们/g, '接下来'],
  ],
  en: [
    [/\byou won['’]?t believe\b/gi, ''],
    [/\bmind[- ]blowing\b/gi, 'notable'],
    [/\bgame[- ]chang(?:er|ing)\b/gi, 'significant development'],
    [/\brevolutionary\b/gi, 'significant'],
    [/\binsanely?\b/gi, 'highly'],
    [/\binsane\b/gi, 'extreme'],
    [/\bcrazy\b/gi, 'striking'],
    [/\bwild\b/gi, 'striking'],
    [/\bjaw[- ]dropping\b/gi, 'striking'],
    [/\bmust[- ]see\b/gi, 'notable'],
    [/\bthe ultimate\b/gi, 'a leading'],
    [/\bbrace yourself\b/gi, ''],
    [/\blet['’]?s dive in\b/gi, ''],
    [/\bdive into\b/gi, 'examine'],
    [/\bin today['’]?s fast[- ]paced world\b/gi, ''],
    [/\bhere['’]?s the kicker\b/gi, ''],
    [/\bthe bottom line is\b/gi, 'in short'],
    [/\bit['’]?s worth noting\b/gi, ''],
    [/\bin conclusion\b/gi, 'overall'],
    [/\bunleash(?:es|ed|ing)?\b/gi, 'introduce'],
    [/\bsupercharg(?:e|es|ed|ing)\b/gi, 'accelerate'],
    [/\bunbelievable\b/gi, 'unexpected'],
    [/\bshocking\b/gi, 'surprising'],
    [/\babsolutely\b/gi, ''],
  ],
};

function stripEmojis(text) {
  return String(text || '')
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F\u200D]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findToneIssues(script, language) {
  const issues = new Set();
  const banned = TONE_BANNED[language] || TONE_BANNED.zh;
  const fields = [
    { text: script.title || '', titleLike: true },
    { text: script.caption || '', titleLike: false },
    { text: script.tips || '', titleLike: false },
  ];
  for (const scene of script.scenes || []) {
    fields.push({ text: scene.badge || '', titleLike: true });
    fields.push({ text: scene.headline || '', titleLike: true });
    fields.push({ text: scene.body || '', titleLike: false });
    fields.push({ text: scene.narration || '', titleLike: false });
    fields.push({ text: scene.narrationAlt || '', titleLike: false });
    fields.push({ text: scene.highlight || '', titleLike: true });
    for (const item of scene.items || []) fields.push({ text: item || '', titleLike: false });
  }
  for (const [platform, variant] of Object.entries(script.variants || {})) {
    if (!variant) continue;
    fields.push({ text: variant.title || '', titleLike: true });
    fields.push({ text: variant.caption || '', titleLike: false });
    for (const tag of variant.hashtags || []) fields.push({ text: tag || '', titleLike: true });
    void platform;
  }
  for (const field of fields) {
    if (!field.text) continue;
    const match = field.text.match(banned);
    if (match) issues.add(match[0].slice(0, 24));
    if (/\p{Extended_Pictographic}/u.test(field.text)) issues.add('emoji');
    const exclamations = (field.text.match(/[!！]/g) || []).length;
    if (field.titleLike ? exclamations > 0 : exclamations > 1) issues.add('exclamation');
  }
  return [...issues].slice(0, 8);
}

function calmPunctuation(text, { language = 'zh', titleLike = false } = {}) {
  let out = String(text || '');
  const stop = language === 'en' ? '.' : '。';
  if (titleLike) out = out.replace(/[!！]+/g, '');
  else out = out.replace(/[!！]+/g, stop);
  if (language === 'en') {
    out = out
      .replace(/\.{2,}/g, '.')
      .replace(/,\s*,/g, ',')
      .replace(/\.\s*,/g, '.')
      .replace(/,\s*\./g, '.')
      .replace(/,\s*$/g, '');
  } else {
    out = out
      .replace(/。{2,}/g, '。')
      .replace(/，{2,}/g, '，')
      .replace(/。\s*，/g, '。')
      .replace(/，\s*。/g, '。')
      .replace(/，\s*$/g, '');
  }
  if (titleLike) out = out.replace(/[.。]+$/g, '');
  out = out.replace(/\s+/g, ' ').trim();
  if (titleLike) out = out.replace(/^[—\-:,，、]+/g, '').trim();
  return out;
}

function applyToneReplacements(text, language, titleLike = false) {
  let out = stripEmojis(text);
  const startedUpper = language === 'en' && /^[A-Z]/.test(out);
  for (const [pattern, replacement] of TONE_REPLACEMENTS[language] || []) {
    out = out.replace(pattern, replacement);
  }
  if (language === 'en') {
    out = out
      .replace(/[ \t]+/g, ' ')
      .replace(/\s+([,.!?;:])/g, '$1')
      .replace(/([,;:])\s*([.!?])/g, '$2')
      .replace(/,\s*,/g, ',')
      .replace(/\.\s*\./g, '.')
      .replace(/,\s*\./g, '.')
      .replace(/\.\s*,/g, '.')
      .replace(/^[,.\s]+/g, '');
  } else {
    out = out
      .replace(/[ \t]+/g, ' ')
      .replace(/\s+([，。！？；：、])/g, '$1')
      .replace(/([，,、；;：:])\s*([。.!?？])/g, '$2')
      .replace(/，\s*，/g, '，')
      .replace(/。\s*。/g, '。')
      .replace(/，\s*。/g, '。')
      .replace(/。\s*，/g, '。')
      .replace(/^[，,、。；;：:\s]+/g, '');
  }
  out = calmPunctuation(out, { language, titleLike });
  if (startedUpper && language === 'en' && /^[a-z]/.test(out)) {
    out = out.charAt(0).toUpperCase() + out.slice(1);
  }
  return out;
}

export function enforceTone(script, language) {
  const limits = SCRIPT_LIMITS[language] || SCRIPT_LIMITS.zh;
  const cleanField = (value, maxLength, titleLike = false) =>
    applyToneReplacements(value, language, titleLike).slice(0, maxLength).trim();
  const scenes = script.scenes.map((scene) => {
    const headline = cleanField(scene.headline, limits.headline, true) || scene.headline;
    const body = cleanField(scene.body, limits.body);
    const narration = cleanField(scene.narration, limits.narration) || headline;
    const badge = cleanField(scene.badge, limits.badge, true) || scene.badge;
    const rawHighlight = cleanField(scene.highlight, limits.highlight, true);
    const items = (scene.items || [])
      .map((item) => cleanField(item, limits.item))
      .filter(Boolean)
      .slice(0, limits.items);
    const next = {
      ...scene,
      badge,
      headline,
      body,
      narration,
      highlight: findHighlight(headline, rawHighlight),
      ...(items.length ? { items } : {}),
    };
    if (scene.narrationAlt) {
      next.narrationAlt = cleanField(scene.narrationAlt, limits.narration);
    }
    if (Array.isArray(scene.refs) && scene.refs.length) next.refs = scene.refs;
    return next;
  });
  const title = cleanField(script.title, limits.title, true) || script.title;
  let caption = cleanField(script.caption, limits.caption);
  if (!caption) {
    caption =
      language === 'en'
        ? `Story: ${cleanString(script.title, 80)}. What do you think? Join the discussion below.`
        : `关于这条消息：${cleanString(script.title, 40)}。你怎么看？欢迎讨论。`;
  }
  const hashtags = (script.hashtags || [])
    .map((tag) => applyToneReplacements(tag, language, true).replace(/\s+/g, '').replace(/#+/g, '#'))
    .filter((tag) => tag && tag !== '#');
  const variants = {};
  for (const platform of VARIANT_PLATFORMS) {
    const variant = script.variants?.[platform];
    if (!variant) continue;
    variants[platform] = {
      title: cleanField(variant.title, limits.variantTitle, true) || title,
      caption: cleanField(variant.caption, limits.variantCaption) || caption,
      hashtags: (variant.hashtags || [])
        .map((tag) => applyToneReplacements(tag, language, true).replace(/\s+/g, '').replace(/#+/g, '#'))
        .filter((tag) => tag && tag !== '#')
        .slice(0, limits.hashtags),
    };
  }
  const risk = script.risk || assessRisk({ title: '', summary: '' }, { ...script, scenes, title, caption }, language);
  return {
    ...script,
    cover: scenes[0].headline,
    title,
    caption,
    tips: cleanField(script.tips, limits.tips),
    hashtags,
    variants: Object.keys(variants).length ? variants : script.variants || {},
    risk,
    scenes,
  };
}

function buildScriptResponse(
  script,
  { research, researchError, platform, targetDuration, language, toneSanitized = false, bilingual = false, translationError = null },
) {
  const refs = (research?.pages || []).slice(0, 5).map((page) => ({
    title: page.title,
    hostname: page.hostname,
    url: page.url,
  }));
  const risk = script.risk || assessRisk({ title: '', summary: '' }, script, language);
  return {
    script: { ...script, risk },
    research: refs,
    meta: {
      platform,
      platformLabel: PLATFORMS[platform].label,
      targetDuration,
      sceneCount: script.scenes.length,
      language,
      generatedAt: new Date().toISOString(),
      researchMode: research?.mode || null,
      researchError,
      risk,
      bilingual: Boolean(bilingual),
      bilingualApplied: script.scenes.some((scene) => Boolean(scene.narrationAlt)),
      ...(translationError ? { translationError } : {}),
      ...(toneSanitized ? { toneSanitized: true } : {}),
    },
  };
}

function buildResearchBlock(research, language) {
  if (!research) return '';
  const header =
    language === 'en'
      ? 'RESEARCH NOTES (reference only — verify relevance and do not copy verbatim):'
      : '【检索到的相关资料（仅供参考，注意甄别相关性，不要直接照搬）】';
  if (research.pages?.length) {
    const lines = research.pages.slice(0, 5).map((page, index) => {
      const meta = [page.hostname, page.title].filter(Boolean).join(' · ');
      return `[${index + 1}] ${meta}\n${page.snippet}`;
    });
    return `${header}\n${lines.join('\n')}\n\n`;
  }
  if (research.answer) {
    return `${header}\n${research.answer.slice(0, 2400)}\n\n`;
  }
  return '';
}

function buildChineseMessages({ news, platform, targetDuration, sceneCount, extra, research, narrationRange }) {
  const platformInfo = PLATFORMS[platform];
  const system = `你是一位科技新闻编辑兼短视频编导，负责把海外科技媒体的当天报道改写成 1080×1920 竖屏讲解脚本。脚本必须客观、平实、事实优先，像科技媒体记者做简报，而不是营销号或带货口播。

必须遵守以下规则：
1. 只输出一个合法 JSON 对象。不要 Markdown 代码块，不要任何解释或前后缀。
2. 全部使用简体中文。公司名、产品名、人名、技术名词保留常用英文原名（首次出现可加简短中文说明）。只基于提供的新闻信息与检索资料创作；资料不足以确认的细节用“据报道/消息称”表述，禁止编造数字、时间、人物引语。
3. 客观中立：区分事实与观点，不夸大、不煽动情绪；评价要克制并给出依据。价值观积极健康，不搬运原文大段内容。
4. 语言风格严格约束：
   - 禁止网络热梗、营销号口吻和“AI 味”套话，包括但不限于：姐妹们、家人们、宝子们、谁懂啊、真的建议、一定要看、不看后悔、杀疯了、太火了、炸裂、封神、王炸、绝了、逆天、狠活、赢麻了、拉满、直接封神、全网、刷屏、火爆全网、重磅、劲爆、震撼、离谱、惊呆了、笑死、狠狠、冲就完事、值得注意的是、总而言之、综上所述、不难发现、让我们一起、接下来让我们。
   - 禁止标题党、连续感叹号、情绪煽动和悬念式夸张；所有字段一律禁止 emoji。
   - 用具体事实、数据、来源和克制判断替代夸张形容词。
5. 输出 JSON 结构严格如下（字段名不可更改）：
{
  "title": "发布标题，12-22字，客观具体，有明确信息点；不用网络热词、夸张感叹或悬念式标题党",
  "scenes": [
    {
      "kind": "hook | point | data | compare | timeline | quote | ending",
      "badge": "画面顶部标签，2-8字，中性短语（如 事件背景 / 关键数据）",
      "headline": "画面主标题，6-14字，事实性或中性陈述，不要换行符和特殊符号",
      "body": "画面辅助要点，8-26字，事实补充或关键数字",
      "highlight": "从 headline 里挑一个 2-8 字的关键词用于画面标红，必须原样出现在 headline 中",
      "narration": "口播文案，平实口语，像同事转述一条重要消息；不要编号，不要 emoji，不要括号注释，陈述句句末带句号，问句用问号（字数严格按创作要求的范围）",
      "items": ["仅 compare / timeline 场景需要：compare 恰好 2 项对比要点（每项不超过 25 字），timeline 为 3-4 个按时间顺序的短步骤（每项不超过 25 字）；其他 kind 省略或空数组"],
      "refs": [1, 2]
    }
  ],
  "caption": "发布文案，60-100字，客观概括事实与看点，不使用 emoji，最后用一个具体问题引导讨论",
  "hashtags": ["#话题1", "#话题2", "#话题3", "#话题4"],
  "tips": "一句话发布建议（发布时间/封面/置顶评论等），30字以内",
  "variants": {
    "xiaohongshu": {"title": "小红书标题，客观具体，30字以内", "caption": "小红书笔记正文，客观概括事实与看点，不用 emoji，结尾提出一个具体问题", "hashtags": ["#话题1", "#话题2", "#话题3", "#话题4"]},
    "douyin": {"title": "抖音短标题，客观直接，30字以内", "caption": "抖音发布文案，短句、事实优先，不用 emoji", "hashtags": ["#话题1", "#话题2", "#话题3"]},
    "youtube": {"title": "YouTube Shorts 标题，客观具体，90 字符以内", "caption": "YouTube Shorts 描述，事实概括，不用 emoji", "hashtags": ["#Shorts", "#话题1", "#话题2"]}
  }
}
6. 场景结构：第 1 个 kind 必须是 hook（用最重要的事实、关键数字或一个明确问题开场，3 秒内交代主题，禁止夸张悬念）；最后 1 个 kind 必须是 ending（给出克制的观点或提醒，并提一个问题引导讨论），ending 的 headline 不超过 10 字、body 不超过 14 字；中间场景从 point / data / compare / timeline / quote 中选择最贴合内容的版式：普通要点用 point，关键数字/指标用 data，存在明确 A/B 对比时用 compare 并在 items 写 2 项，有清晰时间顺序（3-4 步）时用 timeline 并在 items 写步骤，引述当事人观点时用 quote（headline 写引语核心内容，body 写说话人/来源）。不要为了凑版式编造内容，不确定时用 point 或 data。
7. narration 每个场景一句到两句，连起来完整流畅：开场事实 → 发生了什么 → 关键细节/数据 → 影响或争议 → 客观收束与讨论问题。headline 和 body 与 narration 意思对应，但不要逐字重复。
8. 每个场景的 headline、body、narration、items 严格控制在要求长度内；问句以问号结尾，其余句子以句号结尾。
9. hashtags 必须带 #，贴合内容，4 个左右，不使用浮夸话题。
10. refs：仅引用上方【检索到的相关资料】中出现的编号；标注支撑该场景事实或数字的资料编号（最多 3 个），不要编造编号；没有使用资料时输出空数组 []。
11. 三个平台的 variants 都要写，风格差异自然但保持同一客观事实基调；禁止 emoji、感叹号和营销号口吻；hashtags 带 #。
12. 敏感或争议议题（政治、法律、安全、隐私、健康等）只陈述已确认事实并注明来源，不做煽动性评价。`;

  const newsLines = [
    `标题：${news.title}`,
    news.sourceLabel ? `来源：${news.sourceLabel}` : '',
    news.summary ? `简介：${news.summary}` : '',
    news.details ? `跑分资料：${news.details}（标注 Self-reported 的是发布方自报分数，口播中要说明；不要补充资料里没有的分数或排名）` : '',
  ].filter(Boolean);

  const user = `【新闻信息】
${newsLines.join('\n')}

${buildResearchBlock(research, 'zh')}【创作要求】
发布平台：${platformInfo.labels.zh}（${platformInfo.guidance.zh}）
目标时长：约 ${targetDuration} 秒
场景数量：共 ${sceneCount} 个场景（第 1 个 hook，最后 1 个 ending，中间 ${sceneCount - 2} 个从 point/data/compare/timeline/quote 中选择，不确定时用 point 或 data）
口播长度：每个场景的 narration 严格控制在 ${narrationRange.min}-${narrationRange.max} 字之间（约 4-6 秒口播），不要超过 ${narrationRange.max + 1} 字，以确保成片贴近目标时长
补充要求：${extra?.trim() || '无'}

请直接输出 JSON。`;

  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

function buildEnglishMessages({ news, platform, targetDuration, sceneCount, extra, research, narrationRange }) {
  const platformInfo = PLATFORMS[platform];
  const system = `You are a technology news editor who turns same-day global tech reporting into a 1080×1920 vertical explainer script. The tone must be objective, plain and fact-first — like a newsroom briefing, not a marketing post or hype reel.

Follow these rules strictly:
1. Output exactly one valid JSON object. No Markdown fences, no commentary, no prefix or suffix.
2. Write in natural, plain English. Base the script on the provided story and research notes; never invent specific numbers, dates, quotes, or names. If a detail is not confirmed, say "reportedly" or "according to reports".
3. Be objective and measured: separate facts from opinion, avoid exaggeration or emotional manipulation, and do not copy source text verbatim.
4. Tone guardrails (strictly forbidden):
   - No clickbait, hype or AI-sounding filler, including but not limited to: "you won't believe", "mind-blowing", "game-changer", "game-changing", "revolutionary", "insane", "crazy", "wild", "jaw-dropping", "must-see", "the ultimate", "brace yourself", "let's dive in", "dive into", "in today's fast-paced world", "here's the kicker", "the bottom line is", "it's worth noting", "in conclusion", "unleash", "supercharge", "unbelievable", "shocking", "absolutely".
   - No clickbait titles, stacked exclamation marks, rhetorical hype or emoji in any field.
   - Replace adjectives with concrete facts, numbers, named sources and cautious assessment.
5. Use this exact JSON schema (do not rename fields):
{
  "title": "Post title, 8-12 words, factual and specific, with no clickbait or hype punctuation",
  "scenes": [
    {
      "kind": "hook | point | data | compare | timeline | quote | ending",
      "badge": "Top screen label, 2-4 words, neutral (e.g. What Happened / Key Data)",
      "headline": "On-screen headline, 4-8 words (at most 48 characters), factual statement, no line breaks",
      "body": "Supporting on-screen line, 8-16 words, factual detail or key number",
      "highlight": "A 1-3 word phrase copied exactly from headline to highlight on screen",
      "narration": "Spoken voiceover, plain conversational briefing style, no numbering, no emoji, no parenthetical notes, statements end with a period and questions with a question mark (use the word range in the brief)",
      "items": ["Only for compare / timeline scenes: compare takes exactly 2 concise comparison points (max 10 words each); timeline takes 3-4 chronological short steps (max 10 words each); omit or use [] for other kinds"],
      "refs": [1, 2]
    }
  ],
  "caption": "Post caption, 40-80 words, factual summary of the story and why it matters, no emoji, ends with one concrete question inviting discussion",
  "hashtags": ["#Topic1", "#Topic2", "#Topic3", "#Topic4"],
  "tips": "One publishing tip (timing, cover, pinned comment), under 20 words",
  "variants": {
    "xiaohongshu": {"title": "Xiaohongshu title, factual and specific, max 30 characters or 10 words", "caption": "Xiaohongshu note body, factual summary and why it matters, no emoji, ends with a concrete question", "hashtags": ["#Topic1", "#Topic2", "#Topic3", "#Topic4"]},
    "douyin": {"title": "Douyin short title, direct and factual, max 30 characters or 10 words", "caption": "Douyin post text, short factual sentences, no emoji", "hashtags": ["#Topic1", "#Topic2", "#Topic3"]},
    "youtube": {"title": "YouTube Shorts title, factual and specific, max 90 characters", "caption": "YouTube Shorts description, factual summary, no emoji", "hashtags": ["#Shorts", "#Topic1", "#Topic2"]}
  }
}
6. Structure: the first scene's kind must be hook (lead with the most important fact, a key number or a clear question within the first 3 seconds; no hype); the last scene's kind must be ending (measured takeaway plus one question for discussion), with headline at most 8 words and body at most 12 words. For middle scenes choose the best visual layout from point / data / compare / timeline / quote: point for regular points, data for key figures or metrics, compare for a clear A/B comparison (provide exactly 2 items), timeline for a clear 3-4 step chronological sequence (provide 3-4 items), quote for a direct viewpoint or quotation (put the core quotation in headline and the speaker or source in body). Never invent content to force a layout; default to point or data when unsure.
7. narration is the voiceover script; each scene is one or two short sentences. Together they form one smooth briefing: lead fact → what happened → key details / numbers → impact or debate → measured takeaway and question. headline and body are on-screen text that matches the narration without repeating it word-for-word.
8. Respect every length limit strictly; overflowing text breaks the vertical video layout.
9. Hashtags must start with #, be relevant, and number around four; avoid hype tags.
10. refs: only use numbers shown in the RESEARCH NOTES above and list up to 3 source numbers that support the facts or numbers in that scene; use [] when no research source is used.
11. Write all three platform variants. Adapt format and length naturally to each platform while keeping the same objective, factual tone. No emoji, exclamation marks, clickbait, or marketing language; hashtags must start with #.
12. For sensitive or contested topics (politics, legal, security, privacy, health), state only confirmed facts with attribution and avoid inflammatory framing.`;

  const newsLines = [
    `Headline: ${news.title}`,
    news.sourceLabel ? `Source: ${news.sourceLabel}` : '',
    news.summary ? `Summary: ${news.summary}` : '',
    news.details ? `Benchmark data: ${news.details} (say when a score is self-reported; do not add scores or ranks that are not listed)` : '',
  ].filter(Boolean);

  const user = `[STORY]
${newsLines.join('\n')}

${buildResearchBlock(research, 'en')}[CREATIVE BRIEF]
Platform: ${platformInfo.labels.en} (${platformInfo.guidance.en})
Target duration: about ${targetDuration} seconds
Scenes: ${sceneCount} scenes total (first scene hook, last scene ending, the ${sceneCount - 2} middle scenes choose from point/data/compare/timeline/quote; default to point or data when unsure)
Voiceover length: keep each scene's narration between ${narrationRange.min} and ${narrationRange.max} words (roughly 4-6 seconds when spoken) and never exceed ${narrationRange.max + 1} words, so the final video stays close to the target duration
Extra instructions: ${extra?.trim() || 'none'}

Output the JSON object only.`;

  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

function buildMessages({ language, ...rest }) {
  return language === 'en' ? buildEnglishMessages(rest) : buildChineseMessages(rest);
}

function extractJsonObject(text) {
  let source = String(text || '').trim();
  source = source.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  try {
    return JSON.parse(source);
  } catch {
    // try to locate the JSON payload inside prose
  }
  const first = source.indexOf('{');
  const last = source.lastIndexOf('}');
  if (first !== -1 && last > first) {
    return JSON.parse(source.slice(first, last + 1));
  }
  throw new Error('JSON object not found in model output');
}

function findHighlight(headline, rawHighlight) {
  if (!rawHighlight) return '';
  const index = headline.toLowerCase().indexOf(rawHighlight.toLowerCase());
  if (index === -1) return '';
  return headline.slice(index, index + rawHighlight.length);
}

export function buildVariants(script, language, limits = SCRIPT_LIMITS[language] || SCRIPT_LIMITS.zh) {
  const clean = (value, maxLength) => cleanString(value, maxLength, language === 'en');
  const title = clean(script.title, limits.variantTitle);
  const caption = clean(script.caption, limits.variantCaption);
  const baseHashtags = normalizeHashtags(script.hashtags).slice(0, limits.hashtags);
  const xhsTitle = clean(script.title, Math.min(limits.variantTitle, language === 'zh' ? 30 : 90));
  const douyinTitle = clean(script.title, Math.min(limits.variantTitle, language === 'zh' ? 22 : 70));
  const youtubeTitle = clean(script.title, Math.min(limits.variantTitle, language === 'zh' ? 38 : 90));
  return {
    xiaohongshu: {
      title: xhsTitle || title,
      caption,
      hashtags: baseHashtags,
    },
    douyin: {
      title: douyinTitle || title,
      caption: clean(script.caption, language === 'zh' ? 160 : 280),
      hashtags: baseHashtags.slice(0, 4),
    },
    youtube: {
      title: youtubeTitle || title,
      caption: clean(script.caption, limits.variantCaption),
      hashtags: normalizeHashtags([...baseHashtags.slice(0, 4), '#Shorts']).slice(0, limits.hashtags),
    },
  };
}

function normalizeVariant(raw, fallback, limits) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const title = cleanString(src.title, limits.variantTitle, false) || fallback.title;
  const caption = cleanString(src.caption, limits.variantCaption, false) || fallback.caption;
  const tags = normalizeHashtags(src.hashtags).slice(0, limits.hashtags);
  return {
    title,
    caption,
    hashtags: tags.length ? tags : fallback.hashtags,
  };
}

function defaultBadgeFor(kind, index, language) {
  if (language === 'en') {
    if (kind === 'hook') return 'Key Update';
    if (kind === 'ending') return 'Takeaway';
    if (kind === 'data') return 'Key Data';
    if (kind === 'compare') return 'Comparison';
    if (kind === 'timeline') return 'Timeline';
    if (kind === 'quote') return 'In Quote';
    return `Point 0${index}`;
  }
  if (kind === 'hook') return '事件要点';
  if (kind === 'ending') return '总结';
  if (kind === 'data') return '关键数据';
  if (kind === 'compare') return '对比';
  if (kind === 'timeline') return '时间线';
  if (kind === 'quote') return '观点';
  return `要点 0${index}`;
}

export function normalizeScript(raw, { news, platform, targetDuration, sceneCount, language, researchPageCount = 0 }) {
  const limits = SCRIPT_LIMITS[language] || SCRIPT_LIMITS.zh;
  const clean = (value, maxLength) => cleanString(value, maxLength, language === 'en');
  const polishQuestion = (value) =>
    language === 'zh' ? String(value || '').replace(/([吗呢])\s*[。.]/g, '$1？') : String(value || '');
  if (!raw || typeof raw !== 'object') throw new Error(language === 'en' ? 'Script is not an object' : '脚本不是对象');
  const rawScenes = Array.isArray(raw.scenes) ? raw.scenes : [];
  if (!rawScenes.length) {
    throw new Error(language === 'en' ? 'Script has no scenes' : '脚本缺少 scenes');
  }

  let scenes = rawScenes
    .slice(0, 12)
    .map((scene) => {
      const narration = clean(scene?.narration, limits.narration);
      const headline =
        clean(scene?.headline, limits.headline) ||
        clean(narration, Math.min(limits.headline, 20)) ||
        clean(news.title, Math.min(limits.headline, 24));
      const body = clean(scene?.body, limits.body);
      const highlight = findHighlight(headline, clean(scene?.highlight, limits.highlight));
      const badge = clean(scene?.badge, limits.badge);
      const items = (Array.isArray(scene?.items) ? scene.items : Array.isArray(scene?.points) ? scene.points : [])
        .map((item) => clean(item, limits.item))
        .filter(Boolean)
        .slice(0, limits.items);
      const refs = (Array.isArray(scene?.refs) ? scene.refs : [])
        .map((n) => Number(n))
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= researchPageCount)
        .filter((n, i, arr) => arr.indexOf(n) === i)
        .slice(0, 3);
      const candidateKind = SCENE_KINDS.includes(scene?.kind) ? scene.kind : 'point';
      const next = {
        kind: candidateKind,
        badge,
        headline,
        body,
        highlight,
        narration: polishQuestion(narration || headline),
        refs,
      };
      if (items.length) next.items = items;
      const narrationAlt = clean(scene?.narrationAlt, limits.narration);
      if (narrationAlt) next.narrationAlt = polishQuestion(narrationAlt);
      return next;
    });

  if (scenes.length > sceneCount + 2) scenes.length = sceneCount + 2;
  if (scenes.length < 2) {
    throw new Error(language === 'en' ? 'Script has too few scenes' : '脚本场景数量不足');
  }

  scenes.forEach((scene, index) => {
    if (index === 0) {
      scene.kind = 'hook';
    } else if (index === scenes.length - 1) {
      scene.kind = 'ending';
    } else {
      if (scene.kind === 'compare' && (scene.items || []).length < 2) scene.kind = index % 2 === 0 ? 'point' : 'data';
      if (scene.kind === 'timeline' && (scene.items || []).length < 2) scene.kind = index % 2 === 0 ? 'point' : 'data';
      if (!MIDDLE_KINDS.includes(scene.kind)) scene.kind = index % 2 === 0 ? 'point' : 'data';
      if (scene.kind === 'compare') scene.items = (scene.items || []).slice(0, 2);
      if (scene.kind === 'timeline') scene.items = (scene.items || []).slice(0, 4);
      if (!['compare', 'timeline'].includes(scene.kind)) delete scene.items;
    }
    if (!scene.badge) scene.badge = defaultBadgeFor(scene.kind, index, language);
    if (scene.kind === 'hook' || scene.kind === 'ending') delete scene.items;
  });

  const hashtags = normalizeHashtags(raw.hashtags).slice(0, limits.hashtags);
  if (!hashtags.length) {
    hashtags.push(...(language === 'en' ? ['#TechNews', '#TechBriefing', '#AINews'] : ['#科技新闻', '#行业观察', '#科技解读']));
  }

  const cover = scenes[0].headline;
  const title = polishQuestion(clean(raw.title, limits.title) || clean(news.title, limits.title));
  const caption = polishQuestion(
    clean(raw.caption, limits.caption) ||
      (language === 'en'
        ? `Story: ${clean(news.title, 80)}. What do you think? Join the discussion below.`
        : `关于这条消息：${clean(news.title, 40)}。你怎么看？欢迎讨论。`),
  );
  const tips =
    clean(raw.tips, limits.tips) ||
    (language === 'en'
      ? 'Post within 6 hours of the story breaking and pin a comment to spark discussion.'
      : '建议在热点发生后 6 小时内发布，置顶评论补充你的观点引导讨论。');

  const baseScript = {
    cover,
    title,
    scenes,
    caption,
    hashtags,
    tips,
  };
  const fallbackVariants = buildVariants(baseScript, language, limits);
  const rawVariants = raw.variants && typeof raw.variants === 'object' ? raw.variants : {};
  const variants = {};
  for (const platformKey of VARIANT_PLATFORMS) {
    variants[platformKey] = normalizeVariant(rawVariants[platformKey], fallbackVariants[platformKey], limits);
  }
  baseScript.variants = variants;

  return {
    ...baseScript,
    meta: { platform, targetDuration, sceneCount: scenes.length, language },
  };
}

export async function translateNarrations(scenes, sourceLanguage) {
  const targetLanguage = sourceLanguage === 'en' ? 'zh' : 'en';
  const targetLabel = targetLanguage === 'zh' ? 'Simplified Chinese' : 'English';
  const limits = SCRIPT_LIMITS[targetLanguage] || SCRIPT_LIMITS.zh;
  const lines = scenes.map((scene) => scene.narration);
  const system = `You are a professional news translator. Translate each voiceover line into ${targetLabel}.
Keep company, product, and people names in their commonly used form. Keep the tone objective, plain, fact-first, like a newsroom briefing. No emoji, no exclamation marks, no clickbait, no marketing language or AI-style filler.
Return only one valid JSON object in this exact shape: {"translations":["translated line 1","translated line 2"]} with exactly ${lines.length} strings in the same order, and nothing else.`;
  const user = `Translate each item in this JSON array line by line:\n${JSON.stringify(lines)}`;
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const content = await chat(
        [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        { temperature: attempt === 0 ? 0.15 : 0.05, maxTokens: 1800, search: false },
      );
      const parsed = extractJsonObject(content);
      const rows = Array.isArray(parsed?.translations) ? parsed.translations : null;
      if (!rows || rows.length !== lines.length) throw new Error('Translation response shape mismatch');
      return rows.map((row, index) => {
        const rawText = cleanString(row, limits.narration, targetLanguage === 'en');
        const toned = applyToneReplacements(rawText, targetLanguage, false);
        if (typeof row !== 'string' || !toned) throw new Error('Missing translation for scene ' + (index + 1));
        return toned;
      });
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('Subtitle translation failed');
}

function isPermanentLlmError(err) {
  return /failed \((400|401|403|404)\)|API key|is required|not configured|is missing|Unsupported LLM/i.test(String(err?.message || ''));
}

export async function generateScript(input = {}) {
  const language = input.language === 'en' ? 'en' : 'zh';
  const newsInput = input.news;
  if (!newsInput || typeof newsInput !== 'object' || !cleanString(newsInput.title)) {
    throw new Error(language === 'en' ? 'Missing news item' : '缺少新闻内容');
  }
  const news = {
    title: cleanString(newsInput.title, 160),
    sourceLabel: cleanString(newsInput.sourceLabel, 40),
    summary: cleanString(newsInput.summary, 400),
    details: cleanString(newsInput.details, 600),
    url: cleanString(newsInput.url, 500),
  };
  const platform = PLATFORMS[input.platform] ? input.platform : 'xiaohongshu';
  const targetDuration = pickDuration(input.targetDuration);
  const sceneCount = sceneCountForDuration(targetDuration);
  const extra = cleanString(input.extra, 300);
  const bilingual = Boolean(input.bilingual);

  let research = null;
  let researchError = null;
  try {
    const query = `${news.title} ${news.sourceLabel} latest details background explained`.trim();
    research = await webSearch(query, 5);
  } catch (err) {
    researchError = err.message;
  }
  const researchPageCount = Math.min(5, research?.pages?.length || 0);

  const overheadSeconds = sceneCount * 0.15 + (sceneCount - 1) * 0.5 + 2.4;
  const speechBudget = Math.max(8, targetDuration - overheadSeconds);
  const perSceneSeconds = speechBudget / sceneCount;
  const narrationRange =
    language === 'en'
      ? {
          min: Math.max(8, Math.round(perSceneSeconds * 2.35) - 2),
          max: Math.max(10, Math.round(perSceneSeconds * 2.35) + 2),
        }
      : {
          min: Math.max(15, Math.round(perSceneSeconds * 5.0) - 3),
          max: Math.max(18, Math.round(perSceneSeconds * 5.0) + 2),
        };

  const messages = buildMessages({
    language,
    news,
    platform,
    targetDuration,
    sceneCount,
    extra,
    research,
    narrationRange,
  });

  const finalize = async (script, { toneSanitized = false } = {}) => {
    let outputScript = { ...script, risk: assessRisk(news, script, language) };
    let translationError = null;
    if (bilingual || (['zh', 'en'].includes(input.voiceLanguage) && input.voiceLanguage !== language)) {
      try {
        const translations = await translateNarrations(script.scenes, language);
        outputScript = {
          ...outputScript,
          scenes: script.scenes.map((scene, index) => ({ ...scene, narrationAlt: translations[index] })),
        };
      } catch (err) {
        translationError = err.message;
      }
    }
    return buildScriptResponse(outputScript, {
      research,
      researchError,
      platform,
      targetDuration,
      language,
      toneSanitized,
      bilingual,
      translationError,
    });
  };

  let lastError = null;
  let pendingToneIssues = [];
  let sawParseError = false;
  let fallbackScript = null;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const feedback = [];
      if (pendingToneIssues.length) {
        feedback.push(
          language === 'en'
            ? `Tone check failed. Remove these banned hype/AI phrases or style issues and rewrite in an objective newsroom-briefing tone: ${pendingToneIssues.join(', ')}. No emoji, no clickbait, no exclamation marks. Output the complete script again as one JSON object only.`
            : `语气校验未通过：上一版出现了被禁止的网络热词/夸张表达/emoji 或感叹号（${pendingToneIssues.join('、')}）。请重写完整脚本：保持客观、平实、事实优先，禁止网络热梗、营销号口吻、emoji 和感叹号，只输出一个 JSON 对象。`,
        );
      }
      if (sawParseError) {
        feedback.push(
          language === 'en'
            ? 'Note: your previous output could not be parsed as JSON. Output only one valid JSON object, with no explanation and no Markdown fence.'
            : '注意：上一次输出无法解析为 JSON。请只输出一个合法的 JSON 对象，不要解释，不要 Markdown 代码块。',
        );
      }
      const attemptMessages = feedback.length
        ? [...messages, { role: 'user', content: feedback.join('\n') }]
        : messages;
      let content;
      try {
        content = await chat(attemptMessages, {
          temperature: attempt === 0 ? 0.55 : 0.25,
          maxTokens: language === 'en' ? 3900 : 4500,
          search: false,
        });
      } catch (err) {
        // A request failure is not a parsing problem, and retrying cannot fix bad credentials or config.
        lastError = err;
        if (isPermanentLlmError(err)) break;
        continue;
      }
      const raw = extractJsonObject(content);
      sawParseError = false;
      const script = normalizeScript(raw, {
        news,
        platform,
        targetDuration,
        sceneCount,
        language,
        researchPageCount,
      });
      const issues = findToneIssues(script, language);
      if (!issues.length) {
        return await finalize(script, { toneSanitized: false });
      }
      fallbackScript = script;
      pendingToneIssues = issues;
      lastError = new Error(
        language === 'en' ? `Tone check failed: ${issues.join(', ')}` : `语气校验未通过：${issues.join('、')}`,
      );
    } catch (err) {
      lastError = err;
      sawParseError = true;
    }
  }
  if (fallbackScript) {
    const sanitized = enforceTone(fallbackScript, language);
    return await finalize(sanitized, { toneSanitized: true });
  }
  throw new Error(
    language === 'en'
      ? `Script generation failed: ${lastError?.message || 'unknown error'}`
      : `脚本生成失败：${lastError?.message || '未知错误'}`,
  );
}
