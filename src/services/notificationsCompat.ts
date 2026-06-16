import Constants from 'expo-constants';
import { Platform } from 'react-native';

export function isExpoGo(): boolean {
  return Constants.appOwnership === 'expo';
}

export function notificationsSupported(): boolean {
  return Platform.OS !== 'web';
}

/** Cloud / device push tokens require a dev or production build — not Expo Go. */
export function remotePushSupported(): boolean {
  return notificationsSupported() && !isExpoGo();
}

export const EXPO_GO_NOTIFICATIONS_NOTE =
  'Full push notifications need a development build (npx expo run:android). Expo Go supports local reminders only.';

let expoGoNoteLogged = false;

export function logExpoGoNotificationNoteOnce() {
  if (!isExpoGo() || expoGoNoteLogged) return;
  expoGoNoteLogged = true;
  console.info(`[NutriFlex] ${EXPO_GO_NOTIFICATIONS_NOTE}`);
}
