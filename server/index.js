import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream';
import { checkRequest, parseAllowedHosts } from './security.js';
import { getNews, autoPickNews } from './news.js';
import { getLeaderboards } from './leaderboards.js';
import { getTrendingModels, getModelInfo } from './modelinfo.js';
import { generateScript } from './script.js';
import { listVoices, getVoicePreview, getTtsInfo, getTtsCatalog, cloneVoice, synthesizeSpeechDetailed } from './voice.js';
import {
  getLlmInfo,
  getProviderCatalog,
  testLlmConnection,
  listOllamaModels,
  resolveLlmConfig,
  PROVIDER_CATALOG,
} from './llm.js';
import {
  createJob,
  getJobSummary,
  listJobs,
  listOutputs,
  cancelJob,
  retryJob,
  getStorageInfo,
  cleanupOutputs,
  exportJobBundle,
  OUTPUT_DIR,
} from './render.js';
import {
  getStoredSettings,
  getSafeSettings,
  getSettingsMetadata,
  updateSettings,
  resetSettingsSection,
  DATA_DIR,
  TTS_PROVIDERS,
} from './settings.js';
import {
  createBatch,
  getBatch,
  listBatches,
  cancelBatch,
  runAutomationNow,
  getAutomationStatus,
  startScheduler,
} from './batch.js';

import { APP_ROOT } from './paths.js';

const PUBLIC_DIR = path.join(APP_ROOT, 'public');
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 8787);
const ALLOWED_HOSTS = parseAllowedHosts(process.env.NEWS2FRAME_ALLOWED_HOSTS);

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
  '.srt': 'application/x-subrip; charset=utf-8',
  '.zip': 'application/zip',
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
    // pipeline closes the file when the client aborts and swallows the error.
    pipeline(fs.createReadStream(filePath, { start, end }), res, () => {});
    return;
  }

  headers['Content-Length'] = stat.size;
  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  pipeline(fs.createReadStream(filePath), res, () => {});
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

function keySourceFor(provider, mapKeys, spec) {
  if (provider && mapKeys?.[provider]) return 'saved';
  if (spec?.apiKeyEnv && process.env[spec.apiKeyEnv]) return 'env';
  return 'none';
}

function keyAvailabilityMap(storedKeys, catalog) {
  const map = {};
  for (const spec of catalog) {
    const envName = spec.apiKeyEnv || '';
    map[spec.id] = {
      saved: Boolean(storedKeys?.[spec.id]),
      env: Boolean(envName && process.env[envName]),
      envName,
      needsKey: Boolean(spec.needsKey),
      clone: Boolean(spec.clone),
    };
  }
  return map;
}

function settingsResponse() {
  const stored = getStoredSettings();
  const safe = getSafeSettings();
  const llmProvider = stored.llm.provider || (process.env.LLM_PROVIDER || 'bailian').toLowerCase();
  const ttsProvider = stored.tts.provider || (process.env.TTS_PROVIDER || 'bailian').toLowerCase();
  const llmSpec = PROVIDER_CATALOG[llmProvider] || null;
  const ttsCatalog = getTtsCatalog();
  const ttsSpec = ttsCatalog.find((item) => item.id === ttsProvider) || null;
  return {
    settings: {
      ...safe,
      llm: {
        ...safe.llm,
        keySource: keySourceFor(llmProvider, stored.llm.keys, llmSpec),
        effectiveProvider: llmProvider,
        modelByProvider: stored.llm.models,
        baseUrlByProvider: stored.llm.baseUrls,
        keyAvailability: keyAvailabilityMap(stored.llm.keys, getProviderCatalog()),
      },
      tts: {
        ...safe.tts,
        keySource: keySourceFor(ttsProvider, stored.tts.keys, ttsSpec),
        effectiveProvider: ttsProvider,
        modelByProvider: stored.tts.models,
        baseUrlByProvider: stored.tts.baseUrls,
        keyAvailability: keyAvailabilityMap(stored.tts.keys, ttsCatalog),
      },
    },
    meta: getSettingsMetadata(),
    llmProviders: getProviderCatalog(),
    ttsProviders: ttsCatalog,
    llm: getLlmInfo(),
    tts: getTtsInfo(),
  };
}

