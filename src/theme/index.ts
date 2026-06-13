import { scale, verticalScale, moderateScale, RF } from './responsive';

/** Premium fitness-app design tokens — scaled for all device sizes */
export const theme = {
  colors: {
    primary: '#0D9488',
    primaryDark: '#0F766E',
    primaryLight: '#14B8A6',
    accent: '#F97316',
    accentSoft: '#FFEDD5',
    secondary: '#2563EB',
    secondarySoft: '#DBEAFE',
    background: '#F8FAFC',
    backgroundAlt: '#F1F5F9',
    surface: '#FFFFFF',
    surfaceElevated: '#FFFFFF',
    surfaceMuted: '#F8FAFC',
    overlay: 'rgba(15, 23, 42, 0.45)',
    text: '#0F172A',
    textSecondary: '#64748B',
    textMuted: '#94A3B8',
    textInverse: '#FFFFFF',
    success: '#10B981',
    successSoft: '#D1FAE5',
    warning: '#F59E0B',
    warningSoft: '#FEF3C7',
    error: '#EF4444',
    errorSoft: '#FEE2E2',
    info: '#3B82F6',
    infoSoft: '#DBEAFE',
    protein: '#EF4444',
    carbs: '#3B82F6',
    fat: '#F59E0B',
    calories: '#F97316',
    border: '#E2E8F0',
    borderLight: '#F1F5F9',
    divider: '#E2E8F0',
    tabBar: '#FFFFFF',
    tabInactive: '#94A3B8',
    tabActive: '#0D9488',
    gradientHero: ['#0F766E', '#0D9488', '#14B8A6'] as const,
    gradientPrimary: ['#0D9488', '#2563EB'] as const,
    gradientWarm: ['#F97316', '#FB923C'] as const,
    gradientSurface: ['#F8FAFC', '#FFFFFF'] as const,
    gradientCard: ['#FFFFFF', '#F8FAFC'] as const,
  },

  spacing: {
    xs: scale(4),
    sm: scale(8),
    md: scale(12),
    lg: scale(16),
    xl: scale(20),
    xxl: scale(24),
    xxxl: scale(32),
  },

  radius: {
    sm: scale(8),
    md: scale(12),
    lg: scale(16),
    xl: scale(20),
    xxl: scale(24),
    full: 999,
  },

  typography: {
    hero: { fontSize: RF(32), fontWeight: '800' as const, letterSpacing: -0.5 },
    h1: { fontSize: RF(28), fontWeight: '800' as const, letterSpacing: -0.3 },
    h2: { fontSize: RF(22), fontWeight: '700' as const },
    h3: { fontSize: RF(18), fontWeight: '700' as const },
    body: { fontSize: RF(16), fontWeight: '400' as const },
    bodyBold: { fontSize: RF(16), fontWeight: '600' as const },
    caption: { fontSize: RF(13), fontWeight: '500' as const },
    micro: { fontSize: RF(11), fontWeight: '600' as const, letterSpacing: 0.3 },
    label: {
      fontSize: RF(12),
      fontWeight: '600' as const,
      letterSpacing: 0.8,
      textTransform: 'uppercase' as const,
    },
  },

  layout: {
    stackBottomPad: verticalScale(24),
    tabBarBase: verticalScale(58),
    iconMd: scale(22),
    iconLg: scale(28),
    avatarMd: scale(44),
    avatarLg: scale(56),
  },

  shadow: {
    sm: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: scale(1) },
      shadowOpacity: 0.06,
      shadowRadius: scale(3),
      elevation: 2,
    },
    md: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: scale(4) },
      shadowOpacity: 0.08,
      shadowRadius: scale(12),
      elevation: 4,
    },
    lg: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: scale(8) },
      shadowOpacity: 0.12,
      shadowRadius: scale(24),
      elevation: 8,
    },
    glow: {
      shadowColor: '#0D9488',
      shadowOffset: { width: 0, height: scale(4) },
      shadowOpacity: 0.25,
      shadowRadius: scale(16),
      elevation: 6,
    },
  },
};

export type Theme = typeof theme;

export { RF, RS, RV, scale, verticalScale, moderateScale } from './responsive';
