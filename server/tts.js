import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { createHash, randomBytes } from 'node:crypto';
import { blJson, parseLooseJson, runBl } from './bl.js';
import { runCommand } from './proc.js';
import { DATA_DIR, getStoredSettings, getSettingsForDraft, resolveTool } from './settings.js';

const PREVIEW_DIR = process.env.NEWS2FRAME_PREVIEW_DIR || path.join(DATA_DIR, 'previews');
const CUSTOM_VOICES_FILE = process.env.NEWS2FRAME_CUSTOM_VOICES_FILE || path.join(DATA_DIR, 'custom-voices.json');
const VOICES_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DEFAULT_MIN_BYTES = 1000;

export const TTS_CATALOG = {
  bailian: {
    label: 'Alibaba Cloud Bailian',
    defaultModel: 'qwen-audio-3.1-tts-flash',
    modelEnv: 'BL_TTS_MODEL',
    baseUrlEnv: 'BL_BASE_URL',
    apiKeyEnv: null,
    needsKey: false,
    clone: true,
    dynamicVoices: true,
    languages: 'zh+en',
  },
  openai: {
    label: 'OpenAI TTS',
    defaultModel: 'gpt-4o-mini-tts',
    modelEnv: 'OPENAI_TTS_MODEL',
    baseUrlEnv: 'OPENAI_TTS_BASE_URL',
    apiKeyEnv: 'OPENAI_API_KEY',
    defaultBaseUrl: 'https://api.openai.com/v1',
    needsKey: true,
    clone: false,
    dynamicVoices: false,
    languages: 'multilingual',
  },
  elevenlabs: {
    label: 'ElevenLabs',
    defaultModel: 'eleven_multilingual_v2',
    modelEnv: 'ELEVENLABS_TTS_MODEL',
    baseUrlEnv: 'ELEVENLABS_BASE_URL',
    apiKeyEnv: 'ELEVENLABS_API_KEY',
    defaultBaseUrl: 'https://api.elevenlabs.io',
    needsKey: true,
    clone: true,
    dynamicVoices: true,
    languages: 'multilingual',
  },
  edge: {
    label: 'Microsoft Edge TTS (local CLI)',
    defaultModel: '',
    modelEnv: '',
    baseUrlEnv: '',
    apiKeyEnv: '',
    defaultBaseUrl: '',
    needsKey: false,
    clone: false,
    dynamicVoices: false,
    languages: 'zh+en',
  },
  fishaudio: {
    label: 'Fish Audio',
    defaultModel: 's1',
    modelEnv: 'FISH_AUDIO_MODEL',
    baseUrlEnv: 'FISH_AUDIO_BASE_URL',
    apiKeyEnv: 'FISH_AUDIO_API_KEY',
    defaultBaseUrl: 'https://api.fish.audio',
    needsKey: true,
    clone: true,
    dynamicVoices: true,
    languages: 'multilingual',
  },
  piper: {
    label: 'Piper (local CLI)',
    defaultModel: '',
    modelEnv: 'PIPER_MODEL',
    baseUrlEnv: '',
    apiKeyEnv: '',
    defaultBaseUrl: '',
    needsKey: false,
    clone: false,
    dynamicVoices: true,
    languages: 'zh+en',
  },
  cosyvoice: {
    label: 'CosyVoice (local OpenAI-compatible TTS)',
    defaultModel: 'cosyvoice',
    modelEnv: 'COSYVOICE_MODEL',
    baseUrlEnv: 'COSYVOICE_BASE_URL',
    apiKeyEnv: 'COSYVOICE_API_KEY',
    defaultBaseUrl: 'http://127.0.0.1:50000/v1',
    needsKey: false,
    clone: true,
    dynamicVoices: true,
    languages: 'zh+en',
  },
  local: {
    label: 'Local OpenAI-compatible TTS (Piper/Kokoro/Speaches)',
    defaultModel: 'tts-1',
    modelEnv: 'LOCAL_TTS_MODEL',
    baseUrlEnv: 'LOCAL_TTS_BASE_URL',
    apiKeyEnv: 'LOCAL_TTS_API_KEY',
    defaultBaseUrl: 'http://127.0.0.1:8880/v1',
    needsKey: false,
    clone: true,
    dynamicVoices: true,
    languages: 'zh+en',
  },
};

const TTS_ALIASES = {
  bailian: 'bailian',
  dashscope: 'bailian',
  aliyun: 'bailian',
  alibaba: 'bailian',
  openai: 'openai',
  'open-ai': 'openai',
  elevenlabs: 'elevenlabs',
  eleven: 'elevenlabs',
  'eleven-labs': 'elevenlabs',
  edge: 'edge',
  'edge-tts': 'edge',
  edgetts: 'edge',
  fishaudio: 'fishaudio',
  fish: 'fishaudio',
  'fish-audio': 'fishaudio',
  'fish_audio': 'fishaudio',
  piper: 'piper',
  cosyvoice: 'cosyvoice',
  'cosy-voice': 'cosyvoice',
  local: 'local',
  'local-openai': 'local',
  'openai-compatible': 'local',
  'local-tts': 'local',
};

