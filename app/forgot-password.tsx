import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';
import {
  requestPasswordReset,
  verifyPasswordReset,
  resendPasswordReset,
  isNetworkError,
} from '../src/services/api';
import type { AuthUser } from '../src/services/api';
import { useUser } from '../src/context/UserContext';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { GradientButton } from '../src/components/GradientButton';
import { InputField } from '../src/components/InputField';
import { AuthHeroCarousel } from '../src/components/premium';
import { AppHeader } from '../src/components/ui/AppHeader';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import { theme } from '../src/theme';
import { RF } from '../src/theme/responsive';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { updateProfile, setPlan } = useUser();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const finishAuth = useCallback(
    (user: AuthUser) => {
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
        });
      }
      if (user.plan) setPlan(user.plan);
      const p = user.profile as Record<string, unknown> | null | undefined;
      const profileComplete = Boolean(p?.height && p?.weight && user.plan);
      router.push(profileComplete ? '/(tabs)' : '/input-metrics');
    },
    [router, setPlan, updateProfile],
  );

  const sendCode = async () => {
    if (!email.trim()) {
      Alert.alert('Email required', 'Enter the email linked to your NutriFlex account');
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      Alert.alert('Invalid email', 'Enter a valid email address');
      return;
    }
    setLoading(true);
    try {
      const res = await requestPasswordReset(email.trim());
      setStep('reset');
      setStatusMsg(res.message);
    } catch (e) {
      const err = e as Error;
      if (isNetworkError(e)) {
        Alert.alert('Server not reachable', err.message);
      } else {
        Alert.alert('Request failed', err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const resendCode = async () => {
    setLoading(true);
    try {
      const res = await resendPasswordReset(email.trim());
      setStatusMsg(res.message);
      Alert.alert('Code resent', res.message);
    } catch (e) {
      Alert.alert('Resend failed', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async () => {
    if (!code.trim() || code.length < 6) {
      Alert.alert('Enter code', 'Type the 6-digit NutriFlex code from your email');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      Alert.alert('Weak password', 'New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirm) {
      Alert.alert('Mismatch', 'New passwords do not match');
      return;
    }
    setLoading(true);
    try {
      const { user } = await verifyPasswordReset(email.trim(), code.trim(), newPassword);
      Alert.alert('Success', 'Your password has been reset.', [
        { text: 'OK', onPress: () => finishAuth(user) },
      ]);
    } catch (e) {
      Alert.alert('Reset failed', (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenBackground edges={['top', 'bottom', 'left', 'right']}>
      <ScreenScroll maxWidth contentStyle={{ paddingTop: theme.spacing.lg, alignItems: 'center' }}>
        <AppHeader title="Reset password" subtitle="We'll email you a reset code" showBack backFallbackHref="/sign-in" />
        <AuthHeroCarousel />
        <Text style={styles.title}>Reset password</Text>
        <Text style={styles.sub}>
          Enter your email — NutriFlex will send a reset code to your inbox
        </Text>

        <PremiumCard style={styles.form} variant="elevated">
          {step === 'email' ? (
            <>
              <InputField
                icon="mail-outline"
                placeholder="Email address"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              <GradientButton
                title="Send reset code"
                icon="mail"
                onPress={sendCode}
                loading={loading}
              />
            </>
          ) : (
            <>
              <Text style={styles.verifyHint}>{statusMsg}</Text>
              <InputField
                icon="key-outline"
                placeholder="6-digit reset code"
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                maxLength={6}
              />
              <InputField
                icon="lock-closed-outline"
                placeholder="New password"
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry
              />
              <InputField
                icon="shield-checkmark-outline"
                placeholder="Confirm new password"
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry
              />
              <GradientButton
                title="Reset password"
                icon="checkmark-circle"
                onPress={resetPassword}
                loading={loading}
              />
              <Pressable style={styles.resend} onPress={resendCode} disabled={loading}>
                <Text style={styles.resendText}>Didn&apos;t get it? Resend code</Text>
              </Pressable>
              <Pressable style={styles.backStep} onPress={() => setStep('email')}>
                <Text style={styles.backStepText}>← Back to email</Text>
              </Pressable>
            </>
          )}
        </PremiumCard>

        <Pressable onPress={() => router.back()}>
          <Text style={styles.footer}>
            Remember your password? <Text style={styles.link}>Sign in</Text>
          </Text>
        </Pressable>
      </ScreenScroll>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  title: { ...theme.typography.h1, marginTop: theme.spacing.lg, color: theme.colors.text },
  sub: {
    fontSize: RF(15),
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
  },
  form: { width: '100%' },
  verifyHint: { fontSize: RF(13), color: theme.colors.primary, marginBottom: theme.spacing.md, lineHeight: RF(20) },
  resend: { marginTop: theme.spacing.md, alignSelf: 'center', paddingVertical: theme.spacing.sm },
  resendText: { color: theme.colors.secondary, fontWeight: '700', fontSize: RF(14) },
  backStep: { marginTop: theme.spacing.sm, alignSelf: 'center' },
  backStepText: { color: theme.colors.textMuted, fontWeight: '600', fontSize: RF(13) },
  footer: { marginTop: theme.spacing.xxl, color: theme.colors.textSecondary, fontSize: RF(15) },
  link: { color: theme.colors.primary, fontWeight: '700' },
});
