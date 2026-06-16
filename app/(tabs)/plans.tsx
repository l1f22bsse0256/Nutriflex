import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenBackground } from '../../src/components/ScreenBackground';
import { ScreenScroll } from '../../src/components/ScreenScroll';
import { PremiumCard } from '../../src/components/ui/PremiumCard';
import { useUser } from '../../src/context/UserContext';
import { useTodayProgress } from '../../src/hooks/useTodayProgress';
import { getCountryByCode } from '../../src/data/countries';
import { theme } from '../../src/theme';
import { RF, RS } from '../../src/theme/responsive';

export default function PlansScreen() {
  const router = useRouter();
  const { plan, aiDietMeta, profile, syncFromBackend } = useUser();
  const { caloriesConsumed, calorieTarget, todayProgress } = useTodayProgress();
  const country = getCountryByCode(profile.countryCode);
  const eaten = caloriesConsumed;
  const kcalTarget = calorieTarget;
  const mealProgress = { completed: todayProgress.mealsDone, total: todayProgress.totalMeals };

  useFocusEffect(
    useCallback(() => {
      void syncFromBackend();
    }, [syncFromBackend]),
  );

  const openFoodDiary = () => {
    if (!plan) {
      Alert.alert('Metrics required', 'Complete Body Metrics and generate your plan first.', [
        { text: 'Go to metrics', onPress: () => router.push('/input-metrics') },
        { text: 'Cancel', style: 'cancel' },
      ]);
      return;
    }
    router.push('/diet-plan');
  };

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <ScreenBackground>
      <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
        <Text style={styles.title}>Diary</Text>
        <Text style={styles.date}>{today}</Text>

        <PremiumCard variant="gradient" style={styles.summary}>
          <Text style={styles.summaryLabel}>TODAY&apos;S NUTRITION</Text>
          <Text style={styles.summaryVal}>
            {eaten.toLocaleString()} / {kcalTarget.toLocaleString()} kcal eaten
          </Text>
          <View style={styles.summaryBar}>
            <View style={[styles.summaryFill, { width: `${Math.min(100, (eaten / Math.max(1, kcalTarget)) * 100)}%` }]} />
          </View>
          <Text style={styles.summaryMeals}>
            {mealProgress.completed}/{mealProgress.total} meals marked done · live from food diary
          </Text>
          {country ? (
            <Text style={styles.summaryCountry}>
              {country.flag} Meals tuned for {country.name}
            </Text>
          ) : null}
        </PremiumCard>

        <Pressable onPress={openFoodDiary} style={({ pressed }) => [pressed && styles.pressed]}>
          <LinearGradient colors={['#FFF7ED', theme.colors.surface]} style={styles.planCard}>
            <View style={[styles.iconBox, { backgroundColor: theme.colors.accent }]}>
              <Ionicons name="restaurant" size={28} color="#fff" />
            </View>
            <View style={styles.planInfo}>
              <Text style={styles.planTitle}>Food diary</Text>
              <Text style={styles.planSub}>
                {aiDietMeta?.countryName
                  ? `${aiDietMeta.countryName} meals · ${calorieTarget} kcal/day`
                  : plan
                    ? 'Tap for country-specific meals'
                    : 'Complete body metrics first'}
              </Text>
            </View>
            <View style={styles.chevronBox}>
              <Ionicons name="chevron-forward" size={20} color={theme.colors.primary} />
            </View>
          </LinearGradient>
        </Pressable>

        <Pressable onPress={() => router.push('/workout-plan')} style={({ pressed }) => [pressed && styles.pressed]}>
          <LinearGradient colors={[theme.colors.successSoft, theme.colors.surface]} style={styles.planCard}>
            <View style={[styles.iconBox, { backgroundColor: theme.colors.primary }]}>
              <Ionicons name="barbell" size={28} color="#fff" />
            </View>
            <View style={styles.planInfo}>
              <Text style={styles.planTitle}>Exercise log</Text>
              <Text style={styles.planSub}>Workout · {plan?.workout.exercises.length ?? 6} exercises</Text>
            </View>
            <View style={styles.chevronBox}>
              <Ionicons name="chevron-forward" size={20} color={theme.colors.primary} />
            </View>
          </LinearGradient>
        </Pressable>

        <Pressable style={styles.addMeal} onPress={openFoodDiary}>
          <LinearGradient colors={[...theme.colors.gradientPrimary]} style={styles.addBtn}>
            <Ionicons name="add" size={22} color="#fff" />
            <Text style={styles.addText}>Log food</Text>
          </LinearGradient>
        </Pressable>
      </ScreenScroll>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  title: { ...theme.typography.h1 },
  date: { color: theme.colors.textSecondary, marginBottom: theme.spacing.lg, fontWeight: '500' },
  summary: { marginBottom: theme.spacing.lg },
  summaryLabel: { color: 'rgba(255,255,255,0.9)', fontSize: RF(12), fontWeight: '700', letterSpacing: 0.8 },
  summaryVal: { fontSize: RF(30), fontWeight: '800', color: '#fff', marginTop: RS(8) },
  summaryBar: {
    height: 10,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 5,
    marginTop: 16,
    overflow: 'hidden',
  },
  summaryFill: { height: '100%', backgroundColor: '#fff', borderRadius: 5 },
  summaryCountry: { color: 'rgba(255,255,255,0.9)', fontSize: RF(13), marginTop: RS(12), fontWeight: '600' },
  summaryMeals: { color: 'rgba(255,255,255,0.85)', fontSize: RF(12), marginTop: RS(8), fontWeight: '600' },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: theme.radius.xl,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    ...theme.shadow.md,
  },
  pressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
  iconBox: {
    width: theme.layout.avatarLg,
    height: theme.layout.avatarLg,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  planInfo: { flex: 1 },
  planTitle: { fontSize: RF(18), fontWeight: '800', color: theme.colors.text },
  planSub: { fontSize: RF(13), color: theme.colors.textSecondary, marginTop: RS(4), lineHeight: RF(18) },
  chevronBox: {
    width: RS(36),
    height: RS(36),
    borderRadius: RS(18),
    backgroundColor: theme.colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMeal: { marginTop: theme.spacing.lg },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: theme.radius.xl,
    ...theme.shadow.glow,
  },
  addText: { color: '#fff', fontWeight: '800', fontSize: RF(16) },
});
