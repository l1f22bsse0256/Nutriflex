import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  updateProfile as saveProfileApi,
  fetchWorkoutRecommendation,
  generateDiet,
  getToken,
} from '../src/services/api';
import { profileToDietPayload, dietCacheKeyFromProfile } from '../src/services/dietMetrics';
import { AI_DIET_UNAVAILABLE_MESSAGE, isAiDietUnavailableError, isAiGeneratedDietSource } from '../src/utils/dietAi';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { GradientButton } from '../src/components/GradientButton';
import { BottomTabBar } from '../src/components/BottomTabBar';
import { AppHeader } from '../src/components/ui/AppHeader';
import { CountryPicker } from '../src/components/ui/CountryPicker';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import { SectionHeader } from '../src/components/ui/SectionHeader';
import { useUser, FitnessGoal } from '../src/context/UserContext';
import { getCountryByCode } from '../src/data/countries';
import { theme } from '../src/theme';
import { RF } from '../src/theme/responsive';

const goals: { key: FitnessGoal; label: string }[] = [
  { key: 'lose', label: 'Lose Weight' },
  { key: 'gain', label: 'Gain Muscle' },
  { key: 'maintain', label: 'Maintain' },
];

function computeBmi(height: string, weight: string) {
  const h = parseFloat(height) / 100;
  const w = parseFloat(weight);
  if (!h || !w) return { bmi: 0, bmiLevel: 'Normal' };
  const bmi = Math.round((w / (h * h)) * 10) / 10;
  let bmiLevel = 'Normal';
  if (bmi < 18.5) bmiLevel = 'Underweight';
  else if (bmi < 25) bmiLevel = 'Normal';
  else if (bmi < 30) bmiLevel = 'Overweight';
  else bmiLevel = 'Obese';
  return { bmi, bmiLevel };
}

export default function EditProfileScreen() {
  const router = useRouter();
  const { profile, updateProfile, setPlan, setAiDiet } = useUser();
  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(profile.age);
  const [height, setHeight] = useState(profile.height);
  const [weight, setWeight] = useState(profile.weight);
  const [goal, setGoal] = useState<FitnessGoal>(profile.goal);
  const [countryCode, setCountryCode] = useState(profile.countryCode);
  const [saving, setSaving] = useState(false);

  return (
    <ScreenBackground>
      <ScreenScroll withTabBar contentStyle={{ paddingTop: theme.spacing.lg }}>
        <AppHeader title="Edit profile" showBack backFallbackHref="/(tabs)/profile" />
        <PremiumCard variant="elevated">
          <SectionHeader icon="globe-outline" title="Country" subtitle="Updates your meal cuisine" color={theme.colors.accent} />
          <CountryPicker value={countryCode} onChange={(c) => setCountryCode(c.code)} />
        </PremiumCard>
        <PremiumCard variant="elevated">
          <Text style={styles.label}>PROFILE</Text>
          {[
            { ph: 'Name', v: name, s: setName },
            { ph: 'Age', v: age, s: setAge },
            { ph: 'Height (cm)', v: height, s: setHeight },
            { ph: 'Weight (kg)', v: weight, s: setWeight },
          ].map((f) => (
            <TextInput key={f.ph} style={styles.input} placeholder={f.ph} value={f.v} onChangeText={f.s} placeholderTextColor={theme.colors.textMuted} />
          ))}
        </PremiumCard>
        <PremiumCard variant="elevated" style={styles.goalCard}>
          <Text style={styles.label}>Goal</Text>
          <View style={styles.segment}>
            {goals.map((g) => (
              <Pressable key={g.key} style={[styles.seg, goal === g.key && styles.segOn]} onPress={() => setGoal(g.key)}>
                <Text style={[styles.segText, goal === g.key && styles.segTextOn]}>{g.label}</Text>
              </Pressable>
            ))}
          </View>
        </PremiumCard>
        <GradientButton
          title={saving ? 'Saving…' : 'Save changes'}
          icon="checkmark"
          loading={saving}
          onPress={async () => {
            const { bmi, bmiLevel } = computeBmi(height, weight);
            const country = getCountryByCode(countryCode);
            const nextProfile = {
              ...profile,
              name,
              age,
              height,
              weight,
              goal,
              bmi,
              bmiLevel,
              countryCode,
              countryName: country?.name ?? profile.countryName,
            };
            updateProfile(nextProfile);
            setSaving(true);
            try {
              const rec = await fetchWorkoutRecommendation({
                sex: profile.gender,
                age: parseInt(age, 10),
                height: parseFloat(height),
                weight: parseFloat(weight),
                goal,
                hypertension: profile.hypertension,
                diabetes: profile.diabetes,
                activityLevel: profile.activityLevel,
                fitnessTypePreference: profile.fitnessTypePreference,
                targetWeight: parseFloat(profile.targetWeight) || parseFloat(weight),
              });
              setPlan(rec);
              const dietRes = await generateDiet(false, profileToDietPayload(nextProfile));
              if (!isAiGeneratedDietSource(dietRes.source)) {
                throw new Error(AI_DIET_UNAVAILABLE_MESSAGE);
              }
              await setAiDiet(dietRes.diet, {
                source: dietRes.source,
                goal: dietRes.goal || goal,
                calorieTarget: dietRes.calorieTarget ?? rec.health.calorieTarget,
                countryName: country?.name,
                cacheKey: dietCacheKeyFromProfile(nextProfile),
              });
              if (getToken()) {
                await saveProfileApi({
                  name,
                  profile: profileToDietPayload(nextProfile),
                  plan: rec,
                });
              }
              Alert.alert('Saved', 'Profile and food diary updated for your new goal.');
              router.back();
            } catch (e) {
              if (isAiDietUnavailableError(e)) {
                Alert.alert('Diet unavailable', AI_DIET_UNAVAILABLE_MESSAGE);
              } else {
                Alert.alert('Save failed', (e as Error).message);
              }
            } finally {
              setSaving(false);
            }
          }}
        />
      </ScreenScroll>
      <BottomTabBar />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  label: { ...theme.typography.label, color: theme.colors.textMuted, marginBottom: theme.spacing.md },
  input: {
    backgroundColor: theme.colors.backgroundAlt,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    fontSize: RF(16),
    marginBottom: theme.spacing.sm,
    color: theme.colors.text,
  },
  goalCard: { marginTop: theme.spacing.md },
  segment: { flexDirection: 'row', backgroundColor: theme.colors.backgroundAlt, borderRadius: theme.radius.lg, padding: 4 },
  seg: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: theme.radius.md },
  segOn: { backgroundColor: theme.colors.surface, ...theme.shadow.sm },
  segText: { fontSize: RF(13), fontWeight: '600', color: theme.colors.textSecondary },
  segTextOn: { color: theme.colors.primary, fontWeight: '700' },
});
