import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'news2frame-render-'));
process.env.NEWS2FRAME_SETTINGS_FILE = path.join(tmpDir, 'settings.json');
fs.writeFileSync(process.env.NEWS2FRAME_SETTINGS_FILE, JSON.stringify({}), 'utf8');

const render = await import('../server/render.js');
const hf = await import('../server/hyperframes.js');
const media = await import('../server/media.js');

test.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

function rawScript() {
  return {
    title: 'Open-weight model tops benchmarks and runs locally',
    cover: 'Open-weight model tops reasoning benchmarks',
    caption: 'A new open-weight model tops reasoning benchmarks and supports local deployment. What matters more?',
    hashtags: ['#OpenModels', '#LocalAI'],
    tips: 'Post within six hours and pin a question.',
    risk: { level: 'low', flags: [], note: 'Verify before publishing.' },
    variants: {
      xiaohongshu: { title: 'XHS title', caption: 'XHS caption with question?', hashtags: ['#OpenModels'] },
      douyin: { title: 'Douyin title', caption: 'Douyin caption.', hashtags: ['#LocalAI'] },
      youtube: { title: 'YT title', caption: 'YT caption.', hashtags: ['#Shorts'] },
    },
    scenes: [
      {
        kind: 'hook',
        badge: 'Key Update',
        headline: 'An open model tops reasoning benchmarks',
        body: 'Open weights and 4-bit weights',
        highlight: 'open model',
        narration: 'A new open-weight model tops benchmarks and runs locally.',
        narrationAlt: '一个新的开放权重模型登顶基准测试，并可在本地运行。',
        instruction: 'Calm and factual',
        rate: 1.12,
        refs: [1],
      },
      {
        kind: 'compare',
        badge: 'Comparison',
        headline: 'Benchmark score versus local cost',
        body: 'The trade-off depends on workload',
        highlight: 'Benchmark score',
        narration: 'Supporters focus on scores while practitioners compare cost.',
        items: ['Higher public scores', 'Lower memory use'],
        refs: [1, 2],
      },
      {
        kind: 'timeline',
        badge: 'Timeline',
        headline: 'From release to local deployment',
        body: '',
        highlight: 'local deployment',
        narration: 'Download weights, install the runtime, load the file, and evaluate.',
        items: ['Download weights', 'Install runtime', 'Load file', 'Evaluate data'],
      },
      {
        kind: 'quote',
        badge: 'In Quote',
        headline: 'Open weights make evaluation repeatable',
        body: 'Maintainer notes',
        highlight: 'Open weights',
        narration: 'Maintainers say open weights make evaluation repeatable.',
      },
      {
        kind: 'ending',
        badge: 'Takeaway',
        headline: 'Which matters more to you?',
        body: 'Scores, cost, or control',
        highlight: 'Which matters more',
        narration: 'Which matters more to your team: scores, cost, or control?',
      },
    ],
  };
}

function basePayload(overrides = {}) {
  return {
    language: 'en',
    voiceLanguage: 'zh',
    platform: 'youtube',
    voice: 'bailian::longanlingxin_v3.1',
    rate: 1.05,
    bilingual: true,
    factChecked: true,
    audio: { bgm: 'calm-pad', sfx: false, bgmVolume: 0.3 },
    brand: {
      accentColor: '#112233',
      secondaryColor: 'not-a-color',
      logoText: '  MyBrand ',
      watermark: 'MyWatermark',
      font: 'serif',
    },
    news: {
      title: 'Open-weight model tops benchmarks and runs locally',
      sourceLabel: 'Hugging Face',
      summary: 'New open weights ship with 4-bit quantization.',
      url: 'https://example.com/news',
    },
    research: [
      { title: 'Source One', hostname: 'example.com', url: 'https://example.com/one' },
      { title: 'Source Two', hostname: 'example.org', url: 'https://example.org/two' },
      { title: 'Source Three', hostname: 'example.net', url: 'https://example.net/three' },
    ],
    script: rawScript(),
    ...overrides,
  };
}

