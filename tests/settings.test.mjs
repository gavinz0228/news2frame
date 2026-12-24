import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'news2frame-settings-'));
const settingsFile = path.join(tmpDir, 'settings.json');
process.env.NEWS2FRAME_SETTINGS_FILE = settingsFile;
const settings = await import('../server/settings.js');

test.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

test('defaults load safely and expose metadata', () => {
  const stored = settings.getStoredSettings();
  assert.equal(stored.llm.provider, '');
  assert.equal(stored.tts.provider, '');
  assert.equal(stored.brand.font, 'sans');
  assert.equal(stored.audio.bgm, 'tech-pulse');
  assert.equal(stored.automation.count, 3);
  assert.equal(stored.outputs.keep, 12);
  const meta = settings.getSettingsMetadata();
  assert.ok(meta.llmProviders.includes('ollama'));
  assert.ok(meta.ttsProviders.includes('elevenlabs'));
  assert.deepEqual(meta.durations, [30, 45, 60]);
});

test('saving keys stores them per provider without exposing them in safe settings', () => {
  settings.updateSettings({
    llm: { provider: 'openai', model: 'gpt-4o-mini', baseUrl: 'https://example.test/v1', apiKey: 'sk-test-secret', searchProvider: 'openai' },
  });
  let stored = settings.getStoredSettings();
  assert.equal(stored.llm.provider, 'openai');
  assert.equal(stored.llm.models.openai, 'gpt-4o-mini');
  assert.equal(stored.llm.baseUrls.openai, 'https://example.test/v1');
  assert.equal(stored.llm.keys.openai, 'sk-test-secret');
  const safe = settings.getSafeSettings();
  assert.equal(safe.llm.keySet, true);
  assert.equal(safe.llm.model, 'gpt-4o-mini');
  assert.ok(!JSON.stringify(safe).includes('sk-test-secret'));

  settings.updateSettings({ llm: { provider: 'anthropic', model: 'claude-test', apiKey: 'ant-secret' } });
  stored = settings.getStoredSettings();
  assert.equal(stored.llm.keys.openai, 'sk-test-secret');
  assert.equal(stored.llm.keys.anthropic, 'ant-secret');

  settings.updateSettings({ llm: { provider: 'openai', apiKey: null } });
  stored = settings.getStoredSettings();
  assert.equal(stored.llm.keys.openai, undefined);
  assert.equal(settings.getSafeSettings().llm.keySet, false);
});

test('tts provider maps, fallback fields and resets validate input', () => {
  settings.updateSettings({
    tts: {
      provider: 'elevenlabs',
      model: 'eleven_multilingual_v2',
      baseUrl: 'https://api.example.test',
      apiKey: 'el-secret',
      fallbackProvider: 'openai',
      fallbackVoice: 'alloy',
      piperBin: '/usr/bin/piper',
      piperModel: '/models/voice.onnx',
      fishModel: 's1',
    },
  });
  let stored = settings.getStoredSettings();
  assert.equal(stored.tts.provider, 'elevenlabs');
  assert.equal(stored.tts.models.elevenlabs, 'eleven_multilingual_v2');
  assert.equal(stored.tts.keys.elevenlabs, 'el-secret');
  assert.equal(stored.tts.fallbackProvider, 'openai');
  assert.equal(stored.tts.fallbackVoice, 'alloy');
  // invalid values are dropped / normalized
  settings.updateSettings({ tts: { provider: 'not-a-provider', fallbackProvider: 'bogus' } });
  stored = settings.getStoredSettings();
  assert.equal(stored.tts.provider, 'elevenlabs');
  assert.equal(stored.tts.fallbackProvider, '');
  settings.updateSettings({ tts: { apiKey: null } });
  assert.equal(settings.getStoredSettings().tts.keys.elevenlabs, undefined);
});

