import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { getNews, rankNews } from './news.js';
import { generateScript, PLATFORMS, TARGET_DURATIONS } from './script.js';
import { listVoices } from './voice.js';
import { createJob, getJob, cancelJob } from './render.js';
import { resolveBrand } from './hyperframes.js';
import { DATA_DIR, getStoredSettings } from './settings.js';

const BATCHES_FILE = path.join(DATA_DIR, 'batches.json');
const SCHEDULER_STATE_FILE = path.join(DATA_DIR, 'scheduler-state.json');
const BGM_PRESETS = ['none', 'tech-pulse', 'calm-pad', 'minimal-beat'];
const batches = new Map();
const activeBatchControls = new Map();
let schedulerTimer = null;
let schedulerState = readSchedulerState();
let lastSchedulerError = null;

function nowIso() {
  return new Date().toISOString();
}

function clean(value, max = 500) {
  return String(value ?? '').replace(/[\u200b-\u200f\ufeff]/g, '').trim().slice(0, max);
}

function readSchedulerState() {
  try {
    const raw = JSON.parse(fsSync.readFileSync(SCHEDULER_STATE_FILE, 'utf8'));
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function writeSchedulerState() {
  try {
    fsSync.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${SCHEDULER_STATE_FILE}.${process.pid}.tmp`;
    fsSync.writeFileSync(tmp, JSON.stringify(schedulerState, null, 2), 'utf8');
    fsSync.renameSync(tmp, SCHEDULER_STATE_FILE);
  } catch {
    // ignore state persistence errors
  }
}

let pendingWrite = Promise.resolve();
function persistBatches() {
  pendingWrite = pendingWrite.then(writeBatches);
  return pendingWrite;
}

async function writeBatches() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const list = [...batches.values()].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 50);
    const tmp = `${BATCHES_FILE}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(list, null, 2), 'utf8');
    await fs.rename(tmp, BATCHES_FILE);
  } catch (err) {
    console.error('[batch persist]', err.message);
  }
}

function restoreBatches() {
  try {
    if (!fsSync.existsSync(BATCHES_FILE)) return;
    const list = JSON.parse(fsSync.readFileSync(BATCHES_FILE, 'utf8'));
    if (!Array.isArray(list)) return;
    for (const batch of list) {
      if (!batch?.id) continue;
      if (batch.status === 'running') {
        batch.status = 'interrupted';
        batch.error = 'Server restarted before the batch finished. Create a new batch to run it again.';
        batch.finishedAt = batch.finishedAt || nowIso();
        for (const item of batch.items || []) {
          if (['pending', 'running', 'rendering'].includes(item.status)) {
            item.status = 'error';
            item.error = item.error || batch.error;
          }
        }
      }
      batches.set(batch.id, batch);
    }
  } catch {
    // ignore corrupted file
  }
}

restoreBatches();

function sanitizeBatchConfig(input = {}) {
  const stored = getStoredSettings();
  const base = stored.automation || {};
  const src = { ...base, ...(input || {}) };
  const platform = PLATFORMS[src.platform] ? src.platform : 'xiaohongshu';
  const duration = TARGET_DURATIONS.includes(Number(src.duration)) ? Number(src.duration) : 45;
  const language = src.language === 'en' ? 'en' : 'zh';
  const voiceLanguage = src.voiceLanguage === 'en' ? 'en' : src.voiceLanguage === 'zh' ? 'zh' : language;
  const rateRaw = Number(src.rate ?? 1);
  const rate = Number.isFinite(rateRaw) ? Math.min(1.4, Math.max(0.7, Math.round(rateRaw * 100) / 100)) : 1;
  const bgm = BGM_PRESETS.includes(src.bgm) ? src.bgm : 'tech-pulse';
  const sfx = src.sfx === undefined ? stored.audio?.sfx !== false : Boolean(src.sfx);
  return {
    platform,
    duration,
    language,
    voiceLanguage,
    voice: clean(src.voice, 140),
    rate,
    bilingual: Boolean(src.bilingual),
    bgm,
    sfx,
    extra: clean(src.extra, 300),
    categories: Array.isArray(src.categories) ? src.categories.map((c) => clean(c, 20).toLowerCase()).filter(Boolean) : [],
    keywords: clean(src.keywords, 200),
    minScore: Math.max(0, Math.min(100, Math.round(Number(src.minScore ?? 0)) || 0)),
    brand: resolveBrand(input && input.brand ? input.brand : stored.brand),
    audio: {
      bgm,
      sfx,
      bgmVolume: Number(stored.audio?.bgmVolume) || 0.18,
    },
    preserveBrand: Boolean(input && !('brand' in input)),
  };
}

async function pickAutomationVoice(config) {
  if (config.voice) return config.voice;
  try {
    const payload = await listVoices();
    const voices = payload?.voices || [];
    const lang = config.voiceLanguage;
    const preferred =
      voices.find((voice) => !voice.cloned && (lang === 'en' ? voice.english : voice.chinese)) ||
      voices.find((voice) => !voice.cloned) ||
      voices[0];
    if (preferred?.id) return preferred.id;
  } catch {
    // handled below
  }
  throw new Error(
    `No TTS voice is available for the batch (${config.voiceLanguage}). Configure a TTS provider and add/select a voice in Settings.`,
  );
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForJob(jobId, control, timeoutMs = 15 * 60 * 1000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (control.cancelled) return { status: 'cancelled', error: 'Batch cancelled' };
    const job = getJob(jobId);
    if (!job) return { status: 'error', error: 'Render job disappeared' };
    if (job.status === 'done') return { status: 'done', result: job.result, job };
    if (job.status === 'error') return { status: 'error', error: job.error || 'Render failed', job };
    if (job.status === 'cancelled') return { status: 'cancelled', error: job.error || 'Cancelled', job };
    if (job.status === 'interrupted') return { status: 'error', error: job.error || 'Interrupted', job };
    if (control.cancelled) return { status: 'cancelled', error: 'Batch cancelled' };
    await wait(1200);
  }
  return { status: 'error', error: 'Timed out waiting for the render job', job: getJob(jobId) };
}

async function runBatch(batch, control) {
  try {
    const config = batch.config;
    if (!config.voice) {
      config.voice = await pickAutomationVoice(config);
      await persistBatches();
    }
    for (const item of batch.items) {
      if (control.cancelled) {
        item.status = item.status === 'done' || item.status === 'error' ? item.status : 'cancelled';
        continue;
      }
      if (item.status === 'done') continue;
      item.status = 'running';
      item.startedAt = nowIso();
      await persistBatches();
      try {
        const news = item.news || {};
        const scriptResult = await generateScript({
          news,
          language: config.language,
          voiceLanguage: config.voiceLanguage,
          platform: config.platform,
          targetDuration: config.duration,
          bilingual: config.bilingual,
          extra: config.extra,
        });
        if (control.cancelled) {
          item.status = 'cancelled';
          item.error = 'Batch cancelled';
          await persistBatches();
          break;
        }
        const job = createJob({
          language: config.language,
          voiceLanguage: config.voiceLanguage,
          news,
          platform: config.platform,
          voice: config.voice,
          rate: config.rate,
          script: scriptResult.script,
          research: scriptResult.research,
          bilingual: config.bilingual,
          brand: config.brand,
          audio: config.audio,
          factChecked: false,
        });
        item.jobId = job.id;
        if (control) control.currentJobId = job.id;
        item.status = 'rendering';
        item.script = {
          title: scriptResult.script.title,
          risk: scriptResult.script.risk || null,
          sceneCount: scriptResult.script.scenes.length,
        };
        await persistBatches();
        const outcome = await waitForJob(job.id, control);
        if (control) control.currentJobId = null;
        item.finishedAt = nowIso();
        if (outcome.status === 'done') {
          item.status = 'done';
          item.error = null;
          item.result = {
            videoUrl: outcome.result?.videoUrl,
            coverUrl: outcome.result?.coverUrl,
            subtitlesUrl: outcome.result?.subtitlesUrl,
            publishUrl: outcome.result?.publishUrl,
            duration: outcome.result?.duration,
            risk: outcome.result?.risk || scriptResult.script.risk || null,
            title: outcome.result?.script?.title || scriptResult.script.title,
          };
        } else if (outcome.status === 'cancelled') {
          item.status = 'cancelled';
          item.error = outcome.error || 'Cancelled';
          if (control.cancelled) {
            await persistBatches();
            break;
          }
        } else {
          item.status = 'error';
          item.error = outcome.error || 'Render failed';
        }
      } catch (err) {
        item.status = 'error';
        item.error = err?.message || 'Unknown error';
        item.finishedAt = nowIso();
      }
      await persistBatches();
    }
    if (control.cancelled) {
      for (const item of batch.items) {
        if (['pending', 'running', 'rendering'].includes(item.status)) {
          item.status = 'cancelled';
          item.finishedAt = nowIso();
        }
      }
      batch.status = 'cancelled';
      batch.error = 'Batch cancelled';
    } else {
      const failed = batch.items.filter((item) => item.status === 'error').length;
      const done = batch.items.filter((item) => item.status === 'done').length;
      const cancelled = batch.items.filter(item => item.status === 'cancelled').length;
      batch.status = done === batch.items.length ? 'done' : done ? 'partial' : failed ? 'error' : 'cancelled';
      batch.error = cancelled ? `${done} completed, ${failed} failed, ${cancelled} cancelled` : failed ? `${failed} of ${batch.items.length} items failed (${done} completed)` : null;
    }
    batch.finishedAt = nowIso();
    await persistBatches();
  } catch (err) {
    batch.status = 'error';
    batch.error = err?.message || 'Unknown batch error';
    batch.finishedAt = nowIso();
    await persistBatches();
  } finally {
    activeBatchControls.delete(batch.id);
  }
}

function startBatch(batch, control) {
  activeBatchControls.set(batch.id, control);
  batches.set(batch.id, batch);
  persistBatches();
  runBatch(batch, control).catch((err) => {
    console.error('[batch]', err);
  });
  return batch;
}

function makeBatchItems(newsItems) {
  return (newsItems || []).slice(0, 10).map((item) => ({
    newsId: item.id || '',
    title: clean(item.title, 160),
    sourceLabel: clean(item.sourceLabel, 40),
    status: 'pending',
    error: null,
    jobId: null,
    result: null,
    startedAt: null,
    finishedAt: null,
    news: {
      title: clean(item.title, 160),
      summary: clean(item.summary, 400),
      url: clean(item.url, 500),
      sourceLabel: clean(item.sourceLabel, 40),
      sourceId: clean(item.sourceId, 40),
      publishedAt: item.publishedAt || null,
    },
    score: item.score ?? null,
  }));
}

export async function createBatch(body = {}) {
  const count = Math.max(1, Math.min(10, Math.round(Number(body.count) || 3)));
  let items = Array.isArray(body.news) ? body.news : Array.isArray(body.items) ? body.items : [];
  let autoPickMeta = null;

  if (!items.length) {
    const rules = {
      categories: Array.isArray(body.categories)
        ? body.categories
        : body.config?.categories ?? getStoredSettings().automation?.categories ?? [],
      keywords: body.keywords ?? body.config?.keywords ?? getStoredSettings().automation?.keywords ?? '',
      minScore: body.minScore ?? body.config?.minScore ?? getStoredSettings().automation?.minScore ?? 0,
    };
    const payload = await getNews({ force: Boolean(body.forceRefresh) });
    const picked = rankNews(payload.items || [], rules, count);
    items = picked;
    autoPickMeta = {
      trigger: body.trigger || 'manual',
      rules,
      requested: count,
      pickedIds: picked.map((item) => item.id),
    };
    if (!items.length) {
      throw Object.assign(new Error('No news items matched the topic rules. Lower the minimum score or broaden categories/keywords.'), { status: 400 });
    }
  }
  items = items.slice(0, 10);
  const config = sanitizeBatchConfig(body.config || {});
  const id = `b${Date.now().toString(36)}${randomBytes(3).toString('hex')}`;
  const batch = {
    id,
    status: 'running',
    createdAt: nowIso(),
    finishedAt: null,
    error: null,
    trigger: autoPickMeta?.trigger || body.trigger || 'manual',
    autoPick: autoPickMeta,
    config: {
      platform: config.platform,
      duration: config.duration,
      language: config.language,
      voiceLanguage: config.voiceLanguage,
      voice: config.voice,
      rate: config.rate,
      bilingual: config.bilingual,
      bgm: config.bgm,
      sfx: config.sfx,
      extra: config.extra,
      categories: config.categories,
      keywords: config.keywords,
      minScore: config.minScore,
      brand: config.brand,
      audio: config.audio,
    },
    items: makeBatchItems(items),
  };
  const control = {
    cancelled: false,
    currentJobId: null,
    cancel() {
      this.cancelled = true;
      if (this.currentJobId) {
        try {
          cancelJob(this.currentJobId);
        } catch {
          // ignore
        }
      }
    },
  };
  activeBatchControls.set(id, control);
  batches.set(id, batch);
  await persistBatches();
  runBatch(batch, control).catch((err) => {
    console.error('[batch]', err);
  });
  return batch;
}

export function getBatch(id) {
  return batches.get(id) || null;
}

export function listBatches(limit = 20) {
  return [...batches.values()]
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .slice(0, limit);
}

export function cancelBatch(id) {
  const batch = batches.get(id);
  if (!batch) throw Object.assign(new Error('Batch not found'), { status: 404 });
  if (batch.status !== 'running') return batch;
  batch.cancelRequested = true;
  const control = activeBatchControls.get(id);
  control?.cancel();
  const runningItem = batch.items.find((item) => item.jobId && ['rendering', 'running'].includes(item.status));
  if (runningItem?.jobId) {
    try {
      cancelJob(runningItem.jobId);
    } catch {
      // job may already have ended
    }
  }
  persistBatches();
  return batch;
}

function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseTimeMinutes(value) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value || '').trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function computeNextRun(automation, now = new Date()) {
  if (!automation?.enabled) return null;
  const minutes = parseTimeMinutes(automation.time);
  if (minutes === null) return null;
  const next = new Date(now);
  next.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  return next.toISOString();
}

