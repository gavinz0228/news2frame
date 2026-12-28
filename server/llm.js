import {
  chat as bailianChat,
  webSearch as bailianWebSearch,
} from './bl.js';
import { getStoredSettings, getSettingsForDraft } from './settings.js';

export const PROVIDER_CATALOG = {
  bailian: {
    label: 'Alibaba Cloud Bailian',
    kind: 'bailian',
    defaultBaseUrl: '',
    baseUrlEnv: 'BL_BASE_URL',
    apiKeyEnv: 'DASHSCOPE_API_KEY',
    modelEnv: 'BL_TEXT_MODEL',
    defaultModel: '',
    needsKey: false,
    nativeSearch: null,
  },
  openai: {
    label: 'OpenAI',
    kind: 'openai',
    defaultBaseUrl: 'https://api.openai.com/v1',
    baseUrlEnv: 'OPENAI_BASE_URL',
    apiKeyEnv: 'OPENAI_API_KEY',
    modelEnv: 'OPENAI_MODEL',
    defaultModel: 'gpt-4o-mini',
    needsKey: true,
    nativeSearch: 'openai',
  },
  openrouter: {
    label: 'OpenRouter',
    kind: 'openai',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    baseUrlEnv: 'OPENROUTER_BASE_URL',
    apiKeyEnv: 'OPENROUTER_API_KEY',
    modelEnv: 'OPENROUTER_MODEL',
    defaultModel: 'openai/gpt-4o-mini',
    needsKey: true,
    nativeSearch: 'openrouter',
  },
  deepseek: {
    label: 'DeepSeek',
    kind: 'openai',
    defaultBaseUrl: 'https://api.deepseek.com',
    baseUrlEnv: 'DEEPSEEK_BASE_URL',
    apiKeyEnv: 'DEEPSEEK_API_KEY',
    modelEnv: 'DEEPSEEK_MODEL',
    defaultModel: 'deepseek-chat',
    needsKey: true,
    nativeSearch: null,
  },
  anthropic: {
    label: 'Anthropic Claude',
    kind: 'anthropic',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    baseUrlEnv: 'ANTHROPIC_BASE_URL',
    apiKeyEnv: 'ANTHROPIC_API_KEY',
    modelEnv: 'ANTHROPIC_MODEL',
    defaultModel: 'claude-sonnet-4-5',
    needsKey: true,
    nativeSearch: 'anthropic',
  },
  gemini: {
    label: 'Google Gemini',
    kind: 'openai',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    baseUrlEnv: 'GEMINI_BASE_URL',
    apiKeyEnv: 'GEMINI_API_KEY',
    modelEnv: 'GEMINI_MODEL',
    defaultModel: 'gemini-2.5-flash',
    needsKey: true,
    nativeSearch: null,
  },
  xai: {
    label: 'xAI Grok',
    kind: 'openai',
    defaultBaseUrl: 'https://api.x.ai/v1',
    baseUrlEnv: 'XAI_BASE_URL',
    apiKeyEnv: 'XAI_API_KEY',
    modelEnv: 'XAI_MODEL',
    defaultModel: 'grok-3',
    needsKey: true,
    nativeSearch: null,
  },
  groq: {
    label: 'Groq',
    kind: 'openai',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    baseUrlEnv: 'GROQ_BASE_URL',
    apiKeyEnv: 'GROQ_API_KEY',
    modelEnv: 'GROQ_MODEL',
    defaultModel: 'llama-3.3-70b-versatile',
    needsKey: true,
    nativeSearch: null,
  },
  mistral: {
    label: 'Mistral',
    kind: 'openai',
    defaultBaseUrl: 'https://api.mistral.ai/v1',
    baseUrlEnv: 'MISTRAL_BASE_URL',
    apiKeyEnv: 'MISTRAL_API_KEY',
    modelEnv: 'MISTRAL_MODEL',
    defaultModel: 'mistral-large-latest',
    needsKey: true,
    nativeSearch: null,
  },
  ollama: {
    label: 'Ollama (local)',
    kind: 'openai',
    defaultBaseUrl: 'http://127.0.0.1:11434/v1',
    baseUrlEnv: 'OLLAMA_BASE_URL',
    apiKeyEnv: 'OLLAMA_API_KEY',
    modelEnv: 'OLLAMA_MODEL',
    defaultModel: '',
    needsKey: false,
    nativeSearch: null,
  },
  custom: {
    label: 'Custom OpenAI-compatible API',
    kind: 'openai',
    defaultBaseUrl: '',
    baseUrlEnv: 'LLM_BASE_URL',
    apiKeyEnv: 'LLM_API_KEY',
    modelEnv: 'LLM_MODEL',
    defaultModel: '',
    needsKey: true,
    nativeSearch: null,
  },
};

