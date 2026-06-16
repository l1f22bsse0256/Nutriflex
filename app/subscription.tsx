import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { PremiumBadge } from '../src/components/PremiumGate';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { AppHeader } from '../src/components/ui/AppHeader';
import { GradientButton } from '../src/components/GradientButton';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import { SectionHeader } from '../src/components/ui/SectionHeader';
import { usePremium } from '../src/context/PremiumContext';
import {
  FREE_FEATURES,
  PREMIUM_FEATURES,
  PREMIUM_CURRENCY,
  PREMIUM_MONTHLY_PRICE,
} from '../src/data/premiumPlans';
import { confirmStripeCheckout, getToken } from '../src/services/api';
import { loadToken } from '../src/services/authStorage';
import { startStripeCheckout } from '../src/utils/stripeCheckout';
import { theme } from '../src/theme';
import { RF, RS } from '../src/theme/responsive';

export default function SubscriptionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ success?: string; session_id?: string; cancelled?: string }>();
  const { loading, isPremium, subscription, transactions, refreshPremium } = usePremium();
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const handleConfirm = useCallback(
    async (sessionId: string) => {
      setConfirming(true);
      try {
        const res = await confirmStripeCheckout(sessionId);
        await refreshPremium();
        Alert.alert('Premium activated', res.message);
      } catch (e) {
        Alert.alert('Confirmation failed', (e as Error).message);
      } finally {
        setConfirming(false);
      }
    },
    [refreshPremium],
  );

  useEffect(() => {
    if (params.success !== 'true' || !params.session_id) return;
    (async () => {
      await loadToken();
      if (!getToken()) return;
      void handleConfirm(String(params.session_id));
    })();
  }, [params.success, params.session_id, handleConfirm]);

  const startCheckout = async () => {
    await loadToken();
    if (!getToken()) {
      Alert.alert('Sign in required', 'Create an account to upgrade to Premium');
      router.push('/sign-in');
      return;
    }
    setCheckoutLoading(true);
    try {
      const { navigatedAway } = await startStripeCheckout();
      if (!navigatedAway) {
        Alert.alert(
          'Complete payment in browser',
          'After paying, return to NutriFlex. If Premium is not active yet, tap Refresh status.',
        );
      }
    } catch (e) {
      Alert.alert('Checkout failed', (e as Error).message);
    } finally {
      setCheckoutLoading(false);
    }
  };

  const comparisonRows = [
    ...FREE_FEATURES.map((f) => ({ label: f.label, free: true, premium: true })),
    ...PREMIUM_FEATURES.map((f) => ({ label: f.label, free: false, premium: true })),
  ];

  return (
    <ScreenBackground>
      <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
        <AppHeader
          title="Upgrade"
          subtitle="Unlock Premium features"
          showBack
          backFallbackHref="/(tabs)/profile"
        />

        <LinearGradient colors={[...theme.colors.gradientHero]} style={styles.hero}>
          <Ionicons name="diamond" size={48} color="#fff" />
          <Text style={styles.heroTitle}>NutriFlex Premium</Text>
          <Text style={styles.heroSub}>Unlock advanced diet tools, unlimited chat, and analytics</Text>
          {isPremium ? <PremiumBadge /> : null}
        </LinearGradient>

        {loading || confirming ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 16 }} />
        ) : null}

        <PremiumCard variant="elevated">
          <SectionHeader title="Current status" icon="information-circle-outline" />
          <Text style={styles.statusLine}>
            Plan: <Text style={styles.statusBold}>{subscription?.planName || 'Free Plan'}</Text>
          </Text>
          <Text style={styles.statusLine}>
            Status:{' '}
            <Text style={styles.statusBold}>
              {isPremium ? 'Active Premium' : subscription?.status || 'Free'}
            </Text>
          </Text>
          {subscription?.purchaseDate ? (
            <Text style={styles.statusLine}>
              Purchased: {new Date(subscription.purchaseDate).toLocaleDateString()}
            </Text>
          ) : null}
          {subscription?.expiresAt && isPremium ? (
            <Text style={styles.statusLine}>
              Valid until: {new Date(subscription.expiresAt).toLocaleDateString()}
            </Text>
          ) : null}
          <Pressable onPress={() => void refreshPremium()} style={styles.refresh}>
            <Text style={styles.refreshText}>Refresh status</Text>
          </Pressable>
        </PremiumCard>

        <PremiumCard variant="elevated">
          <SectionHeader title="Feature comparison" icon="git-compare-outline" />
          <View style={styles.tableHead}>
            <Text style={[styles.tableCell, styles.featureCol]}>Feature</Text>
            <Text style={styles.tableCell}>Free</Text>
            <Text style={styles.tableCell}>Premium</Text>
          </View>
          {comparisonRows.map((row) => (
            <View key={row.label} style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.featureCol, styles.featureLabel]}>{row.label}</Text>
              <Text style={styles.tableCell}>{row.free ? '✓' : '—'}</Text>
              <Text style={[styles.tableCell, styles.premiumCheck]}>{row.premium ? '✓' : '—'}</Text>
            </View>
          ))}
        </PremiumCard>

        {!isPremium ? (
          <>
            <PremiumCard variant="elevated" style={styles.priceCard}>
              <Text style={styles.planName}>Premium Monthly</Text>
              <Text style={styles.price}>
                {PREMIUM_CURRENCY} {PREMIUM_MONTHLY_PRICE.toFixed(2)}
              </Text>
              <Text style={styles.planDesc}>30 days · Cancel anytime</Text>
            </PremiumCard>
            <GradientButton
              title={checkoutLoading ? 'Opening checkout…' : 'Upgrade to Premium'}
              icon="card"
              onPress={startCheckout}
              loading={checkoutLoading}
            />
            <Pressable style={styles.featuresLink} onPress={() => router.push('/premium-features')}>
              <Text style={styles.featuresLinkText}>View all Premium features</Text>
            </Pressable>
          </>
        ) : (
          <PremiumCard>
            <Text style={styles.activeTitle}>Premium is active</Text>
            <Text style={styles.activeSub}>All Premium features are unlocked on your account.</Text>
          </PremiumCard>
        )}

        {transactions.length ? (
          <PremiumCard variant="elevated" style={styles.historyCard}>
            <SectionHeader title="Transaction history" icon="receipt-outline" />
            {transactions.slice(0, 5).map((tx) => (
              <View key={tx.id} style={styles.txRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txTitle}>{tx.plan} · {tx.status}</Text>
                  <Text style={styles.txMeta}>
                    {new Date(tx.purchaseDate).toLocaleString()} · {tx.paymentProvider}
                  </Text>
                </View>
                <Text style={styles.txAmount}>
                  {tx.currency} {tx.amount}
                </Text>
              </View>
            ))}
          </PremiumCard>
        ) : null}
      </ScreenScroll>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    padding: theme.spacing.xxl,
    borderRadius: theme.radius.xxl,
    marginBottom: theme.spacing.lg,
    gap: 8,
    ...theme.shadow.lg,
  },
  heroTitle: { fontSize: RF(22), fontWeight: '800', color: '#fff', marginTop: RS(8) },
  heroSub: { fontSize: RF(14), color: 'rgba(255,255,255,0.9)', textAlign: 'center' },
  statusLine: { fontSize: RF(14), color: theme.colors.textSecondary, marginBottom: RS(6) },
  statusBold: { fontWeight: '800', color: theme.colors.text },
  refresh: { marginTop: RS(8) },
  refreshText: { color: theme.colors.secondary, fontWeight: '700', fontSize: RF(13) },
  tableHead: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: theme.colors.border, paddingBottom: RS(8) },
  tableRow: { flexDirection: 'row', paddingVertical: RS(8), borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.borderLight },
  tableCell: { width: '18%', textAlign: 'center', fontSize: RF(13), color: theme.colors.text },
  featureCol: { width: '64%', textAlign: 'left' },
  featureLabel: { color: theme.colors.textSecondary, fontSize: RF(12), lineHeight: RF(18) },
  premiumCheck: { color: theme.colors.primary, fontWeight: '800' },
  priceCard: { marginBottom: theme.spacing.lg },
  planName: { fontSize: RF(18), fontWeight: '700' },
  price: { fontSize: RF(32), fontWeight: '800', color: theme.colors.primary, marginVertical: RS(8) },
  planDesc: { color: theme.colors.textSecondary, fontSize: RF(13) },
  featuresLink: { alignItems: 'center', marginTop: theme.spacing.md },
  featuresLinkText: { color: theme.colors.secondary, fontWeight: '700' },
  activeTitle: { fontSize: RF(18), fontWeight: '700', color: theme.colors.primary },
  activeSub: { marginTop: RS(8), color: theme.colors.textSecondary, fontSize: RF(14) },
  historyCard: { marginTop: theme.spacing.lg },
  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: RS(10), borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colors.borderLight },
  txTitle: { fontSize: RF(14), fontWeight: '700', color: theme.colors.text },
  txMeta: { fontSize: RF(11), color: theme.colors.textMuted, marginTop: 2 },
  txAmount: { fontWeight: '800', color: theme.colors.primary, fontSize: RF(13) },
});
