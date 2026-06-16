import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'nutriflex_daily_log';
export const WATER_GOAL_GLASSES = 8;
export const WATER_MAX_GLASSES = 24;

function todayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export type DailyLogRecord = { date: string; waterIntake: number };

export async function readDailyLog(): Promise<DailyLogRecord> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return { date: todayKey(), waterIntake: 0 };
    const parsed = JSON.parse(raw) as DailyLogRecord;
    if (parsed.date !== todayKey()) return { date: todayKey(), waterIntake: 0 };
    return {
      date: todayKey(),
      waterIntake: Math.max(0, Math.min(WATER_MAX_GLASSES, parsed.waterIntake || 0)),
    };
  } catch {
    return { date: todayKey(), waterIntake: 0 };
  }
}

export async function writeDailyLog(log: DailyLogRecord): Promise<DailyLogRecord> {
  const clamped: DailyLogRecord = {
    date: todayKey(),
    waterIntake: Math.max(0, Math.min(WATER_MAX_GLASSES, log.waterIntake)),
  };
  await AsyncStorage.setItem(KEY, JSON.stringify(clamped));
  return clamped;
}

export async function setWaterIntake(glasses: number): Promise<number> {
  const log = await writeDailyLog({ date: todayKey(), waterIntake: glasses });
  return log.waterIntake;
}

export async function incrementWaterIntake(): Promise<number> {
  const current = await readDailyLog();
  return setWaterIntake(current.waterIntake + 1);
}

export async function decrementWaterIntake(): Promise<number> {
  const current = await readDailyLog();
  return setWaterIntake(current.waterIntake - 1);
}

/** @deprecated use readDailyLog */
export async function getTodayWaterGlasses(): Promise<number> {
  return (await readDailyLog()).waterIntake;
}

/** @deprecated use setWaterIntake */
export async function setTodayWaterGlasses(glasses: number): Promise<number> {
  return setWaterIntake(glasses);
}

/** @deprecated use incrementWaterIntake */
export async function incrementWaterGlass(): Promise<number> {
  return incrementWaterIntake();
}
