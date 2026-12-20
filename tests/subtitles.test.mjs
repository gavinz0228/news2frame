import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { splitNarration, segmentTimings, buildSrt, writeSrt } from '../server/subtitles.js';

const CJK_RE = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/;

function parseSrt(srt) {
  const blocks = srt.trim().split(/\n{2,}/);
  return blocks.map((block) => {
    const lines = block.split('\n');
    return { index: Number(lines[0]), timeLine: lines[1], textLines: lines.slice(2) };
  });
}

function timeToMs(text) {
  const match = /^(\d{2}):(\d{2}):(\d{2}),(\d{3})$/.exec(text);
  assert.ok(match, `invalid SRT timestamp: ${text}`);
  const [, h, m, s, ms] = match;
  return Number(h) * 3600000 + Number(m) * 60000 + Number(s) * 1000 + Number(ms);
}

test('splitNarration keeps punctuation and merges short zh fragments', () => {
  const text =
    '阿里发布新一代推理芯片，单卡吞吐提升明显。新架构把显存带宽提高了近一倍，功耗却变化不大。会升级吗？';
  const segments = splitNarration(text, 'zh');
  assert.ok(segments.length >= 1 && segments.length <= 5);
  assert.equal(segments.length, 2);
  assert.equal(segments[0].text, '阿里发布新一代推理芯片，单卡吞吐提升明显。');
  assert.ok(segments[1].text.endsWith('？'));
  assert.equal(segments.map((s) => s.text).join(''), text);
  for (const segment of segments) {
    assert.ok(segment.units > 0);
    assert.ok(segment.weight > 0);
  }
  const weightSum = segments.reduce((sum, segment) => sum + segment.weight, 0);
  assert.ok(Math.abs(weightSum - 1) < 1e-3, `weights sum to ${weightSum}`);
  // The longer second segment gets more weight.
  assert.ok(segments[1].weight > segments[0].weight);
});

test('splitNarration splits very long zh text at trailing commas and stays within 5 segments', () => {
  const longZh =
    '这是一段用来测试超长字幕切分逻辑的文案内容，它包含了很多必要的说明和背景信息以及一些细节，最后还有一个收尾句子。';
  const segments = splitNarration(longZh, 'zh');
  assert.ok(segments.length >= 2 && segments.length <= 5);
  assert.equal(segments[0].text, '这是一段用来测试超长字幕切分逻辑的文案内容，');
  assert.equal(segments.map((s) => s.text).join(''), longZh);
  for (const segment of segments) {
    assert.ok(segment.units <= 40 + 1e-6, `segment too wide: ${segment.units}`);
  }

  const many = [
    '第一句测试内容在这里。',
    '第二句测试内容在这里。',
    '第三句测试内容在这里。',
    '第四句测试内容在这里。',
    '第五句测试内容在这里。',
    '第六句测试内容在这里。',
    '第七句测试内容在这里。',
  ].join('');
  const capped = splitNarration(many, 'zh');
  assert.equal(capped.length, 5);
  assert.equal(capped.map((s) => s.text).join(''), many);
  for (const segment of capped) assert.ok(segment.text.length > 0);
});

test('splitNarration handles short / empty zh input', () => {
  assert.deepEqual(splitNarration('', 'zh'), []);
  assert.deepEqual(splitNarration('   \n ', 'zh'), []);
  const single = splitNarration('你好。', 'zh');
  assert.equal(single.length, 1);
  assert.equal(single[0].text, '你好。');
  assert.equal(single[0].weight, 1);
  assert.ok(single[0].units > 0);
});

test('splitNarration splits long English sentences and merges short fragments', () => {
  const enText =
    'Artificial intelligence is reshaping chip design, and several startups are now building tools that help engineers test layouts faster. Big cloud providers are watching closely. What do you think?';
  const segments = splitNarration(enText, 'en');
  assert.ok(segments.length >= 2 && segments.length <= 5);
  assert.equal(segments.map((s) => s.text).join(' '), enText);
  for (const segment of segments) {
    assert.ok(segment.units > 0);
    assert.ok(segment.units <= 45 + 1e-6, `english segment too wide: ${segment.units}`);
    assert.match(segment.text, /[.!?,]$/);
  }
  const weightSum = segments.reduce((sum, segment) => sum + segment.weight, 0);
  assert.ok(Math.abs(weightSum - 1) < 1e-3);

  const shortMerged = splitNarration('Yes. This is a full sentence with plenty of words.', 'en');
  assert.equal(shortMerged.length, 1);
  assert.equal(shortMerged[0].text, 'Yes. This is a full sentence with plenty of words.');
});

