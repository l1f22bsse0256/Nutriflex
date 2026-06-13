import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ProgressEntry } from './api';

const KEY = 'nutriflex_local_workouts';

export async function getLocalWorkoutLogs(): Promise<ProgressEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw) as ProgressEntry[];
  } catch {
    return [];
  }
}

export async function appendLocalWorkoutLog(entry: Omit<ProgressEntry, 'id' | 'userId'>): Promise<ProgressEntry> {
  const logs = await getLocalWorkoutLogs();
  const full: ProgressEntry = {
    id: `local-${Date.now()}`,
    userId: 'local',
    type: 'workout',
    ...entry,
  };
  logs.unshift(full);
  await AsyncStorage.setItem(KEY, JSON.stringify(logs.slice(0, 30)));
  return full;
}
