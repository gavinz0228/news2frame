import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  AUDIO_VERSION,
  ensureAudioAssets,
  mixBgmWithDucking,
  checkFfmpegFilter,
  probeDuration,
} from '../server/audio.js';
import { runCommand } from '../server/proc.js';

const FFMPEG = process.env.FFMPEG_BIN || 'ffmpeg';
const FFPROBE = process.env.FFPROBE_BIN || 'ffprobe';

let workDir;
before(async () => {
  workDir = await fs.mkdtemp(path.join(os.tmpdir(), 'n2f-audio-'));
});
after(async () => {
  if (workDir) await fs.rm(workDir, { recursive: true, force: true });
});

async function makeTestVideo(file, { withAudio = true } = {}) {
  const args = [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=c=0x1b1f2a:s=320x240:r=30:d=3',
  ];
  if (withAudio) {
    args.push('-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=44100:duration=3', '-c:a', 'aac', '-b:a', '128k');
  }
  args.push('-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-shortest', file);
  await runCommand(FFMPEG, args, { timeoutMs: 60000 });
  const stat = await fs.stat(file);
  assert.ok(stat.size > 500, 'test video was created');
}

test('ensureAudioAssets generates, caches and regenerates procedural audio files', async () => {
  const dir = path.join(workDir, 'assets');
  const startedAt = Date.now();
  const assets = await ensureAudioAssets({ dir });
  const elapsed = Date.now() - startedAt;

  assert.equal(path.resolve(assets.dir), path.resolve(dir));
  assert.deepEqual(
    assets.bgms.map((item) => item.id),
    ['tech-pulse', 'calm-pad', 'minimal-beat'],
  );
  for (const bgm of assets.bgms) {
    assert.ok(typeof bgm.label === 'string' && bgm.label.length > 0);
    assert.ok(path.isAbsolute(bgm.file), 'bgm.file should be an absolute path');
    assert.equal(path.dirname(bgm.file), path.resolve(dir));
    const stat = await fs.stat(bgm.file);
    assert.ok(stat.size > 1024, `${bgm.file} should be larger than 1KB (got ${stat.size})`);
    assert.ok(bgm.duration >= 24 && bgm.duration <= 32, `bgm duration ${bgm.duration}`);
    const probed = await probeDuration(bgm.file);
    assert.ok(probed >= 24 && probed <= 33, `probed bgm duration ${probed}`);
  }
  for (const [id, file] of Object.entries(assets.sfx)) {
    assert.ok(['intro', 'whoosh'].includes(id));
    assert.ok(path.isAbsolute(file));
    const stat = await fs.stat(file);
    assert.ok(stat.size > 1024, `${file} should be larger than 1KB (got ${stat.size})`);
    const probed = await probeDuration(file);
    assert.ok(probed > 0.15 && probed < 2, `probed sfx duration ${probed}`);
  }
  assert.deepEqual(Object.keys(assets.sfx).sort(), ['intro', 'whoosh']);

  const manifestPath = path.join(dir, 'manifest.json');
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  assert.equal(manifest.version, AUDIO_VERSION);
  assert.equal(manifest.bgms.length, 3);
  assert.ok(manifest.sfx.intro && manifest.sfx.whoosh);

  // Second call without force must reuse the cached manifest (no rewrite).
  const manifestStat = await fs.stat(manifestPath);
  const cached = await ensureAudioAssets({ dir });
  assert.deepEqual(cached, assets);
  const manifestStatAfter = await fs.stat(manifestPath);
  assert.equal(manifestStatAfter.mtimeMs, manifestStat.mtimeMs);

  // Force regenerates assets and a fresh manifest.
  const forced = await ensureAudioAssets({ dir, force: true });
  assert.deepEqual(
    forced.bgms.map((item) => item.id),
    ['tech-pulse', 'calm-pad', 'minimal-beat'],
  );
  for (const bgm of forced.bgms) {
    const stat = await fs.stat(bgm.file);
    assert.ok(stat.size > 1024);
  }
  const forcedManifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  assert.equal(forcedManifest.version, AUDIO_VERSION);

  // Synth + ffmpeg generation should be fast (well under 30s even cold).
  assert.ok(elapsed < 30000, `cold generation took ${elapsed}ms`);
});

