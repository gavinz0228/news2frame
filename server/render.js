import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { runCommand } from './proc.js';
import { synthesizeSpeechDetailed, probeAudioDuration, listVoices, getTtsInfo } from './voice.js';
import {
  buildTimeline,
  writeCompositionProject,
  writeCoverProject,
  resolveBrand,
  FPS,
  HEIGHT,
  WIDTH,
} from './hyperframes.js';
import {
  PLATFORMS,
  SCRIPT_LIMITS,
  MIDDLE_KINDS,
  SCENE_KINDS,
  normalizeHashtags,
  buildVariants,
  assessRisk,
} from './script.js';
import { fetchArticleMedia, assignSceneMedia } from './media.js';
import { writeSrt } from './subtitles.js';
import { ensureAudioAssets, mixBgmWithDucking } from './audio.js';
import { APP_ROOT, OUTPUT_DIR } from './paths.js';
import { DATA_DIR, getStoredSettings, resolveTool } from './settings.js';

export { OUTPUT_DIR };
export const JOBS_DIR = path.join(DATA_DIR, 'jobs');
const TTS_CONCURRENCY = 2;
const BGM_PRESETS = ['none', 'tech-pulse', 'calm-pad', 'minimal-beat'];

const jobs = new Map();
const activeControls = new Map();
const renderQueue = [];
let activeRenders = 0;
const MAX_STORED_FAILED_JOBS = 100;

// Each render drives a headless browser and ffmpeg, so jobs wait their turn.
export function renderConcurrency(env = process.env) {
  const value = Math.round(Number(getStoredSettings().outputs.concurrency || env.NEWS2FRAME_RENDER_CONCURRENCY || 1));
  return Number.isFinite(value) ? Math.min(4, Math.max(1, value)) : 1;
}

function pumpRenderQueue() {
  while (activeRenders < renderConcurrency() && renderQueue.length) {
    const entry = renderQueue.shift();
    activeRenders += 1;
    entry.start().finally(() => {
      activeRenders -= 1;
      pumpRenderQueue();
    });
  }
}

function tx(language, zh, en) {
  return language === 'en' ? en : zh;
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

function nowIso() {
  return new Date().toISOString();
}

function persistJobSync(job) {
  try {
    fsSync.mkdirSync(JOBS_DIR, { recursive: true });
    const file = path.join(JOBS_DIR, `${job.id}.json`);
    const tmp = `${file}.${process.pid}.tmp`;
    fsSync.writeFileSync(tmp, JSON.stringify(job, null, 2), 'utf8');
    fsSync.renameSync(tmp, file);
  } catch (err) {
    console.error('[job persist]', err.message);
  }
}

function log(job, message) {
  job.logs.push({ time: nowIso(), message });
  if (job.logs.length > 200) job.logs.shift();
  persistJobSync(job);
}

function setStep(job, step, progress, detail) {
  job.step = step;
  if (progress !== undefined) job.progress = Math.max(job.progress, Math.min(100, Math.round(progress)));
  if (detail !== undefined) job.detail = detail;
  persistJobSync(job);
}

function defaultBadge(kind, index, language) {
  if (language === 'en') {
    if (kind === 'hook') return 'Hot Topic';
    if (kind === 'ending') return 'Final Take';
    if (kind === 'data') return 'Key Fact';
    if (kind === 'compare') return 'Comparison';
    if (kind === 'timeline') return 'Timeline';
    if (kind === 'quote') return 'In Quote';
    return `Point 0${index}`;
  }
  if (kind === 'hook') return '今日热点';
  if (kind === 'ending') return '写在最后';
  if (kind === 'data') return '关键信息';
  if (kind === 'compare') return '对比';
  if (kind === 'timeline') return '时间线';
  if (kind === 'quote') return '观点';
  return `看点 0${index}`;
}

function findHighlight(headline, rawHighlight) {
  if (!rawHighlight) return '';
  const index = headline.toLowerCase().indexOf(rawHighlight.toLowerCase());
  if (index === -1) return '';
  return headline.slice(index, index + rawHighlight.length);
}

function sanitizeVariant(raw, fallback, limits, language) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const title = cleanString(src.title, limits.variantTitle, language === 'en') || fallback?.title || '';
  const caption = cleanString(src.caption, limits.variantCaption, language === 'en') || fallback?.caption || '';
  const tags = normalizeHashtags(src.hashtags).slice(0, limits.hashtags);
  return {
    title,
    caption,
    hashtags: tags.length ? tags : fallback?.hashtags || [],
  };
}

