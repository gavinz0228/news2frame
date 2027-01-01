import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'news2frame-hardening-'));
const settingsFile = path.join(tmp, 'settings.json');
process.env.NEWS2FRAME_DATA_DIR = path.join(tmp, 'data');
process.env.NEWS2FRAME_OUTPUT_DIR = path.join(tmp, 'output');
process.env.NEWS2FRAME_SETTINGS_FILE = settingsFile;
fs.writeFileSync(settingsFile, '{ "llm": { "keys": { "openai": "sk-keep-me" } ', 'utf8');

const settings = await import('../server/settings.js');
const security = await import('../server/security.js');
const render = await import('../server/render.js');

test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

test('a corrupt settings file is backed up and the next save is owner-only', () => {
  const backup = fs.readdirSync(tmp).find((name) => name.startsWith('settings.json.corrupt-'));
  assert.match(fs.readFileSync(path.join(tmp, backup), 'utf8'), /sk-keep-me/);
  settings.updateSettings({ outputs: { keep: 5, concurrency: 99 } });
  assert.equal(settings.getStoredSettings().outputs.concurrency, 4);
  if (process.platform !== 'win32') assert.equal(fs.statSync(settingsFile).mode & 0o777, 0o600);
  settings.updateSettings({ outputs: { concurrency: 0 } });
});

test('request guard rejects rebinding hosts and cross-origin API calls', () => {
  const check = (headers, method = 'POST', pathname = '/api/cleanup', allowed = []) =>
    security.checkRequest({ method, pathname, headers }, allowed);
  const host = 'localhost:8787';
  assert.equal(check({ host }), '');
  assert.equal(check({ host, origin: 'http://localhost:8787' }), '');
  assert.equal(check({ host: '192.168.1.20:8787' }), '');
  assert.equal(check({ host: '[::1]:8787' }), '');
  assert.ok(check({ host: 'evil.example.com' }, 'GET', '/'));
  assert.ok(check({ host, origin: 'https://evil.example.com' }));
  assert.ok(check({ host, origin: 'null' }));
  assert.ok(check({ host, 'sec-fetch-site': 'cross-site' }, 'GET', '/api/voice-preview'));
  assert.equal(check({ host: 'video.example.com', origin: 'https://video.example.com' }, 'POST', '/api/cleanup', ['video.example.com']), '');
});

function payload() {
  return {
    news: { title: 'Queue test' },
    voice: 'local::default',
    language: 'en',
    voiceLanguage: 'en',
    script: {
      title: 'Queue test',
      scenes: ['hook', 'point', 'ending'].map((kind) => ({
        kind,
        headline: `A ${kind} headline`,
        narration: 'A short plain narration sentence.',
      })),
    },
  };
}

test('renders wait for a free slot and a queued job cancels immediately', async () => {
  settings.updateSettings({ tts: { provider: 'local', baseUrl: 'http://127.0.0.1:9/v1' } });
  const first = render.createJob(payload());
  const second = render.createJob(payload());
  const third = render.createJob(payload());
  assert.notEqual(first.step, 'queued');
  assert.equal(second.step, 'queued');
  assert.equal(third.step, 'queued');
  render.cancelJob(second.id);
  assert.equal(second.status, 'cancelled');
  const started = Date.now();
  while ([first, third].some((job) => job.status === 'running') && Date.now() - started < 15000) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.equal(first.status, 'error');
  assert.equal(third.status, 'error', 'the queue keeps moving after a failure');
});

test('server blocks foreign origins and hosts', async () => {
  const port = await new Promise((resolve) => {
    const probe = http.createServer().listen(0, '127.0.0.1', () => {
      const { port: free } = probe.address();
      probe.close(() => resolve(free));
    });
  });
  const child = spawn(process.execPath, ['server/index.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const call = (pathname, headers = {}, method = 'GET') =>
    new Promise((resolve, reject) => {
      const req = http.request({ host: '127.0.0.1', port, path: pathname, method, headers }, (res) => {
        res.resume();
        res.on('end', () => resolve(res.statusCode));
      });
      req.on('error', reject);
      req.end();
    });
  try {
    await new Promise((resolve) => child.stdout.once('data', resolve));
    assert.equal(await call('/'), 200);
    assert.equal(await call('/api/storage'), 200);
    assert.equal(await call('/api/storage', { Host: 'attacker.example.com' }), 403);
    assert.equal(await call('/api/cleanup', { Origin: 'https://attacker.example.com' }, 'POST'), 403);
    assert.equal(await call('/api/cleanup', { Origin: `http://127.0.0.1:${port}` }, 'POST'), 200);
  } finally {
    child.kill();
  }
});
