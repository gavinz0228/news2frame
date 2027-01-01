import fs from 'node:fs/promises';
import path from 'node:path';
import { runCommand } from './proc.js';
import { resolveTool } from './settings.js';

const MAX_HTML_BYTES = 280 * 1024;
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const HTML_TIMEOUT_MS = 9000;
const IMAGE_TIMEOUT_MS = 15000;

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,image/avif,image/webp,image/png,image/jpeg;q=0.8,*/*;q=0.5',
};

function decodeEntities(text) {
  return String(text || '')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Number.parseInt(num, 10)));
}

function hostnameOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function extractOgImages(html, baseUrl, { sourceLabel = '' } = {}) {
  const text = String(html || '');
  const headEnd = text.search(/<\/head>/i);
  const scope = headEnd > 0 ? text.slice(0, headEnd + 7) : text.slice(0, 40000);
  const metaTags = scope.match(/<meta\b[^>]*>/gi) || [];
  const urls = [];
  let siteName = '';
  const pushUrl = (value) => {
    const raw = decodeEntities(String(value || '').trim());
    if (!raw) return;
    try {
      const resolved = new URL(raw, baseUrl).href;
      if (!/^https?:/i.test(resolved)) return;
      if (/\.svg(?:\?|$)/i.test(resolved)) return;
      if (!urls.includes(resolved)) urls.push(resolved);
    } catch {
      // ignore invalid URL
    }
  };
  const getAttr = (tag, name) => {
    const re = new RegExp(`${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
    const match = tag.match(re);
    return match ? match[2] ?? match[3] ?? match[4] ?? '' : '';
  };
  for (const tag of metaTags) {
    const key = (getAttr(tag, 'property') || getAttr(tag, 'name') || '').toLowerCase();
    if (['og:image:secure_url', 'og:image:url', 'og:image', 'twitter:image', 'twitter:image:src', 'image'].includes(key)) {
      pushUrl(getAttr(tag, 'content'));
    } else if (key === 'og:site_name' && !siteName) {
      siteName = decodeEntities(getAttr(tag, 'content')).trim();
    } else if (key === 'twitter:site' && !siteName) {
      siteName = decodeEntities(getAttr(tag, 'content')).trim();
    }
  }
  const linkTags = scope.match(/<link\b[^>]*>/gi) || [];
  for (const tag of linkTags) {
    const rel = getAttr(tag, 'rel').toLowerCase();
    if (rel === 'image_src') pushUrl(getAttr(tag, 'href'));
  }
  const credit = String(sourceLabel || siteName || hostnameOf(baseUrl) || '').trim().slice(0, 48);
  return {
    urls: urls.slice(0, 3),
    siteName: siteName.slice(0, 60),
    credit,
  };
}

async function fetchHtml(url) {
  if (!/^https?:/i.test(String(url || ''))) return '';
  let res;
  try {
    res = await fetch(url, {
      headers: { ...BROWSER_HEADERS, Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5' },
      redirect: 'follow',
      signal: AbortSignal.timeout(HTML_TIMEOUT_MS),
    });
  } catch {
    return '';
  }
  if (!res.ok) return '';
  const contentType = res.headers.get('content-type') || '';
  if (contentType && !/html|xml|text\/plain/i.test(contentType)) return '';
  const reader = res.body?.getReader();
  if (!reader) return (await res.text().catch(() => '')).slice(0, MAX_HTML_BYTES);
  const chunks = [];
  let total = 0;
  try {
    while (total < MAX_HTML_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = Buffer.from(value);
      chunks.push(chunk);
      total += chunk.length;
    }
  } catch {
    // return what we have
  } finally {
    reader.cancel().catch(() => {});
  }
  return Buffer.concat(chunks).toString('utf8').slice(0, MAX_HTML_BYTES);
}

export async function collectMediaCandidates({ news = {}, research = [], max = 3 } = {}) {
  const candidates = [];
  const seen = new Set();
  const addCandidate = (url, credit, sourceUrl, priority) => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    candidates.push({ url, credit: String(credit || '').trim().slice(0, 48), sourceUrl: sourceUrl || '', priority });
  };

  const tasks = [];
  if (news.url) tasks.push({ url: news.url, credit: news.sourceLabel || '', kind: 'article' });
  for (const page of (research || []).slice(0, 3)) {
    if (page?.url) tasks.push({ url: page.url, credit: page.hostname || page.title || '', kind: 'research' });
  }

  const results = await Promise.all(
    tasks.map(async (task) => {
      const html = await fetchHtml(task.url);
      if (!html) return null;
      const parsed = extractOgImages(html, task.url, { sourceLabel: task.credit });
      return parsed.urls.map((imageUrl) => ({
        url: imageUrl,
        credit: parsed.credit || task.credit || hostnameOf(task.url),
        sourceUrl: task.url,
        priority: task.kind === 'article' ? 0 : 1,
      }));
    }),
  );
  const flat = results.flat().filter(Boolean);
  flat.sort((a, b) => a.priority - b.priority);
  for (const item of flat) addCandidate(item.url, item.credit, item.sourceUrl, item.priority);
  return candidates.slice(0, max);
}

async function fetchImageBuffer(url) {
  if (!/^https?:/i.test(String(url || ''))) throw new Error('Invalid image URL');
  let res;
  try {
    res = await fetch(url, {
      headers: { ...BROWSER_HEADERS, Accept: 'image/avif,image/webp,image/png,image/jpeg,image/*;q=0.8' },
      redirect: 'follow',
      signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS),
    });
  } catch (err) {
    throw new Error(`Image fetch failed: ${err.message}`);
  }
  if (!res.ok) throw new Error(`Image fetch failed (${res.status})`);
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const contentLength = Number(res.headers.get('content-length') || 0);
  if (contentLength > MAX_IMAGE_BYTES) throw new Error('Image is too large');
  if (contentType && !contentType.startsWith('image/')) throw new Error(`Not an image (${contentType})`);
  if (contentType.includes('svg')) throw new Error('SVG images are not supported');
  // Stream so a response without Content-Length cannot fill memory.
  const chunks = [];
  let total = 0;
  for await (const chunk of res.body || []) {
    total += chunk.length;
    if (total > MAX_IMAGE_BYTES) throw new Error('Image is too large');
    chunks.push(chunk);
  }
  if (!total) throw new Error('Empty image');
  return Buffer.concat(chunks);
}

export async function prepareSceneImages(candidates, projectDir, { max = 3 } = {}) {
  const imagesDir = path.join(projectDir, 'assets', 'images');
  await fs.mkdir(imagesDir, { recursive: true });
  const results = [];
  for (const candidate of (candidates || []).slice(0, max)) {
    const index = results.length;
    const rawFile = path.join(imagesDir, `.raw-${index}`);
    const outFile = path.join(imagesDir, `media-${index}.jpg`);
    try {
      const buffer = await fetchImageBuffer(candidate.url);
      await fs.writeFile(rawFile, buffer);
      await runCommand(
        resolveTool('ffmpegBin'),
        [
          '-y',
          '-i',
          rawFile,
          '-vf',
          'scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920',
          '-frames:v',
          '1',
          '-q:v',
          '3',
          outFile,
        ],
        { timeoutMs: 30000 },
      );
      const stat = await fs.stat(outFile);
      if (stat.size < 2000) throw new Error('Converted image is too small');
      results.push({
        src: `assets/images/media-${index}.jpg`,
        srcFile: outFile,
        credit: candidate.credit || hostnameOf(candidate.sourceUrl || candidate.url) || '',
        pageUrl: candidate.sourceUrl || '',
        sourceUrl: candidate.url,
      });
    } catch {
      // skip missing or incompatible images
    } finally {
      await fs.rm(rawFile, { force: true }).catch(() => {});
    }
  }
  return results;
}

export async function fetchArticleMedia({ news, research, projectDir, max = 3 }) {
  const candidates = await collectMediaCandidates({ news, research, max });
  if (!candidates.length) return [];
  return prepareSceneImages(candidates, projectDir, { max });
}

export function assignSceneMedia(timeline, images) {
  if (!Array.isArray(images) || !images.length) return timeline;
  const mainImage = images[0];
  const middleImages = images.slice(1);
  const lastIndex = timeline.length - 1;
  for (const item of timeline) {
    if (item.index === 0 || item.index === lastIndex) {
      item.media = mainImage;
    } else if (middleImages.length) {
      item.media = middleImages[(item.index - 1) % middleImages.length];
    }
  }
  return timeline;
}
