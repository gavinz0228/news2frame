import { chat as bailianChat, webSearch as bailianWebSearch } from './bl.js';

const PROVIDERS = {
  bailian: {
    label: 'Alibaba Cloud Bailian',
    kind: 'bailian',
    apiKeyEnv: null,
    modelEnv: 'BL_TEXT_MODEL',
    defaultModel: '',
  },
  openai: {
    label: 'OpenAI',
    kind: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    baseUrlEnv: 'OPENAI_BASE_URL',
    apiKeyEnv: 'OPENAI_API_KEY',
    modelEnv: 'OPENAI_MODEL',
    defaultModel: 'gpt-4o-mini',
  },
  openrouter: {
    label: 'OpenRouter',
    kind: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    baseUrlEnv: 'OPENROUTER_BASE_URL',
    apiKeyEnv: 'OPENROUTER_API_KEY',
    modelEnv: 'OPENROUTER_MODEL',
    defaultModel: 'openai/gpt-4o-mini',
  },
  deepseek: {
    label: 'DeepSeek',
    kind: 'openai',
    baseUrl: 'https://api.deepseek.com',
    baseUrlEnv: 'DEEPSEEK_BASE_URL',
    apiKeyEnv: 'DEEPSEEK_API_KEY',
    modelEnv: 'DEEPSEEK_MODEL',
    defaultModel: 'deepseek-chat',
  },
  anthropic: {
    label: 'Anthropic Claude',
    kind: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    baseUrlEnv: 'ANTHROPIC_BASE_URL',
    apiKeyEnv: 'ANTHROPIC_API_KEY',
    modelEnv: 'ANTHROPIC_MODEL',
    defaultModel: 'claude-sonnet-4-5',
  },
  custom: {
    label: 'Custom OpenAI-compatible API',
    kind: 'openai',
    baseUrl: '',
    baseUrlEnv: 'LLM_BASE_URL',
    apiKeyEnv: 'LLM_API_KEY',
    modelEnv: 'LLM_MODEL',
    defaultModel: '',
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
  custom: 'custom',
  'openai-compatible': 'custom',
  'openai_compatible': 'custom',
  compatible: 'custom',
};

function clean(value) {
  return String(value ?? '').trim();
}

function resolveProvider(env) {
  const requested = clean(env.LLM_PROVIDER).toLowerCase() || 'bailian';
  const provider = PROVIDER_ALIASES[requested];
  if (!provider || !PROVIDERS[provider]) {
    throw new Error(
      `Unsupported LLM_PROVIDER "${clean(env.LLM_PROVIDER)}". Supported values: ${Object.keys(PROVIDERS).join(', ')}.`,
    );
  }
  return provider;
}

export function resolveLlmConfig(env = process.env) {
  const provider = resolveProvider(env);
  const spec = PROVIDERS[provider];

  const explicitModel = clean(env.LLM_MODEL);
  let model = '';
  let requestModel = '';
  if (provider === 'bailian') {
    requestModel = explicitModel || clean(env.BL_TEXT_MODEL);
    model = requestModel || 'CLI default';
  } else {
    model = explicitModel || clean(spec.modelEnv ? env[spec.modelEnv] : '') || spec.defaultModel;
    if (!model) {
      throw new Error(
        provider === 'custom'
          ? 'LLM_MODEL is required when LLM_PROVIDER=custom (the model ID to send to your endpoint).'
          : `No model configured for ${spec.label}. Set LLM_MODEL or ${spec.modelEnv}.`,
      );
    }
    requestModel = model;
  }

  let baseUrl = '';
  if (provider === 'bailian') {
    baseUrl = clean(env.BL_BASE_URL);
  } else {
    baseUrl = clean(spec.baseUrlEnv ? env[spec.baseUrlEnv] : '') || spec.baseUrl;
    if (!baseUrl) {
      throw new Error('LLM_BASE_URL is required when LLM_PROVIDER=custom.');
    }
  }

  let apiKey = '';
  if (spec.kind !== 'bailian') {
    apiKey = clean(spec.apiKeyEnv ? env[spec.apiKeyEnv] : '');
    if (!apiKey) {
      throw new Error(
        `${spec.label} API key is missing. Set ${spec.apiKeyEnv} in your environment or .env file.`,
      );
    }
  }

  const researchRaw = clean(env.WEB_SEARCH_PROVIDER).toLowerCase();
  let research;
  if (researchRaw === 'bailian') research = 'bailian';
  else if (['none', 'off', 'disabled', 'false', '0'].includes(researchRaw)) research = 'none';
  else if (!researchRaw) research = provider === 'bailian' ? 'bailian' : 'none';
  else {
    throw new Error(
      `Unsupported WEB_SEARCH_PROVIDER "${clean(env.WEB_SEARCH_PROVIDER)}". Use "bailian" (requires the Bailian CLI) or "none".`,
    );
  }

  return {
    provider,
    providerLabel: spec.label,
    kind: spec.kind,
    model,
    requestModel,
    baseUrl,
    apiKey,
    research,
  };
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
    };
  } catch (err) {
    return {
      configured: false,
      provider: clean(env.LLM_PROVIDER).toLowerCase() || 'bailian',
      error: err.message,
    };
  }
}

function endpointUrl(baseUrl, suffix) {
  const base = String(baseUrl || '').replace(/\/+$/, '');
  if (base.toLowerCase().endsWith(suffix.toLowerCase())) return base;
  return `${base}${suffix}`;
}

function contentToText(content) {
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

async function requestJson(url, { headers, body, timeoutMs = 180000, providerLabel }) {
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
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

async function openAiCompatibleChat(cfg, messages, options = {}) {
  const url = endpointUrl(cfg.baseUrl, '/chat/completions');
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${cfg.apiKey}`,
  };
  if (cfg.provider === 'openrouter') {
    headers['HTTP-Referer'] = clean(process.env.OPENROUTER_SITE_URL) || 'http://localhost:8787';
    headers['X-Title'] = clean(process.env.OPENROUTER_TITLE) || 'News2Frame';
    headers['X-OpenRouter-Title'] = clean(process.env.OPENROUTER_TITLE) || 'News2Frame';
  }
  const body = {
    model: cfg.model,
    messages: normalizeMessages(messages).map((message) => ({ role: message.role, content: message.content })),
    max_tokens: options.maxTokens ?? 2600,
  };
  if (options.temperature !== undefined) body.temperature = options.temperature;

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
    'anthropic-version': clean(process.env.ANTHROPIC_VERSION) || '2023-06-01',
  };
  if (process.env.ANTHROPIC_BETA) headers['anthropic-beta'] = clean(process.env.ANTHROPIC_BETA);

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

export async function chat(messages, options = {}) {
  const cfg = resolveLlmConfig();
  if (cfg.kind === 'bailian') {
    return bailianChat(messages, {
      ...options,
      model: cfg.requestModel || undefined,
      baseUrl: cfg.baseUrl || undefined,
    });
  }
  if (cfg.kind === 'anthropic') {
    return anthropicChat(cfg, messages, options);
  }
  return openAiCompatibleChat(cfg, messages, options);
}

export async function webSearch(query, count = 5) {
  const cfg = resolveLlmConfig();
  if (cfg.research === 'bailian') {
    return bailianWebSearch(query, count);
  }
  return {
    mode: 'none',
    pages: [],
    answer: '',
    skipped: true,
  };
}
