import React from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Text } from '../../src/components/atoms/Text';
import { AudioFileInfo } from '../../src/components/molecules/AudioFileInfo';
import { PermissionBanner } from '../../src/components/molecules/PermissionBanner';
import { PlaybackControls } from '../../src/components/molecules/PlaybackControls';
import { TimerDisplay } from '../../src/components/molecules/TimerDisplay';
import { VolumeSlider } from '../../src/components/molecules/VolumeSlider';
import { useRepeater } from '../../src/context/RepeaterContext';
import { colors, spacing } from '../../src/theme';

const appLogo = require('../../assets/image.png');

function SettingsGearIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z"
        stroke={colors.textSecondary}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1Z"
        stroke={colors.textSecondary}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export default function TimerScreen() {
  const router = useRouter();
  const {
    isReady,
    settings,
    status,
    timeRemainingMs,
    intervalMs,
    playsCompleted,
    audioError,
    canStart,
    start,
    pause,
    resume,
    reset,
    testPlay,
    updateSettings,
    removeAudio,
  } = useRepeater();

  if (!isReady) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Brand & Action Header */}
        <View style={styles.header}>
          <View style={styles.brandGroup}>
            <Image source={appLogo} style={styles.brandLogo} resizeMode="contain" />
            <View style={styles.brandTextCol}>
              <Text variant="h3" style={styles.appName}>
                Vishvas Repeater
              </Text>
              <Text variant="caption" color="secondary">
                विश्वास · Exact Background Chimes & Alarms
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => router.push('/(tabs)/settings')}
            activeOpacity={0.7}
            accessibilityLabel="Open settings"
          >
            <SettingsGearIcon />
          </TouchableOpacity>
        </View>

        {/* Permission & Background Readiness Status */}
        <PermissionBanner />

        {audioError ? (
          <View style={styles.errorBanner}>
            <Text variant="bodySmall" color="error">
              {audioError}
            </Text>
          </View>
        ) : null}

        {/* Hero Countdown Timer Display */}
        <TimerDisplay
          timeRemainingMs={timeRemainingMs}
          intervalMs={intervalMs}
          status={status}
          playsCompleted={playsCompleted}
          repeatLimit={settings.repeatLimit}
        />

        {/* Transport Actions (Start / Stop) */}
        <PlaybackControls
          status={status}
          canStart={canStart}
          onStart={start}
          onReset={reset}
        />

        {/* Selected Audio Sound Card */}
        <AudioFileInfo
          name={settings.audioName}
          audioType={settings.audioType}
          onChoose={() => router.push('/upload')}
          onPreview={testPlay}
          onRemove={() => {
            void removeAudio();
          }}
        />

        {/* Quick Settings Panel */}
        <View style={styles.card}>
          <Text variant="h4" style={styles.cardTitle}>
            Quick Controls
          </Text>
          <VolumeSlider
            value={settings.volume}
            onChange={(volume) => updateSettings({ volume })}
            showPresets={true}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing.md + 2,
    gap: spacing.md,
    paddingBottom: spacing.xl4 + 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  brandLogo: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  brandTextCol: {
    flex: 1,
    gap: 1,
  },
  appName: {
    fontWeight: '700',
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    backgroundColor: 'rgba(255, 59, 48, 0.08)',
    borderRadius: 12,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 59, 48, 0.25)',
  },
  card: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
  },
  cardTitle: {
    marginBottom: spacing.sm,
    fontSize: 16,
  },
});
