import fs from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { runCommand } from './proc.js';
import { resolveTool } from './settings.js';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
export const AUDIO_DIR = path.join(ROOT, 'data', 'audio');
export const AUDIO_VERSION = 1;

const SAMPLE_RATE = 44100;
const TAU = Math.PI * 2;
const BGM_DURATION = 30;
const MIN_FILE_BYTES = 1024;

const ffmpegBin = () => resolveTool('ffmpegBin');
const ffprobeBin = () => resolveTool('ffprobeBin');

// ---------------------------------------------------------------------------
// Procedural synthesis (no samples, no downloaded or copyrighted audio)
// ---------------------------------------------------------------------------

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeBuffer(duration) {
  return new Float32Array(Math.max(1, Math.round(duration * SAMPLE_RATE)));
}

/** Add one gently-enveloped oscillator voice to a mono buffer. */
function addTone(
  buf,
  { start = 0, duration, freq, amp = 0.1, attack = 0.005, release = 0.05, decay = 0, harmonics = [[1, 1]], phase = 0 },
) {
  const from = Math.max(0, Math.floor(start * SAMPLE_RATE));
  const to = Math.min(buf.length, Math.floor((start + duration) * SAMPLE_RATE));
  const attackS = Math.max(1e-4, attack);
  const releaseS = Math.max(1e-4, release);
  const base = TAU * freq;
  const harmonicCount = harmonics.length;
  for (let i = from; i < to; i += 1) {
    const t = (i - from) / SAMPLE_RATE;
    let env = 1;
    if (t < attackS) env *= t / attackS;
    const remaining = duration - t;
    if (remaining < releaseS) env *= Math.max(0, remaining / releaseS);
    if (decay > 0) env *= Math.exp(-t / decay);
    if (env <= 0) continue;
    const p = base * t + phase;
    let sample = 0;
    for (let h = 0; h < harmonicCount; h += 1) {
      const [mult, gain] = harmonics[h];
      sample += Math.sin(p * mult) * gain;
    }
    buf[i] += sample * env * amp;
  }
}

function normalizePeak(buf, targetPeak) {
  let peak = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const value = Math.abs(buf[i]);
    if (value > peak) peak = value;
  }
  if (peak <= 1e-9) return;
  const gain = targetPeak / peak;
  for (let i = 0; i < buf.length; i += 1) buf[i] *= gain;
}

/** Linear fade in/out at the buffer edges so loop seams and file starts stay clean. */
function applyEdgeFade(buf, fadeSeconds = 0.05) {
  const fade = Math.max(1, Math.min(Math.floor(buf.length / 2), Math.round(fadeSeconds * SAMPLE_RATE)));
  for (let i = 0; i < fade; i += 1) {
    const gain = i / fade;
    buf[i] *= gain;
    buf[buf.length - 1 - i] *= gain;
  }
}

function addKick(buf, start, amp) {
  const duration = 0.36;
  const from = Math.max(0, Math.floor(start * SAMPLE_RATE));
  const to = Math.min(buf.length, Math.floor((start + duration) * SAMPLE_RATE));
  for (let i = from; i < to; i += 1) {
    const t = (i - from) / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.004);
    const env = attack * Math.exp(-t / 0.11);
    // Soft pitch drop 116Hz -> 46Hz.
    const phase = TAU * (46 * t + 70 * 0.045 * (1 - Math.exp(-t / 0.045)));
    buf[i] += Math.sin(phase) * env * amp;
  }
}

function addClick(buf, start, amp, rng) {
  const duration = 0.07;
  const from = Math.max(0, Math.floor(start * SAMPLE_RATE));
  const to = Math.min(buf.length, Math.floor((start + duration) * SAMPLE_RATE));
  let smooth = 0;
  for (let i = from; i < to; i += 1) {
    const t = (i - from) / SAMPLE_RATE;
    const noise = rng() * 2 - 1;
    smooth += 0.35 * (noise - smooth);
    const env = Math.min(1, t / 0.002) * Math.exp(-t / 0.013);
    const tone = Math.sin(TAU * 840 * t) * 0.25;
    buf[i] += (smooth * 0.75 + tone) * env * amp;
  }
}

