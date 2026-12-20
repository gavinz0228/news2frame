import fs from 'node:fs/promises';
import path from 'node:path';

// Visual width table shared by caption splitting / timing:
// CJK (and full-width) character = 1, Latin letter / digit ≈ 0.56, space ≈ 0.3.
const CJK_RE = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/;
const CJK_ENDER_RE = /[。！？；]/;
const BASE_ENDERS = new Set(['.', '?', '!', '。', '？', '！', ';']);
const ZH_ENDERS = new Set([...BASE_ENDERS, '；']);
const CLOSERS = new Set(['"', "'", '”', '’', '」', '』', '）', ')', ']', '】', '》', '〉']);
const BREAK_AFTER_RE = /[，,、：:；;—–]/;
const MAX_UNITS = { zh: 40, en: 45 };
const MIN_SRT_GAP = 0.2;

const roundTo = (value, digits = 2) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

function charUnits(ch) {
  if (/\s/.test(ch)) return 0.3;
  if (CJK_RE.test(ch)) return 1;
  if (/[A-Za-z0-9]/.test(ch)) return 0.56;
  if (/[\p{L}\p{N}]/u.test(ch)) return 0.56;
  return 0.45;
}

/** Visual width of a string: CJK char = 1, Latin letter/digit ≈ 0.56, space ≈ 0.3. */
export function visualUnits(text) {
  let total = 0;
  for (const ch of String(text ?? '')) total += charUnits(ch);
  return roundTo(total, 4);
}

/** Heuristic language detection for subtitle text (CJK present -> zh, otherwise en). */
export function inferLanguage(text) {
  return /[\u2e80-\u9fff]/.test(String(text ?? '')) ? 'zh' : 'en';
}

function isAbbreviation(text, dotIndex) {
  let start = dotIndex;
  while (start > 0 && !/\s/.test(text[start - 1])) start -= 1;
  const word = text.slice(start, dotIndex);
  if (!word) return false;
  if (/^[A-Za-z]$/.test(word)) return true;
  if (/^(?:mr|mrs|ms|dr|prof|sr|jr|st|vs|etc|inc|ltd|co|corp|no|fig|approx|dept|est|al|e\.g|i\.e)$/i.test(word)) {
    return true;
  }
  return word.includes('.') && /^(?:[A-Za-z]\.)*[A-Za-z]$/.test(word);
}

function splitSentences(text, enders) {
  const pieces = [];
  let start = 0;
  let i = 0;
  const n = text.length;
  while (i < n) {
    const ch = text[i];
    if (!enders.has(ch)) {
      i += 1;
      continue;
    }
    // Decimal points and dotted abbreviations ("U.S.", "e.g.", "Dr.") stay inside the sentence.
    if (ch === '.' && i > 0 && isAbbreviation(text, i)) {
      i += 1;
      continue;
    }
    let j = i + 1;
    while (j < n && enders.has(text[j])) j += 1;
    while (j < n && (text[j] === '.' || CLOSERS.has(text[j]))) j += 1;
    const next = j < n ? text[j] : '';
    const boundary = next === '' || /\s/.test(next) || CJK_ENDER_RE.test(ch) || (next && CJK_RE.test(next));
    if (boundary) {
      const piece = text.slice(start, j).trim();
      if (piece) pieces.push(piece);
      while (j < n && /\s/.test(text[j])) j += 1;
      start = j;
      i = j;
      continue;
    }
    i = j;
  }
  const tail = text.slice(start).trim();
  if (tail) pieces.push(tail);
  return pieces;
}