const PROVIDER_ALIASES = {
  bailian: 'bailian',
  dashscope: 'bailian',
  aliyun: 'bailian',
  alibaba: 'bailian',
  openai: 'openai',
  'open-ai': 'openai',
  openrouter: 'openrouter',
  'open-router': 'openrouter',
  deepseek: 'deepseek',
  'deep-seek': 'deepseek',
  anthropic: 'anthropic',
  claude: 'anthropic',
  gemini: 'gemini',
  google: 'gemini',
  'google-gemini': 'gemini',
  xai: 'xai',
  xai_grok: 'xai',
  grok: 'xai',
  groq: 'groq',
  mistral: 'mistral',
  ollama: 'ollama',
  custom: 'custom',
  'openai-compatible': 'custom',
  openai_compatible: 'custom',
  compatible: 'custom',
};

const RESEARCH_MODES = ['bailian', 'openai', 'anthropic', 'openrouter', 'none'];

function clean(value) {
  return String(value ?? '').trim();
}

function normalizeProvider(requested, label = 'LLM_PROVIDER') {
  const raw = clean(requested).toLowerCase();
  const key = raw ? PROVIDER_ALIASES[raw] || raw : 'bailian';
  if (!PROVIDER_CATALOG[key]) {
    throw new Error(
      `Unsupported ${label} "${clean(requested)}". Supported values: ${Object.keys(PROVIDER_CATALOG).join(', ')}.`,
    );
  }
  return key;
}

function resolveProviderConfig(provider, env, settings) {
  const spec = PROVIDER_CATALOG[provider];
  const storedModel = clean(settings?.llm?.models?.[provider]);
  const storedBase = clean(settings?.llm?.baseUrls?.[provider]);
  const storedKey = clean(settings?.llm?.keys?.[provider]);
  const explicitModel = clean(env.LLM_MODEL);

  let model = '';
  let requestModel = '';
  if (provider === 'bailian') {
    requestModel = storedModel || explicitModel || clean(env.BL_TEXT_MODEL);
    model = requestModel || 'CLI default';
  } else if (provider === 'ollama') {
    requestModel = storedModel || explicitModel || clean(env.OLLAMA_MODEL);
    model = requestModel || 'auto (Ollama)';
  } else {
    model = storedModel || explicitModel || clean(spec.modelEnv ? env[spec.modelEnv] : '') || spec.defaultModel;
    if (!model) {
      throw new Error(
        provider === 'custom'
          ? 'LLM_MODEL is required when LLM_PROVIDER=custom (the model ID to send to your endpoint). Set it in Settings or .env.'
          : `No model configured for ${spec.label}. Set LLM_MODEL or ${spec.modelEnv}.`,
      );
    }
    requestModel = model;
  }

  let baseUrl = '';
  if (provider === 'bailian') {
    baseUrl = storedBase || clean(env.BL_BASE_URL);
  } else {
    baseUrl = storedBase || clean(spec.baseUrlEnv ? env[spec.baseUrlEnv] : '') || spec.defaultBaseUrl;
    if (!baseUrl) throw new Error('LLM_BASE_URL is required when LLM_PROVIDER=custom.');
  }

  let apiKey = storedKey;
  if (spec.kind !== 'bailian') {
    apiKey = storedKey || clean(spec.apiKeyEnv ? env[spec.apiKeyEnv] : '');
    if (!apiKey && spec.needsKey) {
      throw new Error(
        `${spec.label} API key is missing. Set ${spec.apiKeyEnv} in .env, or enter the key in Settings in the web UI.`,
      );
    }
    if (!apiKey && provider === 'ollama') apiKey = 'ollama';
  }

  return {
    provider,
    providerLabel: spec.label,
    kind: spec.kind,
    model,
    requestModel,
    headers: provider === 'openrouter' ? openRouterHeaders(settings.llm)
      : provider === 'anthropic' ? anthropicHeaders(settings.llm) : {},
    baseUrl: baseUrl.replace(/\/+$/, ''),
    apiKey,
  };
}

