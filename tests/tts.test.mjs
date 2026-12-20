import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'news2frame-tts-'));
const settingsFile = path.join(tmpDir, 'settings.json');
process.env.NEWS2FRAME_SETTINGS_FILE = settingsFile;
process.env.NEWS2FRAME_CUSTOM_VOICES_FILE = path.join(tmpDir, 'custom-voices.json');
process.env.NEWS2FRAME_PREVIEW_DIR = path.join(tmpDir, 'previews');

const requests = [];
const fakeMp3 = Buffer.alloc(2400, 7);

function wavBuffer(durationSec = 0.6, sampleRate = 44100) {
  const samples = Math.round(durationSec * sampleRate);
  const buf = Buffer.alloc(44 + samples * 2);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + samples * 2, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i += 1) {
    const v = Math.round(Math.sin((i / sampleRate) * Math.PI * 2 * 440) * 12000);
    buf.writeInt16LE(v, 44 + i * 2);
  }
  return buf;
}

const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks);
  const contentType = req.headers['content-type'] || '';
  let body = null;
  if (contentType.includes('json') && raw.length) {
    try {
      body = JSON.parse(raw.toString('utf8'));
    } catch {
      body = null;
    }
  }
  const url = new URL(req.url, 'http://127.0.0.1');
  requests.push({ method: req.method, path: url.pathname, query: Object.fromEntries(url.searchParams), headers: req.headers, body, rawBytes: raw.length });
  const sendJson = (data) => {
    const out = JSON.stringify(data);
    res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(out) });
    res.end(out);
  };
  const sendAudio = () => {
    res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Content-Length': fakeMp3.length });
    res.end(fakeMp3);
  };

  if (url.pathname.endsWith('/audio/speech')) {
    sendAudio();
    return;
  }
  if (url.pathname === '/el/v1/voices' && req.method === 'GET') {
    sendJson({ voices: [{ voice_id: 'v1', name: 'Voice One', labels: { gender: 'female', accent: 'american', description: 'calm' } }] });
    return;
  }
  if (url.pathname === '/el/v1/voices/add') {
    sendJson({ voice_id: 'cloned-voice-1' });
    return;
  }
  if (url.pathname.startsWith('/el/v1/text-to-speech/')) {
    sendAudio();
    return;
  }
  if (url.pathname === '/fish/v1/tts') {
    sendAudio();
    return;
  }
  if (url.pathname === '/fish/model') {
    if (req.method === 'GET') {
      sendJson({ items: [{ _id: 'fish-v1', title: 'Fish Voice', languages: ['zh', 'en'], description: 'Fish model' }] });
    } else {
      sendJson({ _id: 'fish-cloned-1' });
    }
    return;
  }
  if (url.pathname === '/cosy/v1/audio/voices') {
    sendJson({ voices: [{ id: '中文女', lang: '中文' }] });
    return;
  }
  if (url.pathname === '/local/v1/audio/voices') {
    sendJson({ voices: ['af_heart'] });
    return;
  }
  if (url.pathname === '/fish/v1/voices') {
    sendJson({ voices: [] });
    return;
  }
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'not found' }));
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

fs.writeFileSync(
  settingsFile,
  JSON.stringify({
    llm: { provider: '', searchProvider: 'auto' },
    tts: {
      provider: 'openai',
      models: { openai: 'bad-model', local: 'mock-local-tts', elevenlabs: 'el-model' },
      baseUrls: { openai: 'http://127.0.0.1:1/v1', local: `${base}/local/v1`, elevenlabs: `${base}/el`, fishaudio: `${base}/fish` },
      keys: { openai: 'openai-key', local: 'local-key', elevenlabs: 'el-key', fishaudio: 'fish-key' },
      fallbackProvider: 'local',
      fallbackVoice: '',
    },
    brand: { logoText: 'News2Frame', watermark: 'News2Frame', font: 'sans', accentColor: '', secondaryColor: '' },
    audio: { bgm: 'tech-pulse', sfx: true, bgmVolume: 0.18 },
    automation: {},
    outputs: { keep: 12 },
  }),
  'utf8',
);

const tts = await import('../server/tts.js');

