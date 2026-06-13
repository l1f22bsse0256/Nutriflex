import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { AppHeader } from '../src/components/ui/AppHeader';
import { GradientButton } from '../src/components/GradientButton';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import { getSubscriptionStatus } from '../src/services/api';
import { theme } from '../src/theme';
import { RF, RS } from '../src/theme/responsive';

export default function SubscriptionScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(false);

  useEffect(() => {
    getSubscriptionStatus()
      .then((r) => setActive(r.subscription.active))
      .catch(() => setActive(false))
      .finally(() => setLoading(false));
  }, []);

  return (
    <ScreenBackground>
      <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
        <AppHeader title="Premium" subtitle="JazzCash · UC subscription" showBack backFallbackHref="/(tabs)/profile" />
        <LinearGradient colors={[...theme.colors.gradientHero]} style={styles.hero}>
          <Ionicons name="diamond" size={48} color="#fff" />
          <Text style={styles.heroTitle}>NutriFlex Premium</Text>
          <Text style={styles.heroSub}>AI coach · Advanced diet · Priority support</Text>
        </LinearGradient>

        {loading ? (
          <ActivityIndicator color={theme.colors.primary} />
        ) : active ? (
          <PremiumCard>
            <Text style={styles.activeTitle}>You are a Premium member</Text>
            <Text style={styles.activeSub}>Subscription active (mock gateway)</Text>
          </PremiumCard>
        ) : (
          <>
            <PremiumCard style={styles.plan}>
              <Text style={styles.planName}>Monthly</Text>
              <Text style={styles.price}>Rs. 499</Text>
              <Text style={styles.planDesc}>Full app access · 30 days</Text>
            </PremiumCard>
            <GradientButton title="Subscribe with JazzCash" icon="card" onPress={() => router.push('/payment')} />
          </>
        )}
      </ScreenScroll>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    padding: theme.spacing.xxl,
    borderRadius: theme.radius.xxl,
    marginBottom: theme.spacing.xl,
    ...theme.shadow.lg,
  },
  heroTitle: { fontSize: RF(22), fontWeight: '800', color: '#fff', marginTop: RS(12) },
  heroSub: { fontSize: RF(14), color: 'rgba(255,255,255,0.9)', marginTop: RS(6), textAlign: 'center' },
  plan: { marginBottom: theme.spacing.lg },
  planName: { fontSize: RF(18), fontWeight: '700' },
  price: { fontSize: RF(32), fontWeight: '800', color: theme.colors.primary, marginVertical: RS(8) },
  planDesc: { color: theme.colors.textSecondary, fontSize: RF(14) },
  activeTitle: { fontSize: RF(18), fontWeight: '700', color: theme.colors.primary },
  activeSub: { marginTop: RS(8), color: theme.colors.textSecondary, fontSize: RF(14) },
});