const STATIC_VOICES = {
  openai: [
    { id: 'alloy', name: 'Alloy', desc: 'Neutral, balanced' },
    { id: 'ash', name: 'Ash', desc: 'Calm, direct' },
    { id: 'ballad', name: 'Ballad', desc: 'Warm storytelling' },
    { id: 'coral', name: 'Coral', desc: 'Clear, friendly' },
    { id: 'echo', name: 'Echo', desc: 'Steady male' },
    { id: 'fable', name: 'Fable', desc: 'Expressive narration' },
    { id: 'nova', name: 'Nova', desc: 'Bright female' },
    { id: 'onyx', name: 'Onyx', desc: 'Deep male' },
    { id: 'sage', name: 'Sage', desc: 'Measured female' },
    { id: 'shimmer', name: 'Shimmer', desc: 'Soft female' },
    { id: 'verse', name: 'Verse', desc: 'Conversational male' },
  ],
  elevenlabs: [
    { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel', desc: 'Calm female' },
    { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Bella', desc: 'Soft female' },
    { id: 'ErXwobaYiN019PkySvjV', name: 'Antoni', desc: 'Well-rounded male' },
    { id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh', desc: 'Deep male' },
    { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George', desc: 'Warm male' },
  ],
  edge: [
    { id: 'zh-CN-XiaoxiaoNeural', name: 'Xiaoxiao', desc: 'Mandarin female', lang: '中文（普通话）' },
    { id: 'zh-CN-YunxiNeural', name: 'Yunxi', desc: 'Mandarin male', lang: '中文（普通话）' },
    { id: 'zh-CN-XiaoyiNeural', name: 'Xiaoyi', desc: 'Mandarin female', lang: '中文（普通话）' },
    { id: 'zh-CN-YunjianNeural', name: 'Yunjian', desc: 'Mandarin male', lang: '中文（普通话）' },
    { id: 'en-US-AriaNeural', name: 'Aria', desc: 'US English female', lang: 'English (US)' },
    { id: 'en-US-GuyNeural', name: 'Guy', desc: 'US English male', lang: 'English (US)' },
    { id: 'en-US-JennyNeural', name: 'Jenny', desc: 'US English female', lang: 'English (US)' },
    { id: 'en-US-AndrewNeural', name: 'Andrew', desc: 'US English male', lang: 'English (US)' },
    { id: 'en-GB-SoniaNeural', name: 'Sonia', desc: 'UK English female', lang: 'English (UK)' },
  ],
  fishaudio: [{ id: 'default', name: 'Fish Audio default', desc: 'Default Fish Audio voice' }],
  cosyvoice: [
    { id: '中文女', name: '中文女', desc: 'Mandarin female', lang: '中文' },
    { id: '中文男', name: '中文男', desc: 'Mandarin male', lang: '中文' },
    { id: '英文女', name: '英文女', desc: 'English female', lang: '英文' },
    { id: '英文男', name: '英文男', desc: 'English male', lang: '英文' },
    { id: '粤语女', name: '粤语女', desc: 'Cantonese female', lang: '中文' },
    { id: '日语女', name: '日语女', desc: 'Japanese female', lang: '日语' },
  ],
  local: [
    { id: 'default', name: 'Default voice', desc: 'Server default voice' },
    { id: 'alloy', name: 'Alloy', desc: 'Neutral, balanced' },
    { id: 'nova', name: 'Nova', desc: 'Bright female' },
    { id: 'echo', name: 'Echo', desc: 'Steady male' },
  ],
  piper: [],
  bailian: [],
};

const FALLBACK_VOICES = {
  bailian: '',
  openai: 'alloy',
  elevenlabs: '21m00Tcm4TlvDq8ikWAM',
  edge: 'en-US-AriaNeural',
  fishaudio: 'default',
  cosyvoice: '',
  local: 'default',
  piper: '',
};

const voicesMemo = new Map();

function clean(value) {
  return String(value ?? '').trim();
}

function normalizeTtsProviderName(value) {
  const raw = clean(value).toLowerCase();
  if (!raw) return '';
  const key = TTS_ALIASES[raw];
  if (!key) {
    throw new Error(
      `Unsupported TTS provider "${clean(value)}". Supported values: ${Object.keys(TTS_CATALOG).join(', ')}.`,
    );
  }
  return key;
}

function clampRate(rate) {
  const n = Number(rate);
  if (!Number.isFinite(n)) return 1;
  return Math.min(1.5, Math.max(0.6, Math.round(n * 100) / 100));
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function sanitizeVoiceId(voice) {
  const id = clean(voice);
  if (!id || id.length > 140 || !/^[A-Za-z0-9_.:@+\-\u4e00-\u9fff ]+$/.test(id)) {
    throw new Error('Invalid TTS voice ID');
  }
  return id;
}

function sanitizeRawVoice(voice) {
  const id = clean(voice);
  if (!id || id.length > 120 || !/^[A-Za-z0-9_.:@+\-\u4e00-\u9fff ]+$/.test(id)) {
    throw new Error('Invalid TTS voice ID');
  }
  return id;
}

export function resolveTtsConfig({ provider: providerOverride = '', env = process.env, draft = null } = {}) {
  const settings = draft ? getSettingsForDraft({ tts: draft }) : getStoredSettings();
  const requested = providerOverride || clean(settings.tts.provider) || clean(env.TTS_PROVIDER) || 'bailian';
  const provider = providerOverride
    ? normalizeTtsProviderName(providerOverride)
    : normalizeTtsProviderName(requested);
  const spec = TTS_CATALOG[provider];
  const storedModel = clean(settings.tts.models?.[provider]);
  const storedBase = clean(settings.tts.baseUrls?.[provider]);
  const storedKey = clean(settings.tts.keys?.[provider]);

  let model = storedModel || clean(spec.modelEnv ? env[spec.modelEnv] : '') || spec.defaultModel;
  if (provider === 'fishaudio' && clean(settings.tts.fishModel)) model = storedModel || clean(env.FISH_AUDIO_MODEL) || clean(settings.tts.fishModel) || spec.defaultModel;
  if (provider === 'piper') {
    model = storedModel || clean(env.PIPER_MODEL) || clean(settings.tts.piperModel);
  }
  const baseUrl = (storedBase || clean(spec.baseUrlEnv ? env[spec.baseUrlEnv] : '') || spec.defaultBaseUrl || '').replace(/\/+$/, '');
  let apiKey = storedKey || clean(spec.apiKeyEnv ? env[spec.apiKeyEnv] : '') || '';
  if (!apiKey && provider === 'openai' && env.OPENAI_API_KEY) apiKey = clean(env.OPENAI_API_KEY);
  if (!apiKey && provider === 'local' && env.OPENAI_API_KEY) apiKey = clean(env.OPENAI_API_KEY);
  if (!apiKey && !spec.needsKey) apiKey = 'local';

  const fallbackProvider = normalizeTtsProviderName(clean(settings.tts.fallbackProvider));
  const fallbackVoice = clean(settings.tts.fallbackVoice);
  const piperBin = clean(settings.tts.piperBin) || clean(env.PIPER_BIN) || 'piper';
  return {
    provider,
    providerLabel: spec.label,
    model,
    baseUrl,
    apiKey,
    fallbackProvider: fallbackProvider && fallbackProvider !== provider ? fallbackProvider : '',
    fallbackVoice,
    piperBin,
    needsKey: spec.needsKey,
  };
}

export function getTtsInfo() {
  try {
    const cfg = resolveTtsConfig();
    return {
      configured: true,
      provider: cfg.provider,
      label: cfg.providerLabel,
      model: cfg.model || (cfg.provider === 'edge' ? 'edge-tts' : ''),
      fallbackProvider: cfg.fallbackProvider || null,
    };
  } catch (err) {
    return { configured: false, error: err.message };
  }
}

export function getTtsCatalog() {
  return Object.entries(TTS_CATALOG).map(([id, spec]) => ({
    id,
    label: spec.label,
    defaultModel: spec.defaultModel,
    modelEnv: spec.modelEnv,
    baseUrlEnv: spec.baseUrlEnv,
    apiKeyEnv: spec.apiKeyEnv,
    defaultBaseUrl: spec.defaultBaseUrl || '',
    needsKey: spec.needsKey,
    clone: spec.clone,
    dynamicVoices: spec.dynamicVoices,
    languages: spec.languages,
  }));
}

function langFlags(entry) {
  const lang = clean(entry.lang);
  const name = clean(entry.name);
  const desc = clean(entry.desc);
  const hay = `${lang} ${name} ${desc}`;
  const explicitZh = /中文|普通话|chinese|mandarin|zh|cantonese|粤语/i.test(hay);
  const explicitEn = /英文|英语|english|\ben\b|en-us|en-gb/i.test(hay);
  const provider = clean(entry.provider);
  let chinese = explicitZh;
  let english = explicitEn;
  if (!chinese && !english) {
    if (provider === 'bailian') {
      chinese = /[\u4e00-\u9fff]/.test(name) || /chinese|zh/i.test(lang);
      english = /english|\ben\b/i.test(lang) || /\b(emily|eric|abby|andy|jennifer|david|jane)\b/i.test(name);
    } else {
      chinese = true;
      english = true;
    }
  }
  return { chinese, english };
}

function makeVoice(provider, entry, { cloned = false, namespaced = true } = {}) {
  const rawId = sanitizeRawVoice(entry.id || entry.voice || entry.voice_id || entry.name);
  if (!rawId) return null;
  const base = {
    rawId,
    id: namespaced ? `${provider}::${rawId}` : rawId,
    provider,
    name: clean(entry.name || rawId) || rawId,
    desc: clean(entry.desc || entry.description || ''),
    lang: clean(entry.lang || ''),
    cloned,
  };
  return { ...base, ...langFlags(base) };
}

async function readCustomVoices() {
  try {
    const raw = JSON.parse(await fs.readFile(CUSTOM_VOICES_FILE, 'utf8'));
    return Array.isArray(raw) ? raw : Array.isArray(raw?.voices) ? raw.voices : [];
  } catch {
    return [];
  }
}

async function writeCustomVoices(list) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${CUSTOM_VOICES_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(list, null, 2), 'utf8');
  await fs.rename(tmp, CUSTOM_VOICES_FILE);
}

function normalizeCustomVoice(entry) {
  if (!entry || !entry.id || !entry.provider || !entry.providerVoiceId) return null;
  const base = {
    id: entry.id,
    rawId: entry.id,
    provider: entry.provider,
    providerVoiceId: entry.providerVoiceId,
    model: entry.model || '',
    name: entry.name || entry.id,
    desc: entry.desc || 'Cloned voice',
    lang: entry.lang || '',
    cloned: true,
  };
  return {
    ...base,
    id: `clone::${entry.id}`,
    ...langFlags({ ...base, provider: entry.provider }),
  };
}

async function fetchJson(url, { method = 'GET', headers = {}, body, timeoutMs = 30000, providerLabel = 'TTS' } = {}) {
  let res;
  try {
    res = await fetch(url, { method, headers, body, signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') throw new Error(`${providerLabel} request timed out.`);
    throw new Error(`Could not reach ${providerLabel}: ${err?.message || 'network error'}`);
  }
  const raw = await res.text();
  let data = null;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const message =
      (typeof data?.error === 'string' ? data.error : data?.error?.message) ||
      data?.message ||
      data?.detail ||
      String(raw).replace(/\s+/g, ' ').slice(0, 240);
    throw new Error(`${providerLabel} API request failed (${res.status}): ${message}`);
  }
  return data || {};
}

async function fetchAudioBuffer(url, { method = 'POST', headers, body, timeoutMs = 180000, providerLabel = 'TTS' }) {
  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') throw new Error(`${providerLabel} audio request timed out.`);
    throw new Error(`Could not reach ${providerLabel}: ${err?.message || 'network error'}`);
  }
  if (!res.ok) {
    const raw = await res.text().catch(() => '');
    let data = null;
    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      data = null;
    }
    const message =
      (typeof data?.error === 'string' ? data.error : data?.error?.message) ||
      data?.message ||
      data?.detail ||
      String(raw).replace(/\s+/g, ' ').slice(0, 240);
    throw new Error(`${providerLabel} API request failed (${res.status}): ${message}`);
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length < DEFAULT_MIN_BYTES) throw new Error(`${providerLabel} returned an empty or too-small audio file`);
  return { buffer, contentType: res.headers.get('content-type') || '' };
}

async function writeBufferAtomic(out, buffer) {
  await fs.mkdir(path.dirname(out), { recursive: true });
  const tmp = `${out}.${process.pid}.${randomBytes(2).toString('hex')}.tmp`;
  await fs.writeFile(tmp, buffer);
  await fs.rename(tmp, out);
}

async function ensureAudioFile(out, minBytes = DEFAULT_MIN_BYTES) {
  const stat = await fs.stat(out).catch(() => null);
  if (!stat || stat.size < minBytes) throw new Error('Generated audio file is missing or too small');
  return out;
}

async function convertToMp3(input, output) {
  await runCommand(resolveTool('ffmpegBin'), ['-y', '-i', input, '-vn', '-codec:a', 'libmp3lame', '-b:a', '128k', output], {
    timeoutMs: 45000,
  });
  return ensureAudioFile(output);
}

async function loadDynamicVoices(provider, cfg, { force = false } = {}) {
  // Keyed on the connection details so a changed key, URL or model takes effect at once.
  const memoKey = JSON.stringify([provider, cfg.model, cfg.baseUrl, cfg.apiKey]);
  const memo = voicesMemo.get(memoKey);
  if (!force && memo && Date.now() - memo.at < VOICES_TTL_MS) return memo.payload;

  if (provider === 'openai') {
    return { model: cfg.model || TTS_CATALOG.openai.defaultModel, voices: STATIC_VOICES.openai.map((entry) => makeVoice(provider, entry)) };
  }

  if (provider === 'bailian') {
    const diskFile = path.join(DATA_DIR, 'voices-bailian.json');
    let disk = null;
    try {
      disk = JSON.parse(await fs.readFile(diskFile, 'utf8'));
    } catch {
      disk = null;
    }
    if (!force && disk?.model === cfg.model && Array.isArray(disk?.payload?.voices) && Date.now() - disk.at < VOICES_TTL_MS) {
      const payload = { model: disk.payload.model || cfg.model, voices: disk.payload.voices };
      voicesMemo.set(memoKey, { at: disk.at, payload });
      return payload;
    }
    try {
      const data = await blJson(['speech', 'synthesize', '--list-voices', '--model', cfg.model], { timeoutMs: 60000 });
      const raw = Array.isArray(data?.voices) ? data.voices : [];
      const voices = raw
        .map((entry) => {
          const rawId = clean(entry?.voice || entry?.id);
          if (!rawId) return null;
          const lang = clean(entry?.lang || '');
          return makeVoice('bailian', {
            id: rawId,
            name: clean(entry?.name) || rawId,
            desc: clean(entry?.desc),
            lang,
          });
        })
        .filter(Boolean);
      if (!voices.length) throw new Error('Voice list is empty');
      const payload = { model: data?.model || cfg.model, voices };
      voicesMemo.set(memoKey, { at: Date.now(), payload });
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(diskFile, JSON.stringify({ at: Date.now(), model: cfg.model, payload }, null, 2), 'utf8');
      return payload;
    } catch (err) {
      if (Array.isArray(disk?.payload?.voices) && disk.payload.voices.length) {
        return { ...disk.payload, stale: true, warning: err.message };
      }
      throw err;
    }
  }

  if (provider === 'elevenlabs') {
    if (!cfg.apiKey) return { model: cfg.model, voices: STATIC_VOICES.elevenlabs.map((v) => makeVoice(provider, v)) };
    try {
      const data = await fetchJson(`${cfg.baseUrl}/v1/voices`, {
        headers: { 'xi-api-key': cfg.apiKey, Accept: 'application/json' },
        timeoutMs: 20000,
        providerLabel: 'ElevenLabs',
      });
      const rows = Array.isArray(data?.voices) ? data.voices : [];
      const voices = rows
        .map((row) => {
          const labels = row.labels || {};
          const descParts = [labels.description, labels.gender, labels.accent, labels.age].filter(Boolean);
          return makeVoice(provider, {
            id: row.voice_id,
            name: row.name || row.voice_id,
            desc: descParts.join(' · '),
            lang: labels.language || labels.accent || '',
          });
        })
        .filter(Boolean);
      if (!voices.length) throw new Error('No voices returned');
      const payload = { model: cfg.model, voices };
      voicesMemo.set(memoKey, { at: Date.now(), payload });
      return payload;
    } catch (err) {
      const fallback = {
        model: cfg.model,
        voices: STATIC_VOICES.elevenlabs.map((v) => makeVoice(provider, v)),
        warning: `Using built-in ElevenLabs voices (${err.message})`,
      };
      return fallback;
    }
  }

  if (provider === 'edge') {
    return { model: cfg.model || 'edge-tts', voices: STATIC_VOICES.edge.map((v) => makeVoice(provider, v)) };
  }

  if (provider === 'fishaudio') {
    const fallbackVoices = () => STATIC_VOICES.fishaudio.map((v) => makeVoice(provider, v));
    if (!cfg.apiKey) return { model: cfg.model, voices: fallbackVoices(), warning: 'Fish Audio API key is not set' };
    try {
      const data = await fetchJson(`${cfg.baseUrl}/model?page_size=20&sort_by=task_count`, {
        headers: { Authorization: `Bearer ${cfg.apiKey}`, Accept: 'application/json' },
        timeoutMs: 20000,
        providerLabel: 'Fish Audio',
      });
      const rows = Array.isArray(data?.items) ? data.items : Array.isArray(data?.data) ? data.data : [];
      const voices = rows
        .map((row) => {
          const langs = Array.isArray(row.languages) ? row.languages.join('/') : row.language || '';
          return makeVoice(provider, {
            id: row._id || row.id,
            name: row.title || row.name || row._id,
            desc: row.description || '',
            lang: langs,
          });
        })
        .filter(Boolean);
      if (!voices.length) throw new Error('No Fish Audio voices returned');
      const payload = { model: cfg.model, voices };
      voicesMemo.set(memoKey, { at: Date.now(), payload });
      return payload;
    } catch (err) {
      return { model: cfg.model, voices: fallbackVoices(), warning: `Fish Audio voice list unavailable (${err.message})` };
    }
  }

  if (provider === 'piper') {
    const modelPath = clean(cfg.model);
    if (!modelPath) {
      return {
        model: '',
        voices: [],
        warning: 'Set a Piper .onnx model path in Settings or PIPER_MODEL to list voices.',
      };
    }
    let stat = null;
    try {
      stat = await fs.stat(modelPath);
    } catch {
      stat = null;
    }
    let fileNames = [];
    if (stat?.isDirectory()) {
      const files = await fs.readdir(modelPath);
      fileNames = files.filter((file) => file.endsWith('.onnx')).map((file) => path.join(modelPath, file));
      fileNames.sort();
    } else if (stat?.isFile()) {
      fileNames = [modelPath];
    } else {
      return { model: modelPath, voices: [], warning: `Piper model path not found: ${modelPath}` };
    }
    const voices = fileNames.map((file) => {
      const base = path.basename(file, '.onnx');
      return makeVoice(provider, { id: base, name: base, desc: 'Piper local model' });
    });
    return { model: modelPath, voices };
  }

  if (provider === 'cosyvoice') {
    try {
      const data = await fetchJson(`${cfg.baseUrl}/audio/voices`, {
        headers: cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {},
        timeoutMs: 6000,
        providerLabel: 'CosyVoice',
      });
      const rows = Array.isArray(data?.voices) ? data.voices : Array.isArray(data) ? data : [];
      const voices = rows
        .map((row) => (typeof row === 'string' ? { id: row, name: row } : { id: row?.id || row?.voice, name: row?.name || row?.id || row?.voice, desc: row?.desc || row?.description || '', lang: row?.lang || '' }))
        .map((row) => makeVoice(provider, row))
        .filter(Boolean);
      if (voices.length) return { model: cfg.model, voices };
    } catch {
      // fall back to built-in CosyVoice names
    }
    return { model: cfg.model, voices: STATIC_VOICES.cosyvoice.map((v) => makeVoice(provider, v)) };
  }

  if (provider === 'local') {
    const fallbackVoices = () => STATIC_VOICES.local.map((v) => makeVoice(provider, v));
    const headers = cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {};
    for (const suffix of ['/audio/voices', '/voices', '/models']) {
      try {
        const data = await fetchJson(`${cfg.baseUrl}${suffix}`, { headers, timeoutMs: 6000, providerLabel: 'Local TTS' });
        const rows = Array.isArray(data?.voices)
          ? data.voices
          : Array.isArray(data?.data)
            ? data.data
            : Array.isArray(data)
              ? data
              : [];
        const voices = rows
          .map((row) => {
            if (typeof row === 'string') return makeVoice(provider, { id: row, name: row });
            return makeVoice(provider, {
              id: row?.id || row?.voice || row?.name,
              name: row?.name || row?.id,
              desc: row?.desc || row?.description || row?.owned_by || '',
              lang: row?.lang || row?.language || '',
            });
          })
          .filter(Boolean);
        if (voices.length) return { model: cfg.model, voices };
      } catch {
        // try next endpoint
      }
    }
    return { model: cfg.model, voices: fallbackVoices(), warning: 'Local TTS voice list unavailable; using defaults.' };
  }

  return { model: cfg.model, voices: [] };
}

export async function listVoices({ force = false, provider = '' } = {}) {
  const cfg = resolveTtsConfig({ provider });
  let payload;
  try {
    payload = await loadDynamicVoices(cfg.provider, cfg, { force });
  } catch (err) {
    const staticVoices = (STATIC_VOICES[cfg.provider] || []).map((entry) => makeVoice(cfg.provider, entry));
    if (staticVoices.length) {
      payload = { model: cfg.model, voices: staticVoices, warning: err.message };
    } else {
      return {
        provider: cfg.provider,
        providerLabel: cfg.providerLabel,
        model: cfg.model,
        voices: await customizationVoices({ includeAll: true }),
        warning: err.message,
      };
    }
  }
  const normalizedStored = await customizationVoices({});
  const clones = (await readCustomVoices()).map(normalizeCustomVoice).filter(Boolean);
  const providerClones = clones.filter((voice) => voice.provider === cfg.provider);
  const otherClones = clones.filter((voice) => voice.provider !== cfg.provider);
  const merged = [...(payload.voices || []), ...providerClones];
  const seen = new Set();
  const voices = [...merged, ...otherClones, ...normalizedStored].filter((voice) => {
    if (!voice || seen.has(voice.id)) return false;
    seen.add(voice.id);
    return true;
  });
  return {
    provider: cfg.provider,
    providerLabel: cfg.providerLabel,
    model: payload.model || cfg.model || '',
    voices,
    ...(payload.warning ? { warning: payload.warning } : {}),
    ...(payload.stale ? { stale: true } : {}),
  };
}

async function customizationVoices({ includeAll = false } = {}) {
  const list = (await readCustomVoices()).map(normalizeCustomVoice).filter(Boolean);
  return includeAll ? list : [];
}

export async function resolveVoice(voice) {
  const raw = sanitizeVoiceId(voice);
  if (raw.startsWith('clone::')) {
    const localId = raw.slice('clone::'.length);
    const customs = await readCustomVoices();
    const record = customs.find((item) => item.id === localId);
    if (!record) throw new Error('The selected cloned voice no longer exists.');
    return {
      provider: record.provider,
      voiceId: record.providerVoiceId,
      model: record.model || '',
      voice,
      custom: record,
    };
  }
  if (raw.includes('::')) {
    const [prefix, ...rest] = raw.split('::');
    const provider = normalizeTtsProviderName(prefix);
    return { provider, voiceId: sanitizeRawVoice(rest.join('::')), model: '', voice: raw };
  }
  const cfg = resolveTtsConfig();
  return { provider: cfg.provider, voiceId: sanitizeRawVoice(raw), model: '', voice: raw };
}

async function synthesizeBailian(cfg, { text, voiceId, rate, out, instruction, language }) {
  const textFile = `${out}.${process.pid}.txt`;
  await fs.mkdir(path.dirname(out), { recursive: true });
  await fs.writeFile(textFile, text, 'utf8');
  const args = [
    'speech',
    'synthesize',
    '--text-file',
    textFile,
    '--voice',
    voiceId,
    '--model',
    cfg.model,
    '--format',
    'mp3',
    '--language',
    language === 'en' ? 'en' : 'zh',
    '--rate',
    String(rate),
    '--out',
    out,
  ];
  if (instruction.trim()) args.push('--instruction', instruction.trim());
  let lastError = null;
  try {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        await runBl(args, { timeoutMs: 180000 });
        return await ensureAudioFile(out);
      } catch (err) {
        lastError = err;
        await fs.rm(out, { force: true }).catch(() => {});
        if (attempt === 0) await sleep(700);
      }
    }
    throw lastError;
  } finally {
    await fs.rm(textFile, { force: true }).catch(() => {});
  }
}

async function synthesizeOpenAiCompatible(cfg, { text, voiceId, rate, out, instruction, providerLabel, model }) {
  if (!cfg.apiKey) throw new Error(`${providerLabel} API key is missing. Add it in Settings or .env.`);
  if (!model) throw new Error(`${providerLabel} model is missing.`);
  const url = `${cfg.baseUrl}/audio/speech`;
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${cfg.apiKey}`,
  };
  const body = {
    model,
    voice: voiceId === 'default' ? undefined : voiceId,
    input: text,
    speed: Math.min(4, Math.max(0.25, rate)),
    response_format: 'mp3',
  };
  if (!body.voice) delete body.voice;
  if (instruction.trim() && /gpt-4o-mini-tts/i.test(model)) body.instructions = instruction.trim();
  const { buffer, contentType } = await fetchAudioBuffer(url, {
    headers,
    body: JSON.stringify(body),
    providerLabel,
  });
  if (/json/i.test(contentType)) throw new Error(`${providerLabel} returned JSON instead of audio`);
  await writeBufferAtomic(out, buffer);
  return ensureAudioFile(out);
}

async function synthesizeElevenLabs(cfg, { text, voiceId, rate, out, serviceModel }) {
  if (!cfg.apiKey) throw new Error('ElevenLabs API key is missing. Add it in Settings or .env.');
  const model = serviceModel || cfg.model || TTS_CATALOG.elevenlabs.defaultModel;
  const url = `${cfg.baseUrl}/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`;
  const headers = {
    'Content-Type': 'application/json',
    'xi-api-key': cfg.apiKey,
    Accept: 'audio/mpeg',
  };
  const body = {
    text,
    model_id: model,
    voice_settings: {
      stability: 0.45,
      similarity_boost: 0.75,
      style: 0.15,
      use_speaker_boost: true,
      speed: Math.min(1.2, Math.max(0.7, rate)),
    },
  };
  const { buffer } = await fetchAudioBuffer(url, {
    headers,
    body: JSON.stringify(body),
    providerLabel: 'ElevenLabs',
  });
  await writeBufferAtomic(out, buffer);
  return ensureAudioFile(out);
}

async function synthesizeEdge(cfg, { text, voiceId, rate, out }) {
  const pct = Math.round((rate - 1) * 100);
  const rateArg = `${pct >= 0 ? '+' : ''}${pct}%`;
  const bin = resolveTool('edgeTtsBin');
  const tmp = `${out}.${process.pid}.edge`;
  await fs.mkdir(path.dirname(out), { recursive: true });
  // `--text=` form: narration starting with "-" would otherwise be parsed as an option.
  const args = ['--voice', voiceId, `--rate=${rateArg}`, `--text=${text}`, '--write-media', tmp];
  let primaryError = null;
  try {
    await runCommand(bin, args, { timeoutMs: 60000 });
  } catch (err) {
    primaryError = err;
    try {
      const pyBin = resolveTool('pythonBin');
      await runCommand(pyBin, ['-m', 'edge_tts', ...args], { timeoutMs: 60000 });
      primaryError = null;
    } catch (err2) {
      await fs.rm(tmp, { force: true }).catch(() => {});
      throw new Error(
        `Edge TTS is not available (${primaryError.message}; ${err2.message}). Install it with "pip install edge-tts" or set EDGE_TTS_BIN.`,
      );
    }
  }
  try {
    await fs.stat(tmp);
    await convertToMp3(tmp, out);
  } finally {
    await fs.rm(tmp, { force: true }).catch(() => {});
  }
  return ensureAudioFile(out);
}

async function synthesizeFishAudio(cfg, { text, voiceId, rate, out, model, instruction }) {
  if (!cfg.apiKey) throw new Error('Fish Audio API key is missing. Add it in Settings or .env.');
  const fishModel = model || cfg.model || TTS_CATALOG.fishaudio.defaultModel;
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${cfg.apiKey}`,
    model: fishModel,
    Accept: 'audio/mpeg',
  };
  const body = {
    text,
    format: 'mp3',
    mp3_bitrate: 128,
    normalize: true,
    prosody: {
      speed: Math.min(1.5, Math.max(0.6, rate)),
      volume: 0,
    },
  };
  if (voiceId && voiceId !== 'default') body.reference_id = voiceId;
  if (instruction.trim()) body.instruction = instruction.trim();
  const { buffer } = await fetchAudioBuffer(`${cfg.baseUrl}/v1/tts`, {
    headers,
    body: JSON.stringify(body),
    providerLabel: 'Fish Audio',
  });
  await writeBufferAtomic(out, buffer);
  return ensureAudioFile(out);
}

