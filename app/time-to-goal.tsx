import { LinearGradient } from 'expo-linear-gradient';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { AppHeader } from '../src/components/ui/AppHeader';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import { ProgressRing } from '../src/components/ui/ProgressRing';
import { useUser } from '../src/context/UserContext';
import { goalWeightProgress, resolveHealthFromProfile } from '../src/utils/healthMetrics';
import { theme } from '../src/theme';
import { RF, RS } from '../src/theme/responsive';

export default function TimeToGoalScreen() {
  const { profile, plan } = useUser();

  const health = useMemo(
    () => resolveHealthFromProfile(profile, plan?.health),
    [profile, plan?.health],
  );

  const currentWeight = parseFloat(profile.weight) || 0;
  const targetWeight = health.targetWeight;
  const startWeight = plan?.weightProjection?.[0]?.weight ?? currentWeight;
  const projection = plan?.weightProjection ?? [];

  const days = health.daysToGoal;
  const progress = goalWeightProgress(currentWeight, targetWeight, startWeight);
  const dailyDelta = health.calorieTarget - health.tdee;
  const deltaLabel =
    dailyDelta < 0
      ? `${Math.abs(dailyDelta)} kcal/day deficit`
      : dailyDelta > 0
        ? `${dailyDelta} kcal/day surplus`
        : 'maintenance calories';

  return (
    <ScreenBackground>
      <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
        <AppHeader title="Goal forecast" subtitle="BMR · TDEE · calorie balance" showBack />

        <PremiumCard variant="gradient" style={styles.hero}>
          <ProgressRing
            size={120}
            stroke={10}
            progress={progress}
            value={String(days)}
            label="days est."
            color="#fff"
            trackColor="rgba(255,255,255,0.3)"
          />
          <Text style={styles.heroTitle}>Estimated time to goal</Text>
          <Text style={styles.heroSub}>
            {currentWeight}kg → {targetWeight}kg · {profile.goal} · BMI {profile.bmi}
          </Text>
          <Text style={styles.stats}>
            BMR {health.bmr} · TDEE {health.tdee} · {health.calorieTarget} kcal/day · {deltaLabel}
          </Text>
          <Text style={styles.formulaNote}>
            Timeline uses your BMR-safe intake vs TDEE (~7700 kcal per kg body change)
          </Text>
        </PremiumCard>

        <PremiumCard variant="elevated">
          <Text style={styles.section}>Weight projection</Text>
          {(projection.length
            ? projection
            : [{ week: 0, weight: currentWeight, pct: 10 }]
          ).map((w) => (
            <View key={w.week} style={styles.row}>
              <Text style={styles.week}>Week {w.week}</Text>
              <View style={styles.track}>
                <LinearGradient
                  colors={[...theme.colors.gradientPrimary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.fill, { width: `${w.pct}%` }]}
                />
              </View>
              <Text style={styles.val}>{w.weight} kg</Text>
            </View>
          ))}
        </PremiumCard>
      </ScreenScroll>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingVertical: theme.spacing.xxl, marginBottom: theme.spacing.md },
  heroTitle: { fontSize: RF(18), fontWeight: '800', color: '#fff', marginTop: theme.spacing.lg },
  heroSub: { fontSize: RF(14), color: 'rgba(255,255,255,0.9)', marginTop: RS(8), textAlign: 'center' },
  stats: { fontSize: RF(12), color: 'rgba(255,255,255,0.85)', marginTop: RS(12), textAlign: 'center' },
  formulaNote: {
    fontSize: RF(11),
    color: 'rgba(255,255,255,0.75)',
    marginTop: RS(10),
    textAlign: 'center',
    lineHeight: RF(16),
    paddingHorizontal: RS(8),
  },
  section: { ...theme.typography.h3, marginBottom: theme.spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: RS(12), gap: RS(10) },
  week: { width: RS(56), fontSize: RF(13), fontWeight: '600', color: theme.colors.textMuted },
  track: { flex: 1, height: RS(10), backgroundColor: theme.colors.borderLight, borderRadius: RS(5), overflow: 'hidden' },
  fill: { height: '100%', borderRadius: RS(5) },
  val: { width: RS(56), fontSize: RF(14), fontWeight: '700', textAlign: 'right' },
});