function resolveResearchMode(provider, env, settings) {
  const stored = clean(settings?.llm?.searchProvider).toLowerCase();
  const envRaw = clean(env.WEB_SEARCH_PROVIDER).toLowerCase();
  let raw = envRaw || stored || 'auto';
  if (stored && stored !== 'auto') raw = stored;
  if (!raw || raw === 'auto') {
    const spec = PROVIDER_CATALOG[provider];
    return spec?.nativeSearch || (provider === 'bailian' ? 'bailian' : 'none');
  }
  if (['none', 'off', 'disabled', 'false', '0'].includes(raw)) return 'none';
  if (RESEARCH_MODES.includes(raw)) return raw;
  throw new Error(
    `Unsupported WEB_SEARCH_PROVIDER "${raw}". Use auto, none, bailian, openai, anthropic, or openrouter.`,
  );
}

export function resolveLlmConfig(env = process.env, draft = null) {
  const settings = draft ? getSettingsForDraft({ llm: draft }) : getStoredSettings();
  const requested = clean(settings.llm.provider) || clean(env.LLM_PROVIDER) || 'bailian';
  const provider = normalizeProvider(requested);
  const cfg = resolveProviderConfig(provider, env, settings);
  cfg.research = resolveResearchMode(provider, env, settings);
  cfg.supportsNativeSearch = Boolean(PROVIDER_CATALOG[provider]?.nativeSearch);
  return cfg;
}

export function resolveNamedLlmConfig(providerName, env = process.env, draft = null) {
  const settings = draft ? getSettingsForDraft({ llm: draft }) : getStoredSettings();
  const provider = normalizeProvider(providerName, 'provider');
  const cfg = resolveProviderConfig(provider, env, settings);
  cfg.research = 'none';
  return cfg;
}

export function getLlmInfo(env = process.env) {
  try {
    const cfg = resolveLlmConfig(env);
    return {
      configured: true,
      provider: cfg.provider,
      label: cfg.providerLabel,
      model: cfg.model,
      research: cfg.research,
      researchNative: Boolean(cfg.supportsNativeSearch),
    };
  } catch (err) {
    let requested = '';
    try {
      requested = clean(getStoredSettings().llm.provider) || clean(env.LLM_PROVIDER).toLowerCase() || 'bailian';
    } catch {
      requested = 'bailian';
    }
    return {
      configured: false,
      provider: requested,
      error: err.message,
    };
  }
}

export function getProviderCatalog() {
  return Object.entries(PROVIDER_CATALOG).map(([id, spec]) => ({
    id,
    label: spec.label,
    kind: spec.kind,
    defaultModel: spec.defaultModel,
    defaultBaseUrl: spec.defaultBaseUrl,
    modelEnv: spec.modelEnv,
    apiKeyEnv: spec.apiKeyEnv,
    baseUrlEnv: spec.baseUrlEnv,
    needsKey: spec.needsKey,
    nativeSearch: spec.nativeSearch,
  }));
}

function endpointUrl(baseUrl, suffix) {
  const base = String(baseUrl || '').replace(/\/+$/, '');
  if (base.toLowerCase().endsWith(suffix.toLowerCase())) return base;
  return `${base}${suffix}`;
}

export function contentToText(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part.text === 'string') return part.text;
        return '';
      })
      .join('');
  }
  return '';
}

function apiErrorMessage(data, rawText) {
  const fromData =
    (typeof data?.error === 'string' ? data.error : data?.error?.message) ||
    data?.message ||
    data?.detail ||
    '';
  if (fromData) return String(fromData).slice(0, 400);
  return String(rawText || '').replace(/\s+/g, ' ').trim().slice(0, 300) || 'Unknown error';
}

