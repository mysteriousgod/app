import React from 'react';
import { Text as RNText, StyleSheet, TextStyle, TextProps as RNTextProps } from 'react-native';
import { colors, typography } from '../../theme';

type TextVariant = 'h1' | 'h2' | 'h3' | 'h4' | 'body' | 'bodySmall' | 'caption' | 'button';
type TextColor = 'primary' | 'secondary' | 'tertiary' | 'inverse' | 'error' | 'success';

interface TextProps extends RNTextProps {
  variant?: TextVariant;
  color?: TextColor;
}

// Reusable text component with consistent styling presets
export const Text: React.FC<TextProps> = ({
  variant = 'body',
  color = 'primary',
  style,
  ...rest
}) => {
  return (
    <RNText
      style={[
        getVariantStyle(variant),
        { color: getColor(color) },
        style,
      ]}
      {...rest}
    />
  );
};

const getVariantStyle = (variant: TextVariant): TextStyle => {
  switch (variant) {
    case 'h1':
      return typography.h1;
    case 'h2':
      return typography.h2;
    case 'h3':
      return typography.h3;
    case 'h4':
      return typography.h4;
    case 'body':
      return typography.body;
    case 'bodySmall':
      return typography.bodySmall;
    case 'caption':
      return typography.caption;
    case 'button':
      return typography.button;
    default:
      return typography.body;
  }
};

const getColor = (color: TextColor): string => {
  switch (color) {
    case 'primary':
      return colors.textPrimary;
    case 'secondary':
      return colors.textSecondary;
    case 'tertiary':
      return colors.textTertiary;
    case 'inverse':
      return colors.textInverse;
    case 'error':
      return colors.error;
    case 'success':
      return colors.success;
    default:
      return colors.textPrimary;
  }
};