function sanitizeScriptInput(raw, news, language, research) {
  const limits = SCRIPT_LIMITS[language] || SCRIPT_LIMITS.zh;
  const clean = (value, maxLength) => cleanString(value, maxLength, language === 'en');
  if (!raw || typeof raw !== 'object') {
    throw new Error(tx(language, '缺少脚本数据', 'Script data is missing'));
  }
  const rawScenes = Array.isArray(raw.scenes) ? raw.scenes : [];
  if (!rawScenes.length) {
    throw new Error(tx(language, '脚本中没有场景', 'Script has no scenes'));
  }
  if (rawScenes.length > 12) {
    throw new Error(tx(language, '场景数量不能超过 12 个', 'A script can contain at most 12 scenes'));
  }
  const researchCount = Math.min(5, research.length);

  const scenes = rawScenes.map((scene, index) => {
    const narration = clean(scene?.narration, limits.narration);
    if (!narration) {
      throw new Error(
        tx(language, `第 ${index + 1} 个场景缺少口播文案`, `Scene ${index + 1} is missing its voiceover`),
      );
    }
    const headline =
      clean(scene?.headline, limits.headline) ||
      clean(narration, Math.min(limits.headline, 20)) ||
      clean(news.title, Math.min(limits.headline, 24));
    const body = clean(scene?.body, limits.body);
    const highlight = findHighlight(headline, clean(scene?.highlight, limits.highlight));
    const rawKind = SCENE_KINDS.includes(scene?.kind) ? scene.kind : 'point';
    const items = (Array.isArray(scene?.items) ? scene.items : Array.isArray(scene?.points) ? scene.points : [])
      .map((item) => clean(item, limits.item))
      .filter(Boolean)
      .slice(0, limits.items);
    const refs = (Array.isArray(scene?.refs) ? scene.refs : typeof scene?.refs === 'number' ? [scene.refs] : [])
      .map((n) => Number(n))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= researchCount)
      .filter((n, i, arr) => arr.indexOf(n) === i)
      .slice(0, 3);
    const narrationAlt = cleanString(scene?.narrationAlt, SCRIPT_LIMITS[language === 'zh' ? 'en' : 'zh'].narration, language === 'zh');
    const instruction = clean(scene?.instruction, 120);
    const sceneRateRaw = Number(scene?.rate);
    const sceneRate = Number.isFinite(sceneRateRaw) && sceneRateRaw > 0
      ? Math.min(1.4, Math.max(0.7, Math.round(sceneRateRaw * 100) / 100))
      : null;
    const rawBadge = clean(scene?.badge, limits.badge);
    return {
      kind: rawKind,
      badge: rawBadge,
      headline,
      body,
      highlight,
      narration,
      items,
      refs,
      ...(narrationAlt ? { narrationAlt } : {}),
      ...(instruction ? { instruction } : {}),
      ...(sceneRate ? { rate: sceneRate } : {}),
      _rawKind: rawKind,
    };
  });

  if (scenes.length === 1) {
    scenes[0].kind = 'hook';
  } else {
    scenes[0].kind = 'hook';
    scenes[scenes.length - 1].kind = 'ending';
    for (let i = 1; i < scenes.length - 1; i += 1) {
      const scene = scenes[i];
      if (!MIDDLE_KINDS.includes(scene.kind)) {
        scene.kind = i % 2 === 0 ? 'point' : 'data';
      }
      if (scene.kind === 'compare' && scene.items.length < 2) scene.kind = i % 2 === 0 ? 'point' : 'data';
      if (scene.kind === 'timeline' && scene.items.length < 2) scene.kind = i % 2 === 0 ? 'point' : 'data';
      if (scene.kind === 'compare') scene.items = scene.items.slice(0, 2);
      if (scene.kind === 'timeline') scene.items = scene.items.slice(0, 4);
      if (!['compare', 'timeline'].includes(scene.kind)) scene.items = [];
    }
  }
  for (const scene of scenes) {
    if (scene.kind === 'hook' || scene.kind === 'ending') scene.items = [];
    if (scene.badge && scene._rawKind !== scene.kind) {
      // If the LLM's requested layout was downgraded, replace a label that names the old layout.
      const oldDefaults = [
        defaultBadge(scene._rawKind, 0, language),
        language === 'en' ? 'Comparison' : '对比',
        language === 'en' ? 'Timeline' : '时间线',
      ];
      if (oldDefaults.includes(scene.badge)) scene.badge = '';
    }
    if (!scene.badge) scene.badge = defaultBadge(scene.kind, scenes.indexOf(scene), language);
    if (Array.isArray(scene.items) && !scene.items.length) delete scene.items;
    delete scene._rawKind;
  }

  const hashtags = normalizeHashtags(raw.hashtags).slice(0, limits.hashtags);
  const base = {
    cover: scenes[0].headline,
    title: clean(raw.title, limits.title) || clean(news.title, limits.title),
    scenes,
    caption: clean(raw.caption, limits.caption),
    hashtags,
    tips: clean(raw.tips, limits.tips),
  };
  const fallbackVariants = buildVariants(base, language, limits);
  const rawVariants = raw.variants && typeof raw.variants === 'object' ? raw.variants : {};
  const variants = {};
  for (const platformKey of ['xiaohongshu', 'douyin', 'youtube']) {
    variants[platformKey] = sanitizeVariant(rawVariants[platformKey], fallbackVariants[platformKey], limits, language);
  }
  base.variants = variants;
  const rawRisk = raw.risk && typeof raw.risk === 'object' ? raw.risk : null;
  base.risk =
    rawRisk && ['low', 'medium', 'high'].includes(rawRisk.level)
      ? {
          level: rawRisk.level,
          flags: Array.isArray(rawRisk.flags) ? rawRisk.flags.map((flag) => cleanString(flag, 60)).filter(Boolean).slice(0, 8) : [],
          note: cleanString(rawRisk.note, 240),
        }
      : assessRisk(news, base, language);
  return base;
}

function sanitizeBrandInput(raw, fallback) {
  if (!raw || typeof raw !== 'object') return resolveBrand(fallback || {});
  return resolveBrand({ ...(fallback || {}), ...raw });
}

