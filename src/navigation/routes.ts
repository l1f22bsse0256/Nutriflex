import type { Href } from 'expo-router';

/** Fallback targets when the stack has no history (e.g. after an old replace). */
export const NAV_FALLBACKS: Record<string, Href> = {
  '/input-metrics': '/sign-in',
  '/register': '/sign-in',
  '/forgot-password': '/sign-in',
  '/edit-profile': '/(tabs)/profile',
  '/notifications': '/(tabs)/profile',
  '/subscription': '/(tabs)/profile',
  '/privacy': '/(tabs)/profile',
  '/change-password': '/(tabs)/profile',
  '/diet-plan': '/(tabs)',
  '/workout-plan': '/(tabs)',
  '/time-to-goal': '/(tabs)',
  '/workout-instruction': '/workout-plan',
  '/payment': '/subscription',
};

export function resolveBackFallback(pathname: string, override?: Href): Href | undefined {
  if (override) return override;
  return NAV_FALLBACKS[pathname];
}
