import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
const VENDOR_DIR = path.join(SERVER_DIR, 'vendor');

export const WIDTH = 1080;
export const HEIGHT = 1920;
export const FPS = 30;

const PALETTES = {
  xiaohongshu: {
    label: '小红书',
    bg1: '#12060b',
    bg2: '#280d17',
    text: '#fff6f8',
    muted: '#e6c9d2',
    accents: ['#ff3b5c', '#ff8a3d', '#ff6b81', '#ffb347'],
    card: 'rgba(255, 246, 248, 0.07)',
    cardBorder: 'rgba(255, 246, 248, 0.16)',
    captionBg: 'rgba(16, 6, 11, 0.74)',
    chipText: '#1a0710',
  },
  youtube: {
    label: 'YouTube Shorts',
    bg1: '#08080a',
    bg2: '#1f080a',
    text: '#ffffff',
    muted: '#d9c9ca',
    accents: ['#ff2b3a', '#ff6a1a', '#ffc400', '#ff4d6d'],
    card: 'rgba(255, 255, 255, 0.06)',
    cardBorder: 'rgba(255, 255, 255, 0.16)',
    captionBg: 'rgba(8, 8, 8, 0.78)',
    chipText: '#140608',
  },
  douyin: {
    label: '抖音',
    bg1: '#04070e',
    bg2: '#081326',
    text: '#f2fbff',
    muted: '#b9d0de',
    accents: ['#25f4ee', '#fe2c55', '#ffd400', '#7cf5ff'],
    card: 'rgba(242, 251, 255, 0.06)',
    cardBorder: 'rgba(37, 244, 238, 0.22)',
    captionBg: 'rgba(3, 8, 16, 0.76)',
    chipText: '#041016',
  },
};

const CJK_RE = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/;

function round2(value) {
  return Math.round(value * 100) / 100;
}

function fmt(value) {
  return round2(value).toFixed(2);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
  });
}

