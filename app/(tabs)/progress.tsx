import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { ScreenBackground } from '../../src/components/ScreenBackground';
import { ScreenScroll } from '../../src/components/ScreenScroll';
import { GradientButton } from '../../src/components/GradientButton';
import { PremiumCard } from '../../src/components/ui/PremiumCard';
import { SectionHeader } from '../../src/components/ui/SectionHeader';
import { GenerationLoader, PremiumImage, WeightTrendChart, WorkoutWeekProgressChart } from '../../src/components/premium';
import { PremiumGate } from '../../src/components/PremiumGate';
import { PREMIUM_IMAGES } from '../../src/data/premiumImages';
import { useUser } from '../../src/context/UserContext';
import { getProgressSummary, saveProgressEntry, getToken } from '../../src/services/api';
import type { ProgressEntry } from '../../src/services/api';
import { getLocalWorkoutLogs } from '../../src/services/workoutLocalLog';
import { appendLocalWeightLog, getLocalWeightLogs } from '../../src/services/weightLocalLog';
import { getWeekCompletionSummary, getWorkoutWeekProgress } from '../../src/utils/workoutWeekProgress';
import { theme } from '../../src/theme';
import { RF, RS } from '../../src/theme/responsive';

function mergeEntries(server: ProgressEntry[], localWeights: ProgressEntry[], localWorkouts: ProgressEntry[]) {
  const seen = new Set<string>();
  const merged = [...server, ...localWeights, ...localWorkouts]
    .filter((entry) => {
      const key = `${entry.type}-${entry.date}-${entry.weight}-${entry.id}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return merged;
}

export default function TrackProgressScreen() {
  const { profile, plan, updateProfile } = useUser();
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<{
    latestWeight: number | null;
    changeKg: number;
    workoutsCompleted?: number;
    entries: ProgressEntry[];
  } | null>(null);
  const [localWorkouts, setLocalWorkouts] = useState<ProgressEntry[]>([]);
  const [localWeights, setLocalWeights] = useState<ProgressEntry[]>([]);
  const [modal, setModal] = useState(false);
  const [newWeight, setNewWeight] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [localWorkoutLogs, localWeightLogs] = await Promise.all([getLocalWorkoutLogs(), getLocalWeightLogs()]);
    setLocalWorkouts(localWorkoutLogs);
    setLocalWeights(localWeightLogs);

    if (!getToken()) {
      setSummary(null);
      setLoading(false);
      return;
    }

    try {
      const data = await getProgressSummary();
      setSummary(data);
    } catch {
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  const allEntries = useMemo(
    () => mergeEntries(summary?.entries ?? [], localWeights, localWorkouts),
    [summary?.entries, localWeights, localWorkouts],
  );

  const weightEntries = useMemo(
    () => allEntries.filter((e) => e.type !== 'workout' && e.type !== 'water').sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [allEntries],
  );

  const displayWeight = useMemo(() => {
    if (weightEntries.length) {
      const latest = weightEntries[weightEntries.length - 1]?.weight;
      if (latest != null) return latest;
    }
    return parseFloat(profile.weight) || 0;
  }, [weightEntries, profile.weight]);

  const change = useMemo(() => {
    if (weightEntries.length > 1) {
      const first = weightEntries[0]?.weight;
      const last = weightEntries[weightEntries.length - 1]?.weight;
      if (first != null && last != null) {
        return Math.round((last - first) * 10) / 10;
      }
    }
    return summary?.changeKg ?? 0;
  }, [weightEntries, summary?.changeKg]);

  const weekDays = useMemo(() => getWorkoutWeekProgress(plan), [plan]);
  const weekSummary = useMemo(() => getWeekCompletionSummary(weekDays), [weekDays]);

  const openModal = () => {
    setNewWeight(String(displayWeight));
    setModal(true);
  };

  const addEntry = async () => {
    const w = parseFloat(newWeight.replace(',', '.'));
    if (!w || w < 30 || w > 300) {
      Alert.alert('Invalid weight', 'Enter weight in kg (30–300)');
      return;
    }

    setSaving(true);
    try {
      await appendLocalWeightLog(w);
      updateProfile({ weight: String(w) });

      if (getToken()) {
        await saveProgressEntry(w);
      }

      setModal(false);
      Keyboard.dismiss();
      await load();
    } catch (e) {
      Alert.alert('Error', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenBackground>
      <PremiumImage uri={PREMIUM_IMAGES.progressBg} style={styles.bgImage} />
      <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
        <View style={styles.header}>
          <Text style={styles.title}>Progress</Text>
          <Pressable style={styles.addBtn} onPress={openModal} accessibilityLabel="Log weight">
            <Ionicons name="add" size={26} color="#fff" />
          </Pressable>
        </View>

        {loading ? (
          <GenerationLoader variant="general" title="Loading your progress" />
        ) : null}

        <PremiumCard variant="gradient" style={styles.weightHero}>
          <Text style={styles.heroLabel}>Current weight</Text>
          <Text style={styles.heroWeight}>
            {displayWeight} <Text style={styles.unit}>kg</Text>
          </Text>
          <View style={styles.changeRow}>
            <Ionicons name={change <= 0 ? 'trending-down' : 'trending-up'} size={18} color="#fff" />
            <Text style={styles.changeText}>
              {change === 0 ? 'Log entries to track change' : `${change > 0 ? '+' : ''}${change} kg since first entry`}
            </Text>
          </View>
        </PremiumCard>

        <View style={styles.statsRow}>
          {[
            { icon: 'body', label: 'Entries', val: String(weightEntries.length), color: theme.colors.secondary },
            {
              icon: 'barbell',
              label: 'Week',
              val: `${weekSummary.daysFullyDone}/${weekSummary.totalDays || 7}`,
              color: theme.colors.primary,
            },
            { icon: 'trophy', label: 'Goal', val: profile.goal, color: theme.colors.accent },
          ].map((s) => (
            <PremiumCard key={s.label} style={styles.statCard} padding={theme.spacing.md}>
              <Ionicons name={s.icon as 'body'} size={22} color={s.color} />
              <Text style={styles.statVal}>{s.val}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </PremiumCard>
          ))}
        </View>

        <SectionHeader
          icon="calendar-outline"
          title="Weekly workout progress"
          subtitle="Mon–Sun · animated as you complete each day"
        />
        <PremiumGate featureId="detailed_analytics" title="Detailed analytics & insights">
          <PremiumCard style={styles.chart}>
            <WorkoutWeekProgressChart
              days={weekDays}
              weekPercent={weekSummary.weekPercent}
              daysFullyDone={weekSummary.daysFullyDone}
            />
          </PremiumCard>
        </PremiumGate>

        {weekDays.some((d) => d.completed > 0) ? (
          <>
            <SectionHeader icon="checkmark-done-outline" title="Exercise checklist" subtitle="Per-day completion" />
            {weekDays.map((day) =>
              day.completed > 0 ? (
                <PremiumCard key={day.dayName} style={styles.dayCard}>
                  <View style={styles.dayHeader}>
                    <Text style={styles.dayTitle}>{day.dayName}</Text>
                    <Text style={styles.dayTheme}>{day.theme}</Text>
                    <View style={[styles.dayPill, day.fullyDone && styles.dayPillDone]}>
                      <Text style={[styles.dayPillText, day.fullyDone && styles.dayPillTextDone]}>
                        {day.completed}/{day.total}
                      </Text>
                    </View>
                  </View>
                  {day.exercises.map((ex) => (
                    <View key={ex.name} style={styles.exRow}>
                      <Ionicons
                        name={ex.done ? 'checkmark-circle' : 'ellipse-outline'}
                        size={18}
                        color={ex.done ? theme.colors.primary : theme.colors.textMuted}
                      />
                      <Text style={[styles.exName, ex.done && styles.exNameDone]} numberOfLines={1}>
                        {ex.name}
                      </Text>
                      <Text style={styles.exMeta}>{ex.sets}</Text>
                    </View>
                  ))}
                </PremiumCard>
              ) : null,
            )}
          </>
        ) : null}

        <SectionHeader icon="analytics-outline" title="Weight chart" subtitle="Recent weigh-ins" />
        <PremiumGate featureId="detailed_analytics" title="Detailed analytics & insights">
          <PremiumCard style={styles.chart}>
            <WeightTrendChart
              points={(weightEntries.length
                ? weightEntries
                    .filter((e) => e.weight != null)
                    .slice(-7)
                    .map((e, i) => ({
                      label: ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i] ?? `${i + 1}`,
                      value: e.weight as number,
                    }))
                : [displayWeight].map((v, i) => ({
                    label: ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i] ?? `${i + 1}`,
                    value: v,
                  })))}
              goal={parseFloat(profile.targetWeight) || undefined}
            />
          </PremiumCard>
        </PremiumGate>

        <SectionHeader icon="time-outline" title="Activity history" subtitle="Workouts & weigh-ins" />

        {allEntries.slice(0, 8).map((e) => {
          const isWorkout = e.type === 'workout';
          return (
            <PremiumCard key={e.id} style={styles.historyCard}>
              <View style={styles.historyRow}>
                <View style={[styles.historyIcon, isWorkout && styles.historyIconWorkout]}>
                  <Ionicons
                    name={isWorkout ? 'barbell' : 'scale'}
                    size={20}
                    color={isWorkout ? theme.colors.primary : theme.colors.secondary}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.historyDate}>{new Date(e.date).toLocaleDateString()}</Text>
                  <Text style={styles.historySub} numberOfLines={2}>
                    {isWorkout
                      ? `${e.workoutTitle || 'Workout'} · ${e.exercisesCompleted}/${e.exercisesTotal} exercises · ${e.durationMin ?? '—'} min`
                      : e.note || 'Weigh-in'}
                  </Text>
                </View>
                <Text style={styles.historyWeight}>{isWorkout ? `${e.caloriesBurn ?? '—'} kcal` : `${e.weight} kg`}</Text>
              </View>
            </PremiumCard>
          );
        })}
        {!allEntries.length ? (
          <PremiumCard>
            <Text style={styles.empty}>Complete a guided workout or tap + to log weight</Text>
          </PremiumCard>
        ) : null}
      </ScreenScroll>

      <Modal visible={modal} transparent animationType="slide" onRequestClose={() => setModal(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBg}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalBackdrop}>
              <TouchableWithoutFeedback>
                <PremiumCard style={styles.modalCard}>
                  <Text style={styles.modalTitle}>Log weight</Text>
                  <Text style={styles.modalHint}>Enter your current weight in kilograms</Text>
                  <TextInput
                    style={styles.modalInput}
                    value={newWeight}
                    onChangeText={setNewWeight}
                    keyboardType="decimal-pad"
                    placeholder="e.g. 72.5"
                    placeholderTextColor={theme.colors.textMuted}
                    autoFocus
                    selectTextOnFocus
                    returnKeyType="done"
                    onSubmitEditing={addEntry}
                  />
                  <GradientButton title={saving ? 'Saving…' : 'Save'} icon="checkmark" onPress={addEntry} />
                  <Pressable onPress={() => setModal(false)} style={styles.cancel}>
                    <Text style={styles.cancelText}>Cancel</Text>
                  </Pressable>
                </PremiumCard>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  bgImage: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.08,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.lg },
  title: { ...theme.typography.h1 },
  addBtn: {
    width: theme.layout.avatarMd,
    height: theme.layout.avatarMd,
    borderRadius: theme.layout.avatarMd / 2,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.glow,
  },
  weightHero: { marginBottom: theme.spacing.md },
  heroLabel: { color: 'rgba(255,255,255,0.9)', fontSize: RF(14) },
  heroWeight: { fontSize: RF(42), fontWeight: '800', color: '#fff', marginTop: RS(4) },
  unit: { fontSize: RF(20), fontWeight: '600' },
  changeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 12 },
  changeText: { color: '#fff', fontWeight: '600', flex: 1 },
  statsRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.lg },
  statCard: { flex: 1, alignItems: 'center' },
  statVal: { fontSize: RF(16), fontWeight: '800', marginTop: RS(8), color: theme.colors.text, textTransform: 'capitalize' },
  statLabel: { fontSize: RF(11), color: theme.colors.textSecondary, marginTop: RS(4) },
  chart: { marginBottom: theme.spacing.lg, paddingVertical: theme.spacing.xl },
  dayCard: { marginBottom: theme.spacing.sm },
  dayHeader: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: RS(8), marginBottom: RS(10) },
  dayTitle: { fontSize: RF(15), fontWeight: '800', color: theme.colors.text },
  dayTheme: { flex: 1, fontSize: RF(12), color: theme.colors.textSecondary, minWidth: RS(80) },
  dayPill: {
    backgroundColor: theme.colors.backgroundAlt,
    paddingHorizontal: RS(10),
    paddingVertical: RS(4),
    borderRadius: theme.radius.full,
  },
  dayPillDone: { backgroundColor: theme.colors.successSoft },
  dayPillText: { fontSize: RF(12), fontWeight: '700', color: theme.colors.textMuted },
  dayPillTextDone: { color: theme.colors.primary },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: RS(8), marginBottom: RS(6) },
  exName: { flex: 1, fontSize: RF(13), color: theme.colors.textSecondary },
  exNameDone: { color: theme.colors.text, fontWeight: '600' },
  exMeta: { fontSize: RF(11), color: theme.colors.textMuted, fontWeight: '600' },
  historyCard: { marginBottom: theme.spacing.sm },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  historyIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: theme.colors.secondarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyIconWorkout: { backgroundColor: theme.colors.successSoft },
  historyDate: { fontSize: 16, fontWeight: '700' },
  historySub: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 4 },
  historyWeight: { fontSize: 18, fontWeight: '800', color: theme.colors.primary },
  empty: { color: theme.colors.textSecondary, textAlign: 'center' },
  modalBg: { flex: 1 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalCard: { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingBottom: 32 },
  modalTitle: { ...theme.typography.h2, marginBottom: theme.spacing.sm, color: theme.colors.text },
  modalHint: { fontSize: RF(14), color: theme.colors.textSecondary, marginBottom: theme.spacing.md },
  modalInput: {
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.md,
    padding: 16,
    fontSize: RF(18),
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg,
  },
  cancel: { alignItems: 'center', marginTop: 12 },
  cancelText: { color: theme.colors.textSecondary, fontWeight: '600' },
});