export function sanitizeRenderPayload(body = {}) {
  const stored = getStoredSettings();
  const language = body.language === 'en' ? 'en' : 'zh';
  const newsInput = body.news || {};
  const title = cleanString(newsInput.title, 160);
  if (!title) throw new Error(tx(language, '缺少新闻标题', 'News headline is missing'));
  const news = {
    title,
    sourceLabel: cleanString(newsInput.sourceLabel, 40),
    summary: cleanString(newsInput.summary, 400),
    url: cleanString(newsInput.url, 500),
  };
  const platform = PLATFORMS[body.platform] ? body.platform : 'xiaohongshu';
  const voice = String(body.voice || '').trim();
  if (!/^[A-Za-z0-9_.:@+\-\u4e00-\u9fff ]{2,140}$/.test(voice)) {
    throw new Error(tx(language, '请选择有效的 TTS 音色', 'Please select a valid TTS voice'));
  }
  const rateRaw = Number(body.rate ?? 1);
  const rate = Number.isFinite(rateRaw) ? Math.min(1.4, Math.max(0.7, Math.round(rateRaw * 100) / 100)) : 1;
  const voiceLanguage = ['zh', 'en'].includes(body.voiceLanguage) ? body.voiceLanguage : language;
  const research = Array.isArray(body.research)
    ? body.research.slice(0, 5).map((item) => ({
        title: cleanString(item?.title, 160),
        hostname: cleanString(item?.hostname, 60),
        url: cleanString(item?.url, 500),
      }))
    : [];
  const script = sanitizeScriptInput(body.script, news, language, research);
  const bilingual = body.bilingual === undefined ? script.scenes.some(scene => scene.narrationAlt) : Boolean(body.bilingual);
  const audioInput = body.audio && typeof body.audio === 'object' ? body.audio : {};
  const defaultBgm = stored.audio?.bgm || 'tech-pulse';
  const bgm = BGM_PRESETS.includes(audioInput.bgm) ? audioInput.bgm : BGM_PRESETS.includes(defaultBgm) ? defaultBgm : 'none';
  const sfx = audioInput.sfx === undefined ? stored.audio?.sfx !== false : Boolean(audioInput.sfx);
  const volRaw = Number(audioInput.bgmVolume ?? stored.audio?.bgmVolume ?? 0.18);
  const bgmVolume = Number.isFinite(volRaw) ? Math.min(0.45, Math.max(0.05, Math.round(volRaw * 100) / 100)) : 0.18;
  const brand = sanitizeBrandInput(body.brand, stored.brand);
  return {
    news,
    platform,
    voice,
    rate,
    script,
    research,
    language,
    voiceLanguage,
    bilingual,
    audio: { bgm, sfx, bgmVolume },
    brand,
    factChecked: Boolean(body.factChecked),
  };
}

function serializeJob(job) {
  return {
    id: job.id,
    type: 'render',
    status: job.status,
    step: job.step,
    progress: job.progress,
    detail: job.detail,
    logs: job.logs,
    error: job.error,
    result: job.result,
    createdAt: job.createdAt,
    finishedAt: job.finishedAt,
    news: job.news,
    platform: job.platform,
    platformLabel: job.platformLabel,
    voice: job.voice,
    rate: job.rate,
    language: job.language,
    voiceLanguage: job.voiceLanguage,
    retryOf: job.retryOf || null,
    cancelRequested: Boolean(job.cancelRequested),
    payload: job.payload || null,
  };
}

function jobSummary(job) {
  if (job.result) {
    return {
      ...job.result,
      result: job.result,
      jobStatus: job.status,
      step: job.step,
      progress: job.progress,
      detail: job.detail,
      logs: job.logs,
      error: job.error,
      finishedAt: job.finishedAt,
    };
  }
  return {
    id: job.id,
    createdAt: job.createdAt,
    finishedAt: job.finishedAt,
    status: job.status,
    step: job.step,
    progress: job.progress,
    detail: job.detail,
    logs: job.logs,
    error: job.error,
    news: job.news,
    platform: job.platform,
    platformLabel: job.platformLabel,
    voice: job.voice,
    rate: job.rate,
    language: job.language,
    voiceLanguage: job.voiceLanguage,
    retryOf: job.retryOf || null,
    cancelRequested: Boolean(job.cancelRequested),
    result: job.result,
    jobStatus: job.status,
  };
}

function restorePersistedJobs() {
  try {
    if (!fsSync.existsSync(JOBS_DIR)) return;
    const files = fsSync.readdirSync(JOBS_DIR).filter((name) => name.endsWith('.json'));
    for (const file of files) {
      try {
        const raw = JSON.parse(fsSync.readFileSync(path.join(JOBS_DIR, file), 'utf8'));
        if (!raw?.id) continue;
        if (raw.status === 'running') {
          raw.status = 'interrupted';
          raw.step = 'interrupted';
          raw.detail = raw.language === 'en' ? 'Server restarted — retry to run again' : '服务已重启，可点击重试继续渲染';
          raw.error = raw.detail;
          raw.finishedAt = raw.finishedAt || nowIso();
          raw.logs = Array.isArray(raw.logs) ? raw.logs : [];
          raw.logs.push({ time: nowIso(), message: raw.detail });
        }
        raw.logs = Array.isArray(raw.logs) ? raw.logs : [];
        raw.progress = Number(raw.progress) || 0;
        jobs.set(raw.id, raw);
      } catch {
        // ignore corrupted job file
      }
    }
    pruneFailedJobs();
  } catch (err) {
    console.error('[jobs restore]', err.message);
  }
}

// Failed, cancelled and interrupted runs have no deliverables for cleanup to
// find, so cap how many of their records (and partial outputs) are kept.
function pruneFailedJobs() {
  const stale = [...jobs.values()]
    .filter((job) => ['error', 'cancelled', 'interrupted'].includes(job.status))
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    .slice(MAX_STORED_FAILED_JOBS);
  for (const job of stale) {
    if (!/^n[a-z0-9]+[a-f0-9]{6}$/.test(job.id)) continue;
    jobs.delete(job.id);
    fsSync.rmSync(path.join(JOBS_DIR, `${job.id}.json`), { force: true });
    fsSync.rmSync(path.join(OUTPUT_DIR, job.id), { recursive: true, force: true });
  }
}

restorePersistedJobs();

export function getJob(id) {
  return jobs.get(id) || null;
}

export function getJobSummary(id) {
  const job = jobs.get(id);
  return job ? jobSummary(job) : null;
}