async function requestJson(url, { headers, body, timeoutMs = 180000, providerLabel, method = 'POST' }) {
  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
      throw new Error(`${providerLabel} request timed out.`);
    }
    throw new Error(`Could not reach ${providerLabel} at ${url}: ${err?.message || 'network error'}`);
  }
  const raw = await res.text();
  let data = null;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error(`${providerLabel} API request failed (${res.status}): ${apiErrorMessage(data, raw)}`);
  }
  if (!data) {
    throw new Error(`${providerLabel} returned a non-JSON response: ${String(raw).slice(0, 200)}`);
  }
  return data;
}

function normalizeMessages(messages) {
  return (messages || [])
    .filter((message) => message && (message.role === 'system' || message.role === 'user' || message.role === 'assistant'))
    .map((message) => ({ role: message.role, content: String(message.content ?? '') }));
}

export function extractJsonLoose(text) {
  let source = String(text || '').trim();
  source = source.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  try {
    return JSON.parse(source);
  } catch {
    // try to locate a JSON payload inside prose
  }
  for (const [open, close] of [['{', '}'], ['[', ']']]) {
    const first = source.indexOf(open);
    const last = source.lastIndexOf(close);
    if (first !== -1 && last > first) {
      try {
        return JSON.parse(source.slice(first, last + 1));
      } catch {
        // continue
      }
    }
  }
  return null;
}

function openRouterHeaders(llm = getStoredSettings().llm) {
  const siteUrl = clean(llm.openRouterSiteUrl) || clean(process.env.OPENROUTER_SITE_URL) || 'http://localhost:8787';
  const title = clean(llm.openRouterTitle) || clean(process.env.OPENROUTER_TITLE) || 'News2Frame';
  return {
    'HTTP-Referer': siteUrl,
    'X-Title': title,
    'X-OpenRouter-Title': title,
  };
}

function anthropicHeaders(llm = getStoredSettings().llm) {
  const beta = clean(llm.anthropicBeta) || clean(process.env.ANTHROPIC_BETA);
  return {
    'anthropic-version': clean(llm.anthropicVersion) || clean(process.env.ANTHROPIC_VERSION) || '2023-06-01',
    ...(beta ? { 'anthropic-beta': beta } : {}),
  };
}

export async function listOllamaModels({ baseUrl = '', apiKey = '', draft = null } = {}) {
  const settings = draft ? getSettingsForDraft({ llm: draft }) : getStoredSettings();
  const base = clean(baseUrl) || clean(settings.llm.baseUrls?.ollama) || clean(process.env.OLLAMA_BASE_URL) || PROVIDER_CATALOG.ollama.defaultBaseUrl;
  const origin = base.replace(/\/v1\/?$/i, '').replace(/\/+$/, '');
  const errors = [];
  try {
    const data = await requestJson(`${origin}/api/tags`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      timeoutMs: 8000,
      providerLabel: 'Ollama',
    });
    const models = (Array.isArray(data?.models) ? data.models : [])
      .map((item) => clean(item?.name || item?.model))
      .filter(Boolean)
      .map((id) => ({ id, name: id }));
    if (models.length) return { baseUrl: base, models };
  } catch (err) {
    errors.push(err.message);
  }
  try {
    const headers = { Accept: 'application/json' };
    if (apiKey || process.env.OLLAMA_API_KEY) headers.Authorization = `Bearer ${apiKey || process.env.OLLAMA_API_KEY}`;
    const data = await requestJson(endpointUrl(base, '/models'), {
      method: 'GET',
      headers,
      timeoutMs: 8000,
      providerLabel: 'Ollama',
    });
    const models = (Array.isArray(data?.data) ? data.data : [])
      .map((item) => clean(item?.id))
      .filter(Boolean)
      .map((id) => ({ id, name: id }));
    return { baseUrl: base, models, warning: errors[0] || undefined };
  } catch (err) {
    errors.push(err.message);
    return { baseUrl: base, models: [], error: errors.join('; ') };
  }
}

