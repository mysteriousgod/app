import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';

import { DEFAULT_SETTINGS } from '../constants/repeater';
import { deleteStoredAudioFile, storedAudioFileExists } from '../services/audioFileService';
import { pauseAudio, playAudioSource, stopAudio, updateAudioVolume } from '../services/audioService';
import { nativeRepeater } from '../services/nativeRepeaterService';
import { permissionService } from '../services/permissionService';
import { loadSettings, saveSettings } from '../services/storage';
import { getOrGenerateToneFile, getToneById } from '../services/toneGeneratorService';
import type { RepeaterSettings, RepeaterStatus } from '../types/repeater';

const TICK_MS = 250;

export interface UseAudioRepeaterReturn {
  isReady: boolean;
  settings: RepeaterSettings;
  updateSettings: (patch: Partial<RepeaterSettings>) => void;
  status: RepeaterStatus;
  timeRemainingMs: number;
  intervalMs: number;
  playsCompleted: number;
  isAudioPlaying: boolean;
  audioError: string | null;
  canStart: boolean;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  testPlay: () => void;
  removeAudio: () => Promise<void>;
  selectTone: (toneId: string) => Promise<void>;
  selectCustomAudio: (uri: string, name: string) => void;
}

export function useAudioRepeater(): UseAudioRepeaterReturn {
  const [settings, setSettings] = useState<RepeaterSettings>(DEFAULT_SETTINGS);
  const [status, setStatus] = useState<RepeaterStatus>('idle');
  const [timeRemainingMs, setTimeRemainingMs] = useState(DEFAULT_SETTINGS.intervalSeconds * 1000);
  const [playsCompleted, setPlaysCompleted] = useState(0);
  const [isReady, setIsReady] = useState(false);

  const isNative = nativeRepeater.isAvailable();

  // Fallback web/JS audio player
  const player = useAudioPlayer(null);
  const audioStatus = useAudioPlayerStatus(player);

  const endsAtRef = useRef<number | null>(null);
  const playsRef = useRef(0);
  const loadedUriRef = useRef<string | null>(null);
  const tickHandleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // Background playback permissions
  useEffect(() => {
    void setAudioModeAsync({ shouldPlayInBackground: true });
  }, []);

  // Sync volume across Native Service & JS fallback player
  useEffect(() => {
    if (isNative) {
      void nativeRepeater.setVolume(settings.volume);
    } else {
      updateAudioVolume(player, settings.volume);
    }
  }, [player, settings.volume, isNative]);

  // Sync settings & tone / custom file URI
  const syncAudioSource = useCallback(async (currentSettings: RepeaterSettings): Promise<RepeaterSettings> => {
    if (currentSettings.audioType === 'tone') {
      const tone = getToneById(currentSettings.selectedToneId);
      try {
        const toneUri = await getOrGenerateToneFile(tone);
        return {
          ...currentSettings,
          audioUri: toneUri,
          audioName: `${tone.name} (${tone.frequency} Hz)`,
        };
      } catch (err) {
        console.warn('Failed generating tone file:', err);
        return currentSettings;
      }
    } else {
      const fileExists = currentSettings.customAudioUri && storedAudioFileExists(currentSettings.customAudioUri);
      if (fileExists) {
        return {
          ...currentSettings,
          audioUri: currentSettings.customAudioUri,
          audioName: currentSettings.customAudioName ?? 'Custom Sound',
        };
      } else {
        const fallbackTone = getToneById('beep_standard');
        const fallbackUri = await getOrGenerateToneFile(fallbackTone);
        return {
          ...currentSettings,
          audioType: 'tone',
          selectedToneId: 'beep_standard',
          audioUri: fallbackUri,
          audioName: `${fallbackTone.name} (${fallbackTone.frequency} Hz)`,
        };
      }
    }
  }, []);

  // Initial load & state check
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const stored = await loadSettings();
      if (cancelled) return;

      const updated = await syncAudioSource(stored);
      if (cancelled) return;

      setSettings(updated);

      if (isNative) {
        const nativeState = await nativeRepeater.getState();
        if (nativeState && nativeState.status !== 'idle') {
          setStatus(nativeState.status);
          setPlaysCompleted(nativeState.playsCompleted);
          playsRef.current = nativeState.playsCompleted;
          setTimeRemainingMs(nativeState.timeRemainingMs);
          setIsReady(true);
          return;
        }
      }

      setTimeRemainingMs(updated.intervalSeconds * 1000);
      setIsReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, [syncAudioSource, isNative]);

  // Persist settings
  useEffect(() => {
    if (isReady) {
      void saveSettings(settings);
    }
  }, [settings, isReady]);

  const intervalMs = settings.intervalSeconds * 1000;

  // React on app state change (e.g. returning to foreground)
  useEffect(() => {
    const handleAppStateChange = async (nextState: AppStateStatus) => {
      if (nextState === 'active' && isNative) {
        const state = await nativeRepeater.getState();
        if (state) {
          setStatus(state.status);
          setPlaysCompleted(state.playsCompleted);
          playsRef.current = state.playsCompleted;
          setTimeRemainingMs(state.timeRemainingMs);
        }
      }
    };

    const sub = AppState.addEventListener('change', handleAppStateChange);
    return () => sub.remove();
  }, [isNative]);

  // Native event subscriptions
  useEffect(() => {
    if (!isNative) return;

    const unsubTick = nativeRepeater.onTick((data) => {
      setTimeRemainingMs(data.timeRemainingMs);
      setPlaysCompleted(data.playsCompleted);
      playsRef.current = data.playsCompleted;
    });

    const unsubPlay = nativeRepeater.onPlay((data) => {
      setPlaysCompleted(data.playsCompleted);
      playsRef.current = data.playsCompleted;
    });

    const unsubState = nativeRepeater.onStateChange((state) => {
      if (state.status) {
        setStatus(state.status);
      }
      if (typeof state.playsCompleted === 'number') {
        setPlaysCompleted(state.playsCompleted);
        playsRef.current = state.playsCompleted;
      }
      if (typeof state.timeRemainingMs === 'number') {
        setTimeRemainingMs(state.timeRemainingMs);
      }
    });

    const unsubFinish = nativeRepeater.onFinish((data) => {
      setStatus('finished');
      setPlaysCompleted(data.playsCompleted);
      playsRef.current = data.playsCompleted;
      setTimeRemainingMs(0);
    });

    return () => {
      unsubTick();
      unsubPlay();
      unsubState();
      unsubFinish();
    };
  }, [isNative]);

  // JS Fallback Timer
  const stopJsTick = useCallback(() => {
    if (tickHandleRef.current !== null) {
      clearInterval(tickHandleRef.current);
      tickHandleRef.current = null;
    }
  }, []);

  const triggerJsPlay = useCallback(async () => {
    const uri = settingsRef.current.audioUri;
    if (!uri) return;
    await playAudioSource(player, uri, settingsRef.current.volume, loadedUriRef);
  }, [player]);

  const startJsTick = useCallback(() => {
    stopJsTick();
    tickHandleRef.current = setInterval(() => {
      const endsAt = endsAtRef.current;
      if (endsAt === null) return;

      const remaining = endsAt - Date.now();
      if (remaining > TICK_MS) {
        setTimeRemainingMs(remaining);
        return;
      }

      void triggerJsPlay();
      playsRef.current += 1;
      setPlaysCompleted(playsRef.current);

      const current = settingsRef.current;
      if (current.repeatLimit !== null && playsRef.current >= current.repeatLimit) {
        stopJsTick();
        endsAtRef.current = null;
        setTimeRemainingMs(0);
        setStatus('finished');
      } else {
        endsAtRef.current = endsAt + current.intervalSeconds * 1000;
        setTimeRemainingMs(current.intervalSeconds * 1000);
      }
    }, TICK_MS);
  }, [stopJsTick, triggerJsPlay]);

  // Public control actions
  const start = useCallback(async () => {
    const current = settingsRef.current;
    if (!current.audioUri) return;

    if (isNative) {
      await permissionService.requestNotificationPermission();
      setStatus('running');
      setPlaysCompleted(0);
      playsRef.current = 0;
      setTimeRemainingMs(current.intervalSeconds * 1000);
      void nativeRepeater.start(
        current.intervalSeconds,
        current.repeatLimit,
        current.audioUri,
        current.volume,
        current.audioName,
      );
    } else {
      endsAtRef.current = Date.now() + current.intervalSeconds * 1000;
      playsRef.current = 0;
      setPlaysCompleted(0);
      setTimeRemainingMs(current.intervalSeconds * 1000);
      setStatus('running');
      startJsTick();
    }
  }, [isNative, startJsTick]);

  const pause = useCallback(() => {
    if (isNative) {
      void nativeRepeater.pause();
      setStatus('paused');
    } else {
      if (endsAtRef.current === null) return;
      setTimeRemainingMs(Math.max(0, endsAtRef.current - Date.now()));
      stopJsTick();
      pauseAudio(player);
      setStatus('paused');
    }
  }, [isNative, player, stopJsTick]);

  const resume = useCallback(() => {
    if (status !== 'paused') return;

    if (isNative) {
      void nativeRepeater.resume();
      setStatus('running');
    } else {
      endsAtRef.current = Date.now() + timeRemainingMs;
      setStatus('running');
      startJsTick();
    }
  }, [isNative, startJsTick, status, timeRemainingMs]);

  const reset = useCallback(() => {
    if (isNative) {
      void nativeRepeater.stop();
      setStatus('idle');
      playsRef.current = 0;
      setPlaysCompleted(0);
      setTimeRemainingMs(settingsRef.current.intervalSeconds * 1000);
    } else {
      stopJsTick();
      endsAtRef.current = null;
      stopAudio(player, loadedUriRef);
      playsRef.current = 0;
      setPlaysCompleted(0);
      setTimeRemainingMs(settingsRef.current.intervalSeconds * 1000);
      setStatus('idle');
    }
  }, [isNative, player, stopJsTick]);

  const testPlay = useCallback(() => {
    const current = settingsRef.current;
    if (!current.audioUri) return;

    if (isNative) {
      void nativeRepeater.testPlay(current.audioUri, current.volume);
    } else {
      void triggerJsPlay();
    }
  }, [isNative, triggerJsPlay]);

  const removeAudio = useCallback(async () => {
    const customUri = settingsRef.current.customAudioUri;
    reset();
    if (customUri) {
      await deleteStoredAudioFile(customUri);
    }
    const fallbackTone = getToneById('beep_standard');
    const fallbackUri = await getOrGenerateToneFile(fallbackTone);
    setSettings((prev) => ({
      ...prev,
      audioType: 'tone',
      selectedToneId: 'beep_standard',
      customAudioUri: null,
      customAudioName: null,
      audioUri: fallbackUri,
      audioName: `${fallbackTone.name} (${fallbackTone.frequency} Hz)`,
    }));
  }, [reset]);

  const selectTone = useCallback(async (toneId: string) => {
    const tone = getToneById(toneId);
    const uri = await getOrGenerateToneFile(tone);
    setSettings((prev) => ({
      ...prev,
      audioType: 'tone',
      selectedToneId: toneId,
      audioUri: uri,
      audioName: `${tone.name} (${tone.frequency} Hz)`,
    }));
  }, []);

  const selectCustomAudio = useCallback((uri: string, name: string) => {
    setSettings((prev) => ({
      ...prev,
      audioType: 'file',
      customAudioUri: uri,
      customAudioName: name,
      audioUri: uri,
      audioName: name,
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<RepeaterSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.intervalSeconds !== undefined && prev.intervalSeconds !== patch.intervalSeconds) {
        setTimeRemainingMs(patch.intervalSeconds * 1000);
      }
      return next;
    });
  }, []);

  useEffect(() => stopJsTick, [stopJsTick]);

  return {
    isReady,
    settings,
    updateSettings,
    status,
    timeRemainingMs,
    intervalMs,
    playsCompleted,
    isAudioPlaying: audioStatus?.playing ?? false,
    audioError: audioStatus?.error ?? null,
    canStart: Boolean(settings.audioUri),
    start,
    pause,
    resume,
    reset,
    testPlay,
    removeAudio,
    selectTone,
    selectCustomAudio,
  };
}
