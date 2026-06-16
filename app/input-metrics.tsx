import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { GradientButton } from '../src/components/GradientButton';
import { CountryPicker } from '../src/components/ui/CountryPicker';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import { ProgressRing } from '../src/components/ui/ProgressRing';
import { SectionHeader } from '../src/components/ui/SectionHeader';
import { useUser, FitnessGoal, YesNo, type DietBudget } from '../src/context/UserContext';
import { DEFAULT_COUNTRY_CODE, getCountryByCode } from '../src/data/countries';
import {
  fetchWorkoutRecommendation,
  generateDiet,
  isNetworkError,
  updateProfile as saveProfileApi,
  ActivityLevel,
  FitnessTypePreference,
  getToken,
} from '../src/services/api';
import { profileToDietPayload, dietCacheKeyFromProfile } from '../src/services/dietMetrics';
import { AI_DIET_UNAVAILABLE_MESSAGE, isAiGeneratedDietSource } from '../src/utils/dietAi';
import { GenerationLoader } from '../src/components/premium';
import { AppHeader } from '../src/components/ui/AppHeader';
import type { GeneratedDiet } from '../src/services/api';
import { theme } from '../src/theme';
import { RF, RS } from '../src/theme/responsive';

const goals: { key: FitnessGoal; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'lose', label: 'Lose', icon: 'trending-down' },
  { key: 'gain', label: 'Gain', icon: 'trending-up' },
  { key: 'maintain', label: 'Maintain', icon: 'ellipse-outline' },
];

const activityLevels: { key: ActivityLevel; label: string }[] = [
  { key: 'sedentary', label: 'Sedentary' },
  { key: 'light', label: 'Light' },
  { key: 'moderate', label: 'Moderate' },
  { key: 'active', label: 'Active' },
  { key: 'very_active', label: 'Very active' },
];

const fitnessPrefs: { key: FitnessTypePreference; label: string }[] = [
  { key: 'auto', label: 'Auto' },
  { key: 'muscular', label: 'Strength' },
  { key: 'cardio', label: 'Cardio' },
];

