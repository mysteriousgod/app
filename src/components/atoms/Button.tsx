import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  View,
} from 'react-native';
import { colors, typography, spacing } from '../../theme';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
type ButtonSize = 'small' | 'medium' | 'large';

interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

// Reusable button component with multiple variants and sizes
export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  fullWidth = false,
  icon,
  iconRight,
  style,
  textStyle,
}) => {
  return (
    <TouchableOpacity
      style={[
        styles.button,
        getButtonStyle(variant),
        getSizeStyle(size),
        fullWidth && styles.fullWidth,
        disabled && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.75}
    >
      {loading ? (
        <ActivityIndicator color={getButtonTextColor(variant)} size="small" />
      ) : (
        <View style={styles.contentRow}>
          {icon ? <View style={styles.iconContainer}>{icon}</View> : null}
          <Text
            style={[
              styles.buttonText,
              getTextStyle(variant),
              getSizeTextStyle(size),
              textStyle,
            ]}
          >
            {title}
          </Text>
          {iconRight ? <View style={styles.iconRightContainer}>{iconRight}</View> : null}
        </View>
      )}
    </TouchableOpacity>
  );
};

const getButtonStyle = (variant: ButtonVariant): ViewStyle => {
  switch (variant) {
    case 'primary':
      return {
        backgroundColor: colors.primary,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
      };
    case 'secondary':
      return {
        backgroundColor: colors.secondary,
        shadowColor: colors.secondary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
      };
    case 'danger':
      return {
        backgroundColor: colors.error,
        shadowColor: colors.error,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
      };
    case 'success':
      return {
        backgroundColor: colors.success,
        shadowColor: colors.success,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 2,
      };
    case 'outline':
      return {
        backgroundColor: 'transparent',
        borderWidth: 1.5,
        borderColor: colors.primary,
      };
    case 'ghost':
      return {
        backgroundColor: 'transparent',
      };
    default:
      return { backgroundColor: colors.primary };
  }
};

const getButtonTextColor = (variant: ButtonVariant): string => {
  switch (variant) {
    case 'outline':
    case 'ghost':
      return colors.primary;
    default:
      return colors.white;
  }
};

const getTextStyle = (variant: ButtonVariant): TextStyle => {
  switch (variant) {
    case 'outline':
    case 'ghost':
      return { color: colors.primary };
    default:
      return { color: colors.white };
  }
};

const getSizeStyle = (size: ButtonSize): ViewStyle => {
  switch (size) {
    case 'small':
      return { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, minHeight: 38 };
    case 'large':
      return { paddingVertical: spacing.md + 2, paddingHorizontal: spacing.xl, minHeight: 52 };
    default:
      return { paddingVertical: spacing.md, paddingHorizontal: spacing.lg, minHeight: 46 };
  }
};

const getSizeTextStyle = (size: ButtonSize): TextStyle => {
  switch (size) {
    case 'small':
      return { fontSize: typography.fontSize.sm };
    case 'large':
      return { fontSize: typography.fontSize.lg };
    default:
      return { fontSize: typography.fontSize.md };
  }
};

const styles = StyleSheet.create({
  button: {
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  iconContainer: {
    marginRight: 2,
  },
  iconRightContainer: {
    marginLeft: 2,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  buttonText: {
    ...typography.button,
  },
});
