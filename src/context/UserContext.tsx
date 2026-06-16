import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';
import type {
  ActivityLevel,
  DailyState,
  GeneratedDiet,
  RecommendResponse,
  WorkoutExercise,
} from '../services/api';
import {
  getToken,
  patchDailyState,
  getDailyState,
  isNetworkError,
  updateProfile as saveUserProfile,
} from '../services/api';
import {
  SYNC_BACKOFF_MS,
  isBackendOnline,
  sleep,
  subscribeBackendOnline,
  warnBackendOnce,
} from '../services/backendConnectivity';
import {
  collectDoneIdsForDay,
  findItemDayIndex,
  setMealDoneInDiet,
} from '../utils/mealTracking';
import { todayDateKey, todayDietDayIndex } from '../utils/dateUtils';
import {
  computeBaseCalorieTarget,
  computeTodayProgress,
  emptyDailyLog,
  type DailyLog,
  type TodayProgress,
} from '../utils/dailyProgress';
import { isDietFullyEnriched, isDietRenderable, scaleDietToCalorieTarget } from '../utils/dietHelpers';
import {
  AI_DIET_UNAVAILABLE_MESSAGE,
  isAiDietUnavailableError,
  isAiGeneratedDietSource,
} from '../utils/dietAi';

export type FitnessGoal = 'lose' | 'gain' | 'maintain';
export type YesNo = 'Yes' | 'No';
export type FitnessTypePreference = 'auto' | 'cardio' | 'muscular';
export type DietBudget = 'low' | 'medium' | 'high';

export interface UserProfile {
  name: string;
  email: string;
  age: string;
  gender: 'Male' | 'Female';
  height: string;
  weight: string;
  targetWeight: string;
  bmi: number;
  bmiLevel: string;
  goal: FitnessGoal;
  hypertension: YesNo;
  diabetes: YesNo;
  activityLevel: ActivityLevel;
  fitnessTypePreference: FitnessTypePreference;
  countryCode: string;
  countryName: string;
  dietBudget: DietBudget;
}

export interface AiDietMeta {
  source: string;
  goal: string;
  calorieTarget: number;
  countryName?: string;
  cacheKey?: string;
}

interface UserContextValue {
  profile: UserProfile;
  plan: RecommendResponse | null;
  aiDiet: GeneratedDiet | null;
  aiDietMeta: AiDietMeta | null;
  dailyLog: DailyLog;
  todayProgress: TodayProgress;
  hydrated: boolean;
  backendOnline: boolean;
  progressVersion: number;
  updateProfile: (partial: Partial<UserProfile>) => void;
  setPlan: (plan: RecommendResponse | null) => void;
  setAiDiet: (diet: GeneratedDiet | null, meta?: AiDietMeta | null) => Promise<void>;
  setMealDone: (itemId: string, done: boolean) => void;
  setExerciseDone: (index: number, done: boolean, dayIndex?: number) => void;
  setActiveWorkoutDay: (dayIndex: number) => void;
  resetWorkoutProgress: () => void;
  setWaterIntake: (glasses: number) => void;
  addWaterGlass: () => void;
  removeWaterGlass: () => void;
  hydrateDailyLog: () => Promise<void>;
  syncFromBackend: () => Promise<void>;
  markHydrated: () => void;
  updateTodayProgress: () => void;
  onMealComplete: (itemId: string, done: boolean) => void;
  onWorkoutComplete: () => void;
}

const defaultProfile: UserProfile = {
  name: 'Guest',
  email: '',
  age: '',
  gender: 'Male',
  height: '',
  weight: '',
  targetWeight: '',
  bmi: 0,
  bmiLevel: '—',
  goal: 'maintain',
  hypertension: 'No',
  diabetes: 'No',
  activityLevel: 'moderate',
  fitnessTypePreference: 'auto',
  countryCode: 'PK',
  countryName: 'Pakistan',
  dietBudget: 'medium',
};

const emptyProgress: TodayProgress = {
  mealsDone: 0,
  totalMeals: 0,
  caloriesLeft: 0,
  caloriesConsumed: 0,
  calorieTarget: 0,
  workoutBurn: 0,
  waterIntake: 0,
  macros: { protein: 0, carbs: 0, fat: 0, kcal: 0 },
  macroGoals: { protein: 0, carbs: 0, fat: 0 },
};

