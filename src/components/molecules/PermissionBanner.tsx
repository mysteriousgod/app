import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, spacing } from '../../theme';
import { Button } from '../atoms/Button';
import { Text } from '../atoms/Text';
import { type AppPermissionsStatus, permissionService } from '../../services/permissionService';

function BellIcon({ color = colors.primary, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 8A6 6 0 0 0 6 8C6 15 3 17 3 17H21S18 15 18 8Z"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M13.73 21A2 2 0 0 1 10.27 21"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function CheckIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path d="M20 6L9 17L4 12" stroke={colors.success} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export const PermissionBanner: React.FC = () => {
  const [permissions, setPermissions] = useState<AppPermissionsStatus | null>(null);
  const [isRequesting, setIsRequesting] = useState(false);

  const refreshPermissions = async () => {
    const status = await permissionService.checkPermissions();
    setPermissions(status);
  };

  useEffect(() => {
    void refreshPermissions();
  }, []);

  if (!permissions) return null;

  if (permissions.hasNotificationPermission && permissions.isIgnoringBatteryOptimizations) {
    return (
      <View style={styles.successPill}>
        <CheckIcon />
        <Text variant="caption" style={styles.successText}>
          Background Audio & Exact Alarms Fully Armed
        </Text>
      </View>
    );
  }

  const handleAllowNotification = async () => {
    setIsRequesting(true);
    try {
      await permissionService.requestNotificationPermission();
      await refreshPermissions();
    } finally {
      setIsRequesting(false);
    }
  };

  const handleAllowBattery = async () => {
    await permissionService.requestBatteryOptimization();
    setTimeout(() => {
      void refreshPermissions();
    }, 1500);
  };

  return (
    <View style={styles.banner}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <BellIcon />
        </View>
        <View style={styles.textContainer}>
          <Text variant="h4" style={styles.title}>
            Enable Background Playback
          </Text>
          <Text variant="caption" color="secondary">
            {!permissions.hasNotificationPermission
              ? 'Allow notifications so repeating chimes trigger accurately on schedule when screen is off.'
              : 'Disable battery optimization to guarantee Android does not throttle timer alarms.'}
          </Text>
        </View>
      </View>
      <View style={styles.btnRow}>
        {!permissions.hasNotificationPermission ? (
          <Button
            title="Allow Notifications"
            size="small"
            variant="primary"
            loading={isRequesting}
            style={styles.actionBtn}
            onPress={() => {
              void handleAllowNotification();
            }}
          />
        ) : null}
        {!permissions.isIgnoringBatteryOptimizations ? (
          <Button
            title="Exempt Battery Saver"
            size="small"
            variant="outline"
            style={styles.actionBtn}
            onPress={() => {
              void handleAllowBattery();
            }}
          />
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    backgroundColor: 'rgba(0, 122, 255, 0.08)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 122, 255, 0.25)',
    padding: spacing.md,
    gap: spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(0, 122, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  btnRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  actionBtn: {
    flex: 1,
  },
  successPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
    backgroundColor: 'rgba(52, 199, 89, 0.1)',
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(52, 199, 89, 0.25)',
  },
  successText: {
    color: colors.success,
    fontWeight: '600',
    fontSize: 12,
  },
});
