import { theme } from './index';

/** @deprecated Use theme.colors — kept for gradual migration */
export const colors = {
  green: theme.colors.primary,
  greenLight: theme.colors.primaryLight,
  greenDark: theme.colors.primaryDark,
  blue: theme.colors.secondary,
  cyan: theme.colors.primaryLight,
  orange: theme.colors.accent,
  orangeLight: theme.colors.accentSoft,
  purple: '#8B5CF6',
  red: theme.colors.error,
  text: theme.colors.text,
  textSecondary: theme.colors.textSecondary,
  textMuted: theme.colors.textMuted,
  white: theme.colors.surface,
  card: theme.colors.surface,
  inputBg: theme.colors.backgroundAlt,
  border: theme.colors.border,
  gradientStart: theme.colors.background,
  gradientMid: theme.colors.backgroundAlt,
  gradientEnd: theme.colors.surface,
  tabActive: theme.colors.successSoft,
  chipBlue: theme.colors.infoSoft,
  chipBlueText: theme.colors.secondary,
  chipPink: '#FCE7F3',
  chipPinkText: '#DB2777',
  chipOrange: theme.colors.accentSoft,
  chipOrangeText: theme.colors.accent,
  chipGreen: theme.colors.successSoft,
  chipGreenText: theme.colors.primaryDark,
  protein: theme.colors.protein,
  carbs: theme.colors.carbs,
  fats: theme.colors.fat,
};

export const gradients = {
  primary: theme.colors.gradientPrimary,
  logo: theme.colors.gradientHero,
  hero: theme.colors.gradientPrimary,
};

export { theme };
