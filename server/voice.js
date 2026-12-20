import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { blJson, runBl } from './bl.js';
import { runCommand } from './proc.js';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
export const DATA_DIR = path.join(ROOT, 'data');
const VOICES_FILE = path.join(DATA_DIR, 'voices.json');
const PREVIEW_DIR = path.join(DATA_DIR, 'previews');

export const TTS_MODEL = process.env.BL_TTS_MODEL || 'qwen-audio-3.1-tts-flash';
const VOICES_TTL_MS = 7 * 24 * 60 * 60 * 1000;

let voicesMemo = null;

function normalizeVoice(entry) {
  const id = String(entry?.voice || entry?.id || '').trim();
  if (!id) return null;
  const name = String(entry?.name || id).trim();
  const lang = String(entry?.lang || '').trim();
  return {
    id,
    name,
    desc: String(entry?.desc || '').trim(),
    lang,
    chinese: /中文|chinese|zh/i.test(lang) || /[\u4e00-\u9fff]/.test(name),
    english: /英文|英语|english|\ben\b/i.test(lang) || /\b(emily|eric|abby|andy)\b/i.test(name),
  };
}

export async function listVoices({ force = false } = {}) {
  if (!force && voicesMemo && Date.now() - voicesMemo.at < VOICES_TTL_MS) {
    return voicesMemo.payload;
  }

  let disk = null;
  try {
    disk = JSON.parse(await fs.readFile(VOICES_FILE, 'utf8'));
    if (Array.isArray(disk?.payload?.voices)) {
      disk.payload.voices = disk.payload.voices.map(normalizeVoice).filter(Boolean);
    }
  } catch {
    disk = null;
  }
  if (!force && disk?.payload?.voices?.length && Date.now() - disk.at < VOICES_TTL_MS) {
    voicesMemo = disk;
    return disk.payload;
  }

  try {
    const data = await blJson(['speech', 'synthesize', '--list-voices', '--model', TTS_MODEL], {
      timeoutMs: 60000,
    });
    const raw = Array.isArray(data?.voices) ? data.voices : [];
    const voices = raw.map(normalizeVoice).filter(Boolean);
    if (!voices.length) throw new Error('音色列表为空');
    const payload = { model: data?.model || TTS_MODEL, voices };
    voicesMemo = { at: Date.now(), payload };
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(VOICES_FILE, JSON.stringify(voicesMemo, null, 2), 'utf8');
    return payload;
  } catch (err) {
    if (disk?.payload?.voices?.length) return { ...disk.payload, stale: true };
    throw err;
  }
}

function sanitizeVoiceId(voice) {
  const id = String(voice || '').trim();
  if (!/^[A-Za-z0-9_.-]{2,80}$/.test(id)) throw new Error('无效的音色 ID');
  return id;
}

function clampRate(rate) {
  const n = Number(rate);
  if (!Number.isFinite(n)) return 1;
  return Math.min(1.5, Math.max(0.6, Math.round(n * 100) / 100));
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function synthesizeSpeech({ text, voice, rate = 1, out, instruction = '', language = 'zh' }) {
  const content = String(text || '').trim();
  if (!content) throw new Error('配音文本为空');
  const voiceId = sanitizeVoiceId(voice);
  const speechRate = clampRate(rate);

  await fs.mkdir(path.dirname(out), { recursive: true });
  const textFile = `${out}.txt`;
  await fs.writeFile(textFile, content, 'utf8');

  const args = [
    'speech',
    'synthesize',
    '--text-file',
    textFile,
    '--voice',
    voiceId,
    '--model',
    TTS_MODEL,
    '--format',
    'mp3',
    '--language',
    language === 'en' ? 'en' : 'zh',
    '--rate',
    String(speechRate),
    '--out',
    out,
  ];
  if (instruction.trim()) args.push('--instruction', instruction.trim());

  let lastError = null;
  try {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        await runBl(args, { timeoutMs: 180000 });
        const stat = await fs.stat(out);
        if (stat.size < 1000) throw new Error('生成的音频文件过小');
        return out;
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

export async function probeAudioDuration(file) {
  const { stdout } = await runCommand(
    process.env.FFPROBE_BIN || 'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file],
    { timeoutMs: 30000 },
  );
  const duration = Number.parseFloat(stdout.trim());
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(`无法读取音频时长：${path.basename(file)}`);
  }
  return duration;
}

export async function getVoicePreview({ voice, rate = 1, language = 'zh' }) {
  const voiceId = sanitizeVoiceId(voice);
  const speechRate = clampRate(rate);
  const lang = language === 'en' ? 'en' : 'zh';
  const file = path.join(PREVIEW_DIR, `${voiceId}-${speechRate.toFixed(2)}-${lang}.mp3`);
  try {
    const stat = await fs.stat(file);
    if (stat.size > 1000) return file;
  } catch {
    // generate below
  }
  await fs.mkdir(PREVIEW_DIR, { recursive: true });
  const tmp = path.join(PREVIEW_DIR, `.tmp-${process.pid}-${Date.now()}.mp3`);
  await synthesizeSpeech({
    text:
      lang === 'en'
        ? 'Hi, today I will walk you through this trending tech story.'
        : '大家好，今天带你快速看懂一条科技热点新闻。',
    voice: voiceId,
    rate: speechRate,
    language: lang,
    out: tmp,
  });
  await fs.rename(tmp, file);
  return file;
}