async function synthesizePiper(cfg, { text, rate, out, voiceId }) {
  const bin = cfg.piperBin || 'piper';
  const modelPath = clean(cfg.model);
  if (!modelPath) {
    throw new Error('Piper model path is not configured. Set Settings → TTS → Piper model path or PIPER_MODEL.');
  }
  let filePath = modelPath;
  try {
    const stat = await fs.stat(modelPath);
    if (stat.isDirectory()) {
      const target = `${voiceId}.onnx`;
      const candidate = path.join(modelPath, target);
      if (fsSync.existsSync(candidate)) filePath = candidate;
      else {
        const files = (await fs.readdir(modelPath)).filter((f) => f.endsWith('.onnx')).sort();
        if (!files.length) throw new Error(`No .onnx models found in ${modelPath}`);
        filePath = path.join(modelPath, files[0]);
      }
    } else if (stat.isFile()) {
      filePath = modelPath;
    } else {
      throw new Error(`Piper model path not found: ${modelPath}`);
    }
  } catch (err) {
    throw new Error(`Piper model error: ${err.message}`);
  }
  const wav = `${out}.${process.pid}.wav`;
  await fs.mkdir(path.dirname(out), { recursive: true });
  try {
    await runCommand(bin, ['--model', filePath, '--output_file', wav, '--length_scale', String(1 / rate)], {
      input: text,
      timeoutMs: 120000,
    });
    await convertToMp3(wav, out);
  } finally {
    await fs.rm(wav, { force: true }).catch(() => {});
  }
  return ensureAudioFile(out);
}