/**
 * tech-pulse: ~96 BPM mellow tech-news bed.
 * Minor arpeggio (8th-note soft plucks) over an Am–F–Dm–Em progression with a low bass pad
 * and quiet chord pad. 12 bars = 30.0s, loopable with 50ms edge fades.
 */
function synthTechPulse() {
  const duration = BGM_DURATION;
  const buf = makeBuffer(duration);
  const bpm = 96;
  const beat = 60 / bpm; // 0.625s
  const bar = beat * 4; // 2.5s
  const chords = [
    { bass: 110.0, tones: [220.0, 261.63, 329.63, 440.0] }, // A minor
    { bass: 87.31, tones: [174.61, 220.0, 261.63, 349.23] }, // F major
    { bass: 73.42, tones: [146.83, 174.61, 220.0, 293.66] }, // D minor
    { bass: 82.41, tones: [164.81, 196.0, 246.94, 329.63] }, // E minor
  ];
  const bars = Math.round(duration / bar); // 12

  for (let b = 0; b < bars; b += 1) {
    const chord = chords[b % chords.length];
    const t0 = b * bar;
    // Warm bass pad with a soft fifth.
    addTone(buf, {
      start: t0,
      duration: bar + 0.14,
      freq: chord.bass,
      amp: 0.11,
      attack: 0.4,
      release: 0.62,
      harmonics: [[1, 1], [2, 0.18], [3, 0.04]],
    });
    addTone(buf, {
      start: t0,
      duration: bar + 0.14,
      freq: chord.bass * 1.5,
      amp: 0.028,
      attack: 0.5,
      release: 0.62,
      harmonics: [[1, 1]],
    });
    // Quiet sustained chord pad.
    for (let v = 0; v < 3; v += 1) {
      addTone(buf, {
        start: t0,
        duration: bar + 0.2,
        freq: chord.tones[v],
        amp: 0.03,
        attack: 0.7,
        release: 0.9,
        harmonics: [[1, 1], [2, 0.1]],
      });
    }
  }

  // Soft minor arpeggio on eighth notes.
  const eighth = beat / 2;
  const steps = Math.round(duration / eighth); // 96
  const pattern = [0, 1, 2, 1, 3, 2, 1, 2];
  for (let s = 0; s < steps; s += 1) {
    const t = s * eighth;
    const barIndex = Math.floor(t / bar + 1e-6) % bars;
    const chord = chords[barIndex % chords.length];
    const tone = chord.tones[pattern[s % pattern.length]];
    const accent = s % 4 === 0 ? 1.12 : s % 2 === 0 ? 0.98 : 0.84;
    addTone(buf, {
      start: t,
      duration: 0.42,
      freq: tone,
      amp: 0.095 * accent,
      attack: 0.008,
      release: 0.06,
      decay: 0.2,
      harmonics: [[1, 1], [2, 0.18], [3, 0.05]],
    });
  }

  normalizePeak(buf, 0.36);
  applyEdgeFade(buf, 0.05);
  return { samples: buf, duration };
}

/**
 * calm-pad: slow ambient chord pad, no percussion.
 * Four overlapping 7.5s chords (Cmaj9-ish, Am7, Fmaj7, G6-ish) with softly detuned voices
 * and a slow breathing swell. 30.0s, loopable with 50ms edge fades.
 */
