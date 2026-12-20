import path from 'node:path';
import { runCommand } from './proc.js';
import {
  listVoices,
  getVoicePreview,
  synthesizeSpeech,
  synthesizeSpeechDetailed,
  cloneVoice,
  resolveVoice,
  getTtsInfo,
  getTtsCatalog,
  decodeReferenceAudio,
  TTS_CATALOG,
  resolveTtsConfig,
} from './tts.js';

export {
  listVoices,
  getVoicePreview,
  synthesizeSpeech,
  synthesizeSpeechDetailed,
  cloneVoice,
  resolveVoice,
  getTtsInfo,
  getTtsCatalog,
  decodeReferenceAudio,
  TTS_CATALOG,
  resolveTtsConfig,
};

export const TTS_MODEL = process.env.BL_TTS_MODEL || 'qwen-audio-3.1-tts-flash';

export async function probeAudioDuration(file) {
  const { stdout } = await runCommand(
    process.env.FFPROBE_BIN || 'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file],
    { timeoutMs: 30000 },
  );
  const duration = Number.parseFloat(stdout.trim());
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(`Unable to read audio duration: ${path.basename(file)}`);
  }
  return duration;
}