async function synthesizeCosyVoice(cfg, { text, voiceId, rate, out, model, instruction }) {
  const cosyModel = model || cfg.model || TTS_CATALOG.cosyvoice.defaultModel;
  const headers = { 'Content-Type': 'application/json' };
  if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;
  const body = {
    model: cosyModel,
    input: text,
    voice: voiceId || undefined,
    speed: rate,
    response_format: 'mp3',
  };
  if (!body.voice) delete body.voice;
  if (instruction.trim()) body.instructions = instruction.trim();
  const { buffer, contentType } = await fetchAudioBuffer(`${cfg.baseUrl}/audio/speech`, {
    headers,
    body: JSON.stringify(body),
    providerLabel: 'CosyVoice',
  });
  if (/json/i.test(contentType)) throw new Error('CosyVoice returned JSON instead of audio');
  if (/wav|wave/i.test(contentType)) {
    const tmpWav = `${out}.${process.pid}.wav`;
    await fs.writeFile(tmpWav, buffer);
    try {
      await convertToMp3(tmpWav, out);
    } finally {
      await fs.rm(tmpWav, { force: true }).catch(() => {});
    }
    return ensureAudioFile(out);
  }
  await writeBufferAtomic(out, buffer);
  return ensureAudioFile(out);
}

async function synthesizeWithProvider(cfg, { text, voiceId, rate, out, instruction, language, model = '' }) {
  switch (cfg.provider) {
    case 'bailian':
      return synthesizeBailian(cfg, { text, voiceId, rate, out, instruction, language });
    case 'openai':
      return synthesizeOpenAiCompatible(cfg, {
        text,
        voiceId,
        rate,
        out,
        instruction,
        providerLabel: 'OpenAI TTS',
        model: model || cfg.model || TTS_CATALOG.openai.defaultModel,
      });
    case 'elevenlabs':
      return synthesizeElevenLabs(cfg, { text, voiceId, rate, out, serviceModel: model });
    case 'edge':
      return synthesizeEdge(cfg, { text, voiceId, rate, out });
    case 'fishaudio':
      return synthesizeFishAudio(cfg, { text, voiceId, rate, out, model, instruction });
    case 'piper':
      return synthesizePiper(cfg, { text, voiceId, rate, out });
    case 'cosyvoice':
      return synthesizeCosyVoice(cfg, { text, voiceId, rate, out, model, instruction });
    case 'local':
      return synthesizeOpenAiCompatible(cfg, {
        text,
        voiceId,
        rate,
        out,
        instruction,
        providerLabel: 'Local TTS',
        model: model || cfg.model || TTS_CATALOG.local.defaultModel,
      });
    default:
      throw new Error(`Unsupported TTS provider: ${cfg.provider}`);
  }
}

