import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { GradientButton } from '../src/components/GradientButton';
import { InputField } from '../src/components/InputField';
import { AppHeader } from '../src/components/ui/AppHeader';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import { processPayment } from '../src/services/api';
import { theme } from '../src/theme';
import { RF } from '../src/theme/responsive';

export default function PaymentScreen() {
  const router = useRouter();
  const [phone, setPhone] = useState('03');
  const [loading, setLoading] = useState(false);

  const pay = async () => {
    if (phone.length < 11) {
      Alert.alert('Invalid number', 'Enter a valid JazzCash mobile number (03XXXXXXXXX)');
      return;
    }
    setLoading(true);
    try {
      const res = await processPayment('monthly', phone);
      Alert.alert('Success', `${res.message}\nTransaction: ${res.transactionId}`, [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e) {
      Alert.alert('Payment failed', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenBackground>
      <ScreenScroll contentStyle={{ paddingTop: theme.spacing.lg }}>
        <AppHeader title="JazzCash" subtitle="Mock payment gateway" showBack backFallbackHref="/subscription" />
        <PremiumCard>
          <Text style={styles.amount}>Rs. 499 / month</Text>
          <Text style={styles.note}>Demo mode — no real charge. Stores subscription in backend.</Text>
        </PremiumCard>
        <InputField icon="call-outline" placeholder="Mobile (03XXXXXXXXX)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <GradientButton title={loading ? 'Processing…' : 'Pay with JazzCash'} icon="wallet" onPress={pay} />
      </ScreenScroll>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  amount: { fontSize: RF(28), fontWeight: '800', color: theme.colors.primary },
  note: { marginTop: theme.spacing.sm, fontSize: RF(13), color: theme.colors.textSecondary, lineHeight: RF(20) },
});