function synthCalmPad() {
  const duration = BGM_DURATION;
  const buf = makeBuffer(duration);
  const chords = [
    [130.81, 196.0, 261.63, 329.63, 392.0],
    [110.0, 164.81, 261.63, 329.63, 392.0],
    [87.31, 130.81, 220.0, 261.63, 329.63],
    [98.0, 146.83, 246.94, 293.66, 392.0],
  ];
  const block = duration / chords.length; // 7.5s
  chords.forEach((freqs, index) => {
    const start = index === 0 ? 0 : index * block - 0.35;
    const blockDuration = index === chords.length - 1 ? duration - start : block + 1.4;
    freqs.forEach((freq, voice) => {
      const amp = voice === 0 ? 0.048 : 0.058;
      addTone(buf, {
        start,
        duration: blockDuration,
        freq: freq * 0.9986,
        amp: amp * 0.55,
        attack: 2.2,
        release: 2.6,
        harmonics: [[1, 1], [2, 0.06]],
      });
      addTone(buf, {
        start,
        duration: blockDuration,
        freq: freq * 1.0014,
        amp: amp * 0.55,
        attack: 2.2,
        release: 2.6,
        harmonics: [[1, 1]],
      });
    });
  });
  for (let i = 0; i < buf.length; i += 1) {
    const t = i / SAMPLE_RATE;
    buf[i] *= 1 + 0.09 * Math.sin(TAU * 0.07 * t) + 0.04 * Math.sin(TAU * 0.023 * t + 1.1);
  }
  normalizePeak(buf, 0.3);
  applyEdgeFade(buf, 0.05);
  return { samples: buf, duration };
}

/**
 * minimal-beat: sparse soft kick/click with a gentle bass pulse.
 * 96 BPM, 12 bars = 30.0s, bass roots follow Am–F–Dm–Em.
 */
function synthMinimalBeat() {
  const duration = BGM_DURATION;
  const buf = makeBuffer(duration);
  const bpm = 96;
  const beat = 60 / bpm; // 0.625s
  const bar = beat * 4; // 2.5s
  const bars = Math.round(duration / bar); // 12
  const roots = [110.0, 87.31, 73.42, 82.41]; // A2, F2, D2, E2
  const rng = mulberry32(0x51f15e);

  for (let b = 0; b < bars; b += 1) {
    const t0 = b * bar;
    const root = roots[b % roots.length];
    // Soft kicks on beats 1 and 3, quiet filtered clicks on beats 2 and 4.
    addKick(buf, t0, 0.3);
    addKick(buf, t0 + beat * 2, 0.24);
    addClick(buf, t0 + beat, 0.05, rng);
    addClick(buf, t0 + beat * 3, 0.042, rng);
    // Quarter-note-ish bass pulse: root, rest, root, rest, fifth, rest, root, rest.
    const pattern = [root, 0, root, 0, root * 1.4983, 0, root, 0];
    for (let e = 0; e < 8; e += 1) {
      const freq = pattern[e];
      if (!freq) continue;
      const accent = e === 0 ? 1 : e === 4 ? 0.9 : 0.74;
      addTone(buf, {
        start: t0 + e * (beat / 2),
        duration: 0.34,
        freq,
        amp: 0.128 * accent,
        attack: 0.012,
        release: 0.08,
        decay: 0.16,
        harmonics: [[1, 1], [2, 0.16]],
      });
    }
  }
  normalizePeak(buf, 0.32);
  applyEdgeFade(buf, 0.05);
  return { samples: buf, duration };
}

/** intro: 0.8s clean two-tone soft chime (G5 -> C6) with gentle shimmer. */
function synthIntro() {
  const duration = 0.8;
  const buf = makeBuffer(duration);
  addTone(buf, {
    start: 0,
    duration: 0.8,
    freq: 783.99,
    amp: 0.3,
    attack: 0.006,
    release: 0.06,
    decay: 0.2,
    harmonics: [[1, 1], [2, 0.22], [3, 0.06]],
  });
  addTone(buf, {
    start: 0.16,
    duration: 0.64,
    freq: 1046.5,
    amp: 0.32,
    attack: 0.008,
    release: 0.08,
    decay: 0.24,
    harmonics: [[1, 1], [2, 0.18], [3, 0.04]],
  });
  addTone(buf, {
    start: 0.16,
    duration: 0.6,
    freq: 1568.0,
    amp: 0.05,
    attack: 0.01,
    release: 0.1,
    decay: 0.18,
    harmonics: [[1, 1]],
  });
  normalizePeak(buf, 0.36);
  applyEdgeFade(buf, 0.02);
  return { samples: buf, duration };
}

