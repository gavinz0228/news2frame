import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from './paths.js';

export { DATA_DIR };
export const SETTINGS_FILE = process.env.NEWS2FRAME_SETTINGS_FILE
  ? path.resolve(process.env.NEWS2FRAME_SETTINGS_FILE)
  : path.join(DATA_DIR, 'settings.json');

const LLM_PROVIDERS = ['bailian', 'openai', 'openrouter', 'deepseek', 'anthropic', 'gemini', 'xai', 'groq', 'mistral', 'ollama', 'custom'];
const TTS_PROVIDERS = ['bailian', 'openai', 'elevenlabs', 'edge', 'fishaudio', 'piper', 'cosyvoice', 'local'];
const SEARCH_PROVIDERS = ['auto', 'none', 'bailian', 'openai', 'anthropic', 'openrouter'];
const TOPIC_CATEGORIES = ['open', 'local', 'benchmark', 'ai', 'hardware', 'software', 'business', 'science'];
const FONTS = ['sans', 'serif'];
const BGM_PRESETS = ['none', 'tech-pulse', 'calm-pad', 'minimal-beat'];
const DURATIONS = [30, 45, 60];

// Tool binaries: settings value wins, then the env var, then the default.
export const TOOL_ENV = {
  blBin: 'BL_BIN',
  hyperframesBin: 'HYPERFRAMES_BIN',
  ffmpegBin: 'FFMPEG_BIN',
  ffprobeBin: 'FFPROBE_BIN',
  edgeTtsBin: 'EDGE_TTS_BIN',
  pythonBin: 'PYTHON_BIN',
};
const TOOL_DEFAULTS = {
  blBin: 'bl',
  hyperframesBin: 'hyperframes',
  ffmpegBin: 'ffmpeg',
  ffprobeBin: 'ffprobe',
  edgeTtsBin: 'edge-tts',
  pythonBin: 'python3',
};

