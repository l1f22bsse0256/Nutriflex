import AsyncStorage from '@react-native-async-storage/async-storage';
import { todayDateKey } from '../utils/dateUtils';

const KEY = 'nutriflex_meal_done';

type MealDoneLog = Record<string, string[]>;

async function readLog(): Promise<MealDoneLog> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return {};
    return JSON.parse(raw) as MealDoneLog;
  } catch {
    return {};
  }
}

export async function getDoneIdsForDate(dateKey = todayDateKey()): Promise<Set<string>> {
  const log = await readLog();
  return new Set(log[dateKey] || []);
}

export async function setMealDoneLocal(itemId: string, done: boolean, dateKey = todayDateKey()) {
  const log = await readLog();
  const set = new Set(log[dateKey] || []);
  if (done) set.add(itemId);
  else set.delete(itemId);
  log[dateKey] = [...set];
  await AsyncStorage.setItem(KEY, JSON.stringify(log));
}

export async function clearOldMealLogs(keepDays = 14) {
  const log = await readLog();
  const keys = Object.keys(log).sort();
  if (keys.length <= keepDays) return;
  const trimmed: MealDoneLog = {};
  for (const k of keys.slice(-keepDays)) trimmed[k] = log[k];
  await AsyncStorage.setItem(KEY, JSON.stringify(trimmed));
}
