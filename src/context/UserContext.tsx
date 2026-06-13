import React, { createContext, useCallback, useContext, useState, ReactNode } from 'react';
import type { ActivityLevel, GeneratedDiet, RecommendResponse, WorkoutExercise } from '../services/api';

export type FitnessGoal = 'lose' | 'gain' | 'maintain';
export type YesNo = 'Yes' | 'No';
export type FitnessTypePreference = 'auto' | 'cardio' | 'muscular';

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
  updateProfile: (partial: Partial<UserProfile>) => void;
  setPlan: (plan: RecommendResponse | null) => void;
  setAiDiet: (diet: GeneratedDiet | null, meta?: AiDietMeta | null) => void;
  setExerciseDone: (index: number, done: boolean, dayIndex?: number) => void;
  setActiveWorkoutDay: (dayIndex: number) => void;
  resetWorkoutProgress: () => void;
}

const defaultProfile: UserProfile = {
  name: 'Talha',
  email: 'talha@nutriflex.com',
  age: '25',
  gender: 'Male',
  height: '170',
  weight: '70',
  targetWeight: '70',
  bmi: 24.2,
  bmiLevel: 'Normal',
  goal: 'maintain',
  hypertension: 'No',
  diabetes: 'No',
  activityLevel: 'moderate',
  fitnessTypePreference: 'auto',
  countryCode: 'PK',
  countryName: 'Pakistan',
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

export function UserProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);
  const [plan, setPlan] = useState<RecommendResponse | null>(null);
  const [aiDiet, setAiDietState] = useState<GeneratedDiet | null>(null);
  const [aiDietMeta, setAiDietMeta] = useState<AiDietMeta | null>(null);

  const updateProfile = useCallback((partial: Partial<UserProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...partial };
      if (partial.height !== undefined || partial.weight !== undefined) {
        const { bmi, bmiLevel } = computeBmi(next.height, next.weight);
        next.bmi = bmi;
        next.bmiLevel = bmiLevel;
      }
      return next;
    });
  }, []);

  const setPlanStable = useCallback((p: RecommendResponse | null) => setPlan(p), []);

  const setActiveWorkoutDay = useCallback((dayIndex: number) => {
    setPlan((prev) => {
      if (!prev?.workoutWeek?.days?.length) return prev;
      const day = prev.workoutWeek.days[Math.min(dayIndex, prev.workoutWeek.days.length - 1)];
      return {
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
    });
  }, []);

  const setExerciseDone = useCallback((index: number, done: boolean, dayIndex?: number) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const dIdx = dayIndex ?? prev.workout.dayIndex ?? 0;
      if (prev.workoutWeek?.days?.length) {
        const days = prev.workoutWeek.days.map((day, di) => {
          if (di !== dIdx) return day;
          const exercises = day.exercises.map((ex, i) => (i === index ? { ...ex, done } : ex));
          return { ...day, exercises };
        });
        const active = days[dIdx];
        return {
          ...prev,
          workoutWeek: { ...prev.workoutWeek, days },
          workout: { ...prev.workout, exercises: active.exercises },
        };
      }
      const exercises = prev.workout.exercises.map((ex, i) => (i === index ? { ...ex, done } : ex));
      return { ...prev, workout: { ...prev.workout, exercises } };
    });
  }, []);

  const resetWorkoutProgress = useCallback(() => {
    setPlan((prev) => {
      if (!prev) return prev;
      if (prev.workoutWeek?.days?.length) {
        const days = prev.workoutWeek.days.map((day) => ({
          ...day,
          exercises: day.exercises.map((ex) => ({ ...ex, done: false })),
        }));
        const dIdx = prev.workout.dayIndex ?? 0;
        return {
          ...prev,
          workoutWeek: { ...prev.workoutWeek, days },
          workout: { ...prev.workout, exercises: days[dIdx].exercises },
        };
      }
      const exercises = prev.workout.exercises.map((ex) => ({ ...ex, done: false }));
      return { ...prev, workout: { ...prev.workout, exercises } };
    });
  }, []);

  const setAiDiet = useCallback((diet: GeneratedDiet | null, meta?: AiDietMeta | null) => {
    setAiDietState(diet);
    setAiDietMeta(meta ?? null);
  }, []);

  return (
    <UserContext.Provider
      value={{
        profile,
        plan,
        aiDiet,
        aiDietMeta,
        updateProfile,
        setPlan: setPlanStable,
        setAiDiet,
        setExerciseDone,
        setActiveWorkoutDay,
        resetWorkoutProgress,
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
