import type { AudioPlayer } from 'expo-audio';

/**
 * Service encapsulating low-level audio playback actions using expo-audio.
 */
export async function playAudioSource(
  player: AudioPlayer,
  uri: string,
  volume: number,
  lastLoadedUriRef: { current: string | null },
): Promise<void> {
  try {
    if (lastLoadedUriRef.current !== uri) {
      lastLoadedUriRef.current = uri;
      player.replace(uri);
    } else {
      await player.seekTo(0);
    }
    player.volume = volume;
    player.play();
  } catch (error) {
    console.warn('Audio playback error:', error);
    throw error;
  }
}

export function pauseAudio(player: AudioPlayer): void {
  try {
    player.pause();
  } catch (error) {
    console.warn('Audio pause error:', error);
  }
}

export function stopAudio(player: AudioPlayer, lastLoadedUriRef?: { current: string | null }): void {
  try {
    player.pause();
    if (lastLoadedUriRef) {
      lastLoadedUriRef.current = null;
    }
  } catch (error) {
    console.warn('Audio stop error:', error);
  }
}

export function updateAudioVolume(player: AudioPlayer, volume: number): void {
  try {
    player.volume = Math.max(0, Math.min(1, volume));
  } catch (error) {
    console.warn('Audio volume update error:', error);
  }
}
