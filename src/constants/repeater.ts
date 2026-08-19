import type { BuiltinTone, IntervalPreset, RepeaterSettings } from '../types/repeater';

// Hard bounds keep the timer engine and inputs sane without extra validation UI.
export const MIN_INTERVAL_SECONDS = 10;
export const MAX_INTERVAL_SECONDS = 24 * 60 * 60; // one day
export const MAX_REPEAT_LIMIT = 999;

/** Built-in beep/tone options generated mathematically in-app. */
export const BUILTIN_TONES: BuiltinTone[] = [
  {
    id: 'beep_standard',
    name: 'Temple Chime & Bell',
    description: '800 Hz resonant harmonic chime (0.8s)',
    frequency: 800,
    durationMs: 800,
    pulseCount: 1,
  },
  {
    id: 'chime_high',
    name: 'High Crystal Bell',
    description: '1200 Hz bright clear chime (0.7s)',
    frequency: 1200,
    durationMs: 700,
    pulseCount: 1,
  },
  {
    id: 'bell_gentle',
    name: 'Gentle Warm Tone',
    description: '528 Hz positive frequency chime (0.9s)',
    frequency: 528,
    durationMs: 900,
    pulseCount: 1,
  },
  {
    id: 'double_beep',
    name: 'Double Alert Pulse',
    description: 'Two loud 1000 Hz alert pulses (0.8s)',
    frequency: 1000,
    durationMs: 750,
    pulseCount: 2,
  },
  {
    id: 'triple_ping',
    name: 'Triple Ping Melody',
    description: 'Three rapid crisp high pings (0.8s)',
    frequency: 1400,
    durationMs: 750,
    pulseCount: 3,
  },
  {
    id: 'zen_gong',
    name: 'Zen Deep Gong',
    description: '220 Hz deep resonant Tibetan tone (1.2s)',
    frequency: 220,
    durationMs: 1200,
    pulseCount: 1,
  },
  {
    id: 'crystal_bell',
    name: 'Clear Alarm Strobe',
    description: '1760 Hz high piercing alert chime (0.6s)',
    frequency: 1760,
    durationMs: 600,
    pulseCount: 2,
  },
];

/** Quick-select chips covering common repeat cadences, including 5h, 6h, 8h, and 24h alarms. */
export const INTERVAL_PRESETS: IntervalPreset[] = [
  { label: '30s', seconds: 30 },
  { label: '1m', seconds: 60 },
  { label: '5m', seconds: 300 },
  { label: '15m', seconds: 900 },
  { label: '30m', seconds: 1800 },
  { label: '1h', seconds: 3600 },
  { label: '2h', seconds: 7200 },
  { label: '5h', seconds: 5 * 3600 },
  { label: '6h', seconds: 6 * 3600 },
  { label: '8h', seconds: 8 * 3600 },
  { label: '12h', seconds: 12 * 3600 },
  { label: '24h', seconds: 24 * 3600 },
];

/** Sensible first-run values so the app is usable out of the box with a built-in tone. */
export const DEFAULT_SETTINGS: RepeaterSettings = {
  intervalSeconds: 300, // every 5 minutes
  volume: 1.0, // 100% full volume
  repeatLimit: null, // unlimited
  audioType: 'tone',
  selectedToneId: 'beep_standard',
  customAudioUri: null,
  customAudioName: null,
  audioUri: null,
  audioName: 'Temple Chime & Bell (800 Hz)',
};