async function discoverOllamaModel(baseUrl, apiKey) {
  const result = await listOllamaModels({ baseUrl, apiKey });
  if (!result.models.length) {
    throw new Error(
      `Ollama has no models at ${baseUrl}. Pull a model first (for example: ollama pull llama3.2) or enter a model ID in Settings.${result.error ? ` (${result.error})` : ''}`,
    );
  }
  return result.models[0].id;
}

async function openAiCompatibleChat(cfg, messages, options = {}) {
  let model = cfg.requestModel || cfg.model;
  if (!model || model === 'auto (Ollama)') {
    if (cfg.provider === 'ollama') model = await discoverOllamaModel(cfg.baseUrl, cfg.apiKey);
    else model = options.model || cfg.model;
  }
  const url = endpointUrl(cfg.baseUrl, '/chat/completions');
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${cfg.apiKey}`,
  };
  if (cfg.provider === 'openrouter') Object.assign(headers, cfg.headers ?? openRouterHeaders());
  const body = {
    model,
    messages: normalizeMessages(messages),
    max_tokens: options.maxTokens ?? 2600,
  };
  if (options.temperature !== undefined) body.temperature = options.temperature;
  if (options.plugins) body.plugins = options.plugins;
  if (options.search) body.search = true;

  const data = await requestJson(url, {
    headers,
    body,
    timeoutMs: options.timeoutMs ?? 180000,
    providerLabel: cfg.providerLabel,
  });
  const choice = data?.choices?.[0];
  const text = contentToText(choice?.message?.content).trim();
  if (!text) {
    throw new Error(
      `${cfg.providerLabel} returned an empty message${choice?.finish_reason ? ` (finish_reason=${choice.finish_reason})` : ''}.`,
    );
  }
  return text;
}

async function anthropicChat(cfg, messages, options = {}) {
  const url = endpointUrl(cfg.baseUrl, '/messages');
  const normalized = normalizeMessages(messages);
  const system = normalized
    .filter((message) => message.role === 'system')
    .map((message) => message.content)
    .join('\n\n');
  const conversation = [];
  for (const message of normalized.filter((item) => item.role !== 'system')) {
    const role = message.role === 'assistant' ? 'assistant' : 'user';
    const last = conversation[conversation.length - 1];
    if (last && last.role === role) {
      last.content = `${last.content}\n\n${message.content}`;
    } else {
      conversation.push({ role, content: message.content });
    }
  }
  if (!conversation.length) conversation.push({ role: 'user', content: '' });

  const body = {
    model: cfg.model,
    max_tokens: options.maxTokens ?? 2600,
    messages: conversation,
  };
  if (system) body.system = system;
  if (options.temperature !== undefined) body.temperature = options.temperature;

  const headers = {
    'Content-Type': 'application/json',
    'x-api-key': cfg.apiKey,
    ...(cfg.headers ?? anthropicHeaders()),
  };

  const data = await requestJson(url, {
    headers,
    body,
    timeoutMs: options.timeoutMs ?? 180000,
    providerLabel: cfg.providerLabel,
  });
  const blocks = Array.isArray(data?.content) ? data.content : [];
  const text = blocks
    .filter((block) => block && (block.type === 'text' || typeof block.text === 'string'))
    .map((block) => String(block.text || ''))
    .join('')
    .trim();
  if (!text) {
    throw new Error(
      `${cfg.providerLabel} returned no text content${data?.stop_reason ? ` (stop_reason=${data.stop_reason})` : ''}.`,
    );
  }
  return text;
}

export async function chatWithConfig(cfg, messages, options = {}) {
  if (cfg.kind === 'bailian') {
    return bailianChat(messages, {
      ...options,
      apiKey: cfg.apiKey,
      model: cfg.requestModel || undefined,
      baseUrl: cfg.baseUrl || undefined,
    });
  }
  if (cfg.kind === 'anthropic') return anthropicChat(cfg, messages, options);
  return openAiCompatibleChat(cfg, messages, options);
}

export async function chat(messages, options = {}) {
  const cfg = resolveLlmConfig();
  return chatWithConfig(cfg, messages, options);
}

export async function testLlmConnection(draft = null) {
  const started = Date.now();
  let cfg = null;
  try {
    cfg = resolveLlmConfig(process.env, draft);
    const reply = await chatWithConfig(
      cfg,
      [{ role: 'user', content: 'Reply with only the word OK.' }],
      { maxTokens: 24, temperature: 0, timeoutMs: 30000 },
    );
    return {
      ok: true,
      provider: cfg.provider,
      label: cfg.providerLabel,
      model: cfg.model,
      research: cfg.research,
      latencyMs: Date.now() - started,
      reply: String(reply).trim().slice(0, 80),
    };
  } catch (err) {
    return {
      ok: false,
      provider: cfg?.provider || draft?.provider || '',
      model: cfg?.model || draft?.model || '',
      latencyMs: Date.now() - started,
      error: err.message,
    };
  }
}

function hostnameOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function normalizeResearchPages(input, count = 5) {
  const rows = Array.isArray(input)
    ? input
    : Array.isArray(input?.results)
      ? input.results
      : Array.isArray(input?.pages)
        ? input.pages
        : [];
  const pages = [];
  const seen = new Set();
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const url = clean(row.url || row.link || row.href);
    const title = clean(row.title || row.name || row.heading);
    const snippet = clean(row.snippet || row.summary || row.description || row.content || row.text).slice(0, 700);
    if (!title && !snippet) continue;
    const key = url || `${title}|${snippet.slice(0, 40)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    pages.push({
      index: pages.length + 1,
      title,
      hostname: clean(row.hostname) || hostnameOf(url),
      url,
      snippet,
    });
    if (pages.length >= count) break;
  }
  return pages;
}

