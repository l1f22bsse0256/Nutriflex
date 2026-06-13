import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { registerAccount, isNetworkError, getBackendHealth } from '../src/services/api';
import { useUser } from '../src/context/UserContext';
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
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [serverOnline, setServerOnline] = useState<boolean | null>(null);

  useEffect(() => {
    getBackendHealth().then((h) => setServerOnline(h.ok));
  }, []);

  const createAccount = async () => {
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
      const { user } = await registerAccount(trimmedName, trimmedEmail, password);
      await setLastSignInEmail(user.email);
      updateProfile({ name: user.name, email: user.email });
      router.replace('/input-metrics');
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
        Alert.alert(
          'Server not reachable',
          `${msg}\n\nStart the backend: cd backend → npm run restart`,
        );
      } else {
        Alert.alert('Registration failed', msg);
      }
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
        <Text style={styles.sub}>Sign up with your name, email, and password — then set your body metrics.</Text>

        {serverOnline === false ? (
          <View style={styles.serverBanner}>
            <Text style={styles.serverBannerText}>
              Backend offline. Run: cd backend → npm run restart
            </Text>
          </View>
        ) : null}

        <PremiumCard variant="elevated" style={styles.form}>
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
          <GradientButton title="Create account" icon="person-add" onPress={createAccount} loading={loading} />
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
