import React from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { MAX_REPEAT_LIMIT } from '../../constants/repeater';
import { colors, spacing } from '../../theme';
import { Text } from '../atoms/Text';

interface RepeatLimitPickerProps {
  /** null means the repeater plays forever. */
  value: number | null;
  onChange: (value: number | null) => void;
}

const PRESET_LIMITS = [
  { label: '∞ Unlimited', val: null },
  { label: '1x', val: 1 },
  { label: '3x', val: 3 },
  { label: '5x', val: 5 },
  { label: '10x', val: 10 },
  { label: '25x', val: 25 },
  { label: '50x', val: 50 },
];

export const RepeatLimitPicker: React.FC<RepeatLimitPickerProps> = ({ value, onChange }) => {
  const isUnlimited = value === null;

  const handleDraftChange = (raw: string) => {
    const clean = raw.replace(/\D/g, '').slice(0, String(MAX_REPEAT_LIMIT).length);
    if (clean === '' || clean === '0') {
      onChange(null);
      return;
    }
    onChange(Math.min(parseInt(clean, 10), MAX_REPEAT_LIMIT));
  };

  const adjustLimit = (delta: number) => {
    if (isUnlimited) {
      onChange(Math.max(1, 5 + delta));
      return;
    }
    const next = value + delta;
    if (next <= 0) {
      onChange(null);
    } else {
      onChange(Math.min(next, MAX_REPEAT_LIMIT));
    }
  };

  return (
    <View style={styles.container}>
      {/* Preset Chips */}
      <View style={styles.presetGrid}>
        {PRESET_LIMITS.map((preset) => {
          const isActive = value === preset.val;
          return (
            <TouchableOpacity
              key={preset.label}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => onChange(preset.val)}
              activeOpacity={0.7}
            >
              <Text
                variant="caption"
                style={[styles.chipText, isActive && styles.chipTextActive]}
              >
                {preset.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Stepper + Input */}
      <View style={styles.customRow}>
        <View style={styles.field}>
          <TextInput
            style={[styles.input, isUnlimited && styles.inputMuted]}
            value={isUnlimited ? '' : String(value)}
            onChangeText={handleDraftChange}
            keyboardType="number-pad"
            maxLength={3}
            placeholder="Unlimited"
            placeholderTextColor={colors.gray400}
            selectionColor={colors.primary}
          />
          <Text variant="caption" color="tertiary">
            {isUnlimited ? '' : 'plays'}
          </Text>
        </View>

        <View style={styles.stepperGroup}>
          <TouchableOpacity
            style={styles.stepperBtn}
            onPress={() => adjustLimit(-1)}
            activeOpacity={0.6}
          >
            <Text variant="body" style={styles.stepperBtnText}>
              −
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.stepperBtn}
            onPress={() => adjustLimit(1)}
            activeOpacity={0.6}
          >
            <Text variant="body" style={styles.stepperBtnText}>
              +
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text variant="caption" color="secondary" style={styles.hint}>
        {isUnlimited
          ? 'Sound will chime indefinitely on interval until paused or stopped.'
          : `Repeater will automatically finish after exactly ${value} play${value === 1 ? '' : 's'}.`}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    borderRadius: 8,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    color: colors.textPrimary,
    fontWeight: '600',
    fontSize: 12,
  },
  chipTextActive: {
    color: colors.white,
  },
  customRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 44,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    paddingVertical: spacing.xs,
  },
  inputMuted: {
    color: colors.gray400,
    fontWeight: '500',
  },
  stepperGroup: {
    flexDirection: 'row',
    gap: 4,
  },
  stepperBtn: {
    width: 44,
    height: 44,
    backgroundColor: colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnText: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    lineHeight: 22,
  },
  hint: {
    marginTop: 2,
    fontSize: 12,
  },
});