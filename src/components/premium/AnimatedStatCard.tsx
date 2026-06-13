import { MotiView } from 'moti';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { RF, RS } from '../../theme/responsive';
import { theme } from '../../theme';

type Props = {
  icon?: ReactNode;
  value: string;
  label: string;
  delay?: number;
  children?: ReactNode;
  onPress?: () => void;
};

export function AnimatedStatCard({ icon, value, label, delay = 0, children, onPress }: Props) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 20, scale: 0.96 }}
      animate={{ opacity: 1, translateY: 0, scale: 1 }}
      transition={{ type: 'spring', delay, damping: 18 }}
      style={styles.card}
    >
      <Pressable onPress={onPress} style={({ pressed }) => [styles.inner, pressed && styles.pressed]}>
        {children ?? icon}
        <Text style={styles.val}>{value}</Text>
        <Text style={styles.label}>{label}</Text>
      </Pressable>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    ...theme.shadow.sm,
  },
  inner: { padding: theme.spacing.md, alignItems: 'center' },
  pressed: { opacity: 0.92, transform: [{ scale: 0.96 }] },
  val: { fontSize: RF(20), fontWeight: '800', color: theme.colors.text, marginTop: RS(8) },
  label: { fontSize: RF(11), color: theme.colors.textSecondary, marginTop: RS(4), fontWeight: '600' },
});
