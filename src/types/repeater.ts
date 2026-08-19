// Domain types for the audio repeater feature.

export type AudioType = 'file' | 'tone';

export interface BuiltinTone {
  id: string;
  name: string;
  description: string;
  frequency: number;
  durationMs: number;
  pulseCount?: number;
}

/** User-adjustable configuration, persisted across app launches. */
export interface RepeaterSettings {
  /** Repeat interval in whole seconds (e.g. 300 = every 5 minutes). */
  intervalSeconds: number;
  /** Playback volume from 0 to 1. */
  volume: number;
  /** How many times the audio may play before auto-stopping. `null` means unlimited. */
  repeatLimit: number | null;
  /** Active audio mode: custom file uploaded or built-in generator tone. */
  audioType: AudioType;
  /** Selected built-in tone ID. */
  selectedToneId: string;
  /** Local URI of custom audio file if uploaded. */
  customAudioUri: string | null;
  /** Display name of custom audio file. */
  customAudioName: string | null;
  /** Effective sound URI for playback engine. */
  audioUri: string | null;
  /** Display name of current audio source for UI. */
  audioName: string | null;
}

/** Lifecycle state of the repeater engine. */
export type RepeaterStatus = 'idle' | 'running' | 'paused' | 'finished';

/** A quick-select interval preset shown as a chip in settings. */
export interface IntervalPreset {
  label: string;
  seconds: number;
}