export async function synthesizeSpeechDetailed({
  text,
  voice,
  rate = 1,
  out,
  instruction = '',
  language = 'zh',
  provider = '',
}) {
  const content = clean(text);
  if (!content) throw new Error('TTS text is empty');
  const speechRate = clampRate(rate);
  const resolved = await resolveVoice(voice);
  const targetProvider = provider ? normalizeTtsProviderName(provider) : resolved.provider || '';
  const primaryCfg = resolveTtsConfig({ provider: targetProvider });
  const fallbackCfg = primaryCfg.fallbackProvider ? resolveTtsConfig({ provider: primaryCfg.fallbackProvider }) : null;
  const attempts = [];
  const queue = [{ cfg: primaryCfg, isFallback: false }];
  if (fallbackCfg) {
    queue.push({ cfg: fallbackCfg, isFallback: true });
  }
  let lastError = null;
  for (const attempt of queue) {
    const cfg = attempt.cfg;
    const voiceId = attempt.isFallback
      ? await pickFallbackVoice(cfg, primaryCfg.fallbackVoice, language)
      : resolved.voiceId;
    if (attempt.isFallback && !voiceId) {
      attempts.push({ provider: cfg.provider, ok: false, error: 'No fallback voice available' });
      continue;
    }
    try {
      await synthesizeWithProvider(cfg, {
        text: content,
        voiceId,
        rate: speechRate,
        out,
        instruction,
        language,
        model: attempt.isFallback ? '' : resolved.model || '',
      });
      attempts.push({ provider: cfg.provider, ok: true, fallback: attempt.isFallback });
      if (attempt.isFallback) {
        return {
          file: out,
          provider: cfg.provider,
          providerLabel: cfg.providerLabel,
          voice: voiceId,
          fallbackUsed: true,
          primaryProvider: primaryCfg.provider,
          primaryError: lastError?.message || '',
          attempts,
        };
      }
      return {
        file: out,
        provider: cfg.provider,
        providerLabel: cfg.providerLabel,
        voice: voiceId,
        fallbackUsed: false,
        attempts,
      };
    } catch (err) {
      lastError = err;
      attempts.push({ provider: cfg.provider, ok: false, error: err.message });
      await fs.rm(out, { force: true }).catch(() => {});
    }
  }
  const failures = attempts.filter((item) => !item.ok);
  if (failures.length > 1) {
    throw new Error(failures.map((item) => `${item.provider}: ${item.error}`).join(' | '));
  }
  throw new Error(lastError?.message || 'TTS synthesis failed');
}

