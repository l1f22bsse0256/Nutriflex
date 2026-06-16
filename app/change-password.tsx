import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { changePassword, getToken } from '../src/services/api';
import { useRouter } from 'expo-router';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { GradientButton } from '../src/components/GradientButton';
import { InputField } from '../src/components/InputField';
import { BottomTabBar } from '../src/components/BottomTabBar';
import { AppHeader } from '../src/components/ui/AppHeader';
import { theme } from '../src/theme';
import { RF, RS } from '../src/theme/responsive';

export default function ChangePasswordScreen() {
  const router = useRouter();
  const [current, setCurrent] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirm, setConfirm] = useState('');

  const submit = async () => {
    if (!getToken()) {
      Alert.alert('Sign in required', 'Log in to change your password');
      return;
    }
    if (newPass !== confirm) {
      Alert.alert('Mismatch', 'New passwords do not match');
      return;
    }
    try {
      const r = await changePassword(current, newPass);
      Alert.alert('Success', r.message, [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e) {
      Alert.alert('Error', (e as Error).message);
    }
  };

  return (
    <ScreenBackground>
      <ScreenScroll withTabBar contentStyle={{ paddingTop: theme.spacing.lg }}>
        <AppHeader title="Security" showBack backFallbackHref="/(tabs)/profile" />
        <LinearGradient colors={[...theme.colors.gradientHero]} style={styles.hero}>
          <Ionicons name="shield-checkmark" size={theme.layout.iconLg * 1.5} color="#fff" />
          <Text style={styles.heroTitle}>Change password</Text>
          <Text style={styles.heroSub}>Choose a new password for your account</Text>
        </LinearGradient>
        <InputField icon="lock-closed-outline" placeholder="Current password" value={current} onChangeText={setCurrent} secureTextEntry />
        <InputField icon="key-outline" placeholder="New password" value={newPass} onChangeText={setNewPass} secureTextEntry />
        <InputField icon="shield-checkmark-outline" placeholder="Confirm password" value={confirm} onChangeText={setConfirm} secureTextEntry />
        <GradientButton title="Update password" icon="checkmark-circle" onPress={submit} />
      </ScreenScroll>
      <BottomTabBar />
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
  heroTitle: { fontSize: RF(20), fontWeight: '800', color: '#fff', marginTop: RS(12) },
  heroSub: { fontSize: RF(13), color: 'rgba(255,255,255,0.9)', marginTop: RS(4) },
});
