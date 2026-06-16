import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  requestRegister,
  verifyRegister,
  resendOtp,
  isNetworkError,
} from '../src/services/api';
import type { AuthUser } from '../src/services/api';
import { useUser } from '../src/context/UserContext';
import { usePremium } from '../src/context/PremiumContext';
import { setLastSignInEmail } from '../src/services/authStorage';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { GradientButton } from '../src/components/GradientButton';
import { InputField } from '../src/components/InputField';
import { AuthHeroCarousel } from '../src/components/premium';
import { AppHeader } from '../src/components/ui/AppHeader';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import { theme } from '../src/theme';
import { RF, RS } from '../src/theme/responsive';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const MIN_PASSWORD = 6;

export default function RegisterScreen() {
  const router = useRouter();
  const { updateProfile } = useUser();
  const { refreshPremium } = usePremium();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'credentials' | 'verify'>('credentials');
  const [statusMsg, setStatusMsg] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const finishAuth = useCallback(
    (user: AuthUser) => {
      updateProfile({ name: user.name, email: user.email });
      void refreshPremium();
      router.replace('/input-metrics');
    },
    [router, updateProfile, refreshPremium],
  );

  const sendCode = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName || !trimmedEmail || !password) {
      Alert.alert('Missing fields', 'Please fill in all fields.');
      return;
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      Alert.alert('Invalid email', 'Enter a valid email address.');
      return;
    }
    if (password.length < MIN_PASSWORD) {
      Alert.alert('Password too short', `Use at least ${MIN_PASSWORD} characters.`);
      return;
    }
    if (password !== confirm) {
      Alert.alert('Password mismatch', 'Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await requestRegister(trimmedName, trimmedEmail, password);
      await setLastSignInEmail(trimmedEmail);
      setStep('verify');
      setStatusMsg(res.message);
      setDevCode(res.devCode ?? null);
    } catch (e) {
      const err = e as Error;
      const msg = err.message || 'Registration failed';

      if (msg.toLowerCase().includes('already registered')) {
        Alert.alert('Account exists', msg, [
          { text: 'Sign in', onPress: () => router.replace('/sign-in') },
          { text: 'OK', style: 'cancel' },
        ]);
        return;
      }

      if (isNetworkError(e)) {
        Alert.alert('Connection problem', 'Please check your internet connection and try again.');
      } else {
        Alert.alert('Registration failed', msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const resendCode = async () => {
    setLoading(true);
    try {
      const res = await resendOtp('signup', email.trim().toLowerCase(), password, name.trim());
      setStatusMsg(res.message);
      setDevCode(res.devCode ?? null);
      Alert.alert('Code resent', res.message);
    } catch (e) {
      Alert.alert('Resend failed', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const confirmCode = async () => {
    if (!code.trim() || code.length < 6) {
      Alert.alert('Enter code', 'Type the 6-digit NutriFlex code from your email');
      return;
    }
    setLoading(true);
    try {
      const { user } = await verifyRegister(email.trim().toLowerCase(), code.trim());
      await setLastSignInEmail(user.email);
      finishAuth(user);
    } catch (e) {
      Alert.alert('Verification failed', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenBackground edges={['top', 'bottom', 'left', 'right']}>
      <ScreenScroll maxWidth contentStyle={{ paddingTop: theme.spacing.lg, alignItems: 'center' }}>
        <AppHeader title="Create account" subtitle="Sign up for NutriFlex" showBack backFallbackHref="/sign-in" />
        <AuthHeroCarousel />
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.sub}>
          NutriFlex sends a verification code to your email — same secure flow as sign-in.
        </Text>

        <PremiumCard variant="elevated" style={styles.form}>
          {step === 'credentials' ? (
            <>
              <InputField icon="person-outline" placeholder="Full name" value={name} onChangeText={setName} />
              <InputField
                icon="mail-outline"
                placeholder="Email address"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              <InputField
                icon="lock-closed-outline"
                placeholder="Password (min 6 characters)"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
              <InputField
                icon="shield-checkmark-outline"
                placeholder="Confirm password"
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry
              />
              <GradientButton title="Send verification code" icon="mail" onPress={sendCode} loading={loading} />
            </>
          ) : (
            <>
              <Text style={styles.verifyHint}>{statusMsg}</Text>
              {devCode ? (
                <View style={styles.devCodeBox}>
                  <Text style={styles.devCodeLabel}>Verification code</Text>
                  <Text style={styles.devCodeValue}>{devCode}</Text>
                  <Text style={styles.devCodeNote}>Could not send email — use the code above to continue.</Text>
                </View>
              ) : null}
              <InputField
                icon="key-outline"
                placeholder="6-digit NutriFlex code"
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                maxLength={6}
              />
              <GradientButton title="Verify & Create account" icon="person-add" onPress={confirmCode} loading={loading} />
              <Pressable style={styles.resend} onPress={resendCode} disabled={loading}>
                <Text style={styles.resendText}>Didn&apos;t get it? Resend code</Text>
              </Pressable>
              <Pressable style={styles.backStep} onPress={() => setStep('credentials')}>
                <Text style={styles.backStepText}>← Back to account details</Text>
              </Pressable>
            </>
          )}
        </PremiumCard>

        <Pressable style={styles.guestBtn} onPress={() => router.replace('/input-metrics')}>
          <Text style={styles.guestText}>Skip sign up — set up profile →</Text>
        </Pressable>

        <Pressable onPress={() => router.replace('/sign-in')}>
          <Text style={styles.footer}>
            Already have an account? <Text style={styles.link}>Sign in</Text>
          </Text>
        </Pressable>
      </ScreenScroll>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  title: { ...theme.typography.h1, marginTop: theme.spacing.lg },
  sub: {
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xl,
    textAlign: 'center',
    fontSize: RF(15),
    lineHeight: RF(22),
    paddingHorizontal: RS(8),
  },
  form: { width: '100%' },
  verifyHint: { fontSize: RF(13), color: theme.colors.primary, marginBottom: theme.spacing.md, lineHeight: RF(20) },
  devCodeBox: {
    backgroundColor: theme.colors.successSoft,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    alignItems: 'center',
  },
  devCodeLabel: { fontSize: RF(12), color: theme.colors.textSecondary, fontWeight: '600' },
  devCodeValue: {
    fontSize: RF(32),
    fontWeight: '800',
    letterSpacing: 6,
    color: theme.colors.secondary,
    marginVertical: 8,
  },
  devCodeNote: { fontSize: RF(12), color: theme.colors.textMuted, textAlign: 'center', lineHeight: RF(18) },
  resend: { marginTop: theme.spacing.md, alignSelf: 'center', paddingVertical: theme.spacing.sm },
  resendText: { color: theme.colors.secondary, fontWeight: '700', fontSize: RF(14) },
  backStep: { marginTop: theme.spacing.sm, alignSelf: 'center' },
  backStepText: { color: theme.colors.textMuted, fontWeight: '600', fontSize: RF(13) },
  footer: { marginTop: theme.spacing.xl, color: theme.colors.textSecondary, fontSize: RF(15) },
  link: { color: theme.colors.primary, fontWeight: '700' },
  guestBtn: { marginTop: theme.spacing.lg, paddingVertical: theme.spacing.md },
  guestText: { color: theme.colors.secondary, fontWeight: '700', fontSize: RF(15), textAlign: 'center' },
  serverBanner: {
    backgroundColor: theme.colors.errorSoft,
    padding: 12,
    borderRadius: theme.radius.md,
    marginBottom: theme.spacing.md,
    width: '100%',
  },
  serverBannerText: { color: theme.colors.error, fontSize: RF(13), lineHeight: RF(18), textAlign: 'center' },
});