test('segmentTimings allocates proportional, non-overlapping timings inside the voice window', () => {
  const segments = [
    { text: 'A', units: 10, weight: 0.5 },
    { text: 'B', units: 6, weight: 0.3 },
    { text: 'C', units: 4, weight: 0.2 },
  ];
  const timings = segmentTimings(segments, { voiceStart: 1.25, voiceDuration: 10 });
  assert.deepEqual(
    timings.map(({ start, duration, text }) => ({ start, duration, text })),
    [
      { start: 1.25, duration: 5, text: 'A' },
      { start: 6.25, duration: 3, text: 'B' },
      { start: 9.25, duration: 2, text: 'C' },
    ],
  );
  const end = timings[timings.length - 1].start + timings[timings.length - 1].duration;
  assert.ok(end <= 1.25 + 10 + 1e-9);
  const durationSum = timings.reduce((sum, timing) => sum + timing.duration, 0);
  assert.ok(Math.abs(durationSum - 10) < 1e-9);
  for (let i = 1; i < timings.length; i += 1) {
    const previous = timings[i - 1];
    assert.ok(timings[i].start >= previous.start + previous.duration - 1e-9);
    assert.ok(timings[i].start >= 1.25 - 1e-9);
  }
  // Only { start, duration, text } are returned.
  assert.deepEqual(Object.keys(timings[0]).sort(), ['duration', 'start', 'text']);
});

test('segmentTimings handles a single segment, awkward weights, and empty input', () => {
  assert.deepEqual(segmentTimings([], { voiceStart: 0, voiceDuration: 5 }), []);
  assert.deepEqual(segmentTimings([{ text: 'only', units: 4, weight: 1 }], { voiceStart: 1.5, voiceDuration: 4 }), [
    { start: 1.5, duration: 4, text: 'only' },
  ]);

  const awkward = [
    { text: '一', weight: 0.3333 },
    { text: '二', weight: 0.3333 },
    { text: '三', weight: 0.3334 },
  ];
  const timings = segmentTimings(awkward, { voiceStart: 0, voiceDuration: 4.1 });
  assert.equal(timings.length, 3);
  const sum = timings.reduce((acc, item) => acc + item.duration, 0);
  assert.ok(Math.abs(sum - 4.1) < 1e-6, `sum=${sum}`);
  assert.ok(timings[timings.length - 1].start + timings[timings.length - 1].duration <= 4.1 + 1e-9);
  for (let i = 1; i < timings.length; i += 1) {
    assert.ok(timings[i].start >= timings[i - 1].start + timings[i - 1].duration - 1e-9);
  }
  for (const timing of timings) {
    assert.ok(timing.start >= 0);
    assert.equal(Number(timing.start.toFixed(3)), timing.start);
    assert.equal(Number(timing.duration.toFixed(3)), timing.duration);
  }
});

test('buildSrt produces a valid, chronological, plain-text SRT', () => {
  const timeline = [
    {
      index: 1,
      start: 8.0,
      voiceStart: 8.15,
      voiceDuration: 5.0,
      scene: { narration: '第二段口播内容在这里，它会生成第二条字幕。后面还有一句补充说明。' },
    },
    {
      index: 0,
      start: 0.5,
      voiceStart: 0.65,
      voiceDuration: 5.5,
      scene: {
        narration:
          '阿里发布新一代推理芯片，单卡吞吐提升明显。新架构把显存带宽提高了近一倍，功耗却变化不大。',
      },
    },
  ];
  const srt = buildSrt(timeline);
  assert.ok(srt.endsWith('\n'));
  assert.ok(!srt.endsWith('\n\n'));
  assert.ok(!srt.includes('<'), 'subtitle text must be plain, no HTML');
  const entries = parseSrt(srt);
  assert.equal(entries.length, 4);
  entries.forEach((entry, index) => {
    assert.equal(entry.index, index + 1);
    assert.match(
      entry.timeLine,
      /^\d{2}:\d{2}:\d{2},\d{3} --> \d{2}:\d{2}:\d{2},\d{3}$/,
    );
    const [startText, endText] = entry.timeLine.split(' --> ');
    const start = timeToMs(startText);
    const end = timeToMs(endText);
    assert.ok(start >= 0);
    assert.ok(end - start >= 200 - 1e-6, `entry ${entry.index} gap=${end - start}ms`);
    if (index > 0) {
      const previousStart = timeToMs(entries[index - 1].timeLine.split(' --> ')[0]);
      assert.ok(start >= previousStart, 'entries must be chronological');
    }
    assert.equal(entry.textLines.length, 1);
    assert.ok(entry.textLines[0].length > 0);
  });
  // Out-of-order timeline items are sorted by voiceStart: scene 0 first.
  assert.ok(entries[0].textLines[0].startsWith('阿里发布'));
  assert.ok(entries[2].textLines[0].startsWith('第二段'));
  assert.equal(buildSrt([]), '');
  assert.equal(buildSrt([], {}), '');
  assert.equal(buildSrt([{ index: 0, voiceStart: 0, voiceDuration: 2, scene: { narration: '   ' } }]), '');
});