function researchPrompt(query, count) {
  return `Search the web for the latest reliable information about: ${query}

Return only a JSON object with this exact shape:
{"results":[{"title":"source title","url":"https://...","snippet":"one or two factual sentences from the source"}]}

Include up to ${count} relevant, recent sources (prefer official announcements, major outlets, documentation). Do not add any commentary outside the JSON.`;
}

function collectCitationPages(text, annotations = [], count = 5) {
  const pages = normalizeResearchPages(
    annotations
      .map((item) => {
        const data = item?.url_citation || item?.web_search_result_location || item;
        return {
          title: data?.title || '',
          url: data?.url || '',
          snippet: '',
        };
      })
      .filter((item) => item.url),
    count,
  );
  if (pages.length && !pages.some((page) => page.snippet)) {
    const snippet = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 700);
    for (const page of pages) page.snippet = snippet;
  }
  return pages;
}

async function openAiNativeSearch(cfg, query, count) {
  const prompt = researchPrompt(query, count);
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${cfg.apiKey}`,
  };
  const tryTool = async (toolType) => {
    if (cfg.provider === 'openrouter') {
      return null;
    }
    const body = {
      model: cfg.model,
      input: [{ role: 'user', content: prompt }],
      tools: [{ type: toolType }],
      max_output_tokens: 1600,
    };
    return requestJson(endpointUrl(cfg.baseUrl, '/responses'), {
      headers,
      body,
      timeoutMs: 60000,
      providerLabel: cfg.providerLabel,
    });
  };
  let data;
  try {
    if (cfg.provider === 'openrouter') return openRouterNativeSearch(cfg, query, count);
    data = await tryTool('web_search');
  } catch (err) {
    data = await tryTool('web_search_preview');
  }
  const textParts = [];
  const annotations = [];
  for (const item of Array.isArray(data?.output) ? data.output : []) {
    for (const part of Array.isArray(item?.content) ? item.content : []) {
      if (typeof part?.text === 'string') textParts.push(part.text);
      if (Array.isArray(part?.annotations)) annotations.push(...part.annotations);
    }
  }
  if (typeof data?.output_text === 'string' && !textParts.length) textParts.push(data.output_text);
  const text = textParts.join('').trim() || clean(data?.output_text);
  const parsed = extractJsonLoose(text);
  let pages = normalizeResearchPages(parsed, count);
  if (!pages.length) pages = collectCitationPages(text, annotations, count);
  return { mode: 'openai', pages, answer: pages.length ? '' : text.slice(0, 4000) };
}

async function anthropicNativeSearch(cfg, query, count) {
  const prompt = researchPrompt(query, count);
  const headers = {
    'Content-Type': 'application/json',
    'x-api-key': cfg.apiKey,
    ...(cfg.headers ?? anthropicHeaders()),
  };
  const body = {
    model: cfg.model,
    max_tokens: 1600,
    messages: [{ role: 'user', content: prompt }],
    tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5 }],
  };
  const data = await requestJson(endpointUrl(cfg.baseUrl, '/messages'), {
    headers,
    body,
    timeoutMs: 60000,
    providerLabel: cfg.providerLabel,
  });
  const blocks = Array.isArray(data?.content) ? data.content : [];
  const text = blocks
    .filter((block) => block && block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('')
    .trim();
  const citations = [];
  const toolPages = [];
  for (const block of blocks) {
    if (block?.type === 'web_search_tool_result' && Array.isArray(block.content)) {
      for (const row of block.content) {
        if (row?.type !== 'web_search_result' || !row.url) continue;
        toolPages.push({ title: row.title || '', url: row.url, snippet: '' });
        citations.push(row);
      }
    }
    if (Array.isArray(block?.citations)) citations.push(...block.citations);
  }
  const parsed = extractJsonLoose(text);
  let pages = normalizeResearchPages(parsed, count);
  if (!pages.length && toolPages.length) {
    pages = normalizeResearchPages(toolPages, count);
    const snippet = text.replace(/\s+/g, ' ').trim().slice(0, 700);
    for (const page of pages) page.snippet = page.snippet || snippet;
  }
  if (!pages.length) pages = collectCitationPages(text, citations, count);
  return { mode: 'anthropic', pages, answer: pages.length ? '' : text.slice(0, 4000) };
}

async function openRouterNativeSearch(cfg, query, count) {
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${cfg.apiKey}`,
    ...openRouterHeaders(),
  };
  const body = {
    model: cfg.model,
    messages: [{ role: 'user', content: researchPrompt(query, count) }],
    plugins: [{ id: 'web' }],
    max_tokens: 1600,
  };
  const data = await requestJson(endpointUrl(cfg.baseUrl, '/chat/completions'), {
    headers,
    body,
    timeoutMs: 60000,
    providerLabel: cfg.providerLabel,
  });
  const message = data?.choices?.[0]?.message;
  const text = contentToText(message?.content).trim();
  const parsed = extractJsonLoose(text);
  let pages = normalizeResearchPages(parsed, count);
  if (!pages.length) {
    const annotations = Array.isArray(message?.annotations)
      ? message.annotations.map((item) => item?.url_citation || item)
      : [];
    pages = collectCitationPages(text, annotations, count);
  }
  return { mode: 'openrouter', pages, answer: pages.length ? '' : text.slice(0, 4000) };
}