/** whoosh: 0.45s soft filtered-noise swell with a sweeping low-pass. */
function synthWhoosh() {
  const duration = 0.45;
  const buf = makeBuffer(duration);
  const rng = mulberry32(0x77aa55);
  let lp1 = 0;
  let lp2 = 0;
  for (let i = 0; i < buf.length; i += 1) {
    const t = i / SAMPLE_RATE;
    const u = Math.min(1, Math.max(0, t / duration));
    const swell = Math.pow(Math.sin(Math.PI * u), 1.7);
    const cutoff = 320 + 3000 * Math.pow(swell, 1.2);
    const a = 1 - Math.exp((-TAU * cutoff) / SAMPLE_RATE);
    const noise = rng() * 2 - 1;
    lp1 += a * (noise - lp1);
    lp2 += a * (lp1 - lp2);
    buf[i] = lp2 * swell;
  }
  normalizePeak(buf, 0.32);
  applyEdgeFade(buf, 0.015);
  return { samples: buf, duration };
}

// ---------------------------------------------------------------------------
// PCM WAV encoding (16-bit mono, 44.1kHz) + mp3 conversion
// ---------------------------------------------------------------------------

function encodeWav(samples, sampleRate = SAMPLE_RATE) {
  const count = samples.length;
  const dataBytes = count * 2;
  const wav = Buffer.alloc(44 + dataBytes);
  wav.write('RIFF', 0, 'ascii');
  wav.writeUInt32LE(36 + dataBytes, 4);
  wav.write('WAVE', 8, 'ascii');
  wav.write('fmt ', 12, 'ascii');
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // mono
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36, 'ascii');
  wav.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < count; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    wav.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  return wav;
}

const BGM_PRESETS = [
  {
    kind: 'bgm',
    id: 'tech-pulse',
    label: '科技脉冲',
    file: 'bgm-tech-pulse.mp3',
    bitrate: '128k',
    duration: BGM_DURATION,
    synth: synthTechPulse,
  },
  {
    kind: 'bgm',
    id: 'calm-pad',
    label: '舒缓氛围',
    file: 'bgm-calm-pad.mp3',
    bitrate: '128k',
    duration: BGM_DURATION,
    synth: synthCalmPad,
  },
  {
    kind: 'bgm',
    id: 'minimal-beat',
    label: '极简节拍',
    file: 'bgm-minimal-beat.mp3',
    bitrate: '128k',
    duration: BGM_DURATION,
    synth: synthMinimalBeat,
  },
  {
    kind: 'sfx',
    id: 'intro',
    label: 'Intro Chime',
    file: 'sfx-intro.mp3',
    bitrate: '96k',
    duration: 0.8,
    synth: synthIntro,
  },
  {
    kind: 'sfx',
    id: 'whoosh',
    label: 'Whoosh',
    file: 'sfx-whoosh.mp3',
    bitrate: '96k',
    duration: 0.45,
    synth: synthWhoosh,
  },
];

const BGM_PRESETS_ONLY = BGM_PRESETS.filter((preset) => preset.kind === 'bgm');
const SFX_PRESETS_ONLY = BGM_PRESETS.filter((preset) => preset.kind === 'sfx');

function assetsFromManifest(dir, manifest) {
  const sfx = {};
  for (const [id, entry] of Object.entries(manifest.sfx || {})) {
    sfx[id] = path.join(dir, entry.file);
  }
  return {
    dir,
    bgms: (manifest.bgms || []).map((entry) => ({
      id: entry.id,
      label: entry.label,
      file: path.join(dir, entry.file),
      duration: entry.duration,
    })),
    sfx,
  };
}

