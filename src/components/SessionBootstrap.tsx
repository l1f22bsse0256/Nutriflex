import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useUser, type UserProfile } from '../context/UserContext';
import {
  generateDiet,
  getNotificationPrefs,
  getProfile,
  isNetworkError,
  resolveApiBase,
  enrichWorkoutPlanApi,
  type GeneratedDiet,
  type RecommendResponse,
} from '../services/api';
import { dietCacheKeyFromProfile, profileToDietPayload } from '../services/dietMetrics';
import { isDietFullyEnriched } from '../utils/dietHelpers';
import { isAiGeneratedDietSource } from '../utils/dietAi';
import { isWorkoutPlanMediaStale, mergeWorkoutProgress } from '../utils/workoutPlanMerge';
import { assignMealItemIds } from '../utils/mealTracking';
import { applyNotificationPrefs } from '../services/notificationScheduler';
import { registerCloudPushToken } from '../services/pushNotifications';
import { loadToken, getToken, setToken } from '../services/authStorage';
import { runDevFreshInstallIfNeeded } from '../utils/devFreshInstall';
import { theme } from '../theme';

const BOOT_TIMEOUT_MS = 12000;

function mapStoredProfile(p: Record<string, unknown>, name: string, email: string): Partial<UserProfile> {
  return {
    name: String(p.name ?? name),
    email,
    age: String(p.age ?? ''),
    gender: (p.gender as UserProfile['gender']) || 'Male',
    height: String(p.height ?? ''),
    weight: String(p.weight ?? ''),
    targetWeight: String(p.targetWeight ?? p.weight ?? ''),
    goal: (p.goal as UserProfile['goal']) || 'maintain',
    hypertension: (p.hypertension as UserProfile['hypertension']) || 'No',
    diabetes: (p.diabetes as UserProfile['diabetes']) || 'No',
    activityLevel: (p.activityLevel as UserProfile['activityLevel']) || 'moderate',
    fitnessTypePreference: (p.fitnessTypePreference as UserProfile['fitnessTypePreference']) || 'auto',
    bmi: Number(p.bmi) || 0,
    bmiLevel: String(p.bmiLevel ?? 'Normal'),
    countryCode: String(p.countryCode ?? 'PK'),
    countryName: String(p.countryName ?? p.country ?? 'Pakistan'),
    dietBudget: (p.dietBudget as UserProfile['dietBudget']) || 'medium',
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error('Session restore timed out')), ms),
    ),
  ]);
}

async function loadEnrichedWorkoutPlan(stored: RecommendResponse): Promise<RecommendResponse> {
  if (!isWorkoutPlanMediaStale(stored)) return stored;
  try {
    const enriched = await enrichWorkoutPlanApi(stored);
    return mergeWorkoutProgress(stored, enriched);
  } catch {
    return stored;
  }
}

async function loadEnrichedDiet(
  stored: GeneratedDiet,
  mapped: Partial<UserProfile>,
  source?: string,
): Promise<GeneratedDiet | null> {
  if (!isAiGeneratedDietSource(source)) return null;

  let diet = assignMealItemIds(stored, String(mapped.countryCode || 'PK'));
  if (isDietFullyEnriched(diet)) return diet;

  try {
    const res = await generateDiet(false, profileToDietPayload(mapped as UserProfile));
    if (!isAiGeneratedDietSource(res.source)) return null;
    diet = assignMealItemIds(res.diet, String(mapped.countryCode || 'PK'));
    return isDietFullyEnriched(diet) ? diet : null;
  } catch {
    return null;
  }
}

export function SessionBootstrap({ children }: { children: ReactNode }) {
  const { updateProfile, setPlan, setAiDiet, syncFromBackend, markHydrated } = useUser();
  const [ready, setReady] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    (async () => {
      try {
        await withTimeout(
          (async () => {
            await runDevFreshInstallIfNeeded();
            await loadToken();
            await resolveApiBase().catch(() => {});
            await syncFromBackend();

            if (!getToken()) return;

            try {
              const data = await getProfile();
              updateProfile({ name: data.name, email: data.email });

              let mapped: Partial<UserProfile> = {};
              if (data.profile && typeof data.profile === 'object') {
                mapped = mapStoredProfile(
                  data.profile as Record<string, unknown>,
                  data.name,
                  data.email,
                );
                updateProfile(mapped);
              }

              if (data.plan) {
                const stored = data.plan as RecommendResponse;
                const plan = await loadEnrichedWorkoutPlan(stored);
                setPlan(plan);
              }

              if (data.aiDiet && mapped.countryCode && isAiGeneratedDietSource(data.aiDietMeta?.source)) {
                const expectedKey = dietCacheKeyFromProfile(mapped, data.id);
                const savedKey = data.aiDietMeta?.cacheKey;
                if (!savedKey || savedKey === expectedKey) {
                  const diet = await loadEnrichedDiet(
                    data.aiDiet as GeneratedDiet,
                    mapped,
                    data.aiDietMeta?.source,
                  );
                  if (diet) {
                    await setAiDiet(
                      diet,
                      data.aiDietMeta
                        ? {
                            source: data.aiDietMeta.source || 'groq-ai',
                            goal: data.aiDietMeta.goal || 'maintain',
                            calorieTarget: data.aiDietMeta.calorieTarget || 2200,
                            countryName: data.aiDietMeta.countryName,
                            cacheKey: savedKey || expectedKey,
                          }
                        : null,
                    );
                  }
                }
              }

              try {
                const { prefs } = await getNotificationPrefs();
                await applyNotificationPrefs(prefs);
                await registerCloudPushToken();
              } catch {
                /* prefs optional */
              }
            } catch (e) {
              if (!isNetworkError(e)) await setToken(null);
            }
          })(),
          BOOT_TIMEOUT_MS,
        );
      } catch {
        /* never block app launch forever */
      } finally {
        markHydrated();
        setReady(true);
      }
    })();
  }, [updateProfile, setPlan, setAiDiet, syncFromBackend, markHydrated]);

  if (!ready) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return <HydrationGate>{children}</HydrationGate>;
}

function HydrationGate({ children }: { children: ReactNode }) {
  const { hydrated } = useUser();
  if (!hydrated) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }
  return <>{children}</>;
}

const styles = StyleSheet.create({
  boot: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background },
});
