import fs from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { runCommand } from './proc.js';
import { synthesizeSpeech, probeAudioDuration, listVoices } from './voice.js';
import { buildTimeline, writeCompositionProject, FPS, HEIGHT, WIDTH } from './hyperframes.js';
import { PLATFORMS, SCRIPT_LIMITS, normalizeHashtags } from './script.js';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
export const OUTPUT_DIR = path.join(ROOT, 'output');
const HYPERFRAMES_BIN = process.env.HYPERFRAMES_BIN || 'hyperframes';
const FFMPEG_BIN = process.env.FFMPEG_BIN || 'ffmpeg';
const TTS_CONCURRENCY = 2;

const jobs = new Map();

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

function log(job, message) {
  job.logs.push({ time: nowIso(), message });
  if (job.logs.length > 200) job.logs.shift();
}

function setStep(job, step, progress, detail) {
  job.step = step;
  if (progress !== undefined) job.progress = Math.max(job.progress, Math.min(99, Math.round(progress)));
  if (detail !== undefined) job.detail = detail;
}

function defaultBadge(kind, index, language) {
  if (language === 'en') {
    if (kind === 'hook') return 'Hot Topic';
    if (kind === 'ending') return 'Final Take';
    if (kind === 'data') return 'Key Fact';
    return `Point 0${index}`;
  }
  if (kind === 'hook') return '今日热点';
  if (kind === 'ending') return '写在最后';
  if (kind === 'data') return '关键信息';
  return `看点 0${index}`;
}

function findHighlight(headline, rawHighlight) {
  if (!rawHighlight) return '';
  const index = headline.toLowerCase().indexOf(rawHighlight.toLowerCase());
  if (index === -1) return '';
  return headline.slice(index, index + rawHighlight.length);
}

function sanitizeScriptInput(raw, news, language) {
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
    const kind = ['hook', 'point', 'data', 'ending'].includes(scene?.kind) ? scene.kind : 'point';
    return {
      kind,
      badge: clean(scene?.badge, limits.badge) || defaultBadge(kind, index, language),
      headline,
      body,
      highlight,
      narration,
    };
  });

  if (scenes.length === 1) {
    scenes[0].kind = 'hook';
  } else {
    scenes[0].kind = 'hook';
    scenes[scenes.length - 1].kind = 'ending';
    for (let i = 1; i < scenes.length - 1; i += 1) {
      if (!['point', 'data'].includes(scenes[i].kind)) {
        scenes[i].kind = i % 2 === 0 ? 'point' : 'data';
      }
    }
  }
  scenes.forEach((scene, index) => {
    scene.badge = scene.badge || defaultBadge(scene.kind, index, language);
  });

  const hashtags = normalizeHashtags(raw.hashtags).slice(0, limits.hashtags);

  return {
    cover: scenes[0].headline,
    title: clean(raw.title, limits.title) || clean(news.title, limits.title),
    scenes,
    caption: clean(raw.caption, limits.caption),
    hashtags,
    tips: clean(raw.tips, limits.tips),
  };
}

function sanitizeRenderPayload(body = {}) {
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
  if (!/^[A-Za-z0-9_.-]{2,80}$/.test(voice)) {
    throw new Error(tx(language, '请选择有效的 TTS 音色', 'Please select a valid TTS voice'));
  }
  const rateRaw = Number(body.rate ?? 1);
  const rate = Number.isFinite(rateRaw) ? Math.min(1.4, Math.max(0.7, Math.round(rateRaw * 100) / 100)) : 1;
  const script = sanitizeScriptInput(body.script, news, language);
  const research = Array.isArray(body.research)
    ? body.research.slice(0, 5).map((item) => ({
        title: cleanString(item?.title, 160),
        hostname: cleanString(item?.hostname, 60),
        url: cleanString(item?.url, 500),
      }))
    : [];
  return { news, platform, voice, rate, script, research, language };
}

export function getJob(id) {
  return jobs.get(id) || null;
}

export function createJob(body) {
  const payload = sanitizeRenderPayload(body);
  const { language } = payload;
  const id = `n${Date.now().toString(36)}${randomBytes(3).toString('hex')}`;
  const job = {
    id,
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
    platform: payload.platform,
    platformLabel: PLATFORMS[payload.platform].label,
    voice: payload.voice,
    rate: payload.rate,
    language,
  };
  jobs.set(id, job);
  log(job, tx(language, `任务已创建：${payload.news.title}`, `Task created: ${payload.news.title}`));
  runPipeline(job, payload).catch((err) => {
    job.status = 'error';
    job.step = 'error';
    job.error = err?.message || tx(language, '未知错误', 'Unknown error');
    job.finishedAt = nowIso();
    log(job, tx(language, `生成失败：${job.error}`, `Generation failed: ${job.error}`));
  });
  return job;
}

async function pool(items, concurrency, worker) {
  let next = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) {
      const current = next;
      next += 1;
      await worker(items[current], current);
    }
  });
  await Promise.all(runners);
}

