import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const BIN = path.join(ROOT, 'bin', 'news2frame.js');
const PATHS_MOD = path.join(ROOT, 'server', 'paths.js');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

function runNode(args, env = process.env) {
  return spawnSync(process.execPath, args, {
    cwd: ROOT,
    env,
    encoding: 'utf8',
    timeout: 10000,
  });
}

test('paths.js defaults to repo data/ and output/ when env vars are unset', () => {
  const env = { ...process.env };
  delete env.NEWS2FRAME_DATA_DIR;
  delete env.NEWS2FRAME_OUTPUT_DIR;
  delete env.NEWS2FRAME_CACHE_DIR;

  const res = runNode(
    [
      '--input-type=module',
      '-e',
      `import { APP_ROOT, DATA_DIR, OUTPUT_DIR, getCacheDir } from ${JSON.stringify(PATHS_MOD)};
       console.log(JSON.stringify({ APP_ROOT, DATA_DIR, OUTPUT_DIR, cacheDir: getCacheDir() }));`,
    ],
    env,
  );
  assert.equal(res.status, 0, res.stderr);
  const out = JSON.parse(res.stdout.trim());
  assert.equal(out.APP_ROOT, ROOT);
  assert.equal(out.DATA_DIR, path.join(ROOT, 'data'));
  assert.equal(out.OUTPUT_DIR, path.join(ROOT, 'output'));
  assert.equal(out.cacheDir, path.join(ROOT, 'data', 'cache'));
});

test('paths.js honors NEWS2FRAME_DATA_DIR, NEWS2FRAME_OUTPUT_DIR, and NEWS2FRAME_CACHE_DIR', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'news2frame-paths-'));
  try {
    const dataDir = path.join(tmp, 'custom-data');
    const outputDir = path.join(tmp, 'custom-output');
    const cacheDir = path.join(tmp, 'custom-cache');

    const res = runNode(
      [
        '--input-type=module',
        '-e',
        `import { DATA_DIR, OUTPUT_DIR, getCacheDir } from ${JSON.stringify(PATHS_MOD)};
         console.log(JSON.stringify({ DATA_DIR, OUTPUT_DIR, cacheDir: getCacheDir() }));`,
      ],
      {
        ...process.env,
        NEWS2FRAME_DATA_DIR: dataDir,
        NEWS2FRAME_OUTPUT_DIR: outputDir,
        NEWS2FRAME_CACHE_DIR: cacheDir,
      },
    );
    assert.equal(res.status, 0, res.stderr);
    const out = JSON.parse(res.stdout.trim());
    assert.equal(out.DATA_DIR, dataDir);
    assert.equal(out.OUTPUT_DIR, outputDir);
    assert.equal(out.cacheDir, cacheDir);

    const res2 = runNode(
      [
        '--input-type=module',
        '-e',
        `import { getCacheDir } from ${JSON.stringify(PATHS_MOD)};
         console.log(JSON.stringify({ cacheDir: getCacheDir() }));`,
      ],
      {
        ...process.env,
        NEWS2FRAME_DATA_DIR: dataDir,
        NEWS2FRAME_OUTPUT_DIR: outputDir,
        NEWS2FRAME_CACHE_DIR: '',
      },
    );
    assert.equal(res2.status, 0, res2.stderr);
    const out2 = JSON.parse(res2.stdout.trim());
    assert.equal(out2.cacheDir, path.join(dataDir, 'cache'));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('CLI supports --help and --version', () => {
  const help = runNode([BIN, '--help']);
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /Usage:/);
  assert.match(help.stdout, /--data-dir/);
  assert.match(help.stdout, /--output-dir/);
  assert.match(help.stdout, /--check/);

  const ver = runNode([BIN, '--version']);
  assert.equal(ver.status, 0, ver.stderr);
  assert.equal(ver.stdout.trim(), pkg.version);
});

test('CLI rejects invalid --port and missing --env', () => {
  const badPort = runNode([BIN, '--port', 'not-a-number']);
  assert.equal(badPort.status, 1);
  assert.match(badPort.stderr, /invalid --port/);

  const missingEnv = runNode([BIN, '--env', '/nonexistent/news2frame-missing.env']);
  assert.equal(missingEnv.status, 1);
  assert.match(missingEnv.stderr, /Env file not found/);
});

test('CLI --check prints dependency report and exits cleanly when tools are missing or present', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'news2frame-cli-check-'));
  try {
    const res = runNode([BIN, '--check', '--data-dir', path.join(tmp, 'data')], {
      ...process.env,
      FFMPEG_BIN: 'definitely-missing-ffmpeg-bin',
      HYPERFRAMES_BIN: 'definitely-missing-hyperframes-bin',
    });
    assert.equal(res.status, 1);
    assert.match(res.stdout, /Dependency check:/);
    assert.match(res.stdout, /ffmpeg/);
    assert.match(res.stdout, /hyperframes/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
