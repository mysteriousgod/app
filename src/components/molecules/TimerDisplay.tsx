import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { colors, spacing } from '../../theme';
import type { RepeaterStatus } from '../../types/repeater';
import { formatDuration } from '../../utils/format';
import { Text } from '../atoms/Text';

interface TimerDisplayProps {
  timeRemainingMs: number;
  intervalMs: number;
  status: RepeaterStatus;
  playsCompleted?: number;
  repeatLimit?: number | null;
}

const SIZE = 270;
const STROKE_WIDTH = 14;
const RADIUS = (SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Circular countdown ring with the remaining time in the center. */
export const TimerDisplay: React.FC<TimerDisplayProps> = ({
  timeRemainingMs,
  intervalMs,
  status,
  playsCompleted = 0,
  repeatLimit = null,
}) => {
  // Guard against a zero interval while settings are still loading.
  const fraction = intervalMs > 0 ? Math.min(1, Math.max(0, timeRemainingMs / intervalMs)) : 0;
  const dashOffset = CIRCUMFERENCE * (1 - fraction);
  const ringColor = getRingColor(status);

  return (
    <View style={styles.container}>
      <View style={styles.ringWrapper}>
        <Svg width={SIZE} height={SIZE}>
          <Defs>
            <LinearGradient id="activeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={colors.primaryLight} />
              <Stop offset="100%" stopColor={colors.primary} />
            </LinearGradient>
            <LinearGradient id="pausedGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={colors.accentLight} />
              <Stop offset="100%" stopColor={colors.accent} />
            </LinearGradient>
            <LinearGradient id="finishedGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={colors.success} />
              <Stop offset="100%" stopColor="#28A745" />
            </LinearGradient>
          </Defs>

          {/* Background outer track */}
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke={colors.gray200}
            strokeWidth={STROKE_WIDTH}
            fill="none"
            opacity={0.7}
          />

          {/* Inner subtle decorative ring */}
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS - 16}
            stroke={colors.borderLight}
            strokeWidth={1}
            strokeDasharray="4 4"
            fill="none"
          />

          {/* Progress: starts at 12 o'clock and drains clockwise */}
          <Circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            stroke={
              status === 'running'
                ? 'url(#activeGrad)'
                : status === 'paused'
                ? 'url(#pausedGrad)'
                : status === 'finished'
                ? 'url(#finishedGrad)'
                : colors.gray300
            }
            strokeWidth={STROKE_WIDTH}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            strokeDashoffset={dashOffset}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          />
        </Svg>

        <View style={styles.centerContent}>
          <View style={[styles.statusBadge, getBadgeStyle(status)]}>
            <View style={[styles.statusDot, { backgroundColor: ringColor }]} />
            <Text variant="caption" style={[styles.statusBadgeText, { color: ringColor }]}>
              {getStatusLabel(status)}
            </Text>
          </View>

          <Text variant="h1" style={styles.timeText}>
            {formatDuration(timeRemainingMs)}
          </Text>

          <Text variant="caption" color="secondary" style={styles.intervalText}>
            {status === 'finished'
              ? 'All cycles completed'
              : `Interval: ${formatDuration(intervalMs)}`}
          </Text>

          {status !== 'idle' ? (
            <View style={styles.playsPill}>
              <Text variant="caption" color="tertiary" style={styles.playsPillText}>
                {repeatLimit !== null
                  ? `Play ${playsCompleted} of ${repeatLimit}`
                  : `${playsCompleted} play${playsCompleted === 1 ? '' : 's'}`}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
};

const getRingColor = (status: RepeaterStatus): string => {
  switch (status) {
    case 'running':
      return colors.primary;
    case 'paused':
      return colors.accent;
    case 'finished':
      return colors.success;
    default:
      return colors.gray400;
  }
};

const getStatusLabel = (status: RepeaterStatus): string => {
  switch (status) {
    case 'running':
      return 'RUNNING';
    case 'paused':
      return 'PAUSED';
    case 'finished':
      return 'COMPLETED';
    default:
      return 'READY';
  }
};

const getBadgeStyle = (status: RepeaterStatus) => {
  switch (status) {
    case 'running':
      return { backgroundColor: 'rgba(0, 122, 255, 0.1)' };
    case 'paused':
      return { backgroundColor: 'rgba(255, 149, 0, 0.12)' };
    case 'finished':
      return { backgroundColor: 'rgba(52, 199, 89, 0.12)' };
    default:
      return { backgroundColor: colors.gray100 };
  }
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
  },
  ringWrapper: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderRadius: SIZE / 2,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  centerContent: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: 999,
    gap: 6,
    marginBottom: spacing.xs,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusBadgeText: {
    fontWeight: '700',
    fontSize: 10,
    letterSpacing: 0.8,
  },
  timeText: {
    fontSize: 38,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
    marginVertical: 2,
  },
  intervalText: {
    marginTop: 2,
    fontSize: 13,
  },
  playsPill: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 2,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: 8,
  },
  playsPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