function splitLongPiece(piece, maxUnits) {
  let rest = String(piece ?? '').trim();
  if (!rest) return [];
  if (visualUnits(rest) <= maxUnits) return [rest];
  const out = [];
  let guard = 0;
  while (rest && guard < 64) {
    guard += 1;
    if (visualUnits(rest) <= maxUnits) {
      out.push(rest);
      rest = '';
      break;
    }
    let units = 0;
    let bestBreak = -1;
    let lastSpace = -1;
    let maxFit = -1;
    let idx = 0;
    for (const ch of rest) {
      const next = units + charUnits(ch);
      if (next > maxUnits + 1e-9) break;
      units = next;
      idx += ch.length;
      maxFit = idx;
      if (/\s/.test(ch)) lastSpace = idx;
      if (BREAK_AFTER_RE.test(ch)) bestBreak = idx;
    }
    if (bestBreak > 0 && bestBreak < rest.length) {
      out.push(rest.slice(0, bestBreak).trim());
      rest = rest.slice(bestBreak).trim();
      continue;
    }
    let cut = maxFit;
    if (lastSpace > 0 && lastSpace < rest.length) {
      const before = rest.slice(0, lastSpace).trim();
      if (visualUnits(before) >= maxUnits * 0.45) cut = lastSpace;
    }
    if (cut <= 0) cut = 1;
    // Never cut a surrogate pair in half.
    if (cut < rest.length && /[\uDC00-\uDFFF]/.test(rest[cut])) cut -= 1;
    if (cut <= 0) cut = 1;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out.filter(Boolean);
}

function isShortPiece(text, isZh) {
  if (isZh) return visualUnits(text) < 8;
  const words = (text.match(/[A-Za-z0-9]+(?:['’.-][A-Za-z0-9]+)*/g) || []).length;
  if (words === 0) return visualUnits(text) < 8;
  return words < 3;
}

function joinPieces(a, b) {
  if (!a) return b || '';
  if (!b) return a || '';
  const last = a[a.length - 1];
  const first = b[0];
  if (CJK_RE.test(last) || CJK_RE.test(first) || /\s/.test(last)) return `${a}${b}`;
  return `${a} ${b}`;
}

function mergeShortPieces(pieces, isZh, maxUnits) {
  const parts = [...pieces];
  let guard = 0;
  while (parts.length > 1 && guard < 256) {
    guard += 1;
    let shortIndex = -1;
    for (let i = 0; i < parts.length; i += 1) {
      if (isShortPiece(parts[i], isZh)) {
        shortIndex = i;
        break;
      }
    }
    if (shortIndex === -1) break;

    let target;
    if (shortIndex === 0) {
      target = 1;
    } else if (shortIndex === parts.length - 1) {
      target = shortIndex - 1;
    } else {
      const cur = visualUnits(parts[shortIndex]);
      const prevFits = visualUnits(parts[shortIndex - 1]) + cur <= maxUnits + 1e-9;
      const nextFits = visualUnits(parts[shortIndex + 1]) + cur <= maxUnits + 1e-9;
      if (prevFits !== nextFits) target = prevFits ? shortIndex - 1 : shortIndex + 1;
      else target = visualUnits(parts[shortIndex - 1]) <= visualUnits(parts[shortIndex + 1]) ? shortIndex - 1 : shortIndex + 1;
    }
    const [a, b] = shortIndex < target ? [shortIndex, target] : [target, shortIndex];
    const merged = joinPieces(parts[a], parts[b]);
    parts.splice(a, 2, merged);
  }
  return parts;
}

function capPieces(parts, maxCount = 5) {
  const out = [...parts];
  while (out.length > maxCount) {
    let bestIndex = 0;
    let bestSum = Infinity;
    for (let i = 0; i < out.length - 1; i += 1) {
      const sum = visualUnits(out[i]) + visualUnits(out[i + 1]);
      if (sum < bestSum - 1e-9) {
        bestSum = sum;
        bestIndex = i;
      }
    }
    const merged = joinPieces(out[bestIndex], out[bestIndex + 1]);
    out.splice(bestIndex, 2, merged);
  }
  return out;
}

/**
 * Split a narration into 1–5 caption segments for karaoke-style highlighting.
 * Punctuation stays attached to its sentence; very long sentences are split after
 * trailing commas/colons; very short fragments are merged into a neighbour.
 *
 * @returns {{ text: string, units: number, weight: number }[]}
 *   weight is the visual-width share of the segment (sums to 1).
 */
export function splitNarration(text, language = 'zh') {
  const normalized = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  const lang = String(language || 'zh').toLowerCase();
  const isZh = lang.startsWith('zh');
  const enders = isZh ? ZH_ENDERS : BASE_ENDERS;
  const maxUnits = isZh ? MAX_UNITS.zh : MAX_UNITS.en;

  let pieces = splitSentences(normalized, enders);
  if (!pieces.length) pieces = [normalized];
  pieces = pieces.flatMap((piece) => splitLongPiece(piece, maxUnits));
  pieces = mergeShortPieces(pieces, isZh, maxUnits);
  pieces = capPieces(pieces, 5);
  if (!pieces.length) pieces = [normalized];

  const rawUnits = pieces.map((piece) => Math.max(0.0001, visualUnits(piece)));
  const totalUnits = rawUnits.reduce((sum, value) => sum + value, 0) || 1;
  let remaining = 1;
  return pieces.map((piece, index) => {
    const units = roundTo(rawUnits[index], 2);
    let weight;
    if (index === pieces.length - 1) {
      weight = roundTo(Math.max(0, remaining), 4);
    } else {
      weight = roundTo(rawUnits[index] / totalUnits, 4);
      remaining = roundTo(remaining - weight, 4);
    }
    return { text: piece, units, weight };
  });
}

function toFinite(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Allocate caption segment timings inside a scene's voiceover window.
 * Durations are proportional to segment weight; start offsets are absolute scene-local seconds.
 *
 * @returns {{ start: number, duration: number, text: string }[]}
 */
export function segmentTimings(segments = [], { voiceStart = 0, voiceDuration = 0 } = {}) {
  const list = (Array.isArray(segments) ? segments : []).filter(
    (segment) => segment && typeof segment.text === 'string' && segment.text.length > 0,
  );
  if (!list.length) return [];

  const rawStart = Math.max(0, toFinite(voiceStart, 0));
  const totalDuration = Math.max(0, toFinite(voiceDuration, 0));
  const rawEnd = rawStart + totalDuration;
  const r3 = (n) => {
    const value = Math.round(n * 1000) / 1000;
    return value === 0 ? 0 : value;
  };

  if (list.length === 1) {
    const start = Math.max(0, Math.ceil(rawStart * 1000 - 1e-9) / 1000);
    return [{ start: r3(start), duration: r3(totalDuration), text: list[0].text }];
  }

  // Keep the window inside [voiceStart, voiceStart + voiceDuration] after rounding.
  const firstStart = Math.max(0, Math.ceil(rawStart * 1000 - 1e-6) / 1000);
  let end = Math.max(0, Math.floor(rawEnd * 1000 + 1e-6) / 1000);
  if (end <= firstStart) {
    end = r3(rawEnd);
    if (end <= firstStart) {
      return list.map((segment) => ({ start: r3(firstStart), duration: 0, text: segment.text }));
    }
  }
  const span = end - firstStart;

  const weights = list.map((segment) => {
    const w = Number(segment.weight);
    if (Number.isFinite(w) && w > 0) return w;
    const u = Number(segment.units);
    if (Number.isFinite(u) && u > 0) return u;
    return Math.max(1e-6, visualUnits(segment.text));
  });
  const totalWeight = weights.reduce((sum, value) => sum + value, 0) || 1;

  const offsets = [];
  let cursor = firstStart;
  for (let i = 0; i < list.length; i += 1) {
    let duration;
    if (i === list.length - 1) {
      duration = Math.max(0, r3(end - cursor));
    } else {
      // Floor intermediate chunks so the final segment absorbs any rounding remainder.
      duration = Math.floor(((span * weights[i]) / totalWeight) * 1000 + 1e-9) / 1000;
      if (duration < 0) duration = 0;
    }
    offsets.push({ start: r3(cursor), duration: r3(duration), text: list[i].text });
    cursor = r3(Math.min(end, cursor + duration));
  }
  return offsets;
}

function plainText(value) {
  return String(value ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function joinAltParts(parts) {
  let out = '';
  for (const part of parts) {
    if (!part) continue;
    out = out ? joinPieces(out, part) : part;
  }
  return out;
}

function splitTextByWeights(text, segments, count) {
  const src = String(text ?? '').trim();
  if (!src) return new Array(count).fill('');
  if (count <= 1) return [src];
  const weights = segments.map((segment) => {
    const w = Number(segment?.weight);
    if (Number.isFinite(w) && w > 0) return w;
    return Math.max(1e-6, visualUnits(segment?.text || ''));
  });
  const totalWeight = weights.reduce((sum, value) => sum + value, 0) || 1;
  const targets = [];
  let acc = 0;
  for (let i = 0; i < count - 1; i += 1) {
    acc += weights[i] / totalWeight;
    targets.push(acc);
  }
  const isWordy = /\s/.test(src) && (src.match(/[A-Za-z]/g) || []).length >= (src.match(/[\u2e80-\u9fff]/g) || []).length;
  const tokens = isWordy ? src.split(/\s+/).filter(Boolean) : Array.from(src);
  if (!tokens.length) return new Array(count).fill('');
  const joiner = isWordy ? ' ' : '';
  const cum = [];
  let totalUnits = 0;
  for (const token of tokens) {
    totalUnits += visualUnits(token) + (isWordy ? 0.3 : 0);
    cum.push(totalUnits);
  }
  const cutPoints = [];
  let prevCut = 0;
  for (const target of targets) {
    const limit = target * totalUnits;
    let idx = prevCut;
    while (idx < tokens.length - 1 && cum[idx] < limit) idx += 1;
    let cut = idx + 1;
    if (cut <= prevCut) cut = prevCut + 1;
    cut = Math.max(1, Math.min(tokens.length, cut));
    cutPoints.push(cut);
    prevCut = cut;
  }
  const chunks = [];
  let from = 0;
  for (const cut of cutPoints) {
    chunks.push(tokens.slice(from, cut).join(joiner).trim());
    from = cut;
  }
  chunks.push(tokens.slice(from).join(joiner).trim());
  return chunks.slice(0, count);
}

function alignAltLines(mainSegments, altSegments) {
  const n = mainSegments.length;
  const m = altSegments.length;
  const lines = new Array(n).fill('');
  if (!n || !m) return lines;

  if (m === 1) {
    // Single alt sentence: use the full alt text as the second line.
    for (let i = 0; i < n; i += 1) lines[i] = altSegments[0].text;
    return lines;
  }
  if (m === n) {
    for (let i = 0; i < n; i += 1) lines[i] = altSegments[i].text;
    return lines;
  }
  if (m > n) {
    // Several alt sentences per caption segment: map proportionally and join the extras.
    for (let i = 0; i < n; i += 1) {
      let from = Math.floor((i * m) / n);
      let to = Math.floor(((i + 1) * m) / n);
      if (i === n - 1) to = m;
      if (to <= from) to = from + 1;
      if (from >= m) from = m - 1;
      lines[i] = joinAltParts(altSegments.slice(from, to).map((segment) => segment.text));
    }
    return lines;
  }
  // Fewer alt sentences than caption segments: map proportionally and split shared sentences
  // among the caption segments that reuse them (proportional to the main segment weights).
  const mapping = mainSegments.map((_, i) => Math.min(m - 1, Math.floor((i * m) / n)));
  let groupStart = 0;
  while (groupStart < n) {
    const altIndex = mapping[groupStart];
    let groupEnd = groupStart;
    while (groupEnd + 1 < n && mapping[groupEnd + 1] === altIndex) groupEnd += 1;
    if (groupStart === groupEnd) {
      lines[groupStart] = altSegments[altIndex].text;
    } else {
      const chunks = splitTextByWeights(
        altSegments[altIndex].text,
        mainSegments.slice(groupStart, groupEnd + 1),
        groupEnd - groupStart + 1,
      );
      for (let k = groupStart; k <= groupEnd; k += 1) lines[k] = chunks[k - groupStart] || '';
    }
    groupStart = groupEnd + 1;
  }
  return lines;
}

function formatSrtTime(seconds) {
  const totalMs = Math.max(0, Math.round(Number(seconds) * 1000));
  const ms = totalMs % 1000;
  const totalSeconds = Math.floor(totalMs / 1000);
  const s = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const m = totalMinutes % 60;
  const h = Math.floor(totalMinutes / 60);
  const pad = (value, size = 2) => String(value).padStart(size, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms, 3)}`;
}

function sortStartOf(item) {
  const voice = Number(item?.voiceStart);
  if (Number.isFinite(voice)) return voice;
  const start = Number(item?.start);
  if (Number.isFinite(start)) return start;
  return 0;
}

/**
 * Build an SRT document from the render pipeline's timeline items.
 * Timeline items: { index, start, voiceStart, voiceDuration, scene: { narration, narrationAlt? } }.
 */
export function buildSrt(timeline = [], { bilingual = false } = {}) {
  const items = (Array.isArray(timeline) ? timeline : [])
    .map((item, order) => ({ item, order }))
    .filter(({ item }) => item && typeof item === 'object')
    .sort((a, b) => {
      const sa = sortStartOf(a.item);
      const sb = sortStartOf(b.item);
      if (sa !== sb) return sa - sb;
      return a.order - b.order;
    });

  const entries = [];
  const round1 = (value) => Math.round(value * 10) / 10;

  for (const { item } of items) {
    const scene = item.scene && typeof item.scene === 'object' ? item.scene : {};
    const narration = plainText(scene.narration);
    if (!narration) continue;
    const language = inferLanguage(narration);
    const segments = splitNarration(narration, language);
    if (!segments.length) continue;

    const voiceStartRaw = Number(item.voiceStart);
    const voiceStart = Number.isFinite(voiceStartRaw)
      ? voiceStartRaw
      : Number.isFinite(Number(item.start))
        ? Number(item.start)
        : 0;
    const voiceDurationRaw = Number(item.voiceDuration);
    const voiceDuration = Number.isFinite(voiceDurationRaw)
      ? voiceDurationRaw
      : Number.isFinite(Number(item.duration))
        ? Number(item.duration)
        : 0;

    const timings = segmentTimings(segments, { voiceStart, voiceDuration });
    let altLines = null;
    if (bilingual) {
      const altText = plainText(scene.narrationAlt);
      if (altText) {
        const altSegments = splitNarration(altText, inferLanguage(altText));
        if (altSegments.length) altLines = alignAltLines(segments, altSegments);
      }
    }

    timings.forEach((timing, index) => {
      let start = round1(Math.max(0, timing.start));
      let end = round1(Math.max(0, timing.start + timing.duration));
      if (end < start + MIN_SRT_GAP - 1e-9) end = round1(start + MIN_SRT_GAP);
      const lines = [plainText(timing.text)];
      const altLine = altLines ? plainText(altLines[index] || '') : '';
      if (altLine) lines.push(altLine);
      entries.push({ start, end, lines: lines.filter(Boolean) });
    });
  }

  if (!entries.length) return '';
  return `${entries
    .map((entry, index) => {
      const body = entry.lines.join('\n');
      return `${index + 1}\n${formatSrtTime(entry.start)} --> ${formatSrtTime(entry.end)}\n${body}`;
    })
    .join('\n\n')}\n`;
}

/** Write the SRT document for a timeline to disk (creates parent directories). */
export async function writeSrt(timeline, filePath, options = {}) {
  const target = String(filePath ?? '').trim();
  if (!target) throw new Error('writeSrt 需要文件路径');
  const srt = buildSrt(timeline, options);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, srt, 'utf8');
  return target;
}