async function pickFallbackVoice(cfg, configuredVoice, language) {
  const voiced = clean(configuredVoice);
  if (voiced) {
    if (voiced.includes('::')) {
      const provider = normalizeTtsProviderName(voiced.split('::')[0]);
      if (provider === cfg.provider) return sanitizeRawVoice(voiced.split('::').slice(1).join('::'));
    } else {
      return sanitizeRawVoice(voiced);
    }
  }
  if (cfg.provider === 'bailian') {
    if (!configuredVoice) return '';
    return sanitizeRawVoice(configuredVoice);
  }
  if (cfg.provider === 'cosyvoice') return language === 'en' ? '英文女' : '中文女';
  const fallback = FALLBACK_VOICES[cfg.provider];
  if (fallback) return fallback;
  try {
    const payload = await loadDynamicVoices(cfg.provider, cfg, {});
    const voices = payload.voices || [];
    const preferred = voices.find((item) => (language === 'en' ? item.english : item.chinese)) || voices[0];
    return preferred?.rawId || '';
  } catch {
    return '';
  }
}

export async function synthesizeTtsWithConfig(cfg, options = {}) {
  const provider = cfg.provider;
  const spec = TTS_CATALOG[provider];
  if (!spec) throw new Error(`Unsupported TTS provider: ${provider}`);
  const content = clean(options.text);
  if (!content) throw new Error('TTS text is empty');
  const rate = clampRate(options.rate);
  const voiceId = sanitizeRawVoice(options.voiceId || '');
  const targetCfg = {
    provider,
    providerLabel: spec.label,
    model: cfg.model || spec.defaultModel,
    baseUrl: String(cfg.baseUrl || spec.defaultBaseUrl || '').replace(/\/+$/, ''),
    apiKey: cfg.apiKey || '',
    piperBin: clean(cfg.piperBin || process.env.PIPER_BIN) || 'piper',
  };
  return synthesizeWithProvider(targetCfg, {
    text: content,
    voiceId,
    rate,
    out: options.out,
    instruction: clean(options.instruction),
    language: options.language === 'en' ? 'en' : 'zh',
    model: options.model || cfg.model || '',
  });
}

