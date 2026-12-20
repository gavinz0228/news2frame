import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitNarration, segmentTimings } from './subtitles.js';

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

function cleanHex(value) {
  const raw = String(value || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(raw) ? raw.toLowerCase() : '';
}

export function resolveBrand(brand = {}) {
  const logoText = String(brand.logoText ?? 'News2Frame').trim().slice(0, 40) || 'News2Frame';
  const watermark = String(brand.watermark ?? '').trim().slice(0, 60);
  return {
    accentColor: cleanHex(brand.accentColor),
    secondaryColor: cleanHex(brand.secondaryColor),
    logoText,
    watermark,
    font: brand.font === 'serif' ? 'serif' : 'sans',
  };
}

export function resolvePalette(platform, brand = {}) {
  const base = PALETTES[platform] || PALETTES.xiaohongshu;
  const cleanBrand = resolveBrand(brand);
  const palette = JSON.parse(JSON.stringify(base));
  if (cleanBrand.accentColor) {
    palette.accents[0] = cleanBrand.accentColor;
    palette.accents[2] = lightenHex(cleanBrand.accentColor, 0.18);
  }
  if (cleanBrand.secondaryColor) {
    palette.accents[1] = cleanBrand.secondaryColor;
    palette.accents[3] = lightenHex(cleanBrand.secondaryColor, 0.18);
  }
  return { palette, brand: cleanBrand };
}

function headingFontFamily(font) {
  return font === 'serif'
    ? '"Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", "STSong", "Noto Serif SC", Georgia, serif'
    : '"Noto Sans SC", sans-serif';
}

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

function mixedTokens(source) {
  const tokens = [];
  const re = /[A-Za-z0-9]+(?:[.'’][A-Za-z0-9]+)*|[-_/]|\s+|[\s\S]/gu;
  for (const match of source.matchAll(re)) tokens.push(match[0]);
  return tokens;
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
    for (const token of mixedTokens(source)) {
      if (/^\s+$/.test(token)) {
        if (!line) continue;
        if (units + 0.32 > maxUnits) {
          flush();
          continue;
        }
        line += ' ';
        units += charWidth(' ');
        continue;
      }
      const width = visualUnits(token);
      const closing = /^[，。！？：；、）》」』】,.!?:;)]$/.test(token);
      const isLatinWord = token.length > 1 && /^[A-Za-z0-9]/.test(token);
      if (units + width > maxUnits && line && !closing) {
        if (!isLatinWord) {
          const match = line.match(/^(.*[，。！？：；、,.!?:;])\s*(\S.*)$/);
          if (match && match[1].length >= Math.floor(line.length * 0.55)) {
            results.push(match[1].trim());
            line = match[2] + token;
            units = visualUnits(line);
            continue;
          }
        }
        flush();
      }
      if (!line && width > maxUnits) {
        let piece = '';
        let pieceUnits = 0;
        for (const ch of Array.from(token)) {
          const chWidth = charWidth(ch);
          if (piece && pieceUnits + chWidth > maxUnits) {
            results.push(piece);
            piece = '';
            pieceUnits = 0;
          }
          piece += ch;
          pieceUnits += chWidth;
        }
        line = piece;
        units = pieceUnits;
        continue;
      }
      line += token;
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

function pickTitleLayout(text, cfg) {
  const measure = (units) => wrapUnits(text, units, false);
  const build = (variant, block) => {
    const lines = measure(block.units);
    return {
      variant,
      maxUnits: block.units,
      font: block.font,
      lh: block.lh,
      lines: lines.length,
      height: Math.ceil(lines.length * block.font * block.lh),
    };
  };
  const base = build('', cfg.base);
  if (base.lines <= cfg.base.maxLines) return base;
  const compact = build(' is-compact', cfg.compact);
  if (compact.lines <= cfg.compact.maxLines) return compact;
  return build(' is-compact is-xs', cfg.xs);
}

function textBlockHeight(text, maxUnits, font, lh) {
  return Math.ceil(wrapUnits(text, maxUnits, false).length * font * lh);
}

function centerTop(centerY, height) {
  return Math.round(centerY - height / 2);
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
      left: 76px;
      top: 178px;
      width: 84px;
      height: 10px;
      border-radius: 5px;
      background: var(--accent);
    }
    .clip { position: absolute; }
    .anim { position: relative; }
    .badge-wrap { left: 76px; top: 206px; width: 856px; }
    .badge-row { display: flex; align-items: center; justify-content: space-between; width: 856px; }
    .badge-pill {
      display: inline-block;
      padding: 12px 28px;
      border-radius: 999px;
      font-size: 34px;
      font-weight: 700;
      letter-spacing: 1px;
      color: var(--accent-text);
      background: var(--accent-soft);
      border: 2px solid var(--accent-line);
      line-height: 1.25;
      white-space: nowrap;
    }
    .badge-count {
      font-size: 30px;
      font-weight: 700;
      letter-spacing: 2px;
      color: var(--muted);
      opacity: 0.82;
      font-variant-numeric: tabular-nums;
    }
    .headline { font-weight: 900; color: var(--text); letter-spacing: -0.5px; }
    .hl { font-style: normal; color: var(--accent); }
    .hook-title { left: 76px; width: 856px; }
    .hook-title h1 { font-size: 104px; line-height: 1.1; }
    .hook-title.is-compact h1 { font-size: 88px; line-height: 1.12; }
    .hook-title.is-xs h1 { font-size: 72px; line-height: 1.14; }
    .hook-body { left: 76px; width: 856px; }
    .hook-body p { font-size: 46px; line-height: 1.45; font-weight: 500; color: var(--muted); }
    .hook-body.is-long p { font-size: 38px; line-height: 1.42; }
    .hook-body.is-xlong p { font-size: 32px; line-height: 1.4; }
    .point-title { left: 76px; width: 856px; }
    .point-title h1 { font-size: 88px; line-height: 1.14; }
    .point-title.is-data h1 { font-size: 82px; line-height: 1.14; }
    .point-title.is-compact h1 { font-size: 74px; line-height: 1.15; }
    .point-title.is-xs h1 { font-size: 60px; line-height: 1.15; }
    .focus-row { display: flex; align-items: center; gap: 18px; margin-bottom: 20px; }
    .focus-dot { width: 18px; height: 18px; border-radius: 50%; background: var(--accent); flex: 0 0 auto; }
    .focus-word { font-size: 38px; font-weight: 900; color: var(--accent); letter-spacing: 1px; line-height: 1.2; }
    .body-card-wrap { left: 76px; width: 856px; }
    .body-card {
      background: var(--card);
      border: 3px solid var(--card-border);
      border-left: 10px solid var(--accent);
      border-radius: 28px;
      padding: 26px 30px;
    }
    .body-card p { font-size: 46px; line-height: 1.4; font-weight: 500; color: var(--muted); }
    .body-card-wrap.is-long .body-card p { font-size: 38px; line-height: 1.38; }
    .body-card-wrap.is-xlong .body-card p { font-size: 32px; line-height: 1.38; }
    .ending-title { left: 76px; width: 856px; }
    .ending-title h1 { font-size: 96px; line-height: 1.13; }
    .ending-title.is-compact h1 { font-size: 80px; line-height: 1.14; }
    .ending-title.is-xs h1 { font-size: 64px; line-height: 1.15; }
    .ending-body { left: 76px; width: 856px; }
    .ending-body p { font-size: 44px; line-height: 1.45; font-weight: 500; color: var(--muted); }
    .ending-body.is-long p { font-size: 36px; line-height: 1.42; }
    .ending-body.is-xlong p { font-size: 31px; line-height: 1.4; }
    .follow-wrap { left: 76px; width: 856px; }
    .follow-row { display: flex; align-items: center; gap: 16px; }
    .follow-pill {
      display: inline-block;
      padding: 12px 28px;
      border-radius: 999px;
      background: var(--accent);
      color: var(--chip-text);
      font-size: 34px;
      font-weight: 900;
      letter-spacing: 1px;
      white-space: nowrap;
      line-height: 1.25;
    }
    .follow-note { font-size: 30px; font-weight: 700; color: var(--muted); letter-spacing: 0.5px; white-space: nowrap; }
    .caption-wrap { left: 76px; bottom: 444px; width: 856px; }
    .caption {
      font-weight: 700;
      color: var(--text);
      background: var(--caption-bg);
      border: 2px solid rgba(255, 255, 255, 0.16);
      border-radius: 24px;
      padding: 22px 30px;
    }
    .c-42 { font-size: 42px; line-height: 1.36; }
    .c-38 { font-size: 38px; line-height: 1.36; }
    .c-34 { font-size: 34px; line-height: 1.36; }
    .c-30 { font-size: 30px; line-height: 1.36; }
    .progress-track {
      position: absolute;
      left: 76px;
      top: 1524px;
      width: 856px;
      height: 10px;
      border-radius: 5px;
      background: rgba(255, 255, 255, 0.14);
      overflow: hidden;
    }
    .progress-fill { width: 100%; height: 100%; border-radius: 5px; background: var(--accent); }
    .headline, .follow-pill { font-family: var(--font-heading, "Noto Sans SC"); }
    .scene-photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .photo-shade {
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(4, 5, 10, 0.84) 0%, rgba(4, 5, 10, 0.64) 30%, rgba(4, 5, 10, 0.78) 70%, rgba(4, 5, 10, 0.95) 100%);
    }
    .media-credit {
      position: absolute;
      left: 76px;
      top: 1482px;
      width: 620px;
      font-size: 28px;
      line-height: 1.2;
      font-weight: 600;
      color: var(--muted);
      opacity: 0.78;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .brand-footer {
      position: absolute;
      left: 76px;
      top: 1548px;
      width: 856px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
      font-size: 28px;
      line-height: 1.2;
      font-weight: 700;
      color: var(--muted);
    }
    .brand-mark { display: inline-flex; align-items: center; gap: 12px; opacity: 0.78; white-space: nowrap; }
    .brand-dot { width: 12px; height: 12px; border-radius: 50%; background: var(--accent); display: inline-block; }
    .brand-watermark {
      opacity: 0.56;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 380px;
      text-align: right;
    }
    .caption { font-weight: 700; color: var(--text); overflow-wrap: break-word; }
    .cap-seg { display: inline; }
    .caption.karaoke .cap-seg { opacity: 0.46; }
    .cap-alt {
      display: block;
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid rgba(255, 255, 255, 0.16);
      opacity: 0.82;
      font-weight: 600;
    }
    .c-40 { font-size: 40px; line-height: 1.32; }
    .c-36 { font-size: 36px; line-height: 1.33; }
    .c-32 { font-size: 32px; line-height: 1.34; }
    .c-28 { font-size: 28px; line-height: 1.35; }
    .point-title.is-data .focus-word {
      padding: 8px 22px;
      border-radius: 18px;
      background: var(--accent-soft);
      border: 2px solid var(--accent-line);
      font-size: 42px;
    }
    .compare-title { left: 76px; width: 856px; }
    .compare-title h1 { font-size: 78px; line-height: 1.14; }
    .compare-title.is-compact h1 { font-size: 68px; line-height: 1.15; }
    .compare-title.is-xs h1 { font-size: 56px; line-height: 1.16; }
    .compare-grid-wrap { left: 76px; width: 856px; }
    .compare-grid { display: flex; align-items: stretch; gap: 24px; width: 856px; }
    .compare-card {
      flex: 1 1 0;
      min-width: 0;
      background: var(--card);
      border: 3px solid var(--card-border);
      border-top: 10px solid var(--accent);
      border-radius: 28px;
      padding: 24px 24px 26px;
    }
    .compare-card:nth-child(2) { border-top-color: var(--secondary); }
    .compare-tag {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 46px;
      height: 46px;
      border-radius: 50%;
      background: var(--accent);
      color: var(--chip-text);
      font-size: 28px;
      font-weight: 900;
      line-height: 1;
      margin-bottom: 14px;
    }
    .compare-card:nth-child(2) .compare-tag { background: var(--secondary); }
    .compare-card p { font-size: 40px; line-height: 1.34; font-weight: 700; color: var(--text); }
    .compare-card.is-long p { font-size: 35px; line-height: 1.34; font-weight: 650; }
    .compare-card.is-xlong p { font-size: 30px; line-height: 1.34; font-weight: 600; }
    .compare-note { left: 76px; width: 856px; }
    .compare-note p { font-size: 36px; line-height: 1.4; font-weight: 500; color: var(--muted); }
    .timeline-title { left: 76px; width: 856px; }
    .timeline-title h1 { font-size: 78px; line-height: 1.14; }
    .timeline-title.is-compact h1 { font-size: 68px; line-height: 1.15; }
    .timeline-title.is-xs h1 { font-size: 56px; line-height: 1.16; }
    .timeline-list-wrap { left: 76px; width: 856px; }
    .timeline-list { display: flex; flex-direction: column; gap: 26px; width: 856px; }
    .timeline-item { display: flex; align-items: flex-start; gap: 22px; }
    .timeline-num {
      flex: 0 0 62px;
      width: 62px;
      height: 62px;
      border-radius: 50%;
      background: var(--accent);
      color: var(--chip-text);
      font-size: 34px;
      font-weight: 900;
      display: flex;
      align-items: center;
      justify-content: center;
      line-height: 1;
    }
    .timeline-item:nth-child(even) .timeline-num { background: var(--secondary); }
    .timeline-text { flex: 1 1 auto; min-width: 0; padding-top: 4px; }
    .timeline-text p { font-size: 40px; line-height: 1.35; font-weight: 650; color: var(--text); }
    .timeline-text.is-long p { font-size: 34px; line-height: 1.35; font-weight: 600; }
    .quote-wrap { left: 76px; width: 856px; }
    .quote-mark {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 150px;
      line-height: 0.9;
      color: var(--accent);
      font-weight: 900;
      height: 120px;
    }
    .quote-text h1 { font-size: 82px; line-height: 1.18; font-weight: 900; }
    .quote-text.is-compact h1 { font-size: 70px; line-height: 1.19; }
    .quote-text.is-xs h1 { font-size: 58px; line-height: 1.2; }
    .quote-body { margin-top: 34px; }
    .quote-body p { font-size: 40px; line-height: 1.4; font-weight: 600; color: var(--muted); }
    .quote-body.is-long p { font-size: 34px; line-height: 1.4; }`;


function pickCaptionClass(narration, narrationAlt = '') {
  const units = visualUnits(narration) + (narrationAlt ? visualUnits(narrationAlt) * 0.92 : 0);
  if (units <= 32) return { cls: 'c-40' };
  if (units <= 50) return { cls: 'c-36' };
  if (units <= 74) return { cls: 'c-32' };
  return { cls: 'c-28' };
}

function buildSceneHtml(item, palette, total, sceneCount, language = 'zh', platform = 'xiaohongshu', brand = resolveBrand({})) {
  const { scene, index, start, duration } = item;
  const p = `s${index}`;
  const media = item.media || scene.media || null;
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
    `--font-heading:${headingFontFamily(brand.font)}`,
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
            <span class="badge-pill" data-layout-allow-safe-zone>${escapeHtml(badge)}</span>
            <span class="badge-count" data-layout-allow-safe-zone>${counter}</span>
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
    const layout = pickTitleLayout(headline, {
      base: { units: 7.8, font: 104, lh: 1.1, maxLines: 2 },
      compact: { units: 9.3, font: 88, lh: 1.12, maxLines: 3 },
      xs: { units: 11.3, font: 72, lh: 1.14 },
    });
    const titleTop = centerTop(620, layout.height);
    const titleHtml = renderRichText(headline, layout.maxUnits, highlight);
    markup.push(`      <div id="${p}-title" class="clip hook-title${layout.variant}" style="top:${titleTop}px" data-start="0" data-duration="${dAll}">
        <div class="anim" id="${p}-title-anim">
          <h1 class="headline" data-layout-allow-safe-zone>${titleHtml}</h1>
        </div>
      </div>`);
    tweens.push(
      `    tl.fromTo("#${p}-title-anim", { y: 28 }, { y: 0, duration: 0.42, ease: "power4.out" }, 0);`,
    );

    if (body) {
      const units = visualUnits(body);
      const bodyClass = units <= 30 ? '' : units <= 52 ? ' is-long' : ' is-xlong';
      const font = units <= 30 ? 46 : units <= 52 ? 38 : 32;
      const lh = units <= 30 ? 1.45 : units <= 52 ? 1.42 : 1.4;
      const maxUnits = units <= 30 ? 17.8 : units <= 52 ? 21.6 : 25.4;
      const height = textBlockHeight(body, maxUnits, font, lh);
      const bodyTop = Math.max(titleTop + layout.height + 56, centerTop(1025, height));
      bodySel = `${p}-body-anim`;
      markup.push(`      <div id="${p}-body" class="clip hook-body${bodyClass}" style="top:${bodyTop}px" data-start="${bodyStart}" data-duration="${bodyDur}">
        <div class="anim" id="${bodySel}">
          <p data-layout-allow-safe-zone>${renderPlainLines(body, maxUnits)}</p>
        </div>
      </div>`);
      tweens.push(
        `    tl.fromTo("#${bodySel}", { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, ${bodyStart});`,
      );
    }
  } else if (kind === 'ending') {
    const layout = pickTitleLayout(headline, {
      base: { units: 8.4, font: 96, lh: 1.13, maxLines: 2 },
      compact: { units: 10.2, font: 80, lh: 1.14, maxLines: 3 },
      xs: { units: 12.6, font: 64, lh: 1.15 },
    });
    const titleTop = centerTop(540, layout.height);
    const titleHtml = renderRichText(headline, layout.maxUnits, highlight);
    markup.push(`      <div id="${p}-title" class="clip ending-title${layout.variant}" style="top:${titleTop}px" data-start="0" data-duration="${dAll}">
        <div class="anim" id="${p}-title-anim">
          <h1 class="headline" data-layout-allow-safe-zone>${titleHtml}</h1>
        </div>
      </div>`);
    tweens.push(
      `    tl.fromTo("#${p}-title-anim", { y: 28 }, { y: 0, duration: 0.42, ease: "power4.out" }, 0);`,
    );

    if (body) {
      const units = visualUnits(body);
      const bodyClass = units <= 34 ? '' : units <= 52 ? ' is-long' : ' is-xlong';
      const font = units <= 34 ? 44 : units <= 52 ? 36 : 31;
      const lh = units <= 34 ? 1.45 : units <= 52 ? 1.42 : 1.4;
      const maxUnits = units <= 34 ? 18.8 : units <= 52 ? 22.8 : 26.0;
      const height = textBlockHeight(body, maxUnits, font, lh);
      const bodyTop = Math.max(titleTop + layout.height + 56, centerTop(865, height));
      bodySel = `${p}-body-anim`;
      markup.push(`      <div id="${p}-body" class="clip ending-body${bodyClass}" style="top:${bodyTop}px" data-start="${bodyStart}" data-duration="${bodyDur}">
        <div class="anim" id="${bodySel}">
          <p data-layout-allow-safe-zone>${renderPlainLines(body, maxUnits)}</p>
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
    const followTop = centerTop(1040, 68);
    followSel = `${p}-follow-anim`;
    markup.push(`      <div id="${p}-follow" class="clip follow-wrap" style="top:${followTop}px" data-start="${followStart}" data-duration="${followDur}">
        <div class="anim" id="${followSel}">
          <div class="follow-row">
            <span class="follow-pill" data-layout-allow-safe-zone>${followPill}</span>
            <span class="follow-note" data-layout-allow-safe-zone>${followNote}</span>
          </div>
        </div>
      </div>`);
    tweens.push(
      `    tl.fromTo("#${followSel}", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.38, ease: "power3.out" }, ${followStart});`,
    );
  } else if (kind === 'compare' && Array.isArray(scene.items) && scene.items.length >= 2) {
    const items = scene.items.slice(0, 2);
    const layout = pickTitleLayout(headline, {
      base: { units: 9.4, font: 78, lh: 1.14, maxLines: 2 },
      compact: { units: 11.0, font: 68, lh: 1.15, maxLines: 3 },
      xs: { units: 13.2, font: 56, lh: 1.16 },
    });
    const cards = items.map((item) => {
      const units = visualUnits(item);
      const cls = units <= 22 ? '' : units <= 40 ? ' is-long' : ' is-xlong';
      const font = units <= 22 ? 40 : units <= 40 ? 35 : 30;
      const maxUnits = units <= 22 ? 9.0 : units <= 40 ? 10.3 : 12.0;
      const lines = wrapUnits(item, maxUnits, false).length;
      const height = Math.ceil(lines * font * 1.34);
      return { cls, maxUnits, lines, height };
    });
    const cardTextHeight = Math.max(...cards.map((card) => card.height));
    const gridHeight = 60 + cardTextHeight + 53;
    let noteHeight = 0;
    let noteMaxUnits = 20.5;
    if (body) {
      const units = visualUnits(body);
      const font = units <= 52 ? 36 : 32;
      noteMaxUnits = units <= 52 ? 20.5 : 22.0;
      noteHeight = Math.ceil(wrapUnits(body, noteMaxUnits, false).length * font * 1.4);
    }
    const stackHeight = layout.height + 42 + gridHeight + (body ? 28 + noteHeight : 0);
    const stackTop = Math.max(306, Math.round(740 - stackHeight / 2));
    const titleTop = stackTop;
    const gridTop = titleTop + layout.height + 42;
    const noteTop = gridTop + gridHeight + 28;
    const titleHtml = renderRichText(headline, layout.maxUnits, highlight);
    markup.push(`      <div id="${p}-title" class="clip compare-title${layout.variant}" style="top:${titleTop}px" data-start="0" data-duration="${dAll}">
        <div class="anim" id="${p}-title-anim">
          <h1 class="headline" data-layout-allow-safe-zone>${titleHtml}</h1>
        </div>
      </div>`);
    tweens.push(
      `    tl.fromTo("#${p}-title-anim", { y: 28 }, { y: 0, duration: 0.42, ease: "power4.out" }, 0);`,
    );
    const cardHtml = cards
      .map(
        (card, cardIndex) => `<div class="compare-card${card.cls}">
            <span class="compare-tag" data-layout-allow-safe-zone>${cardIndex === 0 ? 'A' : 'B'}</span>
            <p data-layout-allow-safe-zone>${renderPlainLines(items[cardIndex], card.maxUnits)}</p>
          </div>`,
      )
      .join('\n          ');
    bodySel = `${p}-cards-anim`;
    markup.push(`      <div id="${p}-cards" class="clip compare-grid-wrap" style="top:${gridTop}px" data-start="${bodyStart}" data-duration="${bodyDur}">
        <div class="anim" id="${bodySel}">
          <div class="compare-grid">
          ${cardHtml}
          </div>
        </div>
      </div>`);
    tweens.push(
      `    tl.fromTo("#${bodySel}", { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, ${bodyStart});`,
    );
    if (body) {
      const noteSel = `${p}-note-anim`;
      markup.push(`      <div id="${p}-note" class="clip compare-note" style="top:${noteTop}px" data-start="${bodyStart}" data-duration="${bodyDur}">
        <div class="anim" id="${noteSel}">
          <p data-layout-allow-safe-zone>${renderPlainLines(body, noteMaxUnits)}</p>
        </div>
      </div>`);
      tweens.push(
        `    tl.fromTo("#${noteSel}", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, ${Number((bodyStart + 0.1).toFixed(2))});`,
      );
    }
  } else if (kind === 'timeline' && Array.isArray(scene.items) && scene.items.length >= 2) {
    const items = scene.items.slice(0, 4);
    const layout = pickTitleLayout(headline, {
      base: { units: 9.4, font: 78, lh: 1.14, maxLines: 2 },
      compact: { units: 11.0, font: 68, lh: 1.15, maxLines: 3 },
      xs: { units: 13.2, font: 56, lh: 1.16 },
    });
    const rows = items.map((item) => {
      const units = visualUnits(item);
      const cls = units <= 28 ? '' : ' is-long';
      const maxUnits = units <= 28 ? 17.5 : 22.0;
      const height = Math.ceil(wrapUnits(item, maxUnits, false).length * (units <= 28 ? 40 : 34) * 1.35);
      return { cls, maxUnits, height: Math.max(62, height + 6) };
    });
    const listHeight = rows.reduce((sum, row, rowIndex) => sum + row.height + (rowIndex > 0 ? 26 : 0), 0);
    const stackHeight = layout.height + 42 + listHeight;
    const stackTop = Math.max(302, Math.round(740 - stackHeight / 2));
    const titleTop = stackTop;
    const listTop = titleTop + layout.height + 42;
    const titleHtml = renderRichText(headline, layout.maxUnits, highlight);
    markup.push(`      <div id="${p}-title" class="clip timeline-title${layout.variant}" style="top:${titleTop}px" data-start="0" data-duration="${dAll}">
        <div class="anim" id="${p}-title-anim">
          <h1 class="headline" data-layout-allow-safe-zone>${titleHtml}</h1>
        </div>
      </div>`);
    tweens.push(
      `    tl.fromTo("#${p}-title-anim", { y: 28 }, { y: 0, duration: 0.42, ease: "power4.out" }, 0);`,
    );
    const stepsHtml = items
      .map(
        (item, rowIndex) => `<div class="timeline-item">
            <span class="timeline-num" data-layout-allow-safe-zone>${rowIndex + 1}</span>
            <div class="timeline-text${rows[rowIndex].cls}"><p data-layout-allow-safe-zone>${renderPlainLines(item, rows[rowIndex].maxUnits)}</p></div>
          </div>`,
      )
      .join('\n          ');
    bodySel = `${p}-timeline-anim`;
    markup.push(`      <div id="${p}-timeline" class="clip timeline-list-wrap" style="top:${listTop}px" data-start="${bodyStart}" data-duration="${bodyDur}">
        <div class="anim" id="${bodySel}">
          <div class="timeline-list">
          ${stepsHtml}
          </div>
        </div>
      </div>`);
    tweens.push(
      `    tl.fromTo("#${bodySel}", { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, ${bodyStart});`,
    );
  } else if (kind === 'quote') {
    const layout = pickTitleLayout(headline, {
      base: { units: 8.2, font: 82, lh: 1.18, maxLines: 2 },
      compact: { units: 10.0, font: 70, lh: 1.19, maxLines: 3 },
      xs: { units: 12.2, font: 58, lh: 1.2 },
    });
    const attrUnits = body ? visualUnits(body) : 0;
    const attrClass = attrUnits <= 32 ? '' : ' is-long';
    const attrMaxUnits = attrUnits <= 32 ? 19.4 : 21.2;
    const attrHeight = body ? Math.ceil(wrapUnits(body, attrMaxUnits, false).length * (attrUnits <= 32 ? 40 : 34) * 1.4) : 0;
    const quoteHeight = 120 + 26 + layout.height + (body ? 34 + attrHeight : 0);
    const quoteTop = Math.max(314, Math.round(738 - quoteHeight / 2));
    const titleHtml = renderRichText(headline, layout.maxUnits, highlight);
    markup.push(`      <div id="${p}-title" class="clip quote-wrap" style="top:${quoteTop}px" data-start="0" data-duration="${dAll}">
        <div class="anim" id="${p}-title-anim">
          <div class="quote-mark" data-layout-ignore>“</div>
          <div class="quote-text${layout.variant}">
            <h1 class="headline" data-layout-allow-safe-zone>${titleHtml}</h1>
          </div>
          ${body ? `<div id="${p}-quote-body" class="quote-body${attrClass}"><p data-layout-allow-safe-zone>${renderPlainLines(body, attrMaxUnits)}</p></div>` : ''}
        </div>
      </div>`);
    tweens.push(
      `    tl.fromTo("#${p}-title-anim", { y: 28 }, { y: 0, duration: 0.42, ease: "power4.out" }, 0);`,
    );
    if (body) {
      tweens.push(
        `    tl.fromTo("#${p}-quote-body", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.38, ease: "power3.out" }, ${bodyStart});`,
      );
    }
  } else {
    // point / data
    const isData = kind === 'data';
    const layout = pickTitleLayout(headline, {
      base: { units: isData ? 9.6 : 8.9, font: isData ? 82 : 88, lh: 1.14, maxLines: isData ? 2 : 3 },
      compact: { units: isData ? 11.2 : 10.4, font: 74, lh: 1.15, maxLines: isData ? 3 : 4 },
      xs: { units: 13.6, font: 60, lh: 1.15 },
    });
    const titleHtml = renderRichText(headline, layout.maxUnits, highlight);
    const focusWord = highlight || '';
    const hasFocus = isData && Boolean(focusWord);
    const focusHtml = hasFocus
      ? `          <div class="focus-row"><span class="focus-dot"></span><span class="focus-word" data-layout-allow-safe-zone>${escapeHtml(focusWord)}</span></div>\n`
      : '';
    const blockHeight = layout.height + (hasFocus ? 66 : 0);
    const titleTop = centerTop(590, blockHeight);
    const classes = ['point-title', isData ? 'is-data' : '', ...layout.variant.trim().split(/\s+/).filter(Boolean)]
      .filter(Boolean)
      .join(' ');
    markup.push(`      <div id="${p}-title" class="clip ${classes}" style="top:${titleTop}px" data-start="0" data-duration="${dAll}">
        <div class="anim" id="${p}-title-anim">
${focusHtml}          <h1 class="headline" data-layout-allow-safe-zone>${titleHtml}</h1>
        </div>
      </div>`);
    tweens.push(
      `    tl.fromTo("#${p}-title-anim", { y: 28 }, { y: 0, duration: 0.42, ease: "power4.out" }, 0);`,
    );

    if (body) {
      const bodyUnits = visualUnits(body);
      const bodyClass = bodyUnits <= 29 ? '' : bodyUnits <= 52 ? ' is-long' : ' is-xlong';
      const font = bodyUnits <= 29 ? 46 : bodyUnits <= 52 ? 38 : 32;
      const lh = bodyUnits <= 29 ? 1.4 : bodyUnits <= 52 ? 1.38 : 1.38;
      const maxUnits = bodyUnits <= 29 ? 16.3 : bodyUnits <= 52 ? 19.8 : 23.5;
      const lines = wrapUnits(body, maxUnits, false).length;
      const height = Math.ceil(lines * font * lh + 58);
      const bodyTop = Math.max(titleTop + blockHeight + 56, centerTop(1015, height));
      bodySel = `${p}-body-anim`;
      markup.push(`      <div id="${p}-body" class="clip body-card-wrap${bodyClass}" style="top:${bodyTop}px" data-start="${bodyStart}" data-duration="${bodyDur}">
        <div class="anim" id="${bodySel}">
          <div class="body-card">
            <p data-layout-allow-safe-zone>${renderPlainLines(body, maxUnits)}</p>
          </div>
        </div>
      </div>`);
      tweens.push(
        `    tl.fromTo("#${bodySel}", { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: "power3.out" }, ${bodyStart});`,
      );
    }
  }

  // Caption (narration subtitle with sentence-synced karaoke highlight + optional bilingual line)
  const narrationAlt = scene.narrationAlt || '';
  const caption = pickCaptionClass(narration, narrationAlt);
  const segments = splitNarration(narration, language);
  const segHtml = segments
    .map((segment, segIndex) => `<span class="cap-seg" id="${p}-seg-${segIndex}">${escapeHtml(segment.text)}</span>`)
    .join(language === 'en' ? ' ' : '');
  const altHtml = narrationAlt ? `<span class="cap-alt" id="${p}-cap-alt">${escapeHtml(narrationAlt)}</span>` : '';
  markup.push(`      <div id="${p}-caption" class="clip caption-wrap" data-start="0" data-duration="${dAll}">
        <div class="anim" id="${p}-caption-anim">
          <p class="caption karaoke ${caption.cls}${narrationAlt ? ' dual' : ''}" data-track-kind="captions" data-layout-allow-safe-zone>${segHtml}${altHtml}</p>
        </div>
      </div>`);
  tweens.push(
    `    tl.fromTo("#${p}-caption-anim", { y: 14 }, { y: 0, duration: 0.34, ease: "power3.out" }, 0);`,
  );
  const localVoiceStart = round2(item.voiceStart - start);
  const segTimings = segmentTimings(segments, { voiceStart: localVoiceStart, voiceDuration: item.voiceDuration });
  segTimings.forEach((timing, segIndex) => {
    const at = Math.max(0, Number(timing.start.toFixed(2)));
    tweens.push(
      `    tl.fromTo("#${p}-seg-${segIndex}", { opacity: 0.46 }, { opacity: 1, duration: 0.16, ease: "power1.out" }, ${at});`,
    );
  });

  // Gentle breathing pulses keep long scenes alive, spaced under 3 s apart, and stop before the closing hold.
  const pulseStart = Math.min(1.35, Math.max(0.85, duration * 0.18));
  let pulseTime = pulseStart;
  let pulseIndex = 0;
  while (pulseTime + 0.64 <= duration - 0.25) {
    const target = `${p}-title-anim`;
    const scale = pulseIndex % 2 === 0 ? 1.012 : 1.01;
    tweens.push(
      `    tl.fromTo("#${target}", { scale: 1 }, { scale: ${scale}, duration: 0.32, ease: "sine.inOut", yoyo: true, repeat: 1, immediateRender: false }, ${Number(pulseTime.toFixed(2))});`,
    );
    pulseTime += 2.35;
    pulseIndex += 1;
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
${media ? `    <img class="scene-photo" src="${escapeHtml(media.src)}" alt="" data-layout-ignore />\n    <div class="photo-shade" data-layout-ignore></div>\n` : ''}    <div class="accent-bar" id="${p}-bar" data-layout-ignore></div>
${markup.join('\n')}
    <div class="progress-track" data-layout-ignore>
      <div class="progress-fill" id="${progressSel}"></div>
    </div>
${media?.credit ? `    <div class="media-credit" data-layout-ignore>${language === 'zh' ? '图源：' : 'Image: '}${escapeHtml(media.credit)}</div>
` : ''}    <div class="brand-footer" data-layout-ignore>
      <span class="brand-mark"><span class="brand-dot"></span>${escapeHtml(brand.logoText)}</span>
      ${brand.watermark && brand.watermark !== brand.logoText ? `<span class="brand-watermark">${escapeHtml(brand.watermark)}</span>` : ''}
    </div>
  </div>
  <script>
${animationScript}
  </script>
</template>
`;
}

function buildIndexHtml(timeline, total, sfx = null) {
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

  const sfxAudios = [];
  if (sfx) {
    const introDuration = Math.min(Number(sfx.introDuration) || 0.8, total);
    sfxAudios.push(`      <audio
        id="sfx-intro"
        class="clip"
        data-start="0"
        data-duration="${fmt(introDuration)}"
        data-track-index="2"
        data-volume="${Number.isFinite(Number(sfx.introVolume)) ? Number(sfx.introVolume) : 0.55}"
        preload="auto"
        src="assets/audio/sfx-intro.mp3"
      ></audio>`);
    const whooshDuration = Number(sfx.whooshDuration) || 0.45;
    for (const item of timeline.slice(1)) {
      const start = round2(Math.max(0, item.start - 0.12));
      const duration = round2(Math.min(whooshDuration, Math.max(0.15, total - start)));
      if (duration < 0.15) continue;
      sfxAudios.push(`      <audio
        id="sfx-${item.index}"
        class="clip"
        data-start="${fmt(start)}"
        data-duration="${fmt(duration)}"
        data-track-index="2"
        data-volume="${Number.isFinite(Number(sfx.whooshVolume)) ? Number(sfx.whooshVolume) : 0.32}"
        preload="auto"
        src="assets/audio/sfx-whoosh.mp3"
      ></audio>`);
    }
  }
  const sfxMarkup = sfxAudios.join('\n');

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
${sfxMarkup}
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

export async function writeCompositionProject({
  projectDir,
  jobId,
  name,
  timeline,
  total,
  platform = 'xiaohongshu',
  language = 'zh',
  brand = {},
  sfx = null,
}) {
  const { palette, brand: cleanBrand } = resolvePalette(platform, brand);
  const compDir = path.join(projectDir, 'compositions');
  const assetsDir = path.join(projectDir, 'assets');
  await fs.mkdir(compDir, { recursive: true });
  await fs.mkdir(assetsDir, { recursive: true });

  await fs.cp(path.join(VENDOR_DIR, 'fonts'), path.join(assetsDir, 'fonts'), { recursive: true });
  await fs.mkdir(path.join(assetsDir, 'vendor'), { recursive: true });
  await fs.copyFile(path.join(VENDOR_DIR, 'gsap.min.js'), path.join(assetsDir, 'vendor', 'gsap.min.js'));

  let sfxInfo = null;
  if (sfx && sfx.introFile && sfx.whooshFile) {
    const audioOutDir = path.join(assetsDir, 'audio');
    await fs.mkdir(audioOutDir, { recursive: true });
    await Promise.all([
      fs.copyFile(sfx.introFile, path.join(audioOutDir, 'sfx-intro.mp3')),
      fs.copyFile(sfx.whooshFile, path.join(audioOutDir, 'sfx-whoosh.mp3')),
    ]);
    sfxInfo = {
      introDuration: sfx.introDuration || 0.8,
      whooshDuration: sfx.whooshDuration || 0.45,
      introVolume: sfx.introVolume,
      whooshVolume: sfx.whooshVolume,
    };
  }

  const writes = [];
  writes.push(
    fs.writeFile(path.join(projectDir, 'index.html'), buildIndexHtml(timeline, total, sfxInfo), 'utf8'),
  );
  for (const item of timeline) {
    writes.push(
      fs.writeFile(
        path.join(compDir, `scene-${item.index}.html`),
        buildSceneHtml(item, palette, total, timeline.length, language, platform, cleanBrand),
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
  return { palette, brand: cleanBrand, projectDir };
}

export async function writeCoverProject({
  projectDir,
  title,
  subtitle = '',
  badge = '',
  language = 'zh',
  platform = 'xiaohongshu',
  brand = {},
  highlight = '',
  image = null,
}) {
  const { palette, brand: cleanBrand } = resolvePalette(platform, brand);
  const compDir = path.join(projectDir, 'compositions');
  const assetsDir = path.join(projectDir, 'assets');
  await fs.mkdir(compDir, { recursive: true });
  await fs.mkdir(assetsDir, { recursive: true });
  await fs.cp(path.join(VENDOR_DIR, 'fonts'), path.join(assetsDir, 'fonts'), { recursive: true });
  await fs.mkdir(path.join(assetsDir, 'vendor'), { recursive: true });
  await fs.copyFile(path.join(VENDOR_DIR, 'gsap.min.js'), path.join(assetsDir, 'vendor', 'gsap.min.js'));

  let imageSrc = '';
  if (image && image.srcFile) {
    await fs.mkdir(path.join(assetsDir, 'images'), { recursive: true });
    await fs.copyFile(image.srcFile, path.join(assetsDir, 'images', 'cover.jpg'));
    imageSrc = 'assets/images/cover.jpg';
  }

  const accent = palette.accents[0];
  const secondary = palette.accents[1];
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
    `--font-heading:${headingFontFamily(cleanBrand.font)}`,
  ].join(';');

  const coverTitle = String(title || '').trim() || 'Tech News';
  const coverSub = String(subtitle || '').trim();
  const layout = pickTitleLayout(coverTitle, {
    base: { units: 7.4, font: 118, lh: 1.08, maxLines: 3 },
    compact: { units: 8.8, font: 100, lh: 1.1, maxLines: 4 },
    xs: { units: 10.2, font: 84, lh: 1.12 },
  });
  const titleWidthUnits = 928 / layout.font;
  const titleLines = wrapUnits(coverTitle, Math.min(layout.maxUnits, titleWidthUnits), false);
  const titleHtml = renderRichText(coverTitle, Math.min(layout.maxUnits, titleWidthUnits), highlight);
  const titleHeight = Math.ceil(titleLines.length * layout.font * layout.lh);
  const subLayoutFont = coverSub.length > 70 ? 38 : 44;
  const subLines = coverSub ? wrapUnits(coverSub, 928 / subLayoutFont, true) : [];
  const subHeight = subLines.length ? Math.ceil(subLines.length * subLayoutFont * 1.42) : 0;
  const footerHeight = 56;
  const stackHeight = 64 + 36 + titleHeight + (coverSub ? 32 + subHeight : 0) + 52 + footerHeight;
  const stackTop = Math.max(310, Math.round(960 - stackHeight / 2));
  const badgeText = badge || (language === 'zh' ? '今日科技' : 'Tech Today');
  const coverCss = `    #root { ${cssVars}; }
    .cover-bg { position: absolute; inset: 0; background: radial-gradient(120% 85% at 18% 0%, var(--bg2) 0%, var(--bg1) 64%); }
    .cover-photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .cover-shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(4,5,10,0.82) 0%, rgba(4,5,10,0.58) 30%, rgba(4,5,10,0.8) 68%, rgba(4,5,10,0.96) 100%); }
    .cover-glow {
      position: absolute; left: -240px; top: -280px; width: 1150px; height: 1150px; border-radius: 50%;
      background: radial-gradient(circle, var(--glow1) 0%, rgba(0,0,0,0) 66%);
    }
    .cover-grid {
      position: absolute; inset: 0;
      background-image: linear-gradient(var(--grid-line) 1px, transparent 1px), linear-gradient(90deg, var(--grid-line) 1px, transparent 1px);
      background-size: 90px 90px;
    }
    .cover-bar { position: absolute; left: 76px; top: 178px; width: 92px; height: 10px; border-radius: 5px; background: var(--accent); }
    .cover-badge-row { position: absolute; left: 76px; top: 214px; width: 928px; display: flex; align-items: center; justify-content: space-between; }
    .cover-badge {
      display: inline-block; padding: 12px 30px; border-radius: 999px; font-size: 36px; font-weight: 800; letter-spacing: 1px;
      color: var(--accent-text); background: var(--accent-soft); border: 2px solid var(--accent-line); line-height: 1.25;
    }
    .cover-brand { display: inline-flex; align-items: center; gap: 14px; font-size: 32px; font-weight: 900; color: var(--muted); opacity: 0.86; letter-spacing: 0.5px; }
    .cover-dot { display: inline-block; width: 14px; height: 14px; border-radius: 50%; background: var(--accent); }
    .cover-stack { position: absolute; left: 76px; width: 928px; top: ${stackTop}px; }
    .cover-title { font-family: var(--font-heading, "Noto Sans SC"); font-weight: 900; letter-spacing: -0.8px; }
    .cover-title h1 { font-size: ${layout.font}px; line-height: ${layout.lh}; }
    .cover-title.is-compact h1 { font-size: ${Math.min(layout.font, 100)}px; line-height: 1.1; }
    .cover-title.is-xs h1 { font-size: ${Math.min(layout.font, 84)}px; line-height: 1.12; }
    .cover-sub { margin-top: 32px; }
    .cover-sub p { font-size: ${subLayoutFont}px; line-height: 1.42; font-weight: 600; color: var(--muted); }
    .cover-foot { margin-top: 52px; display: flex; align-items: center; justify-content: space-between; gap: 24px; width: 928px; height: ${footerHeight}px; }
    .cover-foot .cover-source { font-size: 28px; font-weight: 700; color: var(--muted); opacity: 0.8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 600px; }
    .cover-foot .cover-tag { font-size: 28px; font-weight: 800; letter-spacing: 2px; color: var(--accent); white-space: nowrap; }
    .cover-credit { position: absolute; left: 76px; top: 1538px; width: 640px; font-size: 28px; color: var(--muted); opacity: 0.76; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cover-watermark { position: absolute; right: 76px; top: 1538px; width: 400px; text-align: right; font-size: 28px; font-weight: 700; color: var(--muted); opacity: 0.62; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .hl { font-style: normal; color: var(--accent); }`;

  const coverComp = `<template>
  <style>
    ${SCENE_CSS}
${coverCss}
  </style>
  <div id="root" data-composition-id="cover" data-width="${WIDTH}" data-height="${HEIGHT}">
    <div class="cover-bg" data-layout-ignore></div>
    <div class="cover-glow" data-layout-ignore></div>
    <div class="cover-grid" data-layout-ignore></div>
${imageSrc ? `    <img class="cover-photo" src="${imageSrc}" alt="" data-layout-ignore />\n    <div class="cover-shade" data-layout-ignore></div>\n` : ''}    <div class="cover-bar" data-layout-ignore></div>
    <div class="cover-badge-row">
      <span class="cover-badge" data-layout-allow-safe-zone>${escapeHtml(badgeText)}</span>
      <span class="cover-brand" data-layout-allow-safe-zone><span class="cover-dot"></span>${escapeHtml(cleanBrand.logoText)}</span>
    </div>
    <div class="cover-stack">
      <div class="cover-title${layout.variant}"><h1 data-layout-allow-safe-zone>${titleHtml}</h1></div>
      ${coverSub ? `<div class="cover-sub"><p data-layout-allow-safe-zone>${renderPlainLines(coverSub, 928 / subLayoutFont)}</p></div>` : ''}
      <div class="cover-foot">
        <span class="cover-source" data-layout-allow-safe-zone>${escapeHtml(subtitle && subtitle !== coverTitle ? (language === 'zh' ? '事实简报' : 'Fact briefing') : '')}</span>
        <span class="cover-tag" data-layout-allow-safe-zone>${escapeHtml(platform === 'youtube' ? 'SHORTS' : language === 'zh' ? '竖屏解读' : 'VERTICAL BRIEF')}</span>
      </div>
    </div>
${image?.credit ? `    <div class="cover-credit" data-layout-ignore>${language === 'zh' ? '图源：' : 'Image: '}${escapeHtml(image.credit)}</div>
` : ''}    ${cleanBrand.watermark && cleanBrand.watermark !== cleanBrand.logoText ? `<div class="cover-watermark" data-layout-ignore>${escapeHtml(cleanBrand.watermark)}</div>` : ''}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    tl.fromTo(".cover-stack", { y: 0 }, { y: 0, duration: 0.1, ease: "none" }, 0);
    window.__timelines["cover"] = tl;
  </script>
</template>
`;

  const indexHtml = `<!doctype html>
<html lang="${language === 'zh' ? 'zh-CN' : 'en'}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${WIDTH}, height=${HEIGHT}" />
    <script src="assets/vendor/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: #05070d; }
      #root { width: 100%; height: 100%; position: relative; background: #05070d; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="3.2" data-width="${WIDTH}" data-height="${HEIGHT}">
      <div
        id="cover-host"
        data-composition-id="cover"
        data-composition-src="compositions/cover.html"
        data-start="0"
        data-duration="3.2"
        data-track-index="0"
        data-track-kind="graphics"
        data-width="${WIDTH}"
        data-height="${HEIGHT}"
      ></div>
    </div>
    <script>
      const tl = gsap.timeline({ paused: true });
      tl.seek(0);
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
`;

  await Promise.all([
    fs.writeFile(path.join(compDir, 'cover.html'), coverComp, 'utf8'),
    fs.writeFile(path.join(projectDir, 'index.html'), indexHtml, 'utf8'),
    fs.writeFile(
      path.join(projectDir, 'package.json'),
      JSON.stringify(
        {
          name: `news2frame-cover-${projectDir.split(path.sep).pop()}`,
          private: true,
          type: 'module',
          scripts: {
            render: 'npx --yes hyperframes@0.9.86 render',
          },
        },
        null,
        2,
      ),
      'utf8',
    ),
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
    fs.writeFile(
      path.join(projectDir, 'meta.json'),
      JSON.stringify({ id: 'news2frame-cover', name: coverTitle, createdAt: new Date().toISOString() }, null, 2),
      'utf8',
    ),
  ]);
  return { projectDir, imageSrc };
}