test.after(() => {
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

function cfgFor(provider, extra = {}) {
  return { provider, model: '', baseUrl: '', apiKey: '', ...extra };
}

test('catalog and provider normalization cover all TTS backends', () => {
  const ids = tts.getTtsCatalog().map((item) => item.id);
  for (const id of ['bailian', 'openai', 'elevenlabs', 'edge', 'fishaudio', 'piper', 'cosyvoice', 'local']) {
    assert.ok(ids.includes(id), `missing ${id}`);
  }
  assert.equal(tts.normalizeTtsProviderName('edge-tts'), 'edge');
  assert.equal(tts.normalizeTtsProviderName('fish'), 'fishaudio');
  assert.equal(tts.normalizeTtsProviderName('openai-compatible'), 'local');
  assert.throws(() => tts.normalizeTtsProviderName('bogus'), /Unsupported TTS provider/);
  const info = tts.getTtsInfo();
  assert.equal(info.provider, 'openai');
  assert.equal(info.fallbackProvider, 'local');
});

test('static voices are namespaced and provider-specific', async () => {
  const openai = await tts.listVoices({ provider: 'openai', force: true });
  assert.equal(openai.provider, 'openai');
  assert.ok(openai.voices.length >= 6);
  assert.ok(openai.voices.every((voice) => voice.id.startsWith('openai::')));
  assert.ok(openai.voices.some((voice) => voice.id === 'openai::alloy'));
  const edge = await tts.listVoices({ provider: 'edge', force: true });
  assert.ok(edge.voices.some((voice) => voice.id === 'edge::zh-CN-XiaoxiaoNeural' && voice.chinese));
  assert.ok(edge.voices.some((voice) => voice.id === 'edge::en-US-AriaNeural' && voice.english));
  const eleven = await tts.listVoices({ provider: 'elevenlabs', force: true });
  assert.ok(eleven.voices.some((voice) => voice.id === 'elevenlabs::v1'));
  const fish = await tts.listVoices({ provider: 'fishaudio', force: true });
  assert.ok(fish.voices.some((voice) => voice.id === 'fishaudio::fish-v1'));
});

test('OpenAI-compatible, local, ElevenLabs, Fish Audio and CosyVoice synth via HTTP', async () => {
  const dir = path.join(tmpDir, 'synth');
  fs.mkdirSync(dir, { recursive: true });
  requests.length = 0;
  const openaiOut = path.join(dir, 'openai.mp3');
  await tts.synthesizeTtsWithConfig(
    cfgFor('openai', { model: 'gpt-4o-mini-tts', baseUrl: `${base}/openai/v1`, apiKey: 'okey' }),
    { text: 'Hello there', voiceId: 'alloy', rate: 1.1, out: openaiOut, instruction: 'Calm tone', language: 'en' },
  );
  assert.ok(fs.statSync(openaiOut).size > 1000);
  const oaReq = requests.find((r) => r.path === '/openai/v1/audio/speech');
  assert.equal(oaReq.headers.authorization, 'Bearer okey');
  assert.equal(oaReq.body.model, 'gpt-4o-mini-tts');
  assert.equal(oaReq.body.voice, 'alloy');
  assert.equal(oaReq.body.input, 'Hello there');
  assert.equal(oaReq.body.speed, 1.1);
  assert.equal(oaReq.body.instructions, 'Calm tone');

  const localOut = path.join(dir, 'local.mp3');
  await tts.synthesizeTtsWithConfig(
    cfgFor('local', { model: 'mock-local-tts', baseUrl: `${base}/local/v1`, apiKey: 'lkey' }),
    { text: 'Local line', voiceId: 'default', rate: 1, out: localOut, language: 'en' },
  );
  assert.ok(fs.statSync(localOut).size > 1000);

  requests.length = 0;
  const elOut = path.join(dir, 'eleven.mp3');
  await tts.synthesizeTtsWithConfig(
    cfgFor('elevenlabs', { model: 'el-model', baseUrl: `${base}/el`, apiKey: 'elkey' }),
    { text: 'Eleven line', voiceId: 'v1', rate: 1, out: elOut, language: 'en' },
  );
  assert.ok(fs.statSync(elOut).size > 1000);
  const elReq = requests.find((r) => r.path === '/el/v1/text-to-speech/v1');
  assert.equal(elReq.headers['xi-api-key'], 'elkey');
  assert.equal(elReq.body.model_id, 'el-model');
  assert.equal(elReq.query.output_format, 'mp3_44100_128');

  requests.length = 0;
  const fishOut = path.join(dir, 'fish.mp3');
  await tts.synthesizeTtsWithConfig(
    cfgFor('fishaudio', { model: 's1', baseUrl: `${base}/fish`, apiKey: 'fkey' }),
    { text: 'Fish line', voiceId: 'fish-v1', rate: 1.1, out: fishOut, language: 'en' },
  );
  assert.ok(fs.statSync(fishOut).size > 1000);
  const fishReq = requests.find((r) => r.path === '/fish/v1/tts');
  assert.equal(fishReq.body.reference_id, 'fish-v1');
  assert.equal(fishReq.body.format, 'mp3');

  const cosyOut = path.join(dir, 'cosy.mp3');
  await tts.synthesizeTtsWithConfig(
    cfgFor('cosyvoice', { model: 'cosyvoice', baseUrl: `${base}/cosy/v1` }),
    { text: '中文台词', voiceId: '中文女', rate: 1, out: cosyOut, language: 'zh' },
  );
  assert.ok(fs.statSync(cosyOut).size > 1000);
});

test('Piper and Edge CLI adapters synthesize with local fake binaries', async () => {
  const dir = path.join(tmpDir, 'cli');
  fs.mkdirSync(dir, { recursive: true });
  const wavFile = path.join(dir, 'tone.wav');
  fs.writeFileSync(wavFile, wavBuffer(0.7));
  const modelFile = path.join(dir, 'voice.onnx');
  fs.writeFileSync(modelFile, 'fake-model');

  const piperScript = path.join(dir, 'fake-piper.sh');
  fs.writeFileSync(
    piperScript,
    `#!/bin/sh\nout=""\nprev=""\nfor a in "$@"; do\n  if [ "$prev" = "--output_file" ]; then out="$a"; fi\n  prev="$a"\ndone\ncp "${wavFile}" "$out"\n`,
    'utf8',
  );
  fs.chmodSync(piperScript, 0o755);
  requests.length = 0;
  const piperOut = path.join(dir, 'piper.mp3');
  await tts.synthesizeTtsWithConfig(
    cfgFor('piper', { model: modelFile, piperBin: piperScript }),
    { text: 'Piper text', voiceId: 'voice', rate: 1, out: piperOut, language: 'en' },
  );
  assert.ok(fs.statSync(piperOut).size > 1000);

  const edgeScript = path.join(dir, 'fake-edge.sh');
  fs.writeFileSync(
    edgeScript,
    `#!/bin/sh\nout=""\nprev=""\nfor a in "$@"; do\n  if [ "$prev" = "--write-media" ]; then out="$a"; fi\n  prev="$a"\ndone\ncp "${wavFile}" "$out"\n`,
    'utf8',
  );
  fs.chmodSync(edgeScript, 0o755);
  const previousEdgeBin = process.env.EDGE_TTS_BIN;
  process.env.EDGE_TTS_BIN = edgeScript;
  try {
    const edgeOut = path.join(dir, 'edge.mp3');
    await tts.synthesizeTtsWithConfig(cfgFor('edge'), {
      text: 'Edge text',
      voiceId: 'zh-CN-XiaoxiaoNeural',
      rate: 1,
      out: edgeOut,
      language: 'zh',
    });
    assert.ok(fs.statSync(edgeOut).size > 1000);
  } finally {
    if (previousEdgeBin === undefined) delete process.env.EDGE_TTS_BIN;
    else process.env.EDGE_TTS_BIN = previousEdgeBin;
  }
});

test('primary provider failure falls back to the configured fallback provider', async () => {
  requests.length = 0;
  const out = path.join(tmpDir, 'fallback.mp3');
  const result = await tts.synthesizeSpeechDetailed({
    text: 'Fallback test line.',
    voice: 'openai::alloy',
    rate: 1,
    out,
    language: 'en',
  });
  assert.equal(result.fallbackUsed, true);
  assert.equal(result.provider, 'local');
  assert.equal(result.primaryProvider, 'openai');
  assert.ok(fs.statSync(out).size > 1000);
  assert.ok(requests.some((r) => r.path === '/local/v1/audio/speech'));
  assert.equal(result.attempts[0].ok, false);
  assert.equal(result.attempts[1].ok, true);
});

test('voice clone stores a local clone record and merges it into the catalog', async () => {
  const wav = wavBuffer(0.5);
  const dataUrl = `data:audio/wav;base64,${wav.toString('base64')}`;
  const voice = await tts.cloneVoice({
    name: 'My Reference Voice',
    audio: dataUrl,
    filename: 'reference.wav',
    mime: 'audio/wav',
    description: 'Test clone',
    language: 'en',
    provider: 'elevenlabs',
  });
  assert.ok(voice.id.startsWith('clone::'));
  assert.equal(voice.provider, 'elevenlabs');
  assert.equal(voice.cloned, true);
  assert.equal(voice.name, 'My Reference Voice');
  const saved = JSON.parse(fs.readFileSync(process.env.NEWS2FRAME_CUSTOM_VOICES_FILE, 'utf8'));
  assert.equal(saved[0].provider, 'elevenlabs');
  assert.equal(saved[0].providerVoiceId, 'cloned-voice-1');
  const catalog = await tts.listVoices({ provider: 'elevenlabs', force: true });
  assert.ok(catalog.voices.some((entry) => entry.id === voice.id && entry.cloned));
  assert.ok(requests.some((r) => r.path === '/el/v1/voices/add'));
});

test('voice preview uses the fallback chain and caches the preview file', async () => {
  const file = await tts.getVoicePreview({ voice: 'openai::alloy', rate: 1, language: 'en' });
  assert.ok(fs.existsSync(file));
  assert.ok(fs.statSync(file).size > 1000);
  const again = await tts.getVoicePreview({ voice: 'openai::alloy', rate: 1, language: 'en' });
  assert.equal(again, file);
});

test('invalid voice input is rejected by the sanitizer', async () => {
  await assert.rejects(
    () => tts.synthesizeTtsWithConfig({ provider: 'openai', model: 'm', baseUrl: `${base}/openai/v1`, apiKey: 'k' }, { text: '', voiceId: 'alloy', out: path.join(tmpDir, 'x.mp3') }),
    /text is empty|too small|voice/i,
  );
  assert.throws(() => tts.decodeReferenceAudio('', '', ''), /missing/);
});