const UserContext = createContext<UserContextValue | null>(null);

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

function mapProfileFromServer(p: Record<string, unknown>, name: string, email: string): Partial<UserProfile> {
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

export function UserProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);
  const [plan, setPlanState] = useState<RecommendResponse | null>(null);
  const [aiDiet, setAiDietState] = useState<GeneratedDiet | null>(null);
  const [aiDietMeta, setAiDietMeta] = useState<AiDietMeta | null>(null);
  const [dailyLog, setDailyLog] = useState<DailyLog>(() => emptyDailyLog());
  const [hydrated, setHydrated] = useState(false);
  const [backendOnline, setBackendOnlineState] = useState(isBackendOnline());
  const [progressVersion, setProgressVersion] = useState(0);
  const persistPlanTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncInFlight = useRef<Promise<void> | null>(null);
  const syncBackoffIndex = useRef(0);
  const aiDietMetaRef = useRef<AiDietMeta | null>(null);
  const planRef = useRef<RecommendResponse | null>(null);
  aiDietMetaRef.current = aiDietMeta;
  planRef.current = plan;

  const updateTodayProgress = useCallback(() => {
    setProgressVersion((v) => v + 1);
  }, []);

  const onWorkoutComplete = useCallback(() => {
    setProgressVersion((v) => v + 1);
  }, []);

  const todayMealDoneIds = useMemo(() => {
    if (!aiDiet) return [];
    return collectDoneIdsForDay(aiDiet, todayDietDayIndex());
  }, [aiDiet, progressVersion]);

  const todayProgress = useMemo(() => {
    if (!plan && !aiDiet) return emptyProgress;
    return computeTodayProgress(profile, plan, aiDiet, dailyLog, new Set(todayMealDoneIds));
  }, [profile, plan, aiDiet, dailyLog, todayMealDoneIds, progressVersion]);

  const markHydrated = useCallback(() => setHydrated(true), []);

  React.useEffect(() => subscribeBackendOnline(setBackendOnlineState), []);

  const applyDailyState = useCallback(
    (state: DailyState) => {
      setDailyLog({ date: state.date || todayDateKey(), waterIntake: state.waterIntake ?? 0 });
      if (state.profile && typeof state.profile === 'object') {
        setProfile((prev) => ({
          ...prev,
          ...mapProfileFromServer(state.profile as Record<string, unknown>, prev.name, prev.email),
        }));
      }
      if (state.plan !== undefined) {
        setPlanState(state.plan);
        planRef.current = state.plan;
      }
      if (state.aiDiet && isAiGeneratedDietSource(state.aiDietMeta?.source)) {
        const target = computeBaseCalorieTarget(profile, state.plan ?? planRef.current);
        setAiDietState(scaleDietToCalorieTarget(state.aiDiet, target));
      }
      if (state.aiDietMeta && isAiGeneratedDietSource(state.aiDietMeta.source)) {
        setAiDietMeta({
          source: state.aiDietMeta.source || 'saved',
          goal: state.aiDietMeta.goal || profile.goal,
          calorieTarget: state.aiDietMeta.calorieTarget || computeBaseCalorieTarget(profile, state.plan ?? planRef.current),
          countryName: state.aiDietMeta.countryName,
          cacheKey: state.aiDietMeta.cacheKey,
        });
      }
      updateTodayProgress();
    },
    [profile.goal, updateTodayProgress],
  );

  const syncFromBackend = useCallback(async () => {
    if (syncInFlight.current) return syncInFlight.current;
    if (!getToken()) {
      setDailyLog(emptyDailyLog());
      return;
    }

    syncInFlight.current = (async () => {
      for (let attempt = 0; attempt < SYNC_BACKOFF_MS.length; attempt++) {
        const delay = SYNC_BACKOFF_MS[attempt];
        if (delay > 0) await sleep(delay);
        try {
          const state = await getDailyState();
          applyDailyState(state);
          syncBackoffIndex.current = 0;
          return;
        } catch (e) {
          if (!isNetworkError(e)) {
            warnBackendOnce(`[UserContext] sync failed: ${(e as Error).message}`);
            return;
          }
        }
      }
      warnBackendOnce('[UserContext] Server offline — using saved data on this device.');
      syncBackoffIndex.current = Math.min(syncBackoffIndex.current + 1, SYNC_BACKOFF_MS.length - 1);
    })().finally(() => {
      syncInFlight.current = null;
    });

    return syncInFlight.current;
  }, [applyDailyState]);

  const hydrateDailyLog = syncFromBackend;

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && getToken()) syncFromBackend();
    });
    return () => sub.remove();
  }, [syncFromBackend]);

  const updateProfile = useCallback(
    (partial: Partial<UserProfile>) => {
      setProfile((prev) => {
        const next = { ...prev, ...partial };
        if (partial.height !== undefined || partial.weight !== undefined) {
          const { bmi, bmiLevel } = computeBmi(next.height, next.weight);
          next.bmi = bmi;
          next.bmiLevel = bmiLevel;
        }
        return next;
      });
      updateTodayProgress();
    },
    [updateTodayProgress],
  );

  const persistPlan = useCallback((nextPlan: RecommendResponse | null) => {
    if (!getToken() || !nextPlan) return;
    if (persistPlanTimer.current) clearTimeout(persistPlanTimer.current);
    persistPlanTimer.current = setTimeout(() => {
      patchDailyState({ plan: nextPlan }).catch((e) => {
        console.warn('[UserContext] plan sync failed:', (e as Error).message);
      });
    }, 400);
  }, []);

  const setPlan = useCallback(
    (p: RecommendResponse | null) => {
      setPlanState(p);
      planRef.current = p;
      if (p && getToken()) persistPlan(p);
      updateTodayProgress();
    },
    [persistPlan, updateTodayProgress],
  );

  const setActiveWorkoutDay = useCallback(
    (dayIndex: number) => {
      setPlanState((prev) => {
        if (!prev?.workoutWeek?.days?.length) return prev;
        const day = prev.workoutWeek.days[Math.min(dayIndex, prev.workoutWeek.days.length - 1)];
        const next = {
          ...prev,
          workout: {
            title: `${prev.workoutWeek.title} · ${day.dayName}`,
            subtitle: day.subtitle,
            durationMin: day.durationMin,
            caloriesBurn: day.caloriesBurn,
            difficulty: day.difficulty,
            exercises: day.exercises,
            equipment: day.equipment,
            rawExercises: day.rawExercises || '',
            dayIndex,
            dayName: day.dayName,
            theme: day.theme,
          },
        };
        planRef.current = next;
        persistPlan(next);
        return next;
      });
      updateTodayProgress();
    },
    [persistPlan, updateTodayProgress],
  );

  const setExerciseDone = useCallback(
    (index: number, done: boolean, dayIndex?: number) => {
      setPlanState((prev) => {
        if (!prev) return prev;
        const dIdx = dayIndex ?? prev.workout.dayIndex ?? 0;
        let next = prev;
        if (prev.workoutWeek?.days?.length) {
          const days = prev.workoutWeek.days.map((day, di) => {
            if (di !== dIdx) return day;
            const exercises = day.exercises.map((ex, i) => (i === index ? { ...ex, done } : ex));
            return { ...day, exercises };
          });
          const active = days[dIdx];
          next = {
            ...prev,
            workoutWeek: { ...prev.workoutWeek, days },
            workout: { ...prev.workout, exercises: active.exercises },
          };
        } else {
          const exercises = prev.workout.exercises.map((ex, i) => (i === index ? { ...ex, done } : ex));
          next = { ...prev, workout: { ...prev.workout, exercises } };
        }
        planRef.current = next;
        persistPlan(next);
        const weekDay = next.workoutWeek?.days?.[dIdx];
        const exercises =
          weekDay?.exercises ??
          ((next.workout?.dayIndex ?? 0) === dIdx ? next.workout.exercises : []);
        if (done && exercises.length > 0 && exercises.every((e) => e.done)) {
          queueMicrotask(() => onWorkoutComplete());
        }
        return next;
      });
      updateTodayProgress();
    },
    [persistPlan, updateTodayProgress, onWorkoutComplete],
  );

  const resetWorkoutProgress = useCallback(() => {
    setPlanState((prev) => {
      if (!prev) return prev;
      let next = prev;
      if (prev.workoutWeek?.days?.length) {
        const days = prev.workoutWeek.days.map((day) => ({
          ...day,
          exercises: day.exercises.map((ex) => ({ ...ex, done: false })),
        }));
        const dIdx = prev.workout.dayIndex ?? 0;
        next = {
          ...prev,
          workoutWeek: { ...prev.workoutWeek, days },
          workout: { ...prev.workout, exercises: days[dIdx].exercises },
        };
      } else {
        const exercises = prev.workout.exercises.map((ex) => ({ ...ex, done: false }));
        next = { ...prev, workout: { ...prev.workout, exercises } };
      }
      planRef.current = next;
      persistPlan(next);
      return next;
    });
    updateTodayProgress();
  }, [persistPlan, updateTodayProgress]);

  const setAiDiet = useCallback(
    async (diet: GeneratedDiet | null, meta?: AiDietMeta | null) => {
      if (diet && meta?.source && !isAiGeneratedDietSource(meta.source)) {
        console.warn('[UserContext] setAiDiet blocked: non-AI diet source');
        return;
      }
      if (diet && !isDietFullyEnriched(diet) && !isDietRenderable(diet)) {
        console.warn('[UserContext] setAiDiet blocked: diet missing post-AI enrichment');
        return;
      }
      if (diet) {
        const target = computeBaseCalorieTarget(profile, plan);
        setAiDietState(scaleDietToCalorieTarget(diet, target));
      } else {
        setAiDietState(null);
      }
      const nextMeta = meta
        ? { ...meta, calorieTarget: computeBaseCalorieTarget(profile, plan) }
        : null;
      setAiDietMeta(nextMeta);
      if (getToken() && diet) {
        saveUserProfile({
          aiDiet: diet,
          aiDietMeta: (nextMeta ?? undefined) as Record<string, unknown> | undefined,
        }).catch((e) => console.warn('[UserContext] aiDiet save failed:', (e as Error).message));
      }
      updateTodayProgress();
    },
    [profile, plan, updateTodayProgress],
  );

  const patchWater = useCallback(
    (glasses: number) => {
      const next = Math.max(0, Math.min(24, glasses));
      setDailyLog({ date: todayDateKey(), waterIntake: next });
      updateTodayProgress();
      if (getToken()) {
        patchDailyState({ waterIntake: next }).catch((e) => {
          console.warn('[UserContext] water sync failed:', (e as Error).message);
        });
      }
    },
    [updateTodayProgress],
  );

  const setWaterIntake = patchWater;

  const addWaterGlass = useCallback(() => {
    patchWater(Math.min(24, dailyLog.waterIntake + 1));
  }, [dailyLog.waterIntake, patchWater]);

  const removeWaterGlass = useCallback(() => {
    patchWater(Math.max(0, dailyLog.waterIntake - 1));
  }, [dailyLog.waterIntake, patchWater]);

  const setMealDone = useCallback(
    (itemId: string, done: boolean) => {
      if (getToken()) {
        patchDailyState({ mealDone: { itemId, done } })
          .then(applyDailyState)
          .catch((e) => console.warn('[UserContext] meal sync failed:', (e as Error).message));
        return;
      }
      const todayIdx = todayDietDayIndex();
      setAiDietState((prev) => {
        if (!prev) return prev;
        const dayIndex = findItemDayIndex(prev, itemId);
        if (dayIndex !== todayIdx && dayIndex !== null) {
          return setMealDoneInDiet(prev, itemId, done);
        }
        return setMealDoneInDiet(prev, itemId, done);
      });
      updateTodayProgress();
    },
    [applyDailyState, updateTodayProgress],
  );

  return (
    <UserContext.Provider
      value={{
        profile,
        plan,
        aiDiet,
        aiDietMeta,
        dailyLog,
        todayProgress,
        hydrated,
        backendOnline,
        progressVersion,
        updateProfile,
        setPlan,
        setAiDiet,
        setMealDone,
        setExerciseDone,
        setActiveWorkoutDay,
        resetWorkoutProgress,
        setWaterIntake,
        addWaterGlass,
        removeWaterGlass,
        hydrateDailyLog,
        syncFromBackend,
        markHydrated,
        updateTodayProgress,
        onMealComplete: setMealDone,
        onWorkoutComplete,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser must be used within UserProvider');
  return ctx;
}

export type { WorkoutExercise };
