import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { MealDishCard } from '../src/components/MealDishCard';
import { MealTutorialModal } from '../src/components/MealTutorialModal';
import { RecipeModal } from '../src/components/RecipeModal';
import { GenerationLoader } from '../src/components/premium';
import { WeekDayPicker } from '../src/components/WeekDayPicker';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { AppHeader } from '../src/components/ui/AppHeader';
import { MacroBar } from '../src/components/ui/MacroBar';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import { ProgressRing } from '../src/components/ui/ProgressRing';
import { useUser } from '../src/context/UserContext';
import { usePremium } from '../src/context/PremiumContext';
import { useTodayProgress } from '../src/hooks/useTodayProgress';
import { getCountryByCode } from '../src/data/countries';
import { generateDiet, type DietFoodItem, type GeneratedDiet } from '../src/services/api';
import { getMealYoutubeSearchUrl, hasVerifiedMealVideo } from '../src/utils/mealMediaHelpers';
import { profileToDietPayload, dietCacheKeyFromProfile } from '../src/services/dietMetrics';
import { dietMediaNeedsRefresh, getDietDays, normalizeGeneratedDiet, sumDayMacros } from '../src/utils/dietHelpers';
import { computeBaseCalorieTarget } from '../src/utils/dailyProgress';
import { todayDietDayIndex } from '../src/utils/dateUtils';
import { openYoutubeUrl } from '../src/utils/youtube';
import {
  assignMealItemIds,
  countCompletedMeals,
  sumConsumedMacrosForDay,
} from '../src/utils/mealTracking';
import {
  AI_DIET_UNAVAILABLE_MESSAGE,
  isAiDietUnavailableError,
  isAiGeneratedDietSource,
} from '../src/utils/dietAi';
import { theme } from '../src/theme';
import { RF, RS } from '../src/theme/responsive';

const mealIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
  Breakfast: 'sunny',
  Lunch: 'restaurant',
  Dinner: 'moon',
  Snack: 'cafe',
};

function sourceLabel(source: string, goal?: string, kcal?: number, country?: string) {
  const goalLine = goal
    ? `${goal === 'lose' ? 'Weight loss' : goal === 'gain' ? 'Muscle gain' : 'Maintain'} · ${kcal ?? '—'} kcal/day`
    : '';
  const countryBit = country ? ` · ${country} cuisine` : '';
  if (isAiGeneratedDietSource(source)) {
    return { title: '7-day food diary', sub: (goalLine || 'Weekly meals') + countryBit };
  }
  return { title: 'Food diary', sub: 'Complete input metrics first' };
}

function planBadgeLabel(source: string) {
  if (isAiGeneratedDietSource(source)) return 'Personalized plan';
  return 'personalized plan';
}

