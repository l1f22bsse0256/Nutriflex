import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { MotiView } from 'moti';
import { StyleSheet, Text, View } from 'react-native';
import type { DayProgress } from '../../utils/workoutWeekProgress';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';
import { RF, RS, RV } from '../../theme/responsive';
import { theme } from '../../theme';

type Props = {
  days: DayProgress[];
  weekPercent: number;
  daysFullyDone: number;
};

export function WorkoutWeekProgressChart({ days, weekPercent, daysFullyDone }: Props) {
  const { hp } = useResponsiveLayout();
  const chartHeight = Math.min(hp(16), RV(140));
  const allDone = days.length > 0 && daysFullyDone === days.length;

  if (!days.length) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>Generate a workout plan to track Mon–Sun progress</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.summaryRow}>
        <View style={styles.summaryChip}>
          <Text style={styles.summaryVal}>{daysFullyDone}/{days.length}</Text>
          <Text style={styles.summaryLbl}>days complete</Text>
        </View>
        <View style={styles.summaryChip}>
          <Text style={styles.summaryVal}>{weekPercent}%</Text>
          <Text style={styles.summaryLbl}>exercises done</Text>
        </View>
        {allDone ? (
          <MotiView
            from={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', damping: 12 }}
            style={styles.trophyWrap}
          >
            <Ionicons name="trophy" size={22} color="#fff" />
          </MotiView>
        ) : null}
      </View>

      <View style={[styles.bars, { height: chartHeight }]}>
        {days.map((day, i) => {
          const h = Math.max(12, day.percent);
          return (
            <View key={day.dayName} style={styles.col}>
              <View style={styles.barTrack}>
                {day.fullyDone ? (
                  <MotiView
                    from={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', delay: i * 100 + 200, damping: 14 }}
                    style={styles.doneBadge}
                  >
                    <Ionicons name="checkmark-circle" size={18} color={theme.colors.primary} />
                  </MotiView>
                ) : null}
                <MotiView
                  from={{ height: 0, opacity: 0 }}
                  animate={{ height: `${h}%`, opacity: 1 }}
                  transition={{ type: 'spring', delay: i * 90, damping: 15 }}
                  style={styles.barOuter}
                >
                  {day.fullyDone ? (
                    <LinearGradient
                      colors={[theme.colors.accent, theme.colors.primary]}
                      style={StyleSheet.absoluteFill}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                    />
                  ) : (
                    <View
                      style={[
                        StyleSheet.absoluteFill,
                        { backgroundColor: day.percent > 0 ? theme.colors.primary : theme.colors.borderLight },
                      ]}
                    />
                  )}
                </MotiView>
              </View>
              <Text style={[styles.lbl, day.fullyDone && styles.lblDone]}>{day.shortLabel}</Text>
              <Text style={styles.pct}>{day.percent}%</Text>
            </View>
          );
        })}
      </View>

      {days.some((d) => d.fullyDone) ? (
        <View style={styles.doneList}>
          {days
            .filter((d) => d.fullyDone)
            .map((day, i) => (
              <MotiView
                key={day.dayName}
                from={{ opacity: 0, translateX: -12 }}
                animate={{ opacity: 1, translateX: 0 }}
                transition={{ type: 'timing', delay: i * 80, duration: 400 }}
                style={styles.doneRow}
              >
                <Ionicons name="checkmark-done" size={16} color={theme.colors.primary} />
                <Text style={styles.doneRowText}>
                  <Text style={styles.doneRowDay}>{day.dayName}</Text> · {day.theme} · {day.total} exercises
                </Text>
              </MotiView>
            ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: theme.spacing.sm },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: RS(10), marginBottom: RS(14) },
  summaryChip: {
    flex: 1,
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.md,
    padding: RS(10),
    alignItems: 'center',
  },
  summaryVal: { fontSize: RF(18), fontWeight: '800', color: theme.colors.primary },
  summaryLbl: { fontSize: RF(10), color: theme.colors.textMuted, marginTop: 2, fontWeight: '600' },
  trophyWrap: {
    width: RS(44),
    height: RS(44),
    borderRadius: RS(22),
    backgroundColor: theme.colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.glow,
  },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: RS(5), paddingTop: RS(8) },
  col: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
  barTrack: {
    width: '100%',
    maxWidth: RS(38),
    height: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
    position: 'relative',
  },
  barOuter: {
    width: '100%',
    borderRadius: theme.radius.sm,
    overflow: 'hidden',
    minHeight: RS(8),
  },
  doneBadge: { position: 'absolute', top: -RS(22), zIndex: 2 },
  lbl: { fontSize: RF(9), color: theme.colors.textMuted, marginTop: RS(6), fontWeight: '700' },
  lblDone: { color: theme.colors.primary },
  pct: { fontSize: RF(9), color: theme.colors.textSecondary, fontWeight: '600', marginTop: RS(2) },
  doneList: { marginTop: RS(14), gap: RS(6) },
  doneRow: { flexDirection: 'row', alignItems: 'center', gap: RS(8) },
  doneRowText: { flex: 1, fontSize: RF(12), color: theme.colors.textSecondary },
  doneRowDay: { fontWeight: '800', color: theme.colors.text },
  empty: { padding: theme.spacing.lg, alignItems: 'center' },
  emptyText: { color: theme.colors.textSecondary, fontSize: RF(13), textAlign: 'center' },
});
