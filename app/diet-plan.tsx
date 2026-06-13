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
import { getCountryByCode } from '../src/data/countries';
import { generateDiet, type DietFoodItem, type GeneratedDiet } from '../src/services/api';
import { hasVerifiedMealVideo } from '../src/utils/mealMediaHelpers';
import { profileToDietPayload, dietCacheKeyFromProfile } from '../src/services/dietMetrics';
import { getDietDays, normalizeGeneratedDiet, sumDayMacros } from '../src/utils/dietHelpers';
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
  if (source === 'openai' || source === 'groq-ai') {
    return { title: '7-day food diary', sub: (goalLine || 'AI weekly meals') + countryBit };
  }
  if (source === 'country-fallback') {
    return {
      title: '7-day food diary',
      sub: (goalLine || 'Regional weekly plan') + countryBit + ' · offline template',
    };
  }
  if (source === 'goal-personalized') {
    return {
      title: '7-day food diary',
      sub: (goalLine || 'Personalized weekly plan') + countryBit,
    };
  }
  return { title: 'Food diary', sub: 'Complete input metrics first' };
}

function planBadgeLabel(source: string) {
  if (source === 'country-fallback') return 'regional offline plan';
  if (source === 'groq-ai' || source === 'openai') return 'AI-generated plan';
  if (source === 'goal-personalized') return 'goal-based plan';
  return 'personalized plan';
}

function hydrateFromCache(
  diet: GeneratedDiet,
  meta: { source: string; goal: string; calorieTarget: number; countryName?: string } | null | undefined,
) {
  return {
    diet: normalizeGeneratedDiet(diet) ?? diet,
    source: meta?.source || '',
    goal: meta?.goal || '',
    kcal: meta?.calorieTarget,
  };
}

