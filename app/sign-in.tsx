import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  requestLogin,
  verifyLogin,
  resendOtp,
  isNetworkError,
  getBackendHealth,
} from '../src/services/api';
import type { AuthUser } from '../src/services/api';
import { getLastSignInEmail, setLastSignInEmail } from '../src/services/authStorage';
import { useUser } from '../src/context/UserContext';
import { usePremium } from '../src/context/PremiumContext';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { GradientButton } from '../src/components/GradientButton';
import { InputField } from '../src/components/InputField';
import { AuthHeroCarousel } from '../src/components/premium';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import { theme } from '../src/theme';
import { RF } from '../src/theme/responsive';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

export default function SignInScreen() {
  const router = useRouter();
  const { updateProfile, setPlan, syncFromBackend } = useUser();
  const { refreshPremium } = usePremium();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'credentials' | 'verify'>('credentials');
  const [statusMsg, setStatusMsg] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [serverStatus, setServerStatus] = useState<{
    ok: boolean;
    mongo?: boolean;
    gmailSmtp?: boolean;
  } | null>(null);

  useEffect(() => {
    getBackendHealth().then(setServerStatus);
    getLastSignInEmail().then((saved) => {
      if (saved) setEmail(saved);
    });
  }, []);

  const finishAuth = useCallback(
    async (user: AuthUser) => {
      updateProfile({ name: user.name, email: user.email });
      if (user.profile && typeof user.profile === 'object') {
        const p = user.profile as Record<string, string>;
        updateProfile({
          name: (p.name as string) || user.name,
          age: String(p.age ?? ''),
          gender: (p.gender as 'Male' | 'Female') || 'Male',
          height: String(p.height ?? ''),
          weight: String(p.weight ?? ''),
          targetWeight: String(p.targetWeight ?? p.weight ?? ''),
          goal: (p.goal as never) || 'maintain',
          hypertension: (p.hypertension as never) || 'No',
          diabetes: (p.diabetes as never) || 'No',
          activityLevel: (p.activityLevel as never) || 'moderate',
          bmi: Number(p.bmi) || 0,
          bmiLevel: String(p.bmiLevel ?? 'Normal'),
          countryCode: String(p.countryCode ?? 'PK'),
          countryName: String(p.countryName ?? 'Pakistan'),
        });
      }
      if (user.plan) setPlan(user.plan);
      await syncFromBackend();
      void refreshPremium();
      const p = user.profile as Record<string, unknown> | null | undefined;
      const profileComplete = Boolean(p?.height && p?.weight && user.plan);
      router.push(profileComplete ? '/(tabs)' : '/input-metrics');
    },
    [router, setPlan, updateProfile, syncFromBackend, refreshPremium],
  );

  const sendCode = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Missing fields', 'Enter your email and password');
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      Alert.alert('Invalid email', 'Enter a valid email address');
      return;
    }
    setLoading(true);
    try {
      const res = await requestLogin(email.trim(), password);
      await setLastSignInEmail(email.trim());
      setStep('verify');
      setStatusMsg(res.message);
      setDevCode(res.devCode ?? null);
    } catch (e) {
      const err = e as Error;
      if (isNetworkError(e)) {
        Alert.alert('Server not reachable', err.message);
      } else {
        Alert.alert('Sign in failed', err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const resendCode = async () => {
    setLoading(true);
    try {
      const res = await resendOtp('login', email.trim(), password);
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
      const { user } = await verifyLogin(email.trim(), code.trim());
      await setLastSignInEmail(user.email);
      await finishAuth(user);
    } catch (e) {
      Alert.alert('Verification failed', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenBackground edges={['top', 'bottom', 'left', 'right']}>
      <ScreenScroll maxWidth contentStyle={{ paddingTop: theme.spacing.lg, alignItems: 'center' }}>
        <AuthHeroCarousel />
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.sub}>Sign in with email — NutriFlex sends a verification code to your inbox</Text>

        {serverStatus?.ok === false ? (
          <View style={styles.serverBanner}>
            <Text style={styles.serverBannerText}>
              Unable to connect right now. Check your internet and try again.
            </Text>
          </View>
        ) : null}

        <PremiumCard style={styles.form} variant="elevated">
          {step === 'credentials' ? (
            <>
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
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
              <Pressable
                style={styles.forgot}
                onPress={() => router.push('/forgot-password')}
              >
                <Text style={styles.forgotText}>Forgot password?</Text>
              </Pressable>
              <GradientButton
                title="Send verification code"
                icon="mail"
                onPress={sendCode}
                loading={loading}
              />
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
              <GradientButton
                title="Verify & Sign In"
                icon="shield-checkmark"
                onPress={confirmCode}
                loading={loading}
              />
              <Pressable style={styles.resend} onPress={resendCode} disabled={loading}>
                <Text style={styles.resendText}>Didn&apos;t get it? Resend code</Text>
              </Pressable>
              <Pressable style={styles.backStep} onPress={() => setStep('credentials')}>
                <Text style={styles.backStepText}>← Back to email & password</Text>
              </Pressable>
            </>
          )}
        </PremiumCard>

        <Pressable style={styles.guestBtn} onPress={() => router.push('/input-metrics')}>
          <Text style={styles.guestText}>Continue without signing in →</Text>
        </Pressable>

        <Pressable onPress={() => router.replace('/register')}>
          <Text style={styles.footer}>
            New to NutriFlex? <Text style={styles.link}>Create account</Text>
          </Text>
        </Pressable>
      </ScreenScroll>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  title: { ...theme.typography.h1, marginTop: theme.spacing.lg, color: theme.colors.text },
  sub: { fontSize: RF(15), color: theme.colors.textSecondary, textAlign: 'center', marginTop: theme.spacing.sm, marginBottom: theme.spacing.xl },
  form: { width: '100%' },
  forgot: { alignSelf: 'flex-end', marginBottom: theme.spacing.lg, marginTop: -theme.spacing.xs },
  forgotText: { color: theme.colors.secondary, fontWeight: '600', fontSize: RF(14) },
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
  footer: { marginTop: theme.spacing.xxl, color: theme.colors.textSecondary, fontSize: RF(15) },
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
  serverBannerText: { color: theme.colors.error, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  serverOk: { color: theme.colors.primary, fontWeight: '600', marginBottom: theme.spacing.sm, fontSize: 13 },
});