test('sanitizeRenderPayload preserves all v3 fields and sanitizes brand/audio/script', () => {
  const payload = render.sanitizeRenderPayload(basePayload());
  assert.equal(payload.language, 'en');
  assert.equal(payload.voiceLanguage, 'zh');
  assert.equal(payload.platform, 'youtube');
  assert.equal(payload.voice, 'bailian::longanlingxin_v3.1');
  assert.equal(payload.rate, 1.05);
  assert.equal(payload.bilingual, true);
  assert.equal(payload.factChecked, true);
  assert.equal(payload.audio.bgm, 'calm-pad');
  assert.equal(payload.audio.sfx, false);
  assert.equal(payload.audio.bgmVolume, 0.3);
  assert.equal(payload.brand.accentColor, '#112233');
  assert.equal(payload.brand.secondaryColor, '');
  assert.equal(payload.brand.logoText, 'MyBrand');
  assert.equal(payload.brand.watermark, 'MyWatermark');
  assert.equal(payload.brand.font, 'serif');
  assert.equal(payload.research.length, 3);
  assert.deepEqual(payload.script.scenes.map((scene) => scene.kind), ['hook', 'compare', 'timeline', 'quote', 'ending']);
  assert.deepEqual(payload.script.scenes[1].items, ['Higher public scores', 'Lower memory use']);
  assert.deepEqual(payload.script.scenes[1].refs, [1, 2]);
  assert.equal(payload.script.scenes[0].narrationAlt, '一个新的开放权重模型登顶基准测试，并可在本地运行。');
  assert.equal(payload.script.scenes[0].instruction, 'Calm and factual');
  assert.equal(payload.script.scenes[0].rate, 1.12);
  assert.equal(payload.script.scenes[0].refs.length, 1);
  assert.equal(payload.script.variants.douyin.title, 'Douyin title');
  assert.equal(payload.script.variants.youtube.hashtags[0], '#Shorts');
  assert.equal(payload.script.risk.level, 'low');
});

test('sanitizeRenderPayload downgrades incomplete templates and computes missing risk/variants', () => {
  const script = rawScript();
  script.risk = null;
  script.variants = null;
  script.scenes[1].items = ['only one']; // compare needs 2
  script.scenes[2].items = []; // timeline needs items
  script.scenes[0].refs = [1, 99, 0, 2];
  script.scenes[3].items = ['ignored'];
  const payload = render.sanitizeRenderPayload(
    basePayload({
      script,
      research: [{ title: 'Only Source', hostname: 'a.com', url: 'https://a.com' }],
      brand: null,
      audio: { bgm: 'invalid', sfx: true, bgmVolume: 9 },
    }),
  );
  assert.ok(['point', 'data'].includes(payload.script.scenes[1].kind));
  assert.ok(['point', 'data'].includes(payload.script.scenes[2].kind));
  assert.equal(payload.script.scenes[3].kind, 'quote');
  assert.equal(payload.script.scenes[3].items, undefined);
  assert.deepEqual(payload.script.scenes[0].refs, [1]);
  assert.ok(payload.script.risk.level === 'low');
  assert.equal(payload.script.variants.xiaohongshu.title.length > 0, true);
  assert.equal(payload.audio.bgm, 'tech-pulse');
  assert.equal(payload.audio.bgmVolume, 0.45);
  assert.equal(payload.brand.font, 'sans');
  assert.equal(payload.brand.logoText, 'News2Frame');
});

test('sanitizeRenderPayload validates required news and voice fields', () => {
  assert.throws(() => render.sanitizeRenderPayload(basePayload({ news: { title: '' } })), /headline is missing/i);
  assert.throws(() => render.sanitizeRenderPayload(basePayload({ voice: 'bad voice!' })), /valid TTS voice/i);
  const chinese = render.sanitizeRenderPayload(basePayload({ voice: 'cosyvoice::中文女', platform: 'unknown' }));
  assert.equal(chinese.voice, 'cosyvoice::中文女');
  assert.equal(chinese.platform, 'xiaohongshu');
  const clone = render.sanitizeRenderPayload(basePayload({ voice: 'clone::abc123', language: 'zh' }));
  assert.equal(clone.voice, 'clone::abc123');
  assert.equal(clone.voiceLanguage, 'zh');
});

