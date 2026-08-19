import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { Button } from '../src/components/atoms/Button';
import { Text } from '../src/components/atoms/Text';
import { BUILTIN_TONES } from '../src/constants/repeater';
import { useRepeater } from '../src/context/RepeaterContext';
import { pickAndStoreAudioFile } from '../src/services/audioFileService';
import { nativeRepeater } from '../src/services/nativeRepeaterService';
import { getOrGenerateToneFile } from '../src/services/toneGeneratorService';
import { colors, spacing } from '../src/theme';
import type { BuiltinTone } from '../src/types/repeater';

function PlayIcon({ color = colors.primary, size = 16 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M5 3L19 12L5 21V3Z" fill={color} />
    </Svg>
  );
}

function MusicFileIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path d="M9 18V5l12-2v13" stroke={colors.secondary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="6" cy="18" r="3" fill={colors.secondary} />
      <Circle cx="18" cy="16" r="3" fill={colors.secondary} />
    </Svg>
  );
}

export default function UploadScreen() {
  const router = useRouter();
  const { settings, selectTone, selectCustomAudio } = useRepeater();
  const [isPicking, setIsPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewingToneId, setPreviewingToneId] = useState<string | null>(null);

  const handlePickFile = async () => {
    setIsPicking(true);
    setError(null);
    try {
      const file = await pickAndStoreAudioFile();
      if (file) {
        selectCustomAudio(file.uri, file.name);
        router.back();
      }
    } catch {
      setError('Could not read that audio file. Try a different format (MP3, WAV, M4A).');
    } finally {
      setIsPicking(false);
    }
  };

  const handleSelectTone = async (toneId: string) => {
    await selectTone(toneId);
    router.back();
  };

  const handlePreviewTone = async (tone: BuiltinTone) => {
    try {
      setPreviewingToneId(tone.id);
      const uri = await getOrGenerateToneFile(tone);
      if (nativeRepeater.isAvailable()) {
        await nativeRepeater.testPlay(uri, settings.volume);
      }
    } catch (e) {
      console.warn('Error previewing tone:', e);
    } finally {
      setTimeout(() => {
        setPreviewingToneId(null);
      }, tone.durationMs + 150);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Built-in Tone Generator Section */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text variant="h3">Built-in Synthesized Tones</Text>
            <Text variant="bodySmall" color="secondary" style={styles.description}>
              High-clarity tones generated on-device. Works offline with zero battery drain.
            </Text>
          </View>

          <View style={styles.toneList}>
            {BUILTIN_TONES.map((tone) => {
              const isSelected =
                settings.audioType === 'tone' && settings.selectedToneId === tone.id;
              const isToneAuditioning = previewingToneId === tone.id;

              return (
                <View
                  key={tone.id}
                  style={[styles.toneCard, isSelected && styles.toneCardSelected]}
                >
                  <TouchableOpacity
                    style={styles.toneSelectArea}
                    onPress={() => {
                      void handleSelectTone(tone.id);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.toneInfo}>
                      <View style={styles.toneNameRow}>
                        <Text variant="body" style={[styles.toneTitle, isSelected && styles.selectedTitle]}>
                          {tone.name}
                        </Text>
                        <View style={[styles.freqChip, isSelected && styles.freqChipSelected]}>
                          <Text
                            variant="caption"
                            style={[styles.freqText, isSelected && styles.freqTextSelected]}
                          >
                            {tone.frequency} Hz
                          </Text>
                        </View>
                      </View>
                      <Text
                        variant="caption"
                        color={isSelected ? 'inverse' : 'secondary'}
                        style={styles.toneDesc}
                      >
                        {tone.description}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  {/* In-line Audio Preview Button */}
                  <TouchableOpacity
                    style={[
                      styles.previewBtn,
                      isSelected && styles.previewBtnSelected,
                      isToneAuditioning && styles.previewBtnPlaying,
                    ]}
                    onPress={() => {
                      void handlePreviewTone(tone);
                    }}
                    activeOpacity={0.6}
                    accessibilityLabel={`Preview ${tone.name}`}
                  >
                    {isToneAuditioning ? (
                      <ActivityIndicator
                        size="small"
                        color={isSelected ? colors.white : colors.primary}
                      />
                    ) : (
                      <PlayIcon
                        color={isSelected ? colors.white : colors.primary}
                        size={14}
                      />
                    )}
                  </TouchableOpacity>

                  {isSelected && (
                    <View style={styles.activeCheckBadge}>
                      <Text variant="caption" style={styles.activeCheckText}>
                        Selected
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        </View>

        {/* Custom Audio File Upload Section */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text variant="h3">Custom Device Audio</Text>
            <Text variant="bodySmall" color="secondary" style={styles.description}>
              Import any MP3, WAV, AAC, M4A, or OGG file from your internal device storage.
            </Text>
          </View>

          {settings.audioType === 'file' && settings.customAudioName ? (
            <View style={styles.currentFileCard}>
              <MusicFileIcon />
              <View style={styles.currentFileCol}>
                <Text variant="caption" color="secondary">
                  Currently Loaded File:
                </Text>
                <Text variant="bodySmall" style={styles.currentFileName} numberOfLines={1}>
                  {settings.customAudioName}
                </Text>
              </View>
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorBox}>
              <Text variant="bodySmall" color="error">
                {error}
              </Text>
            </View>
          ) : null}

          <Button
            title={
              settings.audioType === 'file'
                ? 'Replace with Another Audio File'
                : 'Choose Audio File From Device'
            }
            variant={settings.audioType === 'file' ? 'secondary' : 'primary'}
            size="large"
            fullWidth
            loading={isPicking}
            onPress={() => {
              void handlePickFile();
            }}
          />
        </View>

        <Text variant="caption" color="tertiary" style={styles.formatsNote}>
          Supported audio codecs: MP3 · WAV · AAC · M4A · OGG
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md + 2,
    gap: spacing.md,
    paddingBottom: spacing.xl4 + 30,
  },
  card: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
    gap: spacing.md,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  cardHeader: {
    gap: 2,
  },
  description: {
    fontSize: 13,
  },
  toneList: {
    gap: spacing.sm,
  },
  toneCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm + 2,
    gap: spacing.sm,
  },
  toneCardSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  toneSelectArea: {
    flex: 1,
  },
  toneInfo: {
    gap: 2,
  },
  toneNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  toneTitle: {
    fontWeight: '600',
    fontSize: 15,
    color: colors.textPrimary,
  },
  selectedTitle: {
    color: colors.white,
  },
  freqChip: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: colors.backgroundTertiary,
  },
  freqChipSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  freqText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  freqTextSelected: {
    color: colors.white,
  },
  toneDesc: {
    fontSize: 12,
  },
  previewBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewBtnSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  previewBtnPlaying: {
    backgroundColor: 'rgba(0, 122, 255, 0.2)',
  },
  activeCheckBadge: {
    backgroundColor: colors.white,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 6,
  },
  activeCheckText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 11,
  },
  currentFileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  currentFileCol: {
    flex: 1,
    gap: 2,
  },
  currentFileName: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  errorBox: {
    backgroundColor: 'rgba(255, 59, 48, 0.08)',
    borderRadius: 8,
    padding: spacing.sm + 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 48, 0.25)',
  },
  formatsNote: {
    textAlign: 'center',
    marginTop: spacing.xs,
  },
});