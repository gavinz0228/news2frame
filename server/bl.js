import { runCommand } from './proc.js';

const BL_BIN = process.env.BL_BIN || 'bl';

const BL_ENV = {
  ...process.env,
  BAILIAN_CALLER_TYPE: 'script',
  BAILIAN_CALLER_NAME: 'news2frame',
  NO_COLOR: '1',
};

export function parseLooseJson(text) {
  const start = text.indexOf('{');
  if (start === -1) throw new Error('输出中没有 JSON 对象');
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return JSON.parse(text.slice(start, i + 1));
    }
  }
  throw new Error('输出中的 JSON 不完整');
}

export function runBl(args, options = {}) {
  return runCommand(BL_BIN, args, { ...options, env: BL_ENV, timeoutMs: options.timeoutMs ?? 180000 });
}

export async function blJson(args, options = {}) {
  const { stdout } = await runBl([...args, '--output', 'json'], options);
  return parseLooseJson(stdout);
}

function fitText(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'string' ? part : part?.text || ''))
      .join('');
  }
  return '';
}

export async function chat(messages, options = {}) {
  const args = [
    'text',
    'chat',
    '--messages-file',
    '-',
    '--no-stream',
    '--enable-thinking',
    'false',
    '--enable-search',
    options.search ? 'true' : 'false',
    '--max-tokens',
    String(options.maxTokens ?? 2600),
    '--output',
    'json',
  ];
  if (options.temperature !== undefined) args.push('--temperature', String(options.temperature));
  if (process.env.BL_TEXT_MODEL) args.push('--model', process.env.BL_TEXT_MODEL);
  if (process.env.BL_BASE_URL) args.push('--base-url', process.env.BL_BASE_URL);

  const { stdout } = await runBl(args, {
    input: JSON.stringify(messages),
    timeoutMs: options.timeoutMs ?? 180000,
  });
  const data = parseLooseJson(stdout);
  const choice = data?.choices?.[0];
  const message = choice?.message;
  const text = fitText(message?.content).trim();
  if (!text) {
    const reason = choice?.finish_reason || 'unknown';
    const reasoning = fitText(message?.reasoning_content || message?.reasoning);
    throw new Error(
      `模型没有返回文本内容（finish_reason=${reason}${reasoning ? `，仅返回了 ${reasoning.length} 字推理内容` : ''}）`,
    );
  }
  return text;
}

function normalizePage(page, index) {
  const title = String(page?.title || '').replace(/\s+/g, ' ').trim();
  const snippet = String(page?.snippet || '').replace(/\s+/g, ' ').trim();
  if (!title && !snippet) return null;
  return {
    index: index + 1,
    title,
    hostname: String(page?.hostname || '').trim(),
    url: String(page?.url || '').trim(),
    snippet: snippet.slice(0, 700),
  };
}

export async function webSearch(query, count = 5) {
  let mcpError = null;
  try {
    const data = await blJson(
      ['search', 'web', '--mode', 'mcp', '--count', String(count), '--query', query],
      { timeoutMs: 60000 },
    );
    const textPart = data?.content?.find((item) => item?.type === 'text')?.text || '';
    try {
      const parsed = JSON.parse(textPart);
      if (Array.isArray(parsed?.pages)) {
        return {
          mode: 'mcp',
          pages: parsed.pages
            .slice(0, count)
            .map(normalizePage)
            .filter(Boolean),
        };
      }
    } catch {
      // fall through to plain-text answer
    }
    return { mode: 'mcp', pages: [], answer: textPart.slice(0, 4000) };
  } catch (err) {
    mcpError = err;
  }

  try {
    const data = await blJson(['search', 'web', '--query', query], { timeoutMs: 60000 });
    const textPart =
      data?.content?.find((item) => item?.type === 'text')?.text ||
      fitText(data?.choices?.[0]?.message?.content) ||
      '';
    return { mode: 'model', pages: [], answer: String(textPart).slice(0, 4000) };
  } catch (err) {
    throw new Error(`联网搜索失败：${mcpError.message}；兜底也失败：${err.message}`);
  }
}
