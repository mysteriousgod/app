import React, { useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, spacing } from '../../theme';
import { Text } from '../atoms/Text';

interface VolumeSliderProps {
  /** Current volume from 0 to 1. */
  value: number;
  onChange: (value: number) => void;
  showPresets?: boolean;
}

const THUMB_SIZE = 26;
const TRACK_HEIGHT = 8;

function SpeakerIcon({ volume }: { volume: number }) {
  if (volume === 0) {
    return (
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
        <Path d="M11 5L6 9H2V15H6L11 19V5Z" stroke={colors.gray500} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <Path d="M23 9L17 15" stroke={colors.error} strokeWidth="2" strokeLinecap="round" />
        <Path d="M17 9L23 15" stroke={colors.error} strokeWidth="2" strokeLinecap="round" />
      </Svg>
    );
  }
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path d="M11 5L6 9H2V15H6L11 19V5Z" stroke={colors.primary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {volume > 0.3 && (
        <Path d="M15.54 8.46a5 5 0 0 1 0 7.07" stroke={colors.primary} strokeWidth="2" strokeLinecap="round" />
      )}
      {volume > 0.7 && (
        <Path d="M19.07 4.93a10 10 0 0 1 0 14.14" stroke={colors.primary} strokeWidth="2" strokeLinecap="round" />
      )}
    </Svg>
  );
}

const PRESETS = [
  { label: 'Mute', val: 0.0 },
  { label: '25%', val: 0.25 },
  { label: '50%', val: 0.5 },
  { label: '75%', val: 0.75 },
  { label: 'Max', val: 1.0 },
];

export const VolumeSlider: React.FC<VolumeSliderProps> = ({
  value,
  onChange,
  showPresets = true,
}) => {
  const trackContainerRef = useRef<View>(null);
  const trackLayoutRef = useRef<{ pageX: number; width: number }>({ pageX: 0, width: 0 });
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const measureTrack = () => {
    trackContainerRef.current?.measure((_x, _y, width, _height, pageX) => {
      if (width > 0) {
        trackLayoutRef.current = { pageX, width };
      }
    });
  };

  const emitFromPageX = (pageX: number) => {
    const { pageX: trackPageX, width } = trackLayoutRef.current;
    if (width <= 0) return;
    const relX = pageX - trackPageX;
    const clamped = Math.min(Math.max(relX, 0), width);
    const newVol = Math.round((clamped / width) * 100) / 100;
    onChangeRef.current(newVol);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => {
          measureTrack();
          emitFromPageX(event.nativeEvent.pageX);
        },
        onPanResponderMove: (event) => {
          emitFromPageX(event.nativeEvent.pageX);
        },
      }),
    [],
  );

  const fillPercent = Math.round(value * 100);
  const width = trackLayoutRef.current.width;
  const thumbOffset = width > 0 ? (value * Math.max(0, width - THUMB_SIZE)) : 0;

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <SpeakerIcon volume={value} />
          <Text variant="bodySmall" style={styles.titleText}>
            Volume
          </Text>
        </View>
        <View style={styles.percentBadge}>
          <Text variant="caption" style={styles.percentText}>
            {fillPercent}%
          </Text>
        </View>
      </View>

      <View
        ref={trackContainerRef}
        {...panResponder.panHandlers}
        style={styles.trackContainer}
        onLayout={() => {
          measureTrack();
        }}
      >
        <View style={styles.track} />
        <View
          style={[
            styles.fill,
            { width: `${Math.min(100, Math.max(0, fillPercent))}%` },
          ]}
        />
        <View
          style={[
            styles.thumb,
            {
              left: `${Math.min(100, Math.max(0, fillPercent))}%`,
              transform: [{ translateX: -THUMB_SIZE * Math.min(1, Math.max(0, value)) }],
            },
          ]}
          accessibilityRole="adjustable"
          accessibilityValue={{ min: 0, max: 100, now: fillPercent }}
          accessibilityLabel="Volume"
        />
      </View>

      {showPresets && (
        <View style={styles.presetsRow}>
          {PRESETS.map((p) => {
            const isMatch = Math.abs(value - p.val) < 0.05;
            return (
              <TouchableOpacity
                key={p.label}
                style={[styles.presetChip, isMatch && styles.presetChipActive]}
                onPress={() => onChange(p.val)}
                activeOpacity={0.7}
              >
                <Text
                  variant="caption"
                  style={[styles.presetText, isMatch && styles.presetTextActive]}
                >
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  titleText: {
    fontWeight: '600',
    color: colors.textPrimary,
  },
  percentBadge: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 6,
  },
  percentText: {
    fontWeight: '700',
    color: colors.primary,
    fontSize: 12,
  },
  trackContainer: {
    height: 36,
    justifyContent: 'center',
  },
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    backgroundColor: colors.gray200,
  },
  fill: {
    position: 'absolute',
    left: 0,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    backgroundColor: colors.primary,
  },
  thumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: colors.white,
    borderWidth: 3,
    borderColor: colors.primary,
    shadowColor: colors.black,
    shadowOpacity: 0.2,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  presetsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    gap: 4,
  },
  presetChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
    backgroundColor: colors.white,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  presetText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  presetTextActive: {
    color: colors.white,
  },
});