test('buildSrt bilingual mode aligns matching, joined, omitted and split alt segments', () => {
  const baseScene = {
    narration:
      '阿里发布新一代推理芯片，单卡吞吐提升明显。新架构把显存带宽提高了近一倍，功耗却变化不大。',
  };

  // Same count: one alt sentence per caption.
  const matched = buildSrt(
    [
      {
        index: 0,
        start: 0,
        voiceStart: 0.15,
        voiceDuration: 6,
        scene: {
          narration: baseScene.narration,
          narrationAlt:
            'Alibaba launched a new inference chip with a notable throughput gain. The architecture nearly doubles memory bandwidth while power stays flat.',
        },
      },
    ],
    { bilingual: true },
  );
  const matchedEntries = parseSrt(matched);
  assert.equal(matchedEntries.length, 2);
  for (const entry of matchedEntries) {
    assert.equal(entry.textLines.length, 2);
    assert.match(entry.textLines[0], CJK_RE);
    assert.doesNotMatch(entry.textLines[1], CJK_RE);
  }
  assert.match(matchedEntries[0].textLines[1], /Alibaba/);
  assert.match(matchedEntries[1].textLines[1], /architecture/);

  // Single alt segment: full alt text is used as the second line.
  const singleAltText = 'One single English summary of the whole scene.';
  const single = parseSrt(
    buildSrt(
      [
        {
          index: 0,
          start: 0,
          voiceStart: 0.15,
          voiceDuration: 6,
          scene: { narration: baseScene.narration, narrationAlt: singleAltText },
        },
      ],
      { bilingual: true },
    ),
  );
  assert.equal(single.length, 2);
  for (const entry of single) {
    assert.equal(entry.textLines.length, 2);
    assert.equal(entry.textLines[1], singleAltText);
  }

  // More alt segments than captions: extras are joined into the nearest entry.
  const moreAlt = parseSrt(
    buildSrt(
      [
        {
          index: 0,
          start: 0,
          voiceStart: 0.15,
          voiceDuration: 6,
          scene: {
            narration: baseScene.narration,
            narrationAlt:
              'First English sentence is here. Second English sentence is here. Third English sentence is here.',
          },
        },
      ],
      { bilingual: true },
    ),
  );
  assert.equal(moreAlt.length, 2);
  assert.match(moreAlt[0].textLines[1], /First/);
  assert.match(moreAlt[1].textLines[1], /Second/);
  assert.match(moreAlt[1].textLines[1], /Third/);

  // Fewer alt segments than captions: shared alt sentence is split across entries, none lost.
  const fewAlt = parseSrt(
    buildSrt(
      [
        {
          index: 0,
          start: 0,
          voiceStart: 0.15,
          voiceDuration: 9,
          scene: {
            narration:
              '第一句话写得足够长用来测试字幕分割逻辑。第二句话也写得足够长用来测试字幕分割逻辑。第三句话同样写得足够长用于测试字幕切分。',
            narrationAlt:
              'First English sentence covers the opening fact of the story. Second English sentence covers the closing takeaway in full.',
          },
        },
      ],
      { bilingual: true },
    ),
  );
  assert.equal(fewAlt.length, 3);
  for (const entry of fewAlt) {
    assert.equal(entry.textLines.length, 2);
    assert.ok(entry.textLines[1].length > 0);
  }
  assert.equal(fewAlt[2].textLines[1], 'Second English sentence covers the closing takeaway in full.');
  const altWords = fewAlt.map((entry) => entry.textLines[1]).join(' ');
  for (const word of ['First', 'English', 'sentence', 'covers', 'opening', 'fact', 'story']) {
    assert.ok(altWords.includes(word), `missing alt word ${word}`);
  }
});

test('writeSrt writes the SRT file and creates parent directories', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'n2f-subtitles-'));
  try {
    const timeline = [
      {
        index: 0,
        start: 0,
        voiceStart: 0.15,
        voiceDuration: 3,
        scene: { narration: '简短的一条口播内容，用来测试写出字幕文件。' },
      },
    ];
    const file = path.join(dir, 'nested', 'captions', 'video.srt');
    const returned = await writeSrt(timeline, file);
    assert.equal(path.resolve(returned), path.resolve(file));
    const written = await fs.readFile(file, 'utf8');
    assert.equal(written, buildSrt(timeline));
    assert.ok(written.startsWith('1\n'));
    assert.ok(written.endsWith('\n'));
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
