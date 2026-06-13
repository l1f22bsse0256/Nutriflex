import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useUser, type UserProfile } from '../context/UserContext';
import { getNotificationPrefs, getProfile, resolveApiBase, enrichWorkoutPlanApi, type GeneratedDiet, type RecommendResponse } from '../services/api';
import { dietCacheKeyFromProfile } from '../services/dietMetrics';
import { isWorkoutPlanMediaStale, mergeWorkoutProgress } from '../utils/workoutPlanMerge';
import { applyNotificationPrefs } from '../services/notificationScheduler';
import { registerCloudPushToken } from '../services/pushNotifications';
import { loadToken, getToken, setToken } from '../services/authStorage';
import { theme } from '../theme';

const BOOT_TIMEOUT_MS = 6000;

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

export function SessionBootstrap({ children }: { children: ReactNode }) {
  const { updateProfile, setPlan, setAiDiet } = useUser();
  const [ready, setReady] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    (async () => {
      try {
        await withTimeout(
          (async () => {
            await loadToken();
            await resolveApiBase().catch(() => {});
            if (!getToken()) return;
            try {
              const data = await getProfile();
              updateProfile({ name: data.name, email: data.email });
              if (data.profile && typeof data.profile === 'object') {
                updateProfile(
                  mapStoredProfile(data.profile as Record<string, unknown>, data.name, data.email),
                );
              }
              if (data.plan) {
                const stored = data.plan as RecommendResponse;
                if (isWorkoutPlanMediaStale(stored)) {
                  enrichWorkoutPlanApi(stored)
                    .then((enriched) => setPlan(mergeWorkoutProgress(stored, enriched)))
                    .catch(() => setPlan(stored));
                } else {
                  setPlan(stored);
                }
              }
              if (data.aiDiet && data.profile && typeof data.profile === 'object') {
                const mapped = mapStoredProfile(
                  data.profile as Record<string, unknown>,
                  data.name,
                  data.email,
                );
                const expectedKey = dietCacheKeyFromProfile(mapped, data.id);
                const savedKey = data.aiDietMeta?.cacheKey;
                if (!savedKey || savedKey === expectedKey) {
                  setAiDiet(
                    data.aiDiet as GeneratedDiet,
                    data.aiDietMeta
                      ? {
                          source: data.aiDietMeta.source || 'saved',
                          goal: data.aiDietMeta.goal || 'maintain',
                          calorieTarget: data.aiDietMeta.calorieTarget || 2200,
                          countryName: data.aiDietMeta.countryName,
                          cacheKey: savedKey || expectedKey,
                        }
                      : null,
                  );
                }
              }
              try {
                const { prefs } = await getNotificationPrefs();
                await applyNotificationPrefs(prefs);
                await registerCloudPushToken();
              } catch {
                /* prefs optional */
              }
            } catch {
              await setToken(null);
            }
          })(),
          BOOT_TIMEOUT_MS,
        );
      } catch {
        /* never block app launch */
      } finally {
        setReady(true);
      }
    })();
  }, [updateProfile, setPlan, setAiDiet]);

  if (!ready) {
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
