import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getNews } from './news.js';
import { getLeaderboard } from './leaderboard.js';
import { generateScript } from './script.js';
import { listVoices, getVoicePreview, TTS_MODEL } from './voice.js';
import { getLlmInfo } from './llm.js';
import { createJob, getJob, listOutputs, OUTPUT_DIR } from './render.js';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const PUBLIC_DIR = path.join(ROOT, 'public');
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 8787);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function sendJson(res, status, payload) {
  if (res.writableEnded) return;
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function sendError(res, status, message) {
  sendJson(res, status, { error: message });
}

async function readJsonBody(req, limit = 2 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > limit) throw Object.assign(new Error('请求内容过大'), { status: 413 });
    chunks.push(chunk);
  }
  if (!total) return {};
  const text = Buffer.concat(chunks).toString('utf8');
  try {
    return JSON.parse(text);
  } catch {
    throw Object.assign(new Error('请求体不是合法 JSON'), { status: 400 });
  }
}

function resolveWithin(baseDir, urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const full = path.resolve(baseDir, `.${path.sep}${decoded.replace(/^[/\\]+/, '')}`);
  const baseWithSep = baseDir.endsWith(path.sep) ? baseDir : baseDir + path.sep;
  if (full !== baseDir && !full.startsWith(baseWithSep)) return null;
  return full;
}

function parseRange(header, size) {
  if (!header) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(String(header).trim());
  if (!match) return { invalid: true };
  let start = match[1] === '' ? null : Number(match[1]);
  let end = match[2] === '' ? null : Number(match[2]);
  if (start === null && end === null) return { invalid: true };
  if (start === null) {
    start = Math.max(0, size - end);
    end = size - 1;
  } else if (end === null || end >= size) {
    end = size - 1;
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) {
    return { invalid: true };
  }
  return { start, end };
}