async function runPipeline(job, payload) {
  const startedAt = Date.now();
  const { news, platform, voice, rate, script, research, language } = payload;
  const jobDir = path.join(OUTPUT_DIR, job.id);
  const projectDir = path.join(jobDir, 'project');
  const audioDir = path.join(projectDir, 'assets', 'audio');
  const videoPath = path.join(jobDir, 'video.mp4');
  const coverPath = path.join(jobDir, 'cover.jpg');

  await fs.mkdir(audioDir, { recursive: true });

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
      `开始合成口播配音：${script.scenes.length} 段，音色 ${voice}，语速 ${rate}x`,
      `Starting voiceover synthesis: ${script.scenes.length} scenes, voice ${voice}, speed ${rate}x`,
    ),
  );

  const durations = new Array(script.scenes.length).fill(0);
  let completed = 0;
  const audioPaths = script.scenes.map((_, index) => path.join(audioDir, `scene-${index}.mp3`));

  await pool(script.scenes, TTS_CONCURRENCY, async (scene, index) => {
    try {
      await synthesizeSpeech({
        text: scene.narration,
        voice,
        rate,
        out: audioPaths[index],
        language,
      });
      const duration = await probeAudioDuration(audioPaths[index]);
      durations[index] = duration;
    } catch (err) {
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
      10 + Math.round((30 * completed) / script.scenes.length),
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

  // 2. Timeline + HyperFrames project
  setStep(
    job,
    'compose',
    46,
    tx(language, '生成 HyperFrames 合成工程', 'Building HyperFrames composition'),
  );
  const { total, timeline } = buildTimeline(script.scenes, durations);
  log(
    job,
    tx(
      language,
      `时间线已生成：${timeline.length} 个场景，成片约 ${total.toFixed(1)} 秒`,
      `Timeline ready: ${timeline.length} scenes, ~${total.toFixed(1)}s`,
    ),
  );
  await writeCompositionProject({
    projectDir,
    jobId: job.id,
    name: script.cover || script.title || news.title,
    timeline,
    total,
    platform,
    language,
  });
  log(
    job,
    tx(
      language,
      '已写入 index.html、分场景合成文件、字体与音频资源',
      'Wrote index.html, scene compositions, fonts and audio assets',
    ),
  );

  // 3. Render
  setStep(
    job,
    'render',
    52,
    tx(language, 'HyperFrames 正在渲染视频', 'Rendering video with HyperFrames'),
  );
  log(job, tx(language, '开始渲染 1080×1920 竖屏 MP4…', 'Rendering 1080×1920 vertical MP4…'));
  const renderStarted = Date.now();
  await runCommand(
    HYPERFRAMES_BIN,
    ['render', projectDir, '-o', videoPath, '--format', 'mp4', '--quality', 'looks', '--quiet', '--lint-verbose'],
    { timeoutMs: 8 * 60 * 1000 },
  );
  const renderMs = Date.now() - renderStarted;
  const videoStat = await fs.stat(videoPath).catch(() => null);
  if (!videoStat || videoStat.size < 5000) {
    throw new Error(
      tx(language, '渲染完成但没有找到有效的视频文件', 'Render finished but no valid video file was produced'),
    );
  }
  setStep(
    job,
    'render',
    88,
    tx(language, '渲染完成，正在提取封面', 'Render complete — extracting cover'),
  );
  log(
    job,
    tx(
      language,
      `视频渲染完成（${(videoStat.size / 1024 / 1024).toFixed(2)} MB，用时 ${(renderMs / 1000).toFixed(1)} 秒）`,
      `Video rendered (${(videoStat.size / 1024 / 1024).toFixed(2)} MB in ${(renderMs / 1000).toFixed(1)}s)`,
    ),
  );

  // 4. Cover + metadata
  setStep(
    job,
    'finalize',
    94,
    tx(language, '提取封面并保存作品信息', 'Extracting cover and saving metadata'),
  );
  const coverTime = Math.min(0.8, Math.max(0.1, timeline[0].start + 0.6));
  let hasCover = false;
  try {
    await runCommand(
      FFMPEG_BIN,
      ['-y', '-ss', coverTime.toFixed(2), '-i', videoPath, '-frames:v', '1', '-q:v', '2', coverPath],
      { timeoutMs: 45000 },
    );
    const coverStat = await fs.stat(coverPath);
    hasCover = coverStat.size > 1000;
  } catch (err) {
    log(
      job,
      tx(
        language,
        `封面提取失败（不影响视频）：${err.message}`,
        `Cover extraction failed (video is unaffected): ${err.message}`,
      ),
    );
  }

  let voicesInfo = null;
  try {
    voicesInfo = await listVoices();
  } catch {
    voicesInfo = null;
  }
  const voiceMeta = voicesInfo?.voices?.find((item) => item.id === voice) || null;

  const meta = {
    id: job.id,
    createdAt: job.createdAt,
    finishedAt: nowIso(),
    status: 'done',
    language,
    news,
    platform,
    platformLabel: PLATFORMS[platform].label,
    voice: {
      id: voice,
      name: voiceMeta?.name || voice,
      desc: voiceMeta?.desc || '',
      chinese: Boolean(voiceMeta?.chinese),
      english: Boolean(voiceMeta?.english),
    },
    rate,
    script,
    research,
    video: {
      file: 'video.mp4',
      url: `/output/${job.id}/video.mp4`,
      coverUrl: hasCover ? `/output/${job.id}/cover.jpg` : null,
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
    })),
    projectPath: projectDir,
    projectRelative: path.relative(ROOT, projectDir),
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
    downloadUrl: `${meta.video.url}?download=1`,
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