export function createJob(body, options = {}) {
  const payload = sanitizeRenderPayload(body);
  const { language, platform } = payload;
  if (payload.voiceLanguage !== language) {
    const missing = payload.script.scenes.findIndex(scene => !scene.narrationAlt);
    if (missing >= 0) throw new Error(tx(language,
      `第 ${missing + 1} 个场景缺少配音译文，请补充译文或切换配音语言`,
      `Scene ${missing + 1} needs a translated voiceover. Add the translation or change the voice language.`));
  }
  const id = `n${Date.now().toString(36)}${randomBytes(3).toString('hex')}`;
  const job = {
    id,
    type: 'render',
    status: 'running',
    step: 'prepare',
    progress: 2,
    detail: tx(language, '准备生成任务', 'Preparing render job'),
    logs: [],
    error: null,
    result: null,
    createdAt: nowIso(),
    finishedAt: null,
    news: payload.news,
    platform,
    platformLabel: PLATFORMS[platform].label,
    voice: payload.voice,
    rate: payload.rate,
    language,
    voiceLanguage: payload.voiceLanguage,
    retryOf: options.retryOf || null,
    cancelRequested: false,
    payload,
  };
  const control = {
    cancelled: false,
    child: null,
    cancel() {
      this.cancelled = true;
      try {
        if (this.child) this.child.kill('SIGKILL');
      } catch {
        // ignore
      }
    },
  };
  activeControls.set(id, control);
  jobs.set(id, job);
  log(job, tx(language, `任务已创建：${payload.news.title}`, `Task created: ${payload.news.title}`));
  persistJobSync(job);
  const start = () =>
    runPipeline(job, payload, control)
      .then(() => {
        activeControls.delete(id);
        persistJobSync(job);
      })
      .catch((err) => finishFailedJob(job, control, err));
  renderQueue.push({ id, start });
  pumpRenderQueue();
  if (renderQueue.some((entry) => entry.id === id)) {
    job.step = 'queued';
    job.detail = tx(language, '排队中，等待前面的任务完成', 'Queued — waiting for earlier renders to finish');
    log(job, job.detail);
  }
  return job;
}

function finishFailedJob(job, control, err) {
  const { language } = job;
  activeControls.delete(job.id);
  const cancelled = err?.code === 'JOB_CANCELLED' || control?.cancelled;
  if (cancelled) {
    job.status = 'cancelled';
    job.step = 'cancelled';
    job.error = tx(language, '任务已取消', 'Job cancelled');
  } else {
    job.status = 'error';
    job.step = 'error';
    job.error = err?.message || tx(language, '未知错误', 'Unknown error');
  }
  job.detail = job.error;
  job.finishedAt = nowIso();
  log(job, cancelled ? job.error : tx(language, `生成失败：${job.error}`, `Generation failed: ${job.error}`));
}

export function cancelJob(id) {
  const job = jobs.get(id);
  if (!job) throw Object.assign(new Error('Job not found'), { status: 404 });
  if (job.status !== 'running') return job;
  job.cancelRequested = true;
  log(job, tx(job.language, '已请求取消任务', 'Cancellation requested'));
  const control = activeControls.get(id);
  control?.cancel();
  const queued = renderQueue.findIndex((entry) => entry.id === id);
  if (queued >= 0) {
    renderQueue.splice(queued, 1);
    finishFailedJob(job, control, cancelError());
  }
  persistJobSync(job);
  return job;
}

export function retryJob(id) {
  const original = jobs.get(id);
  if (!original) throw Object.assign(new Error('Job not found'), { status: 404 });
  if (!original.payload) {
    throw Object.assign(new Error('This job does not have a saved payload to retry.'), { status: 400 });
  }
  if (original.status === 'running') {
    throw Object.assign(new Error('Job is still running; cancel it before retrying.'), { status: 409 });
  }
  return createJob(original.payload, { retryOf: id });
}

function cancelError() {
  return Object.assign(new Error('Cancelled'), { code: 'JOB_CANCELLED' });
}

function checkCancelled(control) {
  if (control?.cancelled) throw cancelError();
}

async function runChecked(bin, args, control, options = {}) {
  checkCancelled(control);
  try {
    return await runCommand(bin, args, {
      ...options,
      onSpawn: (child) => {
        if (control) control.child = child;
        options.onSpawn?.(child);
        if (control?.cancelled) {
          try {
            child.kill('SIGKILL');
          } catch {
            // ignore
          }
        }
      },
    });
  } catch (err) {
    if (control?.cancelled) throw cancelError();
    throw err;
  } finally {
    if (control) control.child = null;
  }
}

// Stops handing out work after the first failure and waits for in-flight items,
// so nothing keeps writing to a job that has already finished.
async function pool(items, concurrency, worker) {
  let next = 0;
  let failure = null;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (!failure && next < items.length) {
      const current = next;
      next += 1;
      try {
        await worker(items[current], current);
      } catch (err) {
        failure ||= err;
      }
    }
  });
  await Promise.all(runners);
  if (failure) throw failure;
}

function findVoiceMeta(voicesInfo, voice) {
  if (!voicesInfo?.voices) return null;
  return (
    voicesInfo.voices.find((item) => item.id === voice) ||
    voicesInfo.voices.find((item) => item.rawId === voice) ||
    voicesInfo.voices.find((item) => item.id.endsWith(`::${voice}`)) ||
    null
  );
}

