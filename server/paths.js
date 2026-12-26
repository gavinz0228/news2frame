import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const APP_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

// Preserve the local git-clone and Docker layout (<repo>/data and <repo>/output)
// unless overridden via environment variables (used by the CLI bin and tests).
export const DATA_DIR = process.env.NEWS2FRAME_DATA_DIR
  ? path.resolve(process.env.NEWS2FRAME_DATA_DIR)
  : path.join(APP_ROOT, 'data');

export const OUTPUT_DIR = process.env.NEWS2FRAME_OUTPUT_DIR
  ? path.resolve(process.env.NEWS2FRAME_OUTPUT_DIR)
  : path.join(APP_ROOT, 'output');

export function getCacheDir() {
  if (process.env.NEWS2FRAME_CACHE_DIR) return path.resolve(process.env.NEWS2FRAME_CACHE_DIR);
  if (process.env.NEWS2FRAME_DATA_DIR) return path.join(path.resolve(process.env.NEWS2FRAME_DATA_DIR), 'cache');
  return path.join(DATA_DIR, 'cache');
}