function lightenHex(hex, amount) {
  const clean = String(hex).replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = Number.parseInt(full, 16);
  const mix = (channel) => Math.round(channel + (255 - channel) * amount);
  const r = mix((num >> 16) & 255);
  const g = mix((num >> 8) & 255);
  const b = mix(num & 255);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function hexToRgba(hex, alpha) {
  const clean = String(hex).replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = Number.parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function charWidth(ch) {
  if (CJK_RE.test(ch)) return 1;
  if (ch === ' ') return 0.32;
  if (/[A-Z]/.test(ch)) return 0.64;
  if (/[a-z0-9]/.test(ch)) return 0.56;
  if (/[·.,:;!?'"()[\]\-—…]/.test(ch)) return 0.42;
  return 0.55;
}

function visualUnits(text) {
  let total = 0;
  for (const ch of String(text || '')) total += charWidth(ch);
  return total;
}

function isWordBasedText(text) {
  const source = String(text || '');
  const letters = (source.match(/[A-Za-z]/g) || []).length;
  const cjk = (source.match(/[\u2e80-\u9fff]/g) || []).length;
  return /\s/.test(source) && letters > cjk * 2;
}

function wrapUnitsGreedyChars(text, maxUnits) {
  const results = [];
  const paragraphs = String(text || '').replace(/\r/g, '').split(/\n+/);
  for (const paragraph of paragraphs) {
    const source = paragraph.trim();
    if (!source) continue;
    let line = '';
    let units = 0;
    const flush = () => {
      if (line.trim()) results.push(line.trim());
      line = '';
      units = 0;
    };
    for (const ch of source) {
      const width = charWidth(ch);
      const closing = /^[，。！？：；、）》」』】,.!?:;)]$/.test(ch);
      if (units + width > maxUnits && line && !closing) {
        const match = line.match(/^(.*[，。！？：；、,.!?:;])\s*(\S.*)$/);
        if (match && match[1].length >= Math.floor(line.length * 0.55)) {
          results.push(match[1].trim());
          line = match[2] + ch;
          units = visualUnits(line);
          continue;
        }
        flush();
      }
      line += ch;
      units += width;
    }
    flush();
  }
  return results.length ? results : [''];
}

function wrapUnitsGreedyWords(text, maxUnits) {
  const results = [];
  const paragraphs = String(text || '').replace(/\r/g, '').split(/\n+/);
  for (const paragraph of paragraphs) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    let line = '';
    let units = 0;
    const pushLine = () => {
      if (line) results.push(line);
      line = '';
      units = 0;
    };
    for (const word of words) {
      const wordUnits = visualUnits(word);
      if (wordUnits > maxUnits) {
        pushLine();
        const pieces = wrapUnitsGreedyChars(word, maxUnits);
        for (let i = 0; i < pieces.length - 1; i += 1) results.push(pieces[i]);
        line = pieces[pieces.length - 1] || '';
        units = visualUnits(line);
        continue;
      }
      const gap = line ? charWidth(' ') : 0;
      if (line && units + gap + wordUnits > maxUnits) {
        pushLine();
        line = word;
        units = wordUnits;
      } else {
        line = line ? `${line} ${word}` : word;
        units += gap + wordUnits;
      }
    }
    pushLine();
  }
  return results.length ? results : [''];
}

function wrapUnits(text, maxUnits, balance = false) {
  const greedy = isWordBasedText(text) ? wrapUnitsGreedyWords : wrapUnitsGreedyChars;
  const first = greedy(text, maxUnits);
  if (!balance || first.length <= 1) return first;
  if (String(text || '').includes('\n')) return first;
  const totalUnits = visualUnits(String(text || '').trim());
  const target = Math.max(maxUnits * 0.5, totalUnits / first.length + 0.05);
  const second = greedy(text, Math.min(maxUnits, target));
  return second.length === first.length ? second : first;
}

function titleLayout(text, { baseMaxUnits, baseMaxLines, compactMaxUnits, compactMaxLines, xsMaxUnits }) {
  const baseLines = wrapUnits(text, baseMaxUnits, false).length;
  if (baseLines <= baseMaxLines) return { variant: '', maxUnits: baseMaxUnits };
  const compactLines = wrapUnits(text, compactMaxUnits, false).length;
  if (compactLines <= compactMaxLines) return { variant: ' is-compact', maxUnits: compactMaxUnits };
  return { variant: ' is-compact is-xs', maxUnits: xsMaxUnits };
}

function renderRichText(text, maxUnits, highlight = '', highlightClass = 'hl') {
  const highlightEsc = highlight ? escapeHtml(highlight) : '';
  const lines = wrapUnits(text, maxUnits, true);
  return lines
    .map((line) => {
      let html = escapeHtml(line);
      if (highlightEsc) {
        const index = html.indexOf(highlightEsc);
        if (index !== -1) {
          html =
            html.slice(0, index) +
            `<em class="${highlightClass}">${highlightEsc}</em>` +
            html.slice(index + highlightEsc.length);
        }
      }
      return html;
    })
    .join('<br />');
}

function renderPlainLines(text, maxUnits) {
  return wrapUnits(text, maxUnits, true).map(escapeHtml).join('<br />');
}

function fontFaceCss() {
  const latinRange =
    'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
  return [400, 700, 900]
    .map(
      (weight) => `    @font-face {
      font-family: "Noto Sans SC";
      font-weight: ${weight};
      src: url("assets/fonts/noto-sans-sc-latin-${weight}.woff2") format("woff2");
      unicode-range: ${latinRange};
    }
    @font-face {
      font-family: "Noto Sans SC";
      font-weight: ${weight};
      src: url("assets/fonts/noto-sans-sc-chinese-simplified-${weight}.woff2") format("woff2");
    }`,
    )
    .join('\n');
}

const SCENE_CSS = `${fontFaceCss()}
    * { margin: 0; padding: 0; box-sizing: border-box; }
    #root {
      position: absolute;
      inset: 0;
      overflow: hidden;
      background: var(--bg1);
      color: var(--text);
      font-family: "Noto Sans SC", sans-serif;
    }
    .bg-base {
      position: absolute;
      inset: 0;
      background: radial-gradient(120% 85% at 18% 0%, var(--bg2) 0%, var(--bg1) 64%);
    }
    .glow-a {
      position: absolute;
      left: -280px;
      top: -320px;
      width: 1200px;
      height: 1200px;
      border-radius: 50%;
      background: radial-gradient(circle, var(--glow1) 0%, rgba(0, 0, 0, 0) 66%);
    }
    .glow-b {
      position: absolute;
      left: 280px;
      top: 920px;
      width: 1000px;
      height: 1000px;
      border-radius: 50%;
      background: radial-gradient(circle, var(--glow2) 0%, rgba(0, 0, 0, 0) 68%);
    }
    .bg-grid {
      position: absolute;
      left: -90px;
      top: -90px;
      width: 1260px;
      height: 2100px;
      background-image: linear-gradient(var(--grid-line) 1px, transparent 1px),
        linear-gradient(90deg, var(--grid-line) 1px, transparent 1px);
      background-size: 90px 90px;
    }
    .accent-bar {
      position: absolute;
      left: 130px;
      top: 310px;
      width: 64px;
      height: 8px;
      border-radius: 4px;
      background: var(--accent);
    }
    .clip { position: absolute; }
    .anim { position: relative; }
    .badge-wrap { left: 130px; top: 334px; width: 650px; }
    .badge-row { display: flex; align-items: center; justify-content: space-between; width: 650px; }
    .badge-pill {
      display: inline-block;
      padding: 10px 24px;
      border-radius: 999px;
      font-size: 30px;
      font-weight: 700;
      letter-spacing: 1px;
      color: var(--accent-text);
      background: var(--accent-soft);
      border: 2px solid var(--accent-line);
      line-height: 1.25;
      white-space: nowrap;
    }
    .badge-count {
      font-size: 28px;
      font-weight: 700;
      letter-spacing: 2px;
      color: var(--muted);
      opacity: 0.82;
      font-variant-numeric: tabular-nums;
    }
    .headline { font-weight: 900; color: var(--text); letter-spacing: -0.5px; }
    .hl { font-style: normal; color: var(--accent); }
    .hook-title { left: 130px; top: 434px; width: 650px; }
    .hook-title h1 { font-size: 82px; line-height: 1.12; }
    .hook-title.is-compact h1 { font-size: 64px; line-height: 1.14; }
    .hook-title.is-xs h1 { font-size: 52px; line-height: 1.16; }
    .hook-body { left: 130px; top: 736px; width: 650px; }
    .hook-body p { font-size: 40px; line-height: 1.5; font-weight: 500; color: var(--muted); }
    .hook-body.is-long p { font-size: 34px; line-height: 1.48; }
    .hook-body.is-xlong p { font-size: 28px; line-height: 1.45; }
    .point-title { left: 130px; top: 440px; width: 650px; }
    .point-title h1 { font-size: 70px; line-height: 1.17; }
    .point-title.is-data h1 { font-size: 64px; line-height: 1.17; }
    .point-title.is-compact h1 { font-size: 56px; line-height: 1.16; }
    .point-title.is-xs h1 { font-size: 48px; line-height: 1.16; }
    .focus-row { display: flex; align-items: center; gap: 14px; margin-bottom: 14px; }
    .focus-dot { width: 14px; height: 14px; border-radius: 50%; background: var(--accent); flex: 0 0 auto; }
    .focus-word { font-size: 34px; font-weight: 900; color: var(--accent); letter-spacing: 1px; line-height: 1.25; }
    .body-card-wrap { left: 130px; top: 752px; width: 650px; }
    .body-card {
      background: var(--card);
      border: 2px solid var(--card-border);
      border-left: 8px solid var(--accent);
      border-radius: 24px;
      padding: 18px 24px;
    }
    .body-card p { font-size: 40px; line-height: 1.48; font-weight: 500; color: var(--muted); }
    .body-card-wrap.is-long .body-card p { font-size: 33px; line-height: 1.42; }
    .body-card-wrap.is-xlong .body-card p { font-size: 28px; line-height: 1.42; }
    .ending-title { left: 130px; top: 446px; width: 650px; }
    .ending-title h1 { font-size: 76px; line-height: 1.15; }
    .ending-title.is-compact h1 { font-size: 62px; line-height: 1.14; }
    .ending-title.is-xs h1 { font-size: 52px; line-height: 1.15; }
    .ending-body { left: 130px; top: 730px; width: 650px; }
    .ending-body p { font-size: 38px; line-height: 1.5; font-weight: 500; color: var(--muted); }
    .ending-body.is-long p { font-size: 32px; line-height: 1.45; }
    .ending-body.is-xlong p { font-size: 27px; line-height: 1.42; }
    .follow-wrap { left: 130px; top: 872px; width: 650px; }
    .follow-row { display: flex; align-items: center; gap: 14px; }
    .follow-pill {
      display: inline-block;
      padding: 11px 22px;
      border-radius: 999px;
      background: var(--accent);
      color: var(--chip-text);
      font-size: 30px;
      font-weight: 900;
      letter-spacing: 1px;
      white-space: nowrap;
      line-height: 1.25;
    }
    .follow-note { font-size: 28px; font-weight: 700; color: var(--muted); letter-spacing: 1px; white-space: nowrap; }
    .caption-wrap { left: 130px; top: 944px; width: 650px; }
    .caption {
      font-weight: 700;
      color: var(--text);
      background: var(--caption-bg);
      border: 2px solid rgba(255, 255, 255, 0.16);
      border-radius: 22px;
      padding: 18px 24px;
    }
    .c-34 { font-size: 34px; line-height: 1.38; }
    .c-31 { font-size: 31px; line-height: 1.38; }
    .c-28 { font-size: 28px; line-height: 1.38; }
    .c-25 { font-size: 25px; line-height: 1.38; }
    .progress-track {
      position: absolute;
      left: 130px;
      top: 1206px;
      width: 650px;
      height: 8px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.14);
      overflow: hidden;
    }
    .progress-fill { width: 100%; height: 100%; border-radius: 4px; background: var(--accent); }`;

function pickCaptionClass(narration) {
  const units = visualUnits(narration);
  if (units <= 34) return { cls: 'c-34', maxUnits: 17 };
  if (units <= 52) return { cls: 'c-31', maxUnits: 18.8 };
  if (units <= 76) return { cls: 'c-28', maxUnits: 20.8 };
  return { cls: 'c-25', maxUnits: 23.2 };
}

function buildSceneHtml(item, palette, total, sceneCount, language = 'zh', platform = 'xiaohongshu') {
  const { scene, index, start, duration } = item;
  const p = `s${index}`;
  const accent = palette.accents[index % palette.accents.length];
  const secondary = palette.accents[(index + 1) % palette.accents.length];

  const cssVars = [
    `--bg1:${palette.bg1}`,
    `--bg2:${palette.bg2}`,
    `--text:${palette.text}`,
    `--muted:${palette.muted}`,
    `--accent:${accent}`,
    `--accent-text:${lightenHex(accent, 0.34)}`,
    `--accent-soft:${hexToRgba(accent, 0.16)}`,
    `--accent-line:${hexToRgba(accent, 0.62)}`,
    `--secondary:${secondary}`,
    `--card:${palette.card}`,
    `--card-border:${palette.cardBorder}`,
    `--grid-line:${hexToRgba(accent, 0.075)}`,
    `--glow1:${hexToRgba(accent, 0.42)}`,
    `--glow2:${hexToRgba(secondary, 0.3)}`,
    `--caption-bg:${palette.captionBg}`,
    `--chip-text:${palette.chipText}`,
  ].join(';');

  const kind = scene.kind;
  const headline = scene.headline || '今日热点';
  const body = scene.body || '';
  const narration = scene.narration || headline;
  const highlight = scene.highlight || '';
  const badge = scene.badge || '今日热点';
  const counter = `${String(index + 1).padStart(2, '0')} / ${String(sceneCount).padStart(2, '0')}`;

  const dAll = fmt(duration);
  const bodyStart = 0.2;
  const bodyDur = fmt(Math.max(0.2, duration - bodyStart));
  const followStart = 0.3;
  const followDur = fmt(Math.max(0.2, duration - followStart));

  const markup = [];
  const tweens = [];

  // Header: badge + counter
  markup.push(`      <div id="${p}-badge" class="clip badge-wrap" data-start="0" data-duration="${dAll}">
        <div class="anim" id="${p}-badge-anim">
          <div class="badge-row">
            <span class="badge-pill">${escapeHtml(badge)}</span>
            <span class="badge-count">${counter}</span>
          </div>
        </div>
      </div>`);
  tweens.push(
    `    tl.fromTo("#${p}-badge-anim", { y: -16 }, { y: 0, duration: 0.34, ease: "power3.out" }, 0);`,
  );

  // Main content by scene kind
  let bodySel = null;
  let followSel = null;

  if (kind === 'hook') {
    const layout = titleLayout(headline, {
      baseMaxUnits: 7.2,
      baseMaxLines: 3,
      compactMaxUnits: 9.3,
      compactMaxLines: 4,
      xsMaxUnits: 12.2,
    });
    const titleHtml = renderRichText(headline, layout.maxUnits, highlight);
    markup.push(`      <div id="${p}-title" class="clip hook-title${layout.variant}" data-start="0" data-duration="${dAll}">
        <div class="anim" id="${p}-title-anim">
          <h1 class="headline">${titleHtml}</h1>
        </div>
      </div>`);
    tweens.push(
      `    tl.fromTo("#${p}-title-anim", { y: 28 }, { y: 0, duration: 0.42, ease: "power4.out" }, 0);`,
    );

    if (body) {
      const units = visualUnits(body);
      const bodyClass = units <= 30 ? '' : units <= 52 ? ' is-long' : ' is-xlong';
      const maxUnits = units <= 30 ? 15.8 : units <= 52 ? 18.8 : 22.5;
      bodySel = `${p}-body-anim`;
      markup.push(`      <div id="${p}-body" class="clip hook-body${bodyClass}" data-start="${bodyStart}" data-duration="${bodyDur}">
        <div class="anim" id="${bodySel}">
          <p>${renderPlainLines(body, maxUnits)}</p>
        </div>
      </div>`);
      tweens.push(
        `    tl.fromTo("#${bodySel}", { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, ${bodyStart});`,
      );
    }
  } else if (kind === 'ending') {
    const layout = titleLayout(headline, {
      baseMaxUnits: 7.9,
      baseMaxLines: 3,
      compactMaxUnits: 9.5,
      compactMaxLines: 3,
      xsMaxUnits: 12.1,
    });
    const titleHtml = renderRichText(headline, layout.maxUnits, highlight);
    markup.push(`      <div id="${p}-title" class="clip ending-title${layout.variant}" data-start="0" data-duration="${dAll}">
        <div class="anim" id="${p}-title-anim">
          <h1 class="headline">${titleHtml}</h1>
        </div>
      </div>`);
    tweens.push(
      `    tl.fromTo("#${p}-title-anim", { y: 28 }, { y: 0, duration: 0.42, ease: "power4.out" }, 0);`,
    );

    if (body) {
      const units = visualUnits(body);
      const bodyClass = units <= 33 ? '' : units <= 52 ? ' is-long' : ' is-xlong';
      const maxUnits = units <= 33 ? 16.6 : units <= 52 ? 19.8 : 23.5;
      bodySel = `${p}-body-anim`;
      markup.push(`      <div id="${p}-body" class="clip ending-body${bodyClass}" data-start="${bodyStart}" data-duration="${bodyDur}">
        <div class="anim" id="${bodySel}">
          <p>${renderPlainLines(body, maxUnits)}</p>
        </div>
      </div>`);
      tweens.push(
        `    tl.fromTo("#${bodySel}", { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, ${bodyStart});`,
      );
    }

    const isYoutube = platform === 'youtube';
    const followPill =
      language === 'en'
        ? isYoutube ? 'Subscribe now' : 'Follow for more'
        : isYoutube ? '订阅 · 每天看科技' : '点个关注 · 明天见';
    const followNote =
      language === 'en'
        ? isYoutube ? 'Like & Comment' : 'Like · Save · Share'
        : isYoutube ? '点赞 · 分享 · 评论' : '点赞 · 收藏 · 转发';
    followSel = `${p}-follow-anim`;
    markup.push(`      <div id="${p}-follow" class="clip follow-wrap" data-start="${followStart}" data-duration="${followDur}">
        <div class="anim" id="${followSel}">
          <div class="follow-row">
            <span class="follow-pill">${followPill}</span>
            <span class="follow-note">${followNote}</span>
          </div>
        </div>
      </div>`);
    tweens.push(
      `    tl.fromTo("#${followSel}", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.38, ease: "power3.out" }, ${followStart});`,
    );
  } else {
    // point / data
    const isData = kind === 'data';
    const layout = titleLayout(headline, {
      baseMaxUnits: isData ? 9.2 : 8.5,
      baseMaxLines: 3,
      compactMaxUnits: 10.6,
      compactMaxLines: isData ? 3 : 4,
      xsMaxUnits: 13,
    });
    const titleHtml = renderRichText(headline, layout.maxUnits, highlight);
    const focusWord = highlight || '';
    const focusHtml =
      isData && focusWord
        ? `          <div class="focus-row"><span class="focus-dot"></span><span class="focus-word">${escapeHtml(focusWord)}</span></div>\n`
        : '';
    const classes = ['point-title', isData ? 'is-data' : '', ...layout.variant.trim().split(/\s+/).filter(Boolean)]
      .filter(Boolean)
      .join(' ');
    markup.push(`      <div id="${p}-title" class="clip ${classes}" data-start="0" data-duration="${dAll}">
        <div class="anim" id="${p}-title-anim">
${focusHtml}          <h1 class="headline">${titleHtml}</h1>
        </div>
      </div>`);
    tweens.push(
      `    tl.fromTo("#${p}-title-anim", { y: 28 }, { y: 0, duration: 0.42, ease: "power4.out" }, 0);`,
    );

    if (body) {
      const bodyUnits = visualUnits(body);
      const bodyClass = bodyUnits <= 29 ? '' : bodyUnits <= 52 ? ' is-long' : ' is-xlong';
      const maxUnits = bodyUnits <= 29 ? 14.4 : bodyUnits <= 52 ? 17.3 : 20.5;
      bodySel = `${p}-body-anim`;
      markup.push(`      <div id="${p}-body" class="clip body-card-wrap${bodyClass}" data-start="${bodyStart}" data-duration="${bodyDur}">
        <div class="anim" id="${bodySel}">
          <div class="body-card">
            <p>${renderPlainLines(body, maxUnits)}</p>
          </div>
        </div>
      </div>`);
      tweens.push(
        `    tl.fromTo("#${bodySel}", { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, ${bodyStart});`,
      );
    }
  }

  // Caption (narration subtitle)
  const caption = pickCaptionClass(narration);
  markup.push(`      <div id="${p}-caption" class="clip caption-wrap" data-start="0" data-duration="${dAll}">
        <div class="anim" id="${p}-caption-anim">
          <p class="caption ${caption.cls}">${renderPlainLines(narration, caption.maxUnits)}</p>
        </div>
      </div>`);
  tweens.push(
    `    tl.fromTo("#${p}-caption-anim", { y: 14 }, { y: 0, duration: 0.34, ease: "power3.out" }, 0);`,
  );

  // Gentle breathing pulses keep narration scenes alive while leaving a clean closing hold.
  const pulseA = Number(Math.min(2.2, Math.max(1.0, duration * 0.3)).toFixed(2));
  tweens.push(
    `    tl.fromTo("#${p}-caption-anim", { scale: 1 }, { scale: 1.014, duration: 0.36, ease: "sine.inOut", yoyo: true, repeat: 1 }, ${pulseA});`,
  );
  let pulseB = Math.max(pulseA + 0.9, duration - 3.3);
  if (pulseB - (pulseA + 0.72) > 2.85) {
    const pulseM = Number((pulseA + 0.72 + 2.4).toFixed(2));
    tweens.push(
      `    tl.fromTo("#${p}-caption-anim", { scale: 1 }, { scale: 1.012, duration: 0.36, ease: "sine.inOut", yoyo: true, repeat: 1 }, ${pulseM});`,
    );
    pulseB = Math.max(pulseM + 0.9, duration - 3.3);
  }
  pulseB = Number(pulseB.toFixed(2));
  if (pulseB > pulseA + 0.3 && pulseB + 0.64 <= duration - 0.25) {
    tweens.push(
      `    tl.fromTo("#${p}-title-anim", { scale: 1 }, { scale: 1.012, duration: 0.32, ease: "sine.inOut", yoyo: true, repeat: 1 }, ${pulseB});`,
    );
  }

  const ratioStart = Number((start / total).toFixed(5));
  const ratioEnd = Number(((start + duration) / total).toFixed(5));
  const progressSel = `${p}-progress`;

  const animationScript = [
    `    const tl = gsap.timeline({ paused: true });`,
    `    tl.fromTo("#${p}-glow-a", { x: -40, y: -30, scale: 1 }, { x: 60, y: 50, scale: 1.12, duration: ${dAll}, ease: "none" }, 0);`,
    `    tl.fromTo("#${p}-glow-b", { x: 24, y: 20 }, { x: -44, y: -34, duration: ${dAll}, ease: "none" }, 0);`,
    `    tl.fromTo("#${p}-grid", { y: -18 }, { y: 18, duration: ${dAll}, ease: "none" }, 0);`,
    `    tl.fromTo("#${p}-bar", { scaleX: 0, transformOrigin: "left center" }, { scaleX: 1, duration: 0.3, ease: "power3.out" }, 0);`,
    ...tweens,
    `    tl.fromTo("#${progressSel}", { scaleX: ${ratioStart}, transformOrigin: "left center" }, { scaleX: ${ratioEnd}, duration: ${dAll}, ease: "none" }, 0);`,
    `    window.__timelines["scene-${index}"] = tl;`,
  ].join('\n');

  return `<template>
  <style>
    ${SCENE_CSS}
    #root { ${cssVars}; }
  </style>
  <div id="root" data-composition-id="scene-${index}" data-width="${WIDTH}" data-height="${HEIGHT}">
    <div class="bg-base" data-layout-ignore></div>
    <div class="glow-a" id="${p}-glow-a" data-layout-ignore></div>
    <div class="glow-b" id="${p}-glow-b" data-layout-ignore></div>
    <div class="bg-grid" id="${p}-grid" data-layout-ignore></div>
    <div class="accent-bar" id="${p}-bar" data-layout-ignore></div>
${markup.join('\n')}
    <div class="progress-track" data-layout-ignore>
      <div class="progress-fill" id="${progressSel}"></div>
    </div>
  </div>
  <script>
${animationScript}
  </script>
</template>
`;
}

function buildIndexHtml(timeline, total) {
  const hosts = timeline
    .map(
      (item) => `      <div
        id="scene-${item.index}"
        data-composition-id="scene-${item.index}"
        data-composition-src="compositions/scene-${item.index}.html"
        data-start="${fmt(item.start)}"
        data-duration="${fmt(item.duration)}"
        data-track-index="0"
        data-track-kind="graphics"
        data-width="${WIDTH}"
        data-height="${HEIGHT}"
      ></div>`,
    )
    .join('\n');

  const audios = timeline
    .map(
      (item) => `      <audio
        id="voice-${item.index}"
        class="clip"
        data-start="${fmt(item.voiceStart)}"
        data-duration="${fmt(item.voiceDuration)}"
        data-track-index="1"
        data-volume="1"
        preload="auto"
        src="assets/audio/scene-${item.index}.mp3"
      ></audio>`,
    )
    .join('\n');

  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${WIDTH}, height=${HEIGHT}" />
    <script src="assets/vendor/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body {
        margin: 0;
        width: ${WIDTH}px;
        height: ${HEIGHT}px;
        overflow: hidden;
        background: #05070d;
      }
      #root {
        width: 100%;
        height: 100%;
        position: relative;
        background: #05070d;
      }
    </style>
  </head>
  <body>
    <div
      id="root"
      data-composition-id="main"
      data-start="0"
      data-duration="${fmt(total)}"
      data-width="${WIDTH}"
      data-height="${HEIGHT}"
    >
${hosts}
${audios}
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      tl.seek(0);
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;
}

