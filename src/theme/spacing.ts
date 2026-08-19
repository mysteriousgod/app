// Spacing tokens for consistent layout across the app
// Based on 4px grid system
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xl2: 40,
  xl3: 48,
  xl4: 64,
} as const;

export type SpacingKey = keyof typeof spacing;
