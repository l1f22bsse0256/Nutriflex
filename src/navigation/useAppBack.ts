import { useFocusEffect } from 'expo-router';
import { useRouter, usePathname, type Href } from 'expo-router';
import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { resolveBackFallback } from './routes';

/** Navigate back, or push a sensible fallback when the stack was reset. */
export function useAppBack(fallbackHref?: Href) {
  const router = useRouter();
  const pathname = usePathname();

  return useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return true;
    }
    const fallback = resolveBackFallback(pathname, fallbackHref);
    if (fallback) {
      router.push(fallback);
      return true;
    }
    return false;
  }, [router, pathname, fallbackHref]);
}

/** Android hardware back — mirrors the header back button on focused screens. */
export function useHardwareBackHandler(enabled: boolean, onBack: () => boolean) {
  useFocusEffect(
    useCallback(() => {
      if (!enabled) return undefined;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => onBack());
      return () => sub.remove();
    }, [enabled, onBack]),
  );
}