function stripPayload(job) {
  if (!job) return job;
  const { payload, ...rest } = job;
  void payload;
  return rest;
}

async function handleApi(req, res, url) {
  const { pathname, searchParams } = url;

  if (req.method === 'GET' && pathname === '/api/health') {
    sendJson(res, 200, {
      ok: true,
      ttsModel: getTtsInfo().model || '',
      tts: getTtsInfo(),
      llm: getLlmInfo(),
      time: new Date().toISOString(),
    });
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

  if (req.method === 'POST' && pathname === '/api/news/auto-pick') {
    try {
      const body = await readJsonBody(req);
      const { picked, payload } = await autoPickNews({
        rules: { categories: body.categories || [], keywords: body.keywords || '', minScore: body.minScore ?? 0 },
        count: body.count || 3,
      });
      sendJson(res, 200, {
        items: picked,
        dateLabel: payload.dateLabel,
        dateLabelEn: payload.dateLabelEn,
        dateISO: payload.dateISO,
        updatedAt: payload.updatedAt,
      });
    } catch (err) {
      sendError(res, 502, err.message);
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/leaderboards') {
    const force = searchParams.get('refresh') === '1';
    const source = searchParams.get('source') || '';
    try {
      const payload = await getLeaderboards({ force, source });
      sendJson(res, 200, payload);
    } catch (err) {
      sendError(res, 502, `Leaderboards fetch failed: ${err.message}`);
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/leaderboard') {
    const force = searchParams.get('refresh') === '1';
    try {
      const payload = await getLeaderboards({ force, source: 'livebench' });
      const livebench = payload.sources.find((item) => item.id === 'livebench');
      if (livebench?.ok === false) throw new Error(livebench.error || 'LiveBench unavailable');
      sendJson(res, 200, {
        version: livebench?.releaseLabel || '',
        label: livebench?.releaseLabel || '',
        categories: livebench?.categories || [],
        models: livebench?.models || [],
        history: livebench?.history || [],
        updatedAt: livebench?.updatedAt,
      });
    } catch (err) {
      sendError(res, 502, `Leaderboard fetch failed: ${err.message}`);
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/models/trending') {
    try {
      const payload = await getTrendingModels({ limit: Number(searchParams.get('limit') || 15), force: searchParams.get('refresh') === '1' });
      sendJson(res, 200, payload);
    } catch (err) {
      sendError(res, 502, err.message);
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/model-info') {
    const modelId = searchParams.get('model') || '';
    try {
      const info = await getModelInfo(modelId, { force: searchParams.get('refresh') === '1' });
      sendJson(res, 200, info);
    } catch (err) {
      sendError(res, err.status || 404, err.message);
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/settings') {
    sendJson(res, 200, settingsResponse());
    return;
  }

  if (req.method === 'PUT' && pathname === '/api/settings') {
    try {
      const body = await readJsonBody(req, 1024 * 1024);
      updateSettings(body);
      sendJson(res, 200, settingsResponse());
    } catch (err) {
      sendError(res, err.status || 400, err.message);
    }
    return;
  }

  if (req.method === 'POST' && pathname === '/api/settings/reset') {
    try {
      const body = await readJsonBody(req);
      resetSettingsSection(body.section);
      sendJson(res, 200, settingsResponse());
    } catch (err) {
      sendError(res, err.status || 400, err.message);
    }
    return;
  }

  if (req.method === 'POST' && pathname === '/api/llm/test') {
    try {
      const body = await readJsonBody(req);
      const draft = body.llm && typeof body.llm === 'object' ? body.llm : body;
      const result = await testLlmConnection(draft);
      sendJson(res, 200, result);
    } catch (err) {
      sendError(res, err.status || 500, err.message);
    }
    return;
  }

  if (req.method === 'POST' && pathname === '/api/ollama/models') {
    try {
      const body = await readJsonBody(req);
      const result = await listOllamaModels({ baseUrl: body.baseUrl || '', draft: body.llm || null });
      sendJson(res, 200, result);
    } catch (err) {
      sendError(res, 500, err.message);
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/voices') {
    try {
      const payload = await listVoices({
        force: searchParams.get('refresh') === '1',
        provider: searchParams.get('provider') || '',
      });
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

  if (req.method === 'POST' && pathname === '/api/tts/scene-preview') {
    const out = path.join(DATA_DIR, 'tmp', `scene-preview-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.mp3`);
    try {
      const body = await readJsonBody(req, 512 * 1024);
      const text = String(body.text || '').replace(/[\u200b-\u200f\ufeff]/g, '').trim();
      if (!text) throw Object.assign(new Error('Scene narration text is empty'), { status: 400 });
      if (text.length > 2000) throw Object.assign(new Error('Scene narration text is too long'), { status: 400 });
      const voice = String(body.voice || '').trim();
      if (!voice) throw Object.assign(new Error('TTS voice is required'), { status: 400 });
      const rateRaw = Number(body.rate ?? 1);
      const rate = Number.isFinite(rateRaw) ? Math.min(1.4, Math.max(0.7, Math.round(rateRaw * 100) / 100)) : 1;
      const instruction = String(body.instruction || '').trim().slice(0, 160);
      const language = body.language === 'en' ? 'en' : 'zh';
      await fsp.mkdir(path.dirname(out), { recursive: true });
      const result = await synthesizeSpeechDetailed({ text, voice, rate, instruction, language, out });
      const audio = await fsp.readFile(out);
      res.writeHead(200, {
        'Content-Type': 'audio/mpeg',
        'Content-Length': audio.length,
        'Cache-Control': 'no-store',
        'X-TTS-Provider': result.provider || '',
        'X-TTS-Fallback': result.fallbackUsed ? '1' : '0',
      });
      res.end(audio);
    } catch (err) {
      sendError(res, err.status || 500, err.message || 'Scene voice preview failed');
    } finally {
      fsp.rm(out, { force: true }).catch(() => {});
    }
    return;
  }

  if (req.method === 'POST' && pathname === '/api/voices/clone') {
    try {
      const body = await readJsonBody(req, 40 * 1024 * 1024);
      const voice = await cloneVoice({
        name: body.name,
        audio: body.audio,
        filename: body.filename || '',
        mime: body.mime || '',
        description: body.description || '',
        language: body.language === 'zh' ? 'zh' : 'en',
        provider: body.provider || '',
      });
      sendJson(res, 201, { voice });
    } catch (err) {
      sendError(res, err.status || 400, err.message || 'Voice clone failed');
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
      sendJson(res, 202, { jobId: job.id, job: getJobSummary(job.id) });
    } catch (err) {
      const status = err.status || 400;
      sendError(res, status, err.message || '创建渲染任务失败');
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/jobs') {
    try {
      const limit = Math.max(1, Math.min(100, Number(searchParams.get('limit') || 30)));
      const list = await listJobs(limit);
      sendJson(res, 200, { jobs: list });
    } catch (err) {
      sendError(res, 500, err.message);
    }
    return;
  }

  const jobMatch = pathname.match(/^\/api\/jobs\/([A-Za-z0-9_-]+)$/);
  if (req.method === 'GET' && jobMatch) {
    const job = getJobSummary(jobMatch[1]);
    if (!job) {
      sendError(res, 404, '任务不存在');
      return;
    }
    sendJson(res, 200, job);
    return;
  }

  const jobActionMatch = pathname.match(/^\/api\/jobs\/([A-Za-z0-9_-]+)\/(cancel|retry|export)$/);
  if (req.method === 'POST' && jobActionMatch) {
    const [, id, action] = jobActionMatch;
    try {
      if (action === 'cancel') {
        cancelJob(id);
        sendJson(res, 200, { job: getJobSummary(id) });
        return;
      }
      if (action === 'retry') {
        const job = retryJob(id);
        sendJson(res, 202, { jobId: job.id, job: getJobSummary(job.id) });
        return;
      }
      const bundle = await exportJobBundle(id);
      const { meta, ...rest } = bundle;
      void meta;
      sendJson(res, 200, rest);
      return;
    } catch (err) {
      sendError(res, err.status || 400, err.message);
      return;
    }
  }

  if (req.method === 'GET' && pathname === '/api/storage') {
    try {
      sendJson(res, 200, await getStorageInfo());
    } catch (err) {
      sendError(res, 500, err.message);
    }
    return;
  }

  if (req.method === 'POST' && pathname === '/api/cleanup') {
    try {
      const body = await readJsonBody(req);
      const result = await cleanupOutputs({ keep: body.keep });
      sendJson(res, 200, { ...result, storage: await getStorageInfo() });
    } catch (err) {
      sendError(res, err.status || 500, err.message);
    }
    return;
  }

  if (req.method === 'POST' && pathname === '/api/batch') {
    try {
      const body = await readJsonBody(req, 4 * 1024 * 1024);
      const batch = await createBatch(body);
      sendJson(res, 202, { batchId: batch.id, batch });
    } catch (err) {
      sendError(res, err.status || 400, err.message);
    }
    return;
  }

  if (req.method === 'POST' && pathname === '/api/batch/auto') {
    try {
      const body = await readJsonBody(req);
      const batch = await runAutomationNow(body && Object.keys(body).length ? body : undefined);
      sendJson(res, 202, { batchId: batch.id, batch });
    } catch (err) {
      sendError(res, err.status || 400, err.message);
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/batches') {
    try {
      const limit = Math.max(1, Math.min(50, Number(searchParams.get('limit') || 20)));
      sendJson(res, 200, { batches: listBatches(limit) });
    } catch (err) {
      sendError(res, 500, err.message);
    }
    return;
  }

  const batchMatch = pathname.match(/^\/api\/batches\/([A-Za-z0-9_-]+)$/);
  if (req.method === 'GET' && batchMatch) {
    const batch = getBatch(batchMatch[1]);
    if (!batch) {
      sendError(res, 404, 'Batch not found');
      return;
    }
    sendJson(res, 200, batch);
    return;
  }

  const batchCancelMatch = pathname.match(/^\/api\/batches\/([A-Za-z0-9_-]+)\/cancel$/);
  if (req.method === 'POST' && batchCancelMatch) {
    try {
      const batch = cancelBatch(batchCancelMatch[1]);
      sendJson(res, 200, { batch });
    } catch (err) {
      sendError(res, err.status || 400, err.message);
    }
    return;
  }

  if (req.method === 'GET' && pathname === '/api/automation') {
    sendJson(res, 200, getAutomationStatus());
    return;
  }

  sendError(res, 404, '接口不存在');
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    const { pathname } = url;
    const method = req.method || 'GET';

    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    const blocked = checkRequest({ method, pathname, headers: req.headers }, ALLOWED_HOSTS);
    if (blocked) {
      sendError(res, 403, blocked);
      return;
    }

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
      const allowed = /^[A-Za-z0-9_-]+\/(video\.mp4|cover\.jpg|meta\.json|subtitles\.srt|publish\.json|bundle\.zip)$/.test(relPath);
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
        url.searchParams.get('download') === '1'
          ? `news2frame-${jobId}${ext === '.mp4' ? '.mp4' : ext === '.jpg' ? '.jpg' : ext === '.zip' ? '.zip' : ext === '.srt' ? '.srt' : '.json'}`
          : undefined;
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
  console.log(`  LLM 评分榜：LiveBench / LMArena / Artificial Analysis / SWE-bench / OpenCompass`);
  const llm = getLlmInfo();
  const tts = getTtsInfo();
  console.log(`  LLM：${llm.configured ? `${llm.label} · ${llm.model} · research ${llm.research}` : `未配置（${llm.error}）`}`);
  console.log(`  TTS：${tts.configured ? `${tts.label} · ${tts.model}` : `未配置（${tts.error}）`}`);
  if (!tts.configured) console.log(`  （TTS 配置可在网页 Settings 中修改）`);
  console.log(`  数据目录：${DATA_DIR}`);
  console.log(`  输出目录：${OUTPUT_DIR}`);
  startScheduler();
  console.log('  自动排期已启动（在 Settings → Automation 中开启每日定时生成）\n');
});
