import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { Button } from '../../src/components/atoms/Button';
import { Text } from '../../src/components/atoms/Text';
import { AudioFileInfo } from '../../src/components/molecules/AudioFileInfo';
import { IntervalPicker } from '../../src/components/molecules/IntervalPicker';
import { RepeatLimitPicker } from '../../src/components/molecules/RepeatLimitPicker';
import { VolumeSlider } from '../../src/components/molecules/VolumeSlider';
import { DEFAULT_SETTINGS } from '../../src/constants/repeater';
import { useRepeater } from '../../src/context/RepeaterContext';
import { type AppPermissionsStatus, permissionService } from '../../src/services/permissionService';
import { colors, spacing } from '../../src/theme';

function CheckIcon({ color = colors.success }: { color?: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path d="M20 6L9 17L4 12" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function AlertIcon({ color = colors.accent }: { color?: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" />
      <Path d="M12 8V12" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Circle cx="12" cy="16" r="1" fill={color} />
    </Svg>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const { isReady, settings, updateSettings, testPlay, removeAudio } = useRepeater();
  const [permissions, setPermissions] = useState<AppPermissionsStatus | null>(null);
  const [refreshingPermissions, setRefreshingPermissions] = useState(false);

  const fetchPermissions = async () => {
    setRefreshingPermissions(true);
    try {
      const p = await permissionService.checkPermissions();
      setPermissions(p);
    } finally {
      setRefreshingPermissions(false);
    }
  };

  useEffect(() => {
    void fetchPermissions();
  }, []);

  if (!isReady) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  const handleResetDefaults = () => {
    updateSettings({
      intervalSeconds: DEFAULT_SETTINGS.intervalSeconds,
      volume: DEFAULT_SETTINGS.volume,
      repeatLimit: DEFAULT_SETTINGS.repeatLimit,
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text variant="h2">Settings & Audio</Text>
          <Text variant="caption" color="secondary">
            Configure interval cadence, repeat limit, volume and background reliability.
          </Text>
        </View>

        {/* 1. Android Background & Permissions Master Card */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text variant="h4" style={styles.sectionTitle}>
              Background Reliability & Alarms
            </Text>
            <TouchableOpacity onPress={fetchPermissions} activeOpacity={0.6}>
              <Text variant="caption" color="primary" style={styles.refreshText}>
                {refreshingPermissions ? 'Checking...' : 'Refresh'}
              </Text>
            </TouchableOpacity>
          </View>
          <Text variant="caption" color="secondary" style={styles.sectionDesc}>
            To guarantee audio repeats accurately when your screen is locked or the app is closed:
          </Text>

          <View style={styles.checklist}>
            {/* Notification Permission */}
            <View style={styles.checkItem}>
              <View style={styles.checkItemIcon}>
                {permissions?.hasNotificationPermission ? <CheckIcon /> : <AlertIcon />}
              </View>
              <View style={styles.checkItemTextCol}>
                <Text variant="bodySmall" style={styles.checkItemTitle}>
                  Notifications & Controls
                </Text>
                <Text variant="caption" color="secondary">
                  {permissions?.hasNotificationPermission
                    ? 'Granted — background controls active'
                    : 'Needed for foreground playback status & chime alert'}
                </Text>
              </View>
              {!permissions?.hasNotificationPermission ? (
                <Button
                  title="Allow"
                  size="small"
                  variant="primary"
                  onPress={async () => {
                    await permissionService.requestNotificationPermission();
                    await fetchPermissions();
                  }}
                />
              ) : (
                <View style={styles.grantedBadge}>
                  <Text variant="caption" style={styles.grantedText}>
                    Active
                  </Text>
                </View>
              )}
            </View>

            {/* Exact Alarm Permission */}
            <View style={styles.checkItem}>
              <View style={styles.checkItemIcon}>
                {permissions?.canScheduleExactAlarms ? <CheckIcon /> : <AlertIcon />}
              </View>
              <View style={styles.checkItemTextCol}>
                <Text variant="bodySmall" style={styles.checkItemTitle}>
                  Exact Alarm Clock
                </Text>
                <Text variant="caption" color="secondary">
                  {permissions?.canScheduleExactAlarms
                    ? 'Armed — bypasses deep Android Doze mode'
                    : 'Needed for precise second-level repeat alarms'}
                </Text>
              </View>
              {!permissions?.canScheduleExactAlarms ? (
                <Button
                  title="Enable"
                  size="small"
                  variant="outline"
                  onPress={async () => {
                    await permissionService.requestExactAlarmPermission();
                    setTimeout(() => {
                      void fetchPermissions();
                    }, 1500);
                  }}
                />
              ) : (
                <View style={styles.grantedBadge}>
                  <Text variant="caption" style={styles.grantedText}>
                    Active
                  </Text>
                </View>
              )}
            </View>

            {/* Battery Optimization */}
            <View style={styles.checkItem}>
              <View style={styles.checkItemIcon}>
                {permissions?.isIgnoringBatteryOptimizations ? <CheckIcon /> : <AlertIcon />}
              </View>
              <View style={styles.checkItemTextCol}>
                <Text variant="bodySmall" style={styles.checkItemTitle}>
                  Battery Saver Exemption
                </Text>
                <Text variant="caption" color="secondary">
                  {permissions?.isIgnoringBatteryOptimizations
                    ? 'Exempted — background process protected'
                    : 'Prevents aggressive OEM battery managers from stopping audio'}
                </Text>
              </View>
              {!permissions?.isIgnoringBatteryOptimizations ? (
                <Button
                  title="Exempt"
                  size="small"
                  variant="outline"
                  onPress={async () => {
                    await permissionService.requestBatteryOptimization();
                    setTimeout(() => {
                      void fetchPermissions();
                    }, 1500);
                  }}
                />
              ) : (
                <View style={styles.grantedBadge}>
                  <Text variant="caption" style={styles.grantedText}>
                    Active
                  </Text>
                </View>
              )}
            </View>
          </View>

          <TouchableOpacity
            style={styles.systemDetailsLink}
            onPress={() => {
              void permissionService.openAppSettings();
            }}
            activeOpacity={0.7}
          >
            <Text variant="caption" color="primary">
              Open Full Android App System Settings →
            </Text>
          </TouchableOpacity>
        </View>

        {/* 2. Repeat Interval Cadence */}
        <Section title="Repeat Interval">
          <IntervalPicker
            valueSeconds={settings.intervalSeconds}
            onChange={(intervalSeconds) => updateSettings({ intervalSeconds })}
          />
        </Section>

        {/* 3. Playback Count Limit */}
        <Section title="Playback Limit">
          <RepeatLimitPicker
            value={settings.repeatLimit}
            onChange={(repeatLimit) => updateSettings({ repeatLimit })}
          />
        </Section>

        {/* 4. Volume Output */}
        <Section title="Audio Volume">
          <VolumeSlider
            value={settings.volume}
            onChange={(volume) => updateSettings({ volume })}
            showPresets={true}
          />
        </Section>

        {/* 5. Sound Profile Card */}
        <View style={styles.section}>
          <Text variant="h4" style={styles.sectionTitle}>
            Current Audio Sound
          </Text>
          <AudioFileInfo
            name={settings.audioName}
            audioType={settings.audioType}
            onChoose={() => router.push('/upload')}
            onPreview={testPlay}
            onRemove={() => {
              void removeAudio();
            }}
          />
        </View>

        {/* 6. Quick Reset Defaults Button */}
        <Button
          title="Reset All Settings to Defaults"
          variant="ghost"
          size="small"
          textStyle={{ color: colors.textSecondary }}
          onPress={handleResetDefaults}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

interface SectionProps {
  title: string;
  children: React.ReactNode;
}

const Section: React.FC<SectionProps> = ({ title, children }) => (
  <View style={styles.section}>
    <Text variant="h4" style={styles.sectionTitle}>
      {title}
    </Text>
    {children}
  </View>
);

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
    gap: 4,
    marginVertical: spacing.xs,
  },
  section: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
    gap: spacing.sm,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sectionDesc: {
    marginTop: -2,
    marginBottom: spacing.xs,
    fontSize: 13,
  },
  refreshText: {
    fontWeight: '600',
  },
  checklist: {
    gap: spacing.sm,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.white,
    padding: spacing.sm + 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  checkItemIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.backgroundTertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkItemTextCol: {
    flex: 1,
    gap: 2,
  },
  checkItemTitle: {
    fontWeight: '600',
  },
  grantedBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(52, 199, 89, 0.12)',
  },
  grantedText: {
    color: colors.success,
    fontWeight: '700',
    fontSize: 11,
  },
  systemDetailsLink: {
    alignSelf: 'center',
    paddingVertical: spacing.xs,
    marginTop: spacing.xs,
  },
});
