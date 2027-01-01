import path from 'node:path';
import { runCommand } from './proc.js';
import { resolveTool } from './settings.js';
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

export async function probeAudioDuration(file) {
  const { stdout } = await runCommand(
    resolveTool('ffprobeBin'),
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file],
    { timeoutMs: 30000 },
  );
  const duration = Number.parseFloat(stdout.trim());
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(`Unable to read audio duration: ${path.basename(file)}`);
  }
  return duration;
}
