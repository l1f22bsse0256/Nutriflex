import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ExerciseDemo } from '../src/components/ExerciseDemo';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { GradientButton } from '../src/components/GradientButton';
import { AppHeader } from '../src/components/ui/AppHeader';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import { useAppBack } from '../src/navigation/useAppBack';
import { useUser } from '../src/context/UserContext';
import { LOCAL_VIDEOS } from '../src/data/exerciseVideos';
import { getExerciseGuide } from '../src/data/exerciseGuides';
import { saveWorkoutComplete, updateProfile as saveProfileApi, getToken } from '../src/services/api';
import { appendLocalWorkoutLog } from '../src/services/workoutLocalLog';
import { theme } from '../src/theme';
import { RF, RS } from '../src/theme/responsive';

export default function WorkoutInstructionScreen() {
  const router = useRouter();
  const goBack = useAppBack('/workout-plan');
  const params = useLocalSearchParams<{ session?: string; start?: string; day?: string }>();
  const { plan, profile, setExerciseDone, setPlan, onWorkoutComplete } = useUser();
  const dayIndex = parseInt(params.day || String(plan?.workout.dayIndex ?? 0), 10);
  const exercises = plan?.workout.exercises ?? [];
  const total = exercises.length;

  const startAt = useMemo(() => {
    const s = parseInt(params.start ?? '0', 10);
    const clamped = Math.min(Math.max(0, s), Math.max(0, total - 1));

    // Full-session launch only (Start workout button): open first incomplete exercise
    if (params.session === '1' && s === 0) {
      const firstOpen = exercises.findIndex((e) => !e.done);
      if (firstOpen >= 0) return firstOpen;
    }

    return clamped;
  }, [params.session, params.start, exercises, total]);

  const [index, setIndex] = useState(startAt);
  const [phase, setPhase] = useState<'active' | 'complete'>('active');
  const [seconds, setSeconds] = useState(0);
  const [saving, setSaving] = useState(false);
  const [paused, setPaused] = useState(false);

  const ex = exercises[index];
  const guide = ex ? getExerciseGuide(ex.name) : null;
  const doneCount = exercises.filter((e) => e.done).length;
  const instructions = ex?.instructions?.length ? ex.instructions : guide?.cues ?? [];
  const targetMuscles = ex?.targetMuscles || ex?.muscles || guide?.muscles || '—';
  const equipment = ex?.equipment || plan?.workout.equipment || 'Gym basics';
  const difficulty = ex?.difficulty || ex?.level || plan?.workout.difficulty || 'Beginner';

  useEffect(() => {
    setIndex(startAt);
    setSeconds(0);
    setPaused(false);
    setPhase('active');
  }, [startAt]);

  useEffect(() => {
    if (phase !== 'active' || paused) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase, paused, index]);

  const fmt = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const finishWorkout = useCallback(async () => {
    if (!plan) return;
    setSaving(true);
    const allMarked = plan.workout.exercises.map((e) => ({ ...e, done: true }));
    let finalPlan = { ...plan, workout: { ...plan.workout, exercises: allMarked } };
    if (plan.workoutWeek?.days?.length) {
      const days = plan.workoutWeek.days.map((day, di) =>
        di === dayIndex ? { ...day, exercises: allMarked } : day,
      );
      finalPlan = { ...finalPlan, workoutWeek: { ...plan.workoutWeek, days } };
    }
    setPlan(finalPlan);
    onWorkoutComplete();
    const durationMin = Math.max(1, Math.round(seconds / 60));
    const payload = {
      workoutTitle: plan.workout.title,
      exercisesCompleted: total,
      exercisesTotal: total,
      durationMin,
      caloriesBurn: plan.workout.caloriesBurn,
      exerciseNames: exercises.map((e) => e.name),
    };
    try {
      if (getToken()) {
        await saveWorkoutComplete(payload);
        await saveProfileApi({ plan: finalPlan });
      } else {
        await appendLocalWorkoutLog({
          type: 'workout',
          weight: parseFloat(profile.weight) || null,
          bodyFat: null,
          note: `Completed ${plan.workout.title}`,
          date: new Date().toISOString(),
          workoutTitle: payload.workoutTitle,
          exercisesCompleted: payload.exercisesCompleted,
          exercisesTotal: payload.exercisesTotal,
          durationMin: payload.durationMin,
          caloriesBurn: payload.caloriesBurn,
        });
      }
      setPhase('complete');
    } catch (e) {
      Alert.alert('Could not save progress', (e as Error).message);
    } finally {
      setSaving(false);
    }
  }, [plan, seconds, total, exercises, setPlan, dayIndex, onWorkoutComplete, profile.weight]);

  const markDoneAndNext = () => {
    if (!ex) return;
    if (!ex.done) setExerciseDone(index, true, dayIndex);
    const nextDone = exercises.map((e, i) => (i === index ? { ...e, done: true } : e));
    const allDone = nextDone.every((e) => e.done);

    if (allDone) {
      void finishWorkout();
      return;
    }
    const nextIndex = exercises.findIndex((e, i) => i > index && !e.done);
    if (nextIndex >= 0) {
      setIndex(nextIndex);
    } else {
      const firstRemaining = nextDone.findIndex((e) => !e.done);
      setIndex(firstRemaining >= 0 ? firstRemaining : index + 1);
    }
  };

  if (!plan || !ex) {
    return (
      <ScreenBackground>
        <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
          <AppHeader title="Exercise details" subtitle="Workout session" showBack backFallbackHref="/workout-plan" />
          <View style={styles.center}>
            <Text style={styles.empty}>No workout loaded. Generate a plan first.</Text>
            <Pressable onPress={goBack}>
              <Text style={styles.link}>Back to training</Text>
            </Pressable>
          </View>
        </ScreenScroll>
      </ScreenBackground>
    );
  }

  if (phase === 'complete') {
    return (
      <ScreenBackground>
        <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
          <AppHeader title="Workout complete" subtitle="Session saved" showBack backFallbackHref="/workout-plan" />
          <View style={styles.completeWrap}>
          <LinearGradient colors={[...theme.colors.gradientHero]} style={styles.completeHero}>
            <Ionicons name="trophy" size={64} color="#fff" />
            <Text style={styles.completeTitle}>Workout complete!</Text>
            <Text style={styles.completeSub}>
              {total} exercises · {fmt(seconds)} · {plan.workout.caloriesBurn} kcal
            </Text>
          </LinearGradient>
          <PremiumCard variant="elevated">
            <Text style={styles.completeBody}>Progress updated. Great session, {profile.name}!</Text>
          </PremiumCard>
          <GradientButton
            title="View progress"
            icon="stats-chart"
            onPress={() => router.push('/(tabs)/progress')}
          />
          <Pressable style={styles.secondaryBtn} onPress={goBack}>
            <Text style={styles.secondaryText}>Back to exercise log</Text>
          </Pressable>
          </View>
        </ScreenScroll>
      </ScreenBackground>
    );
  }

  return (
    <ScreenBackground>
      <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
        <AppHeader
          title={ex.name}
          subtitle={`Exercise ${index + 1} of ${total}`}
          showBack
          backFallbackHref="/workout-plan"
        />
        <View style={styles.progressRow}>
          <View style={styles.progressWrap}>
            <Text style={styles.progressText}>
              {doneCount}/{total} completed
            </Text>
            <View style={styles.bar}>
              <View style={[styles.barFill, { width: `${((index + 1) / total) * 100}%` }]} />
            </View>
          </View>
          <View style={styles.timerChip}>
            <Ionicons name="time-outline" size={14} color={theme.colors.primary} />
            <Text style={styles.timerChipText}>{fmt(seconds)}</Text>
          </View>
        </View>

        <ExerciseDemo
          key={`demo-${index}-${ex.id}-${ex.youtubeVideoId ?? ex.youtubeUrl ?? ex.name}`}
          exerciseName={ex.name}
          imageUrl={ex.imageUrl}
          thumbnailUrl={ex.thumbnailUrl}
          videoUrl={ex.videoUrl}
          youtubeUrl={ex.youtubeUrl}
          youtubeVideoId={ex.youtubeVideoId}
          instructions={instructions}
          fallbackVideo={guide?.videoSource ?? LOCAL_VIDEOS.default}
          fallbackTitle={guide?.title ?? ex.name}
        />

        <PremiumCard variant="elevated">
          <Text style={styles.exName}>{ex.name}</Text>
          <Text style={styles.exMeta}>
            {ex.sets} · {ex.reps}
          </Text>
          <View style={styles.detailRow}>
            <View style={styles.detailChip}>
              <Text style={styles.detailLabel}>Muscles</Text>
              <Text style={styles.detailValue}>{targetMuscles}</Text>
            </View>
            <View style={styles.detailChip}>
              <Text style={styles.detailLabel}>Equipment</Text>
              <Text style={styles.detailValue}>{equipment}</Text>
            </View>
            <View style={styles.detailChip}>
              <Text style={styles.detailLabel}>Difficulty</Text>
              <Text style={styles.detailValue}>{difficulty}</Text>
            </View>
          </View>
          {ex.done ? (
            <View style={styles.doneBadge}>
              <Ionicons name="checkmark-circle" size={18} color={theme.colors.success} />
              <Text style={styles.doneBadgeText}>Completed</Text>
            </View>
          ) : null}
        </PremiumCard>

        <View style={styles.controls}>
          <Pressable
            style={[styles.roundBtn, { backgroundColor: theme.colors.secondary }]}
            onPress={() => setPaused((p) => !p)}
          >
            <Ionicons name={paused ? 'play' : 'pause'} size={24} color="#fff" />
          </Pressable>
          <GradientButton
            title={saving ? 'Saving…' : ex.done ? 'Next exercise' : 'Mark done & next'}
            icon="checkmark-circle"
            loading={saving}
            onPress={markDoneAndNext}
            style={styles.mainBtn}
          />
          <Pressable
            style={[styles.roundBtn, { backgroundColor: theme.colors.error }]}
            onPress={() =>
              Alert.alert('End workout?', 'Progress for completed exercises is saved.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'End', style: 'destructive', onPress: goBack },
              ])
            }
          >
            <Ionicons name="stop" size={20} color="#fff" />
          </Pressable>
        </View>

        {index < total - 1 ? (
          <Pressable style={styles.skip} onPress={() => setIndex(index + 1)}>
            <Text style={styles.skipText}>Skip to next without marking</Text>
          </Pressable>
        ) : null}
      </ScreenScroll>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  center: { justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg, minHeight: RS(200) },
  empty: { color: theme.colors.textSecondary, textAlign: 'center' },
  link: { marginTop: 12, color: theme.colors.primary, fontWeight: '700' },
  progressRow: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.md, gap: RS(12) },
  progressWrap: { flex: 1, minWidth: 0 },
  progressText: { fontWeight: '800', fontSize: RF(14), color: theme.colors.text },
  bar: { height: 8, backgroundColor: theme.colors.border, borderRadius: 4, overflow: 'hidden', marginTop: 8 },
  barFill: { height: '100%', backgroundColor: theme.colors.primary },
  timerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.successSoft,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
  },
  timerChipText: { fontWeight: '800', color: theme.colors.primaryDark, fontSize: RF(13) },
  exName: { fontSize: RF(22), fontWeight: '800', color: theme.colors.text },
  exMeta: { fontSize: RF(14), color: theme.colors.textSecondary, marginTop: 6, fontWeight: '600' },
  detailRow: { flexDirection: 'row', flexWrap: 'wrap', gap: RS(8), marginTop: RS(12) },
  detailChip: {
    flexGrow: 1,
    minWidth: '30%',
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.md,
    padding: RS(10),
  },
  detailLabel: { fontSize: RF(10), color: theme.colors.textMuted, fontWeight: '700', textTransform: 'uppercase' },
  detailValue: { fontSize: RF(12), color: theme.colors.text, fontWeight: '700', marginTop: 4 },
  doneBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  doneBadgeText: { color: theme.colors.success, fontWeight: '700' },
  instTitle: { ...theme.typography.h3, marginBottom: theme.spacing.md },
  cue: { flexDirection: 'row', gap: 12, marginBottom: 12, alignItems: 'flex-start' },
  cueNum: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  cueNumText: { color: '#fff', fontWeight: '800', fontSize: RF(13) },
  cueText: { flex: 1, fontSize: RF(15), lineHeight: RF(22), color: theme.colors.text, minWidth: 0 },
  emptyInst: { fontSize: RF(14), color: theme.colors.textMuted, lineHeight: RF(20) },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: theme.spacing.lg },
  roundBtn: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  mainBtn: { flex: 1 },
  skip: { alignItems: 'center', marginTop: theme.spacing.md },
  skipText: { color: theme.colors.textMuted, fontWeight: '600', fontSize: RF(13) },
  completeWrap: { justifyContent: 'center' },
  completeHero: {
    borderRadius: theme.radius.xxl,
    padding: theme.spacing.xxxl,
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  completeTitle: { fontSize: RF(28), fontWeight: '800', color: '#fff', marginTop: 16 },
  completeSub: { fontSize: RF(15), color: 'rgba(255,255,255,0.9)', marginTop: 8, textAlign: 'center' },
  completeBody: { fontSize: RF(16), lineHeight: RF(24), color: theme.colors.textSecondary, textAlign: 'center' },
  secondaryBtn: { alignItems: 'center', marginTop: theme.spacing.lg },
  secondaryText: { color: theme.colors.primary, fontWeight: '700', fontSize: RF(16) },
});