async function loadCachedManifest(dir) {
  let manifest;
  try {
    manifest = JSON.parse(await fs.readFile(path.join(dir, 'manifest.json'), 'utf8'));
  } catch {
    return null;
  }
  if (!manifest || manifest.version !== AUDIO_VERSION) return null;
  if (!Array.isArray(manifest.bgms) || !manifest.sfx || typeof manifest.sfx !== 'object') return null;
  if (manifest.bgms.length !== BGM_PRESETS_ONLY.length) return null;
  for (let i = 0; i < BGM_PRESETS_ONLY.length; i += 1) {
    if (manifest.bgms[i]?.id !== BGM_PRESETS_ONLY[i].id) return null;
  }
  for (const preset of BGM_PRESETS) {
    const entry = preset.kind === 'bgm' ? manifest.bgms.find((item) => item.id === preset.id) : manifest.sfx[preset.id];
    if (!entry || entry.file !== preset.file) return null;
    const stat = await fs.stat(path.join(dir, preset.file)).catch(() => null);
    if (!stat || stat.size <= MIN_FILE_BYTES) return null;
  }
  return manifest;
}

async function generateAssets(dir) {
  await fs.mkdir(dir, { recursive: true });
  const stamp = `${process.pid}-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}`;

  const results = await Promise.all(
    BGM_PRESETS.map(async (preset) => {
      const { samples, duration } = preset.synth();
      const finalPath = path.join(dir, preset.file);
      const wavPath = path.join(dir, `.tmp-${preset.file}-${stamp}.wav`);
      const mp3Tmp = path.join(dir, `.tmp-${preset.file}-${stamp}.mp3`);
      try {
        await fs.writeFile(wavPath, encodeWav(samples, SAMPLE_RATE));
        await runCommand(
          ffmpegBin(),
          [
            '-y',
            '-hide_banner',
            '-loglevel',
            'error',
            '-i',
            wavPath,
            '-codec:a',
            'libmp3lame',
            '-b:a',
            preset.bitrate,
            '-ar',
            String(SAMPLE_RATE),
            '-ac',
            '1',
            mp3Tmp,
          ],
          { timeoutMs: 120000 },
        );
        const stat = await fs.stat(mp3Tmp);
        if (stat.size <= MIN_FILE_BYTES) throw new Error(`生成的音频文件过小：${preset.file}`);
        await fs.rename(mp3Tmp, finalPath);
        return {
          preset,
          bytes: stat.size,
          duration: Math.round(duration * 100) / 100,
        };
      } catch (err) {
        await fs.rm(wavPath, { force: true }).catch(() => {});
        await fs.rm(mp3Tmp, { force: true }).catch(() => {});
        throw err;
      } finally {
        await fs.rm(wavPath, { force: true }).catch(() => {});
      }
    }),
  );

  const manifest = {
    version: AUDIO_VERSION,
    generatedAt: new Date().toISOString(),
    sampleRate: SAMPLE_RATE,
    bgms: results
      .filter(({ preset }) => preset.kind === 'bgm')
      .map(({ preset, bytes, duration }) => ({
        id: preset.id,
        label: preset.label,
        file: preset.file,
        duration,
        bytes,
      })),
    sfx: Object.fromEntries(
      results
        .filter(({ preset }) => preset.kind === 'sfx')
        .map(({ preset, bytes, duration }) => [preset.id, { file: preset.file, duration, bytes }]),
    ),
  };

  const manifestPath = path.join(dir, 'manifest.json');
  const manifestTmp = path.join(dir, `.tmp-manifest-${stamp}.json`);
  await fs.writeFile(manifestTmp, JSON.stringify(manifest, null, 2), 'utf8');
  await fs.rename(manifestTmp, manifestPath);

  return assetsFromManifest(dir, manifest);
}

const inFlight = new Map();

/**
 * Ensure the procedural audio assets exist (cached under data/audio).
 * Generates original BGM loops and SFX with Node synthesis + ffmpeg mp3 encoding.
 *
 * @returns {{ dir: string, bgms: { id: string, label: string, file: string, duration: number }[], sfx: { intro: string, whoosh: string } }}
 */
