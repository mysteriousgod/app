import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import type { RepeaterStatus } from '../types/repeater';

export interface NativeRepeaterState {
  status: RepeaterStatus;
  intervalSeconds: number;
  repeatLimit: number | null;
  audioUri: string | null;
  audioName: string | null;
  volume: number;
  playsCompleted: number;
  timeRemainingMs: number;
  nextTriggerTimestamp: number;
}

export interface NativeTickPayload {
  timeRemainingMs: number;
  playsCompleted: number;
}

export interface NativePlayPayload {
  playsCompleted: number;
}

export interface NativeFinishPayload {
  playsCompleted: number;
}

const NativeModule = NativeModules.AudioRepeaterModule;
const isNativeAvailable = Platform.OS === 'android' && Boolean(NativeModule);

const eventEmitter = isNativeAvailable ? new NativeEventEmitter(NativeModule) : null;

export const nativeRepeater = {
  isAvailable(): boolean {
    return isNativeAvailable;
  },

  async start(
    intervalSeconds: number,
    repeatLimit: number | null,
    audioUri: string | null,
    volume: number,
    audioName: string | null,
  ): Promise<boolean> {
    if (!isNativeAvailable) return false;
    try {
      return await NativeModule.startRepeater(
        intervalSeconds,
        repeatLimit ?? -1,
        audioUri,
        volume,
        audioName ?? 'Repeater Sound',
      );
    } catch (e) {
      console.warn('Native startRepeater error:', e);
      return false;
    }
  },

  async setVolume(volume: number): Promise<boolean> {
    if (!isNativeAvailable) return false;
    try {
      return await NativeModule.setVolume(volume);
    } catch (e) {
      console.warn('Native setVolume error:', e);
      return false;
    }
  },

  async pause(): Promise<boolean> {
    if (!isNativeAvailable) return false;
    try {
      return await NativeModule.pauseRepeater();
    } catch (e) {
      console.warn('Native pauseRepeater error:', e);
      return false;
    }
  },

  async resume(): Promise<boolean> {
    if (!isNativeAvailable) return false;
    try {
      return await NativeModule.resumeRepeater();
    } catch (e) {
      console.warn('Native resumeRepeater error:', e);
      return false;
    }
  },

  async stop(): Promise<boolean> {
    if (!isNativeAvailable) return false;
    try {
      return await NativeModule.stopRepeater();
    } catch (e) {
      console.warn('Native stopRepeater error:', e);
      return false;
    }
  },

  async testPlay(audioUri: string, volume: number): Promise<boolean> {
    if (!isNativeAvailable) return false;
    try {
      return await NativeModule.testPlay(audioUri, volume);
    } catch (e) {
      console.warn('Native testPlay error:', e);
      return false;
    }
  },

  async getState(): Promise<NativeRepeaterState | null> {
    if (!isNativeAvailable) return null;
    try {
      const state = await NativeModule.getRepeaterState();
      return {
        status: (state.status as RepeaterStatus) || 'idle',
        intervalSeconds: Number(state.intervalSeconds) || 10,
        repeatLimit: state.repeatLimit != null && state.repeatLimit > 0 ? Number(state.repeatLimit) : null,
        audioUri: state.audioUri ?? null,
        audioName: state.audioName ?? null,
        volume: typeof state.volume === 'number' ? state.volume : 1.0,
        playsCompleted: Number(state.playsCompleted) || 0,
        timeRemainingMs: Number(state.timeRemainingMs) || 0,
        nextTriggerTimestamp: Number(state.nextTriggerTimestamp) || 0,
      };
    } catch (e) {
      console.warn('Native getRepeaterState error:', e);
      return null;
    }
  },

  onTick(listener: (data: NativeTickPayload) => void) {
    if (!eventEmitter) return () => {};
    const sub = eventEmitter.addListener('onRepeaterTick', listener);
    return () => sub.remove();
  },

  onPlay(listener: (data: NativePlayPayload) => void) {
    if (!eventEmitter) return () => {};
    const sub = eventEmitter.addListener('onRepeaterPlay', listener);
    return () => sub.remove();
  },

  onFinish(listener: (data: NativeFinishPayload) => void) {
    if (!eventEmitter) return () => {};
    const sub = eventEmitter.addListener('onRepeaterFinish', listener);
    return () => sub.remove();
  },

  onStateChange(listener: (data: Partial<NativeRepeaterState>) => void) {
    if (!eventEmitter) return () => {};
    const sub = eventEmitter.addListener('onRepeaterStateChange', listener);
    return () => sub.remove();
  },
};
