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
  },
};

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
    fields.push({ text: scene.highlight || '', titleLike: true });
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
    return {
      ...scene,
      badge,
      headline,
      body,
      narration,
      highlight: findHighlight(headline, rawHighlight),
    };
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
  return {
    ...script,
    cover: scenes[0].headline,
    title,
    caption,
    tips: cleanField(script.tips, limits.tips),
    hashtags,
    scenes,
  };
}

function buildScriptResponse(script, { research, researchError, platform, targetDuration, language, toneSanitized = false }) {
  const refs = (research?.pages || []).slice(0, 5).map((page) => ({
    title: page.title,
    hostname: page.hostname,
    url: page.url,
  }));
  return {
    script,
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
      "kind": "hook | point | data | ending",
      "badge": "画面顶部标签，2-8字，中性短语（如 事件背景 / 关键数据）",
      "headline": "画面主标题，6-14字，事实性或中性陈述，不要换行符和特殊符号",
      "body": "画面辅助要点，8-26字，事实补充或关键数字",
      "highlight": "从 headline 里挑一个 2-8 字的关键词用于画面标红，必须原样出现在 headline 中",
      "narration": "口播文案，平实口语，像同事转述一条重要消息；不要编号，不要 emoji，不要括号注释，陈述句句末带句号，问句用问号（字数严格按创作要求的范围）"
    }
  ],
  "caption": "发布文案，60-100字，客观概括事实与看点，不使用 emoji，最后用一个具体问题引导讨论",
  "hashtags": ["#话题1", "#话题2", "#话题3", "#话题4"],
  "tips": "一句话发布建议（发布时间/封面/置顶评论等），30字以内"
}
6. 场景结构：第 1 个 kind 必须是 hook（用最重要的事实、关键数字或一个明确问题开场，3 秒内交代主题，禁止夸张悬念）；最后 1 个 kind 必须是 ending（给出克制的观点或提醒，并提一个问题引导讨论），ending 的 headline 不超过 10 字、body 不超过 14 字；中间场景 kind 在 point 与 data 之间交替。
7. narration 每个场景一句到两句，连起来完整流畅：开场事实 → 发生了什么 → 关键细节/数据 → 影响或争议 → 客观收束与讨论问题。headline 和 body 与 narration 意思对应，但不要逐字重复。
8. 每个场景的 headline、body、narration 严格控制在要求长度内；问句以问号结尾，其余句子以句号结尾。
9. hashtags 必须带 #，贴合内容，4 个左右，不使用浮夸话题。`;

  const newsLines = [
    `标题：${news.title}`,
    news.sourceLabel ? `来源：${news.sourceLabel}` : '',
    news.summary ? `简介：${news.summary}` : '',
  ].filter(Boolean);

  const user = `【新闻信息】
${newsLines.join('\n')}

${buildResearchBlock(research, 'zh')}【创作要求】
发布平台：${platformInfo.labels.zh}（${platformInfo.guidance.zh}）
目标时长：约 ${targetDuration} 秒
场景数量：共 ${sceneCount} 个场景（第 1 个 hook，最后 1 个 ending，中间 ${sceneCount - 2} 个 point/data 交替）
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
      "kind": "hook | point | data | ending",
      "badge": "Top screen label, 2-4 words, neutral (e.g. What Happened / Key Data)",
      "headline": "On-screen headline, 4-8 words (at most 48 characters), factual statement, no line breaks",
      "body": "Supporting on-screen line, 8-16 words, factual detail or key number",
      "highlight": "A 1-3 word phrase copied exactly from headline to highlight on screen",
      "narration": "Spoken voiceover, plain conversational briefing style, no numbering, no emoji, no parenthetical notes, statements end with a period and questions with a question mark (use the word range in the brief)"
    }
  ],
  "caption": "Post caption, 40-80 words, factual summary of the story and why it matters, no emoji, ends with one concrete question inviting discussion",
  "hashtags": ["#Topic1", "#Topic2", "#Topic3", "#Topic4"],
  "tips": "One publishing tip (timing, cover, pinned comment), under 20 words"
}
6. Structure: the first scene's kind must be hook (lead with the most important fact, a key number or a clear question within the first 3 seconds; no hype); the last scene's kind must be ending (measured takeaway plus one question for discussion), with headline at most 8 words and body at most 12 words; middle scenes alternate between point and data.
7. narration is the voiceover script; each scene is one or two short sentences. Together they form one smooth briefing: lead fact → what happened → key details / numbers → impact or debate → measured takeaway and question. headline and body are on-screen text that matches the narration without repeating it word-for-word.
8. Respect every length limit strictly; overflowing text breaks the vertical video layout.
9. Hashtags must start with #, be relevant, and number around four; avoid hype tags.`;

  const newsLines = [
    `Headline: ${news.title}`,
    news.sourceLabel ? `Source: ${news.sourceLabel}` : '',
    news.summary ? `Summary: ${news.summary}` : '',
  ].filter(Boolean);

  const user = `[STORY]
${newsLines.join('\n')}

${buildResearchBlock(research, 'en')}[CREATIVE BRIEF]
Platform: ${platformInfo.labels.en} (${platformInfo.guidance.en})
Target duration: about ${targetDuration} seconds
Scenes: ${sceneCount} scenes total (first scene hook, last scene ending, the ${sceneCount - 2} middle scenes alternate point and data)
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

function normalizeScript(raw, { news, platform, targetDuration, sceneCount, language }) {
  const limits = SCRIPT_LIMITS[language] || SCRIPT_LIMITS.zh;
  const clean = (value, maxLength) => cleanString(value, maxLength, language === 'en');
  const polishQuestion = (value) =>
    language === 'zh' ? String(value || '').replace(/([吗呢])\s*[。.]/g, '$1？') : String(value || '');
  if (!raw || typeof raw !== 'object') throw new Error(language === 'en' ? 'Script is not an object' : '脚本不是对象');
  const rawScenes = Array.isArray(raw.scenes) ? raw.scenes : [];
  if (!rawScenes.length) {
    throw new Error(language === 'en' ? 'Script has no scenes' : '脚本缺少 scenes');
  }

  const scenes = rawScenes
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
      return {
        kind: ['hook', 'point', 'data', 'ending'].includes(scene?.kind) ? scene.kind : 'point',
        badge,
        headline,
        body,
        highlight,
        narration: polishQuestion(narration || headline),
      };
    });

  if (scenes.length > sceneCount + 2) scenes.length = sceneCount + 2;
  if (scenes.length < 2) {
    throw new Error(language === 'en' ? 'Script has too few scenes' : '脚本场景数量不足');
  }

  scenes.forEach((scene, index) => {
    if (index === 0) scene.kind = 'hook';
    else if (index === scenes.length - 1) scene.kind = 'ending';
    else if (!['point', 'data'].includes(scene.kind)) scene.kind = index % 2 === 0 ? 'point' : 'data';
  });

  scenes.forEach((scene, index) => {
    if (scene.badge) return;
    if (language === 'en') {
      if (scene.kind === 'hook') scene.badge = 'Key Update';
      else if (scene.kind === 'ending') scene.badge = 'Takeaway';
      else if (scene.kind === 'data') scene.badge = 'Key Data';
      else scene.badge = `Point 0${index}`;
    } else if (scene.kind === 'hook') {
      scene.badge = '事件要点';
    } else if (scene.kind === 'ending') {
      scene.badge = '总结';
    } else if (scene.kind === 'data') {
      scene.badge = '关键数据';
    } else {
      scene.badge = `要点 0${index}`;
    }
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

  return {
    cover,
    title,
    scenes,
    caption,
    hashtags,
    tips,
    meta: { platform, targetDuration, sceneCount: scenes.length, language },
  };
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
    url: cleanString(newsInput.url, 500),
  };
  const platform = PLATFORMS[input.platform] ? input.platform : 'xiaohongshu';
  const targetDuration = pickDuration(input.targetDuration);
  const sceneCount = sceneCountForDuration(targetDuration);
  const extra = cleanString(input.extra, 300);

  let research = null;
  let researchError = null;
  try {
    const query = `${news.title} ${news.sourceLabel} latest details background explained`.trim();
    research = await webSearch(query, 5);
  } catch (err) {
    researchError = err.message;
  }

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
      const content = await chat(attemptMessages, {
        temperature: attempt === 0 ? 0.55 : 0.25,
        maxTokens: language === 'en' ? 2600 : 3200,
        search: false,
      });
      const raw = extractJsonObject(content);
      sawParseError = false;
      const script = normalizeScript(raw, { news, platform, targetDuration, sceneCount, language });
      const issues = findToneIssues(script, language);
      if (!issues.length) {
        return buildScriptResponse(script, {
          research,
          researchError,
          platform,
          targetDuration,
          language,
        });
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
    return buildScriptResponse(sanitized, {
      research,
      researchError,
      platform,
      targetDuration,
      language,
      toneSanitized: true,
    });
  }
  throw new Error(
    language === 'en'
      ? `Script generation failed: ${lastError?.message || 'unknown error'}`
      : `脚本生成失败：${lastError?.message || '未知错误'}`,
  );
}