export const DEFAULT_SETTINGS = {
  llm: {
    provider: '',
    searchProvider: 'auto',
    models: {},
    baseUrls: {},
    keys: {},
    openRouterSiteUrl: '',
    openRouterTitle: '',
    anthropicVersion: '',
    anthropicBeta: '',
  },
  tools: {
    blBin: '',
    hyperframesBin: '',
    ffmpegBin: '',
    ffprobeBin: '',
    edgeTtsBin: '',
    pythonBin: '',
  },
  tts: {
    provider: '',
    models: {},
    baseUrls: {},
    keys: {},
    fallbackProvider: '',
    fallbackVoice: '',
    piperBin: '',
    piperModel: '',
    fishModel: '',
  },
  brand: {
    accentColor: '',
    secondaryColor: '',
    logoText: 'News2Frame',
    watermark: 'News2Frame',
    font: 'sans',
  },
  audio: {
    bgm: 'tech-pulse',
    sfx: true,
    bgmVolume: 0.18,
  },
  automation: {
    enabled: false,
    time: '08:00',
    count: 3,
    minScore: 55,
    categories: ['open', 'local', 'benchmark'],
    keywords: '',
    platform: 'xiaohongshu',
    duration: 45,
    language: 'en',
    voiceLanguage: 'en',
    voice: '',
    rate: 1,
    bilingual: false,
    bgm: 'tech-pulse',
    sfx: true,
    extra: '',
  },
  outputs: {
    keep: 12,
    concurrency: 0, // 0 = NEWS2FRAME_RENDER_CONCURRENCY, then 1
  },
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function str(value, max = 500) {
  return String(value ?? '').replace(/[\u200b-\u200f\ufeff]/g, '').trim().slice(0, max);
}

export function normalizeHexColor(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw
      .slice(1)
      .split('')
      .map((c) => c + c)
      .join('')}`.toLowerCase();
  }
  return null;
}

function sanitizeMaps(raw, allowedKeys, maxLen = 500) {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [key, value] of Object.entries(raw)) {
    if (!allowedKeys.includes(key)) continue;
    const clean = str(value, maxLen);
    if (clean) out[key] = clean;
  }
  return out;
}

function sanitizeSettings(input) {
  const src = input && typeof input === 'object' ? input : {};
  const out = clone(DEFAULT_SETTINGS);

  const llm = src.llm && typeof src.llm === 'object' ? src.llm : {};
  out.llm.provider = LLM_PROVIDERS.includes(str(llm.provider, 30).toLowerCase()) ? str(llm.provider, 30).toLowerCase() : '';
  out.llm.searchProvider = SEARCH_PROVIDERS.includes(str(llm.searchProvider, 30).toLowerCase())
    ? str(llm.searchProvider, 30).toLowerCase()
    : 'auto';
  out.llm.models = sanitizeMaps(llm.models, LLM_PROVIDERS, 160);
  out.llm.baseUrls = sanitizeMaps(llm.baseUrls, LLM_PROVIDERS, 400);
  out.llm.keys = sanitizeMaps(llm.keys, LLM_PROVIDERS, 400);
  out.llm.openRouterSiteUrl = str(llm.openRouterSiteUrl, 400);
  out.llm.openRouterTitle = str(llm.openRouterTitle, 120);
  out.llm.anthropicVersion = str(llm.anthropicVersion, 60);
  out.llm.anthropicBeta = str(llm.anthropicBeta, 120);

  const tools = src.tools && typeof src.tools === 'object' ? src.tools : {};
  for (const key of Object.keys(TOOL_ENV)) {
    out.tools[key] = str(tools[key], 500);
  }

  const tts = src.tts && typeof src.tts === 'object' ? src.tts : {};
  out.tts.provider = TTS_PROVIDERS.includes(str(tts.provider, 30).toLowerCase()) ? str(tts.provider, 30).toLowerCase() : '';
  out.tts.models = sanitizeMaps(tts.models, TTS_PROVIDERS, 160);
  out.tts.baseUrls = sanitizeMaps(tts.baseUrls, TTS_PROVIDERS, 400);
  out.tts.keys = sanitizeMaps(tts.keys, TTS_PROVIDERS, 400);
  out.tts.fallbackProvider = TTS_PROVIDERS.includes(str(tts.fallbackProvider, 30).toLowerCase())
    ? str(tts.fallbackProvider, 30).toLowerCase()
    : '';
  out.tts.fallbackVoice = str(tts.fallbackVoice, 120);
  out.tts.piperBin = str(tts.piperBin, 300);
  out.tts.piperModel = str(tts.piperModel, 500);
  out.tts.fishModel = str(tts.fishModel, 120);

  const brand = src.brand && typeof src.brand === 'object' ? src.brand : {};
  out.brand.accentColor = normalizeHexColor(brand.accentColor) ?? '';
  out.brand.secondaryColor = normalizeHexColor(brand.secondaryColor) ?? '';
  out.brand.logoText = str(brand.logoText, 40) || DEFAULT_SETTINGS.brand.logoText;
  out.brand.watermark = str(brand.watermark, 60);
  out.brand.font = FONTS.includes(str(brand.font, 20).toLowerCase()) ? str(brand.font, 20).toLowerCase() : 'sans';

  const audio = src.audio && typeof src.audio === 'object' ? src.audio : {};
  out.audio.bgm = BGM_PRESETS.includes(str(audio.bgm, 30)) ? str(audio.bgm, 30) : DEFAULT_SETTINGS.audio.bgm;
  out.audio.sfx = audio.sfx === undefined ? DEFAULT_SETTINGS.audio.sfx : Boolean(audio.sfx);
  const vol = Number(audio.bgmVolume);
  out.audio.bgmVolume = Number.isFinite(vol) ? Math.min(0.5, Math.max(0.05, Math.round(vol * 100) / 100)) : DEFAULT_SETTINGS.audio.bgmVolume;

  const auto = src.automation && typeof src.automation === 'object' ? src.automation : {};
  const dm = DEFAULT_SETTINGS.automation;
  out.automation.enabled = Boolean(auto.enabled);
  out.automation.time = /^([01]\d|2[0-3]):[0-5]\d$/.test(str(auto.time, 5)) ? str(auto.time, 5) : dm.time;
  const count = Math.round(Number(auto.count));
  out.automation.count = Number.isFinite(count) ? Math.min(10, Math.max(1, count)) : dm.count;
  const minScore = Math.round(Number(auto.minScore));
  out.automation.minScore = Number.isFinite(minScore) ? Math.min(100, Math.max(0, minScore)) : dm.minScore;
  out.automation.categories = Array.isArray(auto.categories)
    ? [...new Set(auto.categories.map((item) => str(item, 20).toLowerCase()).filter((item) => TOPIC_CATEGORIES.includes(item)))]
    : [...dm.categories];
  out.automation.keywords = str(auto.keywords, 200);
  out.automation.platform = ['xiaohongshu', 'douyin', 'youtube'].includes(str(auto.platform, 30)) ? str(auto.platform, 30) : dm.platform;
  out.automation.duration = DURATIONS.includes(Number(auto.duration)) ? Number(auto.duration) : dm.duration;
  out.automation.language = ['zh', 'en'].includes(str(auto.language, 5)) ? str(auto.language, 5) : dm.language;
  out.automation.voiceLanguage = ['zh', 'en'].includes(str(auto.voiceLanguage, 5)) ? str(auto.voiceLanguage, 5) : dm.voiceLanguage;
  out.automation.voice = str(auto.voice, 160);
  const rate = Number(auto.rate ?? dm.rate);
  out.automation.rate = Number.isFinite(rate) ? Math.min(1.4, Math.max(0.7, Math.round(rate * 100) / 100)) : dm.rate;
  out.automation.bilingual = Boolean(auto.bilingual);
  out.automation.bgm = BGM_PRESETS.includes(str(auto.bgm, 30)) ? str(auto.bgm, 30) : dm.bgm;
  out.automation.sfx = auto.sfx === undefined ? dm.sfx : Boolean(auto.sfx);
  out.automation.extra = str(auto.extra, 300);

  const outputs = src.outputs && typeof src.outputs === 'object' ? src.outputs : {};
  const keep = Math.round(Number(outputs.keep));
  out.outputs.keep = Number.isFinite(keep) ? Math.min(200, Math.max(1, keep)) : DEFAULT_SETTINGS.outputs.keep;
  const concurrency = Math.round(Number(outputs.concurrency));
  out.outputs.concurrency = Number.isFinite(concurrency) ? Math.min(4, Math.max(0, concurrency)) : 0;

  return out;
}

function readDiskSettings() {
  let text;
  try {
    text = fs.readFileSync(SETTINGS_FILE, 'utf8');
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(`[settings] 无法读取 ${SETTINGS_FILE}：${err.message}`);
    return clone(DEFAULT_SETTINGS);
  }
  try {
    fs.chmodSync(SETTINGS_FILE, 0o600); // tighten files written by older versions
  } catch {
    // e.g. a volume that does not support permissions
  }
  try {
    return sanitizeSettings(JSON.parse(text));
  } catch (err) {
    // Keep a copy: the next save would otherwise overwrite the stored API keys.
    const backup = `${SETTINGS_FILE}.corrupt-${Date.now()}`;
    try {
      fs.writeFileSync(backup, text, { mode: 0o600 });
      console.error(`[settings] 设置文件已损坏（${err.message}），已备份到 ${backup}，本次使用默认设置`);
    } catch (copyErr) {
      console.error(`[settings] 设置文件已损坏且备份失败：${copyErr.message}`);
    }
    return clone(DEFAULT_SETTINGS);
  }
}

let cached = readDiskSettings();

export function getStoredSettings() {
  return cached;
}

function writeSettings(settings) {
  fs.mkdirSync(path.dirname(SETTINGS_FILE), { recursive: true });
  const tmp = `${SETTINGS_FILE}.${process.pid}.tmp`;
  // The file holds API keys: owner read/write only.
  fs.writeFileSync(tmp, JSON.stringify(settings, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmp, SETTINGS_FILE);
}

function applyLlmDraft(current, draft) {
  if (!draft || typeof draft !== 'object') return current;
  const next = clone(current);
  const providerRaw = str(draft.provider, 30).toLowerCase();
  const provider = LLM_PROVIDERS.includes(providerRaw) ? providerRaw : next.llm.provider;
  if (providerRaw && LLM_PROVIDERS.includes(providerRaw)) next.llm.provider = providerRaw;
  if (provider) {
    if (draft.model !== undefined) {
      const model = str(draft.model, 160);
      if (model) next.llm.models[provider] = model;
      else delete next.llm.models[provider];
    }
    if (draft.baseUrl !== undefined) {
      const baseUrl = str(draft.baseUrl, 400);
      if (baseUrl) next.llm.baseUrls[provider] = baseUrl;
      else delete next.llm.baseUrls[provider];
    }
    if (draft.apiKey === null) delete next.llm.keys[provider];
    else if (typeof draft.apiKey === 'string' && draft.apiKey.trim()) next.llm.keys[provider] = draft.apiKey.trim();
  }
  if (draft.searchProvider !== undefined && SEARCH_PROVIDERS.includes(str(draft.searchProvider, 30))) {
    next.llm.searchProvider = str(draft.searchProvider, 30);
  }
  for (const key of ['openRouterSiteUrl', 'openRouterTitle', 'anthropicVersion', 'anthropicBeta']) {
    if (draft[key] !== undefined) next.llm[key] = str(draft[key], key.includes('Title') || key.includes('Beta') ? 120 : 400);
  }
  return next;
}

function applyTtsDraft(current, draft) {
  if (!draft || typeof draft !== 'object') return current;
  const next = clone(current);
  const providerRaw = str(draft.provider, 30).toLowerCase();
  const provider = TTS_PROVIDERS.includes(providerRaw) ? providerRaw : next.tts.provider;
  if (providerRaw && TTS_PROVIDERS.includes(providerRaw)) next.tts.provider = providerRaw;
  if (provider) {
    if (draft.model !== undefined) {
      const model = str(draft.model, 160);
      if (model) next.tts.models[provider] = model;
      else delete next.tts.models[provider];
    }
    if (draft.baseUrl !== undefined) {
      const baseUrl = str(draft.baseUrl, 400);
      if (baseUrl) next.tts.baseUrls[provider] = baseUrl;
      else delete next.tts.baseUrls[provider];
    }
    if (draft.apiKey === null) delete next.tts.keys[provider];
    else if (typeof draft.apiKey === 'string' && draft.apiKey.trim()) next.tts.keys[provider] = draft.apiKey.trim();
  }
  if (draft.fallbackProvider !== undefined) {
    const fb = str(draft.fallbackProvider, 30).toLowerCase();
    next.tts.fallbackProvider = TTS_PROVIDERS.includes(fb) ? fb : '';
  }
  if (draft.fallbackVoice !== undefined) next.tts.fallbackVoice = str(draft.fallbackVoice, 120);
  if (draft.piperBin !== undefined) next.tts.piperBin = str(draft.piperBin, 300);
  if (draft.piperModel !== undefined) next.tts.piperModel = str(draft.piperModel, 500);
  if (draft.fishModel !== undefined) next.tts.fishModel = str(draft.fishModel, 120);
  return next;
}

export function updateSettings(patch = {}) {
  const next = clone(cached);
  if (patch.llm) {
    next.llm = applyLlmDraft(next, patch.llm).llm;
    if (patch.llm.resetKey && next.llm.provider) delete next.llm.keys[next.llm.provider];
  }
  if (patch.tts) {
    next.tts = applyTtsDraft(next, patch.tts).tts;
    if (patch.tts.resetKey && next.tts.provider) delete next.tts.keys[next.tts.provider];
  }
  if (patch.brand) {
    const mergedBrand = { ...next.brand, ...(patch.brand && typeof patch.brand === 'object' ? patch.brand : {}) };
    const cleanBrand = sanitizeSettings({ ...next, brand: mergedBrand }).brand;
    next.brand = cleanBrand;
  }
  if (patch.audio) {
    next.audio = sanitizeSettings({ ...next, audio: { ...next.audio, ...(patch.audio || {}) } }).audio;
  }
  if (patch.automation) {
    const mergedAutomation = { ...next.automation, ...(patch.automation || {}) };
    next.automation = sanitizeSettings({ ...next, automation: mergedAutomation }).automation;
  }
  if (patch.outputs) {
    next.outputs = sanitizeSettings({ ...next, outputs: { ...next.outputs, ...(patch.outputs || {}) } }).outputs;
  }
  if (patch.tools) {
    next.tools = sanitizeSettings({ ...next, tools: { ...next.tools, ...(patch.tools || {}) } }).tools;
  }
  cached = sanitizeSettings(next);
  writeSettings(cached);
  return cached;
}

export function reloadSettings() {
  cached = readDiskSettings();
  return cached;
}

export function getSettingsForDraft(draft = {}) {
  let next = clone(cached);
  if (draft.llm) next = applyLlmDraft(next, draft.llm);
  if (draft.tts) next = applyTtsDraft(next, draft.tts);
  return sanitizeSettings(next);
}

export function getSafeSettings() {
  const settings = cached;
  const selectedLlm = settings.llm.provider;
  const selectedTts = settings.tts.provider;
  return {
    llm: {
      provider: selectedLlm,
      searchProvider: settings.llm.searchProvider,
      model: selectedLlm ? settings.llm.models[selectedLlm] || '' : '',
      baseUrl: selectedLlm ? settings.llm.baseUrls[selectedLlm] || '' : '',
      keySet: Boolean(selectedLlm && settings.llm.keys[selectedLlm]),
      storedKeys: LLM_PROVIDERS.filter((id) => Boolean(settings.llm.keys[id])),
      openRouterSiteUrl: settings.llm.openRouterSiteUrl,
      openRouterTitle: settings.llm.openRouterTitle,
      anthropicVersion: settings.llm.anthropicVersion,
      anthropicBeta: settings.llm.anthropicBeta,
    },
    tools: settings.tools,
    tts: {
      provider: selectedTts,
      model: selectedTts ? settings.tts.models[selectedTts] || '' : '',
      baseUrl: selectedTts ? settings.tts.baseUrls[selectedTts] || '' : '',
      keySet: Boolean(selectedTts && settings.tts.keys[selectedTts]),
      storedKeys: TTS_PROVIDERS.filter((id) => Boolean(settings.tts.keys[id])),
      fallbackProvider: settings.tts.fallbackProvider,
      fallbackVoice: settings.tts.fallbackVoice,
      piperBin: settings.tts.piperBin,
      piperModel: settings.tts.piperModel,
      fishModel: settings.tts.fishModel,
    },
    brand: settings.brand,
    audio: settings.audio,
    automation: settings.automation,
    outputs: settings.outputs,
  };
}

export function getSettingsMetadata() {
  return {
    llmProviders: LLM_PROVIDERS,
    ttsProviders: TTS_PROVIDERS,
    searchProviders: SEARCH_PROVIDERS,
    topicCategories: TOPIC_CATEGORIES,
    fonts: FONTS,
    bgmPresets: BGM_PRESETS,
    durations: DURATIONS,
    tools: Object.keys(TOOL_ENV).map((key) => ({
      id: key,
      env: TOOL_ENV[key],
      default: TOOL_DEFAULTS[key],
    })),
  };
}

// Resolve a tool binary: saved UI setting wins, then the env var, then the default.
export function resolveTool(key, env = process.env) {
  const stored = clean(cached.tools?.[key]);
  if (stored) return stored;
  const fromEnv = clean(env[TOOL_ENV[key] || '']);
  if (fromEnv) return fromEnv;
  return TOOL_DEFAULTS[key] || key;
}

function clean(value) {
  return String(value ?? '').trim();
}

export function resetSettingsSection(section) {
  if (!(section in DEFAULT_SETTINGS)) return cached;
  const next = clone(cached);
  next[section] = clone(DEFAULT_SETTINGS[section]);
  cached = sanitizeSettings(next);
  writeSettings(cached);
  return cached;
}

export { LLM_PROVIDERS, TTS_PROVIDERS, SEARCH_PROVIDERS, BGM_PRESETS, TOPIC_CATEGORIES };
