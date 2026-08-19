import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';

function getAudioDir(): Directory {
  return new Directory(Paths.document, 'audio');
}

export interface StoredAudioFile {
  uri: string;
  name: string;
  sizeBytes: number | null;
}

/**
 * Opens the system picker filtered to audio files and stores the selection in
 * the app's document directory. Returns `null` when the user cancels.
 */
export async function pickAndStoreAudioFile(): Promise<StoredAudioFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'audio/*',
    copyToCacheDirectory: true, // gives us a readable local URI on all platforms
  });

  if (result.canceled || result.assets.length === 0) return null;

  const asset = result.assets[0];

  if (Platform.OS === 'web') {
    return {
      uri: asset.uri,
      name: asset.name,
      sizeBytes: asset.size ?? null,
    };
  }

  await ensureAudioDir();

  const destination = new File(getAudioDir(), sanitizeFileName(asset.name));
  // Overwrite so re-picking the same file name never throws.
  await new File(asset.uri).copy(destination, { overwrite: true });

  return {
    uri: destination.uri,
    name: asset.name,
    sizeBytes: asset.size ?? null,
  };
}

/** Removes a stored audio file from disk; missing files are ignored. */
export async function deleteStoredAudioFile(uri: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const file = new File(uri);
    if (file.exists) await file.delete();
  } catch {
    // Deleting is best-effort — a stale entry in settings is harmless.
  }
}

/** Checks whether the persisted audio file still exists on disk. */
export function storedAudioFileExists(uri: string): boolean {
  if (Platform.OS === 'web') return Boolean(uri);
  try {
    return new File(uri).exists;
  } catch {
    return false;
  }
}

async function ensureAudioDir(): Promise<void> {
  if (Platform.OS === 'web') return;
  const audioDir = getAudioDir();
  if (!audioDir.exists) audioDir.create();
}

function sanitizeFileName(name: string): string {
  // Keep the extension, drop characters that are awkward in file paths.
  const dotIndex = name.lastIndexOf('.');
  const base = dotIndex > 0 ? name.slice(0, dotIndex) : name;
  const ext = dotIndex > 0 ? name.slice(dotIndex) : '';
  return `${base.replace(/[\\/:*?"<>|]/g, '_')}${ext}`.slice(0, 120);
}