function ToggleRow({
  label,
  value,
  onChange,
  icon,
  color,
}: {
  label: string;
  value: YesNo;
  onChange: (v: YesNo) => void;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}) {
  return (
    <Pressable style={styles.toggleRow} onPress={() => onChange(value === 'Yes' ? 'No' : 'Yes')}>
      <View style={[styles.toggleIcon, { backgroundColor: `${color}18` }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={styles.toggleLabel}>{label}</Text>
      <View style={[styles.togglePill, value === 'Yes' && styles.togglePillOn]}>
        <Text style={[styles.togglePillText, value === 'Yes' && styles.togglePillTextOn]}>{value}</Text>
      </View>
    </Pressable>
  );
}

const budgetLevels: { key: DietBudget; label: string; sub: string }[] = [
  { key: 'low', label: 'Low', sub: 'Economical meals' },
  { key: 'medium', label: 'Medium', sub: 'Balanced cost' },
  { key: 'high', label: 'High', sub: 'Premium choices' },
];

export default function InputMetricsScreen() {
  const router = useRouter();
  const { profile, updateProfile, setPlan, setAiDiet } = useUser();
  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(profile.age);
  const [height, setHeight] = useState(profile.height);
  const [weight, setWeight] = useState(profile.weight);
  const [targetWeight, setTargetWeight] = useState(profile.targetWeight);
  const [gender, setGender] = useState(profile.gender);
  const [goal, setGoal] = useState<FitnessGoal>(profile.goal);
  const [hypertension, setHypertension] = useState<YesNo>(profile.hypertension);
  const [diabetes, setDiabetes] = useState<YesNo>(profile.diabetes);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);
  const [fitnessPref, setFitnessPref] = useState<FitnessTypePreference>(profile.fitnessTypePreference);
  const [countryCode, setCountryCode] = useState(profile.countryCode || DEFAULT_COUNTRY_CODE);
  const [dietBudget, setDietBudget] = useState<DietBudget>(profile.dietBudget || 'medium');
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState<'workout' | 'diet' | 'saving' | null>(null);

  const country = getCountryByCode(countryCode);
  const bmi =
    height && weight
      ? Math.round((parseFloat(weight) / Math.pow(parseFloat(height) / 100, 2)) * 10) / 10
      : profile.bmi;
  const bmiLevel = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';

  const submit = async () => {
    if (!country) {
      Alert.alert('Select country', 'Choose your country for localized meal suggestions.');
      return;
    }
    const ageNum = parseInt(age, 10);
    const heightNum = parseFloat(height);
    const weightNum = parseFloat(weight);
    if (!name.trim() || !ageNum || !heightNum || !weightNum) {
      Alert.alert('Missing metrics', 'Enter your name, age, height (cm), and weight (kg).');
      return;
    }

    const nextProfile = {
      ...profile,
      name: name.trim(),
      age,
      height,
      weight,
      targetWeight,
      gender,
      goal,
      hypertension,
      diabetes,
      activityLevel,
      fitnessTypePreference: fitnessPref,
      countryCode: country.code,
      countryName: country.name,
      dietBudget,
      bmi,
      bmiLevel,
    };
    updateProfile(nextProfile);

    setLoading(true);
    setLoadingStage('workout');
    try {
      const result = await fetchWorkoutRecommendation({
        sex: gender,
        age: ageNum,
        height: heightNum,
        weight: weightNum,
        goal,
        hypertension,
        diabetes,
        activityLevel,
        fitnessTypePreference: fitnessPref,
        targetWeight: parseFloat(targetWeight) || weightNum,
      });
      setPlan(result);

      let savedDiet: GeneratedDiet | null = null;
      let savedDietMeta: {
        source: string;
        goal: string;
        calorieTarget: number;
        countryName: string;
        cacheKey: string;
      } | null = null;

      setLoadingStage('diet');
      try {
        const dietRes = await generateDiet(
          false,
          profileToDietPayload(nextProfile),
          result.workoutWeek ?? null,
        );
        savedDiet = dietRes.diet;
        if (!isAiGeneratedDietSource(dietRes.source)) {
          throw new Error(AI_DIET_UNAVAILABLE_MESSAGE);
        }
        savedDietMeta = {
          source: dietRes.source,
          goal: dietRes.goal || goal,
          calorieTarget: dietRes.calorieTarget ?? result.health.calorieTarget,
          countryName: country.name,
          cacheKey: dietCacheKeyFromProfile(nextProfile),
        };
        await setAiDiet(savedDiet, savedDietMeta);
      } catch (dietErr) {
        Alert.alert('Diet unavailable', AI_DIET_UNAVAILABLE_MESSAGE);
      }

      setLoadingStage('saving');
      if (getToken()) {
        try {
          await saveProfileApi({
            profile: profileToDietPayload(nextProfile),
            plan: result,
            ...(savedDiet ? { aiDiet: savedDiet, aiDietMeta: savedDietMeta } : {}),
          });
        } catch (saveErr) {
          console.warn('[input-metrics] profile save failed:', (saveErr as Error).message);
        }
      }

      router.replace('/(tabs)');
    } catch (e) {
      const err = e as Error & {
        friendlyMessage?: string;
        fixSuggestion?: string;
        status?: number;
        code?: string;
        offline?: boolean;
      };
      if (err.status === 422 || err.code === 'PLAN_VALIDATION_FAILED') {
        Alert.alert(
          'Could not generate plan',
          [err.friendlyMessage || err.message, err.fixSuggestion].filter(Boolean).join('\n\n'),
        );
        return;
      }
      if (err.offline || isNetworkError(e)) {
        Alert.alert(
          'Connection problem',
          'Unable to reach NutriFlex right now. Check your internet and try again.',
        );
        return;
      }
      Alert.alert('Could not generate plan', err.message);
    } finally {
      setLoading(false);
      setLoadingStage(null);
    }
  };

  return (
    <ScreenBackground variant="hero" edges={['top', 'bottom', 'left', 'right']}>
      <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
        <AppHeader
          title="Body metrics"
          subtitle="Build your personalized plan"
          showBack
          backFallbackHref="/sign-in"
        />
        <LinearGradient colors={[...theme.colors.gradientHero]} style={styles.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View style={styles.heroBadge}>
            <Ionicons name="body" size={14} color="#fff" />
            <Text style={styles.heroBadgeText}>BODY METRICS</Text>
          </View>
          <Text style={styles.heroTitle}>Build your profile</Text>
          <Text style={styles.heroSub}>
            Personalized workouts and meals tailored to your country and goals
          </Text>
          <View style={styles.stepRow}>
            {['Metrics', 'Country', 'Goals'].map((s, i) => (
              <View key={s} style={styles.step}>
                <View style={[styles.stepDot, i === 0 && styles.stepDotOn]}>
                  <Text style={styles.stepNum}>{i + 1}</Text>
                </View>
                <Text style={styles.stepLabel}>{s}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>

        <PremiumCard variant="elevated" style={styles.card}>
          <SectionHeader
            icon="globe-outline"
            title="Country & cuisine"
            subtitle="Meal plans use dishes from your region"
            color={theme.colors.accent}
          />
          <CountryPicker
            value={countryCode}
            onChange={(c) => setCountryCode(c.code)}
          />
        </PremiumCard>

        <PremiumCard variant="elevated" style={styles.card}>
          <SectionHeader
            icon="wallet-outline"
            title="Diet budget"
            subtitle="Meals matched to your spending level"
            color={theme.colors.secondary}
          />
          <View style={styles.chipRow}>
            {budgetLevels.map((b) => (
              <Pressable
                key={b.key}
                style={[styles.chip, dietBudget === b.key && styles.chipOn]}
                onPress={() => setDietBudget(b.key)}
              >
                <Text style={[styles.chipText, dietBudget === b.key && styles.chipTextOn]}>{b.label}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.budgetHint}>
            {dietBudget === 'low'
              ? 'Economical local ingredients and street-food style meals'
              : dietBudget === 'high'
                ? 'Premium proteins and restaurant-quality dishes'
                : 'Balanced home-cooked meals at moderate cost'}
          </Text>
        </PremiumCard>

        <PremiumCard variant="elevated" style={styles.card}>
          <SectionHeader icon="person-outline" title="Personal info" subtitle="Used for BMR, TDEE & workout match" />
          <View style={styles.inputRow}>
            <Ionicons name="person-outline" size={18} color={theme.colors.primary} />
            <TextInput
              style={styles.input}
              placeholder="Full name"
              placeholderTextColor={theme.colors.textMuted}
              value={name}
              onChangeText={setName}
            />
          </View>
          <View style={styles.grid}>
            <View style={styles.gridItem}>
              <Ionicons name="calendar-outline" size={16} color={theme.colors.textMuted} />
              <TextInput
                style={styles.gridInput}
                value={age}
                onChangeText={setAge}
                keyboardType="numeric"
                placeholder="Age"
                placeholderTextColor={theme.colors.textMuted}
              />
            </View>
            <Pressable style={styles.gridItem} onPress={() => setGender(gender === 'Male' ? 'Female' : 'Male')}>
              <Ionicons name="male-female" size={16} color={theme.colors.secondary} />
              <Text style={styles.gender}>{gender}</Text>
            </Pressable>
            <View style={styles.gridItem}>
              <Ionicons name="resize-outline" size={16} color={theme.colors.textMuted} />
              <TextInput
                style={styles.gridInput}
                value={height}
                onChangeText={setHeight}
                keyboardType="numeric"
                placeholder="cm"
                placeholderTextColor={theme.colors.textMuted}
              />
            </View>
            <View style={styles.gridItem}>
              <Ionicons name="scale-outline" size={16} color={theme.colors.textMuted} />
              <TextInput
                style={styles.gridInput}
                value={weight}
                onChangeText={setWeight}
                keyboardType="numeric"
                placeholder="kg"
                placeholderTextColor={theme.colors.textMuted}
              />
            </View>
          </View>
          <View style={styles.inputRow}>
            <Ionicons name="flag-outline" size={18} color={theme.colors.accent} />
            <TextInput
              style={styles.input}
              placeholder="Target weight (kg)"
              placeholderTextColor={theme.colors.textMuted}
              value={targetWeight}
              onChangeText={setTargetWeight}
              keyboardType="numeric"
            />
          </View>
        </PremiumCard>

        <PremiumCard variant="elevated" style={styles.card}>
          <SectionHeader icon="heart-outline" title="Health flags" color={theme.colors.error} />
          <ToggleRow label="Hypertension" value={hypertension} onChange={setHypertension} icon="heart" color={theme.colors.error} />
          <ToggleRow label="Diabetes" value={diabetes} onChange={setDiabetes} icon="medical" color={theme.colors.secondary} />
        </PremiumCard>

        <PremiumCard variant="elevated" style={styles.card}>
          <View style={styles.bmiRow}>
            <ProgressRing size={92} progress={Math.min(1, bmi / 35)} value={String(bmi)} label="BMI" color={theme.colors.primary} />
            <View style={styles.bmiInfo}>
              <Text style={styles.bmiTitle}>Body mass index</Text>
              <View style={[styles.badge, { backgroundColor: theme.colors.successSoft }]}>
                <Text style={[styles.badgeText, { color: theme.colors.primaryDark }]}>{bmiLevel}</Text>
              </View>
              <Text style={styles.bmiHint}>Healthify-style live calculation</Text>
            </View>
          </View>
        </PremiumCard>

        <PremiumCard variant="elevated" style={styles.card}>
          <SectionHeader icon="walk-outline" title="Activity level" />
          <View style={styles.chipRow}>
            {activityLevels.map((a) => (
              <Pressable
                key={a.key}
                style={[styles.chip, activityLevel === a.key && styles.chipOn]}
                onPress={() => setActivityLevel(a.key)}
              >
                <Text style={[styles.chipText, activityLevel === a.key && styles.chipTextOn]}>{a.label}</Text>
              </Pressable>
            ))}
          </View>
        </PremiumCard>

        <PremiumCard variant="elevated" style={styles.card}>
          <SectionHeader icon="barbell-outline" title="Workout style" />
          <View style={styles.chipRow}>
            {fitnessPrefs.map((f) => (
              <Pressable
                key={f.key}
                style={[styles.chip, fitnessPref === f.key && styles.chipOn]}
                onPress={() => setFitnessPref(f.key)}
              >
                <Text style={[styles.chipText, fitnessPref === f.key && styles.chipTextOn]}>{f.label}</Text>
              </Pressable>
            ))}
          </View>
        </PremiumCard>

        <PremiumCard variant="elevated" style={styles.card}>
          <SectionHeader icon="flag-outline" title="Primary goal" subtitle="Adjusts calories & meal macros" />
          <View style={styles.goalRow}>
            {goals.map((g) => (
              <Pressable key={g.key} style={[styles.goalBtn, goal === g.key && styles.goalActive]} onPress={() => setGoal(g.key)}>
                {goal === g.key ? (
                  <LinearGradient colors={[...theme.colors.gradientPrimary]} style={styles.goalGrad}>
                    <Ionicons name={g.icon} size={22} color="#fff" />
                    <Text style={styles.goalLabelActive}>{g.label}</Text>
                  </LinearGradient>
                ) : (
                  <>
                    <Ionicons name={g.icon} size={22} color={theme.colors.textMuted} />
                    <Text style={styles.goalLabel}>{g.label}</Text>
                  </>
                )}
              </Pressable>
            ))}
          </View>
        </PremiumCard>

        {loading ? (
          <GenerationLoader
            variant={loadingStage === 'workout' ? 'workout' : 'diet'}
            title={
              loadingStage === 'workout'
                ? 'Building your workout plan…'
                : loadingStage === 'diet'
                  ? `Building ${country?.flag ?? ''} ${country?.name ?? ''} meals…`
                  : loadingStage === 'saving'
                    ? 'Saving your profile…'
                    : `Building ${country?.flag ?? ''} ${country?.name ?? ''} plan`
            }
          />
        ) : (
          <GradientButton title="Generate my plan" icon="flash" onPress={submit} />
        )}
      </ScreenScroll>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: theme.radius.xxl,
    padding: theme.spacing.xl,
    marginBottom: theme.spacing.lg,
    ...theme.shadow.lg,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
    marginBottom: 12,
  },
  heroBadgeText: { color: '#fff', fontSize: RF(11), fontWeight: '800', letterSpacing: 1 },
  heroTitle: { fontSize: RF(28), fontWeight: '800', color: '#fff', letterSpacing: -0.5 },
  heroSub: { fontSize: RF(14), color: 'rgba(255,255,255,0.9)', marginTop: RS(8), lineHeight: RF(20) },
  stepRow: { flexDirection: 'row', marginTop: theme.spacing.lg, gap: theme.spacing.lg },
  step: { alignItems: 'center' },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotOn: { backgroundColor: '#fff' },
  stepNum: { fontSize: 12, fontWeight: '800', color: theme.colors.primary },
  stepLabel: { fontSize: 11, color: 'rgba(255,255,255,0.85)', marginTop: 4, fontWeight: '600' },
  card: { marginBottom: theme.spacing.md },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.md,
    padding: 14,
    gap: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  input: { flex: 1, fontSize: 16, color: theme.colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridItem: {
    width: '47%',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.md,
    padding: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  gridInput: { flex: 1, fontSize: 15, color: theme.colors.text },
  gender: { fontWeight: '700', color: theme.colors.secondary },
  toggleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 12 },
  toggleIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  toggleLabel: { flex: 1, fontSize: 16, fontWeight: '600', color: theme.colors.text },
  togglePill: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: theme.radius.full, backgroundColor: theme.colors.backgroundAlt },
  togglePillOn: { backgroundColor: theme.colors.primary },
  togglePillText: { fontWeight: '700', color: theme.colors.textSecondary },
  togglePillTextOn: { color: '#fff' },
  bmiRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg },
  bmiInfo: { flex: 1 },
  bmiTitle: { fontSize: 16, fontWeight: '700', color: theme.colors.text },
  bmiHint: { fontSize: 12, color: theme.colors.textMuted, marginTop: 8 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: theme.radius.full, marginTop: 8 },
  badgeText: { fontWeight: '700', fontSize: 14 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.backgroundAlt,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  chipOn: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: theme.colors.textSecondary },
  chipTextOn: { color: '#fff' },
  budgetHint: { fontSize: RF(12), color: theme.colors.textMuted, marginTop: RS(10), lineHeight: RF(18) },
  goalRow: { flexDirection: 'row', gap: 10 },
  goalBtn: {
    flex: 1,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    backgroundColor: theme.colors.backgroundAlt,
    alignItems: 'center',
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  goalActive: { borderColor: 'transparent' },
  goalGrad: { width: '100%', alignItems: 'center', paddingVertical: 16, borderRadius: theme.radius.lg },
  goalLabel: { marginTop: 6, fontWeight: '600', color: theme.colors.textSecondary, fontSize: 13 },
  goalLabelActive: { marginTop: 6, fontWeight: '700', color: '#fff', fontSize: 13 },
  loadingBox: { alignItems: 'center', padding: theme.spacing.xl },
  loadingText: { marginTop: 12, color: theme.colors.textSecondary, textAlign: 'center', paddingHorizontal: 20 },
});
