import AsyncStorage from '@react-native-async-storage/async-storage';
import { resetApiBase } from '../services/api';
import { clearAuthStorage } from '../services/authStorage';

/** NutriFlex AsyncStorage keys (see individual *LocalLog / authStorage modules). */
export const NUTRIFLEX_STORAGE_KEYS = [
  'nutriflex_token',
  'nutriflex_last_email',
  'nutriflex_meal_done',
  'nutriflex_daily_log',
  'nutriflex_local_weights',
  'nutriflex_local_workouts',
] as const;

let executed = false;

/**
 * Development-only: wipe local persistence so every Expo Go launch behaves
 * like a first App Store install. No-op in production builds.
 */
export async function runDevFreshInstallIfNeeded(): Promise<void> {
  if (!__DEV__ || executed) return;
  executed = true;

  console.log('[DEV] Fresh install mode enabled');
  await clearAllLocalPersistence();
}

async function clearAllLocalPersistence(): Promise<void> {
  await clearAuthStorage();
  try {
    await AsyncStorage.clear();
  } catch {
    try {
      await AsyncStorage.multiRemove([...NUTRIFLEX_STORAGE_KEYS]);
    } catch {
      /* storage unavailable */
    }
  }
  resetApiBase();
}
