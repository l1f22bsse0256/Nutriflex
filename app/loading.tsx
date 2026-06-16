import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaShell } from '../src/components/SafeAreaShell';
import { NutriFlexLogo } from '../src/components/NutriFlexLogo';
import { PremiumImage } from '../src/components/premium';
import { useResponsiveLayout } from '../src/hooks/useResponsiveLayout';
import { PREMIUM_IMAGES } from '../src/data/premiumImages';
import { getProfile, isNetworkError, resolveApiBase } from '../src/services/api';
import { getToken, loadToken, setToken } from '../src/services/authStorage';
import { runDevFreshInstallIfNeeded } from '../src/utils/devFreshInstall';
import { RF, RS } from '../src/theme/responsive';
import { theme } from '../src/theme';

export default function LoadingScreen() {
  const router = useRouter();
  const { width, height, wp } = useResponsiveLayout();
  const zoom = useSharedValue(1);
  const logoScale = useSharedValue(0.6);
  const titleOpacity = useSharedValue(0);
  const titleY = useSharedValue(RS(20));

  useEffect(() => {
    zoom.value = withRepeat(
      withSequence(
        withTiming(1.12, { duration: 4500, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 4500, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
    logoScale.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.back(1.4)) });
    titleOpacity.value = withDelay(500, withTiming(1, { duration: 700 }));
    titleY.value = withDelay(500, withTiming(0, { duration: 700 }));

    let cancelled = false;
    (async () => {
      await Promise.all([
        new Promise<void>((resolve) => setTimeout(resolve, 2800)),
        (async () => {
          await runDevFreshInstallIfNeeded();
          await loadToken();
          await resolveApiBase().catch(() => {});
        })(),
      ]);
      if (cancelled) return;

      if (getToken()) {
        try {
          const data = await getProfile();
          const p = data.profile as Record<string, unknown> | null | undefined;
          const profileComplete = Boolean(p?.height && p?.weight && data.plan);
          router.replace(profileComplete ? '/(tabs)' : '/input-metrics');
          return;
        } catch (e) {
          if (isNetworkError(e)) {
            router.replace('/(tabs)');
            return;
          }
          await setToken(null);
          router.replace('/sign-in');
          return;
        }
      }

      router.replace('/splash');
    })();

    return () => {
      cancelled = true;
    };
  }, [logoScale, router, titleOpacity, titleY, zoom]);

  const bgStyle = useAnimatedStyle(() => ({
    transform: [{ scale: zoom.value }],
  }));
  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
  }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));

  const tileW = wp(50);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <Animated.View style={[styles.collage, { width, height: height * 1.15 }, bgStyle]}>
        <View style={styles.grid}>
          {PREMIUM_IMAGES.splashCollage.map((uri, i) => (
            <PremiumImage
              key={uri}
              uri={uri}
              style={{ width: tileW, height: height / 2.2, marginTop: i % 2 === 1 ? RS(-24) : 0 }}
              priority="high"
            />
          ))}
        </View>
      </Animated.View>
      <LinearGradient
        colors={['rgba(15,118,110,0.55)', 'rgba(13,148,136,0.82)', 'rgba(15,23,42,0.92)']}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaShell style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.center}>
          <Animated.View style={logoStyle}>
            <NutriFlexLogo size={Math.min(wp(26), RS(100))} showBrand={false} showTagline={false} />
          </Animated.View>
          <Animated.View style={titleStyle}>
            <Text style={styles.title}>NutriFlex</Text>
            <Text style={styles.tagline}>Eat smart · Train strong · Live premium</Text>
          </Animated.View>
        </View>
      </SafeAreaShell>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.colors.primaryDark },
  safe: { flex: 1 },
  collage: { position: 'absolute', top: 0, left: 0 },
  grid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: '8%' },
  title: {
    fontSize: RF(36),
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginTop: theme.spacing.lg,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: RF(15),
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    marginTop: RS(8),
    fontWeight: '500',
  },
});
