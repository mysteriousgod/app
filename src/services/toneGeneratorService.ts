import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { BUILTIN_TONES } from '../constants/repeater';
import type { BuiltinTone } from '../types/repeater';

function getTonesDir(): Directory {
  return new Directory(Paths.document, 'tones');
}

/**
 * Ensures the tone file for the specified built-in tone exists on disk,
 * generating a clean 16-bit PCM WAV audio file (or Data URI on web).
 * Returns the URI suitable for playback with expo-audio or native MediaPlayer.
 */
export async function getOrGenerateToneFile(tone: BuiltinTone): Promise<string> {
  const bytes = generateWavBytes(tone.frequency, tone.durationMs, tone.pulseCount ?? 1);

  if (Platform.OS === 'web') {
    const base64 = uint8ArrayToBase64(bytes);
    return `data:audio/wav;base64,${base64}`;
  }

  await ensureTonesDir();
  const tonesDir = getTonesDir();
  const file = new File(tonesDir, `tone_v2_${tone.id}.wav`);

  if (!file.exists) {
    file.write(bytes);
  }
  return file.uri;
}

/** Finds a built-in tone by ID; falls back to standard beep. */
export function getToneById(id: string): BuiltinTone {
  return BUILTIN_TONES.find((t) => t.id === id) ?? BUILTIN_TONES[0];
}

async function ensureTonesDir(): Promise<void> {
  if (Platform.OS === 'web') return;
  const tonesDir = getTonesDir();
  if (!tonesDir.exists) {
    tonesDir.create();
  }
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let base64 = '';
  const len = bytes.length;

  for (let i = 0; i < len; i += 3) {
    const b1 = bytes[i];
    const b2 = i + 1 < len ? bytes[i + 1] : 0;
    const b3 = i + 2 < len ? bytes[i + 2] : 0;

    base64 += chars[b1 >> 2];
    base64 += chars[((b1 & 3) << 4) | (b2 >> 4)];
    base64 += i + 1 < len ? chars[((b2 & 15) << 2) | (b3 >> 6)] : '=';
    base64 += i + 2 < len ? chars[b3 & 63] : '=';
  }

  return base64;
}

/**
 * Mathematical synthesis of high-audibility 16-bit Mono PCM WAV audio data.
 * Uses multi-harmonic chime structure (fundamental + 2nd harmonic + 3rd harmonic)
 * with a fast attack and natural acoustic exponential decay to punch through room noise.
 */
function generateWavBytes(frequency: number, durationMs: number, pulseCount: number): Uint8Array {
  const sampleRate = 24000;
  const numSamplesPerPulse = Math.floor((durationMs / 1000) * sampleRate);
  const gapSamples = pulseCount > 1 ? Math.floor(0.1 * sampleRate) : 0; // 100ms silence gap between pulses
  const totalNumSamples = numSamplesPerPulse * pulseCount + gapSamples * (pulseCount - 1);
  const dataSize = totalNumSamples * 2; // 2 bytes per 16-bit sample
  const buffer = new Uint8Array(44 + dataSize);
  const view = new DataView(buffer.buffer);

  // 1. Write RIFF WAV Header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  view.setUint16(22, 1, true); // NumChannels (1 for Mono)
  view.setUint32(24, sampleRate, true); // SampleRate
  view.setUint32(28, sampleRate * 2, true); // ByteRate (SampleRate * NumChannels * 2)
  view.setUint16(32, 2, true); // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // 2. Generate Audio Samples
  let sampleOffset = 0;
  const attackSamples = Math.min(240, Math.floor(sampleRate * 0.01)); // 10ms fast crisp attack

  for (let p = 0; p < pulseCount; p++) {
    for (let i = 0; i < numSamplesPerPulse; i++) {
      const t = i / sampleRate;
      const progress = i / numSamplesPerPulse;

      // Rich harmonic spectrum for high visibility on tiny phone speakers
      const fundamental = Math.sin(2 * Math.PI * frequency * t) * 0.7;
      const secondHarmonic = Math.sin(2 * Math.PI * (frequency * 2) * t) * 0.22;
      const thirdHarmonic = Math.sin(2 * Math.PI * (frequency * 3) * t) * 0.12;
      const fourthHarmonic = Math.sin(2 * Math.PI * (frequency * 4) * t) * 0.06;

      let wave = fundamental + secondHarmonic + thirdHarmonic + fourthHarmonic;

      // Envelope: Fast punchy attack + resonant bell-like exponential decay
      let envelope = 1.0;
      if (i < attackSamples) {
        envelope = i / attackSamples;
      } else {
        envelope = Math.exp(-2.2 * progress);
      }

      const amplitude = wave * envelope;

      // Full-scale 16-bit integer clamping (up to 32000 for maximum volume without distortion)
      const sample16 = Math.max(-32768, Math.min(32767, Math.floor(amplitude * 32000)));
      view.setInt16(44 + sampleOffset * 2, sample16, true);
      sampleOffset++;
    }

    // Insert silent gap between pulses if multi-pulse tone
    if (p < pulseCount - 1) {
      for (let g = 0; g < gapSamples; g++) {
        view.setInt16(44 + sampleOffset * 2, 0, true);
        sampleOffset++;
      }
    }
  }

  return buffer;
}

function writeString(view: DataView, offset: number, string: string): void {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

