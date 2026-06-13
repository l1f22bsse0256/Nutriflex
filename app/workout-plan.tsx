import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { WeekDayPicker } from '../src/components/WeekDayPicker';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { AppHeader } from '../src/components/ui/AppHeader';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import { SectionHeader } from '../src/components/ui/SectionHeader';
import { ExerciseThumbnailCard, GenerationLoader } from '../src/components/premium';
import { useUser } from '../src/context/UserContext';
import { getCountryByCode } from '../src/data/countries';
import { fetchWorkoutRecommendation, enrichWorkoutPlanApi } from '../src/services/api';
import { isWorkoutPlanMediaStale, mergeWorkoutProgress } from '../src/utils/workoutPlanMerge';
import { theme } from '../src/theme';
import { RF, RS } from '../src/theme/responsive';

export default function WorkoutPlanScreen() {
  const router = useRouter();
  const { profile, plan, setPlan, setActiveWorkoutDay } = useUser();
  const week = plan?.workoutWeek;
  const dayIndex = plan?.workout.dayIndex ?? 0;
  const exercises = plan?.workout.exercises ?? [];
  const [loading, setLoading] = useState(() => !plan || isWorkoutPlanMediaStale(plan));
  const [refreshing, setRefreshing] = useState(false);

  const country = getCountryByCode(profile.countryCode);
  const goalLabel =
    profile.goal === 'lose' ? 'Weight loss' : profile.goal === 'gain' ? 'Muscle gain' : 'Maintain weight';
  const fitnessLabel =
    profile.fitnessTypePreference === 'cardio'
      ? 'Cardio focus'
      : profile.fitnessTypePreference === 'muscular'
        ? 'Strength focus'
        : 'Auto (goal-based)';

  const loadPlan = async (forceRegen = false) => {
    if (plan && !forceRegen && !isWorkoutPlanMediaStale(plan)) {
      setLoading(false);
      return;
    }

    if (forceRegen) setRefreshing(true);
    else setLoading(true);

    try {
      if (plan && !forceRegen && isWorkoutPlanMediaStale(plan)) {
        const enriched = await enrichWorkoutPlanApi(plan);
        setPlan(mergeWorkoutProgress(plan, enriched));
        return;
      }

      const result = await fetchWorkoutRecommendation({
        sex: profile.gender,
        age: parseInt(profile.age, 10),
        height: parseFloat(profile.height),
        weight: parseFloat(profile.weight),
        goal: profile.goal,
        hypertension: profile.hypertension,
        diabetes: profile.diabetes,
        activityLevel: profile.activityLevel,
        fitnessTypePreference: profile.fitnessTypePreference,
        targetWeight: parseFloat(profile.targetWeight) || parseFloat(profile.weight),
      });
      setPlan(result);
    } catch {
      /* keep existing plan if enrich fails */
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await loadPlan(false);
      if (cancelled) return;
    })();
    return () => {
      cancelled = true;
    };
  }, [profile, setPlan]);

  const workout = plan?.workout;
  const completed = exercises.filter((e) => e.done).length;
  const allDone = exercises.length > 0 && completed === exercises.length;

  const startSession = (startIndex = 0, fullSession = false) => {
    if (!exercises.length) return;
    router.push({
      pathname: '/workout-instruction',
      params: {
        start: String(startIndex),
        day: String(dayIndex),
        ...(fullSession ? { session: '1' } : {}),
      },
    });
  };

  if (loading) {
    return (
      <ScreenBackground>
        <GenerationLoader variant="workout" title="Building your workout week" />
      </ScreenBackground>
    );
  }

  if (!workout || exercises.length === 0) {
    return (
      <ScreenBackground>
        <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
          <AppHeader title="Exercise log" subtitle="7-day program" showBack />
          <View style={styles.center}>
            <Text style={styles.loadText}>Complete body metrics first to generate a plan.</Text>
            <Pressable onPress={() => router.push('/input-metrics')}>
              <Text style={styles.link}>Go to metrics</Text>
            </Pressable>
          </View>
        </ScreenScroll>
      </ScreenBackground>
    );
  }

  return (
    <ScreenBackground>
      <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
        <AppHeader title="Exercise log" subtitle="Your personalized 7-day program" showBack />

        <View style={styles.profileBadge}>
          <Text style={styles.profileFlag}>{country?.flag ?? '🌍'}</Text>
          <View style={styles.profileBody}>
            <Text style={styles.profileTitle}>
              {goalLabel} · {fitnessLabel}
            </Text>
            <Text style={styles.profileSub}>
              {country?.name ?? profile.countryName} · each exercise has its own demo photo & YouTube video
            </Text>
          </View>
          <Ionicons name="fitness" size={22} color={theme.colors.primary} />
        </View>

        <PremiumCard variant="gradient" style={styles.hero}>
          <LinearGradient colors={[...theme.colors.gradientHero]} style={StyleSheet.absoluteFill} />
          <View style={styles.heroOverlay}>
            <View style={styles.heroIconWrap}>
              <Ionicons name="barbell" size={28} color="#fff" />
            </View>
            <Text style={styles.heroTitle}>{week?.title ?? workout.title}</Text>
            <Text style={styles.heroSub}>
              {plan?.matchQuality ?? '—'} match · {workout.dayName} — {workout.theme}
            </Text>
            {week?.days?.[dayIndex]?.dietTheme ? (
              <Text style={styles.dietLink}>🍽 Pairs with meals: {week.days[dayIndex].dietTheme}</Text>
            ) : null}
            <View style={styles.chips}>
              {[
                { icon: 'time', text: `${workout.durationMin} min` },
                { icon: 'flame', text: `${workout.caloriesBurn} kcal` },
                { icon: 'trophy', text: workout.difficulty },
              ].map((c) => (
                <View key={c.text} style={styles.chip}>
                  <Ionicons name={c.icon as 'time'} size={14} color="#fff" />
                  <Text style={styles.chipText}>{c.text}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.equip}>Equipment: {workout.equipment}</Text>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${(completed / exercises.length) * 100}%` }]} />
            </View>
            <Text style={styles.progressLabel}>
              {completed}/{exercises.length} exercises done · {workout.dayName}
            </Text>
          </View>
        </PremiumCard>

        {week?.days?.length ? (
          <WeekDayPicker
            days={week.days.map((d) => ({ day: d.day, dayName: d.dayName, theme: d.theme }))}
            selected={dayIndex}
            onSelect={(i) => setActiveWorkoutDay(i)}
          />
        ) : null}

        <SectionHeader
          icon="videocam-outline"
          title={`${workout.dayName} exercises`}
          subtitle="Tap any exercise for in-app video + step-by-step form"
        />

        <Pressable
          style={styles.regenRow}
          disabled={refreshing || loading}
          onPress={() => {
            setRefreshing(true);
            void loadPlan(true);
          }}
        >
          <Text style={styles.regenText}>{refreshing ? 'Regenerating…' : 'Regenerate workout week'}</Text>
        </Pressable>

        {exercises.map((ex, i) => (
          <ExerciseThumbnailCard
            key={`${dayIndex}-${ex.id}-${i}`}
            exercise={ex}
            index={i}
            done={ex.done}
            delay={i * 50}
            onPress={() => startSession(i, false)}
          />
        ))}

        <Pressable style={styles.startBtn} onPress={() => startSession(0, true)}>
          <LinearGradient colors={[...theme.colors.gradientPrimary]} style={styles.startGrad}>
            <Ionicons name="play" size={24} color="#fff" />
            <Text style={styles.startText}>{allDone ? 'Start new session' : `Start ${workout.dayName} workout`}</Text>
          </LinearGradient>
        </Pressable>

        {allDone ? (
          <Pressable
            style={styles.resetBtn}
            onPress={() => {
              if (!plan || !week) return;
              const days = week.days.map((day, di) =>
                di === dayIndex
                  ? { ...day, exercises: day.exercises.map((e) => ({ ...e, done: false })) }
                  : day,
              );
              setPlan({
                ...plan,
                workoutWeek: { ...week, days },
                workout: { ...workout, exercises: days[dayIndex].exercises },
              });
              Alert.alert('Reset', `${workout.dayName} checklist cleared.`);
            }}
          >
            <Text style={styles.resetText}>Reset today&apos;s checklist</Text>
          </Pressable>
        ) : null}
      </ScreenScroll>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  loadText: { marginTop: 16, color: theme.colors.textSecondary, textAlign: 'center' },
  link: { marginTop: 12, color: theme.colors.primary, fontWeight: '700' },
  profileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.colors.surface,
    padding: 14,
    borderRadius: theme.radius.lg,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadow.md,
  },
  profileFlag: { fontSize: 28 },
  profileBody: { flex: 1, minWidth: 0 },
  profileTitle: { fontSize: RF(15), fontWeight: '800', color: theme.colors.text },
  profileSub: { fontSize: RF(12), color: theme.colors.textSecondary, marginTop: 4, lineHeight: RF(17) },
  regenRow: { alignItems: 'flex-end', marginBottom: theme.spacing.sm },
  regenText: { color: theme.colors.primary, fontWeight: '700', fontSize: RF(13) },
  hero: { marginBottom: theme.spacing.lg, padding: 0, overflow: 'hidden' },
  heroOverlay: { padding: theme.spacing.lg },
  heroIconWrap: {
    width: RS(52),
    height: RS(52),
    borderRadius: RS(16),
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: RS(10),
  },
  heroTitle: { fontSize: RF(22), fontWeight: '800', color: '#fff' },
  heroSub: { fontSize: RF(13), color: 'rgba(255,255,255,0.9)', marginTop: 4 },
  dietLink: { fontSize: RF(12), color: 'rgba(255,255,255,0.9)', marginTop: 8, fontWeight: '600' },
  chips: { flexDirection: 'row', gap: 8, marginTop: theme.spacing.md, flexWrap: 'wrap' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.full,
  },
  chipText: { color: '#fff', fontSize: RF(12), fontWeight: '600' },
  equip: { color: 'rgba(255,255,255,0.85)', fontSize: RF(12), marginTop: 10 },
  progressTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 4,
    marginTop: theme.spacing.lg,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#fff' },
  progressLabel: { color: 'rgba(255,255,255,0.9)', fontSize: RF(12), marginTop: 8, fontWeight: '600' },
  startBtn: { marginTop: theme.spacing.lg, borderRadius: theme.radius.full, overflow: 'hidden', ...theme.shadow.glow },
  startGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 18, gap: 10 },
  startText: { color: '#fff', fontSize: RF(18), fontWeight: '800' },
  resetBtn: { alignItems: 'center', marginTop: theme.spacing.md },
  resetText: { color: theme.colors.textSecondary, fontWeight: '600' },
});