async function serveFile(req, res, filePath, options = {}) {
  let stat;
  try {
    stat = await fsp.stat(filePath);
  } catch {
    sendError(res, 404, '文件不存在');
    return;
  }
  if (stat.isDirectory()) {
    sendError(res, 404, '文件不存在');
    return;
  }

  const type = options.contentType || MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
  const headers = {
    'Content-Type': type,
    'Accept-Ranges': 'bytes',
    'Cache-Control': options.cacheControl || 'no-cache',
  };
  if (options.downloadName) {
    headers['Content-Disposition'] = `attachment; filename="${options.downloadName.replace(/["\\]/g, '')}"`;
  }

  const range = parseRange(req.headers.range, stat.size);
  if (range?.invalid) {
    res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
    res.end();
    return;
  }
  if (range) {
    const { start, end } = range;
    headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
    headers['Content-Length'] = end - start + 1;
    res.writeHead(206, headers);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  headers['Content-Length'] = stat.size;
  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

function withTimeout(promise, ms, label) {
  let timer;
  return Promise.race([
    promise.finally(() => clearTimeout(timer)),
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} 超时`)), ms);
    }),
  ]);
}

async function handleApi(req, res, url) {
  const { pathname, searchParams } = url;

  if (req.method === 'GET' && pathname === '/api/health') {
    sendJson(res, 200, { ok: true, ttsModel: TTS_MODEL, llm: getLlmInfo(), time: new Date().toISOString() });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/news') {
    const force = searchParams.get('refresh') === '1';
    try {
      const payload = await getNews({ force });
      sendJson(res, 200, payload);
    } catch (err) {
      sendError(res, 502, `新闻抓取失败：${err.message}`);
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/leaderboard') {
    const force = searchParams.get('refresh') === '1';
    try {
      const payload = await getLeaderboard({ force });
      sendJson(res, 200, payload);
    } catch (err) {
      sendError(res, 502, `Leaderboard fetch failed: ${err.message}`);
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/voices') {
    try {
      const payload = await listVoices({ force: searchParams.get('refresh') === '1' });
      sendJson(res, 200, payload);
    } catch (err) {
      sendError(res, 502, `获取音色列表失败：${err.message}`);
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/voice-preview') {
    const voice = searchParams.get('voice') || '';
    const rate = Number(searchParams.get('rate') || 1);
    const language = searchParams.get('lang') === 'en' ? 'en' : 'zh';
    try {
      const file = await withTimeout(getVoicePreview({ voice, rate, language }), 90000, '试听生成');
      await serveFile(req, res, file, { contentType: 'audio/mpeg', cacheControl: 'public, max-age=86400' });
    } catch (err) {
      sendError(res, 500, `试听生成失败：${err.message}`);
    }
    return;
  }

  if (req.method === 'POST' && pathname === '/api/script') {
    try {
      const body = await readJsonBody(req);
      const result = await generateScript(body);
      sendJson(res, 200, result);
    } catch (err) {
      const status = err.status || (/缺少|Missing/i.test(String(err.message)) ? 400 : 500);
      sendError(res, status, err.message || '脚本生成失败');
    }
    return;
  }

  if (req.method === 'POST' && pathname === '/api/render') {
    try {
      const body = await readJsonBody(req);
      const job = createJob(body);
      sendJson(res, 202, { jobId: job.id, job });
    } catch (err) {
      const status = err.status || 400;
      sendError(res, status, err.message || '创建渲染任务失败');
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/jobs') {
    try {
      const metas = await listOutputs(12);
      sendJson(res, 200, { jobs: metas });
    } catch (err) {
      sendError(res, 500, err.message);
    }
    return;
  }

  const jobMatch = pathname.match(/^\/api\/jobs\/([A-Za-z0-9_-]+)$/);
  if (req.method === 'GET' && jobMatch) {
    const job = getJob(jobMatch[1]);
    if (!job) {
      sendError(res, 404, '任务不存在');
      return;
    }
    sendJson(res, 200, {
      id: job.id,
      status: job.status,
      step: job.step,
      progress: job.progress,
      detail: job.detail,
      logs: job.logs,
      error: job.error,
      createdAt: job.createdAt,
      finishedAt: job.finishedAt,
      result: job.result,
    });
    return;
  }

  sendError(res, 404, '接口不存在');
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const { pathname } = url;
    const method = req.method || 'GET';

    if (pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }

    if (method !== 'GET' && method !== 'HEAD') {
      sendError(res, 405, 'Method Not Allowed');
      return;
    }

    if (pathname.startsWith('/output/')) {
      const relPath = pathname.slice('/output/'.length);
      if (!relPath || relPath.includes('..')) {
        sendError(res, 404, '文件不存在');
        return;
      }
      // Only expose finished deliverables and covers, not the raw project/scene sources.
      const allowed = /^[A-Za-z0-9_-]+\/(video\.mp4|cover\.jpg|meta\.json)$/.test(relPath);
      if (!allowed) {
        sendError(res, 404, '文件不存在');
        return;
      }
      const filePath = resolveWithin(OUTPUT_DIR, relPath);
      if (!filePath) {
        sendError(res, 404, '文件不存在');
        return;
      }
      const [jobId, fileName] = relPath.split('/');
      const ext = path.extname(fileName);
      const downloadName =
        url.searchParams.get('download') === '1' ? `news2frame-${jobId}${ext === '.mp4' ? '.mp4' : ext === '.jpg' ? '.jpg' : '.json'}` : undefined;
      await serveFile(req, res, filePath, { downloadName });
      return;
    }

    let requested = pathname === '/' ? '/index.html' : pathname;
    if (requested === '/favicon.ico' && !fs.existsSync(path.join(PUBLIC_DIR, 'favicon.ico'))) {
      res.writeHead(204);
      res.end();
      return;
    }
    const filePath = resolveWithin(PUBLIC_DIR, requested);
    if (!filePath) {
      sendError(res, 403, 'Forbidden');
      return;
    }
    await serveFile(req, res, filePath, {
      cacheControl: pathname === '/' ? 'no-cache' : 'public, max-age=60',
    });
  } catch (err) {
    console.error('[server error]', err);
    if (!res.headersSent) {
      sendError(res, err.status || 500, err.message || '服务器内部错误');
    } else {
      res.end();
    }
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`端口 ${PORT} 已被占用，请设置 PORT 环境变量后重试，例如：PORT=8790 npm start`);
    process.exit(1);
  }
  throw err;
});

server.listen(PORT, HOST, () => {
  console.log(`\n  News2Frame 已启动 → http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}\n`);
  console.log(`  新闻源：TechCrunch / The Verge / Ars Technica / WIRED / MIT / Hugging Face / The Decoder / MarkTechPost / Simon Willison / Ollama / llama.cpp / vLLM / Hacker News 等 18 个`);
  console.log(`  LLM 评分榜：LiveBench（livebench.ai）`);
  const llm = getLlmInfo();
  console.log(`  LLM：${llm.configured ? `${llm.label} · ${llm.model}` : `未配置（${llm.error}）`} | 联网检索：${llm.configured ? llm.research : '—'}`);
  console.log(`  TTS 模型：${TTS_MODEL}\n`);
});