export { normalizeTtsProviderName };

export async function synthesizeSpeech(options) {
  const result = await synthesizeSpeechDetailed(options);
  return result.file;
}

export async function getVoicePreview({ voice, rate = 1, language = 'zh' }) {
  const voiceId = sanitizeVoiceId(voice);
  const speechRate = clampRate(rate);
  const lang = language === 'en' ? 'en' : 'zh';
  const resolved = await resolveVoice(voiceId);
  const cfg = resolveTtsConfig({ provider: resolved.provider });
  const key = createHash('sha1')
    .update(JSON.stringify([voiceId, speechRate.toFixed(2), lang, cfg.model, cfg.baseUrl]))
    .digest('hex')
    .slice(0, 16);
  const file = path.join(PREVIEW_DIR, `${key}.mp3`);
  let stat = null;
  try {
    stat = await fs.stat(file);
  } catch {
    stat = null;
  }
  if (stat && stat.size >= DEFAULT_MIN_BYTES) return file;
  await fs.mkdir(PREVIEW_DIR, { recursive: true });
  const tmp = path.join(PREVIEW_DIR, `.tmp-${process.pid}-${Date.now()}-${randomBytes(2).toString('hex')}.mp3`);
  try {
    const result = await synthesizeSpeechDetailed({
      text:
        lang === 'en'
          ? 'Hi, today I will walk you through this trending tech story.'
          : '大家好，今天带你快速看懂一条科技热点新闻。',
      voice: voiceId,
      rate: speechRate,
      language: lang,
      out: tmp,
    });
    // A fallback voice must not be cached as the requested voice.
    const target = result.fallbackUsed ? path.join(PREVIEW_DIR, `${key}.fallback.mp3`) : file;
    await fs.rename(tmp, target);
    return target;
  } catch (err) {
    await fs.rm(tmp, { force: true }).catch(() => {});
    throw err;
  }
}

function audioExtensionFor(filename, mime) {
  const fromName = path.extname(String(filename || '')).toLowerCase();
  if (['.mp3', '.wav', '.m4a', '.ogg', '.webm', '.flac'].includes(fromName)) return fromName;
  if (/wav/i.test(mime)) return '.wav';
  if (/mpeg|mp3/i.test(mime)) return '.mp3';
  if (/ogg/i.test(mime)) return '.ogg';
  if (/webm/i.test(mime)) return '.webm';
  if (/mp4|m4a/i.test(mime)) return '.m4a';
  return '.mp3';
}