export async function ensureAudioAssets({ force = false, dir = AUDIO_DIR } = {}) {
  const targetDir = path.resolve(String(dir || AUDIO_DIR));
  const existing = inFlight.get(targetDir);
  if (existing) {
    if (!force) return existing;
    await existing.catch(() => {});
  }

  const job = (async () => {
    await fs.mkdir(targetDir, { recursive: true });
    if (!force) {
      const manifest = await loadCachedManifest(targetDir);
      if (manifest) return assetsFromManifest(targetDir, manifest);
    }
    return generateAssets(targetDir);
  })();

  inFlight.set(targetDir, job);
  try {
    return await job;
  } finally {
    if (inFlight.get(targetDir) === job) inFlight.delete(targetDir);
  }
}

// ---------------------------------------------------------------------------
// Probing / mixing
// ---------------------------------------------------------------------------

/** Read a media file's duration in seconds using ffprobe (no import from voice.js). */
export async function probeDuration(file) {
  const target = String(file ?? '').trim();
  if (!target) throw new Error('probeDuration 需要文件路径');
  const { stdout } = await runCommand(
    ffprobeBin(),
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', target],
    { timeoutMs: 30000 },
  );
  const duration = Number.parseFloat(stdout.trim());
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(`无法读取媒体时长：${path.basename(target)}`);
  }
  return duration;
}

const filterCache = new Map();