async function runPipeline(job, payload, control) {
  const startedAt = Date.now();
  const { news, platform, voice, rate, script, research, language, voiceLanguage, bilingual, audio, brand, factChecked } = payload;
  const jobDir = path.join(OUTPUT_DIR, job.id);
  const projectDir = path.join(jobDir, 'project');
  const audioDir = path.join(projectDir, 'assets', 'audio');
  const imagesDir = path.join(projectDir, 'assets', 'images');
  const rawVideoPath = path.join(jobDir, 'video-raw.mp4');
  const videoPath = path.join(jobDir, 'video.mp4');
  const coverPath = path.join(jobDir, 'cover.jpg');
  const srtPath = path.join(jobDir, 'subtitles.srt');
  const publishPath = path.join(jobDir, 'publish.json');

  await fs.mkdir(audioDir, { recursive: true });
  await fs.mkdir(imagesDir, { recursive: true });
  checkCancelled(control);

  // Start fetching article/research images in parallel with TTS.
  const mediaPromise = fetchArticleMedia({ news, research, projectDir, max: 3 }).catch((err) => {
    log(job, tx(language, `配图获取失败（将继续生成）：${err.message}`, `Image fetch failed (continuing without images): ${err.message}`));
    return [];
  });

  // 1. TTS per scene
  setStep(
    job,
    'tts',
    8,
    tx(language, `合成配音 0/${script.scenes.length}`, `Voiceover 0/${script.scenes.length}`),
  );
  log(
    job,
    tx(
      language,
      `开始合成口播配音：${script.scenes.length} 段，音色 ${voice}，语速 ${rate}x，配音语言 ${voiceLanguage}`,
      `Starting voiceover synthesis: ${script.scenes.length} scenes, voice ${voice}, speed ${rate}x, voice language ${voiceLanguage}`,
    ),
  );

  const durations = new Array(script.scenes.length).fill(0);
  const ttsResults = new Array(script.scenes.length).fill(null);
  let completed = 0;
  const audioPaths = script.scenes.map((_, index) => path.join(audioDir, `scene-${index}.mp3`));

  await pool(script.scenes, TTS_CONCURRENCY, async (scene, index) => {
    checkCancelled(control);
    try {
      const result = await synthesizeSpeechDetailed({
        text: language === voiceLanguage ? scene.narration : scene.narrationAlt,
        voice,
        rate: scene.rate || rate,
        out: audioPaths[index],
        language: voiceLanguage,
        instruction: scene.instruction || '',
      });
      checkCancelled(control);
      ttsResults[index] = result;
      if (result.fallbackUsed) {
        log(
          job,
          tx(
            language,
            `第 ${index + 1} 段主 TTS（${result.primaryProvider}）失败，已回退到 ${result.provider}`,
            `Scene ${index + 1} primary TTS (${result.primaryProvider}) failed; fell back to ${result.provider}`,
          ),
        );
      }
      const duration = await probeAudioDuration(audioPaths[index]);
      durations[index] = duration;
    } catch (err) {
      if (control.cancelled || err?.code === 'JOB_CANCELLED') throw cancelError();
      throw new Error(
        tx(
          language,
          `第 ${index + 1} 段配音失败：${err.message}`,
          `Voiceover for scene ${index + 1} failed: ${err.message}`,
        ),
      );
    }
    completed += 1;
    setStep(
      job,
      'tts',
      10 + Math.round((26 * completed) / script.scenes.length),
      tx(language, `合成配音 ${completed}/${script.scenes.length}`, `Voiceover ${completed}/${script.scenes.length}`),
    );
    log(
      job,
      tx(
        language,
        `配音 ${completed}/${script.scenes.length} 完成（约 ${durations[index].toFixed(1)} 秒）`,
        `Voiceover ${completed}/${script.scenes.length} done (~${durations[index].toFixed(1)}s)`,
      ),
    );
  });
  checkCancelled(control);

  const usedProviders = [...new Set(ttsResults.filter(Boolean).map((item) => item.provider))];
  const fallbackUsed = ttsResults.some((item) => item?.fallbackUsed);
  const ttsSummary = {
    voice,
    voiceLanguage,
    providers: usedProviders,
    fallbackUsed,
    primaryProvider: ttsResults[0]?.primaryProvider || ttsResults[0]?.provider || null,
  };

  // 2. Media + timeline
  setStep(
    job,
    'compose',
    40,
    tx(language, '获取配图并生成 HyperFrames 合成工程', 'Fetching media and building HyperFrames composition'),
  );
  const images = await mediaPromise;
  checkCancelled(control);
  if (images.length) {
    log(
      job,
      tx(
        language,
        `已获取 ${images.length} 张原文/来源配图并裁切为 1080×1920`,
        `Prepared ${images.length} article/source images cropped to 1080×1920`,
      ),
    );
  } else {
    log(job, tx(language, '未找到可用配图，将使用渐变/网格背景', 'No usable article images found; using gradient/grid backgrounds'));
  }

  const captionScenes = bilingual ? script.scenes : script.scenes.map(({ narrationAlt, ...scene }) => scene);
  const { total, timeline } = buildTimeline(captionScenes, durations);
  assignSceneMedia(timeline, images);
  log(
    job,
    tx(
      language,
      `时间线已生成：${timeline.length} 个场景，成片约 ${total.toFixed(1)} 秒`,
      `Timeline ready: ${timeline.length} scenes, ~${total.toFixed(1)}s`,
    ),
  );

  let audioAssets = null;
  if (audio.bgm !== 'none' || audio.sfx) {
    try {
      audioAssets = await ensureAudioAssets();
    } catch (err) {
      log(job, tx(language, `音频素材生成失败（将跳过配乐/音效）：${err.message}`, `Audio asset generation failed (skipping BGM/SFX): ${err.message}`));
      audioAssets = null;
    }
  }
  const sfxIntroFile = audioAssets?.sfx?.intro?.file || audioAssets?.sfx?.intro || null;
  const sfxWhooshFile = audioAssets?.sfx?.whoosh?.file || audioAssets?.sfx?.whoosh || null;
  const sfxOption =
    audio.sfx && sfxIntroFile && sfxWhooshFile
      ? {
          introFile: sfxIntroFile,
          whooshFile: sfxWhooshFile,
          introDuration: audioAssets?.sfx?.intro?.duration || 0.8,
          whooshDuration: audioAssets?.sfx?.whoosh?.duration || 0.45,
          introVolume: 0.5,
          whooshVolume: 0.3,
        }
      : null;

  await writeCompositionProject({
    projectDir,
    jobId: job.id,
    name: script.cover || script.title || news.title,
    timeline,
    total,
    platform,
    language,
    brand,
    sfx: sfxOption,
  });
  log(
    job,
    tx(
      language,
      '已写入场景合成文件、字体、配图、音效与品牌样式',
      'Wrote scene compositions, fonts, images, SFX, and brand styling',
    ),
  );
  checkCancelled(control);

  // 3. Render main video
  setStep(job, 'render', 52, tx(language, 'HyperFrames 正在渲染视频', 'Rendering video with HyperFrames'));
  log(job, tx(language, '开始渲染 1080×1920 竖屏 MP4…', 'Rendering 1080×1920 vertical MP4…'));
  const renderStarted = Date.now();
  await runChecked(
    resolveTool('hyperframesBin'),
    ['render', projectDir, '-o', rawVideoPath, '--format', 'mp4', '--quality', 'looks', '--quiet', '--lint-verbose'],
    control,
    { timeoutMs: 8 * 60 * 1000 },
  );
  const renderMs = Date.now() - renderStarted;
  checkCancelled(control);
  const rawStat = await fs.stat(rawVideoPath).catch(() => null);
  if (!rawStat || rawStat.size < 5000) {
    throw new Error(
      tx(language, '渲染完成但没有找到有效的视频文件', 'Render finished but no valid video file was produced'),
    );
  }

  // 3b. Mix BGM with sidechain ducking (voice stays in the rendered video track)
  let bgmMixed = false;
  const bgmEntry = audioAssets?.bgms?.find((item) => item.id === audio.bgm);
  const bgmFile = bgmEntry?.file || null;
  if (audio.bgm !== 'none' && bgmFile) {
    setStep(job, 'audio', 86, tx(language, '混入背景音乐并自动压低', 'Mixing background music with automatic ducking'));
    try {
      await mixBgmWithDucking({
        videoIn: rawVideoPath,
        videoOut: videoPath,
        bgmFile,
        duration: total,
        bgmVolume: audio.bgmVolume,
        onSpawn: (child) => {
          control.child = child;
          if (control.cancelled) child.kill('SIGKILL');
        },
      });
      control.child = null;
      bgmMixed = true;
      log(
        job,
        tx(
          language,
          `已混入背景音乐（${audio.bgm}，自动 ducking）`,
          `Mixed background music (${audio.bgm}, automatic ducking)`,
        ),
      );
    } catch (err) {
      control.child = null;
      checkCancelled(control);
      log(job, tx(language, `背景音乐混音失败（保留原声）：${err.message}`, `BGM mix failed (keeping voice audio only): ${err.message}`));
    }
  }
  if (!bgmMixed) {
    await fs.copyFile(rawVideoPath, videoPath);
  }
  await fs.rm(rawVideoPath, { force: true }).catch(() => {});
  const videoStat = await fs.stat(videoPath).catch(() => null);
  if (!videoStat || videoStat.size < 5000) {
    throw new Error(tx(language, '渲染完成但没有找到有效的视频文件', 'Render finished but no valid video file was produced'));
  }
  log(
    job,
    tx(
      language,
      `视频渲染完成（${(videoStat.size / 1024 / 1024).toFixed(2)} MB，用时 ${(renderMs / 1000).toFixed(1)} 秒）`,
      `Video rendered (${(videoStat.size / 1024 / 1024).toFixed(2)} MB in ${(renderMs / 1000).toFixed(1)}s)`,
    ),
  );
  checkCancelled(control);

  // 4. Auto-designed cover
  setStep(job, 'finalize', 90, tx(language, '生成设计封面与字幕', 'Generating designed cover and subtitles'));
  let hasCover = false;
  const coverDir = path.join(jobDir, 'cover-project');
  const tmpCoverMp4 = path.join(jobDir, 'tmp', 'cover.mp4');
  try {
    await fs.mkdir(path.dirname(tmpCoverMp4), { recursive: true });
    await writeCoverProject({
      projectDir: coverDir,
      title: script.cover || script.scenes[0]?.headline || script.title,
      subtitle: script.title,
      badge: script.scenes[0]?.badge || '',
      language,
      platform,
      brand,
      highlight: script.scenes[0]?.highlight || '',
      image: images[0] ? { srcFile: images[0].srcFile, credit: images[0].credit } : null,
    });
    await runChecked(
      resolveTool('hyperframesBin'),
      ['render', coverDir, '-o', tmpCoverMp4, '--format', 'mp4', '--quality', 'looks', '--quiet'],
      control,
      { timeoutMs: 120000 },
    );
    await runChecked(
      resolveTool('ffmpegBin'),
      ['-y', '-ss', '0.25', '-i', tmpCoverMp4, '-frames:v', '1', '-q:v', '2', coverPath],
      control,
      { timeoutMs: 45000 },
    );
    const coverStat = await fs.stat(coverPath);
    hasCover = coverStat.size > 1000;
    if (hasCover) log(job, tx(language, '已生成自动排版封面图', 'Generated typeset cover image'));
  } catch (err) {
    if (err?.code === 'JOB_CANCELLED' || control.cancelled) throw cancelError();
    log(job, tx(language, `设计封面生成失败（改用视频截帧）：${err.message}`, `Designed cover failed (falling back to video frame): ${err.message}`));
  } finally {
    await fs.rm(tmpCoverMp4, { force: true }).catch(() => {});
  }
  if (!hasCover) {
    const coverTime = Math.min(0.8, Math.max(0.1, timeline[0].start + 0.6));
    try {
      await runChecked(
        resolveTool('ffmpegBin'),
        ['-y', '-ss', coverTime.toFixed(2), '-i', videoPath, '-frames:v', '1', '-q:v', '2', coverPath],
        control,
        { timeoutMs: 45000 },
      );
      const coverStat = await fs.stat(coverPath);
      hasCover = coverStat.size > 1000;
    } catch (err) {
      if (err?.code === 'JOB_CANCELLED' || control.cancelled) throw cancelError();
      log(job, tx(language, `封面提取失败（不影响视频）：${err.message}`, `Cover extraction failed (video is unaffected): ${err.message}`));
    }
  }
  checkCancelled(control);

  // 5. SRT subtitles + publish metadata
  const hasAlt = bilingual && script.scenes.some((scene) => scene.narrationAlt);
  try {
    await writeSrt(timeline, srtPath, { bilingual: hasAlt });
    log(job, tx(language, '已导出逐句 SRT 字幕', 'Exported sentence-level SRT subtitles'));
  } catch (err) {
    log(job, tx(language, `SRT 字幕生成失败：${err.message}`, `SRT export failed: ${err.message}`));
  }

  let voicesInfo = null;
  try {
    voicesInfo = await listVoices();
  } catch {
    voicesInfo = null;
  }
  const voiceMeta = findVoiceMeta(voicesInfo, voice);

  const sources = research.map((item, index) => ({
    ...item,
    index: index + 1,
    usedInScenes: timeline.filter((entry) => (entry.scene.refs || []).includes(index + 1)).map((entry) => entry.index + 1),
  }));
  const publish = {
    primary: {
      title: script.title,
      caption: script.caption,
      hashtags: script.hashtags,
      tips: script.tips,
    },
    platforms: script.variants || {},
    sources,
    risk: script.risk || null,
    factChecked,
    language,
    generatedAt: nowIso(),
  };
  try {
    await fs.writeFile(publishPath, JSON.stringify(publish, null, 2), 'utf8');
  } catch (err) {
    log(job, tx(language, `发布信息保存失败：${err.message}`, `Publish metadata save failed: ${err.message}`));
  }

  const meta = {
    id: job.id,
    createdAt: job.createdAt,
    finishedAt: nowIso(),
    status: 'done',
    language,
    voiceLanguage,
    bilingual: hasAlt,
    news,
    platform,
    platformLabel: PLATFORMS[platform].label,
    voice: {
      id: voice,
      name: voiceMeta?.name || voice,
      desc: voiceMeta?.desc || '',
      chinese: Boolean(voiceMeta?.chinese),
      english: Boolean(voiceMeta?.english),
      cloned: Boolean(voiceMeta?.cloned),
      provider: ttsSummary.primaryProvider,
      providersUsed: usedProviders,
      fallbackUsed,
    },
    rate,
    script,
    research,
    media: images.map((image) => ({
      src: image.src,
      credit: image.credit,
      pageUrl: image.pageUrl,
    })),
    audio: {
      bgm: audio.bgm,
      bgmMixed,
      sfx: Boolean(sfxOption),
      bgmVolume: audio.bgmVolume,
    },
    brand,
    risk: script.risk || null,
    factChecked,
    publish,
    subtitles: {
      file: 'subtitles.srt',
      url: `/output/${job.id}/subtitles.srt`,
      bilingual: hasAlt,
    },
    video: {
      file: 'video.mp4',
      url: `/output/${job.id}/video.mp4`,
      coverUrl: hasCover ? `/output/${job.id}/cover.jpg` : null,
      subtitlesUrl: `/output/${job.id}/subtitles.srt`,
      publishUrl: `/output/${job.id}/publish.json`,
      width: WIDTH,
      height: HEIGHT,
      fps: FPS,
      duration: total,
      sizeBytes: videoStat.size,
      renderMs,
    },
    timeline: timeline.map((item) => ({
      index: item.index,
      kind: item.scene.kind,
      start: item.start,
      duration: item.duration,
      voiceDuration: item.voiceDuration,
      headline: item.scene.headline,
      narration: item.scene.narration,
      narrationAlt: item.scene.narrationAlt || null,
      instruction: item.scene.instruction || null,
      rate: item.scene.rate || null,
      refs: item.scene.refs || [],
      media: item.media ? { src: item.media.src, credit: item.media.credit } : null,
    })),
    tts: ttsSummary,
    projectPath: projectDir,
    projectRelative: projectDir.startsWith(`${APP_ROOT}${path.sep}`)
      ? path.relative(APP_ROOT, projectDir)
      : path.relative(OUTPUT_DIR, projectDir),
    coverProjectRelative: coverDir.startsWith(`${APP_ROOT}${path.sep}`)
      ? path.relative(APP_ROOT, coverDir)
      : path.relative(OUTPUT_DIR, coverDir),
  };

  await fs.writeFile(path.join(jobDir, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8');
  await fs.rm(path.join(jobDir, 'tmp'), { recursive: true, force: true }).catch(() => {});

  setStep(job, 'done', 100, tx(language, '生成完成', 'Done'));
  log(job, tx(language, `全部完成，成片 ${total.toFixed(1)} 秒`, `All done — final video is ${total.toFixed(1)}s`));
  job.status = 'done';
  job.finishedAt = nowIso();
  job.result = {
    ...meta,
    videoUrl: meta.video.url,
    coverUrl: meta.video.coverUrl,
    subtitlesUrl: meta.video.subtitlesUrl,
    publishUrl: meta.video.publishUrl,
    downloadUrl: `${meta.video.url}?download=1`,
    bundleUrl: `/output/${job.id}/bundle.zip`,
    duration: total,
    sizeBytes: videoStat.size,
    elapsedSeconds: Math.round((Date.now() - startedAt) / 1000),
  };
}

export async function listOutputs(limit = 12) {
  let entries = [];
  try {
    entries = await fs.readdir(OUTPUT_DIR, { withFileTypes: true });
  } catch {
    return [];
  }
  const metas = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    try {
      const raw = await fs.readFile(path.join(OUTPUT_DIR, entry.name, 'meta.json'), 'utf8');
      const meta = JSON.parse(raw);
      metas.push({
        ...meta,
        videoUrl: `/output/${entry.name}/video.mp4`,
        coverUrl: meta.video?.coverUrl || null,
        subtitlesUrl: `/output/${entry.name}/subtitles.srt`,
        publishUrl: `/output/${entry.name}/publish.json`,
        bundleUrl: `/output/${entry.name}/bundle.zip`,
        downloadUrl: `/output/${entry.name}/video.mp4?download=1`,
        duration: meta.video?.duration || 0,
        sizeBytes: meta.video?.sizeBytes || 0,
      });
    } catch {
      // incomplete or unrelated directory
    }
  }
  metas.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return metas.slice(0, limit);
}

export async function listJobs(limit = 30) {
  const list = [...jobs.values()].map(jobSummary);
  const knownIds = new Set(list.map((item) => item.id));
  try {
    const outputs = await listOutputs(Math.max(limit, 30));
    for (const meta of outputs) {
      if (knownIds.has(meta.id)) continue;
      list.push({
        ...meta,
        jobStatus: meta.status || 'done',
        status: meta.status || 'done',
        progress: 100,
        step: 'done',
      });
    }
  } catch {
    // ignore
  }
  list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  return list.slice(0, limit);
}

function walkSizeSync(dir) {
  let total = 0;
  try {
    for (const entry of fsSync.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) total += walkSizeSync(full);
      else {
        try {
          total += fsSync.statSync(full).size;
        } catch {
          // ignore
        }
      }
    }
  } catch {
    // ignore missing dir
  }
  return total;
}