test('buildTimeline places voiceovers after lead-in and keeps the final hold', () => {
  const scenes = rawScript().scenes;
  const { timeline, total } = hf.buildTimeline(scenes, [2.2, 3.1, 2.4, 1.8, 2.7]);
  assert.equal(timeline.length, 5);
  assert.equal(timeline[0].start, 0);
  assert.equal(timeline[0].voiceStart, 0.15);
  assert.equal(timeline[0].duration, 2.85);
  assert.equal(timeline[1].start, timeline[0].duration);
  assert.ok(timeline[4].duration > timeline[4].voiceDuration + 2.4);
  assert.equal(total, timeline[4].start + timeline[4].duration);
  assert.throws(() => hf.buildTimeline(scenes.slice(0, 1), [0]), /配音时长无效/);
});

test('writeCompositionProject emits all templates, brand, media, dual karaoke captions and SFX', async () => {
  const payload = render.sanitizeRenderPayload(basePayload());
  const projectDir = path.join(tmpDir, 'project');
  const { timeline, total } = hf.buildTimeline(payload.script.scenes, [3.2, 3.4, 3.1, 2.9, 3.3]);
  const imageFile = path.join(tmpDir, 'media.jpg');
  fs.writeFileSync(imageFile, 'fake-jpg');
  media.assignSceneMedia(timeline, [
    { src: 'assets/images/media-0.jpg', srcFile: imageFile, credit: 'Example News', pageUrl: 'https://example.com/news' },
  ]);
  const introFile = path.join(tmpDir, 'intro.mp3');
  const whooshFile = path.join(tmpDir, 'whoosh.mp3');
  fs.writeFileSync(introFile, Buffer.alloc(1500, 1));
  fs.writeFileSync(whooshFile, Buffer.alloc(1500, 2));
  await hf.writeCompositionProject({
    projectDir,
    jobId: 'job-test',
    name: 'Test project',
    timeline,
    total,
    platform: 'youtube',
    language: 'en',
    brand: payload.brand,
    sfx: { introFile, whooshFile, introDuration: 0.8, whooshDuration: 0.45 },
  });

  const indexHtml = fs.readFileSync(path.join(projectDir, 'index.html'), 'utf8');
  assert.match(indexHtml, /sfx-intro/);
  assert.match(indexHtml, /sfx-1/);
  assert.match(indexHtml, /data-track-index="2"/);
  assert.match(indexHtml, /assets\/audio\/sfx-whoosh\.mp3/);
  assert.ok(fs.existsSync(path.join(projectDir, 'assets', 'audio', 'sfx-intro.mp3')));
  assert.ok(fs.existsSync(path.join(projectDir, 'assets', 'fonts', 'noto-sans-sc-chinese-simplified-900.woff2')));
  assert.ok(fs.existsSync(path.join(projectDir, 'assets', 'vendor', 'gsap.min.js')));

  const scene0 = fs.readFileSync(path.join(projectDir, 'compositions', 'scene-0.html'), 'utf8');
  assert.match(scene0, /class="scene-photo"/);
  assert.match(scene0, /src="assets\/images\/media-0\.jpg"/);
  assert.match(scene0, /class="media-credit"/);
  assert.match(scene0, /Image: Example News/);
  assert.match(scene0, /class="brand-footer"/);
  assert.match(scene0, /MyWatermark/);
  assert.match(scene0, /--accent:#112233/);
  assert.match(scene0, /--font-heading:/);
  assert.match(scene0, /data-track-kind="captions"/);
  assert.match(scene0, /class="cap-alt"/);
  assert.match(scene0, /class="cap-seg"/);
  assert.ok(!indexHtml.includes('${') && !scene0.includes('${'), 'unresolved template placeholder');

  const compare = fs.readFileSync(path.join(projectDir, 'compositions', 'scene-1.html'), 'utf8');
  assert.match(compare, /class="compare-grid"/);
  assert.match(compare, /class="compare-card/);
  assert.match(compare, /Higher public/);
  assert.match(compare, />scores</);
  const timelineScene = fs.readFileSync(path.join(projectDir, 'compositions', 'scene-2.html'), 'utf8');
  assert.match(timelineScene, /class="timeline-list"/);
  assert.match(timelineScene, /Download weights/);
  const quote = fs.readFileSync(path.join(projectDir, 'compositions', 'scene-3.html'), 'utf8');
  assert.match(quote, /class="quote-mark"/);
  assert.match(quote, /Maintainer notes/);
});

test('writeCoverProject renders a standalone branded cover project', async () => {
  const coverDir = path.join(tmpDir, 'cover-project');
  const imageFile = path.join(tmpDir, 'cover.jpg');
  fs.writeFileSync(imageFile, 'fake-image');
  await hf.writeCoverProject({
    projectDir: coverDir,
    title: 'An open model tops benchmarks',
    subtitle: 'Open-weight model tops benchmarks and runs locally',
    badge: 'Key Update',
    language: 'en',
    platform: 'xiaohongshu',
    brand: { accentColor: '#ff3b5c', secondaryColor: '#ff8a3d', logoText: 'MyBrand', watermark: 'MyWatermark', font: 'sans' },
    highlight: 'open model',
    image: { srcFile: imageFile, credit: 'Example News' },
  });
  const index = fs.readFileSync(path.join(coverDir, 'index.html'), 'utf8');
  const cover = fs.readFileSync(path.join(coverDir, 'compositions', 'cover.html'), 'utf8');
  assert.match(index, /data-duration="3.2"/);
  assert.match(index, /data-composition-src="compositions\/cover\.html"/);
  assert.match(cover, /class="cover-stack"/);
  assert.match(cover, /tops benchmarks/);
  assert.match(cover, /class="hl"/);
  assert.match(cover, /MyBrand/);
  assert.match(cover, /MyWatermark/);
  assert.match(cover, /assets\/images\/cover\.jpg/);
  assert.match(cover, /--accent:#ff3b5c/);
  assert.ok(!cover.includes('cover-root'));
  assert.ok(fs.existsSync(path.join(coverDir, 'assets', 'images', 'cover.jpg')));
  assert.ok(fs.existsSync(path.join(coverDir, 'compositions', 'cover.html')));
});

test('media helpers extract OG images safely and assign scene media', async () => {
  const html = `<html><head><meta property="og:image" content="https://img.example.com/photo.jpg"><meta property="og:site_name" content="Example News"><meta name="twitter:image" content="/relative.jpg"></head><body></body></html>`;
  const parsed = media.extractOgImages(html, 'https://example.com/article', { sourceLabel: 'Example' });
  assert.deepEqual(parsed.urls, ['https://img.example.com/photo.jpg', 'https://example.com/relative.jpg']);
  assert.equal(parsed.credit, 'Example');
  const sceneTimeline = [{ index: 0 }, { index: 1 }, { index: 2 }, { index: 3 }];
  const images = [
    { src: 'assets/images/media-0.jpg', credit: 'Main' },
    { src: 'assets/images/media-1.jpg', credit: 'Research' },
  ];
  media.assignSceneMedia(sceneTimeline, images);
  assert.equal(sceneTimeline[0].media.credit, 'Main');
  assert.equal(sceneTimeline[3].media.credit, 'Main');
  assert.equal(sceneTimeline[1].media.credit, 'Research');
  assert.equal(sceneTimeline[2].media.credit, 'Research');
});

test('translation for speech can be retained with bilingual captions off', () => {
  const payload = render.sanitizeRenderPayload(basePayload({ bilingual: false }));
  assert.equal(payload.bilingual, false);
  assert.ok(payload.script.scenes[0].narrationAlt);
  assert.throws(() => render.createJob(basePayload()), /translated voiceover/);
});