const MIME_FOR_EXT = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.webm': 'audio/webm',
  '.flac': 'audio/flac',
};

export function decodeReferenceAudio(input, filename = '', mime = '') {
  let base64 = String(input || '').trim();
  let detectedMime = mime || '';
  const match = /^data:([^;,]+);base64,(.*)$/s.exec(base64);
  if (match) {
    detectedMime = match[1];
    base64 = match[2];
  }
  if (!base64) throw new Error('Reference audio file is missing');
  const buffer = Buffer.from(base64, 'base64');
  if (!buffer.length) throw new Error('Reference audio file is empty');
  if (buffer.length > 25 * 1024 * 1024) throw new Error('Reference audio must be under 25 MB');
  const ext = audioExtensionFor(filename, detectedMime);
  return {
    buffer,
    ext,
    mime: detectedMime || MIME_FOR_EXT[ext] || 'application/octet-stream',
    filename: filename || `reference${ext}`,
  };
}

function findNestedId(obj) {
  if (!obj || typeof obj !== 'object') return '';
  const direct =
    obj.voice_id || obj.voiceId || obj.id || obj._id || obj.voice || obj.custom_voice_id || obj.data?.voice_id || obj.data?.id;
  if (typeof direct === 'string' && direct.trim()) return direct.trim();
  for (const value of Object.values(obj)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const nested = findNestedId(value);
      if (nested) return nested;
    }
  }
  return '';
}

export async function cloneVoice({ name, audio, filename = '', mime = '', description = '', language = 'en', provider = '' }) {
  const cleanName = clean(name).slice(0, 60);
  if (!cleanName) throw new Error('Voice name is required');
  const ref = decodeReferenceAudio(audio, filename, mime);
  const cfg = resolveTtsConfig({ provider });
  const spec = TTS_CATALOG[cfg.provider];
  if (!spec.clone) throw new Error(`${cfg.providerLabel} does not support voice cloning.`);
  let providerVoiceId = '';
  let model = cfg.model;
  let languageHint = language === 'zh' ? 'zh' : 'en';

  if (cfg.provider === 'bailian') {
    const safePrefix = (cleanName.replace(/[^A-Za-z0-9]/g, '').slice(0, 8) || 'voice') + randomBytes(2).toString('hex').slice(0, 2);
    const tmpDir = path.join(DATA_DIR, 'tmp');
    await fs.mkdir(tmpDir, { recursive: true });
    const tmpFile = path.join(tmpDir, `clone-${Date.now()}-${randomBytes(2).toString('hex')}${ref.ext}`);
    await fs.writeFile(tmpFile, ref.buffer);
    try {
      const args = [
        'speech',
        'voice',
        'clone',
        '--audio',
        tmpFile,
        '--prefix',
        safePrefix.slice(0, 10),
        '--target-model',
        cfg.model,
        '--language-hint',
        languageHint,
        '--output',
        'json',
      ];
      const { stdout } = await runBl(args, { timeoutMs: 180000 });
      let data = null;
      try {
        data = parseLooseJson(stdout);
      } catch {
        data = null;
      }
      providerVoiceId = findNestedId(data);
      if (!providerVoiceId) throw new Error('Bailian voice clone response did not include a voice ID.');
    } finally {
      await fs.rm(tmpFile, { force: true }).catch(() => {});
    }
  } else if (cfg.provider === 'elevenlabs') {
    if (!cfg.apiKey) throw new Error('ElevenLabs API key is missing. Add it in Settings or .env.');
    const form = new FormData();
    form.append('name', cleanName);
    if (description) form.append('description', clean(description));
    form.append('files', new Blob([ref.buffer], { type: ref.mime }), ref.filename);
    const data = await fetchJson(`${cfg.baseUrl}/v1/voices/add`, {
      method: 'POST',
      headers: { 'xi-api-key': cfg.apiKey },
      body: form,
      timeoutMs: 120000,
      providerLabel: 'ElevenLabs',
    });
    providerVoiceId = clean(data?.voice_id || findNestedId(data));
    if (!providerVoiceId) throw new Error('ElevenLabs did not return a voice_id.');
  } else if (cfg.provider === 'fishaudio') {
    if (!cfg.apiKey) throw new Error('Fish Audio API key is missing. Add it in Settings or .env.');
    const form = new FormData();
    form.append('title', cleanName);
    if (description) form.append('description', clean(description));
    form.append('voices', new Blob([ref.buffer], { type: ref.mime }), ref.filename);
    form.append('visibility', 'private');
    let data;
    try {
      data = await fetchJson(`${cfg.baseUrl}/model`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${cfg.apiKey}` },
        body: form,
        timeoutMs: 120000,
        providerLabel: 'Fish Audio',
      });
    } catch (err) {
      throw new Error(`Fish Audio voice clone failed: ${err.message}`);
    }
    providerVoiceId = clean(data?._id || data?.id || findNestedId(data));
    if (!providerVoiceId) throw new Error('Fish Audio did not return a model ID.');
    model = cfg.model || TTS_CATALOG.fishaudio.defaultModel;
  } else if (['cosyvoice', 'local'].includes(cfg.provider)) {
    const form = new FormData();
    form.append('name', cleanName);
    form.append('file', new Blob([ref.buffer], { type: ref.mime }), ref.filename);
    let data = null;
    let lastErr = null;
    for (const suffix of ['/audio/voices/clone', '/voices/clone', '/api/voices/clone']) {
      try {
        data = await fetchJson(`${cfg.baseUrl}${suffix}`, {
          method: 'POST',
          headers: cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {},
          body: form,
          timeoutMs: 120000,
          providerLabel: cfg.providerLabel,
        });
        break;
      } catch (err) {
        lastErr = err;
      }
    }
    if (!data) {
      throw new Error(
        `${cfg.providerLabel} endpoint does not support voice cloning at /audio/voices/clone (${lastErr?.message || 'not available'}).`,
      );
    }
    providerVoiceId = findNestedId(data);
    if (!providerVoiceId) throw new Error(`${cfg.providerLabel} did not return a cloned voice ID.`);
  } else {
    throw new Error(`${cfg.providerLabel} does not support voice cloning.`);
  }

  const localId = randomBytes(6).toString('hex');
  const record = {
    id: localId,
    provider: cfg.provider,
    providerVoiceId,
    model,
    name: cleanName,
    desc: clean(description) || 'Cloned voice',
    lang: language === 'zh' ? '中文' : 'English',
    createdAt: new Date().toISOString(),
  };
  const list = await readCustomVoices();
  list.unshift(record);
  await writeCustomVoices(list.slice(0, 100));
  return normalizeCustomVoice(record);
}