/** Check whether the local ffmpeg build exposes a named filter (e.g. `sidechaincompress`). */
export async function checkFfmpegFilter(name, { bin } = {}) {
  const ffmpeg = bin || ffmpegBin();
  const filterName = String(name ?? '').trim();
  if (!filterName) return false;
  let output = filterCache.get(ffmpeg);
  if (output === undefined) {
    try {
      const result = await runCommand(ffmpeg, ['-hide_banner', '-filters'], { timeoutMs: 20000 });
      output = `${result.stdout}\n${result.stderr}`;
      filterCache.set(ffmpeg, output);
    } catch {
      return false;
    }
  }
  const escaped = filterName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`, 'm').test(output);
}

async function pathExists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

async function copyAtomic(src, dest) {
  const from = path.resolve(src);
  const to = path.resolve(dest);
  if (from === to) return to;
  await fs.mkdir(path.dirname(to), { recursive: true });
  const tmp = path.join(
    path.dirname(to),
    `.tmp-${path.basename(to)}-${process.pid}-${randomBytes(4).toString('hex')}`,
  );
  try {
    await fs.copyFile(from, tmp);
    await fs.rename(tmp, to);
  } catch (err) {
    await fs.rm(tmp, { force: true }).catch(() => {});
    throw err;
  }
  return to;
}

async function hasAudioStream(file) {
  try {
    const { stdout } = await runCommand(
      ffprobeBin(),
      ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', file],
      { timeoutMs: 30000 },
    );
    return /audio/i.test(stdout);
  } catch {
    return false;
  }
}

/**
 * Mix a looping BGM under an existing video's voice audio track using sidechain ducking.
 * Falls back to a simple low-volume mix when `sidechaincompress` is unavailable or fails,
 * copies the input unchanged when there is no audio track, and copies when `bgmFile` is null.
 *
 * @returns {Promise<string>} the output path
 */
export async function mixBgmWithDucking({
  videoIn,
  videoOut,
  bgmFile = null,
  sfx = null,
  duration = null,
  bgmVolume = 0.18,
} = {}) {
  if (!videoIn) throw new Error('mixBgmWithDucking 需要 videoIn');
  const inputPath = path.resolve(String(videoIn));
  const outputPath = videoOut ? path.resolve(String(videoOut)) : inputPath;

  if (!bgmFile) return copyAtomic(inputPath, outputPath);
  const bgmPath = path.resolve(String(bgmFile));
  if (!(await pathExists(bgmPath))) throw new Error(`BGM 文件不存在：${bgmPath}`);

  if (!(await hasAudioStream(inputPath))) {
    // No voice track to mix under — keep the original video untouched.
    return copyAtomic(inputPath, outputPath);
  }

  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  let total = Number(duration);
  if (!Number.isFinite(total) || total <= 0) {
    total = await probeDuration(inputPath).catch(() => 0);
  }
  if (!Number.isFinite(total) || total <= 0) throw new Error('mixBgmWithDucking 无法确定视频时长');
  total = Math.max(0.2, total);

  const parsedVolume = Number(bgmVolume);
  const volume = Number.isFinite(parsedVolume) && parsedVolume >= 0 ? Math.min(1, parsedVolume) : 0.18;

  let sfxPath = null;
  if (typeof sfx === 'string' && sfx.trim()) {
    const candidate = path.resolve(sfx.trim());
    if (await pathExists(candidate)) sfxPath = candidate;
  }

  const ext = path.extname(outputPath) || '.mp4';
  const tmpOut = path.join(
    path.dirname(outputPath),
    `.tmp-${path.basename(outputPath, path.extname(outputPath))}-${process.pid}-${randomBytes(4).toString('hex')}${ext}`,
  );
  const durStr = total.toFixed(3);
  const fadeOutStart = Math.max(0, total - 1.2).toFixed(3);
  const fadeChain = `afade=t=in:st=0:d=0.6,afade=t=out:st=${fadeOutStart}:d=1.2`;

  const buildArgs = (useSidechain) => {
    const chains = [];
    if (useSidechain) {
      chains.push('[0:a:0]asplit=2[voice][sc]');
      chains.push(`[1:a]atrim=0:${durStr},asetpts=PTS-STARTPTS,volume=${volume},${fadeChain}[bgm]`);
      chains.push('[bgm][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=300:makeup=1[duck]');
      if (sfxPath) {
        chains.push('[2:a]volume=0.65[sfx]');
        chains.push('[voice][duck][sfx]amix=inputs=3:normalize=0:duration=first[aout]');
      } else {
        chains.push('[voice][duck]amix=inputs=2:normalize=0:duration=first[aout]');
      }
    } else {
      const fallbackVolume = Math.min(0.12, volume);
      chains.push(`[1:a]atrim=0:${durStr},asetpts=PTS-STARTPTS,volume=${fallbackVolume},${fadeChain}[bgm]`);
      if (sfxPath) {
        chains.push('[2:a]volume=0.65[sfx]');
        chains.push('[0:a:0][bgm][sfx]amix=inputs=3:normalize=0:duration=first[aout]');
      } else {
        chains.push('[0:a:0][bgm]amix=inputs=2:normalize=0:duration=first[aout]');
      }
    }
    const args = [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-i',
      inputPath,
      '-stream_loop',
      '-1',
      '-i',
      bgmPath,
    ];
    if (sfxPath) args.push('-i', sfxPath);
    args.push(
      '-filter_complex',
      chains.join(';'),
      '-map',
      '0:v:0',
      '-map',
      '[aout]',
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      '-shortest',
      tmpOut,
    );
    return args;
  };

  const ffmpeg = ffmpegBin();
  const canSidechain = await checkFfmpegFilter('sidechaincompress', { bin: ffmpeg });

  const runOnce = async (useSidechain) => {
    await fs.rm(tmpOut, { force: true }).catch(() => {});
    await runCommand(ffmpeg, buildArgs(useSidechain), { timeoutMs: 180000 });
    const stat = await fs.stat(tmpOut).catch(() => null);
    if (!stat || stat.size < 1000) throw new Error('ffmpeg 未生成有效的混音文件');
    await fs.rename(tmpOut, outputPath);
  };

  try {
    if (canSidechain) {
      try {
        await runOnce(true);
        return outputPath;
      } catch {
        await fs.rm(tmpOut, { force: true }).catch(() => {});
        // Fall through to the plain amix fallback below.
      }
    }
    await runOnce(false);
    return outputPath;
  } catch (err) {
    await fs.rm(tmpOut, { force: true }).catch(() => {});
    throw err;
  }
}