async function resolveResearchConfig(mode, primaryCfg) {
  if (primaryCfg.provider === mode || (mode === 'openai' && primaryCfg.provider === 'openai')) return primaryCfg;
  const info = PROVIDER_CATALOG[mode];
  if (!info) throw new Error(`Unsupported web search provider "${mode}".`);
  return resolveNamedLlmConfig(mode);
}

export async function webSearchWithConfig(cfg, query, count = 5) {
  if (cfg.research === 'none') {
    return { mode: 'none', pages: [], answer: '', skipped: true };
  }
  if (cfg.research === 'bailian') {
    return bailianWebSearch(query, count);
  }
  if (cfg.research === 'openai') {
    const searchCfg = await resolveResearchConfig('openai', cfg);
    return openAiNativeSearch(searchCfg, query, count);
  }
  if (cfg.research === 'anthropic') {
    const searchCfg = await resolveResearchConfig('anthropic', cfg);
    return anthropicNativeSearch(searchCfg, query, count);
  }
  if (cfg.research === 'openrouter') {
    const searchCfg = await resolveResearchConfig('openrouter', cfg);
    return openRouterNativeSearch(searchCfg, query, count);
  }
  return { mode: 'none', pages: [], answer: '', skipped: true };
}

export async function webSearch(query, count = 5) {
  const cfg = resolveLlmConfig();
  return webSearchWithConfig(cfg, query, count);
}

export function getLlmProviderForResearch(mode) {
  return PROVIDER_CATALOG[mode] || null;
}
