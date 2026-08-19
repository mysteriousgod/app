import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS } from '../constants/repeater';
import type { RepeaterSettings } from '../types/repeater';

const SETTINGS_KEY = 'repeater.settings.v1';

/**
 * Loads persisted settings, merging over defaults so older or partial payloads
 * never leave a field undefined. Returns defaults when nothing is stored yet.
 */
export async function loadSettings(): Promise<RepeaterSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;

    const parsed = JSON.parse(raw) as Partial<RepeaterSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    // Corrupted storage should never block the app from starting.
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: RepeaterSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Persistence is best-effort; losing a settings write is not fatal.
  }
}