export async function getStorageInfo() {
  let outputCount = 0;
  try {
    const entries = await fs.readdir(OUTPUT_DIR, { withFileTypes: true });
    outputCount = entries.filter((entry) => entry.isDirectory()).length;
  } catch {
    outputCount = 0;
  }
  const jobCount = jobs.size;
  const keep = getStoredSettings().outputs.keep;
  return {
    outputsCount: outputCount,
    jobsCount: jobCount,
    outputsBytes: walkSizeSync(OUTPUT_DIR),
    dataBytes: walkSizeSync(DATA_DIR),
    keep,
  };
}

export async function cleanupOutputs({ keep } = {}) {
  const keepCountRaw = Number(keep ?? getStoredSettings().outputs.keep);
  const keepCount = Number.isFinite(keepCountRaw) ? Math.max(1, Math.min(200, Math.round(keepCountRaw))) : 12;
  let entries = [];
  try {
    entries = await fs.readdir(OUTPUT_DIR, { withFileTypes: true });
  } catch {
    return { kept: [], removed: [], freedBytes: 0, keep: keepCount };
  }
  const dirs = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(OUTPUT_DIR, entry.name);
    if (!/^n[a-z0-9]+[a-f0-9]{6}$/.test(entry.name)) continue;
    let createdAt = '';
    try {
      const meta = JSON.parse(await fs.readFile(path.join(dir, 'meta.json'), 'utf8'));
      if (meta.id !== entry.name) continue;
      createdAt = String(meta.createdAt || meta.finishedAt || '');
    } catch {
      if (!jobs.has(entry.name)) continue;
      const stat = await fs.stat(dir).catch(() => null);
      createdAt = stat ? stat.mtime.toISOString() : '';
    }
    const active = jobs.get(entry.name)?.status === 'running';
    dirs.push({ name: entry.name, dir, createdAt, active });
  }
  dirs.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const kept = [];
  const removed = [];
  let freedBytes = 0;
  let keptNonActive = 0;
  for (const item of dirs) {
    if (item.active) {
      kept.push(item.name);
      continue;
    }
    if (keptNonActive < keepCount) {
      keptNonActive += 1;
      kept.push(item.name);
      continue;
    }
    const bytes = walkSizeSync(item.dir);
    await fs.rm(item.dir, { recursive: true, force: true });
    removed.push(item.name);
    freedBytes += bytes;
    jobs.delete(item.name);
    try {
      await fs.rm(path.join(JOBS_DIR, `${item.name}.json`), { force: true });
    } catch {
      // ignore
    }
  }
  return { kept, removed, freedBytes, keep: keepCount };
}