async function runScheduledBatch({ scheduled = true } = {}) {
  const stored = getStoredSettings();
  const automation = stored.automation || {};
  const batch = await createBatch({
    count: automation.count || 3,
    categories: automation.categories || [],
    keywords: automation.keywords || '',
    minScore: automation.minScore ?? 55,
    trigger: scheduled ? 'schedule' : 'manual',
    config: {
      ...automation,
      brand: stored.brand,
      audio: { bgm: automation.bgm, sfx: automation.sfx, bgmVolume: stored.audio?.bgmVolume ?? 0.18 },
    },
  });
  return batch;
}

export async function runAutomationNow(overrides = {}) {
  const stored = getStoredSettings();
  const automation = { ...(stored.automation || {}), ...(overrides || {}) };
  const batch = await createBatch({
    count: automation.count || 3,
    categories: automation.categories || [],
    keywords: automation.keywords || '',
    minScore: automation.minScore ?? 55,
    trigger: 'manual',
    config: {
      ...automation,
      brand: stored.brand,
      audio: { bgm: automation.bgm, sfx: automation.sfx, bgmVolume: stored.audio?.bgmVolume ?? 0.18 },
    },
  });
  schedulerState.lastManualRunAt = nowIso();
  schedulerState.lastRunAt = nowIso();
  schedulerState.lastBatchId = batch.id;
  schedulerState.lastError = null;
  lastSchedulerError = null;
  writeSchedulerState();
  return batch;
}

