import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { GradientButton } from '../src/components/GradientButton';
import { AppHeader } from '../src/components/ui/AppHeader';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import { usePremium } from '../src/context/PremiumContext';
import { PREMIUM_CURRENCY, PREMIUM_MONTHLY_PRICE } from '../src/data/premiumPlans';
import { getToken } from '../src/services/api';
import { loadToken } from '../src/services/authStorage';
import { startStripeCheckout } from '../src/utils/stripeCheckout';
import { theme } from '../src/theme';
import { RF } from '../src/theme/responsive';

export default function PaymentScreen() {
  const router = useRouter();
  const { refreshPremium } = usePremium();
  const [loading, setLoading] = useState(false);

  const pay = async () => {
    await loadToken();
    if (!getToken()) {
      Alert.alert('Sign in required', 'Log in before upgrading to Premium');
      router.replace('/sign-in');
      return;
    }
    setLoading(true);
    try {
      const { navigatedAway } = await startStripeCheckout();
      if (!navigatedAway) {
        await refreshPremium();
        Alert.alert(
          'Payment window closed',
          'Tap Refresh status on the Upgrade screen if Premium is not active yet.',
          [{ text: 'OK', onPress: () => router.replace('/subscription') }],
        );
      }
    } catch (e) {
      Alert.alert('Payment failed', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenBackground>
      <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
        <AppHeader title="Checkout" subtitle="Secure payment" showBack backFallbackHref="/subscription" />
        <PremiumCard>
          <Text style={styles.amount}>
            {PREMIUM_CURRENCY} {PREMIUM_MONTHLY_PRICE.toFixed(2)} / month
          </Text>
          <Text style={styles.note}>
            Complete your purchase securely. Premium activates as soon as payment is confirmed.
          </Text>
        </PremiumCard>
        <GradientButton
          title={loading ? 'Opening checkout…' : 'Continue to payment'}
          icon="card"
          onPress={pay}
          loading={loading}
        />
      </ScreenScroll>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  amount: { fontSize: RF(28), fontWeight: '800', color: theme.colors.primary },
  note: { marginTop: theme.spacing.sm, fontSize: RF(13), color: theme.colors.textSecondary, lineHeight: RF(20) },
});