test('brand, audio, automation and outputs are sanitized and clamped', () => {
  settings.updateSettings({
    brand: { accentColor: '#ABCDEF', secondaryColor: 'bad', logoText: '  MyBrand ', watermark: 'Daily', font: 'serif' },
    audio: { bgm: 'calm-pad', sfx: false, bgmVolume: 0.99 },
    automation: {
      enabled: true,
      time: '25:99',
      count: 99,
      minScore: 200,
      categories: ['open', 'local', 'local', 'bogus'],
      platform: 'youtube',
      duration: 99,
      language: 'fr',
      voiceLanguage: 'zh',
      voice: 'openai::alloy',
      rate: 9,
      bilingual: true,
      bgm: 'minimal-beat',
      sfx: true,
      keywords: 'benchmark, local',
      extra: 'focus on cost',
    },
    outputs: { keep: 0 },
  });
  const stored = settings.getStoredSettings();
  assert.equal(stored.brand.accentColor, '#abcdef');
  assert.equal(stored.brand.secondaryColor, '');
  assert.equal(stored.brand.logoText, 'MyBrand');
  assert.equal(stored.brand.font, 'serif');
  assert.equal(stored.audio.bgm, 'calm-pad');
  assert.equal(stored.audio.sfx, false);
  assert.equal(stored.audio.bgmVolume, 0.5);
  assert.equal(stored.automation.time, '08:00');
  assert.equal(stored.automation.count, 10);
  assert.equal(stored.automation.minScore, 100);
  assert.deepEqual(stored.automation.categories, ['open', 'local']);
  assert.equal(stored.automation.platform, 'youtube');
  assert.equal(stored.automation.duration, 45);
  assert.equal(stored.automation.language, 'en');
  assert.equal(stored.automation.voiceLanguage, 'zh');
  assert.equal(stored.automation.rate, 1.4);
  assert.equal(stored.automation.bgm, 'minimal-beat');
  assert.equal(stored.outputs.keep, 1);
});

test('draft settings override copies without mutating saved settings', () => {
  settings.updateSettings({ llm: { provider: 'openai', model: 'gpt-a', apiKey: 'saved-key' } });
  const draft = settings.getSettingsForDraft({ llm: { provider: 'deepseek', model: 'deepseek-chat', baseUrl: 'http://x' } });
  assert.equal(draft.llm.provider, 'deepseek');
  assert.equal(draft.llm.models.deepseek, 'deepseek-chat');
  assert.equal(draft.llm.keys.openai, 'saved-key');
  assert.equal(settings.getStoredSettings().llm.provider, 'openai');
});

test('resetSettingsSection restores only the requested section', () => {
  settings.updateSettings({ audio: { bgm: 'none', sfx: false }, brand: { logoText: 'Custom' } });
  settings.resetSettingsSection('audio');
  const stored = settings.getStoredSettings();
  assert.equal(stored.audio.bgm, 'tech-pulse');
  assert.equal(stored.audio.sfx, true);
  assert.equal(stored.brand.logoText, 'Custom');
});

test('tool binaries resolve settings over env over defaults', () => {
  const saved = settings.resolveTool('ffmpegBin');
  assert.equal(saved, 'ffmpeg');
  settings.updateSettings({ tools: { ffmpegBin: '/opt/custom/ffmpeg', blBin: '' } });
  assert.equal(settings.resolveTool('ffmpegBin'), '/opt/custom/ffmpeg');
  assert.equal(settings.resolveTool('blBin'), 'bl');
  const envOnly = settings.resolveTool('hyperframesBin', { HYPERFRAMES_BIN: '/env/hf' });
  assert.equal(envOnly, '/env/hf');
  settings.updateSettings({ tools: { hyperframesBin: '/ui/hf' } });
  assert.equal(settings.resolveTool('hyperframesBin', { HYPERFRAMES_BIN: '/env/hf' }), '/ui/hf');
  assert.equal(JSON.stringify(settings.getSafeSettings().tools).includes('/ui/hf'), true);
  settings.resetSettingsSection('tools');
  assert.equal(settings.getStoredSettings().tools.ffmpegBin, '');
});

test('provider extras and Bailian key store through the UI draft', () => {
  settings.updateSettings({
    llm: {
      provider: 'openrouter',
      openRouterSiteUrl: 'https://mine.test',
      openRouterTitle: 'My App',
    },
  });
  let stored = settings.getStoredSettings();
  assert.equal(stored.llm.openRouterSiteUrl, 'https://mine.test');
  assert.equal(stored.llm.openRouterTitle, 'My App');
  assert.equal(settings.getSafeSettings().llm.openRouterTitle, 'My App');

  settings.updateSettings({ llm: { provider: 'anthropic', anthropicVersion: '2023-07-01', anthropicBeta: 'prompt-caching-2024' } });
  stored = settings.getStoredSettings();
  assert.equal(stored.llm.anthropicVersion, '2023-07-01');
  assert.equal(stored.llm.anthropicBeta, 'prompt-caching-2024');

  settings.updateSettings({ llm: { provider: 'bailian', apiKey: 'sk-dashscope-ui' } });
  stored = settings.getStoredSettings();
  assert.equal(stored.llm.keys.bailian, 'sk-dashscope-ui');

  settings.updateSettings({ llm: { provider: 'openrouter', openRouterSiteUrl: '', openRouterTitle: '' } });
  stored = settings.getStoredSettings();
  assert.equal(stored.llm.openRouterSiteUrl, '');
  assert.equal(stored.llm.openRouterTitle, '');

  const meta = settings.getSettingsMetadata();
  assert.ok(meta.tools.some((tool) => tool.id === 'ffmpegBin' && tool.env === 'FFMPEG_BIN'));
});
