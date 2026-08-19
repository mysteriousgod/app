import React, { useEffect, useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';

import { INTERVAL_PRESETS, MAX_INTERVAL_SECONDS, MIN_INTERVAL_SECONDS } from '../../constants/repeater';
import { colors, spacing } from '../../theme';
import { formatDuration, splitIntoHoursMinutesSeconds } from '../../utils/format';
import { Text } from '../atoms/Text';

interface IntervalPickerProps {
  valueSeconds: number;
  onChange: (seconds: number) => void;
}

export const IntervalPicker: React.FC<IntervalPickerProps> = ({ valueSeconds, onChange }) => {
  const [hoursDraft, setHoursDraft] = useState('0');
  const [minutesDraft, setMinutesDraft] = useState('0');
  const [secondsDraft, setSecondsDraft] = useState('0');

  useEffect(() => {
    const { hours, minutes, seconds } = splitIntoHoursMinutesSeconds(valueSeconds);
    setHoursDraft(String(hours));
    setMinutesDraft(String(minutes));
    setSecondsDraft(String(seconds));
  }, [valueSeconds]);

  const updateWithClampedValues = (h: number, m: number, s: number) => {
    const total = Math.max(MIN_INTERVAL_SECONDS, Math.min(MAX_INTERVAL_SECONDS, h * 3600 + m * 60 + s));
    onChange(total);
  };

  const handleFieldChange = (field: 'hours' | 'minutes' | 'seconds', raw: string) => {
    const clean = raw.replace(/\D/g, '').slice(0, 3);
    const parsed = parseInt(clean || '0', 10);

    const currentH = field === 'hours' ? parsed : parseInt(hoursDraft || '0', 10);
    const currentM = field === 'minutes' ? parsed : parseInt(minutesDraft || '0', 10);
    const currentS = field === 'seconds' ? parsed : parseInt(secondsDraft || '0', 10);

    if (field === 'hours') setHoursDraft(clean);
    else if (field === 'minutes') setMinutesDraft(clean);
    else setSecondsDraft(clean);

    updateWithClampedValues(currentH, currentM, currentS);
  };

  const adjustField = (field: 'hours' | 'minutes' | 'seconds', delta: number) => {
    const { hours, minutes, seconds } = splitIntoHoursMinutesSeconds(valueSeconds);
    let newH = hours;
    let newM = minutes;
    let newS = seconds;

    if (field === 'hours') newH = Math.max(0, hours + delta);
    else if (field === 'minutes') newM = Math.max(0, Math.min(59, minutes + delta));
    else newS = Math.max(0, Math.min(59, seconds + delta));

    updateWithClampedValues(newH, newM, newS);
  };

  return (
    <View style={styles.container}>
      <View style={styles.summaryBar}>
        <Text variant="caption" color="secondary">
          Selected interval:
        </Text>
        <Text variant="bodySmall" style={styles.summaryText}>
          {formatDuration(valueSeconds * 1000)}
        </Text>
      </View>

      {/* Preset Chips */}
      <Text variant="caption" color="secondary" style={styles.subLabel}>
        Quick Presets
      </Text>
      <View style={styles.presetGrid}>
        {INTERVAL_PRESETS.map((preset) => {
          const isActive = preset.seconds === valueSeconds;
          return (
            <TouchableOpacity
              key={preset.label}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => onChange(preset.seconds)}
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

      {/* Custom Steppers */}
      <Text variant="caption" color="secondary" style={[styles.subLabel, { marginTop: spacing.sm }]}>
        Custom Duration
      </Text>
      <View style={styles.customRow}>
        <StepperInput
          label="Hours"
          value={hoursDraft}
          suffix="hr"
          onMinus={() => adjustField('hours', -1)}
          onPlus={() => adjustField('hours', 1)}
          onChangeText={(t) => handleFieldChange('hours', t)}
        />
        <StepperInput
          label="Minutes"
          value={minutesDraft}
          suffix="min"
          onMinus={() => adjustField('minutes', -1)}
          onPlus={() => adjustField('minutes', 1)}
          onChangeText={(t) => handleFieldChange('minutes', t)}
        />
        <StepperInput
          label="Seconds"
          value={secondsDraft}
          suffix="sec"
          onMinus={() => adjustField('seconds', -5)}
          onPlus={() => adjustField('seconds', 5)}
          onChangeText={(t) => handleFieldChange('seconds', t)}
        />
      </View>
    </View>
  );
};

interface StepperInputProps {
  label: string;
  value: string;
  suffix: string;
  onMinus: () => void;
  onPlus: () => void;
  onChangeText: (text: string) => void;
}

const StepperInput: React.FC<StepperInputProps> = ({
  value,
  suffix,
  onMinus,
  onPlus,
  onChangeText,
}) => (
  <View style={styles.stepperContainer}>
    <View style={styles.stepperInputRow}>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        keyboardType="number-pad"
        maxLength={3}
        placeholder="0"
        placeholderTextColor={colors.gray400}
        selectionColor={colors.primary}
      />
      <Text variant="caption" color="tertiary" style={styles.suffixText}>
        {suffix}
      </Text>
    </View>
    <View style={styles.stepperBtnRow}>
      <TouchableOpacity style={styles.stepperBtn} onPress={onMinus} activeOpacity={0.6}>
        <Text variant="body" style={styles.stepperBtnText}>
          −
        </Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.stepperBtn} onPress={onPlus} activeOpacity={0.6}>
        <Text variant="body" style={styles.stepperBtnText}>
          +
        </Text>
      </TouchableOpacity>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs + 2,
  },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0, 122, 255, 0.06)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: 8,
    marginBottom: spacing.xs,
  },
  summaryText: {
    fontWeight: '700',
    color: colors.primary,
  },
  subLabel: {
    fontWeight: '600',
    marginBottom: 4,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.xs,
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
    gap: spacing.xs + 2,
  },
  stepperContainer: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xs + 2,
    alignItems: 'center',
    gap: 4,
  },
  stepperInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    paddingVertical: 2,
    minWidth: 32,
  },
  suffixText: {
    marginLeft: 2,
    fontSize: 11,
  },
  stepperBtnRow: {
    flexDirection: 'row',
    gap: 4,
    width: '100%',
  },
  stepperBtn: {
    flex: 1,
    height: 28,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    lineHeight: 18,
  },
});