export function buildTimeline(scenes, voiceDurations, options = {}) {
  const leadIn = options.leadIn ?? 0.15;
  const tail = options.tail ?? 0.5;
  const endingTail = options.endingTail ?? 2.4;
  let cursor = 0;
  const timeline = scenes.map((scene, index) => {
    const voiceDuration = round2(voiceDurations[index]);
    if (!Number.isFinite(voiceDuration) || voiceDuration <= 0) {
      throw new Error(`场景 ${index + 1} 配音时长无效`);
    }
    const isLast = index === scenes.length - 1;
    const duration = round2(leadIn + voiceDuration + (isLast ? endingTail : tail));
    const start = round2(cursor);
    cursor = round2(cursor + duration);
    return {
      index,
      scene,
      start,
      duration,
      voiceStart: round2(start + leadIn),
      voiceDuration,
    };
  });
  return { total: cursor, timeline };
}

export async function writeCompositionProject({ projectDir, jobId, name, timeline, total, platform = 'xiaohongshu', language = 'zh' }) {
  const palette = PALETTES[platform] || PALETTES.xiaohongshu;
  const compDir = path.join(projectDir, 'compositions');
  const assetsDir = path.join(projectDir, 'assets');
  await fs.mkdir(compDir, { recursive: true });
  await fs.mkdir(assetsDir, { recursive: true });

  await fs.cp(path.join(VENDOR_DIR, 'fonts'), path.join(assetsDir, 'fonts'), { recursive: true });
  await fs.mkdir(path.join(assetsDir, 'vendor'), { recursive: true });
  await fs.copyFile(path.join(VENDOR_DIR, 'gsap.min.js'), path.join(assetsDir, 'vendor', 'gsap.min.js'));

  const writes = [];
  writes.push(
    fs.writeFile(path.join(projectDir, 'index.html'), buildIndexHtml(timeline, total), 'utf8'),
  );
  for (const item of timeline) {
    writes.push(
      fs.writeFile(
        path.join(compDir, `scene-${item.index}.html`),
        buildSceneHtml(item, palette, total, timeline.length, language, platform),
        'utf8',
      ),
    );
  }

  writes.push(
    fs.writeFile(
      path.join(projectDir, 'package.json'),
      JSON.stringify(
        {
          name: `news2frame-${jobId || 'project'}`,
          private: true,
          type: 'module',
          scripts: {
            dev: 'npx --yes hyperframes@0.9.86 preview',
            check: 'npx --yes hyperframes@0.9.86 check',
            render: 'npx --yes hyperframes@0.9.86 render',
            publish: 'npx --yes hyperframes@0.9.86 publish',
          },
        },
        null,
        2,
      ),
      'utf8',
    ),
  );
  writes.push(
    fs.writeFile(
      path.join(projectDir, 'hyperframes.json'),
      JSON.stringify(
        {
          $schema: 'https://hyperframes.heygen.com/schema/hyperframes.json',
          registry: 'https://raw.githubusercontent.com/heygen-com/hyperframes/main/registry',
          paths: { blocks: 'compositions', components: 'compositions/components', assets: 'assets' },
          media: { autoProxy: true },
        },
        null,
        2,
      ),
      'utf8',
    ),
  );
  writes.push(
    fs.writeFile(
      path.join(projectDir, 'meta.json'),
      JSON.stringify(
        {
          id: `news2frame-${jobId || 'project'}`,
          name: name || 'News2Frame 竖屏讲解视频',
          createdAt: new Date().toISOString(),
        },
        null,
        2,
      ),
      'utf8',
    ),
  );

  await Promise.all(writes);
  return { palette, projectDir };
}
