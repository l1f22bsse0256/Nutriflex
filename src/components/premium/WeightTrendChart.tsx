import { MotiView } from 'moti';
import { StyleSheet, Text, View } from 'react-native';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { RF, RS, RV } from '../../theme/responsive';
import { theme } from '../../theme';

type Point = { label: string; value: number };

export function WeightTrendChart({ points, goal }: { points: Point[]; goal?: number }) {
  const { hp } = useResponsiveLayout();
  const chartHeight = Math.min(hp(18), RV(160));

  if (!points.length) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Log weight entries to see your trend</Text>
      </View>
    );
  }

  const max = Math.max(...points.map((p) => p.value), goal ?? 0) + 2;
  const min = Math.min(...points.map((p) => p.value)) - 2;
  const range = Math.max(max - min, 1);

  return (
    <View style={styles.wrap}>
      <View style={[styles.bars, { height: chartHeight }]}>
        {points.map((p, i) => {
          const h = ((p.value - min) / range) * 100;
          return (
            <View key={`${p.label}-${i}`} style={styles.col}>
              <MotiView
                from={{ height: 0, opacity: 0 }}
                animate={{ height: `${Math.max(8, h)}%`, opacity: 1 }}
                transition={{ type: 'spring', delay: i * 80, damping: 16 }}
                style={styles.bar}
              />
              <Text style={styles.lbl} numberOfLines={1}>
                {p.label}
              </Text>
              <Text style={styles.val}>{p.value}</Text>
            </View>
          );
        })}
      </View>
      {goal != null ? (
        <Text style={styles.goal}>Target: {goal} kg</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: theme.spacing.sm },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: RS(6),
    paddingTop: theme.spacing.md,
  },
  col: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  bar: {
    width: '100%',
    maxWidth: RS(36),
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.sm,
    minHeight: RS(8),
  },
  lbl: { fontSize: RF(9), color: theme.colors.textMuted, marginTop: RS(6), fontWeight: '600' },
  val: { fontSize: RF(10), color: theme.colors.text, fontWeight: '700', marginTop: RS(2) },
  goal: { textAlign: 'center', marginTop: theme.spacing.md, color: theme.colors.primary, fontWeight: '700', fontSize: RF(13) },
  empty: { padding: theme.spacing.lg, alignItems: 'center' },
  emptyText: { color: theme.colors.textSecondary, fontSize: RF(13) },
});
