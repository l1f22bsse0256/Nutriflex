import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ProgressEntry } from './api';

const KEY = 'nutriflex_local_weights';

export async function getLocalWeightLogs(): Promise<ProgressEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw) as ProgressEntry[];
  } catch {
    return [];
  }
}

export async function appendLocalWeightLog(weight: number, note = 'Weigh-in'): Promise<ProgressEntry> {
  const logs = await getLocalWeightLogs();
  const full: ProgressEntry = {
    id: `local-weight-${Date.now()}`,
    userId: 'local',
    type: 'weight',
    weight,
    bodyFat: null,
    note,
    date: new Date().toISOString(),
  };
  logs.unshift(full);
  await AsyncStorage.setItem(KEY, JSON.stringify(logs.slice(0, 60)));
  return full;
}
