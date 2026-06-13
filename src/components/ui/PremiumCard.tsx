import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { theme } from '../../theme';

type Props = {
  children: ReactNode;
  style?: ViewStyle;
  variant?: 'default' | 'elevated' | 'gradient';
  padding?: number;
};

export function PremiumCard({ children, style, variant = 'default', padding = theme.spacing.lg }: Props) {
  if (variant === 'gradient') {
    return (
      <LinearGradient colors={[...theme.colors.gradientHero]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, styles.gradient, { padding }, style]}>
        {children}
      </LinearGradient>
    );
  }
  return (
    <View style={[styles.card, variant === 'elevated' && theme.shadow.lg, variant === 'default' && theme.shadow.md, { padding }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    overflow: 'hidden',
  },
  gradient: { borderWidth: 0 },
});
