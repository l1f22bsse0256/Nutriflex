import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { ScreenBackground } from '../src/components/ScreenBackground';
import { ScreenScroll } from '../src/components/ScreenScroll';
import { BottomTabBar } from '../src/components/BottomTabBar';
import { AppHeader } from '../src/components/ui/AppHeader';
import { PremiumCard } from '../src/components/ui/PremiumCard';
import {
  getNotificationPrefs,
  getNotificationPushStatus,
  sendTestCloudPush,
  updateNotificationPrefs,
  getToken,
} from '../src/services/api';
import type { NotificationPrefs } from '../src/services/api';
import { applyNotificationPrefs } from '../src/services/notificationScheduler';
import { registerCloudPushToken } from '../src/services/pushNotifications';
import { theme } from '../src/theme';
import { RF, RS } from '../src/theme/responsive';

const items = [
  { key: 'workout' as const, label: 'Workout reminders', icon: 'barbell', color: theme.colors.primary },
  { key: 'meal' as const, label: 'Meal reminders', icon: 'restaurant', color: theme.colors.accent },
  { key: 'progress' as const, label: 'Weekly progress', icon: 'trending-up', color: theme.colors.secondary },
  { key: 'ai' as const, label: 'AI fitness tips', icon: 'sparkles', color: '#8B5CF6' },
];

export default function NotificationsScreen() {
  const [toggles, setToggles] = useState<NotificationPrefs>({ workout: true, meal: true, progress: true, ai: false });
  const [loading, setLoading] = useState(true);
  const [cloudStatus, setCloudStatus] = useState<string>('');
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      setCloudStatus('Sign in to enable Firebase cloud push');
      return;
    }
    (async () => {
      try {
        const [prefsRes, statusRes, reg] = await Promise.all([
          getNotificationPrefs(),
          getNotificationPushStatus().catch(() => null),
          registerCloudPushToken(),
        ]);
        setToggles(prefsRes.prefs);
        await applyNotificationPrefs(prefsRes.prefs);
        const fcm = statusRes?.fcmConfigured ? 'FCM server ready' : 'FCM key pending on backend';
        const tok = reg.provider
          ? `${reg.provider.toUpperCase()} token registered`
          : 'Allow notifications to register token';
        setCloudStatus(`${fcm} · ${tok}`);
      } catch {
        setCloudStatus('Could not sync cloud push');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const setPref = async (key: keyof NotificationPrefs, value: boolean) => {
    const next = { ...toggles, [key]: value };
    setToggles(next);
    if (!getToken()) return;
    try {
      const res = await updateNotificationPrefs({ [key]: value });
      await applyNotificationPrefs(res.prefs);
    } catch (e) {
      Alert.alert('Error', (e as Error).message);
      setToggles(toggles);
    }
  };

  return (
    <ScreenBackground>
      <ScreenScroll withTabBar contentStyle={{ paddingTop: theme.spacing.lg }}>
        <AppHeader title="Notifications" subtitle="Push reminders on your phone" showBack backFallbackHref="/(tabs)/profile" />
        {loading ? <ActivityIndicator color={theme.colors.primary} /> : null}
        <PremiumCard>
          {items.map((item, i) => (
            <View key={item.key} style={[styles.row, i < items.length - 1 && styles.border]}>
              <View style={[styles.icon, { backgroundColor: `${item.color}18` }]}>
                <Ionicons name={item.icon as 'barbell'} size={20} color={item.color} />
              </View>
              <Text style={styles.label}>{item.label}</Text>
              <Switch
                value={toggles[item.key]}
                onValueChange={(v) => setPref(item.key, v)}
                trackColor={{ true: theme.colors.primary, false: theme.colors.border }}
              />
            </View>
          ))}
        </PremiumCard>
        <PremiumCard style={styles.timeCard}>
          <Text style={styles.timeTitle}>Default reminder</Text>
          <Text style={styles.timeVal}>
            {toggles.morningTime || '07:00'} · {toggles.eveningTime || '18:00'}
          </Text>
        </PremiumCard>

        <PremiumCard style={styles.cloudCard}>
          <Text style={styles.cloudTitle}>Firebase cloud push</Text>
          <Text style={styles.cloudSub}>{cloudStatus || 'Checking…'}</Text>
          <Pressable
            style={styles.testBtn}
            disabled={testing || !getToken()}
            onPress={async () => {
              setTesting(true);
              try {
                await registerCloudPushToken();
                const res = await sendTestCloudPush();
                Alert.alert('Cloud push sent', `Delivered to ${res.sent} device(s) from your backend.`);
              } catch (e) {
                Alert.alert('Cloud push failed', (e as Error).message);
              } finally {
                setTesting(false);
              }
            }}
          >
            <Text style={styles.testBtnText}>{testing ? 'Sending…' : 'Send test cloud push'}</Text>
          </Pressable>
        </PremiumCard>
      </ScreenScroll>
      <BottomTabBar />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: RS(14), gap: RS(12) },
  border: { borderBottomWidth: 1, borderBottomColor: theme.colors.borderLight },
  icon: {
    width: RS(40),
    height: RS(40),
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { flex: 1, fontSize: RF(16), fontWeight: '600' },
  timeCard: { marginTop: theme.spacing.md },
  timeTitle: { fontSize: RF(14), color: theme.colors.textSecondary },
  timeVal: { fontSize: RF(22), fontWeight: '800', color: theme.colors.primary, marginTop: RS(8) },
  cloudCard: { marginTop: theme.spacing.md },
  cloudTitle: { fontSize: RF(16), fontWeight: '800', color: theme.colors.text },
  cloudSub: { fontSize: RF(12), color: theme.colors.textMuted, marginTop: RS(6), lineHeight: RF(18) },
  testBtn: {
    marginTop: RS(12),
    backgroundColor: theme.colors.primary,
    paddingVertical: RS(12),
    borderRadius: theme.radius.md,
    alignItems: 'center',
  },
  testBtnText: { color: '#fff', fontWeight: '800', fontSize: RF(14) },
});
