import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from 'react-native';
import { RF, RS } from '../theme/responsive';
import { theme } from '../theme';

export function GradientButton({
  title,
  onPress,
  style,
  icon,
  loading,
  variant = 'primary',
  size = 'lg',
}: {
  title: string;
  onPress: () => void;
  style?: ViewStyle;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  variant?: 'primary' | 'outline' | 'dark';
  size?: 'md' | 'lg';
}) {
  const isOutline = variant === 'outline';
  const isDark = variant === 'dark';

  if (isOutline) {
    return (
      <Pressable style={[styles.outline, size === 'lg' && styles.lg, style]} onPress={onPress}>
        {icon ? <Ionicons name={icon} size={20} color={theme.colors.primary} style={styles.iconLeft} /> : null}
        <Text style={styles.outlineText}>{title}</Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={({ pressed }) => [styles.wrap, style, pressed && styles.pressed]}
    >
      <LinearGradient
        colors={isDark ? ['#1E293B', '#0F172A'] : [...theme.colors.gradientPrimary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.btn, size === 'lg' && styles.lg, theme.shadow.glow]}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            {icon ? <Ionicons name={icon} size={20} color="#fff" style={styles.iconLeft} /> : null}
            <Text style={styles.text}>{title}</Text>
          </>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: theme.radius.full, overflow: 'hidden' },
  pressed: { opacity: 0.92, transform: [{ scale: 0.98 }] },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: RS(14),
    paddingHorizontal: RS(28),
    borderRadius: theme.radius.full,
  },
  lg: { paddingVertical: RS(17) },
  text: { color: '#fff', fontSize: RF(17), fontWeight: '700', letterSpacing: 0.2 },
  iconLeft: { marginRight: RS(8) },
  outline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: theme.colors.primary,
    borderRadius: theme.radius.full,
    paddingVertical: RS(14),
    paddingHorizontal: RS(28),
    backgroundColor: theme.colors.surface,
  },
  outlineText: { color: theme.colors.primary, fontSize: RF(16), fontWeight: '700' },
});
