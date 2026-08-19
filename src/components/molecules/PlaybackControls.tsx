import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { colors, spacing } from '../../theme';
import type { RepeaterStatus } from '../../types/repeater';
import { Button } from '../atoms/Button';
import { Text } from '../atoms/Text';

interface PlaybackControlsProps {
  status: RepeaterStatus;
  /** False until an audio file is selected — Start stays disabled in the meantime. */
  canStart: boolean;
  onStart: () => void;
  onPause?: () => void;
  onResume?: () => void;
  onReset: () => void;
}

function PlayIcon({ color = colors.white, size = 20 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M5 3L19 12L5 21V3Z" fill={color} />
    </Svg>
  );
}

function StopIcon({ color = colors.white, size = 18 }: { color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="5" y="5" width="14" height="14" rx="2" fill={color} />
    </Svg>
  );
}

/**
 * Transport controls for the repeater. Only actions valid for the current
 * engine state are rendered, so there is never a dead button on screen.
 */
export const PlaybackControls: React.FC<PlaybackControlsProps> = ({
  status,
  canStart,
  onStart,
  onReset,
}) => {
  if (status === 'running') {
    return (
      <View style={styles.container}>
        <Button
          title="Stop Repeater"
          variant="danger"
          size="large"
          fullWidth
          icon={<StopIcon color={colors.white} />}
          onPress={onReset}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Button
        title={status === 'finished' ? 'Start Over' : 'Start Repeater'}
        variant="primary"
        size="large"
        fullWidth
        disabled={!canStart}
        icon={<PlayIcon />}
        onPress={onStart}
      />
      {!canStart && status === 'idle' ? (
        <Text variant="caption" color="tertiary" style={styles.helperText}>
          Choose an audio sound to activate the timer.
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs + 2,
    alignItems: 'center',
    width: '100%',
  },
  helperText: {
    marginTop: 2,
  },
});