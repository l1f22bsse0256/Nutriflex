import Constants from 'expo-constants';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { registerPushToken } from './api';
import { requestNotificationPermission } from './notificationScheduler';

export type PushRegistration = {
  token: string | null;
  provider: 'fcm' | 'expo' | null;
};

/** Register device for cloud push (native FCM or Expo push token). */
export async function registerCloudPushToken(): Promise<PushRegistration> {
  if (Platform.OS === 'web') return { token: null, provider: null };

  const granted = await requestNotificationPermission();
  if (!granted) return { token: null, provider: null };

  try {
    const device = await Notifications.getDevicePushTokenAsync();
    if (device?.data) {
      await registerPushToken({
        token: String(device.data),
        platform: Platform.OS,
        provider: 'fcm',
      });
      return { token: String(device.data), provider: 'fcm' };
    }
  } catch {
    /* Expo Go — use Expo push token */
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId ??
    (Constants.expoConfig as { extra?: { eas?: { projectId?: string } } })?.extra?.eas?.projectId;

  if (!projectId) {
    console.warn('Expo projectId missing — run: npx eas init');
    return { token: null, provider: null };
  }

  const expo = await Notifications.getExpoPushTokenAsync({ projectId });
  await registerPushToken({
    token: expo.data,
    platform: Platform.OS,
    provider: 'expo',
  });
  return { token: expo.data, provider: 'expo' };
}