export async function checkSchedule(now = new Date()) {
  const stored = getStoredSettings();
  const automation = stored.automation || {};
  if (!automation.enabled) return { ran: false, reason: 'disabled' };
  const minutes = parseTimeMinutes(automation.time);
  if (minutes === null) return { ran: false, reason: 'invalid time' };
  const today = localDateKey(now);
  if (schedulerState.lastRunDate === today) return { ran: false, reason: 'already ran today' };
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  if (currentMinutes < minutes || currentMinutes > minutes + 3) return { ran: false, reason: 'not scheduled time' };
  if ([...activeBatchControls.keys()].length > 0) return { ran: false, reason: 'batch already running' };
  try {
    const batch = await runScheduledBatch({ scheduled: true });
    schedulerState.lastRunDate = today;
    schedulerState.lastRunAt = nowIso();
    schedulerState.lastBatchId = batch.id;
    schedulerState.lastError = null;
    lastSchedulerError = null;
    writeSchedulerState();
    return { ran: true, batchId: batch.id };
  } catch (err) {
    lastSchedulerError = err.message;
    schedulerState.lastError = err.message;
    writeSchedulerState();
    return { ran: false, reason: err.message };
  }
}

export function getAutomationStatus() {
  const stored = getStoredSettings();
  const automation = stored.automation || {};
  const running = [...activeBatchControls.keys()];
  return {
    enabled: Boolean(automation.enabled),
    time: automation.time || '08:00',
    nextRun: computeNextRun(automation),
    lastRunAt: schedulerState.lastRunAt || null,
    lastRunDate: schedulerState.lastRunDate || null,
    lastBatchId: schedulerState.lastBatchId || null,
    lastError: lastSchedulerError || schedulerState.lastError || null,
    activeBatches: running,
    automation,
  };
}

export function startScheduler() {
  if (schedulerTimer) return schedulerTimer;
  const tick = () => {
    checkSchedule().catch((err) => {
      lastSchedulerError = err.message;
    });
  };
  schedulerTimer = setInterval(tick, 30000);
  schedulerTimer.unref?.();
  setTimeout(tick, 5000).unref?.();
  return schedulerTimer;
}

export function stopScheduler() {
  if (schedulerTimer) clearInterval(schedulerTimer);
  schedulerTimer = null;
}