export async function exportJobBundle(id) {
  const jobDir = path.join(OUTPUT_DIR, id);
  const metaPath = path.join(jobDir, 'meta.json');
  let meta;
  try {
    meta = JSON.parse(await fs.readFile(metaPath, 'utf8'));
  } catch {
    throw Object.assign(new Error('Render output not found'), { status: 404 });
  }
  const files = ['video.mp4', 'cover.jpg', 'subtitles.srt', 'publish.json'];
  const available = [];
  for (const file of files) {
    try {
      const stat = await fs.stat(path.join(jobDir, file));
      if (stat.size > 0) available.push(file);
    } catch {
      // missing optional file
    }
  }
  if (!available.includes('video.mp4')) {
    throw Object.assign(new Error('Video file is missing'), { status: 404 });
  }
  if (!available.includes('publish.json')) {
    const publish = {
      primary: { title: meta.script?.title || '', caption: meta.script?.caption || '', hashtags: meta.script?.hashtags || [], tips: meta.script?.tips || '' },
      platforms: meta.publish?.platforms || meta.script?.variants || {},
      sources: meta.research || [],
      risk: meta.risk || null,
      factChecked: Boolean(meta.factChecked),
      language: meta.language || 'en',
      generatedAt: new Date().toISOString(),
    };
    await fs.writeFile(path.join(jobDir, 'publish.json'), JSON.stringify(publish, null, 2), 'utf8');
    available.push('publish.json');
  }
  if (!available.includes('subtitles.srt') && meta.timeline?.length) {
    try {
      const timeline = meta.timeline.map((item) => ({
        index: item.index,
        start: item.start,
        voiceStart: Number((item.start + 0.15).toFixed(2)),
        voiceDuration: item.voiceDuration,
        scene: {
          narration: item.narration,
          narrationAlt: item.narrationAlt,
        },
      }));
      await writeSrt(timeline, path.join(jobDir, 'subtitles.srt'), { bilingual: Boolean(meta.bilingual) });
      available.push('subtitles.srt');
    } catch {
      // optional
    }
  }
  // Build under a temporary name so a concurrent export or download never sees a partial zip.
  const zipPath = path.join(jobDir, 'bundle.zip');
  const tmpZip = path.join(jobDir, `.bundle-${randomBytes(4).toString('hex')}.zip`);
  try {
    await runCommand('zip', ['-j', '-q', tmpZip, ...available.map((file) => path.join(jobDir, file))], {
      timeoutMs: 60000,
    });
    await fs.rename(tmpZip, zipPath);
  } catch (err) {
    await fs.rm(tmpZip, { force: true }).catch(() => {});
    throw Object.assign(
      new Error(`Could not create zip bundle (is the "zip" command installed?): ${err.message}`),
      { status: 500 },
    );
  }
  const stat = await fs.stat(zipPath).catch(() => null);
  if (!stat || stat.size < 100) throw Object.assign(new Error('Bundle zip was not created'), { status: 500 });
  return {
    id,
    files: available,
    bundleFile: 'bundle.zip',
    bundleUrl: `/output/${id}/bundle.zip`,
    sizeBytes: stat.size,
    meta,
  };
}
