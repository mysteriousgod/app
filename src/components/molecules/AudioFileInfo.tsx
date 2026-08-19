import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors, spacing } from '../../theme';
import type { AudioType } from '../../types/repeater';
import { Button } from '../atoms/Button';
import { Text } from '../atoms/Text';

interface AudioFileInfoProps {
  /** Display name of the stored sound/file; null when nothing is selected. */
  name: string | null;
  audioType?: AudioType;
  onChoose: () => void;
  onRemove?: () => void;
  onPreview?: () => void;
}

function MusicIcon({ isTone = true }: { isTone?: boolean }) {
  if (isTone) {
    return (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="12" r="9" stroke={colors.primary} strokeWidth="2" />
        <Path d="M9 12a3 3 0 0 1 6 0v-3" stroke={colors.primary} strokeWidth="2" strokeLinecap="round" />
        <Circle cx="9" cy="15" r="2" fill={colors.primary} />
      </Svg>
    );
  }
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path d="M9 18V5l12-2v13" stroke={colors.secondary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="6" cy="18" r="3" fill={colors.secondary} />
      <Circle cx="18" cy="16" r="3" fill={colors.secondary} />
    </Svg>
  );
}

export const AudioFileInfo: React.FC<AudioFileInfoProps> = ({
  name,
  audioType = 'tone',
  onChoose,
  onRemove,
  onPreview,
}) => {
  if (!name) {
    return (
      <View style={[styles.card, styles.emptyCard]}>
        <Text variant="h4">No Sound Selected</Text>
        <Text variant="bodySmall" color="secondary" style={styles.emptyText}>
          Select a built-in beep or upload an audio file.
        </Text>
        <Button title="Choose Audio Sound" size="small" onPress={onChoose} />
      </View>
    );
  }

  const isCustomFile = audioType === 'file';

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.iconAndTitle}>
          <View
            style={[
              styles.iconWrapper,
              { backgroundColor: isCustomFile ? 'rgba(88, 86, 214, 0.12)' : 'rgba(0, 122, 255, 0.12)' },
            ]}
          >
            <MusicIcon isTone={!isCustomFile} />
          </View>
          <View style={styles.titleColumn}>
            <View style={styles.typeBadgeRow}>
              <Text
                variant="caption"
                style={[
                  styles.badgeText,
                  { color: isCustomFile ? colors.secondary : colors.primary },
                ]}
              >
                {isCustomFile ? 'CUSTOM AUDIO FILE' : 'BUILT-IN TONE'}
              </Text>
            </View>
            <Text variant="h4" numberOfLines={1} ellipsizeMode="middle" style={styles.fileName}>
              {name}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.actionsRow}>
        {onPreview ? (
          <Button
            title="Preview Sound"
            variant="outline"
            size="small"
            style={styles.actionBtn}
            onPress={onPreview}
          />
        ) : null}
        <Button
          title="Change"
          variant="secondary"
          size="small"
          style={styles.actionBtn}
          onPress={onChoose}
        />
        {onRemove && isCustomFile ? (
          <Button
            title="Reset"
            variant="ghost"
            size="small"
            textStyle={{ color: colors.error }}
            onPress={onRemove}
          />
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconAndTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    flex: 1,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleColumn: {
    flex: 1,
    gap: 2,
  },
  typeBadgeRow: {
    flexDirection: 'row',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  fileName: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptyCard: {
    alignItems: 'center',
    borderStyle: 'dashed',
    borderColor: colors.gray300,
    backgroundColor: 'transparent',
    padding: spacing.lg,
  },
  emptyText: {
    marginVertical: spacing.xs,
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: spacing.sm + 2,
  },
  actionBtn: {
    flex: 1,
  },
});