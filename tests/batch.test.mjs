import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'news2frame-batch-'));
const settingsFile = path.join(tmpDir, 'settings.json');
process.env.NEWS2FRAME_SETTINGS_FILE = settingsFile;
delete process.env.WEB_SEARCH_PROVIDER;
delete process.env.LLM_PROVIDER;
fs.writeFileSync(settingsFile, JSON.stringify({}), 'utf8');

const batch = await import('../server/batch.js');

test.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

test('computeNextRun calculates today or tomorrow from local time', () => {
  assert.equal(batch.computeNextRun({ enabled: false, time: '08:00' }), null);
  const morning = new Date(2026, 0, 5, 7, 15, 0, 0);
  const sameDay = batch.computeNextRun({ enabled: true, time: '08:30' }, morning);
  assert.equal(new Date(sameDay).getHours(), 8);
  assert.equal(new Date(sameDay).getMinutes(), 30);
  assert.equal(new Date(sameDay).getDate(), 5);

  const evening = new Date(2026, 0, 5, 9, 0, 0, 0);
  const nextDay = batch.computeNextRun({ enabled: true, time: '08:30' }, evening);
  assert.equal(new Date(nextDay).getHours(), 8);
  assert.equal(new Date(nextDay).getMinutes(), 30);
  assert.equal(new Date(nextDay).getDate(), 6);
  assert.equal(batch.computeNextRun({ enabled: true, time: 'bad' }), null);
});

test('automation status reports disabled defaults and checkSchedule skips when off', async () => {
  const status = batch.getAutomationStatus();
  assert.equal(status.enabled, false);
  assert.equal(status.time, '08:00');
  assert.equal(status.nextRun, null);
  assert.ok(Array.isArray(status.activeBatches));
  assert.equal(status.automation.enabled, false);

  const check = await batch.checkSchedule(new Date());
  assert.equal(check.ran, false);
  assert.equal(check.reason, 'disabled');
});

test('scheduler start/stop is idempotent and returns a timer', () => {
  const first = batch.startScheduler();
  assert.ok(first);
  const second = batch.startScheduler();
  assert.equal(first, second);
  batch.stopScheduler();
  assert.ok(batch.startScheduler());
  batch.stopScheduler();
});