export default function DietPlanScreen() {
  const router = useRouter();
  const { plan, profile, aiDiet: cachedDiet, aiDietMeta, setAiDiet } = useUser();
  const [aiDiet, setLocalDiet] = useState<GeneratedDiet | null>(cachedDiet);
  const [source, setSource] = useState(aiDietMeta?.source || '');
  const [dietGoal, setDietGoal] = useState(aiDietMeta?.goal || '');
  const [apiKcal, setApiKcal] = useState<number | undefined>(aiDietMeta?.calorieTarget);
  const [initialLoading, setInitialLoading] = useState(() => !cachedDiet);
  const [refreshing, setRefreshing] = useState(false);
  const [dayIndex, setDayIndex] = useState(0);
  const [recipeItem, setRecipeItem] = useState<DietFoodItem | null>(null);
  const [tutorialItem, setTutorialItem] = useState<DietFoodItem | null>(null);

  const displayDiet = aiDiet ?? cachedDiet;
  const days = useMemo(() => getDietDays(displayDiet), [displayDiet]);
  const activeDay = days[dayIndex] ?? days[0];
  const hasPlanData = days.length > 0 && Boolean(activeDay?.meals?.length);
  const calorieTarget = apiKcal ?? activeDay?.totalKcal ?? displayDiet?.totalKcal ?? plan?.health.calorieTarget ?? 2200;
  const dayMacros = activeDay ? sumDayMacros(activeDay) : { protein: 0, carbs: 0, fat: 0, kcal: 0 };
  const eaten = Math.round(dayMacros.kcal * 0.56);
  const country = getCountryByCode(profile.countryCode);
  const countryLabel = aiDietMeta?.countryName || profile.countryName || country?.name;
  const labels = sourceLabel(source, dietGoal || profile.goal, calorieTarget, countryLabel);
  const isAiPlan = source === 'openai' || source === 'groq-ai' || source === 'goal-personalized' || source === 'country-fallback';
  const macroProteinGoal = Math.round((calorieTarget * 0.3) / 4);
  const macroCarbsGoal = Math.round((calorieTarget * 0.45) / 4);
  const macroFatGoal = Math.round((calorieTarget * 0.25) / 9);
  const showFullLoader = initialLoading && !hasPlanData;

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

  const openRecipe = useCallback((item: DietFoodItem) => {
    setRecipeItem(item);
  }, []);

  const watchTutorial = useCallback((item: DietFoodItem) => {
    if (hasVerifiedMealVideo(item)) {
      setTutorialItem(item);
      return;
    }
    setRecipeItem(item);
  }, []);

  const metricsKey = JSON.stringify(profileToDietPayload(profile));
  const profileCacheKey = useMemo(() => dietCacheKeyFromProfile(profile), [metricsKey]);
  const prevMetricsRef = useRef(metricsKey);

  const applyDietResult = useCallback(
    (diet: GeneratedDiet, res: { source?: string; goal?: string; calorieTarget?: number }) => {
      const normalized = normalizeGeneratedDiet(diet) ?? diet;
      const cacheKey = dietCacheKeyFromProfile(profile);
      setLocalDiet(normalized);
      setAiDiet(normalized, {
        source: res.source || '',
        goal: res.goal || profile.goal,
        calorieTarget: res.calorieTarget ?? plan?.health.calorieTarget ?? 2200,
        countryName: profile.countryName,
        cacheKey,
      });
      setSource(res.source || '');
      setDietGoal(res.goal || profile.goal);
      setApiKcal(res.calorieTarget);
      setDayIndex(0);
    },
    [plan?.health.calorieTarget, profile, setAiDiet],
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

      if (background) setRefreshing(true);
      else setInitialLoading(true);

      try {
        const metrics = profileToDietPayload(profile);
        const res = await generateDiet(refresh, metrics);
        applyDietResult(res.diet, res);
      } catch (e) {
        const msg = (e as Error).message;
        if (!background && !hasPlanData) {
          if (msg.includes('GROQ') || msg.includes('OPENAI') || msg.includes('402')) {
            Alert.alert('AI diet unavailable', msg);
          } else {
            Alert.alert('Could not load meals', msg);
          }
        }
      } finally {
        setInitialLoading(false);
        setRefreshing(false);
      }
    },
    [applyDietResult, hasPlanData, plan, profile, router],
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
        Boolean(cachedDiet && getDietDays(cachedDiet).length > 0) &&
        (!aiDietMeta?.cacheKey || aiDietMeta.cacheKey === profileCacheKey);

      if (cacheStillValid && !metricsChanged) {
        const hydrated = hydrateFromCache(cachedDiet!, aiDietMeta);
        setLocalDiet(hydrated.diet);
        setSource(hydrated.source);
        setDietGoal(hydrated.goal || profile.goal);
        setApiKcal(hydrated.kcal);
        setInitialLoading(false);
        return;
      }

      if (metricsChanged) {
        setLocalDiet(null);
        setSource('');
        setApiKcal(undefined);
      } else if (cachedDiet) {
        const hydrated = hydrateFromCache(cachedDiet, aiDietMeta);
        setLocalDiet(hydrated.diet);
        setSource(hydrated.source);
        setDietGoal(hydrated.goal || profile.goal);
        setApiKcal(hydrated.kcal);
      }

      const showCachedWhileLoading = Boolean(cachedDiet && getDietDays(cachedDiet).length > 0 && !metricsChanged);
      void loadAiDiet(metricsChanged || !cacheStillValid, showCachedWhileLoading);
    }, [plan, metricsKey, profileCacheKey, cachedDiet, aiDietMeta, profile.goal, loadAiDiet]),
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
                {healthBits.length ? ` · ${healthBits.join(' · ')}` : ''}
              </Text>
              <Text style={styles.aiBadgeHint}>
                Each dish has its own photo and verified recipe video when available
              </Text>
            </View>
            <Ionicons name={source === 'country-fallback' ? 'earth' : 'sparkles'} size={20} color={theme.colors.primary} />
          </View>
        ) : null}

        <LinearGradient colors={[...theme.colors.gradientHero]} style={styles.hero}>
          <View style={styles.heroRow}>
            <ProgressRing
              size={90}
              progress={eaten / calorieTarget}
              value={String(eaten)}
              label={`/ ${calorieTarget}`}
              color="#fff"
              trackColor="rgba(255,255,255,0.3)"
            />
            <View>
              <Text style={styles.heroTitle}>{activeDay?.dayName ?? 'Weekly'} nutrition</Text>
              <Text style={styles.heroSub}>{activeDay?.theme ?? 'Select a day below'}</Text>
              <Text style={styles.remaining}>{calorieTarget - eaten} kcal left today</Text>
            </View>
          </View>
        </LinearGradient>

        {days.length > 0 ? (
          <WeekDayPicker days={days} selected={dayIndex} onSelect={setDayIndex} />
        ) : null}

        <PremiumCard style={styles.macroCard} variant="elevated">
          <Text style={styles.macroHead}>MACRONUTRIENTS · {activeDay?.dayName}</Text>
          <MacroBar label="Protein" current={dayMacros.protein} goal={macroProteinGoal} color={theme.colors.protein} />
          <MacroBar label="Carbs" current={dayMacros.carbs} goal={macroCarbsGoal} color={theme.colors.carbs} />
          <MacroBar label="Fat" current={dayMacros.fat} goal={macroFatGoal} color={theme.colors.fat} />
        </PremiumCard>

        <View style={styles.sectionRow}>
          <Text style={styles.section}>{activeDay?.dayName ?? 'Weekly'} meals</Text>
          <Pressable onPress={() => loadAiDiet(true, hasPlanData)} disabled={refreshing || initialLoading}>
            <Text style={styles.refresh}>{refreshing ? 'Updating…' : 'Regenerate week'}</Text>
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
                    key={`${activeDay.day}-${meal.name}-${idx}-${item.food}`}
                    item={item}
                    countryCode={profile.countryCode}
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
              Tap Regenerate week to build your 7-day meal plan for {countryLabel}.
            </Text>
          </PremiumCard>
        ) : null}

        {displayDiet?.advice ? (
          <PremiumCard style={styles.tipCard}>
            <Text style={styles.tipTitle}>Coach notes (week)</Text>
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
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.md },
  section: { ...theme.typography.h3 },
  refresh: { color: theme.colors.primary, fontWeight: '700', fontSize: 14 },
  dietCard: { marginBottom: theme.spacing.sm, flex: 1, minWidth: 0 },
  mealHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10, width: '100%' },
  mealTitle: { fontSize: RF(17), fontWeight: '800', color: theme.colors.text, lineHeight: RF(22) },
  dietText: { flex: 1, fontSize: RF(14), lineHeight: RF(22), color: theme.colors.text },
  tipCard: { marginTop: theme.spacing.md },
  tipTitle: { fontWeight: '700', marginBottom: 8, fontSize: RF(14) },
  tipBody: { fontSize: RF(13), color: theme.colors.textSecondary, lineHeight: RF(20) },
});