test('checkFfmpegFilter detects sidechaincompress and rejects unknown filters', async () => {
  assert.equal(await checkFfmpegFilter('sidechaincompress'), true);
  assert.equal(await checkFfmpegFilter('definitely-not-a-real-filter-xyz'), false);
});

test('mixBgmWithDucking mixes a looped bgm under voice with ducking', async () => {
  const dir = path.join(workDir, 'mix');
  await fs.mkdir(dir, { recursive: true });
  const assets = await ensureAudioAssets({ dir: path.join(workDir, 'assets') });
  const bgm = assets.bgms.find((item) => item.id === 'tech-pulse');
  assert.ok(bgm);

  const videoIn = path.join(dir, 'in.mp4');
  await makeTestVideo(videoIn);
  const videoOut = path.join(dir, 'out.mp4');

  const returned = await mixBgmWithDucking({ videoIn, videoOut, bgmFile: bgm.file, duration: 3 });
  assert.equal(path.resolve(returned), path.resolve(videoOut));
  const inStat = await fs.stat(videoIn);
  const outStat = await fs.stat(videoOut);
  assert.ok(outStat.size > 1024, `output too small: ${outStat.size}`);
  assert.ok(outStat.size >= inStat.size * 0.5, 'output should still carry the rendered video');

  const probed = await probeDuration(videoOut);
  assert.ok(Math.abs(probed - 3) < 0.35, `mixed duration ${probed}`);

  const { stdout } = await runCommand(
    FFPROBE,
    ['-v', 'error', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', videoOut],
    { timeoutMs: 30000 },
  );
  assert.match(stdout, /video/);
  assert.match(stdout, /audio/);

  // Optional sfx input is mixed in without breaking the graph.
  const withSfxOut = path.join(dir, 'out-sfx.mp4');
  const calm = assets.bgms.find((item) => item.id === 'calm-pad');
  const sfxReturned = await mixBgmWithDucking({
    videoIn,
    videoOut: withSfxOut,
    bgmFile: calm.file,
    sfx: assets.sfx.whoosh,
    duration: 3,
  });
  assert.equal(path.resolve(sfxReturned), path.resolve(withSfxOut));
  assert.ok((await fs.stat(withSfxOut)).size > 1024);
  assert.ok(Math.abs((await probeDuration(withSfxOut)) - 3) < 0.35);

  // No duration passed: duration is probed from the input video.
  const probedOut = path.join(dir, 'out-probed.mp4');
  await mixBgmWithDucking({
    videoIn,
    videoOut: probedOut,
    bgmFile: assets.bgms.find((item) => item.id === 'minimal-beat').file,
  });
  assert.ok((await fs.stat(probedOut)).size > 1024);
  assert.ok(Math.abs((await probeDuration(probedOut)) - 3) < 0.35);
});

test('mixBgmWithDucking copies unchanged when bgmFile is null or there is no audio track', async () => {
  const dir = path.join(workDir, 'copy');
  await fs.mkdir(dir, { recursive: true });
  const assets = await ensureAudioAssets({ dir: path.join(workDir, 'assets') });
  const bgm = assets.bgms[0];

  const videoIn = path.join(dir, 'in.mp4');
  await makeTestVideo(videoIn);
  const inStat = await fs.stat(videoIn);

  const noBgmOut = path.join(dir, 'no-bgm.mp4');
  const returned = await mixBgmWithDucking({ videoIn, videoOut: noBgmOut, bgmFile: null });
  assert.equal(path.resolve(returned), path.resolve(noBgmOut));
  assert.equal((await fs.stat(noBgmOut)).size, inStat.size);

  const silentIn = path.join(dir, 'silent.mp4');
  await makeTestVideo(silentIn, { withAudio: false });
  const silentStat = await fs.stat(silentIn);
  const silentOut = path.join(dir, 'silent-out.mp4');
  const silentReturned = await mixBgmWithDucking({
    videoIn: silentIn,
    videoOut: silentOut,
    bgmFile: bgm.file,
    duration: 3,
  });
  assert.equal(path.resolve(silentReturned), path.resolve(silentOut));
  assert.equal((await fs.stat(silentOut)).size, silentStat.size);

  await assert.rejects(
    () =>
      mixBgmWithDucking({
        videoIn,
        videoOut: path.join(dir, 'missing-out.mp4'),
        bgmFile: path.join(dir, 'does-not-exist.mp3'),
      }),
    /BGM/,
  );
});