export default function DietPlanScreen() {
  const router = useRouter();
  const { plan, profile, aiDiet, aiDietMeta, setAiDiet, setMealDone, syncFromBackend } = useUser();
  const { isPremium } = usePremium();
  const {
    calorieTarget: connectedCalorieTarget,
    workoutBurn,
    macroGoals: connectedMacroGoals,
    caloriesConsumed: todayConsumed,
    caloriesRemaining: todayRemaining,
    mealsCompletedToday,
    totalMealsToday,
    macros: todayMacros,
  } = useTodayProgress();
  const [dietUnavailable, setDietUnavailable] = useState(false);
  const [source, setSource] = useState(aiDietMeta?.source || '');
  const [dietGoal, setDietGoal] = useState(aiDietMeta?.goal || '');
  const [initialLoading, setInitialLoading] = useState(() => !aiDiet);
  const [refreshing, setRefreshing] = useState(false);
  const [dayIndex, setDayIndex] = useState(todayDietDayIndex);
  const [recipeItem, setRecipeItem] = useState<DietFoodItem | null>(null);
  const [tutorialItem, setTutorialItem] = useState<DietFoodItem | null>(null);

  const displayDiet = aiDiet;
  const days = useMemo(() => getDietDays(displayDiet), [displayDiet]);
  const activeDay = days[dayIndex] ?? days[0];
  const hasPlanData = days.length > 0 && Boolean(activeDay?.meals?.length);
  const isToday = dayIndex === todayDietDayIndex();
  const calorieTarget = connectedCalorieTarget;
  const dayMacros = activeDay ? sumDayMacros(activeDay) : { protein: 0, carbs: 0, fat: 0, kcal: 0 };
  const consumed = isToday ? todayMacros : activeDay ? sumConsumedMacrosForDay(activeDay) : { protein: 0, carbs: 0, fat: 0, kcal: 0 };
  const mealProgress = isToday
    ? { completed: mealsCompletedToday, total: totalMealsToday }
    : activeDay
      ? countCompletedMeals(activeDay)
      : { completed: 0, total: 0 };
  const eaten = isToday ? todayConsumed : consumed.kcal;
  const kcalLeft = isToday ? todayRemaining : Math.max(0, calorieTarget - consumed.kcal);
  const macroProteinGoal = connectedMacroGoals.protein;
  const macroCarbsGoal = connectedMacroGoals.carbs;
  const macroFatGoal = connectedMacroGoals.fat;
  const showFullLoader = initialLoading && !hasPlanData;

  const country = getCountryByCode(profile.countryCode);
  const countryLabel = aiDietMeta?.countryName || profile.countryName || country?.name;
  const labels = sourceLabel(source, dietGoal || profile.goal, calorieTarget, countryLabel);
  const isAiPlan = isAiGeneratedDietSource(source);
  const goalLabel =
    (dietGoal || profile.goal) === 'lose'
      ? 'Weight loss'
      : (dietGoal || profile.goal) === 'gain'
        ? 'Muscle gain'
        : 'Maintain weight';
  const healthBits = [
    profile.hypertension === 'Yes' ? 'low-sodium' : null,
    profile.diabetes === 'Yes' ? 'diabetes-friendly' : null,
  ].filter(Boolean);

  const toggleMealDone = useCallback(
    (item: DietFoodItem, done: boolean) => {
      const itemId = item.itemId;
      if (!itemId) return;
      setMealDone(itemId, done);
    },
    [setMealDone],
  );

  const openRecipe = useCallback((item: DietFoodItem) => {
    setRecipeItem(item);
  }, []);

  const watchTutorial = useCallback((item: DietFoodItem) => {
    if (hasVerifiedMealVideo(item)) {
      setTutorialItem(item);
      return;
    }
    const url = getMealYoutubeSearchUrl(item);
    if (url) {
      void openYoutubeUrl(url);
      return;
    }
    setRecipeItem(item);
  }, []);

  const metricsKey = JSON.stringify(profileToDietPayload(profile));
  const profileCacheKey = useMemo(() => dietCacheKeyFromProfile(profile), [metricsKey]);
  const prevMetricsRef = useRef(metricsKey);
  const loadInFlightRef = useRef(false);

  const applyDietResult = useCallback(
    async (diet: GeneratedDiet, res: { source?: string; goal?: string; calorieTarget?: number }) => {
      const normalized = assignMealItemIds(normalizeGeneratedDiet(diet) ?? diet, profile.countryCode);
      const cacheKey = dietCacheKeyFromProfile(profile);
      await setAiDiet(normalized, {
        source: res.source || '',
        goal: res.goal || profile.goal,
        calorieTarget: computeBaseCalorieTarget(profile, plan) || res.calorieTarget || 2200,
        countryName: profile.countryName,
        cacheKey,
      });
      setSource(res.source || '');
      setDietGoal(res.goal || profile.goal);
      setDayIndex(0);
    },
    [plan, profile, setAiDiet],
  );

  const loadAiDiet = useCallback(
    async (refresh = false, background = false) => {
      if (!plan) {
        setInitialLoading(false);
        Alert.alert('Complete your metrics', 'Go to Input Metrics and tap Generate my plan first.', [
          { text: 'OK', onPress: () => router.push('/input-metrics') },
        ]);
        return;
      }

      if (refresh && !isPremium) {
        Alert.alert(
          'Premium required',
          'Regenerating your weekly meal plan is a Premium feature.',
          [
            { text: 'Upgrade', onPress: () => router.push('/subscription') },
            { text: 'Cancel', style: 'cancel' },
          ],
        );
        return;
      }

      if (loadInFlightRef.current) return;
      loadInFlightRef.current = true;

      if (background) setRefreshing(true);
      else setInitialLoading(true);

      try {
        const metrics = profileToDietPayload(profile);
        const res = await generateDiet(refresh, metrics, plan?.workoutWeek ?? null);
        if (!isAiGeneratedDietSource(res.source)) {
          throw new Error(AI_DIET_UNAVAILABLE_MESSAGE);
        }
        setDietUnavailable(false);
        await applyDietResult(res.diet, res);
      } catch (e) {
        const err = e as Error & { friendlyMessage?: string; status?: number; code?: string };
        if (err.status === 422 || err.code === 'PLAN_VALIDATION_FAILED') {
          setDietUnavailable(true);
          await setAiDiet(null, null);
          Alert.alert(
            'Could not generate plan',
            err.friendlyMessage || err.message || 'Your meal plan could not be generated. Please try again.',
          );
          return;
        }
        if (isAiDietUnavailableError(e) || isAiDietUnavailableError({ message: (e as Error).message })) {
          if (!background || !hasPlanData) {
            setDietUnavailable(true);
            await setAiDiet(null, null);
          } else {
            Alert.alert('Diet unavailable', AI_DIET_UNAVAILABLE_MESSAGE);
          }
          return;
        }
        const msg = (e as Error).message;
        if (refresh && msg.toLowerCase().includes('premium')) {
          Alert.alert('Premium required', msg, [
            { text: 'Upgrade', onPress: () => router.push('/subscription') },
            { text: 'OK', style: 'cancel' },
          ]);
          return;
        }
        if (!background && !hasPlanData) {
          setDietUnavailable(true);
          await setAiDiet(null, null);
          Alert.alert('Diet unavailable', AI_DIET_UNAVAILABLE_MESSAGE);
        }
      } finally {
        loadInFlightRef.current = false;
        setInitialLoading(false);
        setRefreshing(false);
      }
    },
    [applyDietResult, hasPlanData, isPremium, plan, profile, router, setAiDiet],
  );

  useFocusEffect(
    useCallback(() => {
      void syncFromBackend();
    }, [syncFromBackend]),
  );

  useFocusEffect(
    useCallback(() => {
      if (!plan) {
        setInitialLoading(false);
        return;
      }

      const metricsChanged = prevMetricsRef.current !== metricsKey;
      prevMetricsRef.current = metricsKey;

      const cacheStillValid =
        Boolean(aiDiet && getDietDays(aiDiet).length > 0 && isAiGeneratedDietSource(aiDietMeta?.source)) &&
        (!aiDietMeta?.cacheKey || aiDietMeta.cacheKey === profileCacheKey);

      const mediaStale = dietMediaNeedsRefresh(aiDiet);

      if (cacheStillValid && !metricsChanged && !mediaStale) {
        setSource(aiDietMeta?.source || '');
        setDietGoal(aiDietMeta?.goal || profile.goal);
        setInitialLoading(false);
        return;
      }

      if (cacheStillValid && !metricsChanged && mediaStale) {
        setSource(aiDietMeta?.source || '');
        setDietGoal(aiDietMeta?.goal || profile.goal);
        void loadAiDiet(false, true);
        return;
      }

      if (metricsChanged) {
        setSource('');
      } else if (aiDiet) {
        setSource(aiDietMeta?.source || '');
        setDietGoal(aiDietMeta?.goal || profile.goal);
      }

      const showCachedWhileLoading = Boolean(
        aiDiet &&
          getDietDays(aiDiet).length > 0 &&
          isAiGeneratedDietSource(aiDietMeta?.source) &&
          !metricsChanged,
      );
      void loadAiDiet(false, showCachedWhileLoading);
    }, [plan, metricsKey, profileCacheKey, aiDiet, aiDietMeta, profile.goal, loadAiDiet]),
  );

  if (!plan) {
    return (
      <ScreenBackground>
        <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
          <AppHeader title="Food diary" subtitle="Complete input metrics first" showBack />
          <PremiumCard>
            <Text style={styles.dietText}>
              Complete Input Metrics and tap Generate my plan. Then open Food diary for your 7-day plan.
            </Text>
          </PremiumCard>
        </ScreenScroll>
      </ScreenBackground>
    );
  }

  if (dietUnavailable && !hasPlanData) {
    return (
      <ScreenBackground>
        <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
          <AppHeader title="Food diary" subtitle="Weekly meal plan" showBack />
          <PremiumCard>
            <Text style={styles.unavailableTitle}>{AI_DIET_UNAVAILABLE_MESSAGE}</Text>
            <Text style={styles.dietText}>
              Your workout plan is ready, but we could not generate your meals right now.
            </Text>
            <Pressable
              style={styles.retryBtn}
              onPress={() => {
                setDietUnavailable(false);
                void loadAiDiet(false);
              }}
            >
              <Text style={styles.retryBtnText}>Try again</Text>
            </Pressable>
          </PremiumCard>
        </ScreenScroll>
      </ScreenBackground>
    );
  }

  if (showFullLoader) {
    return (
      <ScreenBackground>
        <View style={styles.loaderScreen}>
          <AppHeader title={labels.title} subtitle="Preparing your weekly meals…" showBack />
          <GenerationLoader variant="diet" title="Building your food diary" />
        </View>
      </ScreenBackground>
    );
  }

  return (
    <ScreenBackground>
      <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
        <AppHeader title={labels.title} subtitle={labels.sub} showBack />

        {refreshing ? (
          <View style={styles.refreshBanner}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text style={styles.refreshBannerText}>Updating your meal plan…</Text>
          </View>
        ) : null}

        {isAiPlan ? (
          <View style={styles.aiBadge}>
            <Text style={styles.countryFlag}>{country?.flag ?? '🌍'}</Text>
            <View style={styles.aiBadgeBody}>
              <Text style={styles.aiBadgeTitle}>
                {countryLabel} cuisine · {planBadgeLabel(source)}
              </Text>
              <Text style={styles.aiBadgeText} numberOfLines={3}>
                {goalLabel} · {calorieTarget} kcal/day
                {workoutBurn > 0 ? ` · +${workoutBurn} kcal workout` : ''}
                {healthBits.length ? ` · ${healthBits.join(' · ')}` : ''}
              </Text>
            </View>
            <Ionicons name="sparkles" size={20} color={theme.colors.primary} />
          </View>
        ) : null}

        <LinearGradient colors={[...theme.colors.gradientHero]} style={styles.hero}>
          <View style={styles.heroRow}>
            <ProgressRing
              size={90}
              progress={Math.min(1, eaten / Math.max(1, calorieTarget))}
              value={String(eaten)}
              label={`/ ${calorieTarget}`}
              color="#fff"
              trackColor="rgba(255,255,255,0.3)"
            />
            <View>
              <Text style={styles.heroTitle}>{activeDay?.dayName ?? 'Weekly'} nutrition</Text>
              <Text style={styles.heroSub}>
                {isToday ? 'Live tracking · ' : ''}
                {mealProgress.completed}/{mealProgress.total} meals logged
              </Text>
              <Text style={styles.remaining}>{kcalLeft} kcal left{isToday ? ' today' : ''}</Text>
            </View>
          </View>
        </LinearGradient>

        {days.length > 0 ? (
          <WeekDayPicker days={days} selected={dayIndex} onSelect={setDayIndex} />
        ) : null}

        <PremiumCard style={styles.macroCard} variant="elevated">
          <Text style={styles.macroHead}>
            MACRONUTRIENTS · {activeDay?.dayName} · eaten / goal
          </Text>
          <MacroBar label="Protein" current={consumed.protein} goal={macroProteinGoal} color={theme.colors.protein} />
          <MacroBar label="Carbs" current={consumed.carbs} goal={macroCarbsGoal} color={theme.colors.carbs} />
          <MacroBar label="Fat" current={consumed.fat} goal={macroFatGoal} color={theme.colors.fat} />
          <Text style={styles.plannedHint}>
            Planned for day: {dayMacros.kcal} kcal · tap Done eating on each dish to track live
          </Text>
        </PremiumCard>

        <View style={styles.sectionRow}>
          <Text style={styles.section}>{activeDay?.dayName ?? 'Weekly'} meals</Text>
          <Pressable
            onPress={() => loadAiDiet(true, hasPlanData)}
            disabled={refreshing || initialLoading}
          >
            <Text style={styles.refresh}>
              {refreshing ? 'Updating…' : isPremium ? 'Regenerate week' : 'Regenerate week · Premium'}
            </Text>
          </Pressable>
        </View>

        {activeDay?.meals?.map((meal) => {
          const mealKcal = meal.items.reduce((s, i) => s + i.kcal, 0);
          return (
            <View key={`${activeDay.day}-${meal.name}`} style={styles.mealCardWrap}>
              <View style={styles.mealStripe} />
              <PremiumCard style={styles.dietCard} padding={theme.spacing.md}>
                <View style={styles.mealHeader}>
                  <View style={styles.mealIconBox}>
                    <Ionicons name={mealIcons[meal.name] ?? 'nutrition'} size={20} color={theme.colors.primary} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.mealTitle}>{meal.name}</Text>
                    <Text style={styles.mealKcal}>{mealKcal} kcal total</Text>
                  </View>
                </View>
                {meal.items.map((item, idx) => (
                  <MealDishCard
                    key={item.itemId || `${activeDay.day}-${meal.name}-${idx}-${item.food}`}
                    item={item}
                    countryCode={profile.countryCode}
                    done={item.done}
                    onToggleDone={toggleMealDone}
                    onViewRecipe={openRecipe}
                    onWatchTutorial={watchTutorial}
                  />
                ))}
              </PremiumCard>
            </View>
          );
        })}

        {!hasPlanData && !initialLoading ? (
          <PremiumCard>
            <Text style={styles.dietText}>
              Your meal plan is loading. Pull to refresh or reopen Food diary. Complete Input Metrics if you have not
              generated a plan yet.
            </Text>
          </PremiumCard>
        ) : null}

        {displayDiet?.advice ? (
          <PremiumCard style={styles.tipCard}>
            <Text style={styles.tipTitle}>Weekly tips</Text>
            <Text style={styles.tipBody}>{displayDiet.advice}</Text>
          </PremiumCard>
        ) : null}
      </ScreenScroll>
      <RecipeModal
        visible={Boolean(recipeItem)}
        item={recipeItem}
        onClose={() => setRecipeItem(null)}
        onWatchTutorial={watchTutorial}
      />
      <MealTutorialModal
        visible={Boolean(tutorialItem)}
        item={tutorialItem}
        onClose={() => setTutorialItem(null)}
      />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  loaderScreen: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
  },
  refreshBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.successSoft,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radius.lg,
    marginBottom: theme.spacing.md,
  },
  refreshBannerText: { fontSize: RF(13), fontWeight: '600', color: theme.colors.primaryDark },
  aiBadge: {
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
  countryFlag: { fontSize: 32 },
  aiBadgeBody: { flex: 1, minWidth: 0 },
  aiBadgeTitle: { fontSize: RF(15), fontWeight: '800', color: theme.colors.text, lineHeight: RF(20) },
  aiBadgeText: { fontSize: RF(12), color: theme.colors.textSecondary, marginTop: 4, lineHeight: RF(17) },
  aiBadgeHint: { fontSize: RF(11), color: theme.colors.primary, marginTop: 6, fontWeight: '600' },
  macroHead: { ...theme.typography.label, color: theme.colors.textMuted, marginBottom: theme.spacing.md },
  mealCardWrap: { flexDirection: 'row', marginBottom: theme.spacing.sm, width: '100%' },
  mealStripe: {
    width: 4,
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
    marginRight: 8,
    marginVertical: 4,
  },
  mealIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: theme.colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  mealKcal: { fontSize: 12, color: theme.colors.textMuted, marginTop: 2 },
  hero: { borderRadius: theme.radius.xxl, padding: theme.spacing.xl, marginBottom: theme.spacing.md, ...theme.shadow.lg },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg },
  heroTitle: { fontSize: 20, fontWeight: '800', color: '#fff' },
  heroSub: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  remaining: { fontSize: 22, fontWeight: '800', color: '#fff', marginTop: 12 },
  macroCard: { marginBottom: theme.spacing.lg },
  plannedHint: { fontSize: RF(11), color: theme.colors.textMuted, marginTop: theme.spacing.sm, lineHeight: RF(16) },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.md },
  section: { ...theme.typography.h3 },
  refresh: { color: theme.colors.primary, fontWeight: '700', fontSize: 14 },
  dietCard: { marginBottom: theme.spacing.sm, flex: 1, minWidth: 0 },
  mealHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10, width: '100%' },
  mealTitle: { fontSize: RF(17), fontWeight: '800', color: theme.colors.text, lineHeight: RF(22) },
  dietText: { flex: 1, fontSize: RF(14), lineHeight: RF(22), color: theme.colors.text },
  unavailableTitle: { ...theme.typography.h3, color: theme.colors.error, marginBottom: theme.spacing.sm },
  retryBtn: {
    marginTop: theme.spacing.lg,
    backgroundColor: theme.colors.primary,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radius.md,
    alignItems: 'center',
  },
  retryBtnText: { color: '#fff', fontWeight: '700', fontSize: RF(15) },
  tipCard: { marginTop: theme.spacing.md },
  tipTitle: { fontWeight: '700', marginBottom: 8, fontSize: RF(14) },
  tipBody: { fontSize: RF(13), color: theme.colors.textSecondary, lineHeight: RF(20) },
});
